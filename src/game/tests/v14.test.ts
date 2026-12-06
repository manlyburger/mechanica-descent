// v1.4: the service record and run codes, ported from Deep Blue Sea (Record96, update 96; SaveCode, update 107).

import { describe, expect, it } from "vitest";
import { createGame, legalActions, reduce, SAVE_VERSION, type GameState } from "../engine";
import { living } from "../core";
import { LEVELS } from "../levels";
import { playRun, CAREFUL } from "../bot";
import {
  applyRun,
  blankRecord,
  cleanRecord,
  guardianMemory,
  packStatus,
  runMeta,
  runSummary,
  seedFromBest,
  type ServiceRecord,
} from "../record";
import { decode, encode, find, readCode, recordCode, runCode, seedCode } from "../savecode";
import { RULES, findSeed, qa, run, said, sane } from "./helpers";

const OPEN: ServiceRecord = { ...blankRecord(), runs: 3, clean: 1, deepestLevel: 2, deepestRoom: 6, bestRoom: 4, custody: 1 };
const start = (record?: ServiceRecord, seed = 5, runId = "r1") => run(createGame(seed), { type: "start", seed, runId, record });

function enterRoom(s: GameState, room: number): GameState {
  s = qa(s, "room", room);
  s.lvl.guardianRoom = false;
  s = reduce(s, { type: "pickPath", risky: false });
  for (let i = 0; i < 12 && s.phase === "event"; i++) s = reduce(s, legalActions(s)[0]);
  return s;
}

