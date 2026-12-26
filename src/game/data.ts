// All tunable rules, tables and card text. Every number marked TUNE in the
// briefs lives in RULES so it can be changed without touching the engine.

export * from "./text";

export type Phase =
  | "title"
  | "loadout"
  | "route"
  | "event"
  | "player"
  | "salvage"
  | "reward"
  | "decon"
  | "tech"
  | "win"
  | "dead";

export type Side = "friendly" | "enemy";

export type UnitKind =
  | "jubey"
  | "light"
  | "lvl2"
  | "infested"
  | "scared"
  | "drone"
  | "zombie"
  | "rifleman"
  | "powered"
  | "patient"
  | "robobuddy"
  | "builder"
  | "possum"
  | "gunnest"
  | "bulkhead"
  | "beacon"
  | "shepherd"
  | "walker"
  | "jack"
  | "warframe"
  | "clampjaw"
  | "pod"
  | "needleback"
  | "latchback"
  | "widow"
  | "kilnheart"
  | "bishop"
  | "capsule"
  | "relay"
  | "prisoner"
  | "frame"
  | "pilot"
  | "hunter"
  | "tracker"
  | "predator"
  | "nightmare"
  | "deadframe"
  | "mimic"
  | "casket"
  | "scout"
  | "gunner"
  | "shieldmech"
  | "mortar"
  // v1.5: an MF-01 flown by a contract pilot (MT card set)
  | "mf01"
  // v1.6: the wreck giants from MT, one tile per part (Nightmare cards)
  | "bt_gunL" | "bt_eye" | "bt_jaw" | "bt_hull" | "bt_gunR" | "bt_heap"
  | "bg_wreck" | "bg_fore" | "bg_head" | "bg_body" | "bg_hind"
  | "ds_wingL" | "ds_chassisL" | "ds_fuse" | "ds_deck" | "ds_chassisR" | "ds_wingR";

export interface DepthRow {
  alwaysLight: number;
  extraLight: number;
  infested: number;
  lvl2: number;
}

// Carried over unchanged from the first slice.
// OPEN QUESTION: room 1 Infested is 0.75 while room 2 is 0.08. Typo for 0.075?
export const DEPTH: Record<number, DepthRow> = {
  1: { alwaysLight: 1, extraLight: 0, infested: 0.75, lvl2: 0 },
  2: { alwaysLight: 2, extraLight: 0.25, infested: 0.08, lvl2: 0 },
  3: { alwaysLight: 1, extraLight: 0.4, infested: 0.1, lvl2: 0.12 },
  4: { alwaysLight: 1, extraLight: 0.45, infested: 0.12, lvl2: 0.2 },
  5: { alwaysLight: 1, extraLight: 0.5, infested: 0.14, lvl2: 0.28 },
  6: { alwaysLight: 1, extraLight: 0.5, infested: 0.16, lvl2: 0.36 },
};

export function depthFor(room: number): DepthRow {
  if (DEPTH[room]) return DEPTH[room];
  const n = Math.max(7, room);
  return {
    alwaysLight: 1,
    extraLight: 0.5,
    infested: 0.18,
    lvl2: Math.min(0.5, 0.36 + 0.08 * (n - 6)),
  };
}

