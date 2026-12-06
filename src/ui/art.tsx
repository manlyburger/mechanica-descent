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

/** Placeholder colours by first category, in the game's ivory-and-rust range. */
const TONE: Record<Category, [string, string]> = {
  Attack: ["#5a2418", "#c4842a"],
  Defense: ["#24323a", "#9fb3b8"],
  Utility: ["#2d2a1c", "#d4b45a"],
  "Machine Ally": ["#1f2e22", "#9cc08a"],
  Attachment: ["#33261c", "#c99a6a"],
  Equipment: ["#2a2620", "#e8dcc4"],
  Consumable: ["#3a2412", "#e0a050"],
  Structure: ["#26241f", "#b8ab92"],
  Reaction: ["#2a1d2e", "#c59ad0"],
  "Encounter Modifier": ["#1c2230", "#8fa7d6"],
  Nightmare: ["#2a0e0e", "#b03030"],
  "Auto-Deploy": ["#2e2a12", "#d8c050"],
};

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
      <rect width="100" height="60" fill={bg} />
      <g opacity="0.18" stroke={fg} strokeWidth="1" transform={`rotate(${angle} 50 30)`}>
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={-20 + i * 16 + (h % 7)} y1="-20" x2={-20 + i * 16 + (h % 7)} y2="80" />
        ))}
      </g>
      {def.cats.includes("Nightmare") && cat !== "Nightmare" && <rect width="100" height="60" fill="none" stroke="#b03030" strokeWidth="3" />}
      <Glyph cat={cat} c={fg} />
      <text x="94" y="55" textAnchor="end" fontSize="10" fontWeight="700" fill={fg} opacity="0.55" fontFamily="inherit">
        {initials}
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

export function UnitArt({ kind, enemy }: { kind: UnitKind; enemy?: boolean }) {
  const url = unitArtUrl(kind);
  if (url)
    return (
      <span className="uart">
        <img src={url} alt="" draggable={false} />
      </span>
    );
  if (!enemy) return null;
  const fam = FAMILY[kind] ?? "rare";
  const [bg, fg] = FAMILY_TONE[fam];
  return (
    <span className="uart ph" aria-hidden="true">
      <svg viewBox="0 0 100 30" preserveAspectRatio="xMidYMid meet" style={{ background: bg }}>
        <Silhouette kind={kind} fam={fam} c={fg} />
      </svg>
    </span>
  );
}
