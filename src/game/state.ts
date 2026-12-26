import { newNm, type NmState } from "./nightmare";
import { newLevelState, type LevelState } from "./levels";
import type { CustodyItem } from "./capture";
import type { LoadoutPick, RunMeta, ServiceRecord } from "./record";
import { RULES, type CardId, type ChoiceId, type Phase, type Side, type UnitKind } from "./data";

export const SAVE_VERSION = 11;

export interface Leech {
  cardUid?: string; // absent for temporary leeches
  variant?: string;
  count: number;
  stripped: boolean;
  firedTurn: boolean;
  temp?: boolean;
}

/** What an enemy has decided to do this turn. Rolled at the start of the player's turn so it can be shown. */
export interface Plan {
  type:
    | "attack" | "missile" | "purge" | "tear" | "removeLeech" | "scavenge" | "jam" | "shake" | "break" | "hold" | "disabled"
    | "approach" | "rush" | "eject" | "recover" | "command" | "mark" | "struggle" | "flee" | "detonate" | "reload" | "reassemble" | "shell" | "chase"
    // v1.6: a wreck giant's move for this enemy turn (its body carries it; the other parts hold)
    | "giant";
  targetUid?: string;
  dmg?: number;
  note?: string;
  /** A Laser Sight is painting the target. Shown even before the sight is identified. */
  laser?: boolean;
  /** Mortar: the column the shell will land in. */
  col?: number;
  /** v1.0: the column it walks to before it acts. */
  move?: number;
}

export interface Unit {
  uid: string;
  kind: UnitKind;
  side: Side;
  slot: number;
  hp: number;
  maxHp: number;
  atk: number;
  /** Deducts this much from every instance of damage taken. */
  armor: number;
  lock: number;
  missiles: number;
  burn: number;
  stunned: number;
  crazy: boolean;
  dmgTurn: number;

  cardUid?: string; // the card this unit was deployed from
  variant?: string;
  temp?: boolean; // gone when the fight ends
  roomsLeft?: number; // temporary ally: fights remaining
  away?: number; // fights until it returns
  mood?: string;
  note?: string;
  plan?: Plan;
  accMod?: number;
  weak?: boolean; // armor stripped: takes +1
  leech?: Leech;
  foam?: boolean;
  sealed?: number;
  ward?: number;
  pacified?: number;
  malf?: "wrongRepair" | "uncontrolled" | "hostile";
  overrideDmg?: boolean;
  acted?: boolean; // skips its autonomous action this turn

  // builder
  timer?: number;
  jobs?: number;
  sorted?: number;
  emergencyUsed?: boolean;
  remember?: string;
  order?: "patch" | "sort" | "commission";
  jammed?: boolean;
  // possum / shepherd
  shutdown?: boolean;
  carried?: number;
  carriedIds?: string[];
  secured?: boolean;
  hold?: boolean;
  feed?: boolean;
  // walker
  elevated?: boolean;
  scouting?: boolean;
  // jack
  protect?: string;
  intercepted?: boolean;
  rage?: boolean;
  grudge?: string;
  // warframe
  inert?: boolean;
  progress?: number;
  paused?: boolean;
  abortPaid?: boolean;
  emergUsed?: boolean;
  fed?: boolean;
  // bulkhead / gun nest
  guards?: string;
  clamp?: string;

