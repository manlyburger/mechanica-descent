// v1.7: the dungeon map (Prompt 22). Each level is an isometric floor plate; its rooms
// run along it in two lanes, the normal hall and the red hall beside it. Floors stack
// downward in a zigzag, joined by the stair out of each Decon Bay. The hall you took is
// lit; the one you passed by stays, darkened and faded. Placeholder art in the house style.

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactElement } from "react";
import { RULES } from "../game/data";
import { levelFor } from "../game/levels";
import { packText } from "../game/map";
import type { GameState, HallHazard, MapNote, MapRoom } from "../game/state";
import { HAZARD_ICON, HAZARD_NAME, HAZARD_TEXT } from "../game/content18";
import { Icon, ICON_PATHS } from "./Icons";

type Pt = { x: number; y: number };
const TW = 64; // one floor tile, 2:1 isometric
const TH = 32;
const STEP = 1.55; // room to room along a floor, in tiles
const LANE = 1.25; // the red hall beside the normal one
const WALL = 16;
const SLAB = 6;
const PLATE = 14;
const DROP = 96; // the stair down to the next floor
const GX: Pt = { x: TW / 2, y: TH / 2 };
const GY: Pt = { x: -TW / 2, y: TH / 2 };
const add = (a: Pt, b: Pt, k = 1): Pt => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const pts = (...p: Pt[]) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");

interface Floor {
  level: number;
  title: string;
  first: number;
  O: Pt;
  P: Pt; // along the floor, room to room
  L: Pt; // across it, normal hall to red hall
  even: boolean;
}
const at = (f: Floor, p: number, l: number) => add(add(f.O, f.P, p), f.L, l);
const hallAt = (f: Floor, k: number, lane: number) => at(f, k * STEP, lane * LANE);
const midAt = (f: Floor, k: number) => at(f, k * STEP, LANE / 2);

type Tone = "normal" | "red" | "gold" | "teal" | "wrong";
type St = "lit" | "here" | "off" | "pend" | "fog" | "unk";
interface Tile {
  id: string;
  c: Pt;
  h: number; // half-size in tiles
  tone: Tone;
  st: St;
  door: "L" | "R";
  glyph?: string;
  glyphTone?: string;
  num?: string;
  label?: string;
  pickRisky?: boolean;
  hz?: HallHazard; // v1.8: the hazard this hall carried
  back?: boolean; // v1.8: a hall you passed by, then came back to
  info?: { title: string; sub: string; lines: string[] };
  fresh?: boolean;
}
interface Path {
  id: string;
  a: Pt;
  b: Pt;
  st: "lit" | "off" | "pend" | "fog" | "back" | "wrong";
}

const NOTE_TEXT = (n: MapNote) =>
  n.k === "giant"
    ? `Nightmare card: ${n.t}${n.x === "fell" ? ". It fell." : n.x === "left" ? ". It left." : "."}`
    : n.k === "riflemen"
      ? "Nightmare card: the Riflemen."
      : n.k === "guardian"
        ? `Guardian: ${n.t}${n.x === "beaten" ? ", beaten." : "."}`
        : n.k === "fight"
          ? `Fought: ${n.t}.`
          : n.k === "nm"
            ? `Nightmare Room: ${n.t}.`
            : `${n.t}.`;

function glyphFor(r: MapRoom): { g?: string; tone?: string } {
  const ks = (r.notes ?? []).map((n) => n.k);
  if (r.fell) return { g: "skull", tone: "var(--danger)" };
  if (ks.includes("giant")) return { g: "giant", tone: "var(--night)" };
  if (ks.includes("guardian")) return { g: "diamond", tone: "var(--accent)" };
  if (ks.includes("nm")) return { g: "watch", tone: "var(--night)" };
  if (ks.includes("riflemen")) return { g: "teeth", tone: "var(--night)" };
  if (ks.includes("event")) return { g: "mark", tone: "var(--info)" };
  if (ks.includes("fight")) return { g: "target", tone: "var(--text)" };
  return {};
}

