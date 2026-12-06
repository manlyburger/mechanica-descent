// v1.3: the capture and workshop refit loop (Anthony's brief, "Capture & Workshop
// Refit Loop"). High-value frames fight being taken intact (scram fuses); what you
// do take intact can be towed onto your line as a frame, stripped for its modules,
// or dismantled; salvaged modules bolt onto your frames as hardpoints; and the
// Tech Stop gains a workshop: refits, fault overhauls, donor cannibalization,
// a once-a-stop jury-rig, and one capture-rig upgrade on offer.

import { RULES, UNITS, label } from "./data";
import { allies, chance, deal, freeFriendSlot, is, kill, living, log, pick, spawn, uid } from "./core";
import { GEAR, burnImmune } from "./gear";
import { has as pilotHas, rec, skillFor, unassignPilot } from "./pilots";
import { FRAME_FAULTS, PR } from "./pilots-data";
import { active as activeStalkers, createStalker } from "./stalkers";
import { towChassis } from "./recovery";
import type { EnemyGear, GameState, PilotRec, Unit, WorkshopOp } from "./state";
import type { CustodyItem } from "./capture";

export { burnImmune };

// ---------- capture-rig upgrades ----------

export const RIG: Record<string, { name: string; price: number; text: string }> = {
  heavyclamps: { name: "Heavy Tow Clamps", price: 3, text: `Clampjaw Drones and Lockbands can take heavy mechs at ${RULES.heavyClampHp} HP or less, or while disabled.` },
  faradaypod: { name: "Faraday Pod Liner", price: 2, text: `Captives inside a Containment Pod cannot ping their section, and a Memory Tap on a pod captive reads clean ${Math.round(RULES.faradayTapBonus * 100)}% more often.` },
  cryopod: { name: "Cryo-Sedation Manifold", price: 3, text: "Pod captives build escape strain at half the rate and the Pod draws no Energy. Anyone let out of the Pod needs a room of rest." },
};
export function hasRig(state: GameState, id: string): boolean {
  return state.rigUpgrades.includes(id);
}
/** At each Tech Stop: one upgrade you do not own yet, or nothing. */
export function rollRigOffer(state: GameState) {
  const left = Object.keys(RIG).filter((id) => !hasRig(state, id));
  state.rigOffer = left.length ? pick(state, left) : null;
}

// ---------- crew who can help ----------

function hands(state: GameState): PilotRec[] {
  return state.roster.filter((r) => r.custody === "ally" && r.hp > 0 && r.away <= 0);
}
export function hasSpec(state: GameState, ...specs: string[]): boolean {
  return hands(state).some((r) => specs.includes(r.spec));
}
export function bestTechSkill(state: GameState): number {
  return Math.max(0, ...hands(state).map((r) => skillFor(state, r, "tech")));
}
/** A Technician, or anyone with tech Skill 6+, can pull a scram fuse by hand. */
export function canDefuseByHand(state: GameState): boolean {
  return hasSpec(state, "Technician") || bestTechSkill(state) >= RULES.juryRigSkill;
}

// ---------- faults and hardpoints on your frames ----------

/** A fault that is there and not jury-rigged off for this fight. */
export function activeFault(u: Unit, id: string): boolean {
  return !!u.faults?.includes(id) && u.juryRigged !== id;
}
export function isRefitFrame(u: Unit): boolean {
  return u.side === "friendly" && u.hp > 0 && (u.kind === "frame" || u.kind === "casket");
}
export function refitFrames(state: GameState): Unit[] {
  return state.units.filter(isRefitFrame);
}
function plates(u: Unit): number {
  return (u.hardpoints ?? []).filter((x) => x === "reactiveplate").length;
}
/** Call before changing hardpoints: remembers what the armor was without plates. */
function baseArmorOf(u: Unit): number {
  if (u.baseArmor === undefined) u.baseArmor = Math.max(0, u.armor - plates(u));
  return u.baseArmor;
}
function rearmor(u: Unit, base: number) {
  u.armor = base + plates(u);
}
export function frameName(u: Unit): string {
  if (u.kind === "casket") return "CASKET-13";
  return u.towedFrom ? `${label(u.towedFrom)} (${u.chassis} frame)` : `${u.chassis} frame`;
}
export function hardpointLine(u: Unit): string {
  return (u.hardpoints ?? []).map((id) => GEAR[id as EnemyGear["id"]]?.short ?? id).join(" ");
}