  // melee closing: 0 Distant, 1 Closing, 2 Engaged
  prox?: number;
  // ejectable cockpit
  pilot?: string; // stable pilot id; absent once the pilot has left
  ejecting?: boolean; // preparing to eject: launches on its next action
  wedge?: number; // turns of Cockpit Wedge left
  refused?: boolean; // Kilnheart has already ignored one eject order
  replacement?: boolean; // a substitute frame
  // Kilnheart reactor: 0 Stable, 1 Heated, 2 Critical
  heat?: number;
  fuse?: number; // turns to detonation once Critical
  // escape capsule
  exitIn?: number;
  flying?: boolean;
  towed?: boolean;
  role?: string; // which chassis a capsule came from
  guardBy?: string; // Latchback covering this unit this turn
  regen?: number;
  // capture
  cap?: Restraint;
  // clampjaw
  apprehend?: string; // ordered target
  holding?: string; // captive id carried between fights
  // v0.7
  partsDown?: string[]; // knocked-out parts: sensors, weapon, actuator
  moved?: boolean; // shifted a column this turn
  restrainTried?: number; // turn of the last restraint attempt on this capsule
  // brief 7
  nmEffect?: string; // the scheduled Nightmare consequence this unit is
  sudden?: boolean; // Dead Frame: may lurch all the way in once
  suddenUsed?: boolean;
  repaired?: boolean; // Dead Frame: has used its one Reassemble
  strikes?: number; // CASKET-13: blows landed, for its every-third splash
  rampage?: boolean; // CASKET-13: lashes out once at the next fight start
  ambushed?: boolean;
  elite?: string; // v1.0: a level guardian's title
  champ?: ChampKind; // v1.8: an elite pack mech, with one twist
  spotted?: number; // v0.9: a Scout Mech has spotted this unit until the end of this turn's enemy phase
  // enemy equipment and magazine
  gear?: EnemyGear[];
  gearRolled?: boolean;
  ammo?: number;
  shots?: number; // shots since the last reload
  // escape pods
  occupant?: "unresolved" | "empty";
  reserved?: string; // the pilot id an anonymous pod's occupant will get, if anyone is inside
  stalkerId?: string;
  /** v1.3: a restrained high-value frame counting down to blowing its own core. */
  scramFuse?: number;
  scramDefused?: boolean;
  /** v1.3: its cockpit records were read by a Memory Tap: no transponder left to ping. */
  scrubbed?: boolean;
  /** v1.3 friendly frames: bolted-on salvaged enemy modules. */
  hardpoints?: string[];
  /** v1.3: one fault switched off for the next fight. */
  juryRigged?: string;
  /** v1.3: towed from a guardian or stalker: something will come looking for its core. */
  retrievalTag?: boolean;
  /** v1.3: armor before hardpoints. */
  baseArmor?: number;
  /** v1.3: the enemy it was towed from. */
  towedFrom?: UnitKind;
  /** v1.3: a bolted missile pod's cooldown, and whether the extended magazine's first shot is spent. */
  podCd?: number;
  extmagUsed?: boolean;
  // ---- v1.5: the MT card set ----
  /** Held by Jubey's Electro Grip through this turn number. */
  grip?: number;
  /** Barrel Fill: its next shot bursts inside it. */
  plugged?: boolean;
  /** Its weapon was blown off or wrenched away: no shot on this turn number. */
  noShot?: number;
  /** Enemy turns left that it cannot walk (Wall Magnet, a Disabler legs hit). Counts as disabled. */
  pinned?: number;
  /** Triangulated through this turn number: your cards deal more and its cover stops nothing. */
  marked?: number;
  /** The contract MF-01 has fired its one rocket. */
  rocketFired?: boolean;
  /** v1.6: a part of a wreck giant (a Nightmare card): which giant, and which part. */
  giant?: GiantKind;
  gpart?: GiantPart;
  // frame
  chassis?: string;
  faults?: string[];
  bolting?: boolean;
  // pod
  powerOff?: boolean;
  occupied?: number; // occupied turns since the last upkeep
  podIntegrity?: number;
}

export interface Restraint {
  state: "securing" | "secured";
  integrity: number; // 0-100
  bands: number;
  by?: string; // the Clampjaw holding it
}

/** A captive carried between fights by exactly one holder. */
export interface Captive {
  id: string;
  kind: UnitKind;
  /** Set when the captive is a person: the pilot id. */
  pilot?: string;
  label: string;
  holder: string; // uid of the Clampjaw or Pod
  bands: number;
  tapped: boolean;
  hp: number;
}

export type PilotStatus = "active" | "escaped" | "recovered" | "captured" | "dead" | "withdrawn" | "turned";