interface Model {
  floors: Floor[];
  tiles: Tile[][]; // per floor
  paths: Path[][];
  stairs: { level: number; a: Pt; b: Pt; lit: boolean }[];
  marker: Pt | null;
  box: { x: number; y: number; w: number; h: number };
  note: string | null;
}

export function buildMap(state: GameState, mode: "full" | "route", choosing: boolean | null): Model {
  const n = RULES.deconEvery;
  const map = state.map ?? [];
  const cur = Math.max(1, state.room);
  const curLevel = levelFor(cur).number;
  const firstLevel = mode === "route" ? curLevel : Math.min(curLevel, map[0]?.level ?? curLevel);
  const phase = state.phase;
  const floors: Floor[] = [];
  let O: Pt = { x: 0, y: 0 };
  for (let level = firstLevel; level <= curLevel; level++) {
    const even = (level - 1) % 2 === 0;
    const lv = levelFor((level - 1) * n + 1);
    const f: Floor = { level, title: lv.title, first: (level - 1) * n + 1, O, P: even ? GY : GX, L: even ? GX : GY, even };
    floors.push(f);
    const decon = midAt(f, n);
    const P2 = even ? GX : GY;
    const L2 = even ? GY : GX;
    O = add(add({ x: decon.x, y: decon.y + DROP }, P2, 0.6 * STEP), L2, -LANE / 2);
  }

  const tiles: Tile[][] = [];
  const paths: Path[][] = [];
  const stairs: Model["stairs"] = [];
  let marker: Pt | null = null;
  const inRoom = phase === "event" || phase === "player" || phase === "salvage" || phase === "reward";

  for (const f of floors) {
    const T: Tile[] = [];
    const Pa: Path[] = [];
    const door: "L" | "R" = f.even ? "R" : "L";
    const entrance = midAt(f, -0.6);
    T.push({ id: `in-${f.level}`, c: entrance, h: 0.3, tone: f.level === 1 ? "normal" : "gold", st: "lit", door, glyph: f.level === 1 ? "depth" : undefined, glyphTone: "var(--muted)", info: { title: f.level === 1 ? "The way in" : `Stair down to Level ${f.level}`, sub: f.title, lines: [f.level === 1 ? "Where the rig came down." : "From the Decon Bay above."] } });
    let from: Pt = entrance; // where the lit path stands before each room
    for (let k = 0; k < n; k++) {
      const room = f.first + k;
      const r = map.find((m) => m.room === room);
      const pendingRoom = room === cur && (phase === "route" || !!state.revisit);
      const took: "normal" | "red" | undefined = pendingRoom ? (choosing === null ? undefined : choosing ? "red" : "normal") : r?.took;
      const future = room > cur;
      const pend = pendingRoom && choosing === null;
      const here = room === cur && !state.revisit && (inRoom || phase === "dead" || (pendingRoom && choosing !== null));
      const guardianRoom = k === n - 1;
      const g = r ? glyphFor(r) : {};
      for (const lane of [0, 1] as const) {
        const red = lane === 1;
        const hall = red ? "red" : "normal";
        const c = hallAt(f, k, lane);
        const backHere = !!r?.back && took !== undefined && took !== hall; // v1.8: you came back to this one
        const backNow = backHere && state.revisit?.room === room;
        const st: St = future ? "fog" : pend ? "pend" : took ? (took === hall ? (here ? "here" : "lit") : backNow ? "here" : backHere ? "lit" : "off") : "unk";
        const mine = took === hall || backHere;
        const hz = r?.hz?.[hall] ?? (pendingRoom ? state.halls?.[hall] : undefined);
        const bg = backHere ? glyphFor({ ...r!, notes: r!.back!.notes, fell: r!.back!.fell }) : g;
        const name = red ? "Red hall" : "Normal hall";
        const lines: string[] = [];
        if (backHere) {
          lines.push(r!.back!.fell ? "You came back to it later. Jubey fell here." : backNow ? "You came back to it. You are here." : "You passed it by, then came back to it.");
          for (const nt of r!.back!.notes ?? []) lines.push(NOTE_TEXT(nt));
        } else if (st === "lit" || st === "here") {
          lines.push(r?.fell ? "You went this way. Jubey fell here." : here && !r?.notes?.length ? "You are here." : "You went this way.");
          for (const nt of r?.notes ?? []) lines.push(NOTE_TEXT(nt));
          if (r?.wh?.length) lines.push(`A Wrong Hallway off it: ${r.wh.join(", ")}.`);
          if (r?.after === "tech") lines.push("Then a Tech Stop.");
          if (r?.after === "deeper") lines.push("Then the Decon Bay, and deeper.");
          if (r?.after === "clean") lines.push("Then the Decon Bay, and out clean.");
        } else if (st === "off") {
          lines.push("Not taken. It stays on the map.");
          if (r?.pack?.length) lines.push(`Waiting behind both halls: ${packText(r.pack)}${red ? ", and a red hall's extras" : ""}.`);
        } else if (st === "pend") lines.push(red ? "More pay, and something may follow you in." : "The standard pack.", "Tap to take it.");
        else if (st === "unk") lines.push("Not recorded: this run began before the map.");
        if (hz) lines.push(`Hazard: ${HAZARD_NAME[hz]}. ${HAZARD_TEXT[hz]}`);
        T.push({
          id: `h-${room}-${lane}`,
          c,
          h: 0.5,
          tone: red ? "red" : "normal",
          st,
          door,
          glyph: (st === "lit" || st === "here") && mine ? (backHere ? (bg.g ?? "back") : g.g) : st === "pend" && hz ? HAZARD_ICON[hz] : undefined,
          glyphTone: st === "pend" && hz ? (hz === "cache" ? "var(--accent)" : "var(--hazard)") : backHere ? (bg.tone ?? "var(--accent)") : g.tone,
          hz,
          back: backHere,
          num: (st === "lit" || st === "here") && mine ? String(room) : st === "pend" ? (red ? "RED" : "NORMAL") : undefined,
          label: st === "fog" && lane === 0 && guardianRoom ? levelFor(room).guardian.title : undefined,
          pickRisky: st === "pend" ? red : undefined,
          fresh: pendingRoom,
          info: { title: `Room ${room} · ${name}`, sub: `Level ${f.level}: ${f.title}${guardianRoom ? ` · guardian ${levelFor(room).guardian.title}` : ""}`, lines },
        });
        if (!future) Pa.push({ id: `p-${room}-${lane}`, a: from, b: c, st: st === "pend" ? "pend" : backHere ? "back" : st === "lit" || st === "here" ? "lit" : "off" });
        // v1.8: a Wrong Hallway's rooms branch off the hall you took, out past the floor's edge
        if (took === hall && r?.wh?.length && !future) {
          const out = lane === 0 ? -1 : 1;
          let prevB = c;
          r.wh.forEach((t, j) => {
            // the red hall's side faces you: its annex drops below the floor's edge, clear of the level's name
            const bc = add(at(f, k * STEP, lane * LANE + out * (1.15 + 0.78 * j)), { x: 0, y: lane === 1 ? 42 : 0 });
            Pa.push({ id: `w-${room}-${j}`, a: prevB, b: bc, st: "wrong" });
            T.push({ id: `wh-${room}-${j}`, c: bc, h: 0.33, tone: "wrong", st: "lit", door, info: { title: t, sub: `A Wrong Hallway off room ${room}`, lines: ["A corridor that should be a wall."] } });
            prevB = bc;
          });
        }
      }
      if (future || !took) {
        if (future) Pa.push({ id: `f-${room}`, a: from, b: midAt(f, k + 0.5), st: "fog" });
        from = midAt(f, k + 0.5);
        continue;
      }
      const lit = hallAt(f, k, took === "red" ? 1 : 0);
      if (!guardianRoom) {
        const tech = midAt(f, k + 0.5);
        const been = r?.after === "tech" || (room === cur && phase === "tech");
        Pa.push({ id: `t-${room}`, a: lit, b: tech, st: been ? "lit" : "fog" });
        if (been)
          T.push({ id: `tech-${room}`, c: tech, h: 0.24, tone: "teal", st: room === cur && phase === "tech" ? "here" : "lit", door, info: { title: `Tech Stop after room ${room}`, sub: `Level ${f.level}: ${f.title}`, lines: ["A workshop landing between rooms."] } });
        from = tech;
      } else from = lit;
    }
    // the Decon Bay at the end of the floor
    const guard = map.find((m) => m.room === f.first + n - 1);
    const decon = midAt(f, n);
    const deconHere = cur === f.first + n - 1 && (phase === "decon" || phase === "win");
    const deconDone = guard?.after === "deeper" || guard?.after === "clean";
    Pa.push({ id: `d-${f.level}`, a: from, b: decon, st: deconDone || deconHere ? "lit" : "fog" });
    T.push({
      id: `decon-${f.level}`,
      c: decon,
      h: 0.72,
      tone: "gold",
      st: deconHere ? "here" : deconDone ? "lit" : "fog",
      door,
      glyph: deconHere || deconDone ? "contam" : undefined,
      glyphTone: "var(--accent)",
      label: guard?.after === "deeper" && f.level < curLevel ? undefined : "DECON BAY",
      info: { title: `Decon Bay · Level ${f.level}`, sub: f.title, lines: [guard?.after === "deeper" ? "You went deeper." : guard?.after === "clean" ? "You got clean here." : deconHere ? "You are here: deeper, or clean." : "Past the guardian. Gold light under the door."] },
    });
    if (guard?.after === "deeper" && f.level < curLevel) stairs.push({ level: f.level, a: decon, b: { x: decon.x, y: decon.y + DROP }, lit: true });
    tiles.push(T);
    paths.push(Pa);

    // where Jubey stands
    if (f.level === curLevel) {
      const k = cur - f.first;
      const r = map.find((m) => m.room === cur);
      if (state.revisit) {
        // v1.8: back in a hall you passed by, maybe on a floor above
        const rv = state.revisit;
        const rf = floors.find((x) => rv.room >= x.first && rv.room < x.first + n);
        if (rf) marker = hallAt(rf, rv.room - rf.first, rv.risky ? 1 : 0);
      } else if (phase === "route") marker = choosing !== null ? hallAt(f, k, choosing ? 1 : 0) : k === 0 ? midAt(f, -0.6) : midAt(f, k - 0.34);
      else if (phase === "tech") marker = midAt(f, k + 0.5);
      else if (deconHere) marker = decon;
      else if (r?.took && phase !== "dead") marker = hallAt(f, k, r.took === "red" ? 1 : 0); // where Jubey fell, the skull says it
    }
  }

  // the box around everything
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const grow = (p: Pt, rx = 0, top = 0, bottom = 0) => {
    x0 = Math.min(x0, p.x - rx);
    x1 = Math.max(x1, p.x + rx);
    y0 = Math.min(y0, p.y - top);
    y1 = Math.max(y1, p.y + bottom);
  };
  for (const f of floors) for (const c of plateCorners(f)) grow(c, 4, 14, PLATE + 4);
  for (const T of tiles) for (const t of T) grow(t.c, TW * t.h + 2, TH * t.h + WALL + 26, TH * t.h + SLAB + 16);
  const pad = 10;
  const box = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  const first = map[0]?.room ?? cur;
  const note = mode === "full" && first > 1 && levelFor(first).number === firstLevel && first > (firstLevel - 1) * n + 1 ? `Rooms before room ${first} were not recorded: this run began before the map.` : null;
  return { floors, tiles, paths, stairs, marker, box, note };
}

