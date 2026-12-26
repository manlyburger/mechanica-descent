// v1.6: wreck giants from Mechanica Tactical, as Nightmare cards.
//
// Anthony's MT giants (the Batterer and the Barger) and the lesser plane creature (called
// Deadstick in MT, a placeholder name), each brought in as the worst fight you could have
// with it in MT. They come only as a Nightmare card in a red hall, in place of the room's
// pack, the way the Riflemen do. They are never a normal room.
//
// A giant is one enemy tile per part, filling the enemy lane. Its body carries its move;
// the other parts give it what it can do, and lose it when destroyed. Every move is planned
// at the start of your turn, drawn on the columns of your line it will land on, and carried
// out on its turn: shift out, kill the part that makes it, or brace. Killing the body ends
// the fight. Every number is a TENTATIVE field in RULES; every line is a placeholder.

import { grantRelic } from "./content19";
import { RULES, label, type UnitKind } from "./data";
import { addScrap, deal, jubey, living, log, payEnergy, pick, repair, spawn, unit } from "./core";
import type { GameState, GiantKind, GiantPart, GiantState, Plan, Unit } from "./state";

export const GIANT_KINDS: GiantKind[] = ["batterer", "barger", "deadstick"];
export const GIANT_NAMES: Record<GiantKind, string> = { batterer: "The Batterer", barger: "The Barger", deadstick: "Deadstick" };

/** Lane order, columns 1 to 6. */
export const LAYOUT: Record<GiantKind, [UnitKind, GiantPart][]> = {
  batterer: [["bt_gunL", "gunL"], ["bt_eye", "eye"], ["bt_jaw", "jaw"], ["bt_hull", "hull"], ["bt_gunR", "gunR"], ["bt_heap", "heap"]],
  barger: [["bg_wreck", "wreck"], ["bg_fore", "fore"], ["bg_head", "head"], ["bg_body", "body"], ["bg_hind", "hind"], ["bg_wreck", "wreck"]],
  deadstick: [["ds_wingL", "wingL"], ["ds_chassisL", "chassisL"], ["ds_fuse", "fuse"], ["ds_deck", "deck"], ["ds_chassisR", "chassisR"], ["ds_wingR", "wingR"]],
};
export const BODY: Record<GiantKind, GiantPart> = { batterer: "hull", barger: "body", deadstick: "fuse" };
const HOME: Partial<Record<GiantPart, number>> = Object.fromEntries(
  Object.values(LAYOUT).flatMap((row) => row.map(([, p], i) => [p, i] as const)).filter(([p]) => p !== "wreck"),
);
const UNDER = [1, 2, 3, 4]; // the columns of your line under a giant that comes down

/** Where each arrival begins: the worst fight you could have with it in MT. Placeholder lines. */
export const GIANT_OPENING: Record<GiantKind, string> = {
  batterer: "NIGHTMARE CARD: THE BATTERER. Its one eye is on the floor under you. There is a power core down there, and a scrap heap behind it to build itself back up from.",
  barger: "NIGHTMARE CARD: THE BARGER. Two wrecked frames lie at its feet to eat. The chain comes first, then the teeth.",
  deadstick: "NIGHTMARE CARD: DEADSTICK. The lit flight deck turns toward you. It can lift off and come down on your line, and its engines still run.",
};

// ---------- reading the board ----------

/** The giant in this fight, while any of it stands. */
export function giantOf(state: GameState): GiantState | undefined {
  const g = state.giant;
  return g && !g.gone && state.units.some((u) => u.giant === g.kind && u.hp > 0) ? g : undefined;
}
function part(state: GameState, g: GiantState, p: GiantPart): Unit | undefined {
  return state.units.find((u) => u.giant === g.kind && u.gpart === p && u.hp > 0);
}
function bodyOf(state: GameState, g: GiantState): Unit | undefined {
  return part(state, g, BODY[g.kind]);
}
/** A part that can do its job this turn: there, and not foamed, stunned, sealed or knocked off for the turn. */
let now = 0;
function working(u: Unit | undefined): u is Unit {
  return !!u && u.hp > 0 && !u.foam && !(u.stunned > 0) && !((u.sealed ?? 0) > 0) && u.noShot !== now;
}
function friendAt(state: GameState, col: number): Unit | undefined {
  return living(state, "friendly").find((u) => u.slot === col);
}
function jubeyCol(state: GameState): number {
  return jubey(state)?.slot ?? 2;
}
export function isGiantPart(u: Unit | undefined): boolean {
  return !!u?.giant;
}
export function isBody(u: Unit): boolean {
  return !!u.giant && u.gpart === BODY[u.giant];
}

// ---------- the Nightmare card ----------

/** Giants this card could be right now. The lane must be empty: a giant fills it. */
export function giantEligible(state: GameState): GiantKind[] {
  if (state.room < RULES.giantFromRoom) return [];
  if (living(state, "enemy").length || state.queue.length) return [];
  const seen = state.giantsSeen ?? [];
  return GIANT_KINDS.filter((k) => !seen.includes(k));
}