export interface Pilot {
  id: string;
  role: string;
  status: PilotStatus;
  /** Rooms until this pilot comes back in a replacement frame. */
  returnsIn?: number;
  /** The one replacement opportunity has been used. */
  replaced: boolean;
}

/** One persistent person. Same id across enemy, captive, runner, crew. */
export interface PilotRec {
  id: string;
  name: string;
  origin: string;
  role?: string; // R-8 chassis role
  level: number;
  xp: number;
  base: { mental: number; skill: number; endurance: number; observation: number };
  earned: { mental: number; skill: number; endurance: number; observation: number };
  /** Cockpit Part source key for a pilot who came out of an anonymous cockpit. */
  partsKey?: string;
  /** The stalker this pilot drives, if any. */
  stalker?: string;
  /** The mech this pilot came out of: they are qualified for its class. */
  eligible?: UnitKind;
  /** Rooms before they can take a frame (out of a pod hurt). */
  rest?: number;
  points: number;
  hp: number;
  madness: number; // 0-100
  recovering: number; // temporary pool that drains 2 per turn
  slots: (ItemInst | null)[]; // always 4 long
  slot4: boolean;
  loyalty: number; // 0-100
  custody: "free" | "captive" | "ally" | "fleeing" | "dead";
  spec: string;
  trait: string;
  assignment: string; // "" | "foot" | frame unit uid
  strain: number;
  injuredUntreated: boolean;
  agreed: "" | "kept" | "broken";
  talkedRoom: number;
  tightenedRoom: number;
  boltTurn?: number; // hidden: the turn this sortie's escape attempt comes
  away: number; // rooms until a separated pilot is found
  kills: number;
  sorties: number;
  history: string[];
}

export interface ItemInst {
  uid: string;
  id: string;
  charges?: number;
}

export type Pursuit = "dormant" | "active" | "disrupted" | "withdrawn" | "broken" | "commanderCaptured";

export interface Team {
  introduced: boolean;
  pursuit: Pursuit;
  pilots: Pilot[];
  episode: number; // next authored episode, 1-5
  nextAt: number; // room the next episode may run in
  pressure: number;
  leverage: number;
  networkCut: boolean;
  knowsPlayer: boolean;
  knownRoute: boolean;
  bishopExposed: boolean; // the Brawler was lured away
  podEscaped: boolean;
  talked: boolean; // Bishop's unprompted offer has been made
  truceUntil: number; // safe passage: no team activity before this room
  said: string[];
  ending: string;
}

export interface EnemyGear {
  uid: string;
  id: "missilepod" | "extmag" | "laser" | "reactiveplate" | "thermalbaffle";
  seen: boolean; // identified by Observation before it acted
  revealed: boolean; // identified, either way
  checked: boolean; // the encounter-start Observation roll has been made
  last: number; // turn it last fired (missile pod), so it cannot fire twice in one turn
  rechecked: boolean; // a scouting action has given it a second roll
  cd: number; // missile pod cooldown
}

/** An escape pod left on the field when the shooting stopped. */
export interface PodRec {
  id: string;
  origin: UnitKind; // the mech it came out of
  pilot?: string; // a known person, or the pilot generated when it was opened
  occupant: "named" | "unresolved" | "empty";
  outcome?: "cooperative" | "frightened" | "hostile" | "incapacitated" | "empty";
  hp: number;
  maxHp: number;
  srcKey: string; // Cockpit Part source shared with its wreck
  opened: boolean;
  subdued: boolean;
  helped: boolean;
  asked: boolean; // questioned
  tried: boolean; // asked to join
  failed?: string[]; // restraint items that already failed on this occupant
  resolved: boolean;
  secured: boolean; // was restrained on the field
}

export type StalkerState = "hunting" | "approaching" | "intercepting" | "engaged" | "defeated";