function plateCorners(f: Floor): Pt[] {
  const n = RULES.deconEvery;
  const p0 = -0.6 * STEP - 0.75;
  const p1 = n * STEP + 1.05;
  const l0 = -0.78;
  const l1 = LANE + 0.78;
  return [at(f, p0, l0), at(f, p1, l0), at(f, p1, l1), at(f, p0, l1)];
}

/** The floor plate: stone, with its two front faces showing its thickness. */
function Plate({ f }: { f: Floor }) {
  const [a, b, c, d] = plateCorners(f);
  // the corner nearest the viewer is the lowest on screen
  const all = [a, b, c, d];
  const low = all.reduce((m, p) => (p.y > m.y ? p : m), all[0]);
  const i = all.indexOf(low);
  const prev = all[(i + 3) % 4];
  const next = all[(i + 1) % 4];
  const dn = (p: Pt) => ({ x: p.x, y: p.y + PLATE });
  const n = RULES.deconEvery;
  const p0 = -0.6 * STEP - 0.75;
  const p1 = n * STEP + 1.05;
  const grid: string[] = [];
  for (let l = -0.5; l <= LANE + 0.5 + 1e-6; l += (LANE + 1) / 3) grid.push(`M${pts(at(f, p0 + 0.2, l))}L${pts(at(f, p1 - 0.2, l))}`);
  for (let p = p0 + 0.6; p < p1 - 0.3; p += 0.775) grid.push(`M${pts(at(f, p, -0.62))}L${pts(at(f, p, LANE + 0.62))}`);
  return (
    <g className="mp-plate">
      <polygon points={pts(prev, low, dn(low), dn(prev))} className="mp-plate-f1" />
      <polygon points={pts(low, next, dn(next), dn(low))} className="mp-plate-f2" />
      <polygon points={pts(a, b, c, d)} className="mp-plate-top" />
      <path d={grid.join("")} className="mp-plate-grid" />
    </g>
  );
}

