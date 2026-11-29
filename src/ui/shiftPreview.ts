import { RULES, label } from "../game/data";
import { is, living } from "../game/core";
import { inReach, isChaser } from "../game/movement";
import { coverFrom } from "../game/parts";
import { engaged } from "../game/pursuit";
import type { GameState, Unit } from "../game/state";

/** Describe visible plans at the destination, without rerolling plans or predicting hits. */
export function shiftPreview(state: GameState, mover: Unit, slot: number): string[] {
  const dest = { ...mover, slot };
  const lines: string[] = [];
  const press = state.lvl.press;
  if (press && !mover.elevated) {
    if (press.col === slot) lines.push(press.at === state.turn ? "Press slams here this turn." : `Under the press until turn ${press.at}, when it slams.`);
    else if (press.col === mover.slot) lines.push("Clears the press column.");
  }
  const oldCover = coverFrom(state, mover);
  const cover = coverFrom(state, dest);
  if (cover) lines.push(`${label(cover.kind)} provides cover against direct fire.`);
  else if (oldCover) lines.push(`Leaves cover from ${label(oldCover.kind)}.`);

  for (const enemy of living(state, "enemy")) {
    const p = enemy.plan;
    if (!p || enemy.cap || enemy.foam || enemy.stunned > 0 || (enemy.sealed ?? 0) > 0 || (enemy.pacified ?? 0) > 0) continue;
    const name = enemy.elite ?? label(enemy.kind);
    if (p.type === "shell" && p.col !== undefined) {
      const distance = Math.abs(slot - p.col);
      if (distance === 0) lines.push(`${name}: inside the marked shell column.`);
      else if (distance === 1) lines.push(`${name}: inside shell splash range.`);
      else if (Math.abs(mover.slot - p.col) <= 1) lines.push(`Clears ${name}'s shell and splash.`);
      continue;
    }
    if (p.targetUid !== mover.uid) continue;
    if (p.type === "chase" || (p.type === "attack" && RULES.enemyMoves && isChaser(enemy) && engaged(enemy) && !inReach(enemy, dest))) {
      lines.push(`${name} chases instead of striking.`);
    } else if (p.type === "attack" || p.type === "missile") {
      const attack = p.type === "missile" ? "a missile" : is(enemy, "melee") ? "a strike" : "a shot";
      lines.push(`${name} still plans ${attack} at Jubey.`);
    } else if (p.type === "approach" || p.type === "rush") {
      lines.push(`${name} plans to close in.`);
    }
  }
  return lines.length ? lines : ["No change to announced threats or cover."];
}