export interface Stalker {
  id: string;
  kind: UnitKind; // hunter | tracker | predator | nightmare
  level: number;
  rating: number;
  spawnedAt: number;
  state: StalkerState;
  distance: number; // rooms away
  door: "normal" | "risky" | ""; // where it waits when intercepting
  pilot?: string;
  gear: EnemyGear["id"][];
  seen: boolean;
  fought: boolean;
  refits: number;
  lastSnippet: number;
  frameDown: boolean; // its machine was destroyed in the current engagement
  misses: number; // times the player picked the other door
  reduction?: number;
  aftermath: boolean;
  /** v1.3: a Recovery Predator sent after a towed frame's core. Cleared when the core is scrapped. */
  homing?: string;
}

export interface Wreck {
  id: string;
  kind: UnitKind;
  side: Side;
  value: number;
  /** Awarded at room clear with no Threat (Builder Drone's Last Useful Act, spilled cargo). */
  free?: boolean;
  pile?: boolean;
  /** Cockpit Part source key, when it differs from the wreck id. */
  src?: string;
  /** An R-8 frame its pilot ejected from: intact enough to claim. */
  abandoned?: string; // chassis class
}

/** v1.5: what the MT set's cards leave on Jubey and the lanes, keyed by the turn they apply to. */
export interface MtState {
  saws: number; // Chainsaw Pods run this fight
  commit: number; // Double Commit: the next Attack on this turn hits harder
  unsteady: number; // Double Commit: Jubey takes more from each hit through this turn's enemy phase
  nails: number; // Nail Feet: embedded through this turn's enemy phase
  cover: number; // Cover Step: shots at allies beside Jubey hit the plate this turn
  blitz: number; // Speed Blitz: evasion through this turn's enemy phase
  blitzShifts: number; // free shifts left this turn
  watch: { col: number; turn: number } | null; // High Watch
  drain: number; // Energy the Electro Grip's discharge took from next turn
}

export interface CardInst {
  uid: string;
  id: CardId;
  variant?: string;
  rounds?: number;
  temp?: boolean; // removed when the fight ends
  up?: boolean; // v1.9: upgraded at a Tech Stop
  dmg?: number; // v1.5: a Borrowed Gun's damage, set when it is taken
  expires?: number; // room number after which a loaned card is removed
}

export interface EventState {
  id: string;
  /** Free-form, JSON-safe. Pre-rolled outcomes live here so reopening never rerolls. */
  data: Record<string, number | string | boolean | string[]>;
  lines: string[];
}

export interface GameState {
  v: number;
  seed: number;
  rng: number;
  phase: Phase;
  room: number;
  turn: number;
  log: string[];
  events: string[];
  lastAction: string;
  units: Unit[];
  wrecks: Wreck[];
  uidSeq: number;

  energy: number;
  energyCap: number;
  bonusEnergy: number;
  block: number;
  stripped: number;

  scrap: number;
  rs: number;
  cash: number;
  threat: number;
  madness: number;
  nightmare: number;
  contamination: number;
  hpUpRank: number;
  jubeyMax: number;

  deck: CardInst[];
  draw: CardInst[];
  hand: CardInst[];
  discard: CardInst[];
  /** Reaction cards armed for this fight. */
  armed: CardInst[];
  /** Auto-deploy cards (max RULES.adSlots). */
  loadoutAd: CardId[];
  minesArmed: number;

  equip: { servo: boolean; hand: boolean; cell: number };
  servoUsed: boolean;
  handUsed: boolean;
  reflexUsed: boolean;
  recorderUsed: boolean;
  redmouth: string | null; // uid of the loaded Red-Mouth card
  bonusDraw: number;
  overrides: number;
  symbioticPaid: number;
  possumPaid: number;
  pendingScrap: number; // Possum takings, paid at room clear

  ejected: { card: CardInst; count: number; stripped: boolean } | null;