export function spawnGiant(state: GameState, kind: GiantKind) {
  const g: GiantState = { kind, id: `${kind}-r${state.room}-${state.uidSeq}`, move: "idle", at: [], planned: -1, hurt: {} };
  if (kind === "batterer") Object.assign(g, { core: "buried", coreCol: jubeyCol(state), dig: 0, flare: 0, heap: RULES.btHeapUses });
  if (kind === "barger") g.eaten = 0;
  if (kind === "deadstick") g.flew = false;
  state.giant = g;
  state.giantsSeen = [...(state.giantsSeen ?? []), kind];
  LAYOUT[kind].forEach(([k, p], col) => spawn(state, k, "enemy", col, { giant: kind, gpart: p }));
  log(state, GIANT_OPENING[kind]);
  if (kind === "batterer") log(state, `The core is under column ${g.coreCol! + 1} of your line.`);
  state.madness += RULES.giantMadness;
}

// ---------- planning ----------

/** Called for every enemy when plans are made. The body carries the giant's move; the rest hold. */
export function giantPlan(state: GameState, u: Unit): Plan | null {
  if (!u.giant) return null;
  now = state.turn;
  const g = state.giant;
  if (!g || g.kind !== u.giant || g.gone) return { type: "hold", note: "" };
  if (!isBody(u)) return { type: "hold", note: "" };
  if (g.planned !== state.turn) {
    planGiant(state, g);
    g.planned = state.turn;
    g.hurt = {};
  }
  return { type: "giant", note: moveName(state, g), dmg: giantMarks(state).reduce((n, m) => Math.max(n, m.dmg), 0) };
}

function planGiant(state: GameState, g: GiantState) {
  g.target = undefined;
  g.at = [];
  if (g.kind === "batterer") planBatterer(state, g);
  else if (g.kind === "barger") planBarger(state, g);
  else planDeadstick(state, g);
}

function worstHurt(state: GameState, g: GiantState): Unit | undefined {
  const ids = Object.keys(g.hurt).filter((id) => unit(state, id)?.side === "friendly");
  ids.sort((a, b) => g.hurt[b] - g.hurt[a]);
  return unit(state, ids[0]);
}

/** Where the Batterer's eye falls this turn. Without its eye it swings at a noise. */
function eyeCol(state: GameState, g: GiantState): number {
  if (!working(part(state, g, "eye"))) {
    const noise = living(state, "friendly");
    return noise.length ? pick(state, noise).slot : jubeyCol(state);
  }
  return worstHurt(state, g)?.slot ?? jubeyCol(state);
}

function planBatterer(state: GameState, g: GiantState) {
  const hull = bodyOf(state, g)!;
  const missing = (["gunL", "gunR", "eye", "jaw"] as GiantPart[]).filter((p) => !part(state, g, p));
  if (!g.down && hull.hp <= hull.maxHp * RULES.btFallAt) {
    g.move = "fall";
    g.at = UNDER;
  } else if (g.down) {
    g.move = "crawl";
    g.at = [eyeCol(state, g)];
  } else if (missing.length && (g.heap ?? 0) > 0 && part(state, g, "heap")) {
    g.move = "rebuild";
  } else if (g.core === "open") {
    g.move = "core";
  } else if (g.core === "buried" && Object.values(g.hurt).reduce((a, b) => a + b, 0) < RULES.btDistract) {
    g.move = "dig";
    g.at = [g.coreCol!];
  } else {
    if (g.core === "buried") log(state, "Your fire takes its eye off the dig. It turns to look for whoever did that.");
    g.move = "club";
    const c = eyeCol(state, g);
    g.at = [c, c <= 2 ? c + 1 : c - 1]; // one gun where it looks, the other beside it
  }
}

function planBarger(state: GameState, g: GiantState) {
  const head = part(state, g, "head");
  const legsLost = (part(state, g, "fore") ? 0 : 1) + (part(state, g, "hind") ? 0 : 1);
  const edible = state.units.filter((u) => u.giant === "barger" && u.gpart === "wreck" && u.hp > 0 && !u.foam && !((u.sealed ?? 0) > 0));
  const heldUnit = unit(state, g.held);
  if (g.held && !heldUnit) g.held = undefined;
  if (heldUnit && !working(head)) release(state, g, "Its jaw is jammed.");
  const front = living(state, "friendly").find((u) => u.slot === HOME.head && !u.elevated);
  if (heldUnit && working(head)) {
    g.move = "bite";
    g.target = heldUnit.uid;
    g.at = [heldUnit.slot];
  } else if (legsLost === 2 && !g.down) {
    g.move = "drop";
    g.at = UNDER;
  } else if ((legsLost > 0 || !head) && edible.length) {
    g.move = "feed";
  } else if (!working(head) || g.lastMove === "bite" || g.lastMove === "feed") {
    // Its weight: it puts a foot down where Jubey stands, and beside it.
    g.move = "stomp";
    const c = jubeyCol(state);
    g.at = [c, c < HOME.head! ? c + 1 : c > HOME.head! ? c - 1 : c + 1].filter((x) => x >= 0 && x <= 5);
  } else if (front) {
    // Whatever stands in front of its teeth gets them. Step out of the column and it snaps on nothing.
    g.move = "bite";
    g.at = [HOME.head!];
  } else {
    // The chain goes for whatever stands farthest from its teeth: it hauls you out of where you thought you were safe.
    const head2 = HOME.head!;
    const reach = living(state, "friendly").filter((u) => u.slot !== head2 && !u.elevated);
    const t = reach.sort((a, b) => Math.abs(b.slot - head2) - Math.abs(a.slot - head2) || (a.kind === "jubey" ? -1 : b.kind === "jubey" ? 1 : 0))[0];
    if (t) {
      g.move = "chain";
      g.target = t.uid;
    } else {
      g.move = "stomp";
      g.at = [1, 4];
    }
  }
}

