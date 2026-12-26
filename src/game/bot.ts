// A heuristic player for the balance sim, and a random player for the fuzz test.
// The heuristic bot is a decent-but-not-clever pilot: its results are a floor.

import { canUpgrade, upgradeOffer, upgradePrice } from "./content19";
import { missedHalls, returnsLeft } from "./content18";
import type { LoadoutPick, ServiceRecord } from "./record";
import * as WS from "./workshop";
import { CARDS, ENERGY_UP, HP_UP, RULES, hasTag, type CardId } from "./data";
import { allies, enemyHitChance, eventView, jubey, legalActions, living, reduce, type Action, type GameState } from "./engine";
import { chassisOpen, giantIncoming, giantOf, mouthOpen } from "./giants";
import { canSpin } from "./dragon";
import type { Unit } from "./state";

export interface BotStyle {
  loadout: LoadoutPick;
  /** v1.4: the service record a run starts with (packages need it). */
  record?: ServiceRecord;
  risky: boolean;
  /** Strip wrecks while Threat stays under this. 0 = never salvage. */
  salvageUnderThreat: number;
  /** Take risky event options. */
  bold: boolean;
  /** Decon Bays to pass before cashing out. */
  legs: number;
  /** Use the brief's machine cards. */
  machines: boolean;
}

export const CAREFUL: BotStyle = { loadout: "buddy", risky: false, salvageUnderThreat: 3, bold: false, legs: 1, machines: true };
export const GREEDY: BotStyle = { loadout: "buddy", risky: true, salvageUnderThreat: 99, bold: true, legs: 1, machines: true };
export const PASSIVE: BotStyle = { loadout: "lootbox", risky: false, salvageUnderThreat: 0, bold: false, legs: 1, machines: false };

const REWARD_ORDER: CardId[] = [
  "SLUG", "MT_RACK", "MT_CANNON", "HOOK", "MT_ROCKET", "BUILDER", "BURST", "MT_BURST", "JACK", "MT_DISABLER", "LEECH", "SHEPHERD", "MT_GRIP",
  "WALKER", "FLUSH", "MT_CHAINSAW", "FOAM", "MT_PLUME", "PLATE", "MT_NAILS", "MT_COVER", "POSSUM", "GUNNEST", "MT_WING",
  "WARFRAME", "WELDER", "MT_BARREL", "CELL", "COFFIN", "MT_DISARM", "WEDGE", "CLAMPJAW", "LOCKBANDS", "BULKHEAD", "MT_TRIANG", "FLARE",
  "MT_COMMIT", "SERVO", "MT_BLITZ", "REFLEX", "MT_WATCH", "STRIP", "MT_MAGNET", "QUIET", "POD", "MEMTAP", "BEACON",
];
const MACHINE_CARDS: CardId[] = ["MT_WING", "CLAMPJAW", "POD", "LOCKBANDS", "WEDGE", "MEMTAP", "BUILDER", "JACK", "SHEPHERD", "WALKER", "POSSUM", "GUNNEST", "WARFRAME", "BULKHEAD", "LEECH", "SERVO", "HAND", "BEACON"];