  captives: Captive[];
  roster: PilotRec[];
  items: ItemInst[];
  parts: number;
  partsRolled: string[];
  shop: string[];
  nightmareFight: boolean;
  /** Tracked escapees who turn up running in the next fight. */
  pendingRunners: string[];
  pods: PodRec[];
  buddy: {
    status: "none" | "active" | "wrecked" | "reassembling";
    penalty: boolean;
    rebuilt: number;
    deaths: number;
    /** While reassembling: the room it rejoins at. */
    readyRoom?: number;
  };
  stalkers: Stalker[];
  pendingStalker: string | null;
  routeSnippets: string[];
  /** Results the player should see wherever they are next: dismissed with a tap. */
  notices: { title: string; lines: string[] }[];
  /** A costly second look for hidden enemy equipment, once per fight. */
  scanned: boolean;
  /** Brief 7: Nightmare Rooms and what they leave behind. */
  nm: NmState;
  /** v1.0: dungeon levels: guardian, hazard and rewards. */
  lvl: LevelState;
  /** v1.3: salvaged enemy modules waiting in the workshop. A loose one needs a re-weld. */
  frameGear: { uid: string; id: EnemyGear["id"]; damaged?: boolean }[];
  /** v1.3: capture hardware bought at Tech Stops. */
  rigUpgrades: string[];
  /** v1.3: the one rig upgrade on offer at this Tech Stop. */
  rigOffer: string | null;
  /** v1.3: the room whose Tech Stop has used its jury-rig. */
  juryRigRoom: number;
  /** v1.3: Energy owed by towing, taken from the next fight's first turn. */
  towDebt: number;
  /** v1.5: the MT set's turn-scoped effects on Jubey. Reset every fight; absent in older saves. */
  mt?: MtState;
  /** v1.5: the card resolving right now (set and cleared inside one action). */
  cardInPlay?: CardId;
  /** v1.6: counts card plays, so one card cannot reach a giant's body twice by two ways in. */
  playSeq?: number;
  /** v1.6: the wreck giant in this fight. Absent in older saves and in every other fight. */
  giant?: GiantState;
  /** v1.6: the giants met this run; each comes once. */
  giantsSeen?: GiantKind[];
  /** v1.6: RA-RE's dragon tokens and his machine. Absent until the first token turns up. */
  dragon?: DragonState;
  /** v1.7: the dungeon map, one entry per room reached, oldest first. Absent in saves from before v1.7. */
  map?: MapRoom[];
  /** v1.8: hazards waiting in this room's two halls, rolled when its route opens. Absent when neither has one. */
  halls?: { normal?: HallHazard; red?: HallHazard };
  /** v1.8: the hazard in the hall you are in. */
  hallHazard?: HallHazard;
  /** v1.8: visits to a missed hall, from cards. Items with charges add theirs. */
  returns?: number;
  /** v1.9: the upgrade on the card being played, if any. */
  cardUp?: "dmg" | "block" | "cost" | "draw";
  /** v1.9: this Tech Stop's bench has been used. */
  upStop?: boolean;
  /** v1.9: upgrades bought this run (each costs more). */
  upgrades?: number;
  /** v1.9: relics held for the rest of the run. */
  relics?: ("plate" | "capacitor" | "hook" | "damper" | "chip" | "kit" | "lining" | "fragment" | "mark")[];
  /** v1.9: the relic found in this room, shown at the reward. */
  relicNew?: "plate" | "capacitor" | "hook" | "damper" | "chip" | "kit" | "lining" | "fragment" | "mark";
  /** v1.8: you are back in a hall you passed by. The room's own choice waits for you after. */
  revisit?: { room: number; risky: boolean };
  /** Pilots alive inside wedged wrecks, waiting for someone to cut them out. */
  pinned: { pilot: string; role: UnitKind }[];
  /** Restrained enemies to deal with now that the fight is over. */
  custody: CustodyItem[];
  /** A Memory Tap waiting for its three-way choice. Holds the source id. */
  tap: string | null;
  intel: { weak: boolean; cache: number; questionable: boolean };
  team: Team;
  /** R-8 mechs joining this room's fight. */
  pendingTeam: { kind: UnitKind; pilot: string; replacement?: boolean }[];
  /** This round's team order, shown to the player. */
  teamOrder: string | null;
  teamMark: boolean;
  teamScouted: boolean;
  interceptBishop: boolean;
  teamEpisode: number;
  podStart: string;
  badge: { turns: number; flagged: boolean; hostile: boolean };

