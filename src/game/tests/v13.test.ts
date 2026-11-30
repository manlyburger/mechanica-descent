// v1.3: the capture and workshop refit loop. The brief's checklist first, then the rest of the loop.

import { describe, expect, it } from "vitest";
import { createGame, eventView, migrate, reduce, SAVE_VERSION, type GameState, type Unit } from "../engine";
import { applyBand, canApprehend, gatherCustody, podUpkeep, whyNotRestrainable, type CustodyItem } from "../capture";
import { commandsFor } from "../cards";
import { deal, living, spawn } from "../core";
import * as WS from "../workshop";
import { salvageGear, makeGear, prepEnemy } from "../gear";
import { RULES, ally, end, fight, foe, j, play, qa, run, said, withRules } from "./helpers";

const opt = (s: GameState, id: string) => eventView(s)?.options.find((o) => o.id === id);
const recruit = (s: GameState, spec: string, skill?: number) => {
  s = qa(s, "recruit", 80);
  const r = s.roster[s.roster.length - 1];
  r.spec = spec;
  if (skill !== undefined) {
    r.base.skill = skill;
    r.earned.skill = 0;
  }
  return s;
};
/** A Light Mech restrained and left alone, so the fight ends into custody. */
function custodyOf(kind = "light", setup: (u: Unit) => void = () => {}): GameState {
  let s = fight({ enemies: kind });
  const u = foe(s, kind);
  u.hp = Math.min(u.hp, 2);
  u.cap = { state: "secured", integrity: 100, bands: 2 };
  setup(u);
  s = end(s);
  return s;
}
function techStop(s: GameState): GameState {
  s.phase = "tech";
  s.event = null;
  return s;
}
const item = (over: Partial<CustodyItem> = {}, tow: Partial<NonNullable<CustodyItem["tow"]>> = {}): CustodyItem => ({
  id: "x1",
  kind: "light",
  person: false,
  label: "The Light Mech",
  bands: 1,
  hp: 2,
  tapped: false,
  ...over,
  tow: { chassis: "light", maxHp: 4, atk: 1, armor: 0, partsDown: [], gear: [], team: false, scrubbed: false, stalker: false, guardian: false, ...tow },
});

describe("v1.3 checklist: Heavy Tow Clamps", () => {
  it("a heavy mech is too heavy for field restraints until the clamps are bought", () => {
    const s = fight({ enemies: "lvl2" });
    const u = foe(s, "lvl2");
    u.hp = 3;
    expect(whyNotRestrainable(u, s)).toBe("too heavy for field restraints");
    expect(canApprehend(u, s)).toBe(false);
  });
  it("with clamps: at 3 HP or less, or stunned or foamed, it can be taken; healthy and active, it cannot", () => {
    const s = fight({ enemies: "lvl2", quiet: false });
    s.rigUpgrades = ["heavyclamps"];
    const u = foe(s, "lvl2");
    u.hp = 6;
    expect(canApprehend(u, s)).toBe(false);
    expect(whyNotRestrainable(u, s)).toContain("Heavy Tow Clamps");
    u.stunned = 1;
    expect(canApprehend(u, s)).toBe(true);
    u.stunned = 0;
    u.foam = true;
    expect(canApprehend(u, s)).toBe(true);
    u.foam = false;
    u.hp = 3;
    expect(canApprehend(u, s)).toBe(true);
  });
});

