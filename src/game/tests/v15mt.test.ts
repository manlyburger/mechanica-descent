// v1.5: the MT card set. Each card's dramatic moment, then the set as a whole: targets, saves, rewards.

import { describe, expect, it } from "vitest";
import { createGame, migrate, reduce, type GameState, type Unit } from "../engine";
import { CARDS, REWARD_POOL, type CardId } from "../data";
import { commandsFor, validTargets } from "../cards";
import { bandTargets } from "../capture";
import { canShift } from "../parts";
import { deal, disabled, enemyHitChance, living } from "../core";
import { ally, card, end, fight, foe, j, play, RULES, said, sane, withRules } from "./helpers";
import { botMove, CAREFUL } from "../bot";

const MT = (Object.keys(CARDS) as CardId[]).filter((id) => CARDS[id].set === "MT");
const awake = (s: GameState) => {
  for (const e of living(s, "enemy")) e.stunned = 0;
  return s;
};
/** Every enemy's shot lands, so a test sees exactly where it went. */
const sure = <T,>(fn: () => T) => withRules({ enemyBaseHit: 1, hitCap: 1 }, fn);
const aimAt = (_s: GameState, e: Unit, t: Unit) => {
  e.plan = { type: "attack", targetUid: t.uid, dmg: e.atk };
};

describe("v1.5 MT set: every card", () => {
  it("names its mech, carries the set mark, and has a rule text", () => {
    expect(MT.length).toBe(21);
    for (const id of MT) {
      expect(CARDS[id].frame, id).toBeTruthy();
      expect(CARDS[id].text.length, id).toBeGreaterThan(20);
    }
  });
  it("plays against a live lane without breaking a save", () => {
    let played = 0;
    for (const id of MT.filter((x) => CARDS[x].rarity !== "special")) {
      let s = fight({ enemies: "light,lvl2,scout", hand: id });
      const c = card(s, id);
      const t = validTargets(s, c);
      const target = Array.isArray(t) ? s.units.find((u) => u.uid === t[0]) : t === "column" ? 1 : undefined;
      if (Array.isArray(t) && !t.length) continue; // reach cards with nothing in reach
      s = play(s, id, target);
      played += 1;
      expect(s.hand.some((x) => x.uid === c.uid), `${id} left the hand`).toBe(false);
      s = sane(end(awake(s)));
      expect(s.phase === "player" || s.phase === "dead" || s.phase === "salvage" || s.phase === "reward" || s.phase === "event", id).toBe(true);
    }
    expect(played).toBeGreaterThanOrEqual(15); // the reach cards may find nothing in reach from a fresh lane
  });
  it("sits in the reward pool by rarity, and RULES.mtWeight 0 keeps them out of offers", () => {
    for (const id of MT.filter((x) => CARDS[x].rarity !== "special")) expect(REWARD_POOL).toContain(id);
    for (const id of MT.filter((x) => CARDS[x].rarity === "special")) expect(REWARD_POOL).not.toContain(id);
    let offers = 0;
    let mtOffered = 0;
    withRules({ mtWeight: 0 }, () => {
      for (let seed = 1; seed < 12; seed++) {
        let s = reduce(createGame(seed), { type: "start", seed });
        for (let i = 0; i < 3000 && s.phase !== "dead" && s.phase !== "win"; i++) {
          if (s.phase === "reward") {
            offers += 1;
            mtOffered += s.rewardShown.filter((id) => CARDS[id as CardId]?.set === "MT").length;
          }
          s = reduce(s, botMove(s, CAREFUL));
        }
      }
    });
    expect(offers).toBeGreaterThan(5);
    expect(mtOffered).toBe(0);
  });
});

describe("MF-01: Heavy Calibre Cannon", () => {
  it("ignores a point of armor and blows the weapon off with a hit of 4+: no shot this turn", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_CANNON", quiet: false });
    const l = foe(s, "lvl2");
    l.armor = 1;
    const hp = l.hp;
    s = play(s, "MT_CANNON", l);
    const after = foe(s, "lvl2");
    expect(after.hp).toBe(hp - RULES.mtCannonDmg);
    expect(after.noShot).toBe(s.turn);
    expect(after.partsDown).toContain("weapon");
    const jhp = j(s).hp;
    s = sure(() => end(s));
    expect(said(s, "reaches for a weapon that is not there")).toBe(true);
    expect(j(s).hp).toBeGreaterThanOrEqual(jhp - 1); // nothing from the Level 2's gun
  });
});

