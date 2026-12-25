// v1.5: the MT card set. Mechanica Tactical's mechs and their weapons, played for
// their dramatic moments rather than converted stat for stat:
//   MF-01 pods       Heavy Calibre Cannon (blows weapons off), Single-Shot Rocket (then a turn
//                    reloading), Electro Grip and Full Discharge, Barrel Fill (foam in a barrel
//                    bursts the next shot), Disabler Grenades (part hits; legs pin for capture)
//   MF-20 Heavy      Three-Round Burst (each round weaker, less sure), Foam Plume (coats several)
//   Blue Army        Full Rack (2 HE + 3 status sub-missiles), Nail Feet (embed as an installation)
//   D-05 Dextrus     Disarm (take its gun, fire it back: Borrowed Gun)
//   A-01 Ares        Chainsaw Pod (revs harder each run)
//   Banneret         Cover Step (the plate takes shots meant for allies beside Jubey)
//   Redline          Double Commit (the next attack doubles; Jubey left unsteady)
//   LF-02 Jackrabbit Speed Blitz (free shifts, evasion)
//   LF-07 Parallax   Triangulate (mark: more damage, no cover)
//   Stayfast         High Watch (overwatch on a column)
//   MT item          Wall Magnet (drag a mech into a column and pin it)
//   MF-01 contract   MF-01 on Contract (an ally: rocket first, then the cannon)
// Every number is a RULES field, TENTATIVE.

import { CARDS, RULES, label, type CardDef } from "./data";
import { chance, deal, drawCards, gainBlock, is, jubey, living, log, pick, uid } from "./core";
import { hasParts, partDown, PARTS, type Part } from "./parts";
import { defuseScram } from "./workshop";
import { stabilize } from "./pursuit";
import type { CardInst, GameState, MtState, Unit } from "./state";

export function newMt(): MtState {
  return { saws: 0, commit: -1, unsteady: -1, nails: -1, cover: -1, blitz: -1, blitzShifts: 0, watch: null, drain: 0 };
}
const IDLE: MtState = Object.freeze(newMt()) as MtState;
/** Read without creating (safe on a screen's copy of the state). */
export function mtr(state: GameState): MtState {
  return state.mt ?? IDLE;
}
/** Read for writing: creates the record on a save from before v1.5. */
export function mt(state: GameState): MtState {
  if (!state.mt) state.mt = newMt();
  return state.mt;
}

// ---------- targets ----------

/** An enemy Jubey can reach with a grip, a hand or a saw: within one column, not overhead. */
export function inReach(state: GameState, u: Unit): boolean {
  const j = jubey(state);
  return !!j && u.side === "enemy" && u.hp > 0 && !u.flying && !u.elevated && Math.abs(u.slot - j.slot) <= 1;
}
export function gripActive(state: GameState, u: Unit): boolean {
  return (u.grip ?? -1) >= state.turn && u.hp > 0 && inReach(state, u);
}
export function hasGun(u: Unit): boolean {
  return u.side === "enemy" && u.hp > 0 && u.atk > 0 && !is(u, "melee") && u.kind !== "capsule";
}
export function mtTargets(state: GameState, card: CardInst, mode: "reach" | "gripped" | "gunned"): string[] {
  const foes = living(state, "enemy");
  if (mode === "gripped") return foes.filter((u) => gripActive(state, u)).map((u) => u.uid);
  if (mode === "gunned") return foes.filter((u) => hasGun(u) && !u.plugged).map((u) => u.uid);
  return foes.filter((u) => inReach(state, u) && (card.id !== "MT_DISARM" || (u.atk > 0 && u.kind !== "capsule"))).map((u) => u.uid);
}
export function marked(state: GameState, u: Unit): boolean {
  return u.side === "enemy" && (u.marked ?? -1) >= state.turn;
}
export function pinned(u: Unit): boolean {
  return (u.pinned ?? 0) > 0;
}

// ---------- hooks the rest of the rules call ----------