describe("v1.3 checklist: scram fuse", () => {
  // A second (stunned) enemy keeps the fight going: a lone restrained enemy ends it at once.
  const armed = (enemies = "lvl2", setup: (s: GameState, u: Unit) => void = () => {}) => {
    const s = fight({ enemies: enemies + ",zombie", hand: "MEMTAP,FOAM" });
    s.rigUpgrades = ["heavyclamps"];
    const u = foe(s, enemies);
    u.hp = 3;
    setup(s, u);
    applyBand(s, u);
    applyBand(s, u);
    u.cap!.integrity = 100;
    return { s, u };
  };
  it("restraining a Level 2, a stalker, a guardian or a Kilnheart arms a 2-turn fuse; a Light Mech does not", () => {
    expect(armed().u.scramFuse).toBe(RULES.scramFuse);
    expect(armed("light", (_s, u) => (u.stalkerId = "s1")).u.scramFuse).toBe(2);
    expect(armed("light", (_s, u) => (u.elite = "FOREMAN")).u.scramFuse).toBe(2);
    expect(armed("light").u.scramFuse).toBeUndefined();
    const k = armed("kilnheart");
    expect(k.u.scramFuse).toBe(2);
    expect(said(k.s, "SCRAM FUSE ARMED")).toBe(true);
  });
  it("left alone it blows after two enemy phases: 3 to everything within a column, and the chassis is gone", () => {
    let { s, u } = armed();
    foe(s, "zombie").slot = (j(s).slot + 3) % 6;
    u.slot = j(s).slot;
    const hp = j(s).hp;
    s = end(s);
    expect(foe(s, "lvl2")?.scramFuse).toBe(1);
    s = end(s);
    expect(said(s, "REACTOR SCRAM")).toBe(true);
    expect(living(s, "enemy").some((x) => x.kind === "lvl2")).toBe(false);
    expect(j(s).hp).toBe(hp - RULES.scramBlast);
  });
  it("Memory Tap overwrites it and scrubs the transponder", () => {
    let { s, u } = armed();
    s = play(s, "MEMTAP", u);
    expect(foe(s, "lvl2").scramFuse).toBeUndefined();
    expect(foe(s, "lvl2").scrubbed).toBe(true);
    s = end(s, 3);
    expect(living(s, "enemy").some((x) => x.kind === "lvl2")).toBe(true);
  });
  it("Maintenance Foam freezes it", () => {
    let { s, u } = armed();
    s = withRules({ foamResistHeavy: 0 }, () => play(s, "FOAM", u));
    expect(foe(s, "lvl2").scramFuse).toBeUndefined();
  });
  it("a Builder Drone beside it pulls the fuse at the start of your turn", () => {
    let { s, u } = armed();
    s = qa(s, "ally", undefined, "builder");
    ally(s, "builder").slot = u.slot;
    s = end(s);
    expect(foe(s, "lvl2").scramFuse).toBeUndefined();
    expect(said(s, "SCRAM DEFUSED (Builder Drone)")).toBe(true);
  });
  it("a Technician (or tech Skill 6+) can defuse it by hand for 1 Energy; nobody else can", () => {
    let { s, u } = armed();
    expect(commandsFor(s, u).find((c) => c.cmd === "defuse")?.enabled).toBe(false);
    s = recruit(s, "Technician");
    u = foe(s, "lvl2");
    expect(commandsFor(s, u).find((c) => c.cmd === "defuse")?.enabled).toBe(true);
    const en = s.energy;
    s = reduce(s, { type: "command", uid: u.uid, cmd: "defuse" });
    expect(foe(s, "lvl2").scramFuse).toBeUndefined();
    expect(s.energy).toBe(en - RULES.defuseEnergy);
    let t = armed().s;
    t = recruit(t, "Scout", 6);
    expect(commandsFor(t, foe(t, "lvl2")).find((c) => c.cmd === "defuse")?.enabled).toBe(true);
  });
});

