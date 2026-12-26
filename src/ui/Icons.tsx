// v1.5: a small icon set, drawn on a 24 x 24 grid in the current text colour.
// Placeholders in the house style; swap any path for drawn art later.

const P: Record<string, string> = {
  energy: "M13 2L4 14h7l-1 8l9-12h-7z",
  scrap: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1",
  hp: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  armor: "M12 2l8 3v6c0 5.5-3.4 9.3-8 11c-4.6-1.7-8-5.5-8-11V5z",
  block: "M12 2l8 3v6c0 5.5-3.4 9.3-8 11c-4.6-1.7-8-5.5-8-11V5zM8 12h8M12 8v8",
  threat: "M2 12s4-7 10-7s10 7 10 7s-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z",
  madness: "M12 12m-1 0a1 1 0 1 0 2 0a3 3 0 1 0-6 0a5 5 0 1 0 10 0a7 7 0 1 0-14 0",
  teeth: "M3 6h18l-2 5l-2-3l-2 4l-3-4l-3 4l-2-4l-2 3zM5 14l2 4l2-3l3 4l3-4l2 3l2-4",
  // v1.6: a dragon token (a scale-stamped coin), a giant, a chain, a landing
  dragon: "M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20zM7 9l5 3l5-3M7 13l5 3l5-3",
  giant: "M5 22V10l3-4h8l3 4v12M9 10h1M14 10h1M9 15h6",
  chain: "M9 15l6-6M7 17a3 3 0 0 1 0-4l2-2a3 3 0 0 1 4 0M17 7a3 3 0 0 1 0 4l-2 2a3 3 0 0 1-4 0",
  land: "M2 16h20M5 12l7-8l7 8M12 4v12",
  contam: "M12 2c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12zM9 15a3 3 0 0 0 3 3",
  cash: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM14.5 8.5c-.6-.9-1.5-1.3-2.5-1.3c-1.7 0-2.8.9-2.8 2.2c0 3 5.6 1.6 5.6 4.6c0 1.3-1.2 2.3-2.8 2.3c-1.2 0-2.2-.5-2.8-1.4M12 5.5v1.7M12 16.3v2",
  rs: "M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h6",
  depth: "M6 4l6 6l6-6M6 11l6 6l6-6M10 21h4",
  deck: "M7 4h11v15H7zM4 7v14h11",
  discard: "M6 5h11v15H6zM9 12h5M12 9l3 3l-3 3",
  log: "M4 6h16M4 11h16M4 16h10",
  menu: "M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6zM12 1.5l2 3.5l4-1l.5 4l3.5 2l-2 3.5l2 3.5l-3.5 2l-.5 4l-4-1l-2 3.5l-2-3.5l-4 1l-.5-4l-3.5-2l2-3.5l-2-3.5l3.5-2l.5-4l4 1z",
  rules: "M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6",
  codes: "M8 6l-5 6l5 6M16 6l5 6l-5 6M13 4l-2 16",
  crew: "M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM4 21c1-4 4-6 8-6s7 2 8 6",
  close: "M5 5l14 14M19 5L5 19",
  target: "M12 3v4M12 17v4M3 12h4M17 12h4M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10z",
  missile: "M4 20l4-4M14 4l6-1l-1 6l-9 9l-5-5zM8 12l4 4",
  shell: "M3 19C6 8 14 5 21 9M17 5l4 4l-4 3",
  eject: "M12 3l6 7H6zM6 14h12v3H6zM8 21h8",
  reload: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  chase: "M4 6l6 6l-6 6M12 6l6 6l-6 6",
  stun: "M13 2l-7 12h5l-2 8l9-13h-6z",
  foam: "M8 14a4 4 0 1 0 0 1M15 9a3 3 0 1 0 0 1M17 17a2.5 2.5 0 1 0 0 1",
  burn: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7c2 1 3 3 3 5c1-2 1-6 1-10z",
  pin: "M7 3v9a5 5 0 0 0 10 0V3M7 3h3v9a2 2 0 0 0 4 0V3h3",
  grip: "M6 4v8l3 3v6M18 4v8l-3 3v6M6 8h3M15 8h3M9 15h6",
  plug: "M7 7h10v10H7zM7 7l10 10M17 7L7 17M3 12h4M17 12h4",
  watch: "M2 12s4-7 10-7s10 7 10 7s-4 7-10 7S2 12 2 12zM12 8v8M8 12h8",
  mark: "M12 3l9 16H3zM12 9v4M12 16v.5",
  walk: "M4 12h13M13 7l5 5l-5 5",
  wrench: "M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 0-2-2z",
  skull: "M12 3a8 8 0 0 0-5 14v3h10v-3a8 8 0 0 0-5-14zM9 11a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3zM15 11a1.5 1.5 0 1 0 0 3a1.5 1.5 0 0 0 0-3z",
  hex: "M12 2l9 5v10l-9 5l-9-5V7z",
  cap: "M5 8h14v8H5zM8 8V5h8v3M8 16v3M16 16v3",
  wait: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7v5l3 3",
  press: "M4 4h16v4H4zM12 8v6M7 14h10l-1 3H8zM3 21h18",
  map: "M3 6l6-3l6 3l6-3v15l-6 3l-6-3l-6 3zM9 3v15M15 6v15", // v1.7
  diamond: "M12 3l8 9l-8 9l-8-9z", // v1.7: a guardian on the map
  fog: "M3 8h13M6 12h15M3 16h11M9 20h9", // v1.8: hall hazards and going back
  dark: "M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  cache: "M3 8l9-4l9 4v9l-9 4l-9-4zM3 8l9 4l9-4M12 12v9",
  back: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
};
/** v1.7: the raw paths, for drawing these icons inside a larger SVG (the dungeon map). */
export const ICON_PATHS = P;
const FILLED = new Set(["energy", "hp", "stun", "burn", "block", "armor"]);

export function Icon({ name, size = 14, className }: { name: keyof typeof P | string; size?: number; className?: string }) {
  const d = P[name] ?? P.target;
  const fill = FILLED.has(name);
  return (
    <svg className={`ico ${className ?? ""}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={fill ? 0 : 2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