  ownsRocket: boolean;
  rocketAmmo: number;
  rocketFindChance: number;

  salvagedThisTurn: boolean;
  salvagedThisRoom: boolean;
  pathRisky: boolean;
  extraCrazy: number;
  extraNightmare: number;
  pendingInfested: number;
  accModEnemy: number;
  queue: UnitKind[];
  /** Extra enemies an event has added to the next fight. */
  pendingSpawn: UnitKind[];
  patientRepairable: boolean;
  /** The next room's base pack, rolled on arrival so it can be scouted. */
  nextPack: UnitKind[];
  metScared: boolean;
  rewardShown: CardId[];

  // room and anomaly flow
  hallStage: number;
  hallwayArmed: boolean;
  hallwayDone: boolean;
  extension: boolean;
  navFlag: boolean;
  lastKilled: UnitKind | null;
  seen: { droneRemembers: boolean; patient: boolean; yard: boolean; prisoner: boolean; mech?: boolean; cargo?: boolean; fleeing?: number };
  preCommission: boolean;
  revealNext: boolean;
  firstStrike: boolean; // player gets +1 Energy on turn 1 of the next fight
  enemyInitiative: boolean; // enemies act before turn 1 of the next fight
  event: EventState | null;
  choiceShown: ChoiceId[];

  best: number;
  /** v1.3.x tally; v1.4 adds custody (machines and pilots taken into custody). */
  tally: { kills: number; cards: number; salvaged: number; decons: number; custody?: number };
  /** v1.4: this run's id, so the service record counts it once. */
  runId?: string;
  /** v1.4: what this run keeps from the service record it was started with. */
  meta?: RunMeta;
  /** v1.4: the run was loaded from a run code. */
  fromCode?: boolean;
}

export type Action =
  | { type: "start"; seed?: number; runId?: string; record?: ServiceRecord }
  | { type: "loadout"; pick: LoadoutPick }
  | { type: "pickPath"; risky: boolean }
  | { type: "event"; option: string }
  | { type: "play"; uid: string; targetId?: string; slot?: number }
  | { type: "command"; uid: string; cmd: string; targetId?: string }
  | { type: "endTurn" }
  | { type: "salvage"; targetId: string }
  | { type: "leaveSalvage" }
  | { type: "pickReward"; id: CardId | "NONE" }
  | { type: "decon"; deeper: boolean }
  | { type: "buyEnergy" }
  | { type: "buyHp" }
  | { type: "patch" }
  | { type: "repair" }
  | { type: "removeCard"; uid: string }
  | { type: "specialize"; uid: string; variant: string }
  | { type: "unequip"; what: "servo" }
  | { type: "captive"; holder: string; what: "release" | "dismantle" }
  | { type: "pilot"; id: string; op: PilotOp; item?: string; slot?: number; stat?: string; target?: string }
  | { type: "buy"; index: number }
  | { type: "scan" }
  | { type: "dismiss" }
  | { type: "nm"; op: "vent" | "abandon" | "reorient" | "purge" }
  | { type: "workshop"; op: WorkshopOp; frame?: string; gear?: string; fault?: string; donor?: string; slot?: number; upgrade?: string }
  | { type: "nextRoom" }
  | { type: "spin" }
  | { type: "revisit"; room: number }
  | { type: "upgrade"; uid: string }
  | { type: "qa"; cmd: string; n?: number; s?: string };

export type WorkshopOp = "bolt" | "unbolt" | "overhaul" | "cannibalize" | "juryrig" | "rig" | "core";
export type PilotOp = "equip" | "unequip" | "unlock" | "stat" | "assign" | "talk" | "treat" | "agree" | "recruit" | "tighten";