/** deal(): the damage a hit does before armor, after the MT set's modifiers. */
export function mtAmount(state: GameState, target: Unit, amount: number): number {
  const m = mtr(state);
  let n = amount;
  const fromCard = state.cardInPlay ? CARDS[state.cardInPlay] : undefined;
  if (target.side === "enemy" && fromCard) {
    if (m.commit === state.turn && fromCard.cats.includes("Attack")) n *= RULES.mtCommitMult;
    if (marked(state, target)) n += RULES.mtTriangBonus;
    if (m.nails === state.turn && fromCard.cats.includes("Attack")) n += RULES.mtNailsBonus;
  }
  if (target.kind === "jubey" && m.unsteady === state.turn) n += RULES.mtUnsteady;
  return n;
}
/** deal(): extra armor (Nail Feet). */
export function mtArmor(state: GameState, target: Unit): number {
  return target.kind === "jubey" && mtr(state).nails === state.turn ? RULES.mtNailsArmor : 0;
}
/** enemyHitChance(): Speed Blitz evasion on shots at Jubey. */
export function mtEvade(state: GameState, target: Unit | undefined, p: number): number {
  return target?.kind === "jubey" && mtr(state).blitz === state.turn ? p * (1 - RULES.mtBlitzEvade) : p;
}
/** redirect(): Cover Step's plate takes shots meant for allies beside Jubey. */
export function mtCover(state: GameState, tgt: Unit): Unit | undefined {
  const j = jubey(state);
  if (!j || mtr(state).cover !== state.turn || tgt.uid === j.uid || tgt.side !== "friendly" || Math.abs(tgt.slot - j.slot) > 1) return undefined;
  log(state, `COVER STEP: Jubey's shield plate takes the shot meant for the ${label(tgt.kind)}.`);
  return j;
}
/** canShift(): Nail Feet hold Jubey in place. */
export function mtShiftBlock(state: GameState, u: Unit): string | null {
  return u.kind === "jubey" && mtr(state).nails === state.turn ? "nail feet embedded" : null;
}
export function freeShifts(state: GameState): number {
  const m = mtr(state);
  return m.blitz === state.turn ? m.blitzShifts : 0;
}
/** The shift command: spends a free Speed Blitz shift if there is one. */
export function takeFreeShift(state: GameState, u: Unit): boolean {
  if (u.kind !== "jubey" || freeShifts(state) <= 0) return false;
  mt(state).blitzShifts -= 1;
  return true;
}
export function afterFreeShift(state: GameState, u: Unit) {
  if (freeShifts(state) > 0) u.moved = false;
}

/** A weapon blown off or wrenched away: no shot this turn, and the part is gone if it has parts. */
function loseWeapon(state: GameState, t: Unit, why: string) {
  t.noShot = state.turn;
  if (hasParts(t) && !partDown(t, "weapon")) t.partsDown = [...(t.partsDown ?? []), "weapon"];
  log(state, `${why} The ${label(t.kind)} has nothing to fire this turn${hasParts(t) ? ", and its weapon is damaged" : ""}.`);
}

/** enemyAct(), before a shot is fired: a lost weapon or a plugged barrel. Returns true when the shot is over. */
export function mtBeforeShot(state: GameState, u: Unit, shot: number): boolean {
  if (u.noShot === state.turn) {
    log(state, `The ${label(u.kind)} reaches for a weapon that is not there.`);
    return true;
  }
  if (!u.plugged) return false;
  u.plugged = false;
  log(state, `BARREL BURST: the foam in the ${label(u.kind)}'s barrel holds and the round goes off inside it.`);
  if (hasParts(u) && !partDown(u, "weapon")) u.partsDown = [...(u.partsDown ?? []), "weapon"];
  deal(state, u, shot * RULES.mtBarrelMult, "Barrel burst", { noLeech: true });
  return true;
}
/** enemyAct(): a gripped machine can only shoot Jubey. */
export function mtGripTarget(state: GameState, u: Unit): Unit | undefined {
  return gripActive(state, u) ? jubey(state) : undefined;
}
/** moveBeforeAct(): pinned and gripped machines do not walk. */
export function mtCannotWalk(state: GameState, u: Unit): boolean {
  if (!pinned(u) && !gripActive(state, u)) return false;
  if (u.plan?.move !== undefined && u.plan.move !== u.slot) log(state, `The ${label(u.kind)} strains against ${gripActive(state, u) ? "the grip" : "the magnet"} and stays where it is.`);
  return true;
}
/** enemyTurn(): High Watch fires on the first enemy that acts in the watched column. Returns true if that killed it. */
export function mtWatch(state: GameState, u: Unit, free: boolean): boolean {
  const w = mtr(state).watch;
  if (!w || w.turn !== state.turn || u.slot !== w.col || u.hp <= 0 || !free) return false;
  mt(state).watch = null;
  log(state, `HIGH WATCH: the Stayfast's watch on column ${w.col + 1} fires first.`);
  deal(state, u, RULES.mtWatchDmg, "High Watch", { ranged: true });
  return u.hp <= 0;
}
/** After enemies plan: gripped and pinned machines' plans show what they can still do. */
export function mtAfterPlan(state: GameState) {
  const j = jubey(state);
  for (const u of living(state, "enemy")) {
    if (!u.plan) continue;
    if (pinned(u) || gripActive(state, u)) u.plan.move = undefined;
    if (gripActive(state, u) && j && (u.plan.type === "attack" || u.plan.type === "missile")) u.plan.targetUid = j.uid;
  }
}
/** Start of your turn: a discharge leaves the battery short. */
export function mtTurnStart(state: GameState) {
  const m = mtr(state);
  if (m.drain > 0) {
    const short = Math.min(state.energy, m.drain);
    state.energy -= short;
    mt(state).drain = 0;
    log(state, `The Electro Grip's battery is still recharging: ${short} less Energy.`);
  }
}
/** End of the enemy turn: pins wear down, the watch stands down. */
export function mtEnemyPhaseEnd(state: GameState) {
  for (const u of living(state, "enemy")) if (pinned(u)) u.pinned! -= 1;
  if (state.mt) state.mt.watch = null;
}