function Glyph({ name, at: p, tone, size = 14 }: { name: string; at: Pt; tone?: string; size?: number }) {
  const s = size / 24;
  return (
    <g transform={`translate(${(p.x - size / 2).toFixed(1)},${(p.y - size / 2).toFixed(1)}) scale(${s})`} style={{ color: tone ?? "var(--text)" }}>
      <path d={ICON_PATHS[name] ?? ICON_PATHS.target} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** One cutaway room: floor, two back walls (one with a door toward where you came from), and its slab edge. */
function RoomTile({ t, selected, onTap }: { t: Tile; selected: boolean; onTap?: () => void }) {
  const c = t.c;
  const h = t.h;
  const top = add(c, { x: 0, y: -TH * h * 2 }, 0.5);
  const right = add(c, { x: TW * h, y: 0 });
  const bottom = add(c, { x: 0, y: TH * h });
  const left = add(c, { x: -TW * h, y: 0 });
  const up = (p: Pt, k = 1) => ({ x: p.x, y: p.y - WALL * k * (h / 0.5) ** 0.6 });
  const dn = (p: Pt) => ({ x: p.x, y: p.y + SLAB });
  const wallL = [left, top, up(top), up(left)];
  const wallR = [top, right, up(right), up(top)];
  const doorWall = t.door === "L" ? wallL : wallR;
  const lerp = (a: Pt, b: Pt, k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  const door = [lerp(doorWall[0], doorWall[1], 0.34), lerp(doorWall[0], doorWall[1], 0.66), lerp(lerp(doorWall[3], doorWall[2], 0.66), lerp(doorWall[0], doorWall[1], 0.66), 0.28), lerp(lerp(doorWall[3], doorWall[2], 0.34), lerp(doorWall[0], doorWall[1], 0.34), 0.28)];
  const tap = !!onTap;
  const key = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onTap?.();
    }
  };
  const walls = t.h >= 0.4;
  const mid = (a: Pt, b: Pt) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const seams = `M${pts(mid(top, left))}L${pts(mid(bottom, right))}M${pts(mid(top, right))}L${pts(mid(bottom, left))}`;
  const panels = `M${pts(mid(left, top))}L${pts(mid(up(left), up(top)))}M${pts(mid(top, right))}L${pts(mid(up(top), up(right)))}`;
  const cls = `mp-tile t-${t.tone} s-${t.st}${selected ? " sel" : ""}${tap ? " tap" : ""}${t.fresh ? " fresh" : ""}${t.back ? " back" : ""}`;
  if (t.st === "fog") {
    return (
      <g className={cls}>
        <polygon points={pts(top, right, bottom, left)} className="mp-fog" />
      </g>
    );
  }
  return (
    <g className={cls} onClick={onTap} onKeyDown={tap ? key : undefined} tabIndex={tap ? 0 : undefined} role={tap ? "button" : undefined} aria-label={tap && t.info ? `${t.info.title}. ${t.info.lines.join(" ")}` : undefined}>
      <g className="mp-body">
        <polygon points={pts(left, bottom, dn(bottom), dn(left))} className="mp-f1" />
        <polygon points={pts(bottom, right, dn(right), dn(bottom))} className="mp-f2" />
        <polygon points={pts(top, right, bottom, left)} className="mp-floor" />
        {walls && <path d={seams} className="mp-seam" />}
        {walls && (
          <>
            <polygon points={pts(...wallL)} className="mp-wl" />
            <polygon points={pts(...wallR)} className="mp-wr" />
            <path d={panels} className="mp-seam" />
            <polygon points={pts(...door)} className="mp-door" />
            <polyline points={pts(up(left), up(top), up(right))} className="mp-trim" />
          </>
        )}
        <polygon points={pts(top, right, bottom, left)} className="mp-glow" />
      </g>
      {(selected || t.st === "pend") && <polygon points={pts(top, right, bottom, left)} className="mp-out" />}
      {(t.st === "off" || t.back) && !selected && walls && <polyline points={pts(left, bottom, right, up(right), up(top), up(left), left)} className={`mp-ghost${t.back ? " back" : ""}`} />}
      {t.hz && t.st !== "pend" && t.h >= 0.4 && (
        <g className={`mp-hz${t.hz === "cache" ? " good" : ""}`}>
          <circle cx={c.x + TW * h * 0.52} cy={c.y + 2} r={6} className="mp-hzbg" />
          <Glyph name={HAZARD_ICON[t.hz]} at={{ x: c.x + TW * h * 0.52, y: c.y + 2 }} size={8} />
        </g>
      )}
      {t.glyph && (
        <g className="mp-sign">
          <rect x={c.x - 9} y={c.y - 22} width={18} height={18} rx={3} className="mp-signbg" />
          <Glyph name={t.glyph} at={{ x: c.x, y: c.y - 13 }} tone={t.glyphTone} size={t.h < 0.4 ? 11 : 13} />
        </g>
      )}
    </g>
  );
}

/** A room's number or name, set above every room so the next room never hides it. */
function TileText({ t }: { t: Tile }) {
  // a number sits on its own room's floor; a name sits under the room
  const onFloor = !!t.num;
  const y = onFloor ? t.c.y + (t.st === "pend" ? 4 : TH * t.h * 0.62) : t.c.y + TH * t.h + (t.st === "fog" ? 12 : SLAB + 10);
  return (
    <g className={`mp-text t-${t.tone} s-${t.st}${t.fresh ? " fresh" : ""}`}>
      {t.num && (
        <text x={t.c.x} y={y} className={`mp-num${t.st === "pend" ? " pend" : ""}`} textAnchor="middle">
          {t.num}
        </text>
      )}
      {t.label && (
        <text x={t.c.x} y={onFloor ? t.c.y + TH * t.h + SLAB + 11 : y + 1} className={`mp-tag${t.st === "fog" ? " fog" : ""}`} textAnchor="middle">
          {t.label}
        </text>
      )}
    </g>
  );
}

function Corridor({ p }: { p: Path }) {
  if (p.st !== "lit") return <line x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} className={`mp-path s-${p.st}`} />;
  return (
    <g className="mp-path-lit">
      <line x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} className="mp-path s-edge" />
      <line x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} className="mp-path s-lit" />
    </g>
  );
}

