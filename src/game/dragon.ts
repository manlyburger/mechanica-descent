// v1.6: RA-RE's machine.
//
// A slot machine with RA-RE on it, fed with dragon tokens. It shows up nowhere until you
// hold a token: no button, no gauge, no line in the rules. Tokens are a rare drop after a
// won fight, and the chance climbs the longer a run lasts. Every spin pays something, and
// two jackpots get their own animation.
//
// Its rolls come from a hash of the run's RNG state, not from the RNG itself, so a token
// turning up (or a spin) never changes what the rest of the run rolls. Every number is a
// TENTATIVE field in RULES; every line and symbol is a placeholder.

import { CARDS, REWARD_POOL, RULES, offerable, type CardId } from "./data";
import { addCard, addScrap, jubey, log, repair } from "./core";
import type { DragonState, GameState, SpinResult, SpinTier } from "./state";

/** Where the machine can be fed: between rooms, never in a fight or an event. */
export const SPIN_PHASES = ["route", "tech", "decon"];

/** A number in [0, 1) from the run's RNG state and a salt, without moving the RNG. */
export function sideRoll(state: GameState, salt: number): number {
  let h = ((state.rng >>> 0) ^ Math.imul(salt + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** The chance of a token after a won fight in this room. */
export function tokenChance(room: number): number {
  const ramp = room >= RULES.dragonRampFrom ? (room - RULES.dragonRampFrom + 1) * RULES.dragonRamp : 0;
  return Math.min(RULES.dragonMax, RULES.dragonBase + ramp);
}

function dragon(state: GameState): DragonState {
  if (!state.dragon) state.dragon = { tokens: 0, spins: 0, found: 0 };
  return state.dragon;
}

/** After a won fight: maybe a token. A giant that fell in the room makes one likelier. */
export function rollToken(state: GameState, bonus = 0): boolean {
  const p = Math.min(1, tokenChance(state.room) + bonus);
  if (sideRoll(state, state.room * 7919 + 17) >= p) return false;
  const d = dragon(state);
  d.tokens += 1;
  d.found += 1;
  log(state, d.found === 1 ? "Something red glints in the wreckage: a scale-stamped token, warm to the touch. A DRAGON TOKEN." : "Another DRAGON TOKEN, red and warm, in the wreckage.");
  return true;
}

export function canSpin(state: GameState): boolean {
  return (state.dragon?.tokens ?? 0) > 0 && SPIN_PHASES.includes(state.phase);
}

/** The symbols on the reels. Two of them are jackpots. */
export const SYMBOLS = ["eye", "hoard", "chevron", "scrap", "wrench", "fang"] as const;
export type Symbol = (typeof SYMBOLS)[number];

/** Feed the machine a token. Returns what came out. */
export function spin(state: GameState): SpinResult | null {
  if (!canSpin(state)) return null;
  const d = dragon(state);
  d.tokens -= 1;
  d.spins += 1;
  const r = sideRoll(state, 104729 + d.spins * 131);
  const tier: SpinTier = r < RULES.spinWake ? "wake" : r < RULES.spinWake + RULES.spinHoard ? "hoard" : r < RULES.spinWake + RULES.spinHoard + RULES.spinPair ? "pair" : "glint";
  const pay = PAY[tier](state, sideRoll(state, 7 + d.spins * 977));
  const reels = reelsFor(state, tier, pay.symbol, d.spins);
  const result: SpinResult = { tier, reels, text: pay.text, n: d.spins };
  d.last = result;
  log(state, `RA-RE'S MACHINE${tier === "wake" ? ": RA-RE WAKES!" : tier === "hoard" ? ": DRAGON'S HOARD!" : "."} ${pay.text}`);
  return result;
}

interface Pay {
  symbol: Symbol;
  text: string;
}

function useful(state: GameState) {
  const j = jubey(state);
  return {
    hurt: !!j && j.hp < j.maxHp,
    badlyHurt: !!j && j.hp <= j.maxHp - 2,
    threat: state.threat > 0,
    madness: state.madness > 0,
  };
}

/** What each tier pays. Every spin pays something, and the small pays look for what helps you now. */
const PAY: Record<SpinTier, (state: GameState, r: number) => Pay> = {
  glint(state, r) {
    const u = useful(state);
    const options: (() => Pay)[] = [
      () => {
        addScrap(state, RULES.glintScrap, "RA-RE coughs up scrap");
        return { symbol: "scrap", text: `+${RULES.glintScrap} Scrap.` };
      },
      () => {
        state.cash += RULES.glintCash;
        return { symbol: "fang", text: `+${RULES.glintCash} Cash, still warm.` };
      },
    ];
    if (u.hurt)
      options.push(() => {
        repair(state, jubey(state), RULES.glintRepair, "A hot rivet from the tray");
        return { symbol: "wrench", text: `Jubey is patched for ${RULES.glintRepair}.` };
      });
    if (u.threat)
      options.push(() => {
        state.threat -= 1;
        return { symbol: "chevron", text: "Threat −1: something out there loses your trail." };
      });
    if (u.madness)
      options.push(() => {
        state.madness = Math.max(0, state.madness - 1);
        return { symbol: "chevron", text: "Madness −1: the red light is almost soothing." };
      });
    return options[Math.min(options.length - 1, Math.floor(r * options.length))]();
  },
  pair(state, r) {
    const u = useful(state);
    const options: (() => Pay)[] = [
      () => {
        addScrap(state, RULES.pairScrap, "A pair: the tray fills with scrap");
        return { symbol: "scrap", text: `Two of a kind: +${RULES.pairScrap} Scrap.` };
      },
      () => {
        state.rs += RULES.pairRs;
        return { symbol: "fang", text: `Two of a kind: +${RULES.pairRs} Reactor Salvage.` };
      },
      () => {
        dragon(state).tokens += 1;
        return { symbol: "fang", text: "Two of a kind: the token drops back out. Spin again." };
      },
    ];
    if (u.badlyHurt)
      options.push(() => {
        const j = jubey(state);
        repair(state, j, j ? j.maxHp : 0, "The machine's arm reaches out with a torch");
        return { symbol: "wrench", text: "Two of a kind: Jubey is fully repaired." };
      });
    if (u.threat || u.madness)
      options.push(() => {
        state.threat = Math.max(0, state.threat - RULES.pairThreat);
        state.madness = Math.max(0, state.madness - RULES.pairMadness);
        return { symbol: "chevron", text: `Two of a kind: Threat −${RULES.pairThreat}, Madness −${RULES.pairMadness}.` };
      });
    return options[Math.min(options.length - 1, Math.floor(r * options.length))]();
  },
  hoard(state, r) {
    addScrap(state, RULES.hoardScrap, "DRAGON'S HOARD");
    const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === "rare" && offerable(id));
    const id: CardId | undefined = rares[Math.min(rares.length - 1, Math.floor(r * rares.length))];
    if (id) addCard(state, id);
    return { symbol: "hoard", text: `DRAGON'S HOARD: +${RULES.hoardScrap} Scrap${id ? `, and ${CARDS[id].name} into your deck` : ""}.` };
  },
  wake(state) {
    const j = jubey(state);
    state.jubeyMax += RULES.wakeHp;
    if (j) {
      j.maxHp = state.jubeyMax;
      j.hp = j.maxHp;
    }
    state.threat = Math.max(0, state.threat - RULES.wakeThreat);
    state.madness = 0;
    state.rs += RULES.wakeRs;
    return { symbol: "eye", text: `RA-RE WAKES: Jubey max HP +${RULES.wakeHp} and fully repaired, Threat −${RULES.wakeThreat}, Madness gone, +${RULES.wakeRs} Reactor Salvage.` };
  },
};

/** The reels to show: three of the jackpot symbol, a pair of the paying symbol, or three different. */
function reelsFor(state: GameState, tier: SpinTier, sym: Symbol, n: number): string[] {
  const others = (not: Symbol[]) => SYMBOLS.filter((s) => !not.includes(s) && s !== "eye" && s !== "hoard");
  const at = (salt: number, list: readonly string[]) => list[Math.floor(sideRoll(state, 31 * n + salt) * list.length)];
  if (tier === "wake" || tier === "hoard") return [sym, sym, sym];
  if (tier === "pair") {
    const odd = at(3, others([sym]));
    const where = Math.floor(sideRoll(state, 31 * n + 5) * 3);
    const out: string[] = [sym, sym, sym];
    out[where] = odd;
    return out;
  }
  // a glint: no match, but the paying symbol shows first
  const rest = SYMBOLS.filter((s) => s !== sym);
  const b = at(7, rest);
  const c = at(11, rest.filter((s) => s !== b));
  return [sym, b, c];
}