export const RULES = {
  lanes: 6,
  handSize: 5,
  braceBlock: 2,
  plateBlock: 5,
  startHp: 5,
  startEnergy: 1,
  maxEnergyCap: 4,
  choiceChance: 0.5,
  scaredChance: 0.5,
  scaredFromRoom: 2,

  // ---- Descent: go deeper or get clean ----
  deconEvery: 4, // a Decon Bay after every 4th room
  deconHeal: 2,
  legExtraLight: 1, // +1 guaranteed Light per completed leg
  zombieFromRoom: 6,
  zombieChance: 0.15,
  poweredFromRoom: 2,
  poweredChance: 0.2,
  contamPerInfestedHit: 1,
  contamPerLegRoom: 1, // each room entered past the first Decon
  contamPerRot: 3, // every 3 Contamination adds a Rot card to each fight
  contamRotMax: 3,
  contamHunt: 9, // at 9+ the Infested always hunt Jubey

  // ---- Loadout ----
  adSlots: 2, // max auto-deploy cards carried
  mineDamage: 2,
  buddyHp: 2,
  lootboxScrap: 1,
  // v1.4 service record packages (TENTATIVE: names, unlocks and contents are first guesses)
  satchelScrap: 2, // Salvor's Satchel: Scrap Shepherd + this much Scrap
  wardenScrap: 2, // Warden's Kit: Clampjaw Drone + Industrial Lockbands + this much Scrap
  veteranHp: 1, // Veteran's Rig: +this much Jubey max HP

  // ---- Salvage, Threat, Madness, Teeth ----
  salvageScrap: 1,
  salvageThreat: 1,
  fieldStripScrap: 2,
  rsDrop: 0.25,
  riskyClearScrap: 1,
  riskyDrones: 1,
  riskyRsMult: 2,
  threatHunt: 5,
  threatPerDrone: 2,
  threatDroneMax: 2,
  madnessMisfire: 0.05,
  madnessDecay: 1,
  highMadness: 3, // briefs assume 5 on a 0-10 scale; ours rarely passes 6
  nightmareThreshold: 9,
  teethStripTurns: 3,

  crazyFriendlyFire: 0.25,
  enemyBaseHit: 0.75,
  allyHit: 0.6,
  machineHit: 0.8,

  riflemen: 6,
  arrivalsPerTurn: 2,
  rifleCash: 2,
  rifleMadness: 1,

  rocketFindBase: 0.02,
  rocketFindPity: 0.02,
  rocketFindCap: 0.4,
  rocketAmmoLight: 0.08,
  rocketAmmoLvl2: 0.16,

  // ---- Tech Stop ----
  patchScrap: 1,
  repairCash: 2,
  repairHeal: 2,
  removeCardCash: 3,
  restHeal: 0,
  variantScrap: 2,

  // ---- Builder Drone ----
  builderInterval: 2,
  builderPatch: 2,
  builderSort: 1,
  builderSortCap: 3, // Scrap Sorting per encounter, per drone
  scavengerSort: 2,
  overworkedEvery: 3,
  possessedPatch: 3,
  possessedWrong: 0.2,
  emergencyRepair: 1,
  droneRemembersChance: 0.2,

  // ---- Salvage Leech ----
  leechThreshold: 3,
  leechMax: 3,
  leechStripAt: 2,
  leechDeathLoss: 0.25,
  riskyExtractScrap: 2,
  symbioticMax: 2,
  purgeChanceHeavy: 0.5,
  tearChancePiloted: 0.3,
  droneRemoveLeech: 0.4,

  // ---- Wrong Hallway ----
  hallwayChance: 0.08, // rooms that go wrong without the card
  forceExitEnergy: 2,
  forceExitScrap: 1,
  searchFind: 0.6,
  searchScrap: 2,
  scout: { safe: 0.4, salvage: 0.25, separated: 0.2, hazard: 0.15 },
  eatsMachinesWeight: 2, // vs weight 1 for each ordinary event

  // ---- Other brief-1 cards ----
  beaconScrap: 4,
  beaconThreat: 2,
  servoBonus: 2,
  servoSwing: 0.2,
  cellCharges: 3,
  cellOutcome: { safe: 0.6, scrap: 0.25, burst: 0.15 },
  cellBurst: 2,
  possumCap: 3,
  nestClampBonus: 2,
  redmouthBonus: 3,
  redmouthRounds: 3,
  redmouthAuto: 0.2,
  foamHeal: 2,
  foamResistHeavy: 0.5,
  collapsePrevent: 2,

  // ---- Brief-2 cards ----
  shepherdPair: 2,
  shepherdPayout: 2,
  walkerFall: 2,
  jackCounter: 2,
  jackRage: 2,
  warframeNeed: 2,
  warframeCorruptHp: 3,
  warframeCorrupt: 0.3,
  emergencyCommissionEnergy: 2,
  badgeTurns: 2,
  badgeFlag: 0.35,
  badgeHostilePenalty: 0.2,
  coffinActions: 2,
  coffinHeal: 3,
  coffinEarlyHeal: 1,
  recorderScrap: 1,
  recorderDraw: 2,
  patientChance: 0.1,
  patientHostile: { repair: 0.2, strip: 0.3, inspect: 0.25 },
  patientRooms: 2,
  yardChance: 0.08,

  // ---- Capture and containment (brief 3) ----
  captureHp: 3, // a machine at this HP or less, or disabled, can be apprehended
  grappleIntegrity: 50,
  lockIntegrity: 60,
  bandIntegrity: 30,
  bandBase: 20, // integrity of a disabled target secured by a band alone
  maxBands: 2,
  holdReinforce: 15, // a holding Clampjaw adds this each action
  strain: 15, // ordinary struggle per enemy turn
  strainStrong: 25, // medium machines above captureHp, the prisoner
  strainCritical: 40, // at or below this the captor takes 1 when struggled against
  podUpkeepTurns: 3,
  podLowPowerLoss: 20,
  podContainedStrain: 5,
  wedgeTurns: 2,
  wedgeRemoveEnergy: 1,
  trappedSurvival: 0.5, // pilot wedged in a chassis that is destroyed
  blastSurvival: 0.1, // pilot inside a reactor explosion
  bailSurvival: 0.5, // pilot of a chassis destroyed before it could eject
  dismantle: { small: 2, medium: 3 },
  chassisScrap: 4, // an intact R-8 chassis recovered
  tap: { clean: 0.6, partial: 0.3 },
  tapCache: { clean: 3, partial: 1 },

  // ---- The Prisoner That Repairs Itself ----
  prisonerChance: 0.08,
  prisonerFromRoom: 3,
  prisonerIntegrity: 70,
  prisonerScrap: 4,
  prisonerPart: 0.35,
  prisonerFights: 3,
  prisonerRegen: 1,

  // ---- Melee closing (brief 4) ----
  proxEngaged: 2,
  kilnCoverDamage: 2,

  // ---- Relay Section R-8 ----
  teamFromRoom: 2,
  teamBonusMax: 2, // team-related bonus enemies in one room
  returnWindow: 3, // an escaped pilot returns within 1..3 rooms
  returnWithoutRecovery: 0.5,
  replacementHpLoss: 2,
  capsuleHp: 2,
  bishopPodHp: 3,
  kilnFuse: 2, // turns from Critical to detonation
  kilnBlast: 3,
  kilnHeatAt: [7, 4], // HP at which the reactor goes Heated, then Critical
  kilnStubborn: 0.5,
  widowScavenge: 0.4,
  negotiateAt: 2, // leverage needed to open talks
  withdrawAt: 3, // leverage needed for "call them off" to succeed
  safePassageRooms: 3,
  relayGuards: 2,

  // ---- Brief 6: targeting, Robobuddy, pods, enemy gear, stalkers ----
  randomTarget: 0.75, // the rest is tactical
  // How likely enemies are to pick a bot that does not fight, relative to anything else.
  // Bots that build toward something dangerous over turns are not reduced, or reduced less.
  noncombatWeight: 0.1,
  buildingWeight: 0.6,
  threatDrainPerRoom: 1, // Threat lost on entering a room if you stripped nothing in the last one
  buddyRebuildCost: 1, // Scrap taken out of one wreck (the brief proposed 2; an ordinary wreck here holds 1)
  buddyRebuildHp: 0.5,
  buddyReassemblyRooms: 2, // rooms it sits out after a rebuild before it rejoins
  buddyLossThreat: 1, // only if Robobuddy is still wrecked when you leave the room
  anonEject: { light: 0.3, lvl2: 0.4, scout: 0.25, gunner: 0.3, shieldmech: 0.3, mortar: 0.3 } as Record<string, number>,
  anonEmptyPod: 0.1,
  podOutcome: { cooperative: 0.3, frightened: 0.35, hostile: 0.25, incapacitated: 0.1 },
  subdue: 0.7,
  magazine: 4,
  missilePodDamage: 2,
  missilePodCooldown: 2,
  laserBonus: 0.1,
  hitCap: 0.95,
  gearSalvage: 0.3,
  // [first room, chance, max] for random enemy equipment
  gearDepth: [[1, 0, 0], [3, 0.1, 1], [5, 0.25, 1], [9, 0.45, 1], [15, 0.65, 2], [21, 0.8, 2]] as [number, number, number][],
  jubeyObv: 1, // Jubey's own eye, when no crew pilot sees better
  obvBase: 0.1,
  obvPer: 0.06,
  obvMin: 0.05,
  obvMax: 0.9,
  stalkerThreat: 5,
  stalkerSigns: 3,
  stalkerMax: 1,
  stalkerStartDistance: 3,
  stalkerLevelBonus: [[5, 1], [7, 2], [9, 3]] as [number, number][], // Threat at creation -> +levels
  stalkerReturnDistance: 3,
  stalkerEject: 0.6, // a piloted stalker's cockpit fires when the frame goes
  stalkerHpPerLevel: 2,
  // Scrap in a wreck, by what it was. Anything not listed holds 1, as before.
  wreckValue: { widow: 2, kilnheart: 2, bishop: 2, hunter: 2, tracker: 2, predator: 2, nightmare: 2 } as Record<string, number>,

  // ---- v0.9: basic enemies and pack scaling ----
  // A guaranteed or extra Light becomes one of its cousins this often (rising with depth, capped).
  variantFromRoom: 2,
  variantPerRoom: 0.1,
  variantMax: 0.5,
  // Extra basic enemies on top of the old pack: one more every 3 rooms from room 7, up to 3.
  basicExtraFrom: 4,
  basicExtraEvery: 3,
  basicExtraMax: 3,
  // [first room, weight] for each basic kind; heavier roles arrive later.
  basicPool: { light: [1, 4], scout: [2, 3], gunner: [3, 3], shieldmech: [5, 2], mortar: [5, 2] } as Record<string, [number, number]>,
  mortarDamage: 2,
  mortarSplash: 1,

  // ---- brief 7: Nightmare Rooms ----
  // Threat bands, recalibrated to measured runs (greedy median 5, 90th percentile 13, max seen 29).
  nmBands: [0, 4, 8, 13, 20] as number[], // Low, Elevated, High, Severe, Extreme
  nmChance: 0.6, // a Red Hall holds a Nightmare Room this often, while any are left unseen
  nmTierRooms: [1, 5, 10, 15] as number[], // base tier by room
  nmMadnessTier: 6, // Madness this high adds a tier (60% of the briefs' 0-10 scale)
  nmMaxActions: 3,
  nmForce: "" as "" | "clean" | "complication" | "crisis", // QA and tests only: force every Nightmare outcome
  nmMentalWard: 7, // a crew pilot with this much Mental takes 1 off Nightmare Madness
  nmWindow: 2, // room transitions a scheduled consequence waits before it expires
  nmTransmissionRooms: 2,
  ashmouthDamage: 9,
  ashmouthSplash: 3,
  ashmouthThreat: 2,
  ashmouthMaxHeat: 4,
  casketMadness: 2,
  casketSplash: 2,
  deadframeHeal: 2,

  // ---- v0.7: restraints as capture tools ----
  boundMax: 2, // captives your crew can walk along bound, besides Clampjaws and Pods
  restrainEnergy: 1,
  restrainBase: 0.25,
  restrainPerRank: 0.15,
  restrainPerEndurance: 0.03,
  restrainPerLevel: 0.03,
  restrainPerBand: 0.05,
  restrainMin: 0.05,
  restrainMax: 0.95,

  // ---- v0.7: part damage, cover, positioning ----
  partHitMin: 2, // a hit this big after armor can knock a part out
  partHitBig: 4, // twice as likely from here
  partHitChance: 0.2,
  coverSoak: 1,
  longRange: 4, // columns across before enemy fire loses a step of aim

  // ---- v1.0: dungeon levels (TENTATIVE numbers) ----
  guardians: true, // the last room of each level holds its guardian in place of the pack
  guardianHpPerCycle: 3, // levels 5+ repeat the list; each repeat adds this to the guardian's HP
  // ---- v1.3: capture and workshop refit loop (Anthony's brief; numbers as given) ----
  scramFuse: 2, // turns before a restrained heavy, stalker, guardian or Kilnheart blows its core
  scramBlast: 3, // damage to everything within 1 column when it does
  defuseEnergy: 1,
  towEnergy: 1, // taken from the next fight's first turn; 0 with a Recovery or Technician in the crew
  hardpointMax: 2,
  rewelScrap: 1, // a hardpoint knocked loose goes back on for this
  hardpointKnockMinDmg: 3,
  hardpointKnockChance: 0.2,
  overhaulScrap: 3,
  overhaulParts: 1,
  cannibalizeScrap: 1,
  cannibalizeHeal: 3,
  juryRigSkill: 6, // crew Skill for a jury-rig without a Technician
  juryRigSafeSkill: 8, // at or above this, a jury-rig never backfires
  juryRigBackfire: 0.25,
  heavyClampHp: 3,
  faradayTapBonus: 0.15,
  precisionPartMult: 2,
  coreScrapCost: 2, // TENTATIVE (not in the brief): scrapping a towed guardian's or stalker's transponder core
  frameMissileCooldown: 2, // a bolted missile pod fires every 3rd turn
  guardianPackFrom: 2, // v1.2: from this level on, part of the room's pack fights alongside the guardian
  guardianPackJoin: 2, // v1.2: how many of the pack's mechs join (0 = v1.0, guardian replaces the pack)
  guardianScrap: 2, // paid when the guardian goes down; the next reward also shows one rare card
  pressEvery: 3, // Fabrication Floor: the press slams on turns 3, 6, 9 ...
  pressDamage: 2,
  fogRange: 3, // Coolant Galleries: long range starts here instead of at longRange
  seepContam: 1, // Deep Containment: Contamination added at every fight start

  // ---- v1.0: enemies that move (TENTATIVE numbers) ----
  enemyMoves: true,
  scoutSteps: 2, // a Scout walks up to this many columns toward what it is shooting
  shieldSteps: 2, // a Shield Mech walks up to this many columns to cover a hurt packmate
  meleeReach: 1, // an engaged melee mech can strike this many columns either side
  chaseSteps: 2, // a melee mech whose target slipped out of reach follows this far, and does not strike
  jubeyMoveEnergy: 1,

  // ---- Enemy counterplay ----
  droneScavenge: 0.35,
  droneJam: 0.25,
  shakeClamp: 0.25,
  saboteur: 0.3,
  // ---- v1.5: the MT card set (Mechanica Tactical's mechs and their weapons). Every number TENTATIVE. ----
  mtCannonDmg: 5,
  mtCannonPierce: 1, // armor it ignores
  mtCannonSever: 4, // a hit this big blows the weapon off: no shot this turn
  mtRocketDmg: 7,
  mtRocketSplash: 3,
  mtRocketBackblast: 2, // to Jubey, when the target is within a column of Jubey
  mtGripDmg: 2,
  mtGripTurns: 2, // the grip holds through this enemy turn and the next
  mtDischargeDmg: 4, // MT: about a third more than the grip's zap, and a stun
  mtDischargeDrain: 1, // Energy the battery is short next turn
  mtBarrelMult: 2, // a plugged barrel bursts for this many times the shot
  mtDisablerShots: 3,
  mtDisablerDmg: 1,
  mtDisablerPin: 1, // enemy turns a legs hit keeps it from walking (and counts as disabled)
  mtBurst: [3, 2, 1], // the MF-20's three rounds, each weaker
  mtBurstHit: [1, 0.8, 0.6], // and less likely to land
  mtPlumeSpread: 0.6, // chance each enemy beside the target is foamed too
  mtPlumeDouble: 0.25, // chance one of them takes a double coat (stunned as well)
  mtRackHe: 3, // each of the Blue Army launcher's HE missiles
  mtRackHeCount: 2,
  mtRackSubs: 3, // status sub-missiles
  mtRackSubDmg: 1,
  mtNailsArmor: 2,
  mtNailsBonus: 1,
  mtDisarmBonus: 1, // the borrowed gun hits for its owner's damage plus this
  mtSawBase: 2,
  mtSawRev: 2, // more for each Chainsaw already run this fight
  mtSawTear: 3, // the bite that tears a part off
  mtCoverBlock: 3,
  mtCommitMult: 2,
  mtUnsteady: 1, // extra damage Jubey takes from each hit after a Double Commit
  mtBlitzShifts: 2,
  mtBlitzEvade: 0.33, // MT's Speed Blitz evasion: shots land a third less often
  mtTriangBonus: 1,
  mtWatchDmg: 5,
  mtMagnetPin: 2,
  mtWingRocket: 5, // the contract MF-01's opening single-shot rocket
  mtWingSplash: 2,
  mtWeight: 1, // how often MT cards turn up in rewards, against the rest of the pool (1 = as often)

  // ---- v1.6: wreck giants from MT as Nightmare cards. Every number TENTATIVE (placeholders). ----
  giantFromRoom: 4, // no giant before this room
  giantLeave: 10, // still standing after this many of its turns, it leaves: the room is clear, nothing extra paid
  giantScrap: 6, // when one falls; the next reward also shows one rare
  giantMadness: 1, // on arrival
  giantTokenBonus: 0.25, // added to the dragon token chance in the room a giant falls
  // the Batterer: digs a power core out from under your line, rebuilds from a scrap heap
  btGun: 6, btEye: 4, btJaw: 5, btHull: 24, btHeap: 6, btHullArmor: 1,
  btDigBlow: 2, // each gun's blow while it digs
  btDebris: 1, // to each column beside the dig, a turn it digs
  btBlow: 3, // each gun's blow when it swings at you
  btDig: 3, // blows on the core's column before the core lies open
  btDistract: 5, // damage in one of your turns that takes its eye off the dig
  btCoreMend: 8, btFlare: 1, // what a core drawn in gives it
  btHeapUses: 2,
  btShed: 0.74, btStrip: 0.46, btFallAt: 0.2, // its body's stages: armor -1, armor -1, it falls
  btFall: 3, // to each of your columns under it when it falls
  btBurstNear: 2, btBurstHull: 4, btBurstEnergy: 1, // bursting the core yourself
  // the Barger: a chain that hauls you into its teeth, wrecks it eats to grow back
  bgLegs: 6, bgHead: 9, bgBody: 20, bgWreck: 4, bgHeadArmor: 1, bgBodyArmor: 1,
  bgHaul: 1, bgBite: 4,
  bgThroat: 1, // extra damage to its head in a turn its mouth hangs open
  bgLetGo: 4, // damage to its head in one turn that makes it drop what it holds
  bgStomp: 2, bgDrop: 3, bgEatMend: 4,
  // the plane creature (Deadstick, placeholder name): lands on you, sweeps, blasts
  dsWing: 8, dsDeck: 5, dsFuse: 20, dsWingArmor: 1, dsFuseArmor: 1,
  dsStoop: 3, dsSweep: 1, dsBlast: 1, dsBlastPush: 2, dsWall: 1, dsBelly: 3, dsDrag: 2,

  // ---- v1.6: RA-RE's machine and its dragon tokens. Every number TENTATIVE (placeholders). ----
  dragonBase: 0.015, // a dragon token after a won fight...
  dragonRampFrom: 9, // ...and from this room on...
  dragonRamp: 0.03, // ...the chance climbs this much a room
  dragonMax: 0.4,
  dragonCarry: true,
  // v1.8: elite pack mechs (TENTATIVE)
  champFromRoom: 5,
  champChance: 0.06, // per basic pack mech, at champFromRoom
  champPerRoom: 0.02, // more each room deeper
  champMax: 0.3,
  champCap: 1, // most in one pack
  champCap2From: 13, // from this room, two
  champScrap: 2,
  champArmor: 1, // Plated
  champAtk: 1, // Ace
  champHp: 2, // Ace
  champBlast: 2, // Volatile: to whatever of yours stands in its column when it goes
  champPatch: 1, // Patched: mends this much after each of its turns
  // v1.8: hall hazards (TENTATIVE)
  hallHazardFrom: 2,
  hallHazard: 0.2, // a normal hall's chance of carrying one
  hallHazardRed: 0.12, // a red hall's extra chance
  cacheScrap: 3,
  // v1.8: going back to a missed hall (TENTATIVE)
  returnRedExtra: 1,
  // v1.9: card upgrades at the Tech Stop (TENTATIVE)
  upDmg: 1,
  upBlock: 2,
  upScrap: 4, // the first upgrade of a run
  upScrapStep: 1, // each one after costs this much more // a red hall gone back to adds this many basic mechs // v1.6: unspent tokens wait in the service record for the next run (on for now; a mode may turn it off)
  spinWake: 0.05, spinHoard: 0.09, spinPair: 0.31, // the rest of the spins are glints
  glintScrap: 3, glintRepair: 2, glintCash: 3,
  pairScrap: 7, pairRs: 1, pairThreat: 3, pairMadness: 2,
  hoardScrap: 15,
  wakeHp: 1, wakeThreat: 5, wakeRs: 2,
};

