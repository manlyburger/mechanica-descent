import { useState } from "react";
import { costOf, upText } from "../game/content19";
import { CARDS, cardName, cardText, type CardId, type UnitKind } from "../game/data";
import { type Action } from "../game/engine";
import { CAT_VAR, CardArt } from "./art";
import { Icon } from "./Icons";

export type Dispatch = (a: Action) => void;

export const newSeed = () => (Date.now() % 99991) + 1;

export const pct = (n: number) => `${Math.round(n * 100)}%`;

export const SHORT: Record<UnitKind, string> = {
  jubey: "Jubey", light: "Light", lvl2: "Level 2", infested: "Infested", scared: "Scared", drone: "Drone", zombie: "Zombie",
  rifleman: "Rifle", powered: "P. Armor", patient: "Patient", robobuddy: "Buddy", builder: "Builder", possum: "Possum", gunnest: "Nest",
  bulkhead: "Bulkhead", beacon: "Beacon", shepherd: "Shepherd", walker: "Walker", jack: "Panic Jack", warframe: "Warframe",
  clampjaw: "Clampjaw", pod: "Pod", needleback: "Courier", latchback: "Brawler", widow: "Widow", kilnheart: "Breaker",
  bishop: "Bishop", capsule: "Capsule", relay: "Relay", prisoner: "Prisoner", frame: "Frame", pilot: "Pilot",
  hunter: "Hunter", tracker: "Recon", predator: "Predator", nightmare: "Nightmare", deadframe: "Dead Frame", mimic: "Imitation", casket: "CASKET-13", scout: "Scout", gunner: "Gunner", shieldmech: "Shield", mortar: "Mortar", mf01: "MF-01",
  bt_gunL: "L. gun", bt_eye: "Eye", bt_jaw: "Jaw", bt_hull: "Batterer", bt_gunR: "R. gun", bt_heap: "Heap",
  bg_wreck: "Wreck", bg_fore: "Forelegs", bg_head: "Head", bg_body: "Barger", bg_hind: "Hind legs",
  ds_wingL: "L. wing", ds_chassisL: "Chassis", ds_fuse: "Deadstick", ds_deck: "Deck", ds_chassisR: "Chassis", ds_wingR: "R. wing",
};

export function Chip({ k, v, hot, icon, title }: { k: string; v: string; hot?: boolean; icon?: string; title?: string }) {
  return (
    <span className={`chip ${hot ? "hot" : ""}`} title={title ?? k}>
      {icon ? <Icon name={icon} size={12} /> : <em>{k}</em>} <b>{v}</b>
    </span>
  );
}

const RARITY_PIP: Record<string, string> = { common: "", uncommon: "◆", rare: "◆◆", special: "", starter: "" };

/**
 * v1.5: a card face. Cost gem, name, art window, type ribbon, rules text, and for the
 * MT set the mech it comes from. Every card shows its text; small hand cards on a phone
 * fold the text away (App.css) and the selected card is shown large above the hand.
 */
