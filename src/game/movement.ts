// v1.0: enemies that move along their own line.
//
// Until now an enemy kept the column it arrived in. Three kinds now walk,
// and every walk is telegraphed in the plan before the player acts:
//
// - Scout Mech: walks up to RULES.scoutSteps columns toward whatever it is
//   shooting, so it is never firing from long range.
// - Shield Mech: walks up to RULES.shieldSteps columns to stand beside the
//   most hurt packmate that has no cover, then fires as usual.
// - Melee mechs (CHASERS): an engaged melee mech can only strike within
//   RULES.meleeReach columns. If its target is out of reach when it acts,
//   because the target shifted away or was never close, it follows up to
//   RULES.chaseSteps columns and does not strike that turn. While still
//   closing it drifts a column toward its target.
//
// TENTATIVE: which kinds move, and how far, is a placeholder pick.

import { mtCannotWalk } from "./mt";
import { RULES, label, type UnitKind } from "./data";
import { is, jubey, living, log, unit } from "./core";
import { engaged } from "./pursuit";
import { coverFrom } from "./parts";
import { pressDue } from "./levels";
import type { GameState, Unit } from "./state";

/** Melee mechs that chase. R-8's Brawler and Breaker keep their scripted orders. */
export const CHASERS: UnitKind[] = ["infested", "zombie", "hunter", "nightmare", "deadframe"];

const MOVING_PLANS = ["attack", "missile", "shell", "approach", "rush"];

export function isChaser(u: Unit): boolean {
  return u.side === "enemy" && CHASERS.includes(u.kind);
}

/** Can this melee mech reach that target from where it stands? */
export function inReach(u: Unit, t: Unit): boolean {
  return Math.abs(u.slot - t.slot) <= RULES.meleeReach;
}

/** The free enemy column within `steps` of u that gets closest to `desired`. */
export function bestCol(state: GameState, u: Unit, desired: number, steps: number): number {
  const taken = new Set(living(state, "enemy").filter((x) => x.uid !== u.uid).map((x) => x.slot));
  const press = pressDue(state) ? state.lvl.press!.col : -1;
  let best = u.slot;
  for (let c = 0; c <= 5; c++) {
    if (c === u.slot || taken.has(c) || c === press) continue;
    if (Math.abs(c - u.slot) > steps) continue;
    const d = Math.abs(c - desired);
    const bd = Math.abs(best - desired);
    if (d < bd || (d === bd && Math.abs(c - u.slot) < Math.abs(best - u.slot))) best = c;
  }
  return best;
}

function reachable(state: GameState, u: Unit): Unit[] {
  return living(state, "friendly").filter((f) => !f.foam && !f.shutdown && !f.elevated && inReach(u, f));
}

/** Telegraph this turn's walks. Runs after every enemy has its plan. */
export function planMoves(state: GameState) {
  if (!RULES.enemyMoves) return;
  for (const u of living(state, "enemy")) {
    const p = u.plan;
    if (!p || !MOVING_PLANS.includes(p.type) || u.cap || (u.sealed ?? 0) > 0 || u.foam || u.stunned > 0) continue;
    const t = unit(state, p.targetUid);
    if (u.kind === "scout" && t && Math.abs(t.slot - u.slot) >= 2) {
      const c = bestCol(state, u, t.slot, RULES.scoutSteps);
      if (c !== u.slot) {
        p.move = c;
        p.note = `flanking to column ${c + 1}`;
      }
      continue;
    }
    if (u.kind === "shieldmech") {
      const c = shieldCol(state, u);
      if (c !== undefined) {
        p.move = c.col;
        p.note = `moving to cover the ${label(c.mate.kind)}`;
      }
      continue;
    }
    if (!isChaser(u)) continue;
    if (p.type === "attack" && engaged(u) && t && !inReach(u, t)) {
      const near = reachable(state, u).sort((a, b) => a.hp - b.hp || Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
      if (near) {
        p.targetUid = near.uid;
        continue;
      }
      const c = bestCol(state, u, t.slot, RULES.chaseSteps);
      u.plan = { type: "chase", targetUid: t.uid, move: c, note: `chasing the ${label(t.kind)}` };
      continue;
    }
    if (p.type === "approach" || p.type === "rush") {
      const goal = t ?? jubey(state) ?? living(state, "friendly")[0];
      if (!goal || inReach(u, goal)) continue;
      const c = bestCol(state, u, goal.slot, 1);
      if (c !== u.slot) p.move = c;
    }
  }
}

/** Where a Shield Mech should stand, and for whom. */
function shieldCol(state: GameState, u: Unit): { col: number; mate: Unit } | undefined {
  const mates = living(state, "enemy").filter((m) => m.uid !== u.uid && m.kind !== "shieldmech" && is(m, "mechanical") && m.kind !== "capsule" && m.hp < m.maxHp && !coverFrom(state, m));
  const mate = mates.sort((a, b) => b.maxHp - b.hp - (a.maxHp - a.hp) || Math.abs(a.slot - u.slot) - Math.abs(b.slot - u.slot))[0];
  if (!mate) return undefined;
  if (Math.abs(mate.slot - u.slot) === 1) return undefined;
  let pick: number | undefined;
  for (const want of [mate.slot - 1, mate.slot + 1]) {
    if (want < 0 || want > 5) continue;
    const c = bestCol(state, u, want, RULES.shieldSteps);
    if (c === want && (pick === undefined || Math.abs(c - u.slot) < Math.abs(pick - u.slot))) pick = c;
  }
  return pick === undefined ? undefined : { col: pick, mate };
}

function walk(state: GameState, u: Unit, to: number, why: string) {
  if (to === u.slot) return;
  const from = u.slot;
  u.slot = to;
  log(state, `${u.elite ?? label(u.kind)} ${why} column ${from + 1} to ${to + 1}.`);
}

/**
 * Before an enemy acts: take the walk it telegraphed, if the way is still
 * clear. Returns true when the walk was the whole action (a chase).
 */
export function moveBeforeAct(state: GameState, u: Unit): boolean {
  if (!RULES.enemyMoves) return false;
  const p = u.plan;
  if (!p) return false;
  if (u.stunned > 0 || u.foam || (u.sealed ?? 0) > 0 || (u.pacified ?? 0) > 0 || u.cap) return false;
  if (mtCannotWalk(state, u)) return false; // v1.5: pinned by a Wall Magnet or a legs hit, or in the Electro Grip
  if (p.move !== undefined && p.move !== u.slot) {
    const c = bestCol(state, u, p.move, Math.abs(p.move - u.slot));
    walk(state, u, c, p.type === "chase" ? "chases from" : "walks from");
  }
  if (p.type === "chase") {
    const t = unit(state, p.targetUid);
    log(state, `${u.elite ?? label(u.kind)} closes the gap${t && t.hp > 0 ? ` on the ${label(t.kind)}` : ""} instead of striking.`);
    return true;
  }
  // The target slipped away after the plan was made: follow, do not strike.
  if (isChaser(u) && p.type === "attack" && engaged(u)) {
    const t = unit(state, p.targetUid);
    if (t && t.hp > 0 && !inReach(u, t)) {
      const c = bestCol(state, u, t.slot, RULES.chaseSteps);
      log(state, `The ${label(t.kind)} is out of reach.`);
      walk(state, u, c, "lurches after it, from");
      return true;
    }
  }
  return false;
}