export type Tag =
  | "mechanical"
  | "repair_capable"
  | "salvage_sensitive"
  | "leech_purge"
  | "defensive"
  | "aggressive"
  | "neutral_maintenance"
  | "heavy_machine"
  | "anomaly_eligible"
  | "giant" // v1.6: part of a wreck giant
  | "piloted"
  | "melee"
  | "machine" // allied machine: reactions, Coffin, Override
  | "structure"
  | "team"; // Relay Section R-8: ejectable cockpit, persistent pilot

export interface UnitDef {
  name: string;
  hp: number;
  atk: number;
  missiles: number;
  /** Each point deducts 1 from every instance of damage taken. */
  armor?: number;
  /** Capture class. Clampjaw and Lockbands handle small and medium machines only. */
  size?: "small" | "medium" | "heavy";
  /** Melee units start this many steps toward the player (0 Distant, 1 Closing, 2 Engaged). */
  startProx?: number;
  /** R-8 mechs: the pilot prepares to eject at this HP or less. */
  ejectAt?: number;
  /** Turns the escape capsule stays on the field before it is gone. */
  capsuleTurns?: number;
  /** How the cockpit leaves, shown when it does. */
  ejection?: string;
  tags: Tag[];
}

export const UNITS: Record<UnitKind, UnitDef> = {
  jubey: { name: "Jubey", hp: RULES.startHp, atk: 0, missiles: 0, tags: ["mechanical"] },
  light: { name: "Light Mech", hp: 4, atk: 1, missiles: 2, size: "medium", tags: ["mechanical", "aggressive", "piloted", "anomaly_eligible"] },
  lvl2: { name: "Level 2 Mech", hp: 8, atk: 2, missiles: 2, size: "heavy", tags: ["mechanical", "heavy_machine", "defensive", "leech_purge", "piloted", "anomaly_eligible"] },
  infested: { name: "Infested Mech", hp: 5, atk: 2, missiles: 0, size: "medium", startProx: 1, tags: ["mechanical", "aggressive", "melee"] },
  drone: { name: "Drone", hp: 2, atk: 1, missiles: 0, size: "small", tags: ["mechanical", "repair_capable", "salvage_sensitive", "neutral_maintenance"] },
  zombie: { name: "Zombie Mech", hp: 10, atk: 2, missiles: 0, size: "heavy", tags: ["mechanical", "heavy_machine", "aggressive", "melee"] },
  rifleman: { name: "Rifleman", hp: 1, atk: 1, missiles: 0, tags: [] },
  powered: { name: "Powered Armor", hp: 3, atk: 1, missiles: 0, armor: 1, size: "small", tags: ["mechanical", "piloted", "anomaly_eligible"] },
  patient: { name: "Patient Machine", hp: 6, atk: 2, missiles: 0, size: "heavy", tags: ["mechanical", "machine", "heavy_machine"] },
  scared: { name: "Scared Mech", hp: 4, atk: 1, missiles: 0, tags: ["mechanical", "machine"] },
  robobuddy: { name: "Lil Robobuddy", hp: RULES.buddyHp, atk: 0, missiles: 0, tags: ["mechanical", "machine"] },
  builder: { name: "Builder Drone", hp: 4, atk: 1, missiles: 0, tags: ["mechanical", "machine"] },
  possum: { name: "Machine Possum", hp: 3, atk: 0, missiles: 0, tags: ["mechanical", "machine"] },
  gunnest: { name: "Gun Nest", hp: 5, atk: 2, missiles: 0, tags: ["mechanical", "machine"] },
  bulkhead: { name: "Bulkhead", hp: 6, atk: 0, missiles: 0, tags: ["mechanical", "structure"] },
  beacon: { name: "Threat Beacon", hp: 5, atk: 0, missiles: 0, tags: ["mechanical", "structure"] },
  shepherd: { name: "Scrap Shepherd", hp: 4, atk: 0, missiles: 0, tags: ["mechanical", "machine"] },
  walker: { name: "Ceiling Walker", hp: 3, atk: 2, missiles: 0, tags: ["mechanical", "machine"] },
  jack: { name: "Panic Jack", hp: 5, atk: 1, missiles: 0, tags: ["mechanical", "machine"] },
  warframe: { name: "Unfinished Warframe", hp: 8, atk: 3, missiles: 0, tags: ["mechanical", "machine"] },
  clampjaw: { name: "Clampjaw Drone", hp: 4, atk: 0, missiles: 0, tags: ["mechanical", "machine"] },
  pod: { name: "Containment Pod", hp: 7, atk: 0, missiles: 0, tags: ["mechanical", "structure"] },
  needleback: { name: "Needleback Courier", hp: 5, atk: 2, missiles: 0, size: "medium", ejectAt: 2, capsuleTurns: 1, ejection: "The rear cockpit detaches and rocket rails throw it backward down the hall.", tags: ["mechanical", "piloted", "team", "anomaly_eligible"] },
  latchback: { name: "Latchback Brawler", hp: 9, atk: 3, missiles: 0, armor: 1, size: "medium", ejectAt: 3, capsuleTurns: 2, ejection: "The cockpit rotates up over the shoulder plating and the launcher fires it at the ceiling. It comes down two columns over.", tags: ["mechanical", "piloted", "team", "melee", "aggressive"] },
  widow: { name: "Gantry Widow", hp: 8, atk: 2, missiles: 0, size: "medium", ejectAt: 3, capsuleTurns: 2, ejection: "The crane legs spread and the cockpit drops out from under the frame onto its skids.", tags: ["mechanical", "piloted", "team", "repair_capable"] },
  kilnheart: { name: "Kilnheart Breaker", hp: 11, atk: 4, missiles: 0, size: "heavy", capsuleTurns: 1, ejection: "The escape rocket lights and the cockpit tears free of the burning frame.", tags: ["mechanical", "piloted", "team", "melee", "heavy_machine"] },
  bishop: { name: "Relay Bishop", hp: 7, atk: 2, missiles: 0, size: "medium", ejectAt: 3, capsuleTurns: 2, ejection: "The command pod lifts off the chassis under its own power, antennae still turning.", tags: ["mechanical", "piloted", "team"] },
  capsule: { name: "Escape Capsule", hp: RULES.capsuleHp, atk: 0, missiles: 0, size: "small", tags: ["mechanical"] },
  relay: { name: "Command Relay", hp: 6, atk: 0, missiles: 0, armor: 1, size: "heavy", tags: ["mechanical"] },
  frame: { name: "Salvaged Frame", hp: 7, atk: 2, missiles: 0, tags: ["mechanical", "machine"] },
  pilot: { name: "Pilot on foot", hp: 4, atk: 0, missiles: 0, size: "small", tags: [] },
  hunter: { name: "Heavy Hunter", hp: 12, atk: 3, missiles: 0, armor: 1, size: "heavy", startProx: 1, tags: ["mechanical", "piloted", "heavy_machine", "melee", "anomaly_eligible"] },
  tracker: { name: "Recon Stalker", hp: 8, atk: 2, missiles: 0, size: "medium", tags: ["mechanical", "piloted", "anomaly_eligible"] },
  predator: { name: "Recovery Predator", hp: 10, atk: 2, missiles: 0, armor: 1, size: "heavy", tags: ["mechanical", "piloted", "heavy_machine", "repair_capable", "salvage_sensitive"] },
  nightmare: { name: "Nightmare Stalker", hp: 11, atk: 3, missiles: 0, size: "heavy", startProx: 0, tags: ["mechanical", "heavy_machine", "melee"] },
  // v0.9 basic enemies: the Light Mech's cousins, for bigger and more varied fights deeper down.
  scout: { name: "Scout Mech", hp: 3, atk: 1, missiles: 0, size: "small", tags: ["mechanical", "aggressive", "piloted", "anomaly_eligible"] },
  gunner: { name: "Gunner Mech", hp: 5, atk: 1, missiles: 0, size: "medium", tags: ["mechanical", "aggressive", "piloted", "anomaly_eligible"] },
  shieldmech: { name: "Shield Mech", hp: 6, atk: 1, missiles: 0, armor: 1, size: "medium", tags: ["mechanical", "defensive", "piloted", "anomaly_eligible"] },
  mortar: { name: "Mortar Mech", hp: 4, atk: 2, missiles: 0, size: "medium", tags: ["mechanical", "piloted", "anomaly_eligible"] },
  mf01: { name: "MF-01 (contract)", hp: 6, atk: 3, missiles: 0, armor: 1, size: "medium", tags: ["mechanical", "machine"] },
  // v1.6: wreck giants. Each tile is one part; the body is the giant itself.
  bt_gunL: { name: "Batterer's left gun", hp: RULES.btGun, atk: 0, missiles: 0, armor: 1, tags: ["mechanical", "giant"] },
  bt_eye: { name: "Batterer's eye", hp: RULES.btEye, atk: 0, missiles: 0, tags: ["mechanical", "giant"] },
  bt_jaw: { name: "Batterer's jaw", hp: RULES.btJaw, atk: 0, missiles: 0, armor: 1, tags: ["mechanical", "giant"] },
  bt_hull: { name: "Batterer", hp: RULES.btHull, atk: 0, missiles: 0, armor: RULES.btHullArmor, tags: ["mechanical", "giant"] },
  bt_gunR: { name: "Batterer's right gun", hp: RULES.btGun, atk: 0, missiles: 0, armor: 1, tags: ["mechanical", "giant"] },
  bt_heap: { name: "Scrap heap", hp: RULES.btHeap, atk: 0, missiles: 0, tags: ["giant"] },
  bg_wreck: { name: "Wrecked frame", hp: RULES.bgWreck, atk: 0, missiles: 0, tags: ["mechanical", "giant"] },
  bg_fore: { name: "Barger's forelegs", hp: RULES.bgLegs, atk: 0, missiles: 0, armor: 1, tags: ["mechanical", "giant"] },
  bg_head: { name: "Barger's head", hp: RULES.bgHead, atk: 0, missiles: 0, armor: RULES.bgHeadArmor, tags: ["mechanical", "giant"] },
  bg_body: { name: "Barger", hp: RULES.bgBody, atk: 0, missiles: 0, armor: RULES.bgBodyArmor, tags: ["mechanical", "giant"] },
  bg_hind: { name: "Barger's hind legs", hp: RULES.bgLegs, atk: 0, missiles: 0, armor: 1, tags: ["mechanical", "giant"] },
  ds_wingL: { name: "Deadstick's left wing", hp: RULES.dsWing, atk: 0, missiles: 0, armor: RULES.dsWingArmor, tags: ["mechanical", "giant"] },
  ds_chassisL: { name: "Burst chassis (left)", hp: 1, atk: 0, missiles: 0, tags: ["mechanical", "giant"] },
  ds_fuse: { name: "Deadstick", hp: RULES.dsFuse, atk: 0, missiles: 0, armor: RULES.dsFuseArmor, tags: ["mechanical", "giant"] },
  ds_deck: { name: "Deadstick's flight deck", hp: RULES.dsDeck, atk: 0, missiles: 0, tags: ["mechanical", "giant"] },
  ds_chassisR: { name: "Burst chassis (right)", hp: 1, atk: 0, missiles: 0, tags: ["mechanical", "giant"] },
  ds_wingR: { name: "Deadstick's right wing", hp: RULES.dsWing, atk: 0, missiles: 0, armor: RULES.dsWingArmor, tags: ["mechanical", "giant"] },
  deadframe: { name: "The Dead Frame", hp: 8, atk: 2, missiles: 0, size: "heavy", startProx: 0, tags: ["mechanical", "heavy_machine", "melee"] },
  mimic: { name: "The Wrong Robobuddy", hp: 4, atk: 1, missiles: 0, size: "small", tags: ["mechanical"] },
  casket: { name: "CASKET-13", hp: 14, atk: 4, missiles: 0, size: "heavy", tags: ["mechanical", "machine", "heavy_machine", "melee"] },
  prisoner: { name: "The Prisoner", hp: 7, atk: 3, missiles: 0, size: "medium", tags: ["mechanical", "machine"] },
};

