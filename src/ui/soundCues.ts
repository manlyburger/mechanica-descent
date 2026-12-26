// v1.8: which sound goes with which change in the game. Reads two states, plays, changes nothing.
import { useEffect, useRef } from "react";
import type { GameState } from "../game/engine";
import { setSound, sfx, unlockSound } from "./sound";
import type { Prefs } from "./prefs";

const hpSum = (s: GameState, side: "enemy" | "friendly") => s.units.filter((u) => u.side === side && u.hp > 0).reduce((n, u) => n + u.hp, 0);
const count = (s: GameState) => s.units.filter((u) => u.side === "enemy" && u.hp > 0).length;
const jub = (s: GameState) => s.units.find((u) => u.kind === "jubey")?.hp ?? 0;

export function cues(p: GameState, s: GameState) {
  if (s.phase === "dead" && p.phase !== "dead") return sfx("death");
  if (s.phase === "player" && p.phase !== "player") {
    if (s.giant && s.giant.id !== p.giant?.id) sfx("giant");
    else if (p.phase !== "route") sfx("door");
    if (s.units.some((u) => u.champ && u.hp > 0)) setTimeout(() => sfx("elite"), 260);
    if (s.revisit && !p.revisit) sfx("back");
    return;
  }
  if (s.phase === "player" && p.phase === "player") {
    if (s.hand.length < p.hand.length && s.turn === p.turn) sfx("card");
    if (jub(s) < jub(p)) sfx("hurt");
    if (count(s) < count(p)) sfx("kill");
    else if (hpSum(s, "enemy") < hpSum(p, "enemy")) sfx("hit");
    if (s.turn > p.turn) setTimeout(() => sfx("turn"), 120);
  }
  if (s.phase === "reward" && p.phase !== "reward") sfx(s.relicNew ? "relic" : "reward");
  if ((s.upgrades ?? 0) > (p.upgrades ?? 0)) sfx("anvil"); // v1.9
  if (s.phase === "decon" && p.phase !== "decon") sfx("decon");
  const spins = s.dragon?.spins ?? 0;
  if (spins > (p.dragon?.spins ?? 0)) {
    sfx("spin");
    const tier = s.dragon?.last?.tier;
    // the reels run about a second and a half before a jackpot shows
    if (tier === "wake") setTimeout(() => sfx("wake"), 1500);
    else if (tier === "hoard") setTimeout(() => sfx("jackpot"), 1500);
  }
}

/** Wire sound to the app: settings, the first tap that unlocks audio, button taps, and game changes. */
export function useSound(state: GameState, prefs: Prefs) {
  const prev = useRef<GameState | null>(null);
  useEffect(() => setSound(prefs.sound, prefs.volume, prefs.hum), [prefs.sound, prefs.volume, prefs.hum]);
  useEffect(() => {
    const unlock = () => unlockSound();
    const tap = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("button")) sfx("tap");
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("click", tap, true);
    return () => {
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("click", tap, true);
    };
  }, []);
  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (p && p !== state) cues(p, state);
  }, [state]);
}
