// v1.8: elite pack mechs, hall hazards shown before you choose, going back to a missed
// hall with Returns from cards and items, and the Wrong Hallway's rooms on the map.

import { describe, expect, it } from "vitest";
import { createGame, legalActions, migrate, reduce, type GameState } from "../engine";
import { botMove, CAREFUL, GREEDY, playRun } from "../bot";
import { deal, living, spawn } from "../core";
import { champions, champOdds, makeChamp, missedHalls, returnsLeft, rollHalls } from "../content18";
import { longRangeFor } from "../levels";
import { mapRoomAt } from "../map";
import { newItem } from "../pilots";
import { end, play, qa, RULES, said, sane, withRules } from "./helpers";

const begin = (seed = 5) => reduce(reduce(createGame(seed), { type: "start", seed }), { type: "loadout", pick: "buddy" });
/** Play on with the careful bot until the route opens on the next room (or the run ends). */
function toNextRoute(s: GameState): GameState {
  const room = s.room;
  for (let i = 0; i < 3000; i++) {
    if (s.phase === "dead" || s.phase === "win") return s;
    if (s.phase === "route" && s.room > room) return s;
    const a = s.phase === "route" ? { type: "pickPath" as const, risky: false } : botMove(s, CAREFUL);
    s = reduce(s, a);
  }
  return s;
}
/** Play the current fight out until the route is back (a revisit's end). */
function toRoute(s: GameState): GameState {
  for (let i = 0; i < 3000 && s.phase !== "route" && s.phase !== "dead"; i++) s = reduce(s, botMove(s, CAREFUL));
  return s;
}

describe("v1.8 elite pack mechs", () => {
  it("start at room 5 and grow likelier deeper, to a cap", () => {
    expect(champOdds(RULES.champFromRoom - 1)).toBe(0);
    expect(champOdds(RULES.champFromRoom)).toBe(RULES.champChance);
    expect(champOdds(RULES.champFromRoom + 3)).toBeGreaterThan(RULES.champChance);
    expect(champOdds(200)).toBe(RULES.champMax);
  });
  it("each twist does what its card says", () => {
    const s = qa(begin(), "fight", 0, "light");
    const u = living(s, "enemy")[0];
    const { armor, atk, hp } = u;
    makeChamp(u, "plated");
    expect(u.armor).toBe(armor + RULES.champArmor);
    const v = spawn(s, "light", "enemy", 4);
    makeChamp(v, "ace");
    expect(v.atk).toBe(atk + RULES.champAtk);
    expect(v.hp).toBe(hp + RULES.champHp);
  });
  it("only basic pack mechs, never more than the cap, and on side dice", () => {
    withRules({ champChance: 1, champMax: 1 }, () => {
      const s = qa(qa(begin(), "room", 6), "fight", 0, "light,light,infested,gunner");
      for (const u of living(s, "enemy")) u.champ = undefined;
      const rng = s.rng;
      champions(s, living(s, "enemy"));
      expect(s.rng).toBe(rng);
      const champs = living(s, "enemy").filter((u) => u.champ);
      expect(champs).toHaveLength(RULES.champCap);
      expect(champs.every((u) => u.kind !== "infested")).toBe(true);
    });
  });
  it("pays when it goes; a Volatile one hits what stands in its column", () => {
    let s = qa(begin(), "fight", 0, "light");
    const u = living(s, "enemy")[0];
    makeChamp(u, "volatile");
    const jj = s.units.find((x) => x.kind === "jubey")!;
    jj.slot = u.slot;
    const hp = jj.hp;
    const scrap = s.scrap;
    deal(s, u, 99, "test", { pierce: 99 });
    expect(s.scrap).toBeGreaterThanOrEqual(scrap + RULES.champScrap);
    expect(jj.hp).toBe(hp - RULES.champBlast);
    expect(said(s, "core goes up")).toBe(true);
    s = sane(s);
  });
  it("a Patched one mends after its turn", () => {
    let s = qa(begin(), "fight", 0, "light", );
    const u = living(s, "enemy")[0];
    makeChamp(u, "patched");
    u.hp -= 2;
    const hp = u.hp;
    s = end(s);
    const v = s.units.find((x) => x.uid === u.uid)!;
    expect(v.hp).toBe(hp + RULES.champPatch);
  });
  it("turn up in real deep runs", () => {
    let n = 0;
    for (let i = 0; i < 12; i++) n += playRun(i * 7919 + 13, { ...GREEDY, legs: 3 }).final.log.filter((l) => l.startsWith("An elite in the pack")).length;
    expect(n).toBeGreaterThan(0);
  }, 60_000);
});

describe("v1.8 hall hazards", () => {
  it("none before room 2; then either hall may carry one, never its level's own, on side dice", () => {
    const s = begin();
    expect(s.halls).toBeUndefined();
    withRules({ hallHazard: 1 }, () => {
      for (const room of [2, 5, 9, 13]) {
        const t = qa(begin(), "room", room);
        const rng = t.rng;
        rollHalls(t);
        expect(t.rng).toBe(rng);
        expect(t.halls?.normal).toBeDefined();
        expect(t.halls?.red).toBeDefined();
        const own = ["none", "none", "press", "fog", "seep"][Math.ceil(room / 4)] as string;
        expect([t.halls!.normal, t.halls!.red]).not.toContain(own);
      }
    });
  });
  it("the hall you take brings its hazard into the fight, and the map keeps both", () => {
    let s = toNextRoute(begin());
    s.halls = { normal: "cache", red: "dark" };
    s.map!.at(-1)!.hz = { ...s.halls };
    s = reduce(s, { type: "pickPath", risky: false });
    expect(s.hallHazard).toBe("cache");
    expect(mapRoomAt(s, s.room)?.hz).toEqual({ normal: "cache", red: "dark" });
  });
  it("a Parts cache pays when the room is clear", () => {
    let s = qa(begin(), "fight", 0, "light");
    s.hallHazard = "cache";
    const scrap = s.scrap;
    for (const u of living(s, "enemy")) u.hp = 0;
    s = end(s);
    expect(s.phase).not.toBe("player");
    expect(said(s, "parts cache")).toBe(true);
    expect(s.scrap).toBeGreaterThanOrEqual(scrap + RULES.cacheScrap);
  });
  it("Coolant fog in a hall shortens enemy aim like the level's fog", () => {
    const s = begin();
    expect(longRangeFor(s)).toBe(RULES.longRange);
    s.hallHazard = "fog";
    expect(longRangeFor(s)).toBe(RULES.fogRange);
  });
});