export function label(kind: UnitKind): string {
  return UNITS[kind].name;
}
export function hasTag(kind: UnitKind, tag: Tag): boolean {
  return UNITS[kind].tags.includes(tag);
}

// ---------- Cards ----------

export type CardId =
  // starting deck and v0.2 rewards
  | "GUN" | "CRANE" | "BRACE" | "PATCH" | "ROCKET" | "BURST" | "WELDER" | "FLUSH"
  | "OVERCLOCK" | "SLUG" | "HOOK" | "PLATE" | "STRIP" | "QUIET" | "FLARE"
  // loadout
  | "FUEL" | "MINE" | "ROT"
  // brief 1
  | "BUILDER" | "LEECH" | "HALLWAY" | "BULKHEAD" | "BEACON" | "SERVO" | "CELL"
  | "POSSUM" | "GUNNEST" | "REDMOUTH" | "FOAM" | "REFLEX"
  | "ASHMOUTH"
  // brief 2
  | "SHEPHERD" | "WALKER" | "JACK" | "WARFRAME" | "BADGE" | "COFFIN" | "RECORDER" | "HAND"
  // brief 3
  | "CLAMPJAW" | "LOCKBANDS" | "WEDGE" | "POD" | "MEMTAP"
  // v1.5: the MT set, from Mechanica Tactical's mechs and their weapons
  | "MT_CANNON" | "MT_ROCKET" | "MT_TUBE" | "MT_GRIP" | "MT_DISCHARGE" | "MT_BARREL" | "MT_DISABLER"
  | "MT_BURST" | "MT_PLUME" | "MT_RACK" | "MT_NAILS" | "MT_DISARM" | "MT_BORROWED" | "MT_CHAINSAW"
  | "MT_COVER" | "MT_COMMIT" | "MT_BLITZ" | "MT_TRIANG" | "MT_WATCH" | "MT_MAGNET" | "MT_WING"
  // v1.8: going back to a missed hall
  | "RETRACE" | "OLDROUTE";

