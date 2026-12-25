// v1.0: card art, with placeholders until Anthony's drawings go in.
//
// To swap in a drawing, save it as src/art/cards/<CARD ID>.png (or .jpg,
// .webp, .svg), for example src/art/cards/GUN.png for Machine Gun. The build
// picks it up with no code change, and the placeholder disappears. Card ids
// are the keys of CARDS in src/game/data.ts. Unit portraits work the same
// way in src/art/units/<unit kind>.png (keys of UNITS); a tile shows one only
// when a drawing is there (enemy tiles get a placeholder band until then).
//
// Art boxes are 5:3 (wider than tall). Anything close to that crops cleanly;
// the image is centred and cropped to fill.

import { CARDS, type CardId, type Category, type UnitKind } from "../game/data";

const files = (glob: Record<string, unknown>) => {
  const out: Record<string, string> = {};
  for (const [path, url] of Object.entries(glob)) {
    const name = path.split("/").pop()!.replace(/\.[^.]+$/, "");
    out[name] = url as string;
  }
  return out;
};

const CARD_FILES = files(import.meta.glob("../art/cards/*.{png,jpg,jpeg,webp,svg}", { eager: true, query: "?url", import: "default" }));
const UNIT_FILES = files(import.meta.glob("../art/units/*.{png,jpg,jpeg,webp,svg}", { eager: true, query: "?url", import: "default" }));

export function cardArtUrl(id: CardId): string | undefined {
  return CARD_FILES[id] ?? CARD_FILES[id.toLowerCase()];
}
export function unitArtUrl(kind: UnitKind): string | undefined {
  return UNIT_FILES[kind];
}

/** v1.5: placeholder colours by first category, read from the theme (see theme.css). */
export const CAT_VAR: Record<Category, string> = {
  Attack: "--c-attack",
  Defense: "--c-defense",
  Utility: "--c-utility",
  "Machine Ally": "--c-machine",
  Attachment: "--c-attach",
  Equipment: "--c-equip",
  Consumable: "--c-consumable",
  Structure: "--c-structure",
  Reaction: "--c-reaction",
  "Encounter Modifier": "--c-modifier",
  Nightmare: "--c-night",
  "Auto-Deploy": "--c-auto",
};
const TONE: Record<Category, [string, string]> = Object.fromEntries(
  (Object.keys(CAT_VAR) as Category[]).map((k) => [k, [`color-mix(in srgb, var(${CAT_VAR[k]}) 24%, var(--plate-solid))`, `var(${CAT_VAR[k]})`]]),
) as Record<Category, [string, string]>;

/** One simple glyph per category, drawn in a 100 x 60 box. */
function Glyph({ cat, c }: { cat: Category; c: string }) {
  const s = { stroke: c, strokeWidth: 3, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (cat) {
    case "Attack":
      return (
        <g {...s}>
          <circle cx="50" cy="30" r="14" />
          <path d="M50 8v10M50 42v10M28 30h10M62 30h10" />
        </g>
      );
    case "Defense":
      return <path {...s} d="M50 10l16 6v12c0 11-7 18-16 22c-9-4-16-11-16-22V16z" />;
    case "Utility":
      return <path {...s} d="M38 46l16-16M58 14a8 8 0 1 0 8 8l-6 2l-4-4z" />;
    case "Machine Ally":
      return (
        <g {...s}>
          <rect x="36" y="16" width="28" height="22" rx="3" />
          <path d="M44 26h2M54 26h2M42 38v8M58 38v8M50 10v6" />
        </g>
      );
    case "Attachment":
      return <path {...s} d="M36 14v14a14 14 0 0 0 28 0V14M36 22h8M56 22h8" />;
    case "Equipment":
      return (
        <g {...s}>
          <circle cx="50" cy="30" r="8" />
          <path d="M50 12v6M50 42v6M32 30h6M62 30h6M38 18l4 4M58 38l4 4M62 18l-4 4M38 42l4-4" />
        </g>
      );
    case "Consumable":
      return <path {...s} d="M42 14h16M44 14v6l-4 6v20h20V26l-4-6v-6" />;
    case "Structure":
      return <path {...s} d="M30 46h40M32 46V22h36v24M32 34h36M50 22v12M41 34v12M59 34v12" />;
    case "Reaction":
      return <path {...s} d="M54 10L40 32h10l-4 18l14-22H50z" />;
    case "Encounter Modifier":
      return <path {...s} d="M38 50V14h24v36M38 50h24M56 32h1" />;
    case "Nightmare":
      return (
        <g {...s}>
          <path d="M28 30c8-12 36-12 44 0c-8 12-36 12-44 0z" />
          <circle cx="50" cy="30" r="5" />
        </g>
      );
    case "Auto-Deploy":
      return (
        <g {...s}>
          <path d="M34 42h32l-4-10H38z" />
          <path d="M50 32V22M44 16l6 6l6-6" />
        </g>
      );
  }
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A plain placeholder: the card's category colour and glyph, its initials, and a few hatch lines seeded by its id. */
export function PlaceholderArt({ id }: { id: CardId }) {
  const def = CARDS[id];
  if (def.set === "MT") return <MtArt id={id} />;
  const cat = def.cats[0];
  const [bg, fg] = TONE[cat];
  const h = hash(id);
  const angle = (h % 5) * 18 - 36;
  const initials = def.name
    .split(/[\s-]+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join("");
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" className="art-ph" role="img" aria-label={`${def.name} (placeholder art)`}>
      <rect width="100" height="60" style={{ fill: bg }} />
      <g opacity="0.18" style={{ stroke: fg }} strokeWidth="1" transform={`rotate(${angle} 50 30)`}>
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={-20 + i * 16 + (h % 7)} y1="-20" x2={-20 + i * 16 + (h % 7)} y2="80" />
        ))}
      </g>
      {def.cats.includes("Nightmare") && cat !== "Nightmare" && <rect width="100" height="60" fill="none" stroke="#b03030" strokeWidth="3" />}
      <Glyph cat={cat} c={fg} />
      <text x="94" y="55" textAnchor="end" fontSize="10" fontWeight="700" style={{ fill: fg }} opacity="0.55" fontFamily="inherit">
        {initials}
      </text>
    </svg>
  );
}