describe("MF-01: Single-Shot Rocket and the empty tube", () => {
  it("hits hard with splash, leaves an empty tube that reloads to the top of the draw, and the deck keeps a loaded rocket", () => {
    let s = fight({ enemies: "light,lvl2,scout", hand: "MT_ROCKET" });
    const mid = foe(s, "lvl2");
    const [a, b] = [foe(s, "light"), foe(s, "scout")];
    const hp = [mid.hp, a.hp, b.hp];
    s = play(s, "MT_ROCKET", mid);
    expect(foe(s, "lvl2").hp).toBe(hp[0] - RULES.mtRocketDmg);
    expect(living(s, "enemy").filter((u) => u.kind !== "lvl2").every((u) => u.hp < u.maxHp)).toBe(true);
    expect(s.discard.map((c) => c.id)).toContain("MT_TUBE");
    expect(s.deck.map((c) => c.id)).toContain("MT_ROCKET");
    expect(s.deck.map((c) => c.id)).not.toContain("MT_TUBE");
    const tube = s.discard.find((c) => c.id === "MT_TUBE")!;
    s.hand.push(s.discard.splice(s.discard.indexOf(tube), 1)[0]);
    s = play(s, "MT_TUBE");
    expect(s.draw[s.draw.length - 1].id).toBe("MT_ROCKET");
  });
  it("danger close: a target within a column of Jubey costs Jubey the backblast", () => {
    let s = fight({ enemies: "light", hand: "MT_ROCKET" });
    foe(s).slot = j(s).slot;
    const hp = j(s).hp;
    s = play(s, "MT_ROCKET", foe(s));
    expect(j(s).hp).toBe(hp - RULES.mtRocketBackblast);
  });
});

describe("MF-01: Electro Grip and Full Discharge", () => {
  it("reaches one column, holds the machine so it only shoots Jubey, and offers the discharge", () => {
    let s = fight({ enemies: "light,scout", hand: "MT_GRIP", pick: "buddy", quiet: false });
    const near = foe(s, "light");
    near.slot = j(s).slot - 1;
    foe(s, "scout").slot = 5;
    expect(validTargets(s, card(s, "MT_GRIP"))).toEqual([near.uid]);
    aimAt(s, near, ally(s, "robobuddy"));
    s = play(s, "MT_GRIP", near);
    expect(card(s, "MT_DISCHARGE")).toBeTruthy();
    expect(foe(s, "light").plan?.targetUid).toBe(j(s).uid);
    const buddy = ally(s, "robobuddy").hp;
    s = sure(() => end(s));
    expect(ally(s, "robobuddy").hp).toBe(buddy);
    expect(s.hand.some((c) => c.id === "MT_DISCHARGE")).toBe(false); // used this turn or lost
  });
  it("Full Discharge: 4 and a stun, and next turn the battery is short", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_GRIP" });
    foe(s).slot = j(s).slot;
    s = play(s, "MT_GRIP", foe(s));
    const hp = foe(s).hp;
    s = play(s, "MT_DISCHARGE", foe(s));
    expect(foe(s).hp).toBe(hp - RULES.mtDischargeDmg);
    expect(foe(s).stunned).toBeGreaterThan(0);
    expect(s.deck.some((c) => c.id === "MT_DISCHARGE")).toBe(false);
    s = end(s);
    expect(s.energy).toBe(s.energyCap + s.bonusEnergy - RULES.mtDischargeDrain);
  });
});

describe("MF-01 foam pod: Barrel Fill", () => {
  it("the plugged machine's next shot bursts inside it, for double, and wrecks its weapon", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_BARREL", quiet: false });
    const l = foe(s);
    aimAt(s, l, j(s));
    const hp = l.hp;
    const jhp = j(s).hp;
    s = play(s, "MT_BARREL", l);
    s = sure(() => end(s));
    expect(said(s, "BARREL BURST")).toBe(true);
    expect(foe(s).hp).toBe(hp - l.atk * RULES.mtBarrelMult);
    expect(foe(s).partsDown).toContain("weapon");
    expect(j(s).hp).toBe(jhp);
  });
});

describe("MF-01 side launchers: Disabler Grenades", () => {
  it("three grenades, a part each; a legs hit pins, and a pinned machine can be banded", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_DISABLER" });
    const hp = foe(s).hp;
    s = withRules({ mtDisablerShots: 3 }, () => play(s, "MT_DISABLER"));
    const l = foe(s);
    expect(l.hp).toBe(hp - 3 * RULES.mtDisablerDmg);
    expect((l.partsDown ?? []).length + (l.pinned ? 1 : 0)).toBeGreaterThan(0);
    const t = fight({ enemies: "light" });
    const u = foe(t);
    u.stunned = 0;
    u.pinned = 1;
    expect(disabled(u)).toBe(true);
    expect(bandTargets(t).map((x) => x.uid)).toContain(u.uid);
  });
});