export type Category =
  | "Attack" | "Defense" | "Utility" | "Machine Ally" | "Attachment" | "Equipment"
  | "Consumable" | "Structure" | "Reaction" | "Encounter Modifier" | "Nightmare" | "Auto-Deploy";

/** Who a card may be aimed at. Resolved to concrete units by the engine. */
export type TargetMode =
  | "none" | "enemy" | "column"
  | "enemyMech" // Salvage Leech
  | "friend" // any friendly unit (Bulkhead cover)
  | "foam" // friendly machine or structure, or any enemy
  | "machine" // friendly machine or mechanical enemy (Sealant Coffin)
  | "band" // a disabled, grappled or secured enemy machine (Industrial Lockbands)
  | "cockpit" // a piloted enemy mech (Cockpit Wedge)
  | "tap" // a secured enemy machine, or your own Clampjaw or Pod holding one (Memory Tap)
  | "reach" // v1.5: an enemy within one column of Jubey (grip, disarm, chainsaw)
  | "gripped" // v1.5: the enemy Jubey's Electro Grip holds (Full Discharge)
  | "gunned"; // v1.5: an enemy with a gun to plug (Barrel Fill)

export type Rarity = "starter" | "common" | "uncommon" | "rare" | "special";

export interface CardDef {
  id: CardId;
  name: string;
  cost: number; // Energy
  scrap?: number; // Scrap
  target: TargetMode;
  cats: Category[];
  rarity: Rarity;
  text: string;
  /** Deploys this unit; the card stays bound to it while it lives. */
  deploys?: UnitKind;
  /** Gone from the deck for good when played or used up. */
  exhaust?: boolean;
  /** Usable once per fight; returns to the deck next room. */
  once?: boolean;
  needsWreck?: boolean;
  firearm?: boolean;
  melee?: boolean;
  /** Tech ability: a Cold Reactor Cell charge can pay 1 of its Energy. */
  tech?: boolean;
  unplayable?: boolean;
  /** v1.5: which set a card belongs to (MT: Mechanica Tactical's mechs and weapons). */
  set?: "MT";
  /** v1.5: the mech a set card comes from, shown on the card. */
  frame?: string;
}

const R = RULES;
const c = (d: CardDef) => d;