/** A heavy enough hit can shake a module loose. It goes back to the stash, needing a re-weld. */
export function hardpointKnock(state: GameState, u: Unit, dmg: number) {
  if (!isRefitFrame(u) || !u.hardpoints?.length || dmg < RULES.hardpointKnockMinDmg) return;
  if (!chance(state, RULES.hardpointKnockChance)) return;
  const base = baseArmorOf(u);
  const id = pick(state, u.hardpoints);
  u.hardpoints = u.hardpoints.filter((_, i) => i !== u.hardpoints!.indexOf(id));
  rearmor(u, base);
  state.frameGear.push({ uid: uid(state, "fg"), id: id as EnemyGear["id"], damaged: true });
  log(state, `HARDPOINT DAMAGED: ${GEAR[id as EnemyGear["id"]].name} knocked loose from the ${frameName(u)}. Re-weld it at a Tech Stop (${RULES.rewelScrap} Scrap).`);
}

// ---------- scram fuses ----------

export function scramEligible(u: Unit): boolean {
  return is(u, "heavy_machine") || !!u.stalkerId || !!u.elite || u.kind === "kilnheart";
}
/** Call wherever a restraint becomes SECURED. */
export function armScram(state: GameState, u: Unit) {
  if (u.cap?.state !== "secured" || u.scramDefused || u.scramFuse !== undefined || !scramEligible(u)) return;
  u.scramFuse = RULES.scramFuse;
  log(state, `SCRAM FUSE ARMED: ${u.elite ?? label(u.kind)} will overload its reactor in ${u.scramFuse} turns rather than be taken. Memory Tap, Foam, a Builder Drone beside it, or a Technician can pull the fuse.`);
}
export function defuseScram(state: GameState, u: Unit, how: string): boolean {
  if (u.scramFuse === undefined) return false;
  u.scramFuse = undefined;
  u.scramDefused = true;
  log(state, `SCRAM DEFUSED (${how}): the ${u.elite ?? label(u.kind)}'s reactor settles.`);
  return true;
}
export function defuseBlock(state: GameState, u: Unit): string | null {
  if (u.scramFuse === undefined) return "no fuse";
  if (!canDefuseByHand(state)) return `needs a Technician, or tech Skill ${RULES.juryRigSkill}+ in the crew`;
  return null;
}
/** End of the enemy phase: every armed fuse burns down; one at zero blows. */
export function tickScram(state: GameState) {
  for (const u of living(state, "enemy")) {
    if (u.scramFuse === undefined) continue;
    if (u.cap?.state !== "secured") {
      u.scramFuse = undefined; // loose again: nothing to scram away from
      continue;
    }
    u.scramFuse -= 1;
    if (u.scramFuse > 0) {
      log(state, `${u.elite ?? label(u.kind)} scram fuse: ${u.scramFuse} turn left.`);
      continue;
    }
    log(state, `REACTOR SCRAM: the ${u.elite ?? label(u.kind)} blows its own core rather than be taken.`);
    u.scramFuse = undefined;
    for (const t of living(state).filter((x) => x.uid !== u.uid && Math.abs(x.slot - u.slot) <= 1)) deal(state, t, RULES.scramBlast, "Scram blast", { noLeech: true });
    if (u.hp > 0) {
      u.cap = undefined;
      u.hp = 0;
      kill(state, u);
    }
  }
}

// ---------- your frames in a fight ----------

