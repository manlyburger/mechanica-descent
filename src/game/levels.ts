// v1.0: Dungeon levels.
//
// Each leg of the descent (the rooms between two Decon Bays) is now a named
// level. A level has its own enemy mix, one hazard rule, and a guardian who
// holds the last room before the Decon Bay. Levels 1-4 are the four in
// LEVELS; from level 5 the list repeats as their lower floors, and each
// repeat gives the guardian more HP.
//
// TENTATIVE: every name, theme, hazard and guardian here is a placeholder
// pick for Anthony to rename or replace. The numbers are in RULES and in
// each LevelDef.

import { grantRelic } from "./content19";
import { RULES, label, type UnitKind } from "./data";
import { addContamination, addScrap, deal, freeEnemySlot, living, log, pick, spawn } from "./core";
import type { GameState, Unit } from "./state";
import { memoryLine } from "./record-text";

export type Hazard = "none" | "press" | "fog" | "seep";

export interface GuardianDef {
  /** The existing enemy it is built on. It keeps that enemy's behavior. */
  kind: UnitKind;
  title: string;
  hp: number;
  armor: number;
  atk: number;
  escort: UnitKind[];
  /** Shown when the guardian's room opens. */
  line: string;
}

export interface LevelDef {
  id: string;
  name: string;
  blurb: string;
  hazard: Hazard;
  hazardName: string;
  hazardText: string;
  /** Multiplies the basic-enemy weights in RULES.basicPool for this level. */
  weights: Partial<Record<UnitKind, number>>;
  /** Added to the Infested chance of every room. */
  infestedAdd: number;
  /** Multiplies the Zombie Mech chance. */
  zombieMult: number;
  guardian: GuardianDef;
}

export const LEVELS: LevelDef[] = [
  {
    id: "service",
    name: "Upper Service Decks",
    blurb: "Maintenance crawlways and parts lockers. The lights still work up here.",
    hazard: "none",
    hazardName: "No hazard",
    hazardText: "Nothing on this level works against you but the machines.",
    weights: {},
    infestedAdd: 0,
    zombieMult: 1,
    guardian: {
      kind: "lvl2",
      title: "FOREMAN",
      hp: 9,
      armor: 0,
      atk: 2,
      escort: ["drone"],
      line: "A Level 2 Mech in faded yellow stripes stands in front of the Decon corridor. FOREMAN is stencilled across its chest.",
    },
  },
  {
    id: "fabrication",
    name: "Fabrication Floor",
    blurb: "Assembly lines that never got the shutdown order. Gunners and Shield Mechs come off the line here.",
    hazard: "press",
    hazardName: "Live press",
    hazardText: `An assembly press hangs over one column. Every ${RULES.pressEvery}rd turn it slams down for ${RULES.pressDamage} on everything in that column, both sides, ignoring cover. Then it moves. Shift out from under it.`,
    weights: { gunner: 2, shieldmech: 2 },
    infestedAdd: 0,
    zombieMult: 1,
    guardian: {
      kind: "gunner",
      title: "LINE BOSS",
      hp: 10,
      armor: 1,
      atk: 1,
      escort: ["shieldmech"],
      line: "A Gunner Mech with a quality-control tag welded to its barrel. LINE BOSS. Its Shield Mech keeps to its side.",
    },
  },
  {
    id: "coolant",
    name: "Coolant Galleries",
    blurb: "Fog off the broken coolant mains. Scouts and Mortars like it down here.",
    hazard: "fog",
    hazardName: "Coolant fog",
    hazardText: `Enemy direct fire loses a step of aim from ${RULES.fogRange} columns across instead of ${RULES.longRange}. Scouts walk in close to see.`,
    weights: { scout: 2, mortar: 2 },
    infestedAdd: 0,
    zombieMult: 1,
    guardian: {
      kind: "mortar",
      title: "SURVEYOR",
      hp: 9,
      armor: 0,
      atk: 2,
      escort: ["scout", "scout"],
      line: "A Mortar Mech with survey markings on its tube. SURVEYOR. Two Scouts walk the fog ahead of it.",
    },
  },
  {
    id: "containment",
    name: "Deep Containment",
    blurb: "Sealed wards and the things they were sealed for. The Infested are thick here.",
    hazard: "seep",
    hazardName: "Seepage",
    hazardText: `Every fight on this level adds ${RULES.seepContam} Contamination.`,
    weights: {},
    infestedAdd: 0.15,
    zombieMult: 2,
    guardian: {
      kind: "zombie",
      title: "WARDEN",
      hp: 14,
      armor: 1,
      atk: 2,
      escort: ["infested"],
      line: "A Zombie Mech in a warden's harness drags its chains across the threshold. WARDEN. Something Infested follows it on a leash.",
    },
  },
];

