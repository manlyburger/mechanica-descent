import { RULES } from "../game/data";
import { CHAMP_NAME, CHAMP_TEXT } from "../game/content18";
import { GEAR, PROX_NAMES, captiveOf, integrityBand, whyNotRestrainable, P, PT, gearLine, type GameState, type Unit } from "../game/engine";
import { SHORT } from "./shared";
import { UnitArt } from "./art";
import { Icon } from "./Icons";
import * as MV from "../game/movement";
import { chassisOpen, giantArmorMod, giantIncoming, giantMarks, giantOf, isBody, mouthOpen, partNote } from "../game/giants";

/** v1.0: a telegraphed walk, shown ahead of what it does after. */
function walkTo(u: Unit): string {
  const m = u.plan?.move;
  return m === undefined || m === u.slot ? "" : `→ col ${m + 1}, then `;
}

export function planText(state: GameState, u: Unit): string {
  const p = u.plan;
  if (!p) return "";
  const t = state.units.find((x) => x.uid === p.targetUid);
  const at = t ? SHORT[t.kind] : "—";
  if (p.type === "attack") return `${walkTo(u)}${p.note && p.move === undefined ? p.note + ": " : ""}shot ${p.dmg} → ${at}`;
  if (p.type === "missile") return `MISSILE ${p.dmg} → ${at}`;
  if (p.type === "disabled") return u.foam ? "foamed" : (u.sealed ?? 0) > 0 ? `sealed ${u.sealed}` : "stunned";
  if (p.type === "eject") return p.note ?? "PREPARING TO EJECT";
  if (p.type === "detonate") return "REACTOR FAILURE THIS TURN";
  if (p.type === "reload") return p.note ?? "RELOADING";
  if (p.type === "shell") return `${walkTo(u)}SHELLING column ${(p.col ?? 0) + 1}`;
  if (p.type === "chase") return `CHASING ${at} → col ${(p.move ?? u.slot) + 1}`;
  return p.note ?? p.type;
}