/** Friendly turn start: Builders beside a fuse pull it; bolted missile pods fire on their schedule. */
export function workshopTurnStart(state: GameState) {
  for (const b of allies(state, "builder")) {
    if (b.foam || b.shutdown || b.hp <= 0) continue;
    for (const u of living(state, "enemy")) if (u.scramFuse !== undefined && Math.abs(b.slot - u.slot) <= 1) defuseScram(state, u, "Builder Drone");
  }
  for (const f of refitFrames(state)) {
    if (!f.hardpoints?.includes("missilepod")) continue;
    if (f.kind === "frame" && !f.pilot) continue;
    if ((f.podCd ?? 0) > 0) {
      f.podCd! -= 1;
      continue;
    }
    const targets = living(state, "enemy").filter((e) => !e.cap && e.kind !== "capsule");
    if (!targets.length) continue;
    const t = pick(state, targets);
    f.podCd = RULES.frameMissileCooldown;
    deal(state, t, RULES.missilePodDamage, `${frameName(f)}'s bolted missile pod`, { attackerUid: f.uid });
  }
}
/** Extended Magazine: +1 on the frame's first attack each fight. */
export function extmagBonus(u: Unit): number {
  if (!u.hardpoints?.includes("extmag") || u.extmagUsed) return 0;
  u.extmagUsed = true;
  return 1;
}
export function laserFrameBonus(u: Unit): number {
  return u.hardpoints?.includes("laser") ? RULES.laserBonus : 0;
}
/** A fight is over: jury-rigs lapse, the magazine and pod are ready for the next one. */
export function workshopFightEnd(state: GameState) {
  for (const f of refitFrames(state)) {
    if (f.juryRigged) {
      log(state, `The jury-rig on the ${frameName(f)} gives out: ${FRAME_FAULTS[f.juryRigged].name.toLowerCase()} is back.`);
      f.juryRigged = undefined;
    }
    f.extmagUsed = false;
    f.podCd = 0;
  }
}

// ---------- after a fight: tow, strip or dismantle ----------

export interface TowInfo {
  chassis: string;
  maxHp: number;
  atk: number;
  armor: number;
  partsDown: string[];
  gear: EnemyGear["id"][];
  team: boolean;
  scrubbed: boolean;
  stalker: boolean;
  guardian: boolean;
}
/** What custody needs to tow or strip a restrained mech. Nothing for machines with no frame to fly. */
export function towInfo(u: Unit): TowInfo | undefined {
  const chassis = towChassis(u.kind);
  if (!chassis) return undefined;
  return {
    chassis,
    maxHp: u.maxHp,
    atk: u.atk,
    armor: Math.max(0, u.armor - (u.gear?.some((g) => g.id === "reactiveplate") ? 1 : 0)),
    partsDown: [...(u.partsDown ?? [])],
    gear: (u.gear ?? []).map((g) => g.id),
    team: is(u, "team"),
    scrubbed: !!u.scrubbed,
    stalker: !!u.stalkerId,
    guardian: !!u.elite,
  };
}
const PART_FAULT: Record<string, string> = { sensors: "sensors", weapon: "weapon", actuator: "movement" };
/** Modules that survive: a sight on dead sensors, a magazine on a dead gun and a pod on a dead actuator do not. */
export function intactGear(t: TowInfo): EnemyGear["id"][] {
  return t.gear.filter((id) => !(id === "laser" && t.partsDown.includes("sensors")) && !(id === "extmag" && t.partsDown.includes("weapon")) && !(id === "missilepod" && t.partsDown.includes("actuator")));
}
export function towCost(state: GameState): number {
  return hasSpec(state, "Recovery", "Technician") ? 0 : RULES.towEnergy;
}
function hasIsolator(state: GameState): boolean {
  return state.items.some((x) => x.id === "isolator") || state.roster.some((r) => r.custody === "ally" && pilotHas(r, "isolator"));
}
export function towBlock(state: GameState, item: CustodyItem): string | null {
  if (!item.tow) return "nothing here to fly";
  if (freeFriendSlot(state) < 0) return "No open column on your line.";
  return null;
}
export function towDetail(state: GameState, item: CustodyItem): string {
  const t = item.tow!;
  const faults = [...new Set(t.partsDown.map((p) => PART_FAULT[p]).filter(Boolean))];
  const gear = intactGear(t);
  const cost = towCost(state);
  const bits = [
    cost ? `${cost} Energy from your next fight's first turn` : "Free: your Recovery or Technician rigs the tow",
    `${Math.max(1, item.hp)}/${t.maxHp} HP, ${t.atk} dmg`,
    faults.length ? `faults: ${faults.map((f) => FRAME_FAULTS[f].name.toLowerCase()).join(", ")}` : "no faults",
  ];
  if (gear.length) bits.push(`hardpoints: ${gear.slice(0, RULES.hardpointMax).map((g) => GEAR[g].name).join(", ")}`);
  if (t.team && !t.scrubbed && !hasIsolator(state)) bits.push("its R-8 transponder is still live: +1 Threat, and the section knows where you are");
  if (t.stalker || t.guardian) bits.push("its core still broadcasts: a Recovery Predator will come for it");
  return bits.join(" · ") + ".";
}
export function stripDetail(item: CustodyItem): string {
  const t = item.tow!;
  const gear = intactGear(t);
  return `+${PR.frameSalvage[t.chassis] ?? 3} Scrap${gear.length ? `, and ${gear.map((g) => GEAR[g].name).join(", ")} to the workshop stash` : ""}. ${Math.round(PR.partDrop * RULES.precisionPartMult * 100)}% a Cockpit Part.`;
}