// Safest-first and boldest-first option orders per event.
const SAFE: Record<string, string[]> = {
  scared: ["accept", "leave"],
  choice: ["CHOICE_SCRAP_BAIT", "CHOICE_SEALED_LOCKER", "CHOICE_CUT_COMMS", "NONE"],
  remembers: ["recall"],
  patient: ["walker", "leave"],
  yard: ["badge", "sabotage", "leave"],
  hallway: ["mark", "search", "force", "follow"],
  "hw-maint": ["assist", "sneak"],
  "hw-behind": ["ambush"],
  "hw-salvage": ["drone", "none"],
  "hw-circle": ["drone", "inspect", "mark", "fight"],
  "hw-eats": ["seal", "retreat"],
  custody: ["keep-pod", "keep-clamp", "pstrip", "dismantle", "release"],
  "r8-recovery": ["observe"],
  "r8-brawler": ["lure", "evade"],
  "r8-relay": ["talk", "intercept", "network", "assault"],
  "r8-pod": ["ground", "walker", "track"],
  "r8-talk": ["call", "exchange", "codes"],
  prisoner: ["leave"],
  mech: ["inspect", "salvage"],
  cargo: ["below", "leave"],
  fleeing: ["ask", "shelter"],
};
const BOLD: Record<string, string[]> = {
  scared: ["accept", "leave"],
  choice: ["CHOICE_SCRAP_BAIT", "CHOICE_SEALED_LOCKER", "CHOICE_COOLANT_SIPHON", "CHOICE_CUT_COMMS", "NONE"],
  remembers: ["follow"],
  patient: ["badge", "walker", "repair", "strip", "leave"],
  yard: ["badge", "commission", "scavenge", "leave"],
  hallway: ["search", "scout", "mark", "follow"],
  "hw-maint": ["assist", "dismantle", "sneak"],
  "hw-behind": ["walker", "ambush"],
  "hw-salvage": ["leech", "drone", "all"],
  "hw-circle": ["leech", "mark", "fight"],
  "hw-eats": ["harvest", "extract", "seal"],
  custody: ["keep-pod", "keep-clamp", "tap-hazard", "tow", "pstrip", "dismantle", "release"],
  "r8-recovery": ["attack"],
  "r8-brawler": ["face"],
  "r8-relay": ["talk", "intercept", "assault"],
  "r8-pod": ["ground", "walker", "pursue"],
  "r8-talk": ["call", "exchange", "come"],
  prisoner: ["band", "tap", "strip", "leave"],
  mech: ["inspect", "repair", "take", "salvage"],
  cargo: ["below", "drone", "leave"],
  fleeing: ["ask", "help", "shelter"],
};

function incoming(s: GameState): number {
  const j = jubey(s);
  let sum = 0;
  for (const e of living(s, "enemy")) {
    const p = e.plan;
    if (!p || (p.type !== "attack" && p.type !== "missile") || p.targetUid !== j?.uid) continue;
    sum += (p.dmg ?? 1) * enemyHitChance(s, e);
  }
  if (j) sum += giantIncoming(s, j.slot); // v1.6
  return sum;
}

/** v1.6: what to hit first in a giant: the part that opens it up, else its body. */
function giantPrime(s: GameState, foes: Unit[]): Unit | undefined {
  const g = giantOf(s);
  if (!g) return undefined;
  const at = (p: string) => foes.find((u) => u.gpart === p);
  if (g.kind === "batterer") {
    const missing = ["gunL", "gunR", "eye", "jaw"].some((p) => !at(p));
    return (g.move === "rebuild" || g.down ? at("hull") : undefined) ?? at("jaw") ?? (missing ? at("heap") : undefined) ?? at("hull");
  }
  if (g.kind === "barger") {
    if (g.held) return at("head") ?? at("body");
    return (mouthOpen(g) ? at("body") : undefined) ?? (!at("fore") || !at("hind") ? foes.find((u) => u.gpart === "wreck") : undefined) ?? at("head") ?? at("body");
  }
  return foes.find((u) => (u.gpart === "chassisL" || u.gpart === "chassisR") && chassisOpen(s, u.gpart)) ?? at("fuse");
}

/** v1.6: step out of the columns a giant has marked, if there is somewhere safe to go. */
function dodge(s: GameState, acts: Action[]): { a: Action; score: number } | null {
  const g = giantOf(s);
  if (!g) return null;
  let best: { a: Action; score: number } | null = null;
  for (const a of acts) {
    if (a.type !== "command" || (a.cmd !== "shift-left" && a.cmd !== "shift-right")) continue;
    const u = s.units.find((x) => x.uid === a.uid);
    if (!u) continue;
    const here = giantIncoming(s, u.slot);
    const there = giantIncoming(s, u.slot + (a.cmd === "shift-left" ? -1 : 1));
    if (here <= there || here === 0) continue;
    const lethal = here >= u.hp + (u.kind === "jubey" ? s.block : 0);
    const score = u.kind === "jubey" ? (lethal ? 92 : here >= 3 ? 72 : 40) : lethal ? 66 : 33;
    if (!best || score > best.score) best = { a, score };
  }
  // Jubey's way out is blocked by one of ours: move that one along first (allies shift free).
  const j = jubey(s);
  const jHere = j ? giantIncoming(s, j.slot) : 0;
  if (j && jHere > 0 && s.energy >= RULES.jubeyMoveEnergy) {
    for (const dir of [-1, 1] as const) {
      const to = j.slot + dir;
      if (to < 0 || to > 5 || giantIncoming(s, to) >= jHere) continue;
      const blocker = living(s, "friendly").find((u) => u.slot === to);
      if (!blocker) continue;
      const a = acts.find((x) => x.type === "command" && x.uid === blocker.uid && x.cmd === (dir < 0 ? "shift-left" : "shift-right"));
      if (!a || giantIncoming(s, to + dir) > giantIncoming(s, to)) continue;
      const lethal = jHere >= j.hp + s.block;
      const score = (lethal ? 92 : jHere >= 3 ? 72 : 40) - 1;
      if (!best || score > best.score) best = { a, score };
    }
  }
  return best;
}