describe("v1.3 checklist: custody choices", () => {
  it("a restrained Light Mech offers Tow, Precision Strip and Field Dismantle", () => {
    const s = custodyOf();
    expect(s.event?.id).toBe("custody");
    expect(opt(s, "tow")?.enabled).toBe(true);
    expect(opt(s, "pstrip")?.enabled).toBe(true);
    expect(opt(s, "dismantle")?.label).toBe("Field Dismantle");
  });
  it("with all 6 columns of your line full, Tow is disabled; Strip and Dismantle are not", () => {
    let s = fight({ enemies: "light" });
    for (let i = 0; i < 6; i++) if (!s.units.some((u) => u.side === "friendly" && u.slot === i)) spawn(s, "frame", "friendly", i, { chassis: "light", faults: [], hardpoints: [] });
    const u = foe(s, "light");
    u.hp = 2;
    u.cap = { state: "secured", integrity: 100, bands: 2 };
    s = end(s);
    expect(opt(s, "tow")?.enabled).toBe(false);
    expect(opt(s, "tow")?.detail).toBe("No open column on your line.");
    expect(opt(s, "pstrip")?.enabled).toBe(true);
    expect(opt(s, "dismantle")?.enabled).toBe(true);
  });
  it("Precision Strip keeps only intact modules: a Laser Sight on damaged sensors is ruined", () => {
    let s = custodyOf("light", (u) => {
      u.partsDown = ["sensors"];
      u.gear = [makeGear(fight(), "laser"), makeGear(fight(), "missilepod")];
    });
    const scrap = s.scrap;
    s = reduce(s, { type: "event", option: "pstrip" });
    expect(s.frameGear.map((g) => g.id)).toEqual(["missilepod"]);
    expect(s.scrap).toBe(scrap + 3);
    expect(said(s, "Laser Sight is ruined")).toBe(true);
  });
  it("Tow puts a frame on your line with the enemy's stats, its part damage as faults, its modules as hardpoints", () => {
    let s = custodyOf("light", (u) => {
      u.partsDown = ["actuator"];
      u.gear = [makeGear(fight(), "laser")];
    });
    s = reduce(s, { type: "event", option: "tow" });
    const f = s.units.find((u) => u.kind === "frame" && u.towedFrom === "light")!;
    expect(f).toBeTruthy();
    expect(f.chassis).toBe("light");
    expect(f.faults).toEqual(["movement"]);
    expect(f.hardpoints).toEqual(["laser"]);
    expect(f.maxHp).toBe(4);
    expect(f.hp).toBe(2);
    expect(s.towDebt).toBe(RULES.towEnergy);
  });
  it("the tow Energy comes out of the next fight's first turn, and is free with a Recovery or Technician", () => {
    let s = custodyOf();
    s = reduce(s, { type: "event", option: "tow" });
    s = qa(s, "fight", 0, "zombie");
    expect(s.towDebt).toBe(0);
    expect(said(s, "Towing cost you 1 Energy")).toBe(true);
    const free = recruit(custodyOf(), "Recovery");
    expect(opt(free, "tow")?.detail).toContain("Free");
  });
  it("Field Dismantle still pays its old value", () => {
    let s = custodyOf();
    const scrap = s.scrap;
    s = reduce(s, { type: "event", option: "dismantle" });
    expect(s.scrap).toBe(scrap + RULES.dismantle.medium);
  });
  it("machines with no frame to fly (a Drone) get no Tow or Strip", () => {
    const s = custodyOf("drone");
    expect(opt(s, "tow")).toBeUndefined();
    expect(opt(s, "pstrip")).toBeUndefined();
  });
  it("gatherCustody records tow details for a restrained mech", () => {
    const s = fight({ enemies: "gunner" });
    const u = foe(s, "gunner");
    u.cap = { state: "secured", integrity: 100, bands: 1 };
    const [c] = gatherCustody(s);
    expect(c.tow?.chassis).toBe("light");
    expect(c.tow?.maxHp).toBe(u.maxHp);
  });
});

describe("v1.3: what comes after you when you tow", () => {
  it("an unscrubbed R-8 chassis pings its section: +1 Threat, +1 pressure; scrubbed or isolated, it does not", () => {
    const s = fight();
    const th = s.threat;
    const pr = s.team.pressure;
    WS.towFrame(s, item({ kind: "needleback" }, { team: true }));
    expect(s.threat).toBe(th + 1);
    expect(s.team.pressure).toBe(pr + 1);
    expect(s.team.knowsPlayer).toBe(true);
    const t = fight();
    WS.towFrame(t, item({ kind: "needleback" }, { team: true, scrubbed: true }));
    expect(t.threat).toBe(th);
    const iso = qa(fight(), "item", undefined, "isolator");
    WS.towFrame(iso, item({ kind: "needleback" }, { team: true }));
    expect(iso.threat).toBe(th);
  });
  it("a guardian's core brings a Recovery Predator; scrapping the core at a Tech Stop loses it", () => {
    let s = fight();
    const f = WS.towFrame(s, item({ kind: "lvl2" }, { chassis: "medium", maxHp: 9, guardian: true }))!;
    expect(f.retrievalTag).toBe(true);
    const hunter = s.stalkers.find((x) => x.homing === f.uid)!;
    expect(hunter.kind).toBe("predator");
    expect(hunter.distance).toBe(2);
    s = techStop(s);
    s.scrap = 5;
    s = reduce(s, { type: "workshop", op: "core", frame: f.uid });
    expect(s.units.find((u) => u.uid === f.uid)!.retrievalTag).toBe(false);
    expect(s.stalkers.find((x) => x.id === hunter.id)!.state).toBe("defeated");
    expect(s.scrap).toBe(5 - RULES.coreScrapCost);
    expect(said(s, "loses the signal")).toBe(true);
  });
});