export const CARDS: Record<CardId, CardDef> = {
  GUN: c({ id: "GUN", name: "Machine Gun", cost: 1, target: "enemy", cats: ["Attack"], rarity: "starter", firearm: true, text: "1–3 damage." }),
  CRANE: c({ id: "CRANE", name: "Crane Smash", cost: 1, target: "column", cats: ["Attack"], rarity: "starter", melee: true, text: "3 damage across 3 columns. 25% stun. Survivors aim sharper." }),
  BRACE: c({ id: "BRACE", name: "Brace", cost: 1, target: "none", cats: ["Defense"], rarity: "starter", text: `Block ${R.braceBlock} this turn.` }),
  PATCH: c({ id: "PATCH", name: "Patch Weld", cost: 1, target: "none", cats: ["Utility"], rarity: "starter", once: true, tech: true, text: "Heal 2. Once per fight." }),
  ASHMOUTH: c({ id: "ASHMOUTH", name: "ASHMOUTH CHARGE", cost: 1, target: "enemy", cats: ["Attack", "Nightmare", "Consumable"], rarity: "special", exhaust: true, text: `One shot. ${R.ashmouthDamage} damage; ${R.ashmouthSplash} splash to enemies beside it AND to your unit straight across. +${R.ashmouthThreat} Threat. Carries Heat: critical at ${R.ashmouthMaxHeat}.` }),
  ROCKET: c({ id: "ROCKET", name: "HEAP Rocket", cost: 1, target: "enemy", cats: ["Attack", "Consumable"], rarity: "special", exhaust: true, text: "4 damage, 2 splash, Burn 2. Ammo: gone once fired." }),
  BURST: c({ id: "BURST", name: "Suppressing Burst", cost: 1, target: "none", cats: ["Attack"], rarity: "common", firearm: true, text: "1 damage to every enemy." }),
  WELDER: c({ id: "WELDER", name: "Arc Welder", cost: 1, target: "enemy", cats: ["Attack"], rarity: "common", tech: true, text: "1 damage. Burn 3." }),
  FLUSH: c({ id: "FLUSH", name: "Coolant Flush", cost: 0, target: "none", cats: ["Utility"], rarity: "common", text: "Draw 2." }),
  OVERCLOCK: c({ id: "OVERCLOCK", name: "Overclock", cost: 0, target: "none", cats: ["Utility", "Nightmare"], rarity: "common", text: "+2 Energy. +2 Madness." }),
  SLUG: c({ id: "SLUG", name: "Deadbolt Slug", cost: 2, target: "enemy", cats: ["Attack"], rarity: "common", firearm: true, text: "5 damage." }),
  HOOK: c({ id: "HOOK", name: "Crane Hook", cost: 1, target: "enemy", cats: ["Attack"], rarity: "common", melee: true, text: "2 damage. Stun." }),
  PLATE: c({ id: "PLATE", name: "Scrap Plate", cost: 2, target: "none", cats: ["Defense"], rarity: "common", text: `Block ${R.plateBlock} this turn.` }),
  STRIP: c({ id: "STRIP", name: "Field Strip", cost: 1, target: "none", cats: ["Utility"], rarity: "common", needsWreck: true, text: `Strip a wreck mid-fight: +${R.fieldStripScrap} Scrap, +1 Threat.` }),
  QUIET: c({ id: "QUIET", name: "Go Quiet", cost: 1, target: "none", cats: ["Utility"], rarity: "common", text: "−2 Threat. Draw 1." }),
  FLARE: c({ id: "FLARE", name: "Flare", cost: 1, target: "none", cats: ["Utility"], rarity: "common", text: "Enemies aim worse this turn. Draw 1." }),

  FUEL: c({ id: "FUEL", name: "Fuel Canister", cost: 1, target: "enemy", cats: ["Attack", "Consumable"], rarity: "special", exhaust: true, text: "Toss it: 2 damage, Burn 2. One use." }),
  MINE: c({ id: "MINE", name: "AM Mine", cost: 0, target: "none", cats: ["Auto-Deploy", "Consumable"], rarity: "special", unplayable: true, text: `Deploys itself each fight. After turn 1, the first enemy machine to enter or advance takes ${R.mineDamage}. One use.` }),
  ROT: c({ id: "ROT", name: "Contaminated Seal", cost: 0, target: "none", cats: ["Nightmare"], rarity: "special", unplayable: true, text: "Unplayable. Contamination clogs the rig until Decon." }),

  BUILDER: c({ id: "BUILDER", name: "Half-Awake Builder Drone", cost: 0, scrap: 2, target: "none", cats: ["Machine Ally"], rarity: "common", deploys: "builder", text: `4 HP / 1. Every ${R.builderInterval}nd turn: repairs ${R.builderPatch} or sorts ${R.builderSort} Scrap. Leaves 1 Scrap when destroyed.` }),
  LEECH: c({ id: "LEECH", name: "Salvage Leech", cost: 0, scrap: 1, target: "enemyMech", cats: ["Attachment"], rarity: "uncommon", tech: true, text: `Attach to an enemy machine. Each turn it takes ${R.leechThreshold}+ damage: +1 Scrap (max ${R.leechMax}). 2nd pull strips 1 Armor.` }),
  RETRACE: c({ id: "RETRACE", name: "Retrace", cost: 1, target: "none", cats: ["Utility"], rarity: "rare", exhaust: true, text: "Draw 1. Gain a Return: between rooms, go back through a hall you passed by." }),
  OLDROUTE: c({ id: "OLDROUTE", name: "Survey of the Old Route", cost: 2, target: "none", cats: ["Utility"], rarity: "rare", exhaust: true, text: "Gain 2 Returns: between rooms, go back through halls you passed by." }),
  HALLWAY: c({ id: "HALLWAY", name: "Wrong Hallway", cost: 0, target: "none", cats: ["Encounter Modifier"], rarity: "rare", once: true, text: "After this fight the exit is wrong. Extra choices, extra danger, extra salvage." }),
  BULKHEAD: c({ id: "BULKHEAD", name: "Emergency Bulkhead", cost: 0, scrap: 2, target: "friend", cats: ["Structure"], rarity: "common", deploys: "bulkhead", text: `6 HP cover for one ally. Collapse it to prevent ${R.collapsePrevent} damage to every ally this turn.` }),
  BEACON: c({ id: "BEACON", name: "Threat Beacon", cost: 0, target: "none", cats: ["Structure", "Utility"], rarity: "uncommon", deploys: "beacon", exhaust: true, text: `+${R.beaconScrap} Scrap, +${R.beaconThreat} Threat. 5 HP decoy: enemies attack it first. One use.` }),
  SERVO: c({ id: "SERVO", name: "Captured Servo Limb", cost: 0, scrap: 1, target: "none", cats: ["Equipment"], rarity: "uncommon", text: `Equip: first melee card each turn +${R.servoBonus}. At Madness ${R.highMadness}+ it may swing again at anything.` }),
  CELL: c({ id: "CELL", name: "Cold Reactor Cell", cost: 0, target: "none", cats: ["Equipment"], rarity: "rare", text: `Equip: ${R.cellCharges} Charges. A Charge pays 1 Energy of a Tech ability. The last one may burst.` }),
  POSSUM: c({ id: "POSSUM", name: "Machine Possum", cost: 0, scrap: 1, target: "none", cats: ["Machine Ally"], rarity: "common", deploys: "possum", text: `3 HP / 0. Plays dead after one hit. Each enemy death: +1 Scrap at room end (max ${R.possumCap}).` }),
  GUNNEST: c({ id: "GUNNEST", name: "Floor-Crawler Gun Nest", cost: 0, scrap: 2, target: "none", cats: ["Structure"], rarity: "uncommon", deploys: "gunnest", text: `5 HP / 2. Crawls to the nearest enemy and clamps on for +${R.nestClampBonus}. Lasts the fight.` }),
  REDMOUTH: c({ id: "REDMOUTH", name: "Red-Mouth Ammunition", cost: 0, target: "none", cats: ["Nightmare", "Consumable"], rarity: "uncommon", text: `Load: your next firearm card this turn +${R.redmouthBonus}, +1 Madness. ${R.redmouthRounds} rounds. At Madness ${R.highMadness}+ it may pick its own target.` }),
  FOAM: c({ id: "FOAM", name: "Maintenance Foam", cost: 1, target: "foam", cats: ["Utility"], rarity: "common", tech: true, text: `Ally machine: untargetable and idle for a turn, then heal ${R.foamHeal}. Enemy: disabled for a turn.` }),
  REFLEX: c({ id: "REFLEX", name: "Dead Pilot's Reflex", cost: 0, target: "none", cats: ["Reaction", "Nightmare"], rarity: "uncommon", text: "Arm it. When an allied machine is destroyed, Jubey strikes for its attack. +1 Madness." }),

  SHEPHERD: c({ id: "SHEPHERD", name: "Scrap Shepherd", cost: 0, scrap: 2, target: "none", cats: ["Machine Ally"], rarity: "common", deploys: "shepherd", text: `4 HP / 0. Hauls one wreck a turn, no Threat. Every ${R.shepherdPair} wrecks: +${R.shepherdPayout} Scrap.` }),
  WALKER: c({ id: "WALKER", name: "Ceiling Walker", cost: 0, scrap: 2, target: "none", cats: ["Machine Ally"], rarity: "uncommon", deploys: "walker", text: `3 HP / 2. Overhead: melee can't reach it. Hunts the weakest enemy. Falls for ${R.walkerFall} when destroyed.` }),
  JACK: c({ id: "JACK", name: "Panic Jack", cost: 0, scrap: 2, target: "none", cats: ["Machine Ally"], rarity: "uncommon", deploys: "jack", text: `5 HP / 1. Guards one ally: once a fight it takes the hit and counters for ${R.jackCounter}.` }),
  WARFRAME: c({ id: "WARFRAME", name: "Unfinished Warframe", cost: 0, scrap: 3, target: "none", cats: ["Machine Ally"], rarity: "rare", deploys: "warframe", text: `8 HP / 3. Inert until ${R.warframeNeed} startup points: 1 per turn, 1 per Builder job. Damaged startups can go wrong.` }),
  BADGE: c({ id: "BADGE", name: "Faulty Access Badge", cost: 1, target: "none", cats: ["Utility"], rarity: "common", tech: true, text: `Drones hold fire for ${R.badgeTurns} turns. Then a check: ${Math.round(R.badgeFlag * 100)}% flagged, +1 Threat. Opens doors in events.` }),
  COFFIN: c({ id: "COFFIN", name: "Sealant Coffin", cost: 1, target: "machine", cats: ["Utility"], rarity: "common", tech: true, text: `Seal a machine: it skips ${R.coffinActions} actions, then heals ${R.coffinHeal}. Works on enemies. They heal too.` }),
  RECORDER: c({ id: "RECORDER", name: "Black-Box Recorder", cost: 0, target: "none", cats: ["Reaction", "Nightmare"], rarity: "uncommon", text: `Arm it. When an allied machine is destroyed: pay ${R.recorderScrap} Scrap, draw ${R.recorderDraw}, +1 Madness. Once a fight.` }),
  HAND: c({ id: "HAND", name: "Manual Override Hand", cost: 0, scrap: 2, target: "none", cats: ["Equipment", "Nightmare"], rarity: "rare", text: "Equip: once a fight, cancel an allied machine's malfunction and take control. It takes 1 damage." }),

  CLAMPJAW: c({ id: "CLAMPJAW", name: "Clampjaw Drone", cost: 0, scrap: 2, target: "none", cats: ["Machine Ally"], rarity: "common", deploys: "clampjaw", text: `4 HP / 0. Order it to apprehend a machine at ${R.captureHp} HP or less, or a disabled one: grapple, then lock. Holds ONE captive.` }),
  LOCKBANDS: c({ id: "LOCKBANDS", name: "Industrial Lockbands", cost: 0, scrap: 1, target: "band", cats: ["Utility", "Equipment"], rarity: "common", text: `Band a disabled, grappled or secured machine: +${R.bandIntegrity} restraint. Finishes a grapple. Max ${R.maxBands} per captive.` }),
  WEDGE: c({ id: "WEDGE", name: "Cockpit Wedge", cost: 0, scrap: 1, target: "cockpit", cats: ["Attachment"], rarity: "uncommon", text: `Jam a piloted mech's cockpit for ${R.wedgeTurns} turns: no ejection. Radio, weapons and reactors are untouched. A trapped pilot can die in there.` }),
  POD: c({ id: "POD", name: "Mobile Containment Pod", cost: 0, scrap: 3, target: "none", cats: ["Structure"], rarity: "rare", deploys: "pod", text: `7 HP. Holds ONE secured pilot, capsule, Drone or small machine. 1 Energy every ${R.podUpkeepTurns} occupied turns. Travels with you.` }),
  // ---- v1.5: the MT set. Mechanica Tactical's mechs and their weapons, played for their dramatic moments
  // rather than converted stat for stat. Card names are MT's own where MT has one; every number is in RULES (TENTATIVE).
  MT_CANNON: c({ id: "MT_CANNON", name: "Heavy Calibre Cannon", cost: 2, target: "enemy", cats: ["Attack"], rarity: "common", firearm: true, set: "MT", frame: "MF-01", text: `${R.mtCannonDmg} damage, ignores ${R.mtCannonPierce} armor. A hit of ${R.mtCannonSever}+ blows its weapon off: no shot this turn.` }),
  MT_ROCKET: c({ id: "MT_ROCKET", name: "Single-Shot Rocket", cost: 1, target: "enemy", cats: ["Attack"], rarity: "uncommon", firearm: true, set: "MT", frame: "MF-01", text: `${R.mtRocketDmg} damage, ${R.mtRocketSplash} to each neighbour. Danger close: ${R.mtRocketBackblast} to Jubey within a column. Then the tube is empty.` }),
  MT_TUBE: c({ id: "MT_TUBE", name: "Empty Rocket Tube", cost: 1, target: "none", cats: ["Utility"], rarity: "special", set: "MT", frame: "MF-01", text: "Spend the turn reloading: the Single-Shot Rocket goes on top of your draw pile. Reloaded free between rooms." }),
  MT_GRIP: c({ id: "MT_GRIP", name: "Electro Grip", cost: 1, target: "reach", cats: ["Attack"], rarity: "common", melee: true, set: "MT", frame: "MF-01", text: `Reach 1 column. ${R.mtGripDmg} damage and grip it: it cannot walk and can only shoot Jubey. Adds Full Discharge this turn.` }),
  MT_DISCHARGE: c({ id: "MT_DISCHARGE", name: "Full Discharge", cost: 0, target: "gripped", cats: ["Attack"], rarity: "special", set: "MT", frame: "MF-01", text: `Unload the battery into the gripped machine: ${R.mtDischargeDmg} damage and stun. ${R.mtDischargeDrain} less Energy next turn.` }),
  MT_BARREL: c({ id: "MT_BARREL", name: "Barrel Fill", cost: 1, target: "gunned", cats: ["Utility"], rarity: "common", tech: true, set: "MT", frame: "MF-01 foam pod", text: `Pack its barrel with hard foam. Its next shot bursts inside it: ×${R.mtBarrelMult} the shot to itself, and the weapon is wrecked.` }),
  MT_DISABLER: c({ id: "MT_DISABLER", name: "Disabler Grenades", cost: 1, target: "none", cats: ["Attack"], rarity: "common", set: "MT", frame: "MF-01 side launchers", text: `${R.mtDisablerShots} grenades at random enemies: ${R.mtDisablerDmg} damage and a part knocked out each. A legs hit pins it: no walking, and it counts as disabled.` }),
  MT_BURST: c({ id: "MT_BURST", name: "Three-Round Burst", cost: 1, target: "enemy", cats: ["Attack"], rarity: "common", firearm: true, set: "MT", frame: "MF-20 Heavy", text: `Rounds of ${R.mtBurst.join(", ")} damage, each less sure to land (${R.mtBurstHit.map((h) => Math.round(h * 100) + "%").join(", ")}). If it drops, the rest walk to the nearest enemy.` }),
  MT_PLUME: c({ id: "MT_PLUME", name: "Foam Plume", cost: 2, target: "enemy", cats: ["Utility"], rarity: "uncommon", tech: true, set: "MT", frame: "MF-20 Heavy", text: `Foam it, and each enemy beside it ${Math.round(R.mtPlumeSpread * 100)}% of the time. ${Math.round(R.mtPlumeDouble * 100)}%: one takes a double coat and is stunned too.` }),
  MT_RACK: c({ id: "MT_RACK", name: "Full Rack", cost: 3, target: "enemy", cats: ["Attack"], rarity: "rare", firearm: true, set: "MT", frame: "Blue Army launcher", text: `${R.mtRackHeCount} HE missiles at it (${R.mtRackHe} each, armor per missile), then ${R.mtRackSubs} sub-missiles at random enemies: ${R.mtRackSubDmg} damage and burn, stun, blind or foam.` }),
  MT_NAILS: c({ id: "MT_NAILS", name: "Nail Feet", cost: 1, target: "none", cats: ["Defense"], rarity: "uncommon", set: "MT", frame: "Blue Army launcher", text: `Jubey embeds like an installation: +${R.mtNailsArmor} armor and your attacks +${R.mtNailsBonus} until your next turn. No shifting until then.` }),
  MT_DISARM: c({ id: "MT_DISARM", name: "Disarm", cost: 1, target: "reach", cats: ["Utility"], rarity: "uncommon", set: "MT", frame: "D-05 Dextrus", text: `Reach 1 column. Wrench the gun out of its hands: no shot this turn, weapon damaged. Its gun is yours this turn: Borrowed Gun.` }),
  MT_BORROWED: c({ id: "MT_BORROWED", name: "Borrowed Gun", cost: 0, target: "enemy", cats: ["Attack"], rarity: "special", firearm: true, set: "MT", frame: "D-05 Dextrus", text: `One shot with the gun you took: its owner's damage +${R.mtDisarmBonus}. Then you drop it.` }),
  MT_CHAINSAW: c({ id: "MT_CHAINSAW", name: "Chainsaw Pod", cost: 1, target: "reach", cats: ["Attack"], rarity: "common", melee: true, set: "MT", frame: "A-01 Ares", text: `Reach 1 column. ${R.mtSawBase} damage, +${R.mtSawRev} for every Chainsaw already run this fight. Bite ${R.mtSawTear} on tears a part off.` }),
  MT_COVER: c({ id: "MT_COVER", name: "Cover Step", cost: 1, target: "none", cats: ["Defense"], rarity: "common", set: "MT", frame: "Banneret", text: `Plant the shield plate: Block ${R.mtCoverBlock}, and this turn every shot at an ally beside Jubey hits the plate instead.` }),
  MT_COMMIT: c({ id: "MT_COMMIT", name: "Double Commit", cost: 0, target: "none", cats: ["Utility"], rarity: "uncommon", set: "MT", frame: "Redline Banneret", text: `Your next Attack this turn hits ×${R.mtCommitMult}. Jubey is left unsteady: +${R.mtUnsteady} damage from every hit until your next turn.` }),
  MT_BLITZ: c({ id: "MT_BLITZ", name: "Speed Blitz", cost: 1, target: "none", cats: ["Utility"], rarity: "common", set: "MT", frame: "LF-02 Jackrabbit", text: `${R.mtBlitzShifts} free shifts this turn, and shots at Jubey land ${Math.round(R.mtBlitzEvade * 100)}% less often until your next turn. Draw 1.` }),
  MT_TRIANG: c({ id: "MT_TRIANG", name: "Triangulate", cost: 1, target: "enemy", cats: ["Utility"], rarity: "uncommon", set: "MT", frame: "LF-07 Parallax", text: `Fix it from two angles: through your next turn, your cards deal +${R.mtTriangBonus} to it and its cover stops nothing. Draw 1.` }),
  MT_WATCH: c({ id: "MT_WATCH", name: "High Watch", cost: 1, target: "column", cats: ["Attack"], rarity: "uncommon", firearm: true, set: "MT", frame: "Stayfast", text: `Watch a column. The first enemy that acts there or walks into it this enemy turn takes ${R.mtWatchDmg} first. Killed, it never acts.` }),
  MT_MAGNET: c({ id: "MT_MAGNET", name: "Wall Magnet", cost: 1, target: "column", cats: ["Utility"], rarity: "uncommon", set: "MT", frame: "MT mech item", text: `Plant it on a column: the nearest enemy machine is dragged into it and pinned there ${R.mtMagnetPin} turns. Drag it under a press or into a watch.` }),
  MT_WING: c({ id: "MT_WING", name: "MF-01 on Contract", cost: 1, scrap: 3, target: "none", cats: ["Machine Ally"], rarity: "rare", deploys: "mf01", set: "MT", frame: "MF-01", text: `6 HP / 1 armor. A contract pilot opens with the single-shot rocket (${R.mtWingRocket}, ${R.mtWingSplash} splash), then the heavy calibre cannon (3) each turn.` }),
  MEMTAP: c({ id: "MEMTAP", name: "Memory Tap", cost: 1, target: "tap", cats: ["Utility"], rarity: "uncommon", tech: true, text: "Read a secured or contained machine's records: a hazard scan, a weakness, or a cache trace. Once per captive. Records can be corrupt." }),
};