describe("MF-20 Heavy: Three-Round Burst and Foam Plume", () => {
  it("3, 2, 1; once the target drops the rest walk on", () => {
    let s = fight({ enemies: "light,lvl2", hand: "MT_BURST" });
    const l = foe(s, "light");
    l.hp = 4;
    const lvl = foe(s, "lvl2").hp;
    s = withRules({ mtBurstHit: [1, 1, 1] }, () => play(s, "MT_BURST", l));
    expect(living(s, "enemy").some((u) => u.kind === "light")).toBe(false);
    expect(foe(s, "lvl2").hp).toBe(lvl - 1);
    expect(said(s, "walks on")).toBe(true);
  });
  it("the plume coats the target and its neighbours; a double coat stuns", () => {
    let s = fight({ enemies: "light,scout,gunner", hand: "MT_PLUME" });
    for (const e of living(s, "enemy")) e.stunned = 0;
    s = withRules({ mtPlumeSpread: 1, mtPlumeDouble: 1 }, () => play(s, "MT_PLUME", foe(s, "scout")));
    expect(living(s, "enemy").every((u) => u.foam)).toBe(true);
    expect(living(s, "enemy").some((u) => u.stunned > 0)).toBe(true);
  });
});

describe("Blue Army launcher: Full Rack and Nail Feet", () => {
  it("two HE missiles at the target, armor counted per missile, then three sub-missiles", () => {
    let s = fight({ enemies: "lvl2,light", hand: "MT_RACK" });
    const l = foe(s, "lvl2");
    l.armor = 1;
    l.hp = l.maxHp = 30;
    const total = () => living(s, "enemy").reduce((n, u) => n + u.hp, 0);
    const before = total();
    s = play(s, "MT_RACK", l);
    const he = RULES.mtRackHeCount * (RULES.mtRackHe - 1);
    const lost = before - total();
    expect(lost).toBeGreaterThanOrEqual(he);
    expect(lost).toBeLessThanOrEqual(he + RULES.mtRackSubs * RULES.mtRackSubDmg);
  });
  it("embedded: +2 armor, harder attacks, no shifting", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_NAILS,SLUG" });
    s = play(s, "MT_NAILS");
    expect(canShift(s, j(s), 1)).toBe("nail feet embedded");
    const hp = j(s).hp;
    deal(s, j(s), 3, "test");
    expect(j(s).hp).toBe(hp - 1);
    const lhp = foe(s).hp;
    s = play(s, "SLUG", foe(s));
    expect(foe(s).hp).toBe(lhp - 5 - RULES.mtNailsBonus);
    s = end(s);
    expect(canShift(s, j(s), 1)).not.toBe("nail feet embedded");
  });
});

describe("D-05 Dextrus: Disarm and the Borrowed Gun", () => {
  it("takes the gun: no shot, the weapon damaged, and a one-shot card that hits for its damage +1", () => {
    let s = fight({ enemies: "lvl2,light", hand: "MT_DISARM" });
    const l = foe(s, "lvl2");
    l.slot = j(s).slot;
    foe(s, "light").slot = 5;
    s = play(s, "MT_DISARM", l);
    expect(foe(s, "lvl2").noShot).toBe(s.turn);
    const gun = card(s, "MT_BORROWED");
    expect(gun.dmg).toBe(l.atk + RULES.mtDisarmBonus);
    const hp = foe(s, "light").hp;
    s = play(s, "MT_BORROWED", foe(s, "light"));
    expect(foe(s, "light")?.hp ?? 0).toBe(Math.max(0, hp - gun.dmg!));
    expect([...s.deck, ...s.discard].some((c) => c.id === "MT_BORROWED")).toBe(false);
  });
});

describe("A-01 Ares: Chainsaw Pod", () => {
  it("revs: 2, then 4, then 6 and a part torn off", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_CHAINSAW,MT_CHAINSAW,MT_CHAINSAW" });
    const l = foe(s);
    l.slot = j(s).slot;
    l.hp = l.maxHp = 40;
    const seen: number[] = [];
    for (let i = 0; i < 3; i++) {
      const before = foe(s).hp;
      s = play(s, "MT_CHAINSAW", foe(s));
      seen.push(before - foe(s).hp);
    }
    expect(seen).toEqual([2, 4, 6]);
    expect((foe(s).partsDown ?? []).length).toBeGreaterThan(0);
  });
});