describe("v1.3: the workshop", () => {
  const shop = (...gear: string[]) => {
    let s = fight();
    s = qa(s, "frame", undefined, "medium,sensors,weapon");
    s = techStop(s);
    s.scrap = 10;
    s.parts = 2;
    for (const id of gear) s.frameGear.push({ uid: "fg" + id, id: id as "laser" });
    const f = s.units.find((u) => u.kind === "frame")!;
    return { s, f };
  };
  it("bolting a Reactive Weld Plate adds armor for 2 Scrap; unbolting is free and takes it off", () => {
    let { s, f } = shop("reactiveplate");
    const armor = f.armor;
    s = reduce(s, { type: "workshop", op: "bolt", frame: f.uid, gear: "fgreactiveplate" });
    let g = s.units.find((u) => u.uid === f.uid)!;
    expect(g.hardpoints).toEqual(["reactiveplate"]);
    expect(g.armor).toBe(armor + 1);
    expect(s.scrap).toBe(8);
    s = reduce(s, { type: "workshop", op: "unbolt", frame: f.uid, slot: 0 });
    g = s.units.find((u) => u.uid === f.uid)!;
    expect(g.armor).toBe(armor);
    expect(s.frameGear.map((x) => x.id)).toEqual(["reactiveplate"]);
    expect(s.scrap).toBe(8);
  });
  it("at most 2 hardpoints; a knocked-loose module re-welds for 1", () => {
    let { s, f } = shop("laser", "extmag", "missilepod");
    s = reduce(s, { type: "workshop", op: "bolt", frame: f.uid, gear: "fglaser" });
    s = reduce(s, { type: "workshop", op: "bolt", frame: f.uid, gear: "fgextmag" });
    expect(WS.workshopBlock(s, "bolt", { frame: f.uid, gear: "fgmissilepod" })).toContain("full");
    s.frameGear.push({ uid: "fgd", id: "missilepod", damaged: true });
    expect(WS.boltCost(s.frameGear.find((x) => x.uid === "fgd")!)).toBe(RULES.rewelScrap);
  });
  it("Full Fault Overhaul removes one fault for good: 3 Scrap and a Cockpit Part, 2 Scrap with a Technician at the controls", () => {
    let { s, f } = shop();
    s = reduce(s, { type: "workshop", op: "overhaul", frame: f.uid, fault: "sensors" });
    expect(s.units.find((u) => u.uid === f.uid)!.faults).toEqual(["weapon"]);
    expect(s.scrap).toBe(7);
    expect(s.parts).toBe(1);
    s = recruit(s, "Technician");
    const r = s.roster[s.roster.length - 1];
    s = reduce(s, { type: "pilot", id: r.id, op: "assign", target: f.uid });
    s = reduce(s, { type: "workshop", op: "overhaul", frame: f.uid, fault: "weapon" });
    expect(s.scrap).toBe(5);
    expect(s.units.find((u) => u.uid === f.uid)!.faults).toEqual([]);
  });
  it("Donor Cannibalization: the donor's pilot is unassigned first, the donor is gone, the target is clean and +3 HP", () => {
    let { s, f } = shop();
    s = qa(s, "frame", undefined, "light,movement");
    const donor = s.units.find((u) => u.kind === "frame" && u.uid !== f.uid)!;
    s = qa(s, "recruit", 80);
    const r = s.roster[s.roster.length - 1];
    s = reduce(s, { type: "pilot", id: r.id, op: "assign", target: donor.uid });
    expect(s.roster.find((x) => x.id === r.id)!.assignment).not.toBe("");
    s.units.find((u) => u.uid === f.uid)!.hp = 2;
    s = reduce(s, { type: "workshop", op: "cannibalize", frame: f.uid, donor: donor.uid });
    expect(s.units.some((u) => u.uid === donor.uid)).toBe(false);
    expect(s.roster.find((x) => x.id === r.id)!.assignment).toBe("");
    expect(s.units.some((u) => u.pilot === r.id)).toBe(false);
    const g = s.units.find((u) => u.uid === f.uid)!;
    expect(g.faults).toEqual([]);
    expect(g.hp).toBe(5);
  });
  it("Jury-rig: needs a Technician or Skill 6; switches the fault off for one fight; once per Tech Stop", () => {
    let { s, f } = shop();
    expect(WS.workshopBlock(s, "juryrig", { frame: f.uid, fault: "sensors" })).toContain("Technician");
    s = recruit(s, "Technician");
    s = reduce(s, { type: "workshop", op: "juryrig", frame: f.uid, fault: "sensors" });
    const g = s.units.find((u) => u.uid === f.uid)!;
    expect(g.juryRigged).toBe("sensors");
    expect(WS.activeFault(g, "sensors")).toBe(false);
    expect(WS.workshopBlock(s, "juryrig", { frame: f.uid, fault: "weapon" })).toContain("one jury-rig");
    WS.workshopFightEnd(s);
    expect(WS.activeFault(g, "sensors")).toBe(true);
  });
  it("a jury-rig without a Technician below Skill 8 can short out into a reactor fault", () => {
    let { s, f } = shop();
    s = recruit(s, "Scout", 6);
    s = withRules({ juryRigBackfire: 1 }, () => reduce(s, { type: "workshop", op: "juryrig", frame: f.uid, fault: "sensors" }));
    expect(s.units.find((u) => u.uid === f.uid)!.faults).toContain("reactor");
  });
  it("every Tech Stop offers one rig upgrade you do not own; buying it fits it for the run", () => {
    let s = fight();
    s = qa(s, "scrap", 10);
    WS.rollRigOffer(s);
    s = techStop(s);
    const offer = s.rigOffer!;
    expect(Object.keys(WS.RIG)).toContain(offer);
    s = reduce(s, { type: "workshop", op: "rig", upgrade: offer });
    expect(s.rigUpgrades).toEqual([offer]);
    expect(s.rigOffer).toBeNull();
    s.rigUpgrades = Object.keys(WS.RIG);
    WS.rollRigOffer(s);
    expect(s.rigOffer).toBeNull();
  });
});