export function CardView({ card, selected, dim, big, onClick, disabled, why }: { card: { id: CardId; variant?: string; rounds?: number; dmg?: number; temp?: boolean; up?: boolean }; selected?: boolean; dim?: boolean; big?: boolean; onClick?: () => void; disabled?: boolean; why?: string | null }) {
  const d = CARDS[card.id];
  const cat = d.cats[0];
  const cls = ["card", `r-${d.rarity}`, selected ? "sel" : "", dim ? "dim" : "", big ? "big" : "", d.cats.includes("Nightmare") ? "night" : "", d.deploys ? "machine" : "", d.exhaust || card.rounds !== undefined ? "ammo" : "", d.set === "MT" ? "set-mt" : "", card.temp ? "temp" : "", card.up ? "up" : ""].join(" ");
  const cost = costOf({ uid: "", ...card }); // v1.9: an upgrade may make it cheaper
  const extra = card.dmg !== undefined ? ` (${card.dmg} damage)` : card.rounds !== undefined ? ` (${card.rounds} rounds left)` : "";
  return (
    <button className={cls} onClick={onClick} disabled={disabled} style={{ ["--tone" as string]: `var(${CAT_VAR[cat]})` }} aria-label={`${cardName(card.id, card.variant)}, ${d.unplayable ? "unplayable" : `${cost} Energy`}${d.scrap ? `, ${d.scrap} Scrap` : ""}. ${cardText(card.id, card.variant)}${card.up ? ` ${upText(card.id)}` : ""}${extra}`}>
      <span className="chead">
        {!d.unplayable ? <span className={`cost${cost < d.cost ? " cheap" : ""}`}>{cost}</span> : <span className="cost none">–</span>}
        <span className="cname">
          {cardName(card.id, card.variant)}
          {card.up && <b className="cplus">+</b>}
        </span>
        {d.scrap ? (
          <span className="scrapcost" title={`${d.scrap} Scrap`}>
            <Icon name="scrap" size={10} />
            {d.scrap}
          </span>
        ) : null}
      </span>
      <CardArt id={card.id} />
      <span className="ctype">
        <span>{d.cats.slice(0, 2).join(" · ")}</span>
        {d.set === "MT" && <span className="cset">MT</span>}
        {RARITY_PIP[d.rarity] && <span className="crar">{RARITY_PIP[d.rarity]}</span>}
      </span>
      <span className="ctext">
        {cardText(card.id, card.variant)}
        {extra && <b>{extra}</b>}
        {card.up && <em className="cup">{upText(card.id)}</em>}
      </span>
      {d.frame && <span className="csrc">{d.frame}</span>}
      {why && <span className="cwhy">{why}</span>}
    </button>
  );
}

/** Radio chatter, sound captions and debug lines: shown only when asked for. */
export function isFlavor(line: string): boolean {
  if (line.startsWith("SIGNAL ANOMALY") || line.startsWith("CONDUCTOR")) return false; // Nightmare transmissions are information, not chatter
  return line.includes("“") || line.startsWith("[") || line.startsWith("QA ");
}
const isMarker = (line: string) => line.startsWith("— ");

/** Newest first, split at turn and room markers. */
export function logGroups(lines: string[]): { title: string; lines: string[] }[] {
  const out: { title: string; lines: string[] }[] = [];
  let cur: string[] = [];
  for (const l of lines) {
    if (isMarker(l)) {
      out.push({ title: l.replace(/—/g, "").trim(), lines: cur });
      cur = [];
    } else cur.push(l);
  }
  if (cur.length) out.push({ title: "Earlier", lines: cur });
  return out.filter((g) => g.lines.length > 0);
}

/** The log, grouped by turn: the latest turn open, earlier turns folded, flavor hidden unless asked for. */
export function Log({ lines }: { lines: string[] }) {
  const [flavor, setFlavor] = useState(false);
  const groups = logGroups(lines)
    .map((g) => ({ ...g, all: g.lines.length, lines: flavor ? g.lines : g.lines.filter((l) => !isFlavor(l)) }))
    .filter((g) => g.lines.length > 0);
  const hidden = lines.filter(isFlavor).length;
  return (
    <aside className="log">
      <div className="logbar">
        <span>Log</span>
        {(hidden > 0 || flavor) && (
          <button className="btn mini ghost" onClick={() => setFlavor(!flavor)}>
            {flavor ? "Hide chatter" : `Show chatter (${hidden})`}
          </button>
        )}
      </div>
      {groups.map((g, i) =>
        i === 0 ? (
          <section key={i} className="loggroup open">
            <div className="logtitle">{g.title === "Earlier" ? "Latest" : g.title}</div>
            {g.lines.map((l, j) => (
              <div key={j} className={isFlavor(l) ? "flavor" : undefined}>
                {l}
              </div>
            ))}
          </section>
        ) : (
          <details key={i} className="loggroup">
            <summary>
              {g.title} · {g.lines.length} line{g.lines.length > 1 ? "s" : ""}
            </summary>
            {g.lines.map((l, j) => (
              <div key={j} className={isFlavor(l) ? "flavor" : undefined}>
                {l}
              </div>
            ))}
          </details>
        ),
      )}
    </aside>
  );
}