function combatMove(s: GameState, style: BotStyle): Action {
  const acts = legalActions(s);
  const foes = living(s, "enemy");
  const j = jubey(s)!;
  if (!foes.length) return { type: "endTurn" };
  const threat = incoming(s) - s.block;
  const missile = foes.some((e) => e.plan?.type === "missile" && e.plan.targetUid === j.uid);
  const ranked = foes.slice().sort((a, b) => (a.plan?.type === "missile" ? 0 : 1) - (b.plan?.type === "missile" ? 0 : 1) || a.hp - b.hp);
  const prime = giantPrime(s, foes) ?? ranked[0]; // v1.6: a giant's weak point before its lowest-HP part

  let best: Action = { type: "endTurn" };
  let bestScore = 0;
  const consider = (a: Action, score: number) => {
    if (score > bestScore) [best, bestScore] = [a, score];
  };

  const step = dodge(s, acts); // v1.6
  if (step) consider(step.a, step.score);
  for (const a of acts) {
    if (a.type === "command") {
      if (a.cmd === "burst-core") consider(a, j.hp > 3 || !giantIncoming(s, j.slot) ? 86 : 30); // v1.6
      const u = s.units.find((x) => x.uid === a.uid);
      if (a.cmd === "reset" || a.cmd === "override") consider(a, 90);
      else if (a.cmd === "protect" && u && !u.protect && a.targetId === j.uid) consider(a, 40);
      else if (a.cmd === "order-commission") consider(a, 35);
      else if (a.cmd === "retrieve") consider(a, 30);
      else if (a.cmd === "emergency" && a.targetId === j.uid && j.hp <= 2) consider(a, 45);
      else if (a.cmd === "risky" && u && u.hp <= 1) consider(a, 20);
      else if (a.uid === "tap") consider(a, a.cmd === "hazard" ? 99 : 98);
      else if (a.cmd === "apprehend") consider(a, s.units.find((x) => x.uid === a.targetId)?.kind === "capsule" ? 88 : 60);
      else if (a.cmd === "contain" || a.cmd === "transfer") consider(a, 86);
      continue;
    }
    if (a.type !== "play") continue;
    const card = s.hand.find((c) => c.uid === a.uid)!;
    const def = CARDS[card.id];
    if (!style.machines && MACHINE_CARDS.includes(card.id)) continue;
    const t = s.units.find((u) => u.uid === a.targetId);
    switch (card.id) {
      case "FLUSH": consider(a, 100); break;
      case "OVERCLOCK": if (s.madness === 0 && s.hand.length >= 3) consider(a, 95); break;
      case "BRACE": case "PLATE":
        if (s.stripped === 0 && s.block === 0 && (missile || (s.energy >= 2 && threat >= 2))) consider(a, card.id === "PLATE" && threat < 4 ? 60 : 70);
        else if (s.stripped === 0 && threat > 0) consider(a, 5);
        break;
      case "CRANE": {
        const n = foes.filter((e) => Math.abs(e.slot - a.slot!) <= 1).length;
        if (n >= 2) consider(a, 50 + n);
        else if (n === 1 && Math.abs(prime.slot - a.slot!) <= 1) consider(a, a.slot === prime.slot ? 44 : 43);
        break;
      }
      case "BURST": if (foes.length >= 2) consider(a, 48); else consider(a, 30); break;
      case "ROCKET": if (t === prime) consider(a, 49); break;
      case "SLUG": if (t === prime && prime.hp >= 3) consider(a, 47); break;
      case "HOOK": if (t === prime) consider(a, 46); break;
      case "FUEL": case "WELDER": if (t === prime) consider(a, 42); break;
      case "GUN": if (t === prime) consider(a, 41); break;
      case "PATCH": if (j.hp <= j.maxHp - 2) consider(a, 20); else if (j.hp < j.maxHp) consider(a, 3); break;
      case "STRIP": if (s.threat + 1 < RULES.threatPerDrone) consider(a, 10); break;
      case "QUIET": if (s.threat >= 2) consider(a, 12); break;
      case "FLARE": if (threat >= 1) consider(a, 11); break;
      case "LOCKBANDS": if (t && (t.kind === "capsule" || t.cap?.state === "securing")) consider(a, 87); else if (t && !t.cap) consider(a, 30); break;
      case "WEDGE": if (t && t.pilot && (t.plan?.type === "eject" || t.hp <= 4)) consider(a, 84); break;
      case "MEMTAP": consider(a, 55); break;
      case "CLAMPJAW": case "POD":
      case "BUILDER": case "JACK": case "SHEPHERD": case "WALKER": case "POSSUM": case "GUNNEST": case "WARFRAME":
        consider(a, s.turn <= 2 ? 80 : 25);
        break;
      case "LEECH": if (t && t.side === "enemy" && t.hp >= 4) consider(a, 38); break;
      case "BULKHEAD": if (t === j && threat >= 2) consider(a, 36); break;
      case "BEACON": if (foes.length >= 2 && s.threat === 0) consider(a, 15); break;
      case "SERVO": case "HAND": case "CELL": consider(a, 85); break;
      case "REFLEX": case "RECORDER": if (allies(s).some((x) => hasTag(x.kind, "machine"))) consider(a, 32); break;
      case "REDMOUTH": if (s.madness < RULES.highMadness - 1 && s.hand.some((c) => CARDS[c.id].firearm && c.uid !== card.uid) && s.energy >= 1) consider(a, 52); break;
      case "FOAM": case "COFFIN":
        if (t && t.side === "enemy" && t.plan?.type === "missile") consider(a, 65);
        else if (t && t.side === "friendly" && t.hp <= t.maxHp - 2 && t.kind !== "warframe") consider(a, 8);
        break;
      case "BADGE": if (foes.some((e) => e.kind === "drone")) consider(a, 14); break;
      // v1.5: the MT set
      case "MT_RACK": if (t === prime) consider(a, 58); break;
      case "MT_BORROWED": if (t === prime) consider(a, 59); break;
      case "MT_DISCHARGE": consider(a, 60); break;
      case "MT_ROCKET": if (t === prime && !(Math.abs(t.slot - j.slot) <= 1 && j.hp <= RULES.mtRocketBackblast + 1)) consider(a, 49); break;
      case "MT_CANNON": if (t === prime && prime.hp >= 3) consider(a, 47); break;
      case "MT_BURST": if (t === prime) consider(a, 45); break;
      case "MT_CHAINSAW": if (t === prime || (t && t.hp <= RULES.mtSawBase + RULES.mtSawRev * (s.mt?.saws ?? 0))) consider(a, 44 + (s.mt?.saws ?? 0)); break;
      case "MT_GRIP": if (t === prime || (t && t.plan?.type === "attack")) consider(a, 43); break;
      case "MT_DISABLER": consider(a, foes.length >= 2 ? 47 : 35); break;
      case "MT_PLUME": if (t && foes.filter((e) => Math.abs(e.slot - t.slot) <= 1).length >= 2) consider(a, 50); else if (t === prime) consider(a, 30); break;
      case "MT_BARREL": if (t && t.plan?.type === "attack" && t.atk >= 2) consider(a, 56); break;
      case "MT_DISARM": if (t && t.plan?.type === "attack" && t.plan.targetUid === j.uid) consider(a, 57); else if (t) consider(a, 20); break;
      case "MT_NAILS": if (s.stripped === 0 && threat >= 2) consider(a, 62); break;
      case "MT_COVER": if (threat >= 2) consider(a, 60); else if (threat > 0) consider(a, 6); break;
      case "MT_COMMIT": if (s.energy >= 2 && s.hand.some((c) => CARDS[c.id].cats.includes("Attack") && c.uid !== card.uid)) consider(a, 51); break;
      case "MT_BLITZ": if (threat >= 2) consider(a, 40); break;
      case "MT_TRIANG": if (t === prime && s.hand.filter((c) => CARDS[c.id].cats.includes("Attack")).length >= 2) consider(a, 50); break;
      case "MT_WATCH": if (a.slot === prime.slot) consider(a, 46); break;
      case "MT_MAGNET": if (s.lvl.press && a.slot === s.lvl.press.col && s.lvl.press.at === s.turn) consider(a, 55); break;
      case "MT_TUBE": if (s.energy >= 2) consider(a, 30); break;
      case "MT_WING": consider(a, s.turn <= 2 ? 80 : 25); break;
      case "HALLWAY": if (style.bold && j.hp >= 4) consider(a, 9); break;
      case "RETRACE": consider(a, 5); break; // v1.8
      case "OLDROUTE": consider(a, 4); break;
      default: void def; break;
    }
  }
  return best;
}