describe("service record", () => {
  it("a blank record opens no package, and the loadout offers only the three old picks", () => {
    const s = start();
    expect(s.meta?.packs).toEqual([]);
    const picks = legalActions(s).filter((a) => a.type === "loadout").map((a) => (a as { pick: string }).pick);
    expect(picks).toEqual(["lootbox", "mine", "buddy"]);
    expect(packStatus(blankRecord()).every((p) => !p.ok && p.why?.startsWith("Locked"))).toBe(true);
  });

  it("each package opens on its own milestone", () => {
    const ids = (r: Partial<ServiceRecord>) => runMeta({ ...blankRecord(), ...r }).packs;
    expect(ids({ deepestLevel: 2 })).toEqual(["satchel"]);
    expect(ids({ custody: 1 })).toEqual(["warden"]);
    expect(ids({ clean: 1 })).toEqual(["veteran"]);
    expect(ids(OPEN)).toEqual(["satchel", "warden", "veteran"]);
  });

  it("a locked package is refused: the run stays on the loadout screen", () => {
    const s = reduce(start(), { type: "loadout", pick: "veteran" });
    expect(s.phase).toBe("loadout");
    expect(s.jubeyMax).toBe(RULES.startHp);
  });

  it("Salvor's Satchel: a Scrap Shepherd and its Scrap, in place of the other picks", () => {
    const s = reduce(start(OPEN), { type: "loadout", pick: "satchel" });
    expect(s.deck.filter((c) => c.id === "SHEPHERD")).toHaveLength(1);
    expect(s.scrap).toBe(RULES.satchelScrap);
    expect(s.loadoutAd).toEqual([]);
    expect(living(s, "friendly").some((u) => u.kind === "robobuddy")).toBe(false);
    expect(s.meta?.pick).toBe("satchel");
  });

  it("Warden's Kit: a Clampjaw, Lockbands and Scrap", () => {
    const s = reduce(start(OPEN), { type: "loadout", pick: "warden" });
    expect(s.deck.some((c) => c.id === "CLAMPJAW")).toBe(true);
    expect(s.deck.some((c) => c.id === "LOCKBANDS")).toBe(true);
    expect(s.scrap).toBe(RULES.wardenScrap);
  });

  it("Veteran's Rig: Jubey starts with more max HP and full", () => {
    const s = findSeed((seed) => reduce(start(OPEN, seed), { type: "loadout", pick: "veteran" }), (t) => t.units.some((u) => u.kind === "jubey"));
    const jb = s.units.find((u) => u.kind === "jubey")!;
    expect(s.jubeyMax).toBe(RULES.startHp + RULES.veteranHp);
    expect(jb.maxHp).toBe(RULES.startHp + RULES.veteranHp);
  });

  it("the three old picks are unchanged by a record", () => {
    for (const pick of ["lootbox", "mine", "buddy"] as const) {
      const a = reduce(start(undefined, 9), { type: "loadout", pick });
      const b = reduce(start(OPEN, 9), { type: "loadout", pick });
      expect(sane({ ...b, meta: undefined })).toEqual(sane({ ...a, meta: undefined }));
    }
  });

  it("a finished run is applied once, and an unfinished one not at all", () => {
    const s = reduce(start(OPEN), { type: "loadout", pick: "lootbox" });
    expect(applyRun(blankRecord(), runSummary(s)).runs).toBe(0);
    const won = { ...s, phase: "win", room: 4 } as GameState;
    won.lvl = { ...won.lvl, beaten: ["FOREMAN"] };
    won.tally = { ...won.tally, decons: 1, custody: 2 };
    const r1 = applyRun(blankRecord(), runSummary(won));
    expect(r1).toMatchObject({ runs: 1, clean: 1, lost: 0, bestRoom: 4, deepestRoom: 4, deepestLevel: 1, decons: 1, custody: 2 });
    expect(r1.guardians.FOREMAN).toEqual({ met: 1, beaten: 1, lost: 0, last: "beaten" });
    expect(r1.last).toEqual({ clean: true, room: 4, pick: "lootbox" });
    expect(applyRun(r1, runSummary(won))).toEqual(r1);
  });

  it("dying in a guardian's room counts against that guardian", () => {
    const s = start();
    const dead = { ...s, phase: "dead", room: 8, runId: "r2" } as GameState;
    dead.lvl = { ...dead.lvl, guardianRoom: true, guardianDown: false, beaten: ["FOREMAN"] };
    const r = applyRun(blankRecord(), runSummary(dead));
    expect(r).toMatchObject({ runs: 1, clean: 0, lost: 1, bestRoom: 0, deepestRoom: 8, deepestLevel: 2 });
    expect(r.guardians["LINE BOSS"]).toEqual({ met: 1, beaten: 0, lost: 1, last: "lost" });
    expect(runMeta(r).packs).toEqual(["satchel"]);
  });

  it("a damaged or hand-edited record is cleaned, not trusted", () => {
    const r = cleanRecord({ v: 1, runs: -4, clean: "2", bestRoom: 1e3, guardians: { FOREMAN: { met: 2, last: "boss" }, NOPE: { met: 9 } }, ids: [1, "a"], last: { pick: "laser" } });
    expect(r.runs).toBe(0);
    expect(r.clean).toBe(2);
    expect(r.guardians.FOREMAN).toEqual({ met: 2, beaten: 0, lost: 0, last: null });
    expect(r.guardians.NOPE).toBeUndefined();
    expect(r.ids).toEqual(["a"]);
    expect(r.last?.pick).toBeNull();
    expect(cleanRecord("junk")).toEqual(blankRecord());
    expect(cleanRecord({ v: 2, runs: 5 })).toEqual(blankRecord());
  });

  it("a clean exit from before v1.4 seeds the record once", () => {
    const r = seedFromBest(blankRecord(), 8);
    expect(r).toMatchObject({ runs: 1, clean: 1, bestRoom: 8, deepestRoom: 8, deepestLevel: 2 });
    expect(runMeta(r).packs).toEqual(["satchel", "veteran"]);
    expect(seedFromBest(r, 12)).toEqual(r);
  });

  it("a run started with a record and played by the bot ends on the record", () => {
    const res = playRun(31, { ...CAREFUL, loadout: "warden", record: OPEN });
    expect(res.final.meta?.pick).toBe("warden");
    const r = applyRun(OPEN, runSummary(res.final));
    expect(r.runs).toBe(OPEN.runs + 1);
  });
});

describe("guardians remember", () => {
  const beatenForeman: ServiceRecord = { ...blankRecord(), guardians: { FOREMAN: { met: 1, beaten: 1, lost: 0, last: "beaten" } } };

  it("every guardian has a line for each way the last meeting went", () => {
    for (const l of LEVELS) {
      expect(guardianMemory({ ...blankRecord(), guardians: { [l.guardian.title]: { met: 1, beaten: 1, lost: 0, last: "beaten" } } }, l.guardian.title)).toBeTruthy();
      expect(guardianMemory({ ...blankRecord(), guardians: { [l.guardian.title]: { met: 1, beaten: 0, lost: 1, last: "lost" } } }, l.guardian.title)).toBeTruthy();
    }
    expect(guardianMemory(blankRecord(), "FOREMAN")).toBeNull();
  });

  it("FOREMAN's room shows the line once, and FOREMAN is the same machine", () => {
    const line = guardianMemory(beatenForeman, "FOREMAN")!;
    const make = (rec?: ServiceRecord) => (seed: number) => enterRoom(reduce(start(rec, seed), { type: "loadout", pick: "lootbox" }), 4);
    const s = findSeed(make(beatenForeman), (t) => t.phase === "player");
    expect(said(s, line)).toBe(true);
    expect(s.meta?.said).toEqual(["FOREMAN"]);
    const g = living(s, "enemy").find((u) => u.elite)!;
    expect(g.maxHp).toBe(LEVELS[0].guardian.hp);
    expect(g.atk).toBe(LEVELS[0].guardian.atk);
    const plain = make()(s.seed);
    expect(said(plain, line)).toBe(false);
    expect(living(plain, "enemy").map((u) => [u.kind, u.hp, u.slot])).toEqual(living(s, "enemy").map((u) => [u.kind, u.hp, u.slot]));
  });
});

