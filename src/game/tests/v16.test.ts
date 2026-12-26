// v1.6: the wreck giants as Nightmare cards, and RA-RE's machine with its dragon tokens.

import { describe, expect, it } from "vitest";
import { createGame, legalActions, migrate, reduce, type GameState, type Unit } from "../engine";
import { CARDS } from "../data";
import { deal, living } from "../core";
import { restrainable } from "../capture";
import { canShift } from "../parts";
import { BODY, giantArmorMod, giantEligible, giantMarks, LAYOUT, spawnGiant } from "../giants";
import { canSpin, rollToken, tokenChance } from "../dragon";
import { applyRun, bankDragon, blankRecord, carriedDragon, cleanRecord, dragonTaken, runSummary } from "../record";
import { botMove, CAREFUL, GREEDY } from "../bot";
import { end, findSeed, j, play, qa, RULES, said, sane, withRules } from "./helpers";
import type { GiantKind, GiantPart } from "../state";

/** A clean fight against one giant, with Jubey tough enough to watch it work. */
function giant(kind: GiantKind, o: { seed?: number; hp?: number; col?: number; hand?: string } = {}): GameState {
  let s = reduce(reduce(createGame(o.seed ?? 5), { type: "start", seed: o.seed ?? 5 }), { type: "loadout", pick: "lootbox" });
  s = qa(s, "room", 6);
  s = qa(s, "fight", 0, ""); // Jubey and nobody else
  const jj = j(s);
  jj.maxHp = o.hp ?? 40;
  jj.hp = jj.maxHp;
  if (o.col !== undefined) jj.slot = o.col;
  s = qa(s, "giant", 0, kind);
  if (o.hand) s = qa(s, "hand", undefined, o.hand);
  return qa(s, "energy", 9);
}
const part = (s: GameState, p: GiantPart): Unit => s.units.find((u) => u.gpart === p && u.hp > 0)!;
const kill = (s: GameState, p: GiantPart) => deal(s, part(s, p), 999, "test", { pierce: 99 });

describe("v1.6 giants: the Nightmare card", () => {
  it("fills the enemy lane, one tile per part, in MT's order", () => {
    for (const kind of ["batterer", "barger", "deadstick"] as GiantKind[]) {
      const s = giant(kind);
      const row = living(s, "enemy").sort((a, b) => a.slot - b.slot).map((u) => [u.kind, u.gpart]);
      expect(row).toEqual(LAYOUT[kind]);
      expect(s.giant?.kind).toBe(kind);
      expect(s.giantsSeen).toContain(kind);
      expect(said(s, "NIGHTMARE CARD")).toBe(true);
    }
  });
  it("comes only from room 4, only into an empty lane, and each giant once a run", () => {
    let s = giant("batterer");
    s.room = 3;
    s.units = s.units.filter((u) => u.side === "friendly");
    s.queue = [];
    expect(giantEligible(s)).toEqual([]);
    s.room = 4;
    expect(giantEligible(s)).toEqual(["barger", "deadstick"]); // the Batterer has been met
    spawnGiant(s, "barger");
    expect(giantEligible(s)).toEqual([]); // the lane is full
  });
  it("in real runs shows up only in red halls, at room 4 or deeper, never twice", () => {
    let met = 0;
    for (let seed = 1; seed <= 40; seed++) {
      let s = reduce(createGame(seed), { type: "start", seed });
      const seen: string[] = [];
      for (let i = 0; i < 4000 && s.phase !== "dead" && s.phase !== "win"; i++) {
        const before = s.giant?.id;
        s = reduce(s, botMove(s, { ...GREEDY, legs: 3 })); // red halls, and on past the first Decons
        const g = s.giant;
        if (g && g.id !== before && !seen.includes(g.id)) {
          seen.push(g.id);
          met += 1;
          expect(s.pathRisky, `seed ${seed}`).toBe(true);
          expect(s.room).toBeGreaterThanOrEqual(RULES.giantFromRoom);
        }
        if (s.room > 14) break;
      }
      expect(new Set(seen.map((id) => id.split("-")[0])).size).toBe(seen.length);
    }
    expect(met).toBeGreaterThan(3);
  }, 60_000);
  it("leaves nothing to strip, restrain or drag", () => {
    const s = giant("batterer");
    expect(living(s, "enemy").some((u) => restrainable(u, s))).toBe(false);
    const wrecks = s.wrecks.length;
    kill(s, "gunL");
    expect(s.wrecks.length).toBe(wrecks);
    // a Wall Magnet on the column the gun left drags no other part into it
    let t = qa(s, "hand", undefined, "MT_MAGNET");
    t = play(t, "MT_MAGNET", 0);
    expect(living(t, "enemy").find((u) => u.slot === 0)).toBeUndefined();
  });
  it("leaves when it has had long enough, and the room clears", () => {
    withRules({ giantLeave: 2 }, () => {
      let s = giant("deadstick");
      s = end(s, 2);
      expect(living(s, "enemy").some((u) => u.giant)).toBe(false);
      expect(s.phase).not.toBe("player");
      expect(said(s, "is gone")).toBe(true);
    });
  });
  it("falls with its body: everything goes, Scrap is paid, the next reward shows a rare", () => {
    for (const kind of ["batterer", "barger", "deadstick"] as GiantKind[]) {
      const s = giant(kind);
      const scrap = s.scrap;
      kill(s, BODY[kind]);
      expect(living(s, "enemy").length).toBe(0);
      expect(s.scrap).toBe(scrap + RULES.giantScrap);
      expect(s.lvl.rareNext).toBe(true);
      expect(s.giant?.fell).toBe(true);
    }
  });
  it("survives a save in the middle of the fight", () => {
    let s = sane(giant("barger", { col: 5 }));
    s = sane(end(s));
    expect(s.giant?.held).toBe(j(s).uid);
    s = sane(end(s));
    expect(s.phase).toBe("player");
  });
  it("an older save with no giant or token in it loads and plays", () => {
    const s = giant("batterer");
    const old = sane(s) as Partial<GameState>;
    delete old.giant;
    delete old.giantsSeen;
    delete old.dragon;
    old.units = old.units!.filter((u) => !u.giant);
    const m = migrate(old as GameState);
    expect(m).toBeTruthy();
    expect(() => end(m as GameState)).not.toThrow();
  });
});