export function statusLines(state: GameState, u: Unit): string[] {
  const s: string[] = [];
  if (u.giant) {
    // v1.6: a giant's part: what it does for the giant, and its state this turn
    if (isBody(u)) s.push(planText(state, u));
    s.push(partNote(state, u));
    const arm = Math.max(0, u.armor + giantArmorMod(state, u));
    s.push(u.gpart === "chassisL" || u.gpart === "chassisR" ? "a hole into its body: hits go through to it" : arm > 0 ? `armor ${arm}: −${arm} per hit` : "no armor this turn");
    return s.filter(Boolean);
  }
  if (u.side === "friendly") {
    for (const m of giantMarks(state)) if (m.cols.includes(u.slot)) s.push(`${m.label} INCOMING here: ${m.dmg} damage. Shift out!`);
  }
  if (u.side === "enemy") {
    if (u.elite) s.push(`GUARDIAN ${u.elite}`);
    if (u.champ) s.push(`ELITE ${CHAMP_NAME[u.champ].toUpperCase()}: ${CHAMP_TEXT[u.champ]}`); // v1.8
    if (u.scramFuse !== undefined) s.push(`SCRAM ${u.scramFuse}: blows for ${RULES.scramBlast} unless defused`);
    if (u.cap) s.push(`${u.cap.state === "secured" ? "SECURED" : "BEING SECURED"} · restraint ${integrityBand(u.cap.integrity)}${u.cap.bands ? ` · ${u.cap.bands} band${u.cap.bands > 1 ? "s" : ""}` : ""}`);
    s.push(state.hallHazard === "dark" ? "Blackout: you cannot see what it plans." : planText(state, u));
    if (u.prox !== undefined) s.push(PROX_NAMES[u.prox]);
    if (u.pilot) s.push(u.kind === "capsule" ? "pilot inside" : "pilot aboard");
    else if (["needleback", "latchback", "widow", "kilnheart", "bishop"].includes(u.kind)) s.push("no pilot");
    if ((u.wedge ?? 0) > 0) s.push(`COCKPIT WEDGED ${u.wedge}`);
    if (u.kind === "kilnheart") s.push(`reactor ${["stable", "HEATED", "CRITICAL"][u.heat ?? 0]}${(u.heat ?? 0) >= 2 ? `: detonates in ${u.fuse}` : ""}`);
    if (u.kind === "capsule" && u.exitIn !== undefined) s.push(u.flying ? "airborne: crane and hook cannot reach" : "on the floor");
    if (u.replacement) s.push("replacement frame");
    if (u.guardBy) s.push("covered by the Brawler");
    if (u.missiles > 0) s.push(`lock ${u.lock}/2`);
    if (u.plan?.laser && u.plan.targetUid) s.push(`red dot on ${SHORT[state.units.find((x) => x.uid === u.plan!.targetUid)?.kind ?? "jubey"]}`);
    const mods = gearLine(u);
    if (mods) s.push(mods);
    const parts = PT.partLine(u);
    if (parts) s.push(parts);

    if (u.ammo !== undefined && u.ammo <= 1) s.push(u.ammo === 0 ? "magazine empty" : "last round");
    if (u.kind === "capsule" && u.occupant === "empty") s.push("hatch open");
    if (u.note && !u.note.includes("tapped")) s.push(u.note);
    const why = whyNotRestrainable(u, state);
    if (why && why !== "not a machine") s.push(why);
  }
  if (u.leech) s.push(`${u.leech.temp ? "offspring " : ""}leech ${u.leech.count}/${RULES.leechMax}`);
  if (u.armor > 0) s.push(`armor ${u.armor}: −${u.armor} per hit`);
  if (u.side === "friendly" && state.units.some((e) => e.side === "enemy" && e.hp > 0 && e.plan?.type === "shell" && e.plan.col === u.slot)) s.push(`SHELL INCOMING: ${RULES.mortarDamage} dmg, ignores cover. Shift out!`);
  if (u.side === "friendly" && u.spotted === state.turn) s.push("SPOTTED: enemies aim better at it");
  const press = state.lvl.press;
  if (press && press.col === u.slot && !u.elevated) s.push(press.at === state.turn ? `PRESS COMES DOWN this turn: ${RULES.pressDamage} dmg. Shift out!` : `under the press: it slams on turn ${press.at}`);
  if (u.side === "friendly" && state.units.some((e) => e.side === "enemy" && e.hp > 0 && e.plan?.type === "attack" && e.plan.targetUid === u.uid && MV.isChaser(e) && (e.prox ?? 0) >= RULES.proxEngaged)) s.push(`melee incoming: shift ${RULES.meleeReach + 1}+ columns away and it chases instead`);
  const cover = PT.coverFrom(state, u);
  if (cover) s.push(`in cover (${SHORT[cover.kind]}): −1 per shot`);
  if (u.weak) s.push("exposed: takes +1");
  // v1.5: the MT set
  if ((u.grip ?? -1) >= state.turn && u.side === "enemy") s.push("IN JUBEY'S GRIP: it cannot walk, and it can only shoot Jubey");
  if ((u.pinned ?? 0) > 0) s.push(`PINNED ${u.pinned}: it cannot walk, and counts as disabled`);
  if (u.plugged) s.push("BARREL PLUGGED: its next shot bursts inside it");
  if (u.noShot === state.turn) s.push("NO WEAPON this turn");
  if ((u.marked ?? -1) >= state.turn) s.push("TRIANGULATED: your cards deal +1 to it, and its cover stops nothing");
  if (u.kind === "jubey") {
    const m = state.mt;
    if (m?.nails === state.turn) s.push("NAIL FEET: +2 armor and harder attacks; no shifting");
    if (m?.blitz === state.turn) s.push(`SPEED BLITZ: shots land a third less often${m.blitzShifts ? `; ${m.blitzShifts} free shift${m.blitzShifts > 1 ? "s" : ""}` : ""}`);
    if (m?.cover === state.turn) s.push("COVER STEP: shots at allies beside Jubey hit the plate");
    if (m?.commit === state.turn) s.push("DOUBLE COMMIT: the next attack hits double");
    if (m?.unsteady === state.turn) s.push("UNSTEADY: +1 from every hit");
  }
  if (u.burn) s.push(`burning ${u.burn}`);
  if (u.side === "friendly") {
    if (u.malf === "wrongRepair") s.push("MALFUNCTION: will repair an enemy");
    if (u.malf === "uncontrolled") s.push("UNCONTROLLED");
    if (u.malf === "hostile") s.push("HOSTILE STARTUP");
    if (u.foam) s.push("foamed");
    if ((u.sealed ?? 0) > 0) s.push(`sealed ${u.sealed}`);
    if (u.kind === "builder") s.push(u.jammed ? "jammed" : (u.timer ?? 0) <= 1 ? "job due" : `job in ${u.timer}`);
    if (u.order) s.push(`order: ${u.order}`);
    if (u.kind === "warframe" && u.inert) s.push(`startup ${u.progress ?? 0}/${RULES.warframeNeed}${u.paused ? " paused" : ""}`);
    if (u.kind === "shepherd") s.push(`hauling ${u.carried ?? 0}/${RULES.shepherdPair}${u.secured ? " secured" : ""}${u.feed ? " → frame" : ""}${u.hold ? " holding" : ""}`);
    if (u.kind === "possum") s.push(u.shutdown ? "playing dead" : `takings ${u.carried ?? 0}`);
    if (u.kind === "walker") s.push(u.elevated ? "overhead" : "on the floor");
    if (u.kind === "jack") s.push(u.protect ? `guards ${SHORT[state.units.find((x) => x.uid === u.protect)?.kind ?? "jubey"]}${u.intercepted ? " (spent)" : ""}` : "no ward");
    if (u.kind === "gunnest") s.push(u.clamp ? "clamped +2" : "crawling");
    if (u.bolting) s.push("PULLING AWAY");
    if (u.kind === "frame") {
      const r = P.rec(state, u.pilot);
      s.push(`${u.chassis} frame${r ? ` · ${r.name}, ${Math.round(P.frameHit(state, r, u) * 100)}% to hit` : " · EMPTY"}`);
      if (u.faults?.length) s.push(u.faults.map((f) => (f === u.juryRigged ? `${f} (JURY-RIGGED)` : f)).join(", "));
    }
    if ((u.kind === "frame" || u.kind === "casket") && u.hardpoints?.length) s.push(`hardpoints: ${u.hardpoints.map((h) => GEAR[h as keyof typeof GEAR]?.name ?? h).join(", ")}`);
    if (u.retrievalTag) s.push("live transponder core: a Predator is homing on it");
    if (u.kind === "pilot") {
      const r = P.rec(state, u.pilot);
      if (r) s.push(`${P.weapon(r)?.name ?? "unarmed"} · ${P.BAND_NAMES[P.band(r.loyalty)]}${P.madnessTotal(r) ? ` · Mad ${P.madnessTotal(r)}%` : ""}`);
    }
    if (u.kind === "clampjaw" || u.kind === "pod") {
      const c = captiveOf(state, u.uid);
      const field = state.units.find((x) => x.cap?.by === u.uid);
      s.push(c ? `holding ${c.label}` : field ? `clamped on ${SHORT[field.kind]}` : u.apprehend ? "moving in" : "empty");
      if (u.kind === "pod" && c) s.push(`seal ${integrityBand(u.podIntegrity ?? 100)}${u.powerOff ? " · POWER CUT" : ` · upkeep in ${RULES.podUpkeepTurns - (u.occupied ?? 0)}`}`);
    }
    if (u.kind === "bulkhead") s.push(`covers ${SHORT[state.units.find((x) => x.uid === u.guards)?.kind ?? "jubey"]}`);
    if (u.roomsLeft !== undefined) s.push(`${u.roomsLeft} fight${u.roomsLeft > 1 ? "s" : ""} left`);
    if ((u.ward ?? 0) > 0) s.push(`prevents ${u.ward}`);
    if (u.mood && s.length < 3) s.push(u.mood);
  }
  return s.filter(Boolean);
}