export const STARTING_DECK: CardId[] = [
  "GUN", "GUN", "GUN", "GUN",
  "CRANE", "CRANE",
  "BRACE", "BRACE", "BRACE",
  "PATCH",
];

/** Reward pool: every card with a rarity of common, uncommon or rare. */
export const REWARD_POOL: CardId[] = (Object.keys(CARDS) as CardId[]).filter((id) =>
  ["common", "uncommon", "rare"].includes(CARDS[id].rarity),
);
export const RARITY_WEIGHT: Record<Rarity, number> = { starter: 0, common: 6, uncommon: 3, rare: 1, special: 0 };
/** v1.5: how often a card is offered: its rarity, times RULES.mtWeight for the MT set. 0 keeps it out of every offer. */
export function offerWeight(id: CardId): number {
  return RARITY_WEIGHT[CARDS[id].rarity] * (CARDS[id].set === "MT" ? RULES.mtWeight : 1);
}
/** Cards that can be offered at all (rewards, guardian lockers, event finds). */
export function offerable(id: CardId): boolean {
  return offerWeight(id) > 0;
}

export const LOOTBOX_POOL: CardId[] = ["FUEL", "FUEL", "FLARE", "FOAM", "QUIET", "HOOK"];

// ---------- Variants (Tech Stop specializations, one per card instance) ----------