/** Light spilling out of a Decon Bay, or the halls you are choosing between, across the floor. */
function Spill({ c, tone, strong }: { c: Pt; tone: "gold" | "pend"; strong: boolean }) {
  return <ellipse cx={c.x} cy={c.y + 4} rx={tone === "gold" ? 92 : 70} ry={tone === "gold" ? 46 : 34} className={`mp-spill ${tone}${strong ? " on" : ""}`} />;
}

function Stair({ a, b, lit }: { a: Pt; b: Pt; lit: boolean }) {
  const steps = 6;
  const out: ReactElement[] = [];
  for (let i = 0; i < steps; i++) {
    const k = (i + 0.5) / steps;
    const y = a.y + (b.y - a.y) * k;
    const x = a.x + Math.sin(k * Math.PI * 2) * 10;
    const w = 13;
    out.push(
      <g key={i}>
        <polygon points={pts({ x: x - w, y }, { x, y: y - w / 2 }, { x: x + w, y }, { x, y: y + w / 2 })} className="mp-step" />
        <polygon points={pts({ x: x - w, y }, { x, y: y + w / 2 }, { x, y: y + w / 2 + 3 }, { x: x - w, y: y + 3 })} className="mp-step-f" />
      </g>,
    );
  }
  return <g className={`mp-stair${lit ? " lit" : ""}`}>{out}</g>;
}