function planDeadstick(state: GameState, g: GiantState) {
  const wl = working(part(state, g, "wingL"));
  const wr = working(part(state, g, "wingR"));
  const anyWing = part(state, g, "wingL") || part(state, g, "wingR");
  const sees = working(part(state, g, "deck"));
  if (!anyWing && !g.down) {
    g.move = "belly";
    g.at = UNDER;
    return;
  }
  if (g.down) {
    g.move = "drag";
    g.target = jubey(state)?.uid;
    return;
  }
  const j = jubeyCol(state);
  // A rhythm of three: it lands on you (when it can fly), then a wing or its engines, then it climbs to lift off again.
  const beat = (g.beat ?? 0) % 3;
  if (beat === 2) {
    g.move = "climb";
    return;
  }
  if (beat === 0 && wl && wr && sees && !g.flew) {
    // It comes down with its chest over Jubey and a wing's width toward the wall: a step toward the middle clears it.
    g.move = "stoop";
    g.at = [j, j + (j <= 2 ? -1 : 1)].filter((c) => c >= 0 && c <= 5);
    return;
  }
  // Otherwise a wing through the side of your line with more on it, or the engines down it, by turns.
  // Blind (no flight deck), it picks a side at random.
  const units = (cols: number[]) => living(state, "friendly").filter((u) => cols.includes(u.slot)).length;
  const l = units([0, 1, 2]);
  const r = units([3, 4, 5]);
  const side = sees ? (l > r ? 0 : r > l ? 1 : j <= 2 ? 0 : 1) : pick(state, [0, 1]);
  g.move = beat === 1 && g.lastMove === "stoop" && (wl || wr) ? (pick(state, [0, 1]) ? "sweep" : "blast") : g.lastMove !== "sweep" && (side === 0 ? wl : wr) ? "sweep" : "blast";
  if (g.move === "sweep" && !(side === 0 ? wl : wr)) g.move = "blast";
  g.at = side === 0 ? [0, 1, 2] : [3, 4, 5];
}

// ---------- what it will do, for the board ----------

export interface GiantMark {
  cols: number[];
  dmg: number;
  label: string;
}

function blowDmg(g: GiantState, gun: Unit | undefined, base: number): number {
  return base + (g.flare ?? 0) + (gun?.atk ?? 0);
}
function swingingGuns(state: GameState, g: GiantState): Unit[] {
  const guns = [part(state, g, "gunL"), part(state, g, "gunR")].filter(working);
  return g.starving || g.move === "crawl" ? guns.slice(0, 1) : guns;
}

/** The columns of your line the giant's move lands on, and how hard. Worked out from what still stands. */
export function giantMarks(state: GameState): GiantMark[] {
  const g = giantOf(state);
  if (!g) return [];
  now = state.turn;
  switch (g.move) {
    case "dig": {
      const guns = swingingGuns(state, g);
      const dmg = guns.reduce((n, gun) => n + blowDmg(g, gun, RULES.btDigBlow), 0);
      if (!dmg) return [];
      const c = g.at[0];
      const beside = [c - 1, c + 1].filter((x) => x >= 0 && x <= 5);
      return [
        { cols: [c], dmg, label: "DIG" },
        { cols: beside, dmg: RULES.btDebris, label: "RUBBLE" },
      ];
    }
    case "club":
    case "crawl": {
      const guns = swingingGuns(state, g);
      if (!guns.length) return [];
      // Two guns: one where it looks, one beside it. One gun: where it looks.
      return guns.map((gun, i) => ({ cols: [g.at[guns.length === 2 ? i : 0]], dmg: blowDmg(g, gun, RULES.btBlow), label: "CLUB" }));
    }
    case "fall":
      return [{ cols: g.at, dmg: RULES.btFall, label: "FALL" }];
    case "chain": {
      const t = unit(state, g.target);
      return t && working(part(state, g, "head")) ? [{ cols: [t.slot], dmg: RULES.bgHaul, label: "CHAIN" }] : [];
    }
    case "bite":
      return working(part(state, g, "head")) ? [{ cols: [unit(state, g.held)?.slot ?? g.at[0]], dmg: RULES.bgBite, label: "BITE" }] : [];
    case "stomp":
      return [{ cols: g.at, dmg: RULES.bgStomp, label: "STOMP" }];
    case "drop":
      return [{ cols: g.at, dmg: RULES.bgDrop, label: "DROP" }];
    case "stoop":
      return [{ cols: g.at, dmg: RULES.dsStoop, label: "LANDS" }];
    case "sweep":
      return [{ cols: g.at, dmg: RULES.dsSweep, label: "SWEEP" }];
    case "blast":
      return [{ cols: g.at, dmg: RULES.dsBlast, label: "BLAST" }];
    case "belly":
      return [{ cols: g.at, dmg: RULES.dsBelly, label: "BELLY" }];
    case "drag": {
      const t = unit(state, g.target) ?? jubey(state);
      return t ? [{ cols: [t.slot], dmg: RULES.dsDrag, label: "DRAG" }] : [];
    }
    default:
      return [];
  }
}

