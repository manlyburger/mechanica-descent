// v1.0: dungeon levels with guardians and hazards, and enemies that move.
// Placeholder card art is UI only and is covered by the build, not here.

import { describe, expect, it } from "vitest";
import { CARDS, label } from "../data";
import { SAVE_VERSION, createGame, legalActions, migrate, reduce, type GameState, type Unit } from "../engine";
import { LEVELS, newLevelState, isGuardianRoom, levelFor, levelStrip, levelWeight, longRangeFor, nextLevel, settleGuardian } from "../levels";
import { planMoves } from "../movement";
import { rangeSteps } from "../parts";
import { living } from "../core";
import { RULES, end, fight, findSeed, foe, j, qa, run, said, withRules } from "./helpers";

const begun = (seed = 5) => run(createGame(seed), { type: "start", seed }, { type: "loadout", pick: "lootbox" });

/** From the route screen of a given room, take the normal hall and click through to the fight. */
function enterRoom(room: number, seed: number): GameState {
  let s = qa(begun(seed), "room", room);
  s.lvl.guardianRoom = false;
  s = reduce(s, { type: "pickPath", risky: false });
  for (let i = 0; i < 12 && s.phase === "event"; i++) s = reduce(s, legalActions(s)[0]);
  return s;
}

const plan = (u: Unit, targetUid: string) => {
  u.plan = { type: "attack", targetUid, dmg: 1 };
};

describe("levels", () => {
  it("every leg of four rooms is one level, and the list repeats deeper down", () => {
    expect(levelFor(1).number).toBe(1);
    expect(levelFor(4).title).toBe(LEVELS[0].name);
    expect(levelFor(5).title).toBe(LEVELS[1].name);
    expect(levelFor(13).title).toBe(LEVELS[3].name);
    expect(levelFor(17).title).toBe(`Lower ${LEVELS[0].name}`);
    expect(levelFor(17).guardian.hp).toBe(LEVELS[0].guardian.hp + RULES.guardianHpPerCycle);
    expect([1, 2, 3, 4, 5, 8].map(isGuardianRoom)).toEqual([false, false, false, true, false, true]);
  });

  it("the Fabrication Floor turns out more Gunners and Shield Mechs; level 1 is unchanged", () => {
    expect(levelWeight(5, "gunner")).toBeGreaterThan(1);
    expect(levelWeight(5, "shieldmech")).toBeGreaterThan(1);
    expect(levelWeight(1, "gunner")).toBe(1);
    expect(levelWeight(9, "scout")).toBeGreaterThan(1);
  });

  it("the route strip shows the level, its hazard and the rooms to its guardian", () => {
    const s = begun();
    const st = levelStrip(s);
    expect(st.title).toBe(`Level 1: ${LEVELS[0].name}`);
    expect(st.pips.map((p) => p.kind)).toEqual(["here", "ahead", "ahead", "guardian"]);
    expect(st.next).toContain(LEVELS[0].guardian.title);
    s.room = 4;
    expect(nextLevel(s).name).toBe(LEVELS[1].name);
  });

  it("room 4 is the guardian's room: FOREMAN and its escort take the place of the pack", () => {
    const s = findSeed((seed) => enterRoom(4, seed), (t) => t.phase === "player");
    const g = living(s, "enemy").find((u) => u.elite);
    expect(g?.elite).toBe(LEVELS[0].guardian.title);
    expect(g?.kind).toBe(LEVELS[0].guardian.kind);
    expect(g?.maxHp).toBe(LEVELS[0].guardian.hp);
    expect(s.lvl.guardianRoom).toBe(true);
    for (const k of LEVELS[0].guardian.escort) expect(living(s, "enemy").some((u) => !u.elite && u.kind === k)).toBe(true);
  });

  it("guardians can be switched off and room 4 is an ordinary room again", () => {
    withRules({ guardians: false }, () => {
      const s = findSeed((seed) => enterRoom(4, seed), (t) => t.phase === "player");
      expect(living(s, "enemy").some((u) => u.elite)).toBe(false);
    });
  });

  it("a beaten guardian pays Scrap once and puts a rare card in the next reward", () => {
    const s = fight({ enemies: "light" });
    s.lvl.guardianRoom = true;
    foe(s).hp = 0;
    const scrap = s.scrap;
    settleGuardian(s);
    settleGuardian(s);
    expect(s.scrap).toBe(scrap + RULES.guardianScrap);
    expect(s.lvl.beaten).toEqual([levelFor(s.room).guardian.title]);
    expect(s.lvl.rareNext).toBe(true);
  });

  it("the rare card shows up in the reward after the guardian falls", () => {
    let s = fight({ enemies: "light" });
    s.lvl.guardianRoom = true;
    s.lvl.rareNext = false;
    for (let i = 0; i < 40 && s.phase !== "reward" && s.phase !== "dead"; i++) {
      for (const e of living(s, "enemy")) e.hp = 1;
      s = reduce(s, legalActions(s).find((a) => a.type === "play" && "targetId" in a) ?? legalActions(s)[0]);
    }
    expect(s.phase).toBe("reward");
    expect(s.rewardShown.some((id) => CARDS[id].rarity === "rare")).toBe(true);
    expect(s.lvl.rareNext).toBe(false);
  });
});