export function botMove(s: GameState, style: BotStyle): Action {
  const j = jubey(s);
  if (canSpin(s)) return { type: "spin" }; // v1.6: a token is spent as soon as there is a quiet moment
  switch (s.phase) {
    case "title": case "win": case "dead":
      return { type: "start" };
    case "loadout":
      return { type: "loadout", pick: style.loadout };
    case "route": {
      // v1.8: with a Return in hand and Jubey in shape, go back for the latest hall passed by
      const jj = s.units.find((u) => u.kind === "jubey");
      const missed = returnsLeft(s) > 0 ? missedHalls(s) : [];
      if (missed.length && jj && jj.hp >= jj.maxHp * 0.6) return { type: "revisit", room: missed[missed.length - 1].room };
      return { type: "pickPath", risky: style.risky };
    }
    case "event": {
      const view = eventView(s)!;
      if (s.event!.id === "nightmare") {
        // One careful look, then out: the cautious option if there is one, else a standard one.
        const ok = view.options.filter((o) => o.enabled && o.id !== "leave");
        const pickOne = s.nm.room && s.nm.room.actions === 0 ? (ok.find((o) => o.detail.startsWith("Cautious")) ?? ok.find((o) => o.detail.startsWith("Standard"))) : undefined;
        return { type: "event", option: pickOne?.id ?? "leave" };
      }
      if (s.event!.id === "recovery") {
        // Rebuild the buddy first, then pods (secure, recruit, else let go), then frames.
        const ok = view.options.filter((o) => o.enabled).map((o) => o.id);
        const want = ["subdue", "secure"].find((x) => ok.includes(x)) ?? ok.find((x) => x.startsWith("restrain:")) ?? ["recruit", "release"].find((x) => ok.includes(x)) ?? ok.find((x) => x.startsWith("rebuild:")) ?? ok.find((x) => x.startsWith("open:")) ?? ok.find((x) => x.startsWith("claim:")) ?? "done";
        return { type: "event", option: want };
      }
      const order = (style.bold ? BOLD : SAFE)[s.event!.id] ?? [];
      for (const id of order) {
        if (id === "CHOICE_COOLANT_SIPHON" && j && j.hp >= j.maxHp) continue;
        if (view.options.some((o) => o.id === id && o.enabled)) return { type: "event", option: id };
      }
      const fallback = view.options.filter((o) => o.enabled);
      return { type: "event", option: fallback[fallback.length - 1].id };
    }
    case "player":
      return combatMove(s, style);
    case "salvage": {
      const w = s.wrecks[0];
      if (w && s.threat + 1 < style.salvageUnderThreat && s.nightmare + 1 < RULES.nightmareThreshold) return { type: "salvage", targetId: w.id };
      return { type: "leaveSalvage" };
    }
    case "reward": {
      if (s.rewardShown.includes("MINE") && s.loadoutAd.length < RULES.adSlots) return { type: "pickReward", id: "MINE" };
      const id = REWARD_ORDER.find((r) => s.rewardShown.includes(r) && (style.machines || !MACHINE_CARDS.includes(r)));
      return { type: "pickReward", id: id ?? "NONE" };
    }
    case "decon":
      return { type: "decon", deeper: s.tally.decons + 1 < style.legs && !!j && j.hp >= 3 };
    case "tech": {
      // v1.9: one bench upgrade a stop, when it leaves Scrap for the rest: attacks first
      const energyFirst = legalActions(s).some((x) => x.type === "buyEnergy") || !!ENERGY_UP.find((x) => x.from === s.energyCap && s.rs >= x.rs);
      if (upgradeOffer(s) && !energyFirst && s.scrap >= upgradePrice(s) + 4) {
        const pickUp = [...s.deck].filter(canUpgrade).sort((x, y) => Number(CARDS[y.id].cats.includes("Attack")) - Number(CARDS[x.id].cats.includes("Attack")))[0];
        if (pickUp) return { type: "upgrade", uid: pickUp.uid };
      }
      // Put willing crew to work: an empty frame first, otherwise on foot.
      if (style.machines) {
        const frame = s.units.find((u) => u.kind === "frame" && u.side === "friendly" && !u.pilot);
        for (const r of s.roster) {
          if (r.custody !== "ally" || r.assignment || r.away) continue;
          const target = frame ? frame.uid : "foot";
          const a: Action = { type: "pilot", id: r.id, op: "assign", target };
          if (legalActions(s).some((x) => JSON.stringify(x) === JSON.stringify(a))) return a;
        }
      }
      // v1.3: cut out a live core before its Predator arrives; bolt on what the stash holds.
      if (style.machines) {
        const ws = WS.workshopActions(s);
        const pickOp = ws.find((w) => w.op === "core") ?? ws.find((w) => w.op === "bolt");
        if (pickOp) return { type: "workshop", op: pickOp.op, ...pickOp.a };
      }
      if (j && j.hp < j.maxHp && s.cash >= RULES.repairCash) return { type: "repair" };
      if (j && j.hp <= j.maxHp - 2 && s.scrap >= RULES.patchScrap) return { type: "patch" };
      const en = ENERGY_UP.find((e) => e.from === s.energyCap);
      if (en && s.scrap >= en.scrap && s.rs >= en.rs) return { type: "buyEnergy" };
      const hpUp = HP_UP.find((h) => h.rank === s.hpUpRank + 1);
      const reserve = style.machines && s.deck.some((c) => (CARDS[c.id].scrap ?? 0) > 0) ? 2 : 0;
      if (hpUp && s.scrap >= hpUp.scrap + reserve && (!en || en.rs > s.rs || s.energyCap >= 2)) return { type: "buyHp" };
      return { type: "nextRoom" };
    }
  }
}