export interface VariantDef {
  id: string;
  card: CardId;
  name: string;
  text: string;
}

export const VARIANTS: VariantDef[] = [
  { id: "awake", card: "BUILDER", name: "Fully Awake Drone", text: "You choose Patch Job or Scrap Sorting each time." },
  { id: "scavenger", card: "BUILDER", name: "Scavenger Drone", text: `Sorts ${R.scavengerSort} Scrap. Cannot repair. No Emergency Repair.` },
  { id: "overworked", card: "BUILDER", name: "Overworked Drone", text: `Works every turn. Loses 1 HP after every ${R.overworkedEvery}rd job.` },
  { id: "possessed", card: "BUILDER", name: "Possessed Builder", text: `Repairs ${R.possessedPatch}. ${Math.round(R.possessedWrong * 100)}% it repairs an enemy instead.` },
  { id: "blood", card: "LEECH", name: "Blood-Scrap Leech", text: "Each pull also deals 1 damage to the host." },
  { id: "symbiotic", card: "LEECH", name: "Symbiotic Leech", text: `Attach to an allied machine. Each real repair it gets: +1 Scrap (max ${R.symbioticMax} a fight).` },
  { id: "queen", card: "LEECH", name: "Queen Salvager", text: "When the host dies, spawns one temporary Leech on another enemy." },
];

export function cardName(id: CardId, variant?: string): string {
  const v = variant && VARIANTS.find((x) => x.id === variant && x.card === id);
  return v ? v.name : CARDS[id].name;
}
export function cardText(id: CardId, variant?: string): string {
  const v = variant && VARIANTS.find((x) => x.id === variant && x.card === id);
  return v ? `${CARDS[id].text} ${v.text}` : CARDS[id].text;
}

export const ENERGY_UP = [
  { from: 1, to: 2, scrap: 3, rs: 0 },
  { from: 2, to: 3, scrap: 6, rs: 1 },
  { from: 3, to: 4, scrap: 9, rs: 2 },
];

export const HP_UP = [
  { rank: 1, scrap: 2 },
  { rank: 2, scrap: 4 },
  { rank: 3, scrap: 6 },
];

// ---------- Flavor lines (inexpensive "animation": a mood word on the token + a log line) ----------

export const BUILDER_MOODS = [
  "welds the same plate again",
  "drags an oversized panel",
  "unfolds three small arms",
  "sorts scrap into neat piles",
  "does a small victory wiggle",
];
export const LEECH_RADIO = [
  "“Something's cutting into my chassis!”",
  "“Maintenance, get this thing OFF!”",
  "“It's inside the armor plating!”",
  "“Forget the damage! Pull it out!”",
];
export const RECORDER_LINES = [
  "UNIT LOSS CONFIRMED.",
  "FINAL ACTION UNRECOVERABLE.",
  "REPLAYING LAST COMMAND.",
  "OPERATOR NOT FOUND.",
  "RECORDING CONTAINS UNKNOWN VOICE.",
];
export const OVERRIDE_LINES = [
  "hesitates before taking the command",
  "prints a diagnostic nobody asked for",
  "shows a recognition prompt, then clears it",
];
export const DAMAGE_NOTES = ["missing armor", "broken weapon mounts", "damaged sensors", "a failing power system"];