describe("v1.6 the Batterer: digging out the core under you", () => {
  it("digs at the column Jubey started in, with rubble either side", () => {
    const s = giant("batterer", { col: 2 });
    expect(s.giant!.coreCol).toBe(2);
    expect(s.giant!.move).toBe("dig");
    const marks = giantMarks(s);
    expect(marks.find((m) => m.label === "DIG")).toMatchObject({ cols: [2], dmg: 2 * RULES.btDigBlow });
    expect(marks.find((m) => m.label === "RUBBLE")?.cols).toEqual([1, 3]);
    const hp = j(s).hp;
    const t = end(s);
    expect(j(t).hp).toBe(hp - 2 * RULES.btDigBlow);
  });
  it("opens the core after enough blows; Jubey can burst it, and it starves", () => {
    let s = giant("batterer", { col: 2 });
    s = end(s, 2);
    expect(s.giant!.core).toBe("open");
    expect(said(s, "POWER CORE lies open")).toBe(true);
    const hull = part(s, "hull");
    const before = hull.hp;
    const hp = j(s).hp;
    s = reduce(s, { type: "command", uid: j(s).uid, cmd: "burst-core" });
    expect(s.giant!.core).toBe("burst");
    expect(s.giant!.starving).toBe(true);
    expect(part(s, "hull").hp).toBe(before - RULES.btBurstHull);
    expect(j(s).hp).toBe(hp - RULES.btBurstNear); // Jubey stood beside it
  });
  it("left alone, draws the core in: mended, and every blow harder", () => {
    let s = giant("batterer", { col: 2 });
    s = end(s, 2);
    part(s, "hull").hp -= 10;
    const hp = part(s, "hull").hp;
    s = end(s);
    expect(s.giant!.core).toBe("taken");
    expect(part(s, "hull").hp).toBe(hp + RULES.btCoreMend);
    expect(s.giant!.flare).toBe(RULES.btFlare);
  });
  it("builds a lost gun back from the scrap heap, its hull open while it does", () => {
    let s = giant("batterer");
    kill(s, "gunL");
    s = end(s); // it digs with one gun; the rebuild is planned next turn
    expect(s.giant!.move).toBe("rebuild");
    const hull = part(s, "hull");
    expect(hull.armor + giantArmorMod(s, hull)).toBe(0);
    s = end(s);
    const gun = part(s, "gunL");
    expect(gun).toBeTruthy();
    expect(gun.atk).toBe(1); // junk hits harder
    expect(s.giant!.heap).toBe(RULES.btHeapUses - 1);
  });
  it("cannot rebuild once the heap is shot", () => {
    let s = giant("batterer");
    kill(s, "gunL");
    kill(s, "heap");
    s = end(s);
    expect(s.giant!.move).not.toBe("rebuild");
  });
  it("falls across your line when its body is worn down, then crawls with its hull open", () => {
    let s = giant("batterer");
    const hull = part(s, "hull");
    hull.hp = Math.floor(hull.maxHp * RULES.btFallAt);
    s = end(s);
    expect(s.giant!.move).toBe("fall");
    expect(giantMarks(s)[0]).toMatchObject({ cols: [1, 2, 3, 4], dmg: RULES.btFall });
    s = end(s);
    expect(s.giant!.down).toBe(true);
    expect(part(s, "hull").armor + giantArmorMod(s, part(s, "hull"))).toBe(0);
  });
});