/** The level a room belongs to: 0-based, one per leg. */
export function levelIndex(room: number): number {
  return Math.max(0, Math.floor((Math.max(1, room) - 1) / RULES.deconEvery));
}

/** How many times the list has repeated by this level: 0 for levels 1-4. */
export function levelCycle(idx: number): number {
  return Math.floor(idx / LEVELS.length);
}

export interface LevelView extends LevelDef {
  /** 1-based level number, as shown. */
  number: number;
  /** "Lower Fabrication Floor" once the list repeats. */
  title: string;
  firstRoom: number;
  guardianRoom: number;
  guardian: GuardianDef;
}

export function levelFor(room: number): LevelView {
  const idx = levelIndex(room);
  const def = LEVELS[idx % LEVELS.length];
  const cycle = levelCycle(idx);
  const prefix = cycle === 0 ? "" : cycle === 1 ? "Lower " : `Lower (${cycle}) `;
  const firstRoom = idx * RULES.deconEvery + 1;
  return {
    ...def,
    number: idx + 1,
    title: prefix + def.name,
    firstRoom,
    guardianRoom: firstRoom + RULES.deconEvery - 1,
    guardian: { ...def.guardian, hp: def.guardian.hp + cycle * RULES.guardianHpPerCycle },
  };
}

export function isGuardianRoom(room: number): boolean {
  return RULES.guardians && room > 0 && room % RULES.deconEvery === 0;
}

/** Weight for a basic enemy on this room's level. */
export function levelWeight(room: number, kind: UnitKind): number {
  return levelFor(room).weights[kind] ?? 1;
}

// ---------- state ----------

export interface LevelState {
  /** The guardian fight is under way in this room. */
  guardianRoom: boolean;
  /** The guardian of this room went down (destroyed, captured or ejected). */
  guardianDown: boolean;
  /** A guaranteed rare card in the next reward. */
  rareNext: boolean;
  /** Fabrication press: the column it hangs over, and the turn it next slams. */
  press: { col: number; at: number } | null;
  /** Guardian titles beaten this run. */
  beaten: string[];
}

export function newLevelState(): LevelState {
  return { guardianRoom: false, guardianDown: false, rareNext: false, press: null, beaten: [] };
}

// ---------- room and fight hooks ----------

/** Room start: clear last room's guardian and hazard; mark a new level in the log. */
export function levelRoomStart(state: GameState) {
  state.lvl.guardianRoom = false;
  state.lvl.guardianDown = false;
  state.lvl.press = null;
  const lv = levelFor(state.room);
  if (state.room !== lv.firstRoom) return;
  // The route screen's level strip says the rest; the log marks the way in.
  log(state, `— Level ${lv.number}: ${lv.title} —`);
}

/** The guardian and its escort take the place of the room's ordinary pack. */
export function spawnGuardian(state: GameState): Unit | undefined {
  const lv = levelFor(state.room);
  const g = lv.guardian;
  state.lvl.guardianRoom = true;
  state.lvl.guardianDown = false;
  log(state, g.line);
  // v1.4: it remembers your last meeting (service record). Once a run per guardian; its rules do not change.
  const said = state.meta?.said;
  const memory = said && !said.includes(g.title) ? memoryLine(g.title, state.meta?.memory[g.title]) : null;
  if (memory) {
    said!.push(g.title);
    log(state, memory);
  }
  const slot = freeEnemySlot(state, [2, 3, 1, 4, 0, 5]);
  if (slot < 0) return undefined;
  const u = spawn(state, g.kind, "enemy", slot, { hp: g.hp, maxHp: g.hp, armor: g.armor, atk: g.atk, elite: g.title });
  log(state, `${g.title} (${label(g.kind)}, ${g.hp} HP${g.armor ? `, armor ${g.armor}` : ""}) in column ${slot + 1}.`);
  for (const k of g.escort) {
    const s = freeEnemySlot(state);
    if (s < 0) {
      state.queue.push(k);
      continue;
    }
    spawn(state, k, "enemy", s);
    log(state, `${label(k)} in column ${s + 1}, with ${g.title}.`);
  }
  return u;
}