// ---------- the cards ----------

export type Keep = "discard" | "gone" | "placed" | "bound";

function foamEnemy(state: GameState, t: Unit): boolean {
  if (is(t, "heavy_machine") && chance(state, RULES.foamResistHeavy)) {
    log(state, `${label(t.kind)} shoulders through the foam before it sets.`);
    return false;
  }
  t.foam = true;
  t.mood = "foamed";
  log(state, `Foam swallows the ${label(t.kind)}.`);
  if (t.cap) defuseScram(state, t, "Foam Plume");
  stabilize(state, t);
  return true;
}
function nearestFoe(state: GameState, slot: number, except?: string): Unit | undefined {
  const foes = living(state, "enemy").filter((u) => u.uid !== except && u.kind !== "capsule");
  foes.sort((a, b) => Math.abs(a.slot - slot) - Math.abs(b.slot - slot) || a.slot - b.slot);
  return foes[0];
}
function knockPart(state: GameState, t: Unit, part: Part, by: string) {
  if (!hasParts(t) || partDown(t, part) || t.hp <= 0) return;
  t.partsDown = [...(t.partsDown ?? []), part];
  log(state, `${by}: the ${label(t.kind)}'s ${PARTS[part].name.toLowerCase()} ${part === "weapon" ? "is" : "are"} out. ${PARTS[part].text}`);
}
function addTemp(state: GameState, id: CardInst["id"], extra: Partial<CardInst> = {}) {
  if (state.hand.some((c) => c.id === id)) return;
  state.hand.push({ uid: uid(state, "mt"), id, temp: true, ...extra });
}