/**
 * v1.5: the MT set's placeholder, a blueprint plate in Mechanica Tactical's cyan:
 * a grid, the part the card is about, and the mech it comes from. Replace with a
 * drawing the same way as any card (src/art/cards/MT_CANNON.png and so on).
 */
const MT_GLYPH: Partial<Record<CardId, string>> = {
  MT_CANNON: "M18 34h40l6-5h18v10H64l-6-5M30 34v8h10v-8M14 30h6v8h-6z",
  MT_ROCKET: "M20 30h44l12 4l-12 4H20zM26 26l-8-4v16l8-4M64 30v8",
  MT_TUBE: "M20 28h50v12H20zM70 30l6 2v4l-6 2M28 34h34",
  MT_GRIP: "M36 18v14l8 8v8M64 18v14l-8 8v8M36 24h-8M64 24h8M44 40h12M47 46l3 4l3-4",
  MT_DISCHARGE: "M54 12L38 34h10l-6 16l18-24H50z",
  MT_BARREL: "M18 34h34M52 28h10v12H52zM62 30c6-4 12 0 14 4c-2 4-8 8-14 4M66 34h.5",
  MT_DISABLER: "M30 40a6 6 0 1 0 0 1M50 30a6 6 0 1 0 0 1M70 40a6 6 0 1 0 0 1M30 34v-4h4M50 24v-4h4M70 34v-4h4",
  MT_BURST: "M20 34h20M46 30h14M66 26h10M40 34l4-1M60 30l4-1",
  MT_PLUME: "M22 38c0-8 10-12 16-8c2-8 16-8 18 0c6-4 16 0 14 8c4 4 0 10-6 10H28c-6 0-10-6-6-10z",
  MT_RACK: "M24 22h52v24H24zM30 28h8v4h-8zM46 28h8v4h-8zM62 28h8v4h-8zM34 38h6v4h-6zM54 38h6v4h-6z",
  MT_NAILS: "M30 22h40l6 12H24zM28 34l-4 12M40 34l-2 12M50 34v12M60 34l2 12M72 34l4 12",
  MT_DISARM: "M26 40l12-10l10 2l8-8M56 24l6-2l4 4l-2 6M48 32l20 12",
  MT_BORROWED: "M24 30h34l4 4h10v6H60l-4-4H34v6h-6v-6h-4z",
  MT_CHAINSAW: "M20 30h44a6 6 0 0 1 0 12H20zM24 28l3-3l3 3l3-3l3 3l3-3l3 3l3-3l3 3l3-3l3 3l3-3l3 3M24 44l3 3l3-3l3 3l3-3l3 3l3-3l3 3l3-3l3 3l3-3l3 3l3-3",
  MT_COVER: "M34 14h32v30l-16 8l-16-8zM42 24h16M42 32h16",
  MT_COMMIT: "M20 34h24M36 26l10 8l-10 8M50 34h24M66 26l10 8l-10 8",
  MT_BLITZ: "M18 34h20M24 28h16M30 40h10M44 20l20 14l-20 14",
  MT_TRIANG: "M50 14l26 36H24zM50 14v36M24 50l39-18M76 50L37 32",
  MT_WATCH: "M18 34s12-14 32-14s32 14 32 14s-12 14-32 14s-32-14-32-14zM50 26v16M42 34h16",
  MT_MAGNET: "M34 16v18a16 16 0 0 0 32 0V16h-10v18a6 6 0 0 1-12 0V16zM34 22h10M56 22h10",
  MT_WING: "M40 14h20l4 14H36zM36 28h-10v8h10M64 28h10v8H64M42 28l-4 18M58 28l4 18M46 18h8",
};
export function MtArt({ id }: { id: CardId }) {
  const def = CARDS[id];
  const g = MT_GLYPH[id] ?? MT_GLYPH.MT_WING!;
  const label = (def.frame ?? "MT").toUpperCase();
  const fs = Math.min(6.5, (88 / label.length - 0.4) / 0.96); // Michroma runs about 0.96 em a letter: long chassis names shrink to fit
  return (
    <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" className="art-ph mt" role="img" aria-label={`${def.name} (placeholder art)`}>
      <rect width="100" height="60" style={{ fill: "color-mix(in srgb, var(--c-mt) 12%, #050d14)" }} />
      <g style={{ stroke: "var(--c-mt)" }} strokeWidth="0.4" opacity="0.35">
        {Array.from({ length: 11 }, (_, i) => <line key={"v" + i} x1={i * 10} y1="0" x2={i * 10} y2="60" />)}
        {Array.from({ length: 7 }, (_, i) => <line key={"h" + i} x1="0" y1={i * 10} x2="100" y2={i * 10} />)}
      </g>
      <path d={g} fill="none" style={{ stroke: "var(--c-mt)" }} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <text x="4" y="56" fontSize={fs.toFixed(2)} letterSpacing="0.4" style={{ fill: "var(--c-mt)" }} opacity="0.8" fontFamily="Michroma, sans-serif">
        {label}
      </text>
      <text x="96" y="9" textAnchor="end" fontSize="7" fontWeight="700" style={{ fill: "var(--c-mt)" }} fontFamily="Michroma, sans-serif">
        MT
      </text>
    </svg>
  );
}

