// v1.7: the dungeon map. It writes down the halls offered, the one taken, what happened
// in it and what followed, and keeps the hall passed by for a later ability. It never
// changes play.

import { RETURN_ITEMS } from "../content18";
import { describe, expect, it } from "vitest";
import { createGame, migrate, reduce, type Action, type GameState } from "../engine";
import { botMove, CAREFUL, GREEDY, playRun } from "../bot";
import { deal, living } from "../core";
import { BODY } from "../giants";
import { mapAfter, mapFightEnd, mapRoomAt, packText, unchosenHalls } from "../map";
import { qa, RULES, sane } from "./helpers";
import type { GiantKind } from "../state";

const begin = (seed = 5) => reduce(reduce(createGame(seed), { type: "start", seed }), { type: "loadout", pick: "buddy" });

describe("v1.7 the map: what it writes down", () => {
  it("a room's two halls go on the map when its route opens, undecided, with the pack behind them", () => {
    const s = begin();
    expect(s.phase).toBe("route");
    expect(s.map).toHaveLength(1);
    const r = s.map![0];
    expect(r).toMatchObject({ room: 1, level: 1 });
    expect(r.took).toBeUndefined();
    expect(r.pack).toEqual(s.nextPack);
  });
  it("records the hall taken", () => {
    for (const risky of [false, true]) {
      const s = reduce(begin(), { type: "pickPath", risky });
      expect(mapRoomAt(s, 1)?.took).toBe(risky ? "red" : "normal");
    }
  });
  it("a pick refused outside the route changes nothing", () => {
    let s = reduce(begin(), { type: "pickPath", risky: false });
    const before = JSON.stringify(s.map);
    s = reduce(s, { type: "pickPath", risky: true });
    expect(JSON.stringify(s.map)).toBe(before);
  });
  it("names the pack fought: most common first", () => {
    expect(packText(["light", "infested", "light", "drone"])).toBe("Light ×2, Infested, Drone");
    expect(packText([])).toBe("");
  });
  it("a giant's fight is written down with how it ended", () => {
    for (const kind of ["batterer", "barger", "deadstick"] as GiantKind[]) {
      let s = qa(qa(begin(), "room", 6), "giant", 0, kind);
      const r = mapRoomAt(s, s.room)!;
      expect(r.notes?.find((n) => n.k === "giant")?.t).toMatch(kind === "deadstick" ? /Deadstick/ : new RegExp(kind, "i"));
      // it falls: the next step finds the room clear and opens the reward
      deal(s, living(s, "enemy").find((u) => u.gpart === BODY[kind])!, 999, "test", { pierce: 99 });
      s = reduce(s, { type: "endTurn" });
      expect(s.phase).not.toBe("player");
      expect(mapRoomAt(s, s.room)!.notes?.find((n) => n.k === "giant")?.x).toBe("fell");
    }
  });
  it("a giant that leaves is written down as gone", () => {
    const s = qa(qa(begin(), "room", 6), "giant", 0, "deadstick");
    s.giant!.gone = true;
    mapFightEnd(s);
    expect(mapRoomAt(s, s.room)!.notes?.find((n) => n.k === "giant")?.x).toBe("left");
  });
  it("the hall passed by is kept, with what waited behind it, for a later ability", () => {
    let s = reduce(begin(), { type: "pickPath", risky: true });
    const pack = mapRoomAt(s, 1)!.pack!;
    expect(unchosenHalls(s)).toEqual([{ room: 1, level: 1, risky: false, pack }]);
    s = reduce(begin(), { type: "pickPath", risky: false });
    expect(unchosenHalls(s)[0].risky).toBe(true);
  });
});