describe("v1.6 the Barger: the chain, then the teeth", () => {
  it("hauls whatever stands farthest into its teeth, and holds it", () => {
    let s = giant("barger", { col: 5 });
    expect(s.giant!.move).toBe("chain");
    expect(giantMarks(s)[0]).toMatchObject({ cols: [5], label: "CHAIN" });
    s = end(s);
    expect(j(s).slot).toBe(2);
    expect(s.giant!.held).toBe(j(s).uid);
    expect(canShift(s, j(s), 1)).toMatch(/teeth/);
    expect(s.giant!.move).toBe("bite");
  });
  it("hangs its mouth open: no armor on its head or body, and more down its throat", () => {
    let s = giant("barger", { col: 5 });
    s = end(s);
    const head = part(s, "head");
    const body = part(s, "body");
    expect(head.armor + giantArmorMod(s, head)).toBe(0);
    expect(body.armor + giantArmorMod(s, body)).toBe(0);
    const hp = head.hp;
    deal(s, head, 2, "test");
    expect(part(s, "head").hp).toBe(hp - 2 - RULES.bgThroat);
  });
  it("lets go when its head is hit hard enough", () => {
    let s = giant("barger", { col: 5 });
    s = end(s);
    deal(s, part(s, "head"), RULES.bgLetGo, "test");
    expect(s.giant!.held).toBeUndefined();
    expect(said(s, "The jaw drops open")).toBe(true);
  });
  it("bites whatever stands in front of its teeth", () => {
    const s = giant("barger", { col: 2 });
    expect(s.giant!.move).toBe("bite");
    const hp = j(s).hp;
    const t = end(s);
    expect(j(t).hp).toBe(hp - RULES.bgBite);
  });
  it("eats a wreck to grow a lost leg back; a sealed wreck it cannot eat", () => {
    let s = giant("barger", { col: 4 });
    kill(s, "fore");
    s = end(s);
    // it chained or bit on the first turn; within two more it feeds
    for (let i = 0; i < 3 && s.giant!.move !== "feed"; i++) s = end(s);
    expect(s.giant!.move).toBe("feed");
    const wrecks = living(s, "enemy").filter((u) => u.gpart === "wreck").length;
    s = end(s);
    expect(living(s, "enemy").filter((u) => u.gpart === "wreck").length).toBe(wrecks - 1);
    expect(part(s, "fore")).toBeTruthy();

    let f = giant("barger", { col: 4 });
    kill(f, "fore");
    for (const w of living(f, "enemy").filter((u) => u.gpart === "wreck")) w.sealed = 99;
    for (let i = 0; i < 4; i++) {
      f = end(f);
      expect(f.giant!.move).not.toBe("feed");
    }
  });
  it("drops on your line when both pairs of legs are gone", () => {
    let s = giant("barger", { col: 2 });
    kill(s, "fore");
    kill(s, "hind");
    for (let i = living(s, "enemy").filter((u) => u.gpart === "wreck").length; i > 0; i--) kill(s, "wreck");
    s = end(s);
    expect(s.giant!.move).toBe("drop");
    expect(giantMarks(s)[0].cols).toEqual([1, 2, 3, 4]);
  });
});