/** v1.2: the press countdown for a column, shown on every tile under it (both lanes). */
export function pressTag(state: GameState, col: number): { text: string; due: boolean } | null {
  const p = state.lvl.press;
  if (!p || p.col !== col) return null;
  const n = p.at - state.turn;
  return n <= 0 ? { text: "▼ SLAM NOW", due: true } : { text: `▼ PRESS IN ${n}`, due: false };
}

const GEAR_ICON: Record<string, string> = { missilepod: "⇈", extmag: "▮▮", laser: "◎", reactiveplate: "▣", thermalbaffle: "≋" };

/** v1.5: an enemy's telegraphed action as a badge: an icon, a number, and who it is for. */
export interface Intent {
  kind: "attack" | "missile" | "shell" | "chase" | "special" | "idle" | "eject" | "boom";
  icon: string;
  value: string;
  target?: Unit;
  col?: number; // a shell's column
  walk?: number; // a telegraphed walk first
  dmg: number; // what lands if it hits (for incoming totals)
  blocked?: string; // why it will not happen as shown
  btag?: string; // the badge word when blocked
}
const GIANT_ICON: Record<string, string> = {
  dig: "press", club: "press", crawl: "press", fall: "skull", core: "energy", rebuild: "wrench",
  chain: "chain", bite: "teeth", feed: "teeth", stomp: "press", drop: "skull",
  stoop: "land", sweep: "threat", blast: "burn", belly: "skull", drag: "chase", climb: "wait",
};
export function intentOf(state: GameState, u: Unit): Intent | null {
  const p = u.plan;
  if (!p || u.side !== "enemy" || u.hp <= 0) return null;
  if (state.hallHazard === "dark") return null; // v1.8: Blackout hides every plan
  // v1.6: a wreck giant shows one badge, on its body: the move, and how hard the worst of it lands.
  if (u.giant) {
    const g = giantOf(state);
    if (!g || !isBody(u)) return null;
    const ms = giantMarks(state);
    const word = ms[0]?.label ?? { core: "GRAB", rebuild: "BUILD", feed: "FEED", climb: "CLIMB", idle: "WAIT" }[g.move as string] ?? g.move.toUpperCase();
    const dmg = ms.reduce((n, m) => Math.max(n, m.dmg), 0);
    return { kind: dmg > 0 ? "attack" : "special", icon: GIANT_ICON[g.move] ?? "giant", value: dmg > 0 ? `${word} ${dmg}` : word, dmg: 0 };
  }
  const t = state.units.find((x) => x.uid === p.targetUid && x.hp > 0);
  const walk = p.move !== undefined && p.move !== u.slot ? p.move : undefined;
  const blocked = u.noShot === state.turn ? "NO WEAPON" : u.plugged ? "BARREL PLUGGED: the shot bursts inside it" : undefined;
  const btag = u.noShot === state.turn ? "NO GUN" : "BURST";
  if (u.cap) return { kind: "idle", icon: "cap", value: u.cap.state === "secured" ? "HELD" : "HOLD", dmg: 0 };
  if (p.type === "disabled" || u.foam || u.stunned > 0 || (u.sealed ?? 0) > 0) return { kind: "idle", icon: u.foam ? "foam" : "stun", value: u.foam ? "FOAM" : (u.sealed ?? 0) > 0 ? "SEAL" : "STUN", dmg: 0 };
  if (p.type === "attack") return { kind: "attack", icon: "target", value: String(p.dmg ?? u.atk), target: t, walk, dmg: blocked ? 0 : (p.dmg ?? u.atk), blocked, btag };
  if (p.type === "missile") return { kind: "missile", icon: "missile", value: String(p.dmg ?? 3), target: t, walk, dmg: blocked ? 0 : (p.dmg ?? 3), blocked, btag };
  if (p.type === "shell") return { kind: "shell", icon: "shell", value: `C${(p.col ?? 0) + 1}`, col: p.col, walk, dmg: blocked ? 0 : RULES.mortarDamage, blocked, btag };
  if (p.type === "chase") return { kind: "chase", icon: "chase", value: "CHASE", target: t, walk, dmg: 0 };
  if (p.type === "approach" || p.type === "rush") return { kind: "chase", icon: "chase", value: "CLOSE", target: t, walk, dmg: 0 };
  if (p.type === "eject") return { kind: "eject", icon: "eject", value: "EJECT", dmg: 0 };
  if (p.type === "detonate") return { kind: "boom", icon: "skull", value: "BOOM", dmg: 0 };
  if (p.type === "reload") return { kind: "special", icon: "reload", value: "RELOAD", dmg: 0 };
  if (p.type === "flee") return { kind: "special", icon: "walk", value: "FLEE", dmg: 0 };
  if (p.type === "reassemble" || p.type === "recover") return { kind: "special", icon: "wrench", value: "MEND", dmg: 0 };
  return { kind: "special", icon: "hex", value: (p.note ?? p.type).split(/[ :]/)[0].slice(0, 7).toUpperCase(), dmg: 0 };
}
/** Damage telegraphed at each friendly unit (if every shot lands): Into the Breach-style warning on the tile. */
export function incomingAt(state: GameState, u: Unit): number {
  if (u.side !== "friendly" || state.hallHazard === "dark") return 0; // v1.8: nothing to see in a Blackout
  let n = 0;
  for (const e of state.units) {
    if (e.side !== "enemy" || e.hp <= 0) continue;
    const it = intentOf(state, e);
    if (!it) continue;
    if ((it.kind === "attack" || it.kind === "missile") && it.target?.uid === u.uid) n += it.dmg;
    if (it.kind === "shell" && it.col === u.slot && !u.elevated) n += it.dmg;
  }
  const press = state.lvl.press;
  if (press && press.col === u.slot && press.at === state.turn && !u.elevated) n += RULES.pressDamage;
  return n + giantIncoming(state, u.slot); // v1.6: a giant's move on this column
}