/** Damage marked on a column of your line this turn. */
export function giantIncoming(state: GameState, col: number): number {
  return giantMarks(state)
    .filter((m) => m.cols.includes(col))
    .reduce((n, m) => n + m.dmg, 0);
}

/** A short name for the move, for its badge and the intentions list. */
export function moveName(state: GameState, g: GiantState): string {
  const cols = (c: number[]) => (c.length > 2 ? `C${c[0] + 1}-${c[c.length - 1] + 1}` : c.map((x) => `C${x + 1}`).join("+"));
  const t = unit(state, g.target ?? g.held);
  switch (g.move) {
    case "dig":
      return `digging at ${cols(g.at)} for the core (${g.dig ?? 0}/${RULES.btDig})`;
    case "club":
      return `clubbing ${cols(g.at)}`;
    case "crawl":
      return `dragging itself on its guns: one blow at ${cols(g.at)}`;
    case "core":
      return "drawing the core in";
    case "rebuild":
      return "building itself back up from the heap: its hull is open";
    case "fall":
      return `falling on ${cols(g.at)}`;
    case "chain":
      return t ? `throwing its chain at ${label(t.kind)}` : "throwing its chain";
    case "bite":
      return t ? `biting ${label(t.kind)}` : "biting";
    case "feed":
      return "eating a wreck to grow back what it lost: its hull is open";
    case "stomp":
      return `stamping on ${cols(g.at)}`;
    case "drop":
      return `dropping on ${cols(g.at)}`;
    case "stoop":
      return `lifting off to land on ${cols(g.at)}`;
    case "sweep":
      return `sweeping a wing through ${cols(g.at)}`;
    case "blast":
      return `running up its engines down ${cols(g.at)}`;
    case "belly":
      return `going down on its belly over ${cols(g.at)}`;
    case "drag":
      return t ? `dragging itself after ${label(t.kind)}` : "dragging itself after you";
    case "climb":
      return "turning on its wrists and climbing, to lift off again";
    default:
      return "watching";
  }
}

// ---------- damage hooks ----------

/** A burst chassis is a hole into the plane creature's body: the hit goes through to it. Open, it meets no armor. */
export function giantRedirect(state: GameState, target: Unit): { target: Unit; open: boolean } | null {
  if (target.giant !== "deadstick" || (target.gpart !== "chassisL" && target.gpart !== "chassisR")) return null;
  const g = state.giant;
  const fuse = g ? bodyOf(state, g) : undefined;
  if (!fuse) return null;
  return { target: fuse, open: chassisOpen(state, target.gpart) };
}
/**
 * One card reaches the plane creature's body once by each way in, not twice: a sweep across a burst
 * chassis and the body beside it hits the body once, whichever it met first. Several hits from one card
 * by the same way in (a burst of rounds) all land.
 */
export function giantPathBlocked(state: GameState, body: Unit, via: "direct" | "chassis"): boolean {
  const g = state.giant;
  if (!g || g.kind !== "deadstick" || body.gpart !== "fuse" || !state.cardInPlay) return false;
  const seq = state.playSeq ?? 0;
  if (g.bodyPath?.seq === seq && g.bodyPath.via !== via) return true;
  g.bodyPath = { seq, via };
  return false;
}

/** Which burst chassis faces you this turn: it turns as it moves. */
export function chassisOpen(state: GameState, p: GiantPart): boolean {
  return (state.turn % 2 === 1) === (p === "chassisL");
}

/** Armor a giant part has lost to its state this turn (its hull open, its mouth hanging, its stages). */
export function giantArmorMod(state: GameState, u: Unit): number {
  if (!u.giant) return 0;
  const g = state.giant;
  if (!g || g.kind !== u.giant) return 0;
  if (u.gpart === "hull") {
    if (g.down || g.move === "rebuild") return -u.armor;
    let mod = 0;
    if (u.hp <= u.maxHp * RULES.btShed) mod -= 1;
    if (u.hp <= u.maxHp * RULES.btStrip) mod -= 1;
    if (!part(state, g, "jaw")) mod -= 1;
    return mod;
  }
  // The Barger: in a turn it bites, feeds or throws its chain, its jaw hangs, and a shot from in front meets no armor.
  if ((u.gpart === "head" || u.gpart === "body") && mouthOpen(g)) return -u.armor;
  return 0;
}
export function mouthOpen(g: GiantState): boolean {
  return g.kind === "barger" && (g.move === "chain" || g.move === "bite" || g.move === "feed");
}
/** Extra damage: down the Barger's throat while its mouth hangs open. */
export function giantBonus(state: GameState, u: Unit): number {
  const g = state.giant;
  return u.gpart === "head" && g && g.kind === "barger" && mouthOpen(g) ? RULES.bgThroat : 0;
}

