// v1.4: the service record.
//
// Ported from Deep Blue Sea's Record96 (update 96): a set of pure functions
// over plain data that knows nothing of the game's model. The page keeps the
// record in this browser (App.tsx) and hands a read-only copy to each new run.
//
//   blankRecord()            an empty record
//   cleanRecord(raw)         a record read back from storage or a code, made safe
//   runSummary(state)        what a finished run adds to the record
//   applyRun(rec, summary)   the record after one finished run (never mutates; a run id is applied once)
//   packStatus(rec)          every starting package, unlocked or not, with the reason
//   guardianMemory(rec, t)   what a guardian shows of your last meeting, or null
//   runMeta(rec)             the read-only copy a new run keeps (unlocked packages, guardian memory)
//
// As in Deep Blue Sea, packages trade, never add: a package takes the place of
// the Lootbox, the Mine or the Robobuddy. It is still one thing to carry in.
//
// TENTATIVE: package names, unlock conditions and contents, and every guardian
// line, are first picks for Anthony to rename or replace. The numbers are in RULES.

import { RULES } from "./data";
import { LEVELS, levelFor } from "./levels";
import type { GameState } from "./state";
import { memoryLine } from "./record-text";

export type BasePick = "lootbox" | "mine" | "buddy";
export type PackId = "satchel" | "warden" | "veteran";
export type LoadoutPick = BasePick | PackId;

export interface GuardianRec {
  met: number;
  beaten: number;
  lost: number;
  last: "beaten" | "lost" | null;
}

export interface ServiceRecord {
  v: 1;
  runs: number;
  clean: number;
  lost: number;
  /** Deepest clean exit (room). */
  bestRoom: number;
  /** Deepest room reached, clean or not. */
  deepestRoom: number;
  deepestLevel: number;
  decons: number;
  custody: number;
  guardians: Record<string, GuardianRec>;
  last: { clean: boolean; room: number; pick: LoadoutPick | null } | null;
  /** Run ids already applied, so a run counts once. */
  ids: string[];
  /** v1.6: dragon tokens left unspent, waiting for the next run. Only present once there are any. */
  dragon?: number;
}

export interface RunSummary {
  id: string;
  clean: boolean;
  over: boolean;
  room: number;
  level: number;
  decons: number;
  custody: number;
  beaten: string[];
  /** The guardian whose room the run ended in, if it ended there. */
  lostTo: string | null;
  pick: LoadoutPick | null;
  /** v1.6: dragon tokens left unspent when the run ended. */
  dragon?: number;
}

/** What a run keeps from the record it was started with. Read-only. */
export interface RunMeta {
  packs: PackId[];
  memory: Record<string, "beaten" | "lost">;
  /** The loadout pick taken this run. */
  pick?: LoadoutPick;
  /** Guardian titles whose memory line has been shown this run. */
  said?: string[];
}

export const GUARDIAN_TITLES: string[] = LEVELS.map((l) => l.guardian.title);
const KEEP_IDS = 20;

export function blankRecord(): ServiceRecord {
  return { v: 1, runs: 0, clean: 0, lost: 0, bestRoom: 0, deepestRoom: 0, deepestLevel: 0, decons: 0, custody: 0, guardians: {}, last: null, ids: [] };
}

const n = (x: unknown) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.floor(Number(x)) : 0);
const PICKS: LoadoutPick[] = ["lootbox", "mine", "buddy", "satchel", "warden", "veteran"];

export function cleanRecord(raw: unknown): ServiceRecord {
  const r = raw as Partial<ServiceRecord> | null;
  const b = blankRecord();
  if (!r || typeof r !== "object" || r.v !== 1) return b;
  const guardians: Record<string, GuardianRec> = {};
  for (const t of GUARDIAN_TITLES) {
    const g = (r.guardians && typeof r.guardians === "object" ? (r.guardians as Record<string, Partial<GuardianRec>>)[t] : undefined) ?? {};
    if (!g || typeof g !== "object") continue;
    const rec: GuardianRec = { met: n(g.met), beaten: n(g.beaten), lost: n(g.lost), last: g.last === "beaten" || g.last === "lost" ? g.last : null };
    if (rec.met || rec.beaten || rec.lost) guardians[t] = rec;
  }
  const last = r.last && typeof r.last === "object" ? { clean: !!r.last.clean, room: n(r.last.room), pick: PICKS.includes(r.last.pick as LoadoutPick) ? (r.last.pick as LoadoutPick) : null } : null;
  return {
    v: 1,
    runs: n(r.runs),
    clean: n(r.clean),
    lost: n(r.lost),
    bestRoom: n(r.bestRoom),
    deepestRoom: n(r.deepestRoom),
    deepestLevel: n(r.deepestLevel),
    decons: n(r.decons),
    custody: n(r.custody),
    guardians,
    last,
    ids: Array.isArray(r.ids) ? r.ids.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 40)).slice(-KEEP_IDS) : [],
    ...(n(r.dragon) ? { dragon: n(r.dragon) } : {}),
  };
}

/** What this run adds to the record. Safe to call at any time; only a finished run is applied. */
export function runSummary(state: GameState): RunSummary {
  const dead = state.phase === "dead";
  const lv = levelFor(Math.max(1, state.room));
  const lostTo = dead && state.lvl?.guardianRoom && !state.lvl.guardianDown ? lv.guardian.title : null;
  return {
    id: state.runId ?? `seed:${state.seed}`,
    clean: state.phase === "win",
    over: state.phase === "win" || dead,
    room: state.room,
    level: state.room > 0 ? lv.number : 0,
    decons: state.tally.decons,
    custody: state.tally.custody ?? 0,
    beaten: [...(state.lvl?.beaten ?? [])],
    lostTo,
    pick: state.meta?.pick ?? null,
    ...(state.dragon?.tokens ? { dragon: state.dragon.tokens } : {}),
  };
}