export function newTeam(): Team {
  const roles = ["needleback", "latchback", "widow", "kilnheart", "bishop"];
  const ids = ["p-needle", "p-latch", "p-widow", "p-kiln", "p-bishop"];
  return {
    introduced: false,
    pursuit: "dormant",
    pilots: roles.map((role, i) => ({ id: ids[i], role, status: "active" as PilotStatus, replaced: false })),
    episode: 1,
    nextAt: RULES.teamFromRoom,
    pressure: 0,
    leverage: 0,
    networkCut: false,
    knowsPlayer: false,
    knownRoute: false,
    bishopExposed: false,
    podEscaped: false,
    talked: false,
    truceUntil: 0,
    said: [],
    ending: "",
  };
}

export function createGame(seed = 1): GameState {
  return {
    v: SAVE_VERSION,
    seed,
    rng: seed >>> 0 || 1,
    phase: "title",
    room: 0,
    turn: 0,
    log: ["MECHANICA DESCENT. White rig. Abandoned base. Decon is four rooms down."],
    events: [],
    lastAction: "",
    units: [],
    wrecks: [],
    uidSeq: 1,
    energy: RULES.startEnergy,
    energyCap: RULES.startEnergy,
    bonusEnergy: 0,
    block: 0,
    stripped: 0,
    scrap: 0,
    rs: 0,
    cash: 0,
    threat: 0,
    madness: 0,
    nightmare: 0,
    contamination: 0,
    hpUpRank: 0,
    jubeyMax: RULES.startHp,
    deck: [],
    draw: [],
    hand: [],
    discard: [],
    armed: [],
    loadoutAd: [],
    minesArmed: 0,
    equip: { servo: false, hand: false, cell: 0 },
    servoUsed: false,
    handUsed: false,
    reflexUsed: false,
    recorderUsed: false,
    redmouth: null,
    bonusDraw: 0,
    overrides: 0,
    symbioticPaid: 0,
    possumPaid: 0,
    pendingScrap: 0,
    ejected: null,
    captives: [],
    roster: [],
    items: [],
    parts: 0,
    partsRolled: [],
    shop: [],
    nightmareFight: false,
    pendingRunners: [],
    pods: [],
    buddy: { status: "none", penalty: false, rebuilt: 0, deaths: 0 },
    stalkers: [],
    pendingStalker: null,
    routeSnippets: [],
    notices: [],
    scanned: false,
    nm: newNm(),
    lvl: newLevelState(),
    frameGear: [],
    rigUpgrades: [],
    rigOffer: null,
    juryRigRoom: -1,
    towDebt: 0,
    pinned: [],
    custody: [],
    tap: null,
    intel: { weak: false, cache: 0, questionable: false },
    team: newTeam(),
    pendingTeam: [],
    teamOrder: null,
    teamMark: false,
    teamScouted: false,
    interceptBishop: false,
    teamEpisode: 0,
    podStart: "",
    badge: { turns: 0, flagged: false, hostile: false },
    ownsRocket: false,
    rocketAmmo: 0,
    rocketFindChance: RULES.rocketFindBase,
    salvagedThisTurn: false,
    salvagedThisRoom: false,
    pathRisky: false,
    extraCrazy: 0,
    extraNightmare: 0,
    pendingInfested: 0,
    accModEnemy: 0,
    queue: [],
    pendingSpawn: [],
    patientRepairable: false,
    nextPack: [],
    metScared: false,
    rewardShown: [],
    hallStage: 0,
    hallwayArmed: false,
    hallwayDone: false,
    extension: false,
    navFlag: false,
    lastKilled: null,
    seen: { droneRemembers: false, patient: false, yard: false, prisoner: false },
    preCommission: false,
    revealNext: false,
    firstStrike: false,
    enemyInitiative: false,
    event: null,
    choiceShown: [],
    best: 0,
    tally: { kills: 0, cards: 0, salvaged: 0, decons: 0 },
  };
}

// ---------- v1.6: wreck giants and RA-RE's machine ----------