export function CardArt({ id }: { id: CardId }) {
  const url = cardArtUrl(id);
  return <span className="art">{url ? <img src={url} alt="" draggable={false} /> : <PlaceholderArt id={id} />}</span>;
}

/**
 * v1.2: enemy tiles get a placeholder band until a drawing goes in
 * src/art/units: a family colour and a small silhouette, so a Scout reads
 * differently from a Gunner at a glance. Friendly tiles stay plain.
 */
type Family = "basic" | "heavy" | "infested" | "drone" | "rare" | "hunter" | "nightmare";
const FAMILY: Partial<Record<UnitKind, Family>> = {
  light: "basic", scout: "basic", gunner: "basic", shieldmech: "basic", mortar: "basic", rifleman: "basic",
  lvl2: "heavy", powered: "heavy", frame: "heavy",
  infested: "infested", zombie: "infested", deadframe: "infested", patient: "infested",
  drone: "drone", mimic: "drone",
  hunter: "hunter", tracker: "hunter", predator: "hunter",
  nightmare: "nightmare", casket: "nightmare",
};
const FAMILY_TONE: Record<Family, [string, string]> = {
  basic: ["#3a2a18", "#d6a85a"],
  heavy: ["#3a1f16", "#e08a5a"],
  infested: ["#2a1410", "#b8584a"],
  drone: ["#1d2626", "#8fbfb8"],
  rare: ["#28203a", "#b9a0e0"],
  hunter: ["#2a2412", "#e0c860"],
  nightmare: ["#2a0e0e", "#d04040"],
};

