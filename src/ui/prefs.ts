// v1.5: interface preferences. Screen-only: they never touch the game state, saves or run codes.
import { useEffect, useState } from "react";

/** Each theme is a block of variables in theme.css. Add one there, then list it here. */
export const THEMES = [
  { id: "descent", name: "Descent", note: "Soot, ivory and Decon gold" },
  { id: "seabase", name: "Seabase", note: "Mechanica Tactical's ink and cyan" },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];

export interface Prefs {
  theme: ThemeId;
  text: 0.92 | 1 | 1.12; // text scale
  lines: boolean; // attack lines across the lanes
  calm: boolean; // no animation
}
const KEY = "mechanica-descent-ui";
const DEFAULTS: Prefs = { theme: "descent", text: 1, lines: true, calm: false };

export function readPrefs(): Prefs {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw === "object") {
      const p = { ...DEFAULTS, ...raw } as Prefs;
      if (!THEMES.some((t) => t.id === p.theme)) p.theme = DEFAULTS.theme;
      if (![0.92, 1, 1.12].includes(p.text)) p.text = 1;
      return p;
    }
  } catch {
    /* storage unavailable */
  }
  return { ...DEFAULTS };
}

export function usePrefs(): [Prefs, (p: Partial<Prefs>) => void] {
  const [prefs, set] = useState<Prefs>(readPrefs);
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.style.setProperty("--fs", String(prefs.text));
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }, [prefs]);
  return [prefs, (p) => set((old) => ({ ...old, ...p }))];
}

/** The build shown in Settings. Bump with package.json and the page title. */
export const BUILD = "v1.7";