/** After a hit lands on a giant part: who hurt it, and whether the Barger lets go. */
export function giantHurt(state: GameState, u: Unit, dmg: number, by: string | undefined) {
  const g = state.giant;
  if (!g || !u.giant || dmg <= 0) return;
  const who = by ?? jubey(state)?.uid ?? "jubey";
  g.hurt[who] = (g.hurt[who] ?? 0) + dmg;
  if (u.gpart === "head" && g.held && (u.hp <= 0 || (u.dmgTurn ?? 0) >= RULES.bgLetGo)) release(state, g, "The jaw drops open.");
}

function release(state: GameState, g: GiantState, why: string) {
  const t = unit(state, g.held);
  g.held = undefined;
  if (t) log(state, `${why} The ${label(t.kind)} is out of its teeth.`);
  if (g.move === "bite") {
    g.move = "idle";
    g.at = [];
  }
}

/** A unit the Barger holds cannot shift. */
export function giantHolds(state: GameState, u: Unit): string | null {
  const g = giantOf(state);
  return g && g.held === u.uid ? "held in the Barger's teeth" : null;
}

/** Parts never die by being "removed": a burst chassis is a hole, not a thing. */
export function giantUnkillable(u: Unit): boolean {
  return u.giant === "deadstick" && (u.gpart === "chassisL" || u.gpart === "chassisR");
}

// ---------- its turn ----------

/** Called when a giant part's turn comes. The body moves; the rest do nothing on their own. */
export function giantAct(state: GameState, u: Unit): boolean {
  if (!u.giant) return false;
  now = state.turn;
  const g = state.giant;
  if (!g || g.gone || g.kind !== u.giant || !isBody(u)) return true;
  if (g.planned !== state.turn) giantPlan(state, u);
  if (u.stunned > 0 || u.foam) log(state, `${GIANT_NAMES[g.kind]} shrugs it off. It is too big to stop that way.`);
  if (g.kind === "batterer") actBatterer(state, g);
  else if (g.kind === "barger") actBarger(state, g);
  else actDeadstick(state, g);
  g.lastMove = g.move;
  g.beat = (g.beat ?? 0) + 1;
  return true;
}

function hitCols(state: GameState, cols: number[], dmg: number, src: string, missLine?: string) {
  let any = false;
  for (const c of cols) {
    const t = friendAt(state, c);
    if (!t) continue;
    any = true;
    deal(state, t, dmg, src);
  }
  if (!any && missLine) log(state, missLine);
}

function actBatterer(state: GameState, g: GiantState) {
  const hull = bodyOf(state, g)!;
  switch (g.move) {
    case "dig":
    case "club":
    case "crawl": {
      const guns = swingingGuns(state, g);
      if (!guns.length) {
        log(state, "It has nothing left to swing.");
        break;
      }
      const col = g.at[0];
      guns.forEach((gun, i) => {
        const c = g.move === "dig" || guns.length === 1 ? col : g.at[i];
        const t = friendAt(state, c);
        const dmg = blowDmg(g, gun, g.move === "dig" ? RULES.btDigBlow : RULES.btBlow);
        if (t) deal(state, t, dmg, `The ${gun.gpart === "gunL" ? "left" : "right"} gun`);
        else log(state, `The ${gun.gpart === "gunL" ? "left" : "right"} gun comes down on column ${c + 1}. The floor buckles.`);
      });
      if (g.move === "dig") {
        for (const c of [col - 1, col + 1]) {
          const t = friendAt(state, c);
          if (t) deal(state, t, RULES.btDebris, "Flying debris");
        }
        g.dig = (g.dig ?? 0) + guns.length;
        if (g.dig >= RULES.btDig) {
          g.core = "open";
          log(state, `The floor of column ${col + 1} caves in. A POWER CORE lies open. It will draw it in on its next turn. Burst it first (Jubey, beside it, ${RULES.btBurstEnergy} Energy), or let it feed.`);
        }
      }
      break;
    }
    case "core":
      if (g.core !== "open") {
        log(state, "Its magnet reaches for a core that is not there any more.");
        break;
      }
      g.core = "taken";
      g.flare = (g.flare ?? 0) + RULES.btFlare;
      repair(state, hull, RULES.btCoreMend, "The core");
      log(state, `MAGNETISED. The core flies into its chest and the reactor flares: +${RULES.btFlare} to every blow.`);
      break;
    case "rebuild": {
      const order: GiantPart[] = ["gunL", "gunR", "eye", "jaw"];
      const p = order.find((x) => !part(state, g, x) && !state.units.some((u) => u.hp > 0 && u.side === "enemy" && u.slot === HOME[x]));
      const heap = part(state, g, "heap");
      if (!p || !heap) {
        log(state, "It digs in the heap and finds nothing it can use.");
        break;
      }
      const kind = LAYOUT.batterer.find(([, q]) => q === p)![0];
      const junk = { gunL: "a crane jib with a breaking ball", gunR: "another giant's leg, for a club", eye: "a dead giant's face, one lamp still in it", jaw: "a digger's bucket" }[p as "gunL"];
      spawn(state, kind, "enemy", HOME[p]!, { giant: "batterer", gpart: p, atk: p === "gunL" || p === "gunR" ? 1 : 0, note: `rebuilt: ${junk}` });
      g.heap = (g.heap ?? 1) - 1;
      log(state, `IT BUILDS ITSELF BACK UP: ${junk} where its ${p === "gunL" ? "left gun" : p === "gunR" ? "right gun" : p} was.${p === "gunL" || p === "gunR" ? " It hits harder than the old one." : ""}`);
      if ((g.heap ?? 0) <= 0) {
        heap.hp = 0;
        state.units = state.units.filter((u) => u.uid !== heap.uid);
        log(state, "The scrap heap is spent.");
      }
      break;
    }
    case "fall":
      log(state, "IT COMES DOWN. Its knees go and the whole of it falls across your line.");
      hitCols(state, g.at, RULES.btFall, "The falling Batterer");
      g.down = true;
      break;
    default:
      break;
  }
}

