// v1.9 (Prompt 25): card upgrades at the Tech Stop, and relics that last the run.
// Names, lines and numbers are placeholders (TENTATIVE).

import { addScrap, jubey, log, repair } from "./core";
import { CARDS, RULES, type CardId } from "./data";
import { sideRoll } from "./dragon";
import type { CardInst, GameState } from "./state";

// ---------- card upgrades ----------

/** What an upgrade does to a card: attacks hit harder, defenses block more, the rest get cheaper or draw. */
export type UpKind = "dmg" | "block" | "cost" | "draw";

export function upKind(id: CardId): UpKind {
  const d = CARDS[id];
  if (d.cats.includes("Attack")) return "dmg";
  if (d.cats.includes("Defense")) return "block";
  return d.cost >= 1 ? "cost" : "draw";
}

export function upText(id: CardId): string {
  switch (upKind(id)) {
    case "dmg":
      return `Upgraded: +${RULES.upDmg} damage on each hit on an enemy.`;
    case "block":
      return `Upgraded: +${RULES.upBlock} Block.`;
    case "cost":
      return "Upgraded: costs 1 less Energy.";
    case "draw":
      return "Upgraded: draw 1 when played.";
  }
}

/** The Energy a card costs as it is now. */
export function costOf(card: CardInst): number {
  const c = CARDS[card.id].cost;
  return card.up && upKind(card.id) === "cost" ? Math.max(0, c - 1) : c;
}

export function canUpgrade(card: CardInst): boolean {
  const d = CARDS[card.id];
  return !card.up && !card.temp && !d.unplayable && d.rarity !== "special";
}

export function upgradePrice(state: GameState): number {
  return RULES.upScrap + RULES.upScrapStep * (state.upgrades ?? 0);
}

/** The bench at a Tech Stop: one upgrade a stop, for Scrap. */
export function upgradeOffer(state: GameState): boolean {
  return state.phase === "tech" && !state.upStop && state.scrap >= upgradePrice(state);
}

export function upgradeCard(state: GameState, uid: string) {
  const card = state.deck.find((c) => c.uid === uid);
  if (!card || !upgradeOffer(state) || !canUpgrade(card)) return;
  const price = upgradePrice(state);
  state.scrap -= price;
  card.up = true;
  state.upStop = true;
  state.upgrades = (state.upgrades ?? 0) + 1;
  log(state, `Bench work: ${CARDS[card.id].name} upgraded for ${price} Scrap. ${upText(card.id)}`);
}

// ---------- relics ----------

export type RelicId = "plate" | "capacitor" | "hook" | "damper" | "chip" | "kit" | "lining" | "fragment" | "mark";

export const RELICS: Record<RelicId, { name: string; text: string }> = {
  plate: { name: "Reinforced Hull Plate", text: `Jubey's max HP +${2}.` },
  capacitor: { name: "Spare Capacitor", text: "+1 Energy on the first turn of every fight." },
  hook: { name: "Salvager's Hook", text: "+1 Scrap after every fight won." },
  damper: { name: "Threat Damper", text: "Threat drops 1 at the start of every room." },
  chip: { name: "Lucky Reactor Chip", text: "Kills drop Reactor Salvage more often (+10 points)." },
  kit: { name: "Field Kit", text: "Repairs Jubey 1 at the start of every fight." },
  lining: { name: "Lead Lining", text: "Every Contamination gain is 1 smaller." },
  fragment: { name: "Old Map Fragment", text: "A Return now: go back through a hall you passed by." },
  mark: { name: "Hunter's Mark", text: "Elites pay +2 Scrap more." },
};
export const RELIC_IDS = Object.keys(RELICS) as RelicId[];

export function hasRelic(state: GameState, id: RelicId): boolean {
  return !!state.relics?.includes(id);
}

/** A relic you do not have yet, picked on side dice. Pays its one-time effect at once. */
export function grantRelic(state: GameState, why: string): RelicId | undefined {
  const open = RELIC_IDS.filter((r) => !hasRelic(state, r));
  if (!open.length) return undefined;
  const r = open[Math.floor(sideRoll(state, 7907 + state.room * 53 + (state.relics?.length ?? 0) * 131) * open.length)];
  (state.relics ??= []).push(r);
  state.relicNew = r;
  log(state, `RELIC: ${RELICS[r].name}, ${why}. ${RELICS[r].text}`);
  if (r === "plate") {
    state.jubeyMax += 2;
    const j = jubey(state);
    if (j) {
      j.maxHp += 2;
      j.hp += 2;
    }
  }
  if (r === "fragment") state.returns = (state.returns ?? 0) + 1;
  return r;
}

/** Fight start: the Field Kit repairs. */
export function relicFightStart(state: GameState) {
  if (hasRelic(state, "kit")) repair(state, jubey(state), 1, "Field Kit");
}

/** After a won fight: the Salvager's Hook. */
export function relicFightWon(state: GameState) {
  if (hasRelic(state, "hook")) addScrap(state, 1, "Salvager's Hook");
}

/** Room start: the Threat Damper. */
export function relicRoomStart(state: GameState) {
  if (hasRelic(state, "damper") && state.threat > 0) {
    state.threat -= 1;
    log(state, `Threat Damper: Threat ${state.threat}.`);
  }
}