describe("v1.3: hardpoints in a fight", () => {
  const armed = (hp: string[]) => {
    let s = fight({ enemies: "zombie" });
    s = qa(s, "frame", undefined, "medium");
    s = qa(s, "recruit", 80);
    const f = s.units.find((u) => u.kind === "frame")!;
    const g = s.units.find((u) => u.uid === f.uid)!;
    g.pilot = s.roster[s.roster.length - 1].id; // pilots are assigned out of a fight; this skips the Tech Stop
    g.hardpoints = hp;
    return { s, f: g };
  };
  it("a bolted missile pod fires 2 at an enemy, then waits 2 turns", () => {
    const { s } = armed(["missilepod"]);
    const z = foe(s, "zombie");
    const hp = z.hp;
    WS.workshopTurnStart(s);
    expect(z.hp).toBe(hp - RULES.missilePodDamage);
    WS.workshopTurnStart(s);
    WS.workshopTurnStart(s);
    expect(z.hp).toBe(hp - RULES.missilePodDamage);
    WS.workshopTurnStart(s);
    expect(z.hp).toBe(hp - 2 * RULES.missilePodDamage);
  });
  it("Extended Magazine: +1 on the first attack of each fight only; Laser Sight: +10% frame accuracy", () => {
    const { s, f } = armed(["extmag", "laser"]);
    expect(WS.extmagBonus(f)).toBe(1);
    expect(WS.extmagBonus(f)).toBe(0);
    WS.workshopFightEnd(s);
    expect(WS.extmagBonus(f)).toBe(1);
    expect(WS.laserFrameBonus(f)).toBe(RULES.laserBonus);
  });
  it("a 3+ damage hit can knock a hardpoint loose into the stash, damaged", () => {
    const { s, f } = armed(["reactiveplate"]);
    f.baseArmor = 0;
    f.armor = 1;
    f.hp = 9;
    f.maxHp = 9;
    withRules({ hardpointKnockChance: 1 }, () => deal(s, f, 4, "test"));
    expect(f.hardpoints).toEqual([]);
    expect(f.armor).toBe(0);
    expect(s.frameGear).toEqual([expect.objectContaining({ id: "reactiveplate", damaged: true })]);
  });
  it("a Thermal Baffle makes the frame immune to Burn", () => {
    let { s, f } = armed(["thermalbaffle"]);
    f.burn = 2;
    const hp = f.hp;
    s = end(s);
    const g = s.units.find((u) => u.uid === f.uid)!;
    expect(g.burn).toBe(0);
    expect(g.hp).toBe(hp);
  });
});