function actBarger(state: GameState, g: GiantState) {
  const head = part(state, g, "head");
  switch (g.move) {
    case "chain": {
      const t = unit(state, g.target);
      if (!t || !working(head)) {
        log(state, "The chain rattles and falls short.");
        break;
      }
      const to = HOME.head!;
      const from = t.slot;
      if (from !== to) {
        const there = friendAt(state, to);
        if (there) there.slot = from;
        t.slot = to;
      }
      log(state, `THE CHAIN. The ${label(t.kind)} is hauled from column ${from + 1} into its teeth.`);
      deal(state, t, RULES.bgHaul, "The chain");
      if (t.hp > 0 && state.units.includes(t)) g.held = t.uid;
      break;
    }
    case "bite": {
      const t = unit(state, g.held) ?? friendAt(state, HOME.head!);
      if (!t || !working(head) || t.elevated) {
        log(state, "Its jaw closes on nothing.");
        g.held = undefined;
        break;
      }
      deal(state, t, RULES.bgBite, "The teeth");
      g.held = undefined;
      if (t.hp <= 0 && t.kind !== "jubey") {
        log(state, `It keeps the ${label(t.kind)}. A frame it kills in its teeth, it eats.`);
        grow(state, g);
      } else if (t.hp > 0) log(state, `It spits the ${label(t.kind)} out.`);
      break;
    }
    case "feed": {
      const w = state.units.filter((u) => u.giant === "barger" && u.gpart === "wreck" && u.hp > 0 && !u.foam && !((u.sealed ?? 0) > 0)).sort((a, b) => Math.abs(a.slot - 2) - Math.abs(b.slot - 2))[0];
      if (!w) {
        log(state, "It noses at the wrecks and finds them sealed.");
        break;
      }
      w.hp = 0;
      state.units = state.units.filter((u) => u.uid !== w.uid);
      log(state, `IT EATS THE WRECK in column ${w.slot + 1}.`);
      grow(state, g);
      break;
    }
    case "stomp":
      hitCols(state, g.at, RULES.bgStomp, "Its weight", "Its feet come down on empty floor.");
      break;
    case "drop":
      log(state, "Its legs are gone. IT DROPS on whatever is under it.");
      hitCols(state, g.at, RULES.bgDrop, "The falling Barger");
      g.down = true;
      break;
    default:
      break;
  }
}

/** What the Barger grows back from a frame it eats: its head first, then legs, then plate. */
function grow(state: GameState, g: GiantState) {
  g.eaten = (g.eaten ?? 0) + 1;
  const order: GiantPart[] = ["head", "fore", "hind"];
  const p = order.find((x) => !part(state, g, x) && !state.units.some((u) => u.hp > 0 && u.side === "enemy" && u.slot === HOME[x]));
  if (p) {
    const kind = LAYOUT.barger.find(([, q]) => q === p)![0];
    spawn(state, kind, "enemy", HOME[p]!, { giant: "barger", gpart: p, note: "grown back out of a frame it ate" });
    log(state, p === "head" ? "New teeth stand up out of the keel, forged from gun barrels and plate." : `A new ${p === "fore" ? "foreleg" : "hind leg"} unfolds: three dead frames end to end.`);
    if (g.down && part(state, g, "fore") && part(state, g, "hind")) {
      g.down = false;
      log(state, "It stands up again.");
    } else if (g.down && (part(state, g, "fore") || part(state, g, "hind"))) {
      g.down = false;
      log(state, "It gets a leg under it and stands up again.");
    }
  } else {
    const body = bodyOf(state, g);
    if (body) repair(state, body, RULES.bgEatMend, "What it ate");
  }
}