export type GiantKind = "batterer" | "barger" | "deadstick";
export type GiantPart =
  | "gunL" | "gunR" | "eye" | "jaw" | "hull" | "heap" // the Batterer
  | "fore" | "hind" | "head" | "body" | "wreck" // the Barger
  | "wingL" | "wingR" | "chassisL" | "chassisR" | "fuse" | "deck"; // the plane creature
/** One move of a giant. Planned at the start of your turn, shown on your line, carried out on its turn. */
export type GiantMove =
  | "dig" | "club" | "core" | "rebuild" | "fall" | "crawl"
  | "chain" | "bite" | "feed" | "stomp" | "drop"
  | "stoop" | "sweep" | "blast" | "belly" | "drag"
  | "climb" // the plane creature turning and climbing to lift off again: nothing lands on you
  | "idle";
export interface GiantState {
  kind: GiantKind;
  /** This fight's giant, for its arrival scene. */
  id: string;
  move: GiantMove;
  /** Columns of your line the move lands on. */
  at: number[];
  /** The unit the chain or the bite is for. */
  target?: string;
  /** The turn the move was planned on (planning is done once a turn). */
  planned: number;
  lastMove?: GiantMove;
  /** Damage it took in your last turn, by who dealt it (the Batterer's eye goes to the worst). */
  hurt: Record<string, number>;
  down?: boolean;
  fell?: boolean;
  gone?: boolean;
  // the Batterer
  core?: "buried" | "open" | "taken" | "burst";
  coreCol?: number;
  dig?: number;
  flare?: number;
  heap?: number;
  starving?: boolean;
  // the Barger
  held?: string;
  eaten?: number;
  // the plane creature
  flew?: boolean;
  /** Turns it has acted, for the ones that keep a rhythm. */
  beat?: number;
  /** The card play that last reached its body, and which way in (straight, or through a burst chassis). */
  bodyPath?: { seq: number; via: "direct" | "chassis" };
}

export type SpinTier = "glint" | "pair" | "hoard" | "wake";
export interface SpinResult {
  tier: SpinTier;
  reels: string[];
  text: string;
  /** Which spin this was (1 for the first of the run). */
  n: number;
}
export interface DragonState {
  tokens: number;
  spins: number;
  found: number;
  last?: SpinResult;
}

/** v1.7: what the map says happened in the hall you took. */
export type MapNoteKind = "event" | "nm" | "fight" | "giant" | "riflemen" | "guardian";
export interface MapNote {
  k: MapNoteKind;
  /** What to call it: an event's title, a giant's name, the pack you fought. */
  t: string;
  /** How a giant or guardian fight ended. */
  x?: "fell" | "left" | "beaten";
}

/** v1.7: one room on the map. Both of its halls were offered; `took` is the one you went through. */
export interface MapRoom {
  room: number;
  level: number;
  guardian?: boolean;
  /** The hall taken. Missing while you are still choosing. */
  took?: "normal" | "red";
  /** The pack waiting behind both halls when you chose (a red hall adds to it). Kept so a later ability can send you back. */
  pack?: UnitKind[];
  notes?: MapNote[];
  /** What came after the room: a Tech Stop, or the Decon Bay's choice. */
  after?: "tech" | "deeper" | "clean";
  /** Jubey fell in this room. */
  fell?: boolean;
  /** v1.8: the hazards that were in each hall. */
  hz?: { normal?: HallHazard; red?: HallHazard };
  /** v1.8: you came back through the hall you passed by, and what happened then. */
  back?: { notes?: MapNote[]; fell?: boolean };
  /** v1.8: a Wrong Hallway's rooms off the hall you took, by title, in order. */
  wh?: string[];
}

/** v1.8: an elite pack mech's twist. Names are placeholders. */
export type ChampKind = "plated" | "ace" | "volatile" | "patched";
/** v1.8: a hazard one hall carries. press, fog and seep are the levels' own; dark and cache are halls' only. */
export type HallHazard = "press" | "fog" | "seep" | "dark" | "cache";