describe("run codes", () => {
  const mid = () => enterRoom(reduce(start(OPEN, 11), { type: "loadout", pick: "buddy" }), 2);

  it("a run survives the trip through a code, exactly", async () => {
    const s = mid();
    const code = await runCode(s);
    expect(code.startsWith("MDX1.g.")).toBe(true);
    const back = await readCode(code);
    expect(back.kind).toBe("run");
    if (back.kind !== "run") return;
    expect(back.state.fromCode).toBe(true);
    expect(sane({ ...back.state, fromCode: undefined })).toEqual(sane(s));
    // and it keeps playing the same way
    const a = legalActions(s)[0];
    expect(sane({ ...reduce(back.state, a), fromCode: undefined })).toEqual(sane(reduce(s, a)));
  });

  it("is found inside a pasted message, wrapped across lines", async () => {
    const code = await runCode(mid());
    const wrapped = code.replace(/(.{60})/g, "$1\n");
    const back = await readCode(`here's my run, it crashed on room 2:\n\n${wrapped}\n\nthanks!`);
    expect(back.kind).toBe("run");
  });

  it("a cut-short, damaged or foreign code says what is wrong in words", async () => {
    const code = await runCode(mid());
    await expect(readCode(code.slice(0, code.length - 40))).rejects.toThrow(/cut short/);
    await expect(readCode("no code here")).rejects.toThrow(/no run code/);
    const [p, k, n, body] = code.split(".");
    await expect(readCode([p, k, n, "A" + body.slice(1)].join("."))).rejects.toThrow(/damaged/);
    const notOurs = await encode({ hello: "world" });
    await expect(readCode(notOurs)).rejects.toThrow(/not a Descent code/);
    const future = await encode({ k: "run", v: SAVE_VERSION + 1, s: { ...mid(), v: SAVE_VERSION + 1 } });
    await expect(readCode(future)).rejects.toThrow(/newer version/);
    const broken = await encode({ k: "run", v: SAVE_VERSION, s: { v: SAVE_VERSION, deck: [] } });
    await expect(readCode(broken)).rejects.toThrow(/cannot read/);
  });

  it("works where the browser cannot compress", async () => {
    const keep = globalThis.CompressionStream;
    // @ts-expect-error simulate an old browser
    delete globalThis.CompressionStream;
    try {
      const code = await seedCode(4242);
      expect(code.startsWith("MDX1.j.")).toBe(true);
      expect(await readCode(code)).toEqual({ kind: "seed", seed: 4242 });
    } finally {
      globalThis.CompressionStream = keep;
    }
  });

  it("a seed code starts that seed fresh, and a record code carries the record", async () => {
    expect(await readCode(await seedCode(77))).toEqual({ kind: "seed", seed: 77 });
    await expect(readCode(await encode({ k: "seed", seed: -1 }))).rejects.toThrow(/not a seed/);
    const r = applyRun(OPEN, { id: "x", clean: true, over: true, room: 8, level: 2, decons: 2, custody: 0, beaten: ["FOREMAN", "LINE BOSS"], lostTo: null, pick: "veteran" });
    expect(await readCode(await recordCode(r))).toEqual({ kind: "record", record: r });
  });

  it("find() and decode() take any prefix, as in Deep Blue Sea", async () => {
    const code = await encode({ a: 1 }, "DBS1");
    expect(find(code, "MDX1")).toBeNull();
    expect(await decode(code, "DBS1")).toEqual({ a: 1 });
  });

  it("an early-run code is small enough to paste", async () => {
    const code = await runCode(mid());
    expect(code.length).toBeLessThan(20_000);
  });
});