function actDeadstick(state: GameState, g: GiantState) {
  g.flew = false;
  switch (g.move) {
    case "stoop": {
      log(state, "IT LIFTS OFF, clears the roofs, and comes down on your line.");
      const out: -1 | 1 = g.at[0] <= 2 ? -1 : 1; // thrown toward the wall it came down beside
      const hit = g.at.map((c) => friendAt(state, c));
      hit.forEach((t) => {
        if (!t) return;
        deal(state, t, RULES.dsStoop, "Its landing gear");
        if (t.hp > 0 && state.units.includes(t)) throwClear(state, t, out);
      });
      if (!hit.some(Boolean)) log(state, "It lands on empty floor.");
      g.flew = true;
      break;
    }
    case "sweep": {
      const wing = g.at[0] === 0 ? part(state, g, "wingL") : part(state, g, "wingR");
      if (!working(wing)) {
        log(state, "Its wing stays folded.");
        break;
      }
      hitCols(state, g.at, RULES.dsSweep, "The wing", "The wing comes round through empty air.");
      break;
    }
    case "blast": {
      const engines = [part(state, g, "wingL"), part(state, g, "wingR")].filter(working).length;
      if (!engines) {
        log(state, "Its engines cough and stay dead.");
        break;
      }
      const dir: -1 | 1 = g.at[0] === 0 ? -1 : 1;
      const push = engines === 2 ? RULES.dsBlastPush : 1;
      log(state, `THE ENGINES RUN UP. Everything in ${g.at.map((c) => c + 1).join(", ")} is blown down the line.`);
      const caught = living(state, "friendly").filter((u) => g.at.includes(u.slot)).sort((x, y) => (dir < 0 ? x.slot - y.slot : y.slot - x.slot));
      for (const t of caught) blowAlong(state, t, dir, push);
      if (!caught.length) log(state, "The blast scours empty floor.");
      break;
    }
    case "belly":
      log(state, "Both wings gone, IT GOES DOWN ON ITS BELLY across your line.");
      hitCols(state, g.at, RULES.dsBelly, "Its belly");
      g.down = true;
      break;
    case "drag": {
      const t = unit(state, g.target) ?? jubey(state);
      if (t) deal(state, t, RULES.dsDrag, "It drags itself on and drops on");
      break;
    }
    case "climb":
      log(state, "It turns on its wrists and climbs, engines whining, to lift off again.");
      break;
    default:
      break;
  }
}

/** Thrown clear of a landing: a column outward, or hurt more against whatever is in the way. */
function throwClear(state: GameState, t: Unit, dir: -1 | 1) {
  const to = t.slot + dir;
  if (to < 0 || to > 5 || friendAt(state, to)) {
    deal(state, t, RULES.dsWall, "Thrown against what stood beside it,");
    return;
  }
  t.slot = to;
  log(state, `The ${label(t.kind)} is thrown clear to column ${to + 1}.`);
}

/** Blown along the line: each column it cannot go, it is hurt more. */
function blowAlong(state: GameState, t: Unit, dir: -1 | 1, push: number) {
  let moved = 0;
  for (let i = 0; i < push; i++) {
    const to = t.slot + dir;
    if (to < 0 || to > 5 || friendAt(state, to)) break;
    t.slot = to;
    moved += 1;
  }
  const stopped = push - moved;
  if (moved) log(state, `The ${label(t.kind)} is blown ${moved} column${moved > 1 ? "s" : ""}, to column ${t.slot + 1}.`);
  deal(state, t, RULES.dsBlast + (stopped ? RULES.dsWall : 0), stopped ? "The blast, and what stopped it," : "The blast");
}

// ---------- deaths, the end, leaving ----------

/** A part is destroyed. The body ends the fight. */
export function giantOnKilled(state: GameState, u: Unit) {
  const g = state.giant;
  if (!g || !u.giant || g.kind !== u.giant) return;
  if (isBody(u)) {
    collapse(state, g);
    return;
  }
  const lines: Partial<Record<GiantPart, string>> = {
    gunL: "The left gun drops off its arm. One blow fewer.",
    gunR: "The right gun drops off its arm. One blow fewer.",
    eye: "The eye goes dark. It will swing at noises now.",
    jaw: "The jaw tears away. Its hull is open behind it.",
    heap: "The scrap heap is shot to pieces. Nothing left to build with.",
    fore: "Its forelegs fold under it.",
    hind: "Its hind legs give.",
    head: "Its head is smashed open. It cannot bite until it grows teeth again.",
    wreck: "The wreck comes apart. Nothing left in it to eat.",
    wingL: "The left wing tears off, and its engine with it.",
    wingR: "The right wing tears off, and its engine with it.",
    deck: "The flight deck goes dark. It is flying blind.",
  };
  const line = lines[u.gpart!];
  if (line) log(state, line);
  if (u.gpart === "heap") g.heap = 0;
  if (u.gpart === "head" && g.held) release(state, g, "The head is gone.");
}