/** Resolve an MT card. Returns where the card goes, or undefined if it is not an MT card. */
export function mtPlay(state: GameState, card: CardInst, def: CardDef, target: Unit | undefined, slot: number | undefined): Keep | undefined {
  if (def.set !== "MT") return undefined;
  const j = jubey(state);
  const m = mt(state);
  const t = target!;
  switch (card.id) {
    case "MT_CANNON": {
      const dealt = deal(state, t, RULES.mtCannonDmg, "Heavy calibre cannon", { ranged: true, pierce: RULES.mtCannonPierce });
      if (t.hp > 0 && dealt >= RULES.mtCannonSever) loseWeapon(state, t, "The heavy calibre round takes its weapon off at the hinge.");
      return "discard";
    }
    case "MT_ROCKET": {
      const close = !!j && Math.abs(t.slot - j.slot) <= 1;
      const splash = living(state, "enemy").filter((u) => Math.abs(u.slot - t.slot) === 1);
      deal(state, t, RULES.mtRocketDmg, "Single-shot rocket", { ranged: true });
      for (const s of splash) deal(state, s, RULES.mtRocketSplash, "Rocket splash");
      if (close && j && j.hp > 0) deal(state, j, RULES.mtRocketBackblast, "Danger-close backblast", { noLeech: true });
      // A fresh copy: the deck keeps the loaded rocket, so it is reloaded for the next room.
      state.discard.push({ ...card, id: "MT_TUBE" });
      log(state, "The rocket tube is empty. Spend a turn reloading it, or wait for the next room.");
      return "placed";
    }
    case "MT_TUBE":
      state.draw.push({ ...card, id: "MT_ROCKET" }); // the top of the draw pile
      log(state, "Rocket reloaded. It is the next card you draw.");
      return "placed";
    case "MT_GRIP": {
      deal(state, t, RULES.mtGripDmg, "Electro grip");
      if (t.hp > 0 && j) {
        t.grip = state.turn + RULES.mtGripTurns - 1;
        if (t.plan) {
          t.plan.move = undefined;
          if (t.plan.type === "attack" || t.plan.type === "missile") t.plan.targetUid = j.uid;
        }
        log(state, `ELECTRO GRIP: Jubey has the ${label(t.kind)} by the frame. It cannot walk, and it can only shoot Jubey.`);
        addTemp(state, "MT_DISCHARGE");
      }
      return "discard";
    }
    case "MT_DISCHARGE": {
      deal(state, t, RULES.mtDischargeDmg, "Full discharge");
      if (t.hp > 0) {
        t.stunned = Math.max(t.stunned, 1);
        log(state, `The ${label(t.kind)} locks up, stunned.`);
      }
      t.grip = undefined;
      m.drain += RULES.mtDischargeDrain;
      log(state, "The battery is empty and the grip opens.");
      return "gone";
    }
    case "MT_BARREL":
      t.plugged = true;
      log(state, `Hard foam packs the ${label(t.kind)}'s barrel. Its next shot will burst inside it.`);
      return "discard";
    case "MT_DISABLER": {
      for (let i = 0; i < RULES.mtDisablerShots; i++) {
        const foes = living(state, "enemy").filter((u) => !u.flying);
        if (!foes.length) break;
        const g = pick(state, foes);
        deal(state, g, RULES.mtDisablerDmg, "Disabler grenade");
        if (g.hp <= 0) continue;
        const part = pick(state, ["sensors", "weapon", "actuator"] as Part[]);
        if (part === "actuator") {
          g.pinned = Math.max(g.pinned ?? 0, RULES.mtDisablerPin);
          if (g.plan) g.plan.move = undefined;
          log(state, `LEGS HIT: the ${label(g.kind)} is pinned where it stands. It counts as disabled.`);
        }
        knockPart(state, g, part, "Disabler grenade");
      }
      return "discard";
    }
    case "MT_BURST": {
      let tgt: Unit | undefined = t;
      for (let i = 0; i < RULES.mtBurst.length; i++) {
        if (!tgt || tgt.hp <= 0) {
          const from: number = tgt?.slot ?? t.slot;
          tgt = nearestFoe(state, from);
          if (!tgt) break;
          log(state, `The burst walks on to the ${label(tgt.kind)}.`);
        }
        if (!chance(state, RULES.mtBurstHit[i])) {
          log(state, `Round ${i + 1} goes wide.`);
          continue;
        }
        deal(state, tgt, RULES.mtBurst[i], `Burst round ${i + 1}`, { ranged: true });
      }
      return "discard";
    }
    case "MT_PLUME": {
      const coated: Unit[] = [];
      if (foamEnemy(state, t)) coated.push(t);
      for (const s of living(state, "enemy").filter((u) => Math.abs(u.slot - t.slot) === 1 && !u.foam)) {
        if (chance(state, RULES.mtPlumeSpread) && foamEnemy(state, s)) coated.push(s);
      }
      if (coated.length && chance(state, RULES.mtPlumeDouble)) {
        const d = pick(state, coated);
        d.stunned = Math.max(d.stunned, 1);
        log(state, `DOUBLE COAT: the ${label(d.kind)} is buried twice over and stunned.`);
      }
      return "discard";
    }
    case "MT_RACK": {
      for (let i = 0; i < RULES.mtRackHeCount && t.hp > 0; i++) deal(state, t, RULES.mtRackHe, `HE missile ${i + 1}`);
      for (let i = 0; i < RULES.mtRackSubs; i++) {
        const foes = living(state, "enemy");
        if (!foes.length) break;
        const s = pick(state, foes);
        deal(state, s, RULES.mtRackSubDmg, "Sub-missile");
        if (s.hp <= 0) continue;
        const fx = pick(state, ["burn", "stun", "blind", "foam"] as const);
        if (fx === "burn") {
          s.burn = Math.max(s.burn, 2);
          log(state, `The sub-missile sets the ${label(s.kind)} burning.`);
        } else if (fx === "stun") {
          s.stunned = Math.max(s.stunned, 1);
          log(state, `The sub-missile's charge stuns the ${label(s.kind)}.`);
        } else if (fx === "blind") knockPart(state, s, "sensors", "Sub-missile");
        else foamEnemy(state, s);
      }
      return "discard";
    }
    case "MT_NAILS":
      m.nails = state.turn;
      log(state, `NAIL FEET: Jubey drives its ridged feet into the deck plating. +${RULES.mtNailsArmor} armor, harder hits, and no shifting until your next turn.`);
      return "discard";
    case "MT_DISARM": {
      const dmg = Math.max(1, t.atk) + RULES.mtDisarmBonus;
      loseWeapon(state, t, `Jubey wrenches the gun out of the ${label(t.kind)}'s hands.`);
      if (t.plan) t.plan.note = "DISARMED";
      addTemp(state, "MT_BORROWED", { dmg });
      log(state, `Its gun is yours for this turn: Borrowed Gun, ${dmg} damage.`);
      return "discard";
    }
    case "MT_BORROWED":
      deal(state, t, card.dmg ?? 2, "Borrowed gun", { ranged: true });
      log(state, "Jubey drops the borrowed gun. It was never made for that hand.");
      return "gone";
    case "MT_CHAINSAW": {
      const n = m.saws;
      m.saws += 1;
      deal(state, t, RULES.mtSawBase + RULES.mtSawRev * n, n ? `Chainsaw, revved (${n + 1})` : "Chainsaw");
      if (t.hp > 0 && n + 1 >= RULES.mtSawTear) {
        const intact = (["sensors", "weapon", "actuator"] as Part[]).filter((p) => !partDown(t, p));
        if (intact.length) knockPart(state, t, pick(state, intact), "The chainsaw tears through");
      }
      return "discard";
    }
    case "MT_COVER":
      gainBlock(state, RULES.mtCoverBlock);
      m.cover = state.turn;
      log(state, "COVER STEP: Jubey plants the shield plate. Shots at allies beside it will hit the plate.");
      return "discard";
    case "MT_COMMIT":
      m.commit = state.turn;
      m.unsteady = state.turn;
      log(state, `DOUBLE COMMIT: everything goes into the next attack. Jubey will be off balance: +${RULES.mtUnsteady} from every hit until your next turn.`);
      return "discard";
    case "MT_BLITZ":
      m.blitz = state.turn;
      m.blitzShifts = RULES.mtBlitzShifts;
      if (j) j.moved = false;
      log(state, `SPEED BLITZ: ${RULES.mtBlitzShifts} free shifts, and shots at Jubey land a third less often until your next turn.`);
      drawCards(state, 1);
      return "discard";
    case "MT_TRIANG":
      t.marked = state.turn + 1;
      log(state, `TRIANGULATED: the ${label(t.kind)} is fixed from two angles. Your cards deal +${RULES.mtTriangBonus} to it and its cover stops nothing, through your next turn.`);
      drawCards(state, 1);
      return "discard";
    case "MT_WATCH":
      m.watch = { col: slot!, turn: state.turn };
      log(state, `HIGH WATCH on column ${slot! + 1}: the first enemy to act there or walk into it this turn takes ${RULES.mtWatchDmg} first.`);
      return "discard";
    case "MT_MAGNET": {
      let pull = living(state, "enemy").find((u) => u.slot === slot);
      if (!pull) {
        const metal = living(state, "enemy").filter((u) => is(u, "mechanical") && !u.flying && !u.elevated && !u.cap && u.kind !== "capsule" && !u.giant);
        metal.sort((a, b) => Math.abs(a.slot - slot!) - Math.abs(b.slot - slot!) || a.slot - b.slot);
        pull = metal[0];
        if (pull) {
          log(state, `WALL MAGNET: the ${label(pull.kind)} is dragged from column ${pull.slot + 1} to ${slot! + 1}.`);
          pull.slot = slot!;
        }
      }
      if (!pull || !is(pull, "mechanical")) {
        log(state, "The Wall Magnet clamps onto the deck. Nothing metal answers it.");
        return "discard";
      }
      pull.pinned = Math.max(pull.pinned ?? 0, RULES.mtMagnetPin);
      if (pull.plan) pull.plan.move = undefined;
      log(state, `The ${label(pull.kind)} is pinned in column ${pull.slot + 1} for ${RULES.mtMagnetPin} turns. It counts as disabled.`);
      return "discard";
    }
    default:
      return undefined; // MT_WING deploys through the ordinary machine path
  }
}

/** The contract MF-01: its one rocket first, then the heavy calibre cannon. */
export function mf01Act(state: GameState, a: Unit, nearest: (a: Unit) => Unit | undefined, attack: (a: Unit, t: Unit | undefined, dmg: number) => void) {
  const t = nearest(a);
  if (!t) return;
  if (!a.rocketFired) {
    a.rocketFired = true;
    log(state, "The contract MF-01 opens with its single-shot rocket.");
    deal(state, t, RULES.mtWingRocket, "MF-01 rocket", { attackerUid: a.uid, ranged: true });
    for (const s of living(state, "enemy").filter((u) => Math.abs(u.slot - t.slot) === 1)) deal(state, s, RULES.mtWingSplash, "MF-01 rocket splash", { attackerUid: a.uid });
    return;
  }
  attack(a, t, a.atk);
}
