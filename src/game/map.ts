// v1.7: the dungeon map (Prompt 22). Every room's two halls as they were offered,
// the one you took and what happened in it. The hall you passed by stays on the map
// with what a later ability needs to send you back into it. Nothing here changes play:
// the reducer calls mapAfter once an action is done, and it only writes down what the
// action decided.

import { label, type UnitKind } from "./data";
import { GIANT_NAMES } from "./giants";
import { isGuardianRoom, levelFor } from "./levels";
import type { Action, GameState, MapNote, MapRoom } from "./state";

const FIGHTS: MapNote["k"][] = ["fight", "giant", "riflemen", "guardian"];

export function mapRoomAt(state: GameState, room: number): MapRoom | undefined {
  return state.map?.find((r) => r.room === room);
}

/** "Light ×2, Infested": the kinds in a pack, most common first. */
export function packText(kinds: UnitKind[]): string {
  const n = new Map<string, number>();
  for (const k of kinds) {
    const name = label(k).replace(/ Mech$/, "");
    n.set(name, (n.get(name) ?? 0) + 1);
  }
  return [...n.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, c]) => (c > 1 ? `${name} ×${c}` : name))
    .join(", ");
}

function note(r: { notes?: MapNote[] }, n: MapNote) {
  const notes = (r.notes ??= []);
  if (notes.some((x) => x.k === n.k && x.t === n.t)) return;
  notes.push(n);
}

/**
 * Writes down what an action decided. `eventTitle` names an event that has just opened
 * (the reducer passes one that never touches the live state).
 */
export function mapAfter(prev: GameState, state: GameState, action: Action, eventTitle: (s: GameState) => string | null) {
  // A Decon Bay's choice belongs to the room it followed, even when going deeper has already opened the next.
  if (action.type === "decon" && prev.phase === "decon" && state.phase !== "decon") {
    const was = mapRoomAt(state, prev.room);
    if (was) was.after = action.deeper ? "deeper" : "clean";
  }
  // A room's halls open: both go on the map, undecided.
  if (state.phase === "route" && state.room > 0 && (prev.phase !== "route" || prev.room !== state.room) && !mapRoomAt(state, state.room)) {
    (state.map ??= []).push({
      room: state.room,
      level: levelFor(state.room).number,
      ...(isGuardianRoom(state.room) ? { guardian: true } : {}),
      pack: [...state.nextPack],
      ...(state.halls ? { hz: { ...state.halls } } : {}), // v1.8
    });
  }
  const room = mapRoomAt(state, state.room);
  if (!room) return;
  if (action.type === "pickPath" && prev.phase === "route" && state.phase !== "route") room.took = action.risky ? "red" : "normal";
  // v1.8: while you are back in a hall you passed by, what happens is written on that hall
  const back = state.revisit ? mapRoomAt(state, state.revisit.room)?.back : undefined;
  const cur: { notes?: MapNote[]; fell?: boolean } = back ?? room;
  if (state.phase === "event" && state.event && (prev.phase !== "event" || prev.event?.id !== state.event.id)) {
    const t = eventTitle(state);
    const id = state.event.id;
    if (t && id.startsWith("hw-") && !back) {
      // v1.8: a Wrong Hallway's rooms branch off the hall
      const wh = (room.wh ??= []);
      if (wh.at(-1) !== t) wh.push(t);
    } else if (t) note(cur, { k: id === "nightmare" ? "nm" : "event", t });
  }
  if (state.phase === "player" && prev.phase !== "player" && !cur.notes?.some((n) => FIGHTS.includes(n.k))) {
    const foes = [...state.units.filter((u) => u.side === "enemy" && u.hp > 0).map((u) => u.kind), ...state.queue];
    if (state.giant && !state.giant.gone) note(cur, { k: "giant", t: GIANT_NAMES[state.giant.kind] });
    else if (foes.includes("rifleman")) note(cur, { k: "riflemen", t: "The Riflemen" });
    else if (state.lvl.guardianRoom && !back) note(cur, { k: "guardian", t: levelFor(state.room).guardian.title });
    else if (foes.length) note(cur, { k: "fight", t: packText(foes) });
  }
  if (state.phase === "tech" && prev.phase !== "tech" && !room.after) room.after = "tech";
  if (state.phase === "dead" && prev.phase !== "dead") cur.fell = true;
}

/** How a giant or guardian fight ended, written as the room's reward opens (before the giant is cleared away). */
export function mapFightEnd(state: GameState) {
  const cur = mapRoomAt(state, state.room);
  const n = cur?.notes?.find((x) => x.k === "giant" || x.k === "guardian");
  if (!n || n.x) return;
  if (n.k === "giant") {
    if (state.giant?.fell) n.x = "fell";
    else if (state.giant?.gone) n.x = "left";
  } else if (state.lvl.guardianDown) n.x = "beaten";
}

/** v1.7: the halls you passed by, with what waited behind them. For a later ability that sends you back. */
export function unchosenHalls(state: GameState): { room: number; level: number; risky: boolean; pack: UnitKind[] }[] {
  return (state.map ?? []).filter((r) => r.took && !r.back).map((r) => ({ room: r.room, level: r.level, risky: r.took === "normal", pack: [...(r.pack ?? [])] }));
}