/** Fight start: the level's hazard sets itself up. */
export function levelFightStart(state: GameState) {
  const lv = levelFor(state.room);
  state.lvl.press = null;
  if (lv.hazard === "press") {
    state.lvl.press = { col: pick(state, [0, 1, 2, 3, 4, 5]), at: RULES.pressEvery };
    log(state, `The assembly press hangs over column ${state.lvl.press.col + 1}. It comes down on turn ${state.lvl.press.at}.`);
  } else if (lv.hazard === "seep") {
    addContamination(state, RULES.seepContam, "Seepage from the sealed wards.");
  }
}

/** Is the press coming down at the end of this turn? */
export function pressDue(state: GameState): boolean {
  return !!state.lvl.press && state.lvl.press.at === state.turn;
}

/** End of the enemy phase: the press slams if it is due, then moves. */
export function levelTurnEnd(state: GameState) {
  const p = state.lvl.press;
  if (!p || p.at !== state.turn) return;
  log(state, `THE PRESS COMES DOWN on column ${p.col + 1}.`);
  for (const u of living(state).filter((x) => x.slot === p.col && !x.elevated)) deal(state, u, RULES.pressDamage, "Assembly press", { noLeech: false });
  const others = [0, 1, 2, 3, 4, 5].filter((c) => c !== p.col);
  p.col = pick(state, others);
  p.at = state.turn + RULES.pressEvery;
  log(state, `The press grinds along its rail to column ${p.col + 1}. Next slam: turn ${p.at}.`);
}

/** Enemy direct fire loses a step of aim from this many columns across. */
export function longRangeFor(state: GameState | undefined): number {
  if (!state) return RULES.longRange;
  return levelFor(state.room).hazard === "fog" || state.hallHazard === "fog" ? RULES.fogRange : RULES.longRange; // v1.8: a hall can carry the fog
}

/** After a guardian-room fight: was the guardian dealt with? Pays out once. */
export function settleGuardian(state: GameState) {
  if (!state.lvl.guardianRoom || state.lvl.guardianDown) return;
  const alive = living(state, "enemy").some((u) => u.elite);
  if (alive) return;
  const lv = levelFor(state.room);
  state.lvl.guardianDown = true;
  state.lvl.rareNext = true;
  state.lvl.beaten.push(lv.guardian.title);
  addScrap(state, RULES.guardianScrap, `${lv.guardian.title}'s core`);
  log(state, `${lv.guardian.title} is down. The way to the Decon Bay is open. Something rare is in its locker.`);
  grantRelic(state, `from ${lv.guardian.title}'s locker`); // v1.9
}

/** Text for the route screen's level strip. */
export function levelStrip(state: GameState): { title: string; hazard: string; pips: { room: number; kind: "done" | "here" | "ahead" | "guardian" }[]; next: string } {
  const lv = levelFor(state.room);
  const pips = [];
  for (let r = lv.firstRoom; r <= lv.guardianRoom; r++) {
    const kind: "done" | "here" | "ahead" | "guardian" = r < state.room ? "done" : r === state.room ? "here" : isGuardianRoom(r) ? "guardian" : "ahead";
    pips.push({ room: r, kind });
  }
  const guard = isGuardianRoom(state.room);
  const next = guard
    ? `This room: ${lv.guardian.title} (${label(lv.guardian.kind)}, ${lv.guardian.hp} HP) and ${lv.guardian.escort.map((k) => label(k)).join(", ")}, in place of the usual pack. Then the Decon Bay.`
    : isGuardianRoom(state.room + 1)
      ? `Next room: ${lv.guardian.title}, then the Decon Bay.`
      : `${lv.guardianRoom - state.room} rooms to ${lv.guardian.title}.`;
  return { title: `Level ${lv.number}: ${lv.title}`, hazard: `${lv.hazardName}. ${lv.hazardText}`, pips, next };
}

/** The level after this leg's Decon Bay, for the "go deeper" button. */
export function nextLevel(state: GameState): LevelView {
  return levelFor(state.room + 1);
}