/** Silhouettes in a 100 x 30 box: a body, then what sets the kind apart. */
function Silhouette({ kind, fam, c }: { kind: UnitKind; fam: Family; c: string }) {
  const f = { fill: c };
  const s = { stroke: c, strokeWidth: 2.5, fill: "none", strokeLinecap: "round" as const };
  const torso = <path {...f} d="M42 8h16l2 12H40z" />;
  const legs = <path {...s} d="M45 20l-3 9M55 20l3 9" />;
  switch (kind) {
    case "light":
      return <g>{torso}{legs}<path {...s} d="M58 13h14" /></g>;
    case "scout":
      return <g><path {...f} d="M45 9h10l2 10H43z" /><path {...s} d="M47 19l-4 10M53 19l4 10M55 9l6-7M61 2h3" /></g>;
    case "gunner":
      return <g>{torso}{legs}<path {...s} strokeWidth="4" d="M60 12h22M60 16h18" /></g>;
    case "shieldmech":
      return <g>{torso}{legs}<path {...f} d="M24 5h10v22H24z" opacity="0.9" /></g>;
    case "mortar":
      return <g>{torso}{legs}<path {...s} strokeWidth="4" d="M56 10l12-8" /></g>;
    case "rifleman":
      return <g>{torso}{legs}<path {...s} d="M58 12l20-4" /></g>;
    case "lvl2":
    case "powered":
      return <g><path {...f} d="M36 5h28l3 16H33z" /><path {...s} strokeWidth="3.5" d="M42 21l-4 8M58 21l4 8M67 10h12M33 10H21" /></g>;
    case "drone":
    case "mimic":
      return <g><circle {...f} cx="50" cy="16" r="5" /><path {...s} d="M36 9h10M54 9h10M41 9v5M59 9v5" /></g>;
    case "infested":
      return <g>{torso}{legs}<path {...s} d="M40 12c-6 2-8 8-14 8M60 10c6 0 8-6 14-6M58 20c4 4 8 4 12 8" /></g>;
    case "zombie":
    case "deadframe":
      return <g><path {...f} d="M44 11h16l1 11H41z" transform="rotate(14 50 16)" /><path {...s} d="M45 22l-5 7M56 22l1 7M61 14l9 8" /></g>;
  }
  if (fam === "hunter") return <g><path {...f} d="M38 12l12-6l12 6l-4 8H42z" /><path {...s} d="M42 20l-6 9M58 20l6 9M30 12h6M64 12h6" /></g>;
  if (fam === "nightmare") return <g><path {...s} d="M30 16c8-12 32-12 40 0c-8 12-32 12-40 0z" /><circle {...f} cx="50" cy="16" r="4" /></g>;
  return <g>{torso}{legs}</g>;
}

/** v1.5: your side's placeholders, in the theme's accent (Jubey) and teal (machines). */
function FriendSilhouette({ kind }: { kind: UnitKind }) {
  const s = { strokeWidth: 2.5, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "jubey":
      return (
        <g style={{ stroke: "var(--accent)", fill: "var(--accent)" }}>
          <path d="M36 8h24l4 12H32z" />
          <path {...s} d="M40 20l-3 9M56 20l3 9M60 10l10-6l8 4M78 8v8" />
          <circle cx="44" cy="13" r="1.6" style={{ fill: "var(--bg)" }} />
        </g>
      );
    case "robobuddy":
      return (
        <g style={{ stroke: "var(--info)", fill: "var(--info)" }}>
          <circle cx="50" cy="15" r="8" />
          <path {...s} d="M44 23l-3 5M56 23l3 5M50 7V3" />
          <circle cx="47" cy="14" r="1.5" style={{ fill: "var(--bg)" }} />
          <circle cx="53" cy="14" r="1.5" style={{ fill: "var(--bg)" }} />
        </g>
      );
    case "frame":
    case "mf01":
      return (
        <g style={{ stroke: kind === "mf01" ? "var(--c-mt)" : "var(--info)", fill: kind === "mf01" ? "var(--c-mt)" : "var(--info)" }}>
          <path d="M42 6h16l3 12H39z" />
          <path {...s} d="M39 11h-10v6M61 11h10v6M44 18l-3 10M56 18l3 10" />
        </g>
      );
    case "bulkhead":
    case "beacon":
    case "pod":
    case "gunnest":
      return <path style={{ stroke: "var(--c-structure)" }} {...s} d="M30 26V8h40v18M30 14h40M40 8v18M60 8v18" />;
    case "clampjaw":
      return <path style={{ stroke: "var(--info)" }} {...s} d="M40 6v10l6 6v6M60 6v10l-6 6v6M40 10h-6M60 10h6" />;
    case "pilot":
      return <path style={{ stroke: "var(--accent)" }} {...s} d="M50 5a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM42 28c1-6 4-10 8-10s7 4 8 10" />;
    default:
      return (
        <g style={{ stroke: "var(--info)", fill: "var(--info)" }}>
          <rect x="40" y="7" width="20" height="13" rx="2" />
          <path {...s} d="M44 20v8M56 20v8M50 7V3" />
        </g>
      );
  }
}

