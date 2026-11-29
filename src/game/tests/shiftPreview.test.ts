import { expect, it } from "vitest";
import { shiftPreview } from "../../ui/shiftPreview";
import { RULES, fight, foe, j } from "./helpers";

it("previews a chase and a remaining shot without changing the game or its rolls", () => {
  const s = fight({ enemies: "infested,light", quiet: false });
  const rig = j(s);
  rig.slot = 2;
  const melee = foe(s, "infested");
  melee.slot = 1;
  melee.prox = RULES.proxEngaged;
  melee.plan = { type: "attack", targetUid: rig.uid };
  foe(s, "light").plan = { type: "attack", targetUid: rig.uid };
  const saved = JSON.stringify(s);
  expect(shiftPreview(s, rig, 3).join(" ")).toMatch(/chases instead of striking/);
  expect(shiftPreview(s, rig, 3).join(" ")).toMatch(/plans a shot at Jubey/);
  expect(shiftPreview(s, rig, 1).join(" ")).toMatch(/plans a strike/);
  expect(JSON.stringify(s)).toBe(saved);
});

it("distinguishes clearing the press from moving into mortar splash", () => {
  const s = fight({ enemies: "mortar", quiet: false });
  const rig = j(s);
  rig.slot = 2;
  s.lvl.press = { col: 2, at: s.turn };
  foe(s).plan = { type: "shell", col: 4 };
  expect(shiftPreview(s, rig, 3)).toEqual(["Clears the press column.", "Mortar Mech: inside shell splash range."]);
});