export interface RunResult {
  win: boolean;
  room: number;
  steps: number;
  final: GameState;
}

function step(s: GameState, a: Action): GameState {
  const next = reduce(s, a);
  // A rejected action must never stall a run.
  if (next.phase === "player" && s.phase === "player" && next.turn === s.turn && next.log.length === s.log.length && next.log[0] === s.log[0] && a.type !== "endTurn") {
    return reduce(next, { type: "endTurn" });
  }
  return next;
}

export function playRun(seed: number, style: BotStyle, maxSteps = 6000): RunResult {
  let s = reduce({ seed, best: 0 } as GameState, { type: "start", seed, record: style.record });
  let steps = 0;
  let stall = 0;
  while (s.phase !== "win" && s.phase !== "dead" && steps++ < maxSteps) {
    const before = s;
    s = step(s, botMove(s, style));
    stall = s.phase === "player" && before.turn === s.turn && before.room === s.room ? stall + 1 : 0;
    if (stall > 25) {
      s = reduce(s, { type: "endTurn" });
      stall = 0;
    }
  }
  return { win: s.phase === "win", room: s.room, steps, final: s };
}

/** Uniformly random legal actions, driven by its own tiny RNG. For fuzzing. */
export function randomRun(seed: number, maxSteps = 1500, visit?: (s: GameState, a: Action) => void): GameState {
  let x = seed >>> 0 || 1;
  const rnd = () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
  let s = reduce({ seed, best: 0 } as GameState, { type: "start", seed });
  for (let i = 0; i < maxSteps && s.phase !== "win" && s.phase !== "dead"; i++) {
    const acts = legalActions(s);
    // Bias toward ending the turn so fights progress, and away from leaving at Decon.
    let a = acts[Math.floor(rnd() * acts.length)];
    if (s.phase === "player" && rnd() < 0.25) a = { type: "endTurn" };
    if (s.phase === "decon" && rnd() < 0.7) a = { type: "decon", deeper: true };
    s = reduce(s, a);
    visit?.(s, a);
  }
  return s;
}
