// v1.8 (Prompt 24): elite pack mechs, hall hazards shown before you choose, and going
// back to a hall you passed by. Names, lines and numbers are placeholders (TENTATIVE).

import { addScrap, chance, deal, jubey, living, log, pick, repair, spawn } from "./core";
import { label, RULES, type UnitKind } from "./data";
import { sideRoll } from "./dragon";
import { freeEnemySlot } from "./core";
import { levelFor } from "./levels";
import { mapRoomAt } from "./map";
import { addContamination } from "./core";
import type { ChampKind, GameState, HallHazard, ItemInst, Unit } from "./state";

// ---------- elites ----------

export const CHAMP_NAME: Record<ChampKind, string> = { plated: "Plated", ace: "Ace", volatile: "Volatile", patched: "Patched" };
export const CHAMP_TEXT: Record<ChampKind, string> = {
  plated: `Extra plating: +${RULES.champArmor} armor.`,
  ace: `A veteran pilot: hits ${RULES.champAtk} harder, +${RULES.champHp} HP.`,
  volatile: `Unstable core: when it goes, ${RULES.champBlast} to whatever of yours is in its column.`,
  patched: `Self-repair rig: mends ${RULES.champPatch} after each of its turns.`,
};
const CHAMPS: ChampKind[] = ["plated", "ace", "volatile", "patched"];
const BASIC: UnitKind[] = ["light", "scout", "gunner", "shieldmech", "mortar", "lvl2"];

export function champOdds(room: number): number {
  if (room < RULES.champFromRoom) return 0;
  return Math.min(RULES.champMax, RULES.champChance + RULES.champPerRoom * (room - RULES.champFromRoom));
}

/** Some of a fresh pack's basic mechs come in elite. Rolled on side dice, so the rest of the run rolls as before. */
export function champions(state: GameState, placed: Unit[]) {
  const p = champOdds(state.room);
  if (!p) return;
  const cap = state.room >= RULES.champCap2From ? 2 : RULES.champCap;
  let n = 0;
  placed.forEach((u, i) => {
    if (n >= cap || !BASIC.includes(u.kind) || u.champ || u.elite) return;
    if (sideRoll(state, state.room * 977 + i * 61 + 7) >= p) return;
    const k = CHAMPS[Math.floor(sideRoll(state, state.room * 389 + i * 17 + 3) * CHAMPS.length)];
    makeChamp(u, k);
    n += 1;
    log(state, `An elite in the pack: ${CHAMP_NAME[k]} ${label(u.kind).replace(/ Mech$/, "")} in column ${u.slot + 1}. ${CHAMP_TEXT[k]}`);
  });
}

export function makeChamp(u: Unit, k: ChampKind) {
  u.champ = k;
  if (k === "plated") u.armor += RULES.champArmor;
  if (k === "ace") {
    u.atk += RULES.champAtk;
    u.maxHp += RULES.champHp;
    u.hp += RULES.champHp;
  }
}

/** An elite goes down: it pays, and a Volatile one takes something with it. */
export function champKilled(state: GameState, u: Unit) {
  if (!u.champ) return;
  addScrap(state, RULES.champScrap + (state.relics?.includes("mark") ? 2 : 0), `the ${CHAMP_NAME[u.champ]} ${label(u.kind).replace(/ Mech$/, "")}'s parts`);
  if (u.champ === "volatile") {
    const hit = living(state, "friendly").find((f) => f.slot === u.slot && !f.elevated);
    log(state, `Its core goes up${hit ? `, into the ${hit.kind === "jubey" ? "Jubey" : label(hit.kind)}` : ""}.`);
    if (hit) deal(state, hit, RULES.champBlast, "Volatile core", { noLeech: true });
  }
}

/** End of the enemy phase: Patched elites mend. */
export function champTurnEnd(state: GameState) {
  for (const u of living(state, "enemy")) if (u.champ === "patched" && u.hp < u.maxHp && !u.foam) repair(state, u, RULES.champPatch, "Self-repair rig");
}

// ---------- hall hazards ----------

export const HAZARD_NAME: Record<HallHazard, string> = { press: "Live press", fog: "Coolant fog", seep: "Seepage", dark: "Blackout", cache: "Parts cache" };
export const HAZARD_TEXT: Record<HallHazard, string> = {
  press: `A press over one column slams for ${RULES.pressDamage} every ${RULES.pressEvery}rd turn, then moves.`,
  fog: `Enemy direct fire loses a step of aim from ${RULES.fogRange} columns across.`,
  seep: `The fight adds ${RULES.seepContam} Contamination.`,
  dark: "You cannot see what the enemy plans.",
  cache: `+${RULES.cacheScrap} Scrap when the room is clear.`,
};
const HAZARDS: HallHazard[] = ["press", "fog", "seep", "dark", "cache"];
/** The icon each hazard shows (names in the UI's icon set). */
export const HAZARD_ICON: Record<HallHazard, string> = { press: "press", fog: "fog", seep: "contam", dark: "dark", cache: "cache" };