/**
 * The map itself. `route` shows the floor you are on, with this room's two halls to tap;
 * `full` shows every floor so far, each room tappable for what happened there.
 */
export function DungeonMap({
  state,
  mode,
  choosing = null,
  onPick,
  onSelect,
  selected,
}: {
  state: GameState;
  mode: "full" | "route";
  choosing?: boolean | null;
  onPick?: (risky: boolean) => void;
  onSelect?: (t: Tile | null) => void;
  selected?: string | null;
}) {
  const m = useMemo(() => buildMap(state, mode, choosing), [state, mode, choosing]);
  const { box } = m;
  return (
    <svg className={`dmap-svg ${mode}`} viewBox={`${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`} style={{ aspectRatio: `${box.w} / ${box.h}` }} role="group" aria-label={mode === "route" ? "Map of this level" : "Map of the descent"}>
      <defs>
        <radialGradient id="mp-lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3d6" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff3d6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mp-lamp-red" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff6a48" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff6a48" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mp-lamp-gold" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {m.floors.map((f, i) => (
        <g key={f.level} className="mp-floorset">
          <Plate f={f} />
          {m.tiles[i]
            .filter((t) => t.tone === "gold" && t.h > 0.5)
            .map((t) => (
              <Spill key={`s-${t.id}`} c={t.c} tone="gold" strong={t.st !== "fog"} />
            ))}
          {m.tiles[i]
            .filter((t) => t.st === "pend" && t.pickRisky === false)
            .map((t) => (
              <Spill key={`s-${t.id}`} c={add(t.c, f.L, LANE / 2)} tone="pend" strong />
            ))}
          {m.paths[i].map((p) => (
            <Corridor key={p.id} p={p} />
          ))}
          {[...m.tiles[i]]
            .sort((a, b) => a.c.y - b.c.y)
            .map((t) => (
              <RoomTile
                key={t.id}
                t={t}
                selected={selected === t.id}
                onTap={
                  mode === "route"
                    ? t.st === "pend" && onPick && t.pickRisky !== undefined
                      ? () => onPick(t.pickRisky!)
                      : undefined
                    : onSelect && t.st !== "fog"
                      ? () => onSelect(selected === t.id ? null : t)
                      : undefined
                }
              />
            ))}
          {m.tiles[i].map((t) => (t.num || t.label ? <TileText key={`x-${t.id}`} t={t} /> : null))}
          {mode === "full" && <LevelTag f={f} />}
          {m.stairs
            .filter((st) => st.level === f.level)
            .map((st) => (
              <Stair key={st.level} a={st.a} b={st.b} lit={st.lit} />
            ))}
        </g>
      ))}
      {m.marker && <Marker p={m.marker} />}
    </svg>
  );
}