/** v1.5: small status marks on a tile; the sheet spells them out. */
function marks(state: GameState, u: Unit): { icon: string; n?: number; cls?: string; label: string }[] {
  const m: { icon: string; n?: number; cls?: string; label: string }[] = [];
  if (u.burn) m.push({ icon: "burn", n: u.burn, cls: "bad", label: `burning ${u.burn}` });
  if (u.stunned > 0 && u.stunned < 50) m.push({ icon: "stun", cls: "warn", label: "stunned" });
  if (u.foam) m.push({ icon: "foam", cls: "info", label: "foamed" });
  if ((u.grip ?? -1) >= state.turn) m.push({ icon: "grip", cls: "info", label: "in Jubey's grip" });
  if ((u.pinned ?? 0) > 0) m.push({ icon: "pin", n: u.pinned, cls: "info", label: `pinned ${u.pinned}` });
  if (u.plugged) m.push({ icon: "plug", cls: "info", label: "barrel plugged" });
  if ((u.marked ?? -1) >= state.turn) m.push({ icon: "mark", cls: "warn", label: "triangulated" });
  if (u.leech) m.push({ icon: "hex", n: u.leech.count, label: "leech" });
  if ((u.wedge ?? 0) > 0) m.push({ icon: "cap", n: u.wedge, label: "cockpit wedged" });
  if (u.weak) m.push({ icon: "mark", cls: "bad", label: "exposed" });
  return m;
}