describe("Banneret and Redline: Cover Step and Double Commit", () => {
  it("the plate takes a shot meant for the ally beside Jubey", () => {
    let s = fight({ enemies: "light", hand: "MT_COVER", pick: "buddy", quiet: false });
    const b = ally(s, "robobuddy");
    b.slot = j(s).slot + 1;
    aimAt(s, foe(s), b);
    s = play(s, "MT_COVER");
    expect(s.block).toBe(RULES.mtCoverBlock);
    const bhp = ally(s, "robobuddy").hp;
    s = sure(() => end(s));
    expect(ally(s, "robobuddy").hp).toBe(bhp);
    expect(said(s, "COVER STEP: Jubey's shield plate takes the shot")).toBe(true);
  });
  it("the next attack hits double; the one after does not; Jubey takes +1 per hit until next turn", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_COMMIT,SLUG,SLUG" });
    const l = foe(s);
    l.hp = l.maxHp = 40;
    s = play(s, "MT_COMMIT");
    s = play(s, "SLUG", foe(s));
    expect(foe(s).hp).toBe(40 - 5 * RULES.mtCommitMult);
    s = play(s, "SLUG", foe(s));
    expect(foe(s).hp).toBe(40 - 5 * RULES.mtCommitMult - 5);
    const hp = j(s).hp;
    deal(s, j(s), 1, "test");
    expect(j(s).hp).toBe(hp - 1 - RULES.mtUnsteady);
  });
});

describe("LF-02 and LF-07: Speed Blitz and Triangulate", () => {
  it("two free shifts and a third less to hit Jubey", () => {
    let s = fight({ enemies: "light", hand: "MT_BLITZ" });
    const e = foe(s);
    e.slot = 0;
    const p = enemyHitChance(s, e, j(s));
    s = play(s, "MT_BLITZ");
    expect(enemyHitChance(s, foe(s), j(s))).toBeCloseTo(p * (1 - RULES.mtBlitzEvade));
    const en = s.energy;
    const shift = commandsFor(s, j(s)).find((c) => c.cmd === "shift-right")!;
    expect(shift.detail).toContain("Free");
    s = reduce(s, { type: "command", uid: j(s).uid, cmd: "shift-right" });
    s = reduce(s, { type: "command", uid: j(s).uid, cmd: "shift-right" });
    expect(s.energy).toBe(en);
    expect(canShift(s, j(s), 1)).toBe("already moved this turn");
  });
  it("a triangulated target takes +1 from your cards and you draw one", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_TRIANG,SLUG" });
    const l = foe(s);
    l.hp = l.maxHp = 40;
    const hand = s.hand.length;
    s = play(s, "MT_TRIANG", l);
    expect(s.hand.length).toBe(hand); // one played, one drawn
    s = play(s, "SLUG", foe(s));
    expect(foe(s).hp).toBe(40 - 5 - RULES.mtTriangBonus);
  });
});

describe("Stayfast and the Wall Magnet", () => {
  it("High Watch shoots the first enemy to act in the column first; killed, it never fires", () => {
    let s = fight({ enemies: "light", hand: "MT_WATCH", quiet: false });
    const l = foe(s);
    aimAt(s, l, j(s));
    const hp = j(s).hp;
    s = play(s, "MT_WATCH", l.slot);
    s = sure(() => end(s));
    expect(said(s, "HIGH WATCH")).toBe(true);
    expect(j(s).hp).toBe(hp);
  });
  it("the magnet drags the nearest machine into the column and pins it: no walking, and it can be banded", () => {
    let s = fight({ enemies: "light", hand: "MT_MAGNET" });
    foe(s).slot = 0;
    s = play(s, "MT_MAGNET", 4);
    const l = foe(s);
    expect(l.slot).toBe(4);
    expect(l.pinned).toBe(RULES.mtMagnetPin);
    expect(bandTargets(s).map((x) => x.uid)).toContain(l.uid);
    s = end(s);
    expect(foe(s).slot).toBe(4);
    expect(foe(s).pinned).toBe(RULES.mtMagnetPin - 1);
  });
});

describe("MF-01 on Contract", () => {
  it("deploys, opens with the rocket, then fires its cannon", () => {
    let s = fight({ enemies: "lvl2", hand: "MT_WING" });
    const l = foe(s);
    l.hp = l.maxHp = 40;
    s = play(s, "MT_WING");
    expect(ally(s, "mf01")).toBeTruthy();
    s = end(s);
    expect(said(s, "single-shot rocket")).toBe(true);
    expect(foe(s).hp).toBe(40 - RULES.mtWingRocket);
    expect(ally(s, "mf01").rocketFired).toBe(true);
  });
});

describe("v1.5 saves", () => {
  it("a v1.4 save with no MT record plays an MT card", () => {
    const s = fight({ enemies: "lvl2", hand: "MT_COMMIT" }) as GameState & { mt?: unknown };
    const old = JSON.parse(JSON.stringify(s));
    delete old.mt;
    const m = migrate(old) ?? old;
    expect(() => play(m as GameState, "MT_COMMIT")).not.toThrow();
  });
  it("a new run starts with no MT turn effects", () => {
    const s = createGame(7);
    expect(s.mt).toBeUndefined();
  });
});