export function applyRun(rec: ServiceRecord, s: RunSummary | null | undefined): ServiceRecord {
  const r = cleanRecord(rec);
  if (!s || !s.id || !s.over || r.ids.includes(s.id)) return r;
  r.ids = [...r.ids, s.id].slice(-KEEP_IDS);
  r.runs += 1;
  if (s.clean) {
    r.clean += 1;
    r.bestRoom = Math.max(r.bestRoom, s.room);
  } else r.lost += 1;
  r.deepestRoom = Math.max(r.deepestRoom, s.room);
  r.deepestLevel = Math.max(r.deepestLevel, s.level);
  r.decons += s.decons;
  r.custody += s.custody;
  const g = (t: string) => (r.guardians[t] = r.guardians[t] ?? { met: 0, beaten: 0, lost: 0, last: null });
  for (const t of new Set(s.beaten)) {
    if (!GUARDIAN_TITLES.includes(t)) continue;
    const x = g(t);
    x.met += 1;
    x.beaten += 1;
    x.last = "beaten";
  }
  if (s.lostTo && GUARDIAN_TITLES.includes(s.lostTo)) {
    const x = g(s.lostTo);
    if (!s.beaten.includes(s.lostTo)) x.met += 1;
    x.lost += 1;
    x.last = "lost";
  }
  r.last = { clean: s.clean, room: s.room, pick: s.pick };
  return bankDragon(r, s.dragon); // v1.6: unspent tokens wait for the next run
}

/** v1.6: tokens put back in the record: a finished run's, or an unfinished run's that is thrown away. */
export function bankDragon(rec: ServiceRecord, tokens: number | undefined): ServiceRecord {
  if (!RULES.dragonCarry || !n(tokens)) return rec;
  const r = cleanRecord(rec);
  r.dragon = (r.dragon ?? 0) + n(tokens);
  return r;
}

/** v1.6: the tokens a new run takes in from the record. */
export function carriedDragon(rec: ServiceRecord | null | undefined): number {
  return RULES.dragonCarry ? cleanRecord(rec).dragon ?? 0 : 0;
}

/** v1.6: the record once a new run has taken its tokens in. */
export function dragonTaken(rec: ServiceRecord): ServiceRecord {
  if (!carriedDragon(rec)) return rec;
  const r = cleanRecord(rec);
  delete r.dragon;
  return r;
}

// ---------- starting packages ----------

export interface PackDef {
  id: PackId;
  name: string;
  blurb: string;
  lock: string;
  unlocked: (r: ServiceRecord) => boolean;
}

export const PACKS: PackDef[] = [
  {
    id: "satchel",
    name: "Salvor's Satchel",
    blurb: `A Scrap Shepherd card and ${RULES.satchelScrap} Scrap to wake it.`,
    lock: "Reach Level 2.",
    unlocked: (r) => r.deepestLevel >= 2,
  },
  {
    id: "warden",
    name: "Warden's Kit",
    blurb: `A Clampjaw Drone, Industrial Lockbands and ${RULES.wardenScrap} Scrap.`,
    lock: "Take a machine or pilot into custody.",
    unlocked: (r) => r.custody >= 1,
  },
  {
    id: "veteran",
    name: "Veteran's Rig",
    blurb: `Jubey starts with ${RULES.veteranHp} more max HP. Nothing else.`,
    lock: "Walk out clean once.",
    unlocked: (r) => r.clean >= 1,
  },
];

export function packStatus(rec: ServiceRecord): { id: PackId; name: string; blurb: string; ok: boolean; why: string | null }[] {
  const r = cleanRecord(rec);
  return PACKS.map((p) => {
    const ok = p.unlocked(r);
    return { id: p.id, name: p.name, blurb: p.blurb, ok, why: ok ? null : `Locked: ${p.lock}` };
  });
}

export function isPack(pick: string): pick is PackId {
  return PACKS.some((p) => p.id === pick);
}

// ---------- guardians remember ----------
// Text only: a guardian's rules do not change. Lines describe the machine, not
// a voice, so they claim nothing about who or what is inside it.

export function guardianMemory(rec: ServiceRecord | RunMeta | null | undefined, title: string): string | null {
  if (!rec) return null;
  const last = "memory" in rec ? rec.memory[title] : cleanRecord(rec).guardians[title]?.last;
  if (!last) return null;
  return memoryLine(title, last);
}

/** The copy a new run keeps. Built from the record at the moment the run starts. */
export function runMeta(rec: ServiceRecord | null | undefined): RunMeta {
  const r = cleanRecord(rec);
  const memory: Record<string, "beaten" | "lost"> = {};
  for (const [t, g] of Object.entries(r.guardians)) if (g.last) memory[t] = g.last;
  return { packs: PACKS.filter((p) => p.unlocked(r)).map((p) => p.id), memory, said: [] };
}

/** An older save's "deepest clean exit" seeds a blank record, so nothing earned before v1.4 is lost. */
export function seedFromBest(rec: ServiceRecord, best: number): ServiceRecord {
  const r = cleanRecord(rec);
  if (r.runs > 0 || r.bestRoom > 0 || best <= 0) return r;
  r.bestRoom = best;
  r.deepestRoom = Math.max(r.deepestRoom, best);
  r.deepestLevel = Math.max(r.deepestLevel, levelFor(best).number);
  r.clean = 1;
  r.runs = 1;
  return r;
}