describe("v1.7 the map over whole runs", () => {
  const runs = (style: typeof GREEDY, seeds: number) => Array.from({ length: seeds }, (_, i) => playRun(i * 7919 + 13, style).final);
  it("every room reached is on the map once, in order, with the hall taken", () => {
    for (const s of runs({ ...GREEDY, legs: 3 }, 10)) {
      const rooms = (s.map ?? []).map((r) => r.room);
      expect(rooms).toEqual(Array.from({ length: s.room }, (_, i) => i + 1));
      for (const r of s.map!) {
        expect(r.took, `room ${r.room}`).toBeDefined();
        expect(r.level).toBe(Math.ceil(r.room / RULES.deconEvery));
        expect(!!r.guardian).toBe(r.room % RULES.deconEvery === 0);
      }
    }
  }, 60_000);
  it("what followed each room: a Tech Stop, or the Decon Bay's choice on the guardian's room", () => {
    for (const s of runs({ ...CAREFUL, legs: 2 }, 10)) {
      const last = s.map!.at(-1)!;
      for (const r of s.map!) {
        if (r === last) continue;
        expect(r.after, `room ${r.room}`).toBe(r.guardian ? "deeper" : "tech");
      }
      if (s.phase === "dead") expect(last.fell).toBe(true);
      if (s.phase === "win") expect(last.after).toBe("clean");
    }
  }, 60_000);
  it("every fight is named, and every giant or guardian beaten says so", () => {
    let giants = 0;
    let recoveries = 0;
    for (const s of runs({ ...GREEDY, legs: 3 }, 14)) {
      recoveries += s.log.filter((l) => /recover|pod|escape/i.test(l)).length;
      for (const r of s.map!) {
        const fights = (r.notes ?? []).filter((n) => ["fight", "giant", "riflemen", "guardian"].includes(n.k));
        if (!r.fell) expect(fights.length, `room ${r.room}`).toBeGreaterThan(0);
        for (const n of fights) {
          if (n.k === "giant") {
            giants += 1;
            if (!r.fell) expect(["fell", "left"]).toContain(n.x);
          }
          if (n.k === "guardian" && !r.fell) expect(n.x).toBe("beaten");
        }
        // the recovery screen after a fight is not a room and never shows
        expect((r.notes ?? []).some((n) => n.t.startsWith("COMBAT COMPLETE"))).toBe(false);
      }
    }
    expect(giants).toBeGreaterThan(0);
    expect(recoveries).toBeGreaterThan(0); // and there were recovery screens to leave out
  }, 60_000);
  // v1.8 made the map load-bearing for one thing: going back to a missed hall reads it. So both runs
  // are kept from holding a Return; with none to spend, writing the map must change nothing.
  it("never changes play: a run with its map wiped after every step plays out the same (no Returns)", () => {
    for (const seed of [3, 11, 29]) {
      const go = (wipe: boolean) => {
        let s = reduce({ seed, best: 0 } as GameState, { type: "start", seed });
        for (let i = 0; i < 4000 && s.phase !== "dead" && s.phase !== "win"; i++) {
          s = reduce(s, botMove(s, { ...GREEDY, legs: 2 }));
          s.returns = 0;
          s.items = s.items.filter((x) => !RETURN_ITEMS.includes(x.id));
          if (wipe) delete s.map;
        }
        return s;
      };
      const a = go(false);
      const b = go(true);
      expect(b.rng).toBe(a.rng);
      expect(b.room).toBe(a.room);
      expect(b.phase).toBe(a.phase);
      expect(b.log).toEqual(a.log);
    }
  }, 60_000);
  it("only ever reads the run, never its dice", () => {
    const s = begin(9);
    const t = structuredClone(s);
    mapAfter(s, t, { type: "pickPath", risky: true } as Action, () => "x");
    expect(t.rng).toBe(s.rng);
  });
});

describe("v1.7 the map and saves", () => {
  it("survives a save and reload", () => {
    const s = sane(reduce(begin(), { type: "pickPath", risky: true }));
    expect(mapRoomAt(s, 1)?.took).toBe("red");
  });
  it("a save from before the map loads, plays on, and starts its map at the next room", () => {
    let s = playRun(7919 * 2 + 13, { ...CAREFUL, legs: 1 }, 300).final;
    if (s.phase === "dead" || s.phase === "win") s = begin(13);
    const old = sane(s) as GameState;
    delete old.map;
    const m = migrate(old) as GameState;
    expect(m).toBeTruthy();
    let t = m;
    const from = t.room;
    for (let i = 0; i < 400 && t.room < from + 2 && t.phase !== "dead" && t.phase !== "win"; i++) t = reduce(t, botMove(t, CAREFUL));
    if (t.room > from) expect(t.map?.[0]?.room).toBe(from + 1);
  });
});