describe("v1.6 the plane creature: it lands on you", () => {
  it("lands on Jubey and a wing's width toward the wall, then throws them clear", () => {
    let s = giant("deadstick", { col: 2 });
    expect(s.giant!.move).toBe("stoop");
    expect(giantMarks(s)[0]).toMatchObject({ cols: [2, 1], dmg: RULES.dsStoop });
    const hp = j(s).hp;
    s = end(s);
    expect(j(s).hp).toBe(hp - RULES.dsStoop);
    expect(j(s).slot).toBe(1);
  });
  it("keeps a rhythm: land, a wing or its engines, climb", () => {
    let s = giant("deadstick", { col: 3 });
    const moves = [s.giant!.move];
    for (let i = 0; i < 5; i++) {
      s = end(s);
      moves.push(s.giant!.move);
    }
    expect(moves[0]).toBe("stoop");
    expect(["sweep", "blast"]).toContain(moves[1]);
    expect(moves[2]).toBe("climb");
    expect(moves[3]).toBe("stoop");
  });
  it("a burst chassis is a hole into its body: open, no armor; turned away, armor", () => {
    const s = giant("deadstick");
    expect(s.turn % 2).toBe(1); // the left one faces you on odd turns
    const fuse = part(s, "fuse");
    const hp = fuse.hp;
    deal(s, part(s, "chassisL"), 3, "test");
    expect(part(s, "fuse").hp).toBe(hp - 3);
    deal(s, part(s, "chassisR"), 3, "test");
    expect(part(s, "fuse").hp).toBe(hp - 3 - (3 - RULES.dsFuseArmor));
    expect(part(s, "chassisL").hp).toBe(1);
  });
  it("one card reaches its body once, not by two ways in", () => {
    let s = giant("deadstick", { hand: "CRANE" });
    const hp = part(s, "fuse").hp;
    s = play(s, "CRANE", 1); // columns 1-3 by number: the left wing, the open chassis, the body
    const lost = hp - part(s, "fuse").hp;
    expect([3 - RULES.dsFuseArmor, 3]).toContain(lost); // one way in or the other, never both
  });
  it("goes down on its belly when both wings are gone", () => {
    let s = giant("deadstick");
    kill(s, "wingL");
    kill(s, "wingR");
    s = end(s);
    expect(s.giant!.move).toBe("belly");
    expect(giantMarks(s)[0].cols).toEqual([1, 2, 3, 4]);
  });
});

describe("v1.6 the bot against giants", () => {
  it("dodges what it can see coming and finishes most giants at 2 Energy", () => {
    let killed = 0;
    let dead = 0;
    for (const kind of ["batterer", "barger", "deadstick"] as GiantKind[]) {
      for (let seed = 1; seed <= 10; seed++) {
        let s = giant(kind, { seed, hp: 6 });
        s.energyCap = 2;
        for (let i = 0; i < 400 && s.phase === "player"; i++) s = reduce(s, botMove(s, CAREFUL));
        if (s.phase === "dead") dead += 1;
        else if (s.giant?.fell || said(s, "ITS LIGHT GOES OUT") || said(s, "empty hood") || said(s, "wreckage again")) killed += 1;
      }
    }
    expect(killed).toBeGreaterThan(20);
    expect(dead).toBeLessThan(6);
  });
});