/** A room's route opens: each hall may carry a hazard, never its level's own. Side dice. */
export function rollHalls(state: GameState) {
  state.halls = undefined;
  state.hallHazard = undefined;
  if (state.room < RULES.hallHazardFrom) return;
  const own = levelFor(state.room).hazard;
  const pool = HAZARDS.filter((h) => h !== own);
  const halls: { normal?: HallHazard; red?: HallHazard } = {};
  (["normal", "red"] as const).forEach((hall, i) => {
    const p = RULES.hallHazard + (hall === "red" ? RULES.hallHazardRed : 0);
    if (sideRoll(state, state.room * 4099 + i * 113 + 11) >= p) return;
    halls[hall] = pool[Math.floor(sideRoll(state, state.room * 2161 + i * 29 + 5) * pool.length)];
  });
  if (halls.normal || halls.red) state.halls = halls;
}

/** Fight start in a hall that carries a hazard. */
export function hallFightStart(state: GameState) {
  const h = state.hallHazard;
  if (!h) return;
  log(state, `Hall hazard: ${HAZARD_NAME[h]}. ${HAZARD_TEXT[h]}`);
  if (h === "press" && !state.lvl.press) {
    state.lvl.press = { col: pick(state, [0, 1, 2, 3, 4, 5]), at: RULES.pressEvery };
    log(state, `The press hangs over column ${state.lvl.press.col + 1}. It comes down on turn ${state.lvl.press.at}.`);
  } else if (h === "seep") addContamination(state, RULES.seepContam, "Seepage in this hall.");
}

/** The room is clear: a Parts cache pays. */
export function hallCleared(state: GameState) {
  if (state.hallHazard === "cache") addScrap(state, RULES.cacheScrap, "The parts cache in this hall");
}

// ---------- going back ----------

export const RETURN_ITEMS = ["backtrace", "pathcore"];

function returnItems(state: GameState): ItemInst[] {
  const all = [...state.items, ...state.roster.flatMap((r) => (r.slots ?? []).filter((x): x is ItemInst => !!x))];
  return all.filter((x) => RETURN_ITEMS.includes(x.id) && (x.charges ?? 0) > 0);
}

/** Visits to missed halls you can make: from cards, and items' charges. */
export function returnsLeft(state: GameState): number {
  return (state.returns ?? 0) + returnItems(state).reduce((n, x) => n + (x.charges ?? 0), 0);
}

export function gainReturns(state: GameState, n: number) {
  state.returns = (state.returns ?? 0) + n;
  log(state, `+${n} Return${n > 1 ? "s" : ""}. Between rooms you can go back through a hall you passed by.`);
}

/** Halls you passed by that you have not gone back to. */
export function missedHalls(state: GameState): { room: number; risky: boolean }[] {
  return (state.map ?? []).filter((r) => r.took && !r.back && r.room < state.room).map((r) => ({ room: r.room, risky: r.took === "normal" }));
}

export function canRevisit(state: GameState, room: number): boolean {
  return state.phase === "route" && !state.revisit && returnsLeft(state) > 0 && missedHalls(state).some((m) => m.room === room);
}

function spendReturn(state: GameState) {
  if ((state.returns ?? 0) > 0) {
    state.returns! -= 1;
    return;
  }
  const it = returnItems(state)[0];
  if (!it) return;
  it.charges = (it.charges ?? 1) - 1;
  if (it.charges <= 0) {
    state.items = state.items.filter((x) => x !== it);
    for (const r of state.roster) if (r.slots) r.slots = r.slots.map((x) => (x === it ? null : x));
  }
}

/**
 * Back through a hall you passed by: what waited there then, a red hall's extra mech, and
 * that hall's hazard. The room's own choice waits for you after. The fight itself is
 * started by the engine (startRevisitFight), so the ordinary fight setup is shared.
 */
export function revisitPack(state: GameState, room: number): { kinds: UnitKind[]; risky: boolean; hazard?: HallHazard } | null {
  const r = mapRoomAt(state, room);
  if (!r?.took || r.back) return null;
  const risky = r.took === "normal";
  const kinds = [...(r.pack ?? ["light"])];
  if (risky) for (let i = 0; i < RULES.returnRedExtra; i++) kinds.push("light");
  spendReturn(state);
  r.back = {};
  state.revisit = { room, risky };
  log(state, `You go back to room ${room} and take the ${risky ? "red" : "normal"} hall this time.`);
  return { kinds, risky, hazard: r.hz?.[risky ? "red" : "normal"] };
}

/** Place a revisit's pack. */
export function placeRevisit(state: GameState, kinds: UnitKind[], risky: boolean): Unit[] {
  const placed: Unit[] = [];
  const crazy = risky && chance(state, 0.04);
  for (const k of kinds) {
    const slot = freeEnemySlot(state);
    if (slot < 0) {
      state.queue.push(k);
      continue;
    }
    placed.push(spawn(state, k, "enemy", slot, { crazy: crazy && k !== "infested" }));
  }
  if (jubey(state)) log(state, `Waiting where you left it: ${placed.map((u) => label(u.kind).replace(/ Mech$/, "")).join(", ")}.`);
  return placed;
}