const shortName = (u?: Unit) => (u ? (u.kind === "jubey" ? "JUBEY" : SHORT[u.kind].toUpperCase()) : "");

/** v1.6: the one word on a giant's part that says where to hit it this turn. */
function giantTag(state: GameState, u: Unit): { text: string; hot: boolean } | null {
  const g = giantOf(state);
  if (!g) return null;
  if (u.gpart === "chassisL" || u.gpart === "chassisR") return chassisOpen(state, u.gpart) ? { text: "OPEN", hot: true } : { text: "TURNED", hot: false };
  if (u.gpart === "hull" && (g.move === "rebuild" || g.down)) return { text: "OPEN", hot: true };
  if ((u.gpart === "head" || u.gpart === "body") && mouthOpen(g)) return { text: u.gpart === "head" ? "MOUTH" : "OPEN", hot: true };
  if (u.gpart === "heap") return { text: `×${g.heap ?? 0}`, hot: false };
  if (u.gpart === "wreck") return u.foam || (u.sealed ?? 0) > 0 ? { text: "SEALED", hot: false } : { text: "FOOD", hot: false };
  if (u.gpart === "hull" && g.core === "open") return { text: "CORE OUT", hot: true };
  return null;
}

export function Token({ unit, state, target, open, onClick }: { unit: Unit; state: GameState; target?: boolean; open?: boolean; onClick?: () => void }) {
  const self = unit.side === "friendly";
  const lines = statusLines(state, unit);
  const press = pressTag(state, unit.slot);
  const it = self ? null : intentOf(state, unit);
  const inc = self ? incomingAt(state, unit) : 0;
  const alert = unit.plan?.type === "missile" || unit.plan?.type === "eject" || unit.plan?.type === "detonate" || !!unit.malf || (unit.heat ?? 0) >= 2;
  const gstate = unit.giant ? giantTag(state, unit) : null;
  const gm = self ? giantMarks(state).filter((m) => m.cols.includes(unit.slot)) : [];
  // v1.6: the Batterer's power core lies open under this column of your line
  const coreHere = self && state.giant?.kind === "batterer" && state.giant.core === "open" && state.giant.coreCol === unit.slot && !!giantOf(state);
  const cls = ["token", unit.kind, gm.length ? "gmark" : "", coreHere ? "coreopen" : "", unit.giant ? `gpart p-${unit.gpart}${gstate?.hot ? " weak" : ""}` : "", self ? "self" : "foe", unit.elite ? "elite" : "", unit.champ ? `champ c-${unit.champ}` : "", state.lvl.press?.col === unit.slot ? (state.lvl.press.at === state.turn ? "press due" : "press") : "", unit.crazy ? "crazy" : "", target ? "target" : "", open ? "open" : "", alert ? "missile" : "", unit.foam || (unit.sealed ?? 0) > 0 ? "muted-unit" : "", unit.elevated ? "elevated" : "", unit.prox ? `prox-${unit.prox}` : "", unit.cap ? "restrained" : "", unit.flying ? "flying" : "", unit.stalkerId ? "stalker" : ""].join(" ");
  const hpPct = Math.max(0, Math.min(100, (unit.hp / Math.max(1, unit.maxHp)) * 100));
  const armor = Math.max(0, unit.armor + giantArmorMod(state, unit)); // v1.6: a giant's open hull or hanging jaw
  const name = unit.elite ? unit.elite : (unit.kind === "frame" || unit.kind === "pilot" || (unit.kind === "capsule" && unit.role === "runner")) && unit.pilot ? P.rec(state, unit.pilot)?.name ?? SHORT[unit.kind] : SHORT[unit.kind];
  const mk = marks(state, unit);
  return (
    <button className={cls} onClick={onClick} aria-label={`${name}, ${unit.hp} of ${unit.maxHp} HP${unit.armor ? `, armor ${unit.armor}` : ""}. ${lines.slice(0, 3).join(". ")}`}>
      {it && (
        <span className={`intent i-${it.kind} ${it.blocked ? "blocked" : ""}`} title={it.blocked ?? planText(state, unit)}>
          {it.walk !== undefined && <span className="iwalk">→{it.walk + 1}</span>}
          <Icon name={it.blocked ? "plug" : it.icon} size={11} />
          <b>{it.blocked ? it.btag : it.value}</b>
          {it.target && !it.blocked && <span className="itgt">{shortName(it.target)}</span>}
        </span>
      )}
      {inc > 0 && (
        <span className={`incoming ${inc >= unit.hp + (unit.kind === "jubey" ? state.block : 0) ? "lethal" : ""}`} title={`${inc} damage telegraphed at it if every shot lands`}>
          <Icon name="target" size={10} />
          {inc}
        </span>
      )}
      {unit.giant ? <span className="uart gspace" aria-hidden="true" /> : <UnitArt kind={unit.kind} enemy={!self} />}
      {gstate && <span className={`gtag ${gstate.hot ? "hot" : ""}`}>{gstate.text}</span>}
      {unit.champ && <span className="champtag" title={`Elite: ${CHAMP_TEXT[unit.champ]}`}>{CHAMP_NAME[unit.champ].toUpperCase()}</span>}
      {coreHere && <span className="gcoretag">CORE</span>}
      {gm.length > 0 && <span className="gmarktag">{gm.map((m) => `${m.label} ${m.dmg}`).join(" + ")}</span>}
      {press && <div className={`presstag${press.due ? " due" : ""}`}>{press.text}</div>}
      <div className="tn">
        {name}
        {unit.crazy ? " ✱" : ""}
        {unit.leech ? " ⛭" : ""}
        {unit.pilot && unit.side === "enemy" ? " ●" : ""}
        {unit.stalkerId ? " ◆" : ""}
      </div>
      <div className="hpline">
        <span className="hpbar" aria-hidden="true">
          <i style={{ width: `${hpPct}%` }} className={hpPct <= 34 ? "low" : ""} />
        </span>
        <span className="hpn">
          {unit.hp}/{unit.maxHp}
        </span>
        {armor > 0 && !(unit.gpart === "chassisL" || unit.gpart === "chassisR") && (
          <span className="arm" title={`armor ${armor}: −${armor} per hit`}>
            <Icon name="armor" size={10} />
            {armor}
          </span>
        )}
        {unit.kind === "jubey" && state.block > 0 && (
          <span className="blk" title={`Block ${state.block}`}>
            <Icon name="block" size={10} />
            {state.block}
          </span>
        )}
      </div>
      {(mk.length > 0 || (unit.gear ?? []).some((g) => g.revealed) || (self && !!unit.hardpoints?.length)) && (
        <div className="marks">
          {mk.map((x, i) => (
            <span key={i} className={`mk ${x.cls ?? ""}`} title={x.label}>
              <Icon name={x.icon} size={10} />
              {x.n !== undefined && x.n > 0 && x.n < 50 ? x.n : ""}
            </span>
          ))}
          {(unit.gear ?? [])
            .filter((g) => g.revealed)
            .map((g) => (
              <span key={g.uid} className={`gi ${g.id}${g.id === "missilepod" && g.cd === 0 ? " ready" : ""}`} title={gearLine(unit)}>
                {GEAR_ICON[g.id]}
              </span>
            ))}
          {self &&
            (unit.hardpoints ?? []).map((h, i) => (
              <span key={"h" + i} className={`gi hp ${h}`} title={GEAR[h as keyof typeof GEAR]?.name ?? h}>
                {GEAR_ICON[h]}
              </span>
            ))}
        </div>
      )}
      {unit.plan?.laser && <div className="laserdot" aria-hidden="true" />}
      {unit.prox !== undefined && unit.prox > 0 && !unit.cap && <div className="proxtag">{unit.prox >= RULES.proxEngaged ? "IN REACH" : "CLOSING"}</div>}
      {unit.scramFuse !== undefined ? <div className="proxtag scram">SCRAM {unit.scramFuse}</div> : unit.cap && <div className="proxtag cap">{unit.cap.state === "secured" ? "SECURED" : "SECURING"}</div>}
      {self && <div className="ti">{lines[0] ?? ""}</div>}
    </button>
  );
}

// ---------- between fights ----------