describe("v1.6 RA-RE's machine", () => {
  const route = (seed = 5) => reduce(reduce(createGame(seed), { type: "start", seed }), { type: "loadout", pick: "buddy" });
  it("is not there until you hold a token", () => {
    const s = route();
    expect(s.dragon).toBeUndefined();
    expect(legalActions(s).some((a) => a.type === "spin")).toBe(false);
    const t = reduce(s, { type: "spin" });
    expect(t.dragon).toBeUndefined();
  });
  it("takes tokens only between rooms", () => {
    let s = qa(route(), "tokens", 2);
    expect(canSpin(s)).toBe(true);
    expect(legalActions(s).some((a) => a.type === "spin")).toBe(true);
    s = qa(s, "fight", 0, "light");
    expect(canSpin(s)).toBe(false);
    const t = reduce(s, { type: "spin" });
    expect(t.dragon!.tokens).toBe(2);
  });
  it("tokens are rare, and likelier the deeper the run goes", () => {
    expect(tokenChance(1)).toBe(RULES.dragonBase);
    expect(tokenChance(RULES.dragonRampFrom - 1)).toBe(RULES.dragonBase);
    expect(tokenChance(RULES.dragonRampFrom + 4)).toBeGreaterThan(tokenChance(RULES.dragonRampFrom));
    expect(tokenChance(60)).toBe(RULES.dragonMax);
  });
  it("a token turning up does not move the run's own dice", () => {
    const s = route();
    const rng = s.rng;
    s.room = 30;
    for (let i = 0; i < 20; i++) rollToken(s, 1);
    expect(s.rng).toBe(rng);
    expect(s.dragon!.tokens).toBe(20);
  });
  it("every spin pays something", () => {
    let s = qa(route(9), "tokens", 300);
    const tiers: Record<string, number> = {};
    for (let i = 0; i < 300; i++) {
      const jj = s.units.find((u) => u.kind === "jubey")!;
      if (i % 7 === 0) jj.hp = Math.max(1, jj.hp - 2);
      if (i % 5 === 0) s.threat += 1;
      const before = JSON.stringify([s.scrap, s.cash, s.rs, s.threat, s.madness, s.jubeyMax, s.deck.length, jj.hp]);
      const tokens = s.dragon!.tokens;
      s = reduce(s, { type: "spin" });
      const after = JSON.stringify([s.scrap, s.cash, s.rs, s.threat, s.madness, s.jubeyMax, s.deck.length, s.units.find((u) => u.kind === "jubey")!.hp]);
      const refunded = s.dragon!.tokens === tokens;
      expect(before !== after || refunded, `spin ${i}: ${s.dragon!.last!.text}`).toBe(true);
      tiers[s.dragon!.last!.tier] = (tiers[s.dragon!.last!.tier] ?? 0) + 1;
      if (s.dragon!.tokens === 0) break;
    }
    expect(Object.keys(tiers).sort()).toEqual(["glint", "hoard", "pair", "wake"]);
  });
  it("RA-RE WAKES: a harder Jubey, repaired, and calm", () => {
    const s = findSeed(
      (seed) => {
        const t = qa(route(seed), "tokens", 1);
        t.threat = 6;
        t.madness = 3;
        j(t).hp = 1;
        return { t, after: reduce(t, { type: "spin" }) };
      },
      ({ after }) => after.dragon!.last!.tier === "wake",
    );
    expect(s.after.jubeyMax).toBe(s.t.jubeyMax + RULES.wakeHp);
    expect(j(s.after).hp).toBe(s.after.jubeyMax);
    expect(s.after.madness).toBe(0);
    expect(s.after.dragon!.last!.reels).toEqual(["eye", "eye", "eye"]);
  });
  it("DRAGON'S HOARD: Scrap and a rare card", () => {
    const s = findSeed(
      (seed) => {
        const t = qa(route(seed), "tokens", 1);
        return { t, after: reduce(t, { type: "spin" }) };
      },
      ({ after }) => after.dragon!.last!.tier === "hoard",
    );
    expect(s.after.scrap).toBe(s.t.scrap + RULES.hoardScrap);
    const added = s.after.deck.filter((c) => !s.t.deck.some((d) => d.uid === c.uid));
    expect(added.length).toBe(1);
    expect(CARDS[added[0].id].rarity).toBe("rare");
  });
  it("the bot feeds the machine as soon as it can", () => {
    const s = qa(route(), "tokens", 1);
    expect(botMove(s, CAREFUL)).toEqual({ type: "spin" });
  });
});

describe("v1.6 dragon tokens carry between runs (on by default)", () => {
  const finished = (tokens: number, phase: "dead" | "win" = "dead") => {
    let s = reduce(reduce(createGame(7), { type: "start", seed: 7, runId: "run-a" }), { type: "loadout", pick: "buddy" });
    if (tokens) s = qa(s, "tokens", tokens);
    return { ...s, phase } as GameState;
  };
  it("a run's unspent tokens wait in the record, and the next run takes them in", () => {
    expect(RULES.dragonCarry).toBe(true);
    const rec = applyRun(blankRecord(), runSummary(finished(2)));
    expect(rec.dragon).toBe(2);
    expect(carriedDragon(rec)).toBe(2);
    const next = reduce(createGame(8), { type: "start", seed: 8, runId: "run-b", record: rec });
    expect(next.dragon?.tokens).toBe(2);
    expect(said(next, "DRAGON TOKENS from your last run")).toBe(true);
    expect(dragonTaken(rec).dragon).toBeUndefined();
    // the same run applied twice banks nothing twice
    expect(applyRun(rec, runSummary(finished(2))).dragon).toBe(2);
  });
  it("a record with no tokens looks exactly as it did before v1.6", () => {
    const rec = applyRun(blankRecord(), runSummary(finished(0, "win")));
    expect("dragon" in rec).toBe(false);
    expect(cleanRecord({ ...rec, dragon: -3 })).toEqual(rec);
    const next = reduce(createGame(8), { type: "start", seed: 8, record: rec });
    expect(next.dragon).toBeUndefined();
  });
  it("a thrown-away run can give its tokens back", () => {
    expect(bankDragon(blankRecord(), 3).dragon).toBe(3);
    expect(bankDragon(bankDragon(blankRecord(), 3), 1).dragon).toBe(4);
  });
  it("with carrying turned off, nothing is kept", () => {
    withRules({ dragonCarry: false }, () => {
      const rec = applyRun(blankRecord(), runSummary(finished(2)));
      expect(rec.dragon).toBeUndefined();
      expect(carriedDragon({ ...rec, dragon: 5 })).toBe(0);
    });
  });
});