describe("v1.8 going back to a missed hall", () => {
  it("Retrace and Survey of the Old Route give Returns", () => {
    let s = qa(qa(begin(), "fight", 0, "light"), "hand", undefined, "RETRACE,OLDROUTE");
    s = qa(s, "energy", 9);
    s = play(s, "RETRACE");
    expect(returnsLeft(s)).toBe(1);
    s = play(s, "OLDROUTE");
    expect(returnsLeft(s)).toBe(3);
  });
  it("items carry Returns as charges, spent after the cards' Returns", () => {
    const s = begin();
    s.items.push(newItem(s, "backtrace"), newItem(s, "pathcore"));
    expect(returnsLeft(s)).toBe(4);
  });
  it("is offered only between rooms, with a Return, for halls passed by", () => {
    let s = toNextRoute(begin());
    expect(legalActions(s).some((a) => a.type === "revisit")).toBe(false);
    s.returns = 1;
    expect(missedHalls(s)).toEqual([{ room: 1, risky: true }]);
    expect(legalActions(s)).toContainEqual({ type: "revisit", room: 1 });
  });
  it("goes back, fights what waited there, and comes back to the same room's choice", () => {
    let s = toNextRoute(begin());
    if (s.phase !== "route") return;
    const room = s.room;
    const pack = mapRoomAt(s, 1)!.pack!;
    s.returns = 1;
    s = reduce(s, { type: "revisit", room: 1 });
    expect(s.phase).toBe("player");
    expect(s.revisit).toEqual({ room: 1, risky: true });
    expect(s.pathRisky).toBe(true);
    const foes = [...living(s, "enemy").map((u) => u.kind), ...s.queue].filter((k) => k !== "drone");
    expect(foes.length).toBeGreaterThanOrEqual(pack.length);
    expect(returnsLeft(s)).toBe(0);
    s = toRoute(s);
    if (s.phase === "dead") return;
    expect(s.phase).toBe("route");
    expect(s.room).toBe(room);
    expect(s.revisit).toBeUndefined();
    const r = mapRoomAt(s, 1)!;
    expect(r.back).toBeDefined();
    expect(r.back!.notes?.some((n) => n.k === "fight")).toBe(true);
    expect(missedHalls(s)).toEqual([]);
    // the room's own choice is still there
    s = reduce(s, { type: "pickPath", risky: true });
    expect(mapRoomAt(s, room)!.took).toBe("red");
  });
  it("cannot go back to the same hall twice, or without a Return", () => {
    let s = toNextRoute(begin());
    s = reduce(s, { type: "revisit", room: 1 });
    expect(s.phase).toBe("route");
    s.returns = 1;
    s = toRoute(reduce(s, { type: "revisit", room: 1 }));
    if (s.phase === "dead") return;
    s.returns = 1;
    const t = reduce(s, { type: "revisit", room: 1 });
    expect(t.phase).toBe("route");
    expect(t.returns).toBe(1);
  });
  it("the bot uses Returns, and a mid-revisit save reloads", () => {
    let revisits = 0;
    for (let seed = 1; seed <= 6; seed++) {
      let s = reduce({ seed, best: 0 } as GameState, { type: "start", seed });
      for (let i = 0; i < 4000 && s.phase !== "dead" && s.phase !== "win" && s.room < 6; i++) {
        if (s.phase === "route" && s.room === 3 && s.returns === undefined) s.returns = 1;
        const a = botMove(s, CAREFUL);
        if (a.type === "revisit") revisits += 1;
        s = reduce(s, a);
        if (s.revisit && s.phase === "player") s = sane(s);
      }
    }
    expect(revisits).toBeGreaterThan(0);
  }, 60_000);
});

describe("v1.8 the Wrong Hallway on the map", () => {
  it("its rooms are written down off the hall they branch from", () => {
    let found = 0;
    for (let i = 0; i < 30 && found === 0; i++) {
      const s = playRun(i * 7919 + 13, { ...GREEDY, legs: 3 }).final;
      for (const r of s.map ?? []) {
        if (!r.wh?.length) continue;
        found += 1;
        expect(r.took).toBeDefined();
        expect(r.notes?.some((n) => /hallway/i.test(n.t))).toBe(true);
        for (const t of r.wh) expect(t.length).toBeGreaterThan(0);
      }
    }
    expect(found).toBeGreaterThan(0);
  }, 60_000);
});

describe("v1.8 saves", () => {
  it("a save from before v1.8 loads and plays", () => {
    const s = sane(toNextRoute(begin())) as Partial<GameState>;
    delete s.halls;
    delete s.hallHazard;
    delete s.returns;
    delete s.revisit;
    const m = migrate(s as GameState) as GameState;
    expect(m).toBeTruthy();
    expect(() => toNextRoute(m)).not.toThrow();
  });
});