export function towFrame(state: GameState, item: CustodyItem): Unit | undefined {
  const t = item.tow;
  const slot = freeFriendSlot(state);
  if (!t || slot < 0) return undefined;
  const cost = towCost(state);
  state.towDebt += cost;
  const faults = [...new Set(t.partsDown.map((p) => PART_FAULT[p]).filter(Boolean))];
  const gear = intactGear(t);
  const mounted = gear.slice(0, RULES.hardpointMax);
  for (const g of gear.slice(RULES.hardpointMax)) state.frameGear.push({ uid: uid(state, "fg"), id: g });
  const f = spawn(state, "frame", "friendly", slot, {
    chassis: t.chassis,
    faults,
    hp: Math.max(1, Math.min(t.maxHp, item.hp)),
    maxHp: t.maxHp,
    atk: t.atk,
    armor: t.armor,
    baseArmor: t.armor,
    hardpoints: mounted,
    towedFrom: item.kind,
    retrievalTag: t.stalker || t.guardian,
  });
  rearmor(f, t.armor);
  log(state, `Towed the ${label(item.kind)} onto your line intact: ${frameName(f)}, ${f.hp}/${f.maxHp} HP, ${faults.length} fault${faults.length === 1 ? "" : "s"}${mounted.length ? `, ${mounted.map((g) => GEAR[g].name).join(" and ")} still bolted on` : ""}.${cost ? ` ${cost} Energy comes out of your next fight's first turn.` : ""} Assign a pilot at the Tech Stop.`);
  if (t.team && !t.scrubbed && !hasIsolator(state)) {
    state.team.pressure += 1;
    state.team.knowsPlayer = true;
    state.threat += 1;
    log(state, `R-8 TRANSPONDER PING: the captured chassis is still broadcasting. Its section knows where you are. Threat ${state.threat}.`);
  }
  if (f.retrievalTag && activeStalkers(state).length < RULES.stalkerMax) {
    const s = createStalker(state, "predator");
    s.distance = 2;
    s.homing = f.uid;
    log(state, "RETRIEVAL SIGNAL: a Recovery Predator locks onto the captured frame's core. Scrap the core at a Tech Stop to lose it.");
  }
  return f;
}

export function precisionStrip(state: GameState, item: CustodyItem) {
  const t = item.tow!;
  state.scrap += PR.frameSalvage[t.chassis] ?? 3;
  log(state, `Precision strip of the ${label(item.kind)}: +${PR.frameSalvage[t.chassis] ?? 3} Scrap.`);
  for (const g of intactGear(t)) {
    state.frameGear.push({ uid: uid(state, "fg"), id: g });
    log(state, `${GEAR[g].name} comes off intact: in the workshop stash.`);
  }
  const lost = t.gear.filter((g) => !intactGear(t).includes(g));
  if (lost.length) log(state, `${lost.map((g) => GEAR[g].name).join(", ")} ${lost.length > 1 ? "are" : "is"} ruined with the parts it hung off.`);
  const key = "pilot:" + item.id;
  if (!state.partsRolled.includes(key)) {
    state.partsRolled = [...state.partsRolled, key].slice(-400);
    if (chance(state, PR.partDrop * RULES.precisionPartMult)) {
      state.parts += 1;
      log(state, `Its cockpit gives up a usable Cockpit Part (${state.parts}/${PR.slot4Parts}).`);
    }
  }
}

// ---------- the Tech Stop workshop ----------

export interface WorkshopArgs {
  frame?: string;
  gear?: string;
  fault?: string;
  donor?: string;
  slot?: number;
  upgrade?: string;
}
function frameOf(state: GameState, id: string | undefined): Unit | undefined {
  return refitFrames(state).find((u) => u.uid === id);
}
export function boltCost(item: { id: EnemyGear["id"]; damaged?: boolean }): number {
  return item.damaged ? RULES.rewelScrap : GEAR[item.id].bolt;
}
export function overhaulCost(state: GameState, f: Unit): number {
  const r = rec(state, f.pilot);
  const off = r && (r.spec === "Technician" || pilotHas(r, "toolkit")) ? 1 : 0;
  return Math.max(1, RULES.overhaulScrap - off);
}
export function juryRigRisky(state: GameState): boolean {
  return !hasSpec(state, "Technician") && bestTechSkill(state) < RULES.juryRigSafeSkill;
}

export function workshopBlock(state: GameState, op: WorkshopOp, a: WorkshopArgs): string | null {
  if (state.phase !== "tech") return "at a Tech Stop";
  const f = frameOf(state, a.frame);
  switch (op) {
    case "bolt": {
      const it = state.frameGear.find((x) => x.uid === a.gear);
      if (!f || !it) return "pick a frame and a module";
      if ((f.hardpoints ?? []).length >= RULES.hardpointMax) return `full: ${RULES.hardpointMax} hardpoints`;
      return state.scrap >= boltCost(it) ? null : `needs ${boltCost(it)} Scrap`;
    }
    case "unbolt":
      return f?.hardpoints?.[a.slot ?? -1] ? null : "nothing bolted there";
    case "overhaul":
      if (!f || f.kind !== "frame" || !f.faults?.includes(a.fault ?? "")) return "no such fault";
      if (state.parts < RULES.overhaulParts) return `needs ${RULES.overhaulParts} Cockpit Part`;
      return state.scrap >= overhaulCost(state, f) ? null : `needs ${overhaulCost(state, f)} Scrap`;
    case "cannibalize": {
      const d = frameOf(state, a.donor);
      if (!f || !d || f.uid === d.uid || f.kind !== "frame" || d.kind !== "frame") return "needs a second frame to take apart";
      return state.scrap >= RULES.cannibalizeScrap ? null : `needs ${RULES.cannibalizeScrap} Scrap`;
    }
    case "juryrig":
      if (!f || f.kind !== "frame" || !f.faults?.includes(a.fault ?? "")) return "no such fault";
      if (state.juryRigRoom === state.room) return "one jury-rig per Tech Stop";
      if (f.juryRigged) return "already jury-rigged";
      return canDefuseByHand(state) ? null : `needs a Technician, or tech Skill ${RULES.juryRigSkill}+ in the crew`;
    case "rig": {
      const up = RIG[a.upgrade ?? ""];
      if (!up || state.rigOffer !== a.upgrade || hasRig(state, a.upgrade!)) return "not on offer";
      return state.scrap >= up.price ? null : `needs ${up.price} Scrap`;
    }
    case "core":
      if (!f?.retrievalTag) return "no live core";
      return state.scrap >= RULES.coreScrapCost ? null : `needs ${RULES.coreScrapCost} Scrap`;
  }
  return "unknown";
}

/** The Predator homing on this frame loses it. */
function loseSignal(state: GameState, frameUid: string) {
  for (const s of state.stalkers) {
    if (s.homing !== frameUid || s.state === "defeated") continue;
    s.homing = undefined;
    s.state = "defeated";
    s.aftermath = false;
    const r = rec(state, s.pilot);
    if (r) r.stalker = undefined;
    log(state, "Transponder core scrapped. The Recovery Predator loses the signal.");
  }
}

export function workshopOp(state: GameState, op: WorkshopOp, a: WorkshopArgs): boolean {
  if (workshopBlock(state, op, a)) return false;
  const f = frameOf(state, a.frame)!;
  switch (op) {
    case "bolt": {
      const it = state.frameGear.find((x) => x.uid === a.gear)!;
      const cost = boltCost(it);
      const base = baseArmorOf(f);
      state.scrap -= cost;
      state.frameGear = state.frameGear.filter((x) => x.uid !== it.uid);
      f.hardpoints = [...(f.hardpoints ?? []), it.id];
      rearmor(f, base);
      log(state, `Workshop: ${it.damaged ? "re-welded" : "bolted"} ${GEAR[it.id].name} onto the ${frameName(f)} (−${cost} Scrap).`);
      return true;
    }
    case "unbolt": {
      const base = baseArmorOf(f);
      const [id] = f.hardpoints!.splice(a.slot!, 1);
      rearmor(f, base);
      state.frameGear.push({ uid: uid(state, "fg"), id: id as EnemyGear["id"] });
      log(state, `Workshop: ${GEAR[id as EnemyGear["id"]].name} unbolted from the ${frameName(f)} and stashed.`);
      return true;
    }
    case "overhaul": {
      const cost = overhaulCost(state, f);
      state.scrap -= cost;
      state.parts -= RULES.overhaulParts;
      f.faults = f.faults!.filter((x) => x !== a.fault);
      if (f.juryRigged === a.fault) f.juryRigged = undefined;
      log(state, `Workshop: ${FRAME_FAULTS[a.fault!].name.toLowerCase()} overhauled out of the ${frameName(f)} for good (−${cost} Scrap, −${RULES.overhaulParts} Cockpit Part).`);
      return true;
    }
    case "cannibalize": {
      const d = frameOf(state, a.donor)!;
      state.scrap -= RULES.cannibalizeScrap;
      const r = rec(state, d.pilot);
      if (r) unassignPilot(state, r);
      for (const id of d.hardpoints ?? []) state.frameGear.push({ uid: uid(state, "fg"), id: id as EnemyGear["id"] });
      if (d.retrievalTag) loseSignal(state, d.uid);
      state.units = state.units.filter((u) => u.uid !== d.uid);
      f.faults = [];
      f.juryRigged = undefined;
      const before = f.hp;
      f.hp = Math.min(f.maxHp, f.hp + RULES.cannibalizeHeal);
      log(state, `Workshop: the ${frameName(d)} is taken apart to fix the ${frameName(f)}. Every fault cleared, +${f.hp - before} HP${d.hardpoints?.length ? "; its hardpoints go to the stash" : ""}.`);
      return true;
    }
    case "juryrig": {
      state.juryRigRoom = state.room;
      f.juryRigged = a.fault;
      log(state, `Jury-rigged: the ${frameName(f)}'s ${FRAME_FAULTS[a.fault!].name.toLowerCase()} is bypassed for the next fight.`);
      if (juryRigRisky(state) && chance(state, RULES.juryRigBackfire) && !f.faults!.includes("reactor")) {
        f.faults = [...f.faults!, "reactor"];
        log(state, "Something shorts during the bypass. The frame now has a Reactor problem.");
      }
      return true;
    }
    case "rig": {
      const up = RIG[a.upgrade!];
      state.scrap -= up.price;
      state.rigUpgrades = [...state.rigUpgrades, a.upgrade!];
      state.rigOffer = null;
      log(state, `Workshop: ${up.name} fitted to the rig (−${up.price} Scrap). ${up.text}`);
      return true;
    }
    case "core":
      state.scrap -= RULES.coreScrapCost;
      f.retrievalTag = false;
      log(state, `Workshop: the ${frameName(f)}'s transponder core is cut out (−${RULES.coreScrapCost} Scrap).`);
      loseSignal(state, f.uid);
      return true;
  }
  return false;
}

/** Every workshop action open right now, for the bot and the fuzz test. */
export function workshopActions(state: GameState): { op: WorkshopOp; a: WorkshopArgs }[] {
  const out: { op: WorkshopOp; a: WorkshopArgs }[] = [];
  const push = (op: WorkshopOp, a: WorkshopArgs) => {
    if (!workshopBlock(state, op, a)) out.push({ op, a });
  };
  const frames = refitFrames(state);
  for (const f of frames) {
    for (const g of state.frameGear) push("bolt", { frame: f.uid, gear: g.uid });
    (f.hardpoints ?? []).forEach((_, i) => push("unbolt", { frame: f.uid, slot: i }));
    for (const fault of f.faults ?? []) {
      push("overhaul", { frame: f.uid, fault });
      push("juryrig", { frame: f.uid, fault });
    }
    for (const d of frames) push("cannibalize", { frame: f.uid, donor: d.uid });
    push("core", { frame: f.uid });
  }
  if (state.rigOffer) push("rig", { upgrade: state.rigOffer });
  return out;
}

void UNITS;