describe("hazards", () => {
  it("the press slams its column for 2, both sides, then moves on", () => {
    let s = fight({ enemies: "light" });
    const col = j(s).slot;
    foe(s).slot = col;
    s.lvl.press = { col, at: s.turn };
    const jhp = j(s).hp;
    const fhp = foe(s).hp;
    const turn = s.turn;
    s = end(s);
    expect(said(s, "THE PRESS COMES DOWN")).toBe(true);
    expect(j(s).hp).toBeLessThan(jhp);
    expect(foe(s).hp).toBeLessThanOrEqual(fhp - RULES.pressDamage + (foe(s).armor ?? 0));
    expect(s.lvl.press!.col).not.toBe(col);
    expect(s.lvl.press!.at).toBe(turn + RULES.pressEvery);
  });

  it("the press does nothing on a turn it is not due", () => {
    let s = fight({ enemies: "light" });
    s.lvl.press = { col: j(s).slot, at: s.turn + 2 };
    s = end(s);
    expect(said(s, "THE PRESS COMES DOWN")).toBe(false);
  });

  it("a Fabrication Floor fight sets the press up; level 1 has none", () => {
    const a = findSeed((seed) => enterRoom(5, seed), (t) => t.phase === "player");
    expect(a.lvl.press).not.toBeNull();
    const b = findSeed((seed) => enterRoom(2, seed), (t) => t.phase === "player");
    expect(b.lvl.press).toBeNull();
  });

  it("coolant fog shortens long range from 4 columns to 3", () => {
    const s = fight({ enemies: "light" });
    expect(longRangeFor(s)).toBe(RULES.longRange);
    const me = j(s);
    const e = foe(s);
    e.slot = me.slot + 3 > 5 ? me.slot - 3 : me.slot + 3;
    const near = rangeSteps(e, me, s);
    s.room = 9;
    expect(longRangeFor(s)).toBe(RULES.fogRange);
    expect(rangeSteps(e, me, s)).toBeGreaterThan(near);
  });

  it("seepage adds Contamination at the start of every Deep Containment fight", () => {
    const s = findSeed((seed) => enterRoom(13, seed), (t) => t.phase === "player" && said(t, "Seepage"));
    expect(s.contamination).toBeGreaterThanOrEqual(RULES.seepContam);
  });
});

describe("enemies that move", () => {
  it("a Scout telegraphs a flank and walks it", () => {
    let s = fight({ enemies: "scout", quiet: false });
    const sc = foe(s, "scout");
    const me = j(s);
    sc.slot = 5;
    me.slot = 1;
    sc.stunned = 0;
    plan(sc, me.uid);
    planMoves(s);
    expect(sc.plan!.move).toBe(3);
    expect(sc.plan!.note).toContain("flanking");
    s = end(s);
    expect(foe(s, "scout").slot).toBe(3);
  });

  it("a Shield Mech walks over to cover a hurt packmate", () => {
    const s = fight({ enemies: "shieldmech,light", quiet: false });
    const sh = foe(s, "shieldmech");
    const li = foe(s, "light");
    li.slot = 1;
    sh.slot = 4;
    li.hp = li.maxHp - 1;
    sh.stunned = 0;
    plan(sh, j(s).uid);
    planMoves(s);
    expect(sh.plan!.move).toBe(2);
    expect(sh.plan!.note).toBe(`moving to cover the ${label("light")}`);
  });

  it("an engaged melee mech with nobody in reach chases instead of striking", () => {
    let s = fight({ enemies: "zombie", quiet: false });
    const z = foe(s, "zombie");
    const me = j(s);
    for (const f of living(s, "friendly")) f.slot = f === me ? 0 : 5;
    z.slot = 3;
    z.prox = RULES.proxEngaged;
    z.stunned = 0;
    plan(z, me.uid);
    planMoves(s);
    expect(z.plan!.type).toBe("chase");
    expect(z.plan!.move).toBe(1);
    const hp = me.hp;
    s = end(s);
    expect(foe(s, "zombie").slot).toBe(1);
    expect(said(s, "closes the gap")).toBe(true);
    expect(j(s).hp).toBe(hp);
  });

  it("shifting out of reach after the plan makes the melee mech follow, not strike", () => {
    let s = fight({ enemies: "zombie", quiet: false });
    const z = foe(s, "zombie");
    const me = j(s);
    for (const f of living(s, "friendly")) if (f !== me) f.slot = 5;
    me.slot = 1;
    z.slot = 1;
    z.prox = RULES.proxEngaged;
    z.stunned = 0;
    plan(z, me.uid);
    planMoves(s);
    expect(z.plan!.type).toBe("attack");
    me.slot = 4; // three columns away: out of reach
    const hp = me.hp;
    s = end(s);
    expect(said(s, "is out of reach")).toBe(true);
    expect(j(s).hp).toBe(hp);
    expect(foe(s, "zombie").slot).toBe(3);
  });

  it("walking can be switched off", () => {
    withRules({ enemyMoves: false }, () => {
      const s = fight({ enemies: "scout", quiet: false });
      const sc = foe(s, "scout");
      sc.slot = 5;
      j(s).slot = 1;
      sc.stunned = 0;
      plan(sc, j(s).uid);
      planMoves(s);
      expect(sc.plan!.move).toBeUndefined();
    });
  });
});

describe("saves", () => {
  it("a v0.9 save loads with fresh level state", () => {
    const s = begun() as unknown as Record<string, unknown>;
    delete s.lvl;
    s.v = 9;
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m).not.toBeNull();
    expect(m!.lvl).toEqual(newLevelState());
    expect(m!.v).toBe(SAVE_VERSION);
  });
});