describe("v1.3: salvage, pods, enemies", () => {
  it("salvaged enemy modules go to the workshop stash instead of melting into Scrap", () => {
    const s = fight({ enemies: "gunner" });
    const u = foe(s, "gunner");
    u.gear = [makeGear(s, "missilepod"), makeGear(s, "extmag")];
    const scrap = s.scrap;
    withRules({ gearSalvage: 1 }, () => salvageGear(s, u));
    expect(s.frameGear.map((g) => g.id).sort()).toEqual(["extmag", "missilepod"]);
    expect(s.scrap).toBe(scrap);
  });
  it("the Kilnheart carries a Thermal Baffle; a Shield Mech's weld plate is +1 armor", () => {
    const s = fight({ enemies: "kilnheart,shieldmech" });
    expect(foe(s, "kilnheart").gear?.some((g) => g.id === "thermalbaffle")).toBe(true);
    const sh = spawn(s, "shieldmech", "enemy", 5, { gear: [makeGear(s, "reactiveplate")] });
    prepEnemy(s, sh);
    expect(sh.armor).toBe(2);
  });
  it("Cryo-Sedation Manifold: the Pod draws no Energy to hold its seal", () => {
    let s = fight({ allies: "pod" });
    const pod = ally(s, "pod");
    s.captives.push({ id: "c1", kind: "drone", label: "Drone", holder: pod.uid, bands: 0, tapped: false, hp: 2 });
    pod.holding = "c1";
    pod.occupied = RULES.podUpkeepTurns - 1;
    s.rigUpgrades = ["cryopod"];
    const en = s.energy;
    podUpkeep(s);
    expect(s.energy).toBe(en);
    s.rigUpgrades = [];
    pod.occupied = RULES.podUpkeepTurns - 1;
    podUpkeep(s);
    expect(s.energy).toBe(en - 1);
  });
});

describe("v1.3 checklist: saves", () => {
  it("a new run starts with an empty stash, no rig upgrades and no tow debt", () => {
    const s = run(createGame(3), { type: "start", seed: 3 });
    expect(s.frameGear).toEqual([]);
    expect(s.rigUpgrades).toEqual([]);
    expect(s.towDebt).toBe(0);
    expect(SAVE_VERSION).toBe(11);
  });
  it("a v1.2 (version 10) save loads with the new fields filled in", () => {
    const s = qa(fight(), "frame", undefined, "light") as GameState & { v: number };
    const old = JSON.parse(JSON.stringify(s));
    old.v = 10;
    delete old.frameGear;
    delete old.rigUpgrades;
    delete old.rigOffer;
    delete old.juryRigRoom;
    delete old.towDebt;
    for (const u of old.units) delete u.hardpoints;
    const m = migrate(old)!;
    expect(m.frameGear).toEqual([]);
    expect(m.rigUpgrades).toEqual([]);
    expect(m.towDebt).toBe(0);
    expect(m.units.find((u) => u.kind === "frame")!.hardpoints).toEqual([]);
    expect(() => reduce(m, { type: "endTurn" })).not.toThrow();
  });
});