export function UnitArt({ kind, enemy }: { kind: UnitKind; enemy?: boolean }) {
  const url = unitArtUrl(kind);
  if (url)
    return (
      <span className="uart">
        <img src={url} alt="" draggable={false} />
      </span>
    );
  if (!enemy)
    return (
      <span className="uart ph friend" aria-hidden="true">
        <svg viewBox="16 -2 68 34" preserveAspectRatio="xMidYMid meet">
          <FriendSilhouette kind={kind} />
        </svg>
      </span>
    );
  const fam = FAMILY[kind] ?? "rare";
  const [bg, fg] = FAMILY_TONE[fam];
  return (
    <span className="uart ph" aria-hidden="true">
      <svg viewBox="16 -2 68 34" preserveAspectRatio="xMidYMid meet" style={{ background: `color-mix(in srgb, ${bg} 70%, var(--plate-solid))` }}>
        <Silhouette kind={kind} fam={fam} c={fg} />
      </svg>
    </span>
  );
}

/** v1.5: the title's shaft, frames closing on a gold light at the bottom. Decoration only (placeholder for real title art). */
export function ShaftArt() {
  const vp = { x: 200, y: 150 };
  const o = { x0: -12, y0: -12, x1: 412, y1: 412 };
  const at = (s: number) => ({ x0: vp.x + (o.x0 - vp.x) * s, y0: vp.y + (o.y0 - vp.y) * s, x1: vp.x + (o.x1 - vp.x) * s, y1: vp.y + (o.y1 - vp.y) * s });
  const frames = Array.from({ length: 8 }, (_, k) => ({ k, s: Math.pow(0.64, k), ...at(Math.pow(0.64, k)) }));
  const rails: [number, number][] = [];
  for (let i = 1; i < 7; i++) {
    const f = i / 7;
    const x = o.x0 + (o.x1 - o.x0) * f;
    const y = o.y0 + (o.y1 - o.y0) * f;
    rails.push([x, o.y0], [x, o.y1], [o.x0, y], [o.x1, y]);
  }
  const gold = { stroke: "var(--accent)" };
  return (
    <svg className="shaft" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="shaft-glow">
          <stop offset="0" style={{ stopColor: "var(--accent)", stopOpacity: 0.95 }} />
          <stop offset="1" style={{ stopColor: "var(--accent)", stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <circle cx={vp.x} cy={vp.y} r="74" fill="url(#shaft-glow)" opacity="0.55" />
      <g fill="none" style={gold}>
        {rails.map(([x, y], i) => (
          <line key={i} x1={x} y1={y} x2={vp.x} y2={vp.y} strokeWidth="0.5" opacity="0.16" />
        ))}
        {[
          [o.x0, o.y0],
          [o.x1, o.y0],
          [o.x0, o.y1],
          [o.x1, o.y1],
        ].map(([x, y], i) => (
          <line key={"c" + i} x1={x} y1={y} x2={vp.x} y2={vp.y} strokeWidth="1.1" opacity="0.42" />
        ))}
        {frames.map((f) => (
          <rect key={f.k} x={f.x0} y={f.y0} width={f.x1 - f.x0} height={f.y1 - f.y0} strokeWidth={Math.max(0.45, 2.2 * f.s)} opacity={0.22 + 0.09 * f.k} />
        ))}
      </g>
      {frames.slice(1).map((f) => (
        <g key={"l" + f.k} style={{ fill: "var(--accent)" }} opacity={0.5 + 0.06 * f.k}>
          {[0.2, 0.5, 0.8].map((p) => (
            <rect key={p} x={f.x0 + (f.x1 - f.x0) * p - 7 * f.s} y={f.y0 - 1.4 * f.s} width={14 * f.s} height={2.8 * f.s} />
          ))}
        </g>
      ))}
      {frames.slice(1, 5).map((f, i) => (
        <text key={"t" + f.k} x={f.x0 + 5 * f.s} y={f.y1 - 6 * f.s} fontSize={13 * f.s} style={{ fill: "var(--accent)" }} opacity="0.4" fontFamily="Michroma, sans-serif">
          L{i + 1}
        </text>
      ))}
    </svg>
  );
}
