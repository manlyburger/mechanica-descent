// v1.9: card upgrades at the Tech Stop's bench, and relics that last the run.

import { describe, expect, it } from "vitest";
import { createGame, legalActions, migrate, reduce, type GameState } from "../engine";
import { botMove, CAREFUL, GREEDY, playRun } from "../bot";
import { addContamination, deal, gainBlock, living } from "../core";
import { CARDS } from "../data";
import { canUpgrade, costOf, grantRelic, hasRelic, RELIC_IDS, upgradeCard, upgradePrice, upKind } from "../content19";
import { BODY } from "../giants";
import { end, play, qa, RULES, said, sane } from "./helpers";

const begin = (seed = 5) => reduce(reduce(createGame(seed), { type: "start", seed }), { type: "loadout", pick: "buddy" });
function toTech(seed = 5): GameState {
  let s = begin(seed);
  for (let i = 0; i < 3000 && s.phase !== "tech" && s.phase !== "dead"; i++) s = reduce(s, s.phase === "route" ? { type: "pickPath", risky: false } : botMove(s, CAREFUL));
  return s;
}

describe("v1.9 card upgrades", () => {
  it("attacks hit harder, defenses block more, the rest cost less or draw", () => {
    expect(upKind("GUN")).toBe("dmg");
    expect(upKind("BRACE")).toBe("block");
    expect(CARDS.OLDROUTE.cost).toBeGreaterThan(0);
    expect(upKind("OLDROUTE")).toBe("cost");
    expect(costOf({ uid: "x", id: "OLDROUTE", up: true })).toBe(CARDS.OLDROUTE.cost - 1);
    expect(costOf({ uid: "x", id: "GUN", up: true })).toBe(CARDS.GUN.cost);
  });
  it("one upgrade a Tech Stop, for Scrap, each dearer than the last", () => {
    let s = toTech();
    expect(s.phase).toBe("tech");
    s.scrap = 30;
    const first = upgradePrice(s);
    expect(legalActions(s).some((a) => a.type === "upgrade")).toBe(true);
    const card = s.deck.find(canUpgrade)!;
    s = reduce(s, { type: "upgrade", uid: card.uid });
    expect(s.deck.find((c) => c.uid === card.uid)!.up).toBe(true);
    expect(s.scrap).toBe(30 - first);
    expect(legalActions(s).some((a) => a.type === "upgrade")).toBe(false);
    expect(upgradePrice(s)).toBe(first + RULES.upScrapStep);
    const again = s.deck.find((c) => canUpgrade(c) && c.uid !== card.uid)!;
    const t = reduce(s, { type: "upgrade", uid: again.uid });
    expect(t.deck.find((c) => c.uid === again.uid)!.up).toBeFalsy();
  });
  it("never twice on one card, and never outside a Tech Stop", () => {
    const s = begin();
    s.scrap = 30;
    const c = s.deck[0];
    upgradeCard(s, c.uid);
    expect(c.up).toBeFalsy();
    expect(canUpgrade({ ...c, up: true })).toBe(false);
  });
  it("an upgraded attack adds to each hit on an enemy", () => {
    const hit = (up: boolean) => {
      let s = qa(qa(begin(), "fight", 0, "light"), "hand", undefined, "SLUG");
      s.hand.find((c) => c.id === "SLUG")!.up = up;
      s = qa(s, "energy", 9);
      const e = living(s, "enemy")[0];
      e.hp = e.maxHp = 40;
      e.armor = 0;
      s = play(s, "SLUG", e);
      return 40 - (s.units.find((u) => u.uid === e.uid)?.hp ?? 0);
    };
    const plain = hit(false);
    expect(plain).toBeGreaterThan(0);
    expect(hit(true)).toBe(plain + RULES.upDmg);
  });
  it("an upgraded defense blocks more; the bonus lasts only while it is played", () => {
    const s = qa(begin(), "fight", 0, "light");
    s.block = 0;
    s.cardUp = "block";
    gainBlock(s, 2);
    expect(s.block).toBe(2 + RULES.upBlock);
    s.cardUp = undefined;
    gainBlock(s, 1);
    expect(s.block).toBe(3 + RULES.upBlock);
  });
  it("upgraded cards survive a save", () => {
    const s = begin();
    s.deck[0].up = true;
    expect(sane(s).deck[0].up).toBe(true);
  });
  it("the bot upgrades at the bench in real runs, once its Energy is bought", () => {
    let n = 0;
    for (let i = 0; i < 8; i++) n += playRun(i * 7919 + 13, { ...GREEDY, legs: 3 }).final.upgrades ?? 0;
    expect(n).toBeGreaterThan(0);
  }, 60_000);
});

describe("v1.9 relics", () => {
  it("a beaten guardian or a fallen giant gives one you do not have", () => {
    let s = qa(qa(begin(), "room", 6), "giant", 0, "barger");
    deal(s, living(s, "enemy").find((u) => u.gpart === BODY.barger)!, 999, "test", { pierce: 99 });
    expect(s.relics).toHaveLength(1);
    s = end(s);
    expect(s.relicNew).toBe(s.relics![0]);
    let found = 0;
    for (let i = 0; i < 10; i++) {
      const f = playRun(i * 7919 + 13, { ...GREEDY, legs: 2 }).final;
      if (f.lvl.beaten.length) expect(f.relics?.length ?? 0).toBeGreaterThanOrEqual(1);
      found += f.relics?.length ?? 0;
      expect(new Set(f.relics ?? []).size).toBe((f.relics ?? []).length);
    }
    expect(found).toBeGreaterThan(0);
  }, 60_000);
  it("each does what it says", () => {
    const s = begin();
    const hp = s.jubeyMax;
    // Reinforced Hull Plate and the Old Map Fragment pay once, when found: leave only those two to find
    s.relics = RELIC_IDS.filter((r) => !["plate", "fragment"].includes(r));
    grantRelic(s, "test");
    grantRelic(s, "test");
    expect(hasRelic(s, "plate") && hasRelic(s, "fragment")).toBe(true);
    expect(s.jubeyMax).toBe(hp + 2);
    expect(s.returns).toBe(1);
    expect(grantRelic(s, "test")).toBeUndefined(); // none left
    // Lead Lining
    const c = s.contamination;
    addContamination(s, 1, "test");
    expect(s.contamination).toBe(c);
    addContamination(s, 3, "test");
    expect(s.contamination).toBe(c + 2);
  });
  it("the Spare Capacitor adds Energy on the first turn; the Threat Damper drains", () => {
    const s = begin();
    s.relics = ["capacitor"];
    const t = qa(s, "fight", 0, "light");
    expect(t.energy).toBe(t.energyCap + 1);
    let u = begin();
    u.relics = ["damper"];
    u.threat = 3;
    u = reduce(u, { type: "pickPath", risky: false });
    for (let i = 0; i < 3000 && !(u.phase === "route" && u.room > 1) && u.phase !== "dead"; i++) u = reduce(u, botMove(u, CAREFUL));
    if (u.phase === "route") expect(said(u, "Threat Damper")).toBe(true);
  });
  it("relics survive a save; an old save without them loads", () => {
    const s = begin();
    s.relics = ["hook", "kit"];
    expect(sane(s).relics).toEqual(["hook", "kit"]);
    const old = sane(begin()) as Partial<GameState>;
    delete old.relics;
    delete old.upgrades;
    expect(migrate(old as GameState)).toBeTruthy();
  });
});