function collapse(state: GameState, g: GiantState) {
  grantRelic(state, `out of ${GIANT_NAMES[g.kind]}'s wreck`); // v1.9
  for (const p of state.units) if (p.giant === g.kind) p.hp = 0;
  state.units = state.units.filter((p) => p.giant !== g.kind);
  g.held = undefined;
  g.fell = true;
  g.move = "idle";
  g.at = [];
  const end: Record<GiantKind, string> = {
    batterer: "ITS LIGHT GOES OUT. The reactor gutters, the eye dims, and the Batterer is a heap of scrap at last.",
    barger: "One light goes out, then the other, then the dark in its head. What is left of the Barger is an empty hood.",
    deadstick: "The lights in it go out one after another, the red one on its back last. Deadstick is wreckage again.",
  };
  log(state, end[g.kind]);
  addScrap(state, RULES.giantScrap, "Picked from the giant");
  state.lvl.rareNext = true;
}

/** After its turn: stuns and seals on its parts wear off, and a giant that has had long enough leaves. */
export function giantEnemyPhaseEnd(state: GameState) {
  const g = giantOf(state);
  if (!g) return;
  for (const p of state.units) {
    if (p.giant !== g.kind || p.hp <= 0) continue;
    if (p.stunned > 0) p.stunned -= 1;
    if ((p.sealed ?? 0) > 0) p.sealed! -= 1;
  }
  if (state.turn >= RULES.giantLeave) {
    const lines: Record<GiantKind, string> = {
      batterer: "The Batterer turns away and stamps off toward its junkyard. It will build itself up again there.",
      barger: "The Barger hauls itself off into the dark with what it ate.",
      deadstick: "Deadstick runs, lifts over the roofs, and is gone.",
    };
    log(state, lines[g.kind]);
    for (const p of state.units) if (p.giant === g.kind) p.hp = 0;
    state.units = state.units.filter((p) => p.giant !== g.kind);
    g.gone = true;
    g.held = undefined;
  }
}

// ---------- Jubey's answer to the Batterer's core ----------

/** The core lies open and Jubey stands beside it. */
export function burstCoreReady(state: GameState, j: Unit): string | null {
  const g = giantOf(state);
  if (!g || g.kind !== "batterer" || g.core !== "open") return null;
  return Math.abs(j.slot - (g.coreCol ?? 0)) <= 2 ? "" : `Stand within 2 columns of column ${(g.coreCol ?? 0) + 1}.`;
}

export function burstCore(state: GameState) {
  const g = giantOf(state);
  if (!g || g.kind !== "batterer" || g.core !== "open") return;
  if (!payEnergy(state, RULES.btBurstEnergy, false)) return;
  const c = g.coreCol ?? 0;
  log(state, "Jubey puts a round into the open core. IT BURSTS.");
  for (const t of living(state, "friendly").filter((u) => Math.abs(u.slot - c) <= 1)) deal(state, t, RULES.btBurstNear, "The bursting core");
  const hull = bodyOf(state, g);
  if (hull) deal(state, hull, RULES.btBurstHull, "The burst core", { pierce: 99 });
  g.core = "burst";
  g.starving = true;
  if (giantOf(state)) log(state, "The Batterer gets nothing from it. Starving now, it can only swing one gun a turn.");
}

/** A quick read for the sheet of a giant part. */
export function partNote(state: GameState, u: Unit): string {
  const g = state.giant;
  if (!g || !u.giant) return "";
  switch (u.gpart) {
    case "hull":
      return `${g.down ? "DOWN" : u.hp <= u.maxHp * RULES.btStrip ? "STRIPPED" : u.hp <= u.maxHp * RULES.btShed ? "SHEDDING" : "STANDING"}${g.move === "rebuild" ? " · HULL OPEN" : ""} · core ${g.core}${(g.flare ?? 0) > 0 ? " · reactor flaring" : ""}${g.starving ? " · starving" : ""}`;
    case "heap":
      return `${g.heap ?? 0} rebuild${(g.heap ?? 0) === 1 ? "" : "s"} left in it`;
    case "head":
      return mouthOpen(g) ? "MOUTH OPEN: no armor, and +1 down its throat" : "mouth shut";
    case "body":
      return `${g.down ? "DOWN · " : ""}eaten ${g.eaten ?? 0}${mouthOpen(g) ? " · JAW HANGING: no armor this turn" : " · mouth shut: armor holds"}`;
    case "wreck":
      return u.foam || (u.sealed ?? 0) > 0 ? "sealed: it cannot eat this" : "it can eat this to grow back a part";
    case "chassisL":
    case "chassisR":
      return chassisOpen(state, u.gpart) ? "FACING YOU: a hit goes into its body with no armor" : "turned away: a hit meets its body's armor";
    case "fuse":
      return g.down ? "DOWN on its belly" : g.flew ? "landed: it cannot lift off again this turn" : "can lift off";
    case "deck":
      return "its eyes";
    default:
      return "";
  }
}
