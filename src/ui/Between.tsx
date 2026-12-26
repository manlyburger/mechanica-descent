import { runSummary, type ServiceRecord } from "../game/record";
import { RELICS } from "../game/content19";
import { canUpgrade, upgradePrice, upText } from "../game/content19";
import { RecordLine } from "./Record";
import { useState } from "react";
import { nextLevel } from "../game/levels";
import { CARDS, cardName, ENERGY_UP, HP_UP, RULES, VARIANTS, depthFor, label } from "../game/data";
import { GEAR, WS, jubey, living, ITEMS, type GameState } from "../game/engine";
import { FRAME_FAULTS } from "../game/pilots-data";
import type { WorkshopOp } from "../game/state";
import { newSeed, pct, SHORT, CardView, type Dispatch } from "./shared";


export function Salvage({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const nextDrones = Math.min(RULES.threatDroneMax, Math.floor((state.threat + 1) / RULES.threatPerDrone));
  return (
    <section className="panel">
      <h2>The wrecks are still warm</h2>
      <p className="muted">
        Each strip: +{RULES.salvageScrap} Scrap, +{RULES.salvageThreat} Threat, +1 Teeth. One more takes Threat to {state.threat + 1}
        {nextDrones > 0 ? ` (${nextDrones} Drone${nextDrones > 1 ? "s" : ""} next room)` : ""}.
      </p>
      <div className="col">
        {state.wrecks.map((w) => (
          <button key={w.id} className="btn" onClick={() => dispatch({ type: "salvage", targetId: w.id })}>
            Strip {w.pile ? "the spilled cargo" : `the ${label(w.kind)}`}
            <small>+{RULES.salvageScrap * w.value} Scrap</small>
          </button>
        ))}
        <button className="btn gold" onClick={() => dispatch({ type: "leaveSalvage" })}>
          Leave the rest
        </button>
      </div>
    </section>
  );
}

export function Reward({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  return (
    <section className="panel">
      <h2>Pulled from the room</h2>
      {state.relicNew && (
        <div className="relicnew" role="status">
          <span className="relicgem" aria-hidden="true">◈</span>
          <div>
            <div className="label">Relic found</div>
            <b>{RELICS[state.relicNew].name}</b>
            <p>{RELICS[state.relicNew].text} It stays for the rest of the run.</p>
          </div>
        </div>
      )}
      <p className="muted">Add one card to the deck, or travel light.</p>
      <div className="pickcol">
        {state.rewardShown.map((id) => (
          <CardView key={id} card={{ id }} big disabled={id === "MINE" && state.loadoutAd.length >= RULES.adSlots} onClick={() => dispatch({ type: "pickReward", id })} />
        ))}
      </div>
      <button className="btn ghost" onClick={() => dispatch({ type: "pickReward", id: "NONE" })}>
        Take nothing
      </button>
    </section>
  );
}

export function Decon({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const d = depthFor(state.room + 1);
  const nx = nextLevel(state);
  return (
    <section className="panel hero">
      <h1>Decon Bay</h1>
      <p className="hook">Gold light under the door. The scrubbers are running. You can walk out of here clean, with everything you carried. Or you can let it wash you and go back down.</p>
      <div className="col">
        <button className="btn gold" onClick={() => dispatch({ type: "decon", deeper: false })}>
          Walk out
          <small>End the run here. Room {state.room} goes on the record{state.best ? ` (best so far: ${state.best})` : ""}.</small>
        </button>
        <button className="btn danger" onClick={() => dispatch({ type: "decon", deeper: true })}>
          Go deeper
          <small>
            Contamination {state.contamination} → 0, heal {RULES.deconHeal}. Next leg: +1 Light every room, Level 2 {pct(d.lvl2)}, and the
            halls stain you as you go. Below: Level {nx.number}, {nx.title}. {nx.hazardName}. {nx.guardian.title} waits at the bottom. Die down there and none of this counts.
          </small>
        </button>
      </div>
    </section>
  );
}

export function Tech({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const [showDeck, setShowDeck] = useState(false);
  const e = ENERGY_UP.find((x) => x.from === state.energyCap);
  const h = HP_UP.find((x) => x.rank === state.hpUpRank + 1);
  const j = jubey(state);
  const hurt = !!j && j.hp < state.jubeyMax;
  const canCut = state.cash >= RULES.removeCardCash && state.deck.length > 5;
  const upgradable = state.deck.filter((c) => !c.variant && VARIANTS.some((v) => v.card === c.id));
  const squad = living(state, "friendly").filter((u) => u.kind !== "jubey");
  return (
    <section className="panel">
      <h2>Tech Stop</h2>
      <p className="muted">
        Spend what you carried out. Then take the next hall.
        {squad.length ? ` With you: ${squad.map((u) => `${SHORT[u.kind]} ${u.hp}/${u.maxHp}`).join(", ")}.` : ""}
      </p>
      <div className="col">
        <button className="btn" disabled={!e || state.scrap < e.scrap || state.rs < e.rs} onClick={() => dispatch({ type: "buyEnergy" })}>
          Energy {state.energyCap} → {e ? e.to : "MAX"}
          <small>{e ? `${e.scrap} Scrap${e.rs ? ` + ${e.rs} RS` : ""}` : "capped"}</small>
        </button>
        <button className="btn" disabled={!h || state.scrap < h.scrap} onClick={() => dispatch({ type: "buyHp" })}>
          +1 Max HP
          <small>{h ? `${h.scrap} Scrap · also heals 1` : "capped"}</small>
        </button>
        <button className="btn" disabled={!hurt || state.scrap < RULES.patchScrap} onClick={() => dispatch({ type: "patch" })}>
          Patch the hull
          <small>{RULES.patchScrap} Scrap · heal 1</small>
        </button>
        <button className="btn" disabled={!hurt || state.cash < RULES.repairCash} onClick={() => dispatch({ type: "repair" })}>
          Pay for a proper repair
          <small>
            {RULES.repairCash} Cash · heal {RULES.repairHeal}
          </small>
        </button>
        {upgradable.map((c) => (
          <div key={c.uid} className="offer">
            <div className="lane-label">REBUILD {CARDS[c.id].name.toUpperCase()} · {RULES.variantScrap} SCRAP · PERMANENT</div>
            {VARIANTS.filter((v) => v.card === c.id).map((v) => (
              <button key={v.id} className="btn mini" disabled={state.scrap < RULES.variantScrap} onClick={() => dispatch({ type: "specialize", uid: c.uid, variant: v.id })}>
                {v.name}
                <small>{v.text}</small>
              </button>
            ))}
          </div>
        ))}
        <Bench state={state} dispatch={dispatch} />
        {state.shop.some(Boolean) && (
          <div className="offer">
            <div className="lane-label">QUARTERMASTER CRATE · PILOT GEAR</div>
            {state.shop.map((id, i) =>
              id ? (
                <button key={i} className="btn mini" disabled={state.scrap < ITEMS[id].price} onClick={() => dispatch({ type: "buy", index: i })}>
                  {ITEMS[id].name} · {ITEMS[id].price} Scrap
                  <small>
                    {ITEMS[id].side === "captive" ? "Captive gear" : "Crew gear"}: {ITEMS[id].text}
                  </small>
                </button>
              ) : null,
            )}
          </div>
        )}
        <Workshop state={state} dispatch={dispatch} />
        {state.captives.map((c) => (
          <div key={c.id} className="offer">
            <div className="lane-label">IN CUSTODY · {c.label.toUpperCase()}</div>
            {!c.pilot && (
              <button className="btn mini" onClick={() => dispatch({ type: "captive", holder: c.holder, what: "dismantle" })}>
                Dismantle it
                <small>Scrap, and the holder is free again.</small>
              </button>
            )}
            <button className="btn mini" onClick={() => dispatch({ type: "captive", holder: c.holder, what: "release" })}>
              Release
              <small>{c.pilot ? "They walk out. They may come back in a new frame." : "Let it go."}</small>
            </button>
          </div>
        ))}
        {state.equip.servo && (
          <button className="btn" onClick={() => dispatch({ type: "unequip", what: "servo" })}>
            Unbolt the Servo Limb
            <small>Back into the deck as a card.</small>
          </button>
        )}
        <button className="btn ghost" onClick={() => setShowDeck(!showDeck)}>
          {showDeck ? "Hide deck" : `View deck (${state.deck.length})`}
          <small>Tap a card to cut it for {RULES.removeCardCash} Cash.</small>
        </button>
        {showDeck && (
          <div className="pickcol">
            {state.deck.map((c) => (
              <CardView key={c.uid} card={c} big disabled={!canCut} onClick={() => dispatch({ type: "removeCard", uid: c.uid })} />
            ))}
          </div>
        )}
        <button className="btn gold" onClick={() => dispatch({ type: "nextRoom" })}>
          Next hall
        </button>
      </div>
    </section>
  );
}

/** v1.3: refits for your frames, the salvaged-module stash, and one capture-rig upgrade. */
function Workshop({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const [open, setOpen] = useState(false);
  const frames = WS.refitFrames(state);
  const offer = state.rigOffer ? WS.RIG[state.rigOffer] : null;
  if (!frames.length && !state.frameGear.length && !offer) return null;
  const summary = [
    frames.length ? `${frames.length} frame${frames.length > 1 ? "s" : ""}` : "",
    state.frameGear.length ? `${state.frameGear.length} module${state.frameGear.length > 1 ? "s" : ""} in the stash` : "",
    offer ? `on offer: ${offer.name}` : "",
    frames.some((f) => f.retrievalTag) ? "LIVE CORE" : "",
  ].filter(Boolean).join(" · ");
  if (!open)
    return (
      <button className="btn" onClick={() => setOpen(true)}>
        Workshop &amp; Refit Bay
        <small>{summary}</small>
      </button>
    );
  const go = (op: WorkshopOp, a: WS.WorkshopArgs) => dispatch({ type: "workshop", op, ...a });
  const why = (op: WorkshopOp, a: WS.WorkshopArgs) => WS.workshopBlock(state, op, a);
  const b = (key: string, op: WorkshopOp, a: WS.WorkshopArgs, name: string, detail: string) => {
    const no = why(op, a);
    return (
      <button key={key} className="btn mini" disabled={!!no} onClick={() => go(op, a)}>
        {name}
        <small>{no && no !== "pick a frame and a module" ? `${detail} · ${no}` : detail}</small>
      </button>
    );
  };
  return (
    <div className="offer workshop">
      <button className="btn ghost mini" onClick={() => setOpen(false)}>
        Close the workshop
        <small>{summary}</small>
      </button>
      {state.frameGear.length > 0 ? (
        <p className="muted small">
          Stash:{" "}
          {state.frameGear.map((g) => `${GEAR[g.id].name}${g.damaged ? " (loose: re-weld)" : ""} · ${WS.boltCost(g)} Scrap`).join(" · ")}
        </p>
      ) : (
        <p className="muted small">Stash empty. Precision-strip restrained mechs, or salvage modules off wrecks, to fill it.</p>
      )}
      {frames.map((f) => (
        <div key={f.uid} className="refit">
          <div className="lane-label">
            {WS.frameName(f).toUpperCase()} · {f.hp}/{f.maxHp} HP{f.armor ? ` · ARMOR ${f.armor}` : ""} · {f.hardpoints?.length ?? 0}/{RULES.hardpointMax} HARDPOINTS
          </div>
          {(f.hardpoints ?? []).map((h, i) => b(`u${i}`, "unbolt", { frame: f.uid, slot: i }, `Unbolt ${GEAR[h as keyof typeof GEAR].name}`, "Free: back to the stash."))}
          {state.frameGear.map((g) => b(`b${g.uid}`, "bolt", { frame: f.uid, gear: g.uid }, `${g.damaged ? "Re-weld" : "Bolt on"} ${GEAR[g.id].name}`, `${WS.boltCost(g)} Scrap. ${GEAR[g.id].frame}`))}
          {(f.faults ?? []).map((x) => (
            <div key={x} className="pair">
              {b(`o${x}`, "overhaul", { frame: f.uid, fault: x }, `Overhaul: ${FRAME_FAULTS[x].name}${f.juryRigged === x ? " (jury-rigged)" : ""}`, `${WS.overhaulCost(state, f)} Scrap + ${RULES.overhaulParts} Cockpit Part. Gone for good.`)}
              {b(`j${x}`, "juryrig", { frame: f.uid, fault: x }, `Jury-rig: ${FRAME_FAULTS[x].name}`, `Free, once per Tech Stop: off for the next fight.${WS.juryRigRisky(state) ? ` ${Math.round(RULES.juryRigBackfire * 100)}% it shorts into a reactor fault.` : ""}`)}
            </div>
          ))}
          {frames
            .filter((d) => d.uid !== f.uid && d.kind === "frame" && f.kind === "frame")
            .map((d) => b(`c${d.uid}`, "cannibalize", { frame: f.uid, donor: d.uid }, `Cannibalize the ${WS.frameName(d)}`, `${RULES.cannibalizeScrap} Scrap and that frame: every fault here cleared, +${RULES.cannibalizeHeal} HP.`))}
          {f.retrievalTag && b("core", "core", { frame: f.uid }, "Scrap the transponder core", `${RULES.coreScrapCost} Scrap. The Recovery Predator homing on it loses the signal.`)}
        </div>
      ))}
      {offer && b("rig", "rig", { upgrade: state.rigOffer! }, `Rig upgrade: ${offer.name} · ${offer.price} Scrap`, offer.text)}
      {state.rigUpgrades.length > 0 && <p className="muted small">Rig: {state.rigUpgrades.map((id) => WS.RIG[id].name).join(", ")}.</p>}
    </div>
  );
}

export function End({ state, record, dispatch }: { state: GameState; record: ServiceRecord; dispatch: Dispatch }) {
  const win = state.phase === "win";
  const memory = runSummary(state);
  return (
    <section className="panel hero">
      <h1>{win ? "Clean" : "Still"}</h1>
      <p className="hook">
        {win
          ? `Gold cleansing light. The ivory comes clean. You walked out from room ${state.room}.`
          : `The hall keeps the rig. Room ${state.room}. Nothing you carried counts.`}
      </p>
      <p className="muted">
        {state.tally.kills} kills · {state.tally.cards} cards played · {state.tally.salvaged} wrecks stripped · {state.tally.decons} Decon
        {state.tally.decons === 1 ? "" : "s"} · seed {state.seed}
      </p>
      {memory.beaten.length > 0 && <p className="muted">Guardians beaten this run: {[...new Set(memory.beaten)].join(", ")}.</p>}
      {memory.lostTo && <p className="muted">{memory.lostTo} held the corridor. It will remember.</p>}
      <RecordLine record={record} />
      <button className="btn gold" onClick={() => dispatch({ type: "start", seed: newSeed() })}>
        Descend again
      </button>
    </section>
  );
}

/** v1.9: the Tech Stop's bench. One card upgrade a stop, for Scrap; each costs more than the last. */
function Bench({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const price = upgradePrice(state);
  const seen = new Set<string>();
  const cards = state.deck.filter((c) => {
    const k = `${c.id}|${c.variant ?? ""}`;
    if (!canUpgrade(c) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  if (!cards.length) return null;
  const done = !!state.upStop;
  return (
    <div className="offer bench">
      <div className="lane-label">
        BENCH · UPGRADE ONE CARD · {done ? "DONE THIS STOP" : `${price} SCRAP`}
      </div>
      <div className="benchrow">
        {cards.map((c) => (
          <button key={c.uid} className="btn mini" disabled={done || state.scrap < price} onClick={() => dispatch({ type: "upgrade", uid: c.uid })}>
            {cardName(c.id, c.variant)} +<small>{upText(c.id).replace("Upgraded: ", "")}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
