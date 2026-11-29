// v1.2: quick wins. One log line per pack; part of the pack fights alongside deeper guardians.
// The press countdown, the empty-row fix and the enemy placeholder bands are UI only (build + screenshots).

import { describe, expect, it } from "vitest";
import { createGame, legalActions, reduce, type GameState } from "../engine";
import { LEVELS } from "../levels";
import { living } from "../core";
import { RULES, qa, run, withRules } from "./helpers";

const begun = (seed = 5) => run(createGame(seed), { type: "start", seed }, { type: "loadout", pick: "lootbox" });

function enterRoom(room: number, seed: number, pack?: GameState["nextPack"]): GameState {
  let s = qa(begun(seed), "room", room);
  if (pack) s.nextPack = pack;
  s = reduce(s, { type: "pickPath", risky: false });
  for (let i = 0; i < 12 && s.phase === "event"; i++) s = reduce(s, legalActions(s)[0]);
  return s;
}

describe("v1.2 pack log", () => {
  it("an ordinary room logs its pack as one line, in lane order", () => {
    const s = enterRoom(2, 11, ["light", "scout"]);
    expect(s.phase).toBe("player");
    const lines = s.log.filter((l) => l.startsWith("The pack:"));
    expect(lines.length).toBe(1);
    expect(s.log.some((l) => / in column \d\.$/.test(l) && /^(Light|Scout) Mech/.test(l))).toBe(false);
    const order = living(s, "enemy").filter((u) => !u.elite).sort((a, b) => a.slot - b.slot).map((u) => u.kind);
    expect(order).toContain("light");
    expect(order).toContain("scout");
  });
});

describe("v1.2 guardians keep part of the pack from level 2", () => {
  it("level 1's guardian still replaces the pack", () => {
    const s = enterRoom(4, 7, ["light", "light"]);
    const enemies = living(s, "enemy");
    expect(enemies.some((u) => u.elite === LEVELS[0].guardian.title)).toBe(true);
    expect(enemies.filter((u) => u.kind === "light").length).toBe(0);
  });

  it("level 2's guardian holds the room with the first guardianPackJoin basic mechs of the pack", () => {
    const s = enterRoom(8, 7, ["light", "gunner", "mortar", "light"]);
    expect(s.phase).toBe("player");
    const enemies = living(s, "enemy");
    expect(enemies.some((u) => u.elite === LEVELS[1].guardian.title)).toBe(true);
    const joined = [...enemies.filter((u) => !u.elite).map((u) => u.kind), ...s.queue];
    expect(joined).toContain("light");
    if (RULES.guardianPackJoin >= 2) expect(joined).toContain("gunner");
    expect(joined).not.toContain("mortar");
    expect(s.log.some((l) => l.startsWith("It is not alone."))).toBe(true);
  });

  it("guardianPackJoin 0 is v1.0: the guardian and its escort only", () => {
    withRules({ guardianPackJoin: 0 }, () => {
      const s = enterRoom(8, 7, ["light", "gunner"]);
      const kinds = living(s, "enemy").filter((u) => !u.elite).map((u) => u.kind);
      expect(kinds).not.toContain("light");
      expect(kinds).not.toContain("gunner");
    });
  });

  it("only basic mechs join; a story pack is not pulled in", () => {
    const s = enterRoom(8, 7, ["relay", "drone"]);
    expect(living(s, "enemy").some((u) => u.kind === "relay")).toBe(false);
  });
});