function LevelTag({ f }: { f: Floor }) {
  // Engraved on the floor slab's front face, under its long front edge, reading left to right.
  const [, , c, d] = plateCorners(f);
  const left = c.x < d.x ? c : d;
  const right = left === c ? d : c;
  const deg = (Math.atan2(right.y - left.y, right.x - left.x) * 180) / Math.PI;
  const k = f.even ? 0.26 : 0.06; // an even floor's stair leaves from the left end
  const x = left.x + (right.x - left.x) * k;
  const y = left.y + (right.y - left.y) * k + PLATE / 2 + 3;
  return (
    <text x={0} y={0} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) skewY(${deg.toFixed(2)})`} className="mp-lv">
      LEVEL {f.level} · {f.title.toUpperCase()}
    </text>
  );
}

function Marker({ p }: { p: Pt }) {
  return (
    <g className="mp-marker" transform={`translate(${p.x.toFixed(1)},${p.y.toFixed(1)})`}>
      <ellipse cx={0} cy={0} rx={10} ry={5} className="mp-mk-ring" />
      <g className="mp-mk-pin">
        <path d="M0 -6 L-6 -17 A7 7 0 1 1 6 -17 Z" className="mp-mk-body" />
        <circle cx={0} cy={-19} r={2.6} className="mp-mk-dot" />
      </g>
    </g>
  );
}

export type MapTile = Tile;

/** v1.7: the full map, over everything, opened from the room chip in the top bar. */
export function MapOverlay({ state, onClose }: { state: GameState; onClose: () => void }) {
  const [sel, setSel] = useState<Tile | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const m = useMemo(() => buildMap(state, "full", null), [state]);
  useEffect(() => {
    // open on the room you are in
    const el = scroller.current;
    if (!el || !m.marker) return;
    const svg = el.querySelector("svg");
    if (!svg) return;
    const k = svg.clientWidth / m.box.w;
    el.scrollTop = Math.max(0, (m.marker.y - m.box.y) * k - el.clientHeight * 0.45);
  }, [m]);
  useEffect(() => {
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="dmap-wrap" role="dialog" aria-label="Map">
      <div className="dmap-head">
        <Icon name="map" size={18} />
        <h2>Map</h2>
        <span className="dmap-sub">Room {state.room} · {levelFor(Math.max(1, state.room)).title}</span>
        <button className="ib" onClick={onClose} aria-label="Close the map">
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="dmap-scroll" ref={scroller}>
        {m.note && <p className="dmap-note">{m.note}</p>}
        <DungeonMap state={state} mode="full" selected={sel?.id ?? null} onSelect={setSel} />
        <p className="dmap-legend">
          <span className="lg lit">Taken</span>
          <span className="lg off">Passed by</span>
          <span className="lg red">Red hall</span>
          <span className="lg gold">Decon Bay</span>
          <span className="lg back">Gone back</span>
          <span className="lg wrong">Wrong Hallway</span>
        </p>
      </div>
      {sel?.info && (
        <div className={`dmap-card t-${sel.tone} s-${sel.st}`} role="status">
          <button className="ib" onClick={() => setSel(null)} aria-label="Close">
            <Icon name="close" size={14} />
          </button>
          <h3>{sel.info.title}</h3>
          <div className="dmap-cardsub">{sel.info.sub}</div>
          {sel.info.lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      )}
    </div>
  );
}
