import { RULES, depthFor, label, type UnitKind } from "../game/data";
import { HAZARD_ICON, HAZARD_NAME, HAZARD_TEXT, missedHalls, returnsLeft } from "../game/content18";
import { mapRoomAt, packText } from "../game/map";
import type { HallHazard } from "../game/state";
import {
  leg,
  riskyOdds,
  basicOutlook,
  NM,
  type GameState,
} from "../game/engine";

import { pct, type Dispatch } from "./shared";
import { levelStrip } from "../game/levels";
import { useEffect, useRef, useState } from "react";
import { DungeonMap } from "./DungeonMap";
import { sfx } from "./sound";
import { Icon } from "./Icons";

export function Route({ state, dispatch, calm, onMap }: { state: GameState; dispatch: Dispatch; calm?: boolean; onMap?: () => void }) {
  // v1.7: a choice shows on the map for a moment (taken hall lit, the other fading) before the hall opens.
  const [choosing, setChoosing] = useState<boolean | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => setChoosing(null), [state.room]);
  const choose = (risky: boolean) => {
    if (choosing !== null) return;
    if (calm) {
      dispatch({ type: "pickPath", risky });
      return;
    }
    setChoosing(risky);
    sfx("choose");
    timer.current = window.setTimeout(() => dispatch({ type: "pickPath", risky }), 480);
  };
  const d = depthFor(state.room);
  const odds = riskyOdds(state.room);
  const drones = Math.min(RULES.threatDroneMax, Math.floor(state.threat / RULES.threatPerDrone));
  const toDecon = RULES.deconEvery - ((state.room - 1) % RULES.deconEvery);
  const lights = d.alwaysLight + leg(state.room) * RULES.legExtraLight;
  const basic = basicOutlook(state.room);
  const lv = levelStrip(state);
  // Only draw the Nightmare actions row when something can be done: an empty .row
  // still picks up the panel border and shows as a blank box.
  const nmOps = (["vent", "abandon", "reorient", "purge"] as const).filter((op) => !NM.nmOpBlock(state, op));
  return (
    <section className="panel route">
      <h2>Room {state.room}. Pick a path.</h2>
      <div className="route-map">
        <DungeonMap state={state} mode="route" choosing={choosing} onPick={choose} />
        {onMap && (
          <button className="mapbtn" onClick={onMap} aria-label="Open the whole map">
            <Icon name="map" size={12} />
            Map
          </button>
        )}
      </div>
      <div className="levelstrip">
        <div className="lvtitle">{lv.title}</div>
        <p className="muted">{lv.hazard}</p>
        <p className="muted">{lv.next}</p>
      </div>
      {state.routeSnippets.map((s, i) => (
        <p key={i} className={s.startsWith("SIGNAL ANOMALY") ? "snippet glitch" : "snippet"}>
          {s}
        </p>
      ))}
      {state.nm.ash && (
        <p className={state.nm.ash.heat >= RULES.ashmouthMaxHeat - 1 ? "snippet" : "muted"}>
          ASHMOUTH CHARGE carried · Heat {state.nm.ash.heat}/{RULES.ashmouthMaxHeat}
          {state.nm.ash.heat >= RULES.ashmouthMaxHeat ? " · CRITICAL: it fails at the next transition" : state.nm.ash.heat >= RULES.ashmouthMaxHeat - 1 ? " · one more transition makes it critical" : ""}
        </p>
      )}
      {NM.liveEffects(state).filter((e) => e.type === "zombie" || e.type === "mimic").map((e) => (
        <p key={e.id} className="snippet">
          {e.type === "mimic" ? "Something small has been following your rig's sound since " : `Something heavy, chassis ${e.origin.entity}, has been following you since `}
          room {e.origin.room}. It may join a fight up to room {e.until}.
        </p>
      ))}
      {nmOps.length > 0 && (
      <div className="row wrap">
        {nmOps.map((op) => (
            <button key={op} className="btn ghost mini" onClick={() => dispatch({ type: "nm", op })}>
              {{ vent: "Vent ASHMOUTH (1 Scrap, −2 Heat)", abandon: "Abandon ASHMOUTH", reorient: "Reorient (1 Scrap)", purge: "Purge the comms (2 Scrap or Toolkit)" }[op]}
            </button>
          ))}
      </div>
      )}
      {state.buddy.status === "wrecked" && <p className="muted">Lil Robobuddy: a shell in the rig. It can be rebuilt from {RULES.buddyRebuildCost} wreck Scrap after a fight.</p>}
      {state.buddy.status === "reassembling" && <p className="muted">Lil Robobuddy is reassembling in the rig: back in room {state.buddy.readyRoom}.</p>}
      <p className="muted">
        {state.revealNext
          ? `${state.intel.questionable ? "UNVERIFIED records say" : "You know what is in there"}: ${(state.intel.questionable ? ["drone" as UnitKind, ...state.nextPack.slice(1)] : state.nextPack).map((k) => label(k)).join(", ") || "nothing"}.`
          : `Expect ${lights} Light${lights > 1 ? "s" : ""}, extra Light ${pct(d.extraLight)}, Infested ${pct(d.infested)}${state.room >= 3 ? `, Level 2 ${pct(d.lvl2)}` : ""}.${basic.variant > 0 ? ` Each Light may be a ${basic.kinds.filter((k) => k !== "light").map((k) => label(k).replace(" Mech", "")).join(" / ")} Mech (${pct(basic.variant)}).` : ""}${basic.extras > 0 ? ` +${basic.extras} more basic mech${basic.extras > 1 ? "s" : ""}.` : ""}`}
        {drones > 0 ? ` Threat ${state.threat}: ${drones} Drone${drones > 1 ? "s" : ""} will follow.` : ""}
        {state.pendingSpawn.length ? ` Something from the last hall is waiting too.` : ""} Decon Bay in {toDecon} room
        {toDecon > 1 ? "s" : ""}.
      </p>
      <div className="col">
        <button className={`btn${choosing === false ? " picked" : ""}`} disabled={choosing !== null} onClick={() => choose(false)}>
          Normal hall
          <small>Standard pack. No extra pay.</small>
          <HazardLine h={state.halls?.normal} />
        </button>
        <button className={`btn danger${choosing === true ? " picked" : ""}`} disabled={choosing !== null} onClick={() => choose(true)}>
          Risky red hall
          <small>
            Pays +{RULES.riskyClearScrap} Scrap and double RS odds. A Drone shadows you. Crazy {pct(odds.crazy)} · Nightmare{" "}
            {pct(odds.nightmare)}
            {NM.nmEligible(state).length > 0 &&
              (() => {
                const sp = NM.severityParts(state);
                return ` · Nightmare Room ${pct(RULES.nmChance)}: tier ${NM.TIER_NAMES[sp.total].split(" ")[0]}, +${sp.total} Madness to enter (Threat ${state.threat}: ${NM.BAND_NAMES[NM.threatBand(state.threat)]}${state.nm.streak >= 1 ? "; another red hall in a row adds a tier" : ""})`;
              })()}
          </small>
          <HazardLine h={state.halls?.red} />
        </button>
      </div>
      <GoBack state={state} dispatch={dispatch} busy={choosing !== null} />
    </section>
  );
}

/** v1.8: a hazard waiting in a hall, said on its button before you choose. */
function HazardLine({ h }: { h?: HallHazard }) {
  if (!h) return null;
  return (
    <span className={`hzline${h === "cache" ? " good" : ""}`}>
      <Icon name={HAZARD_ICON[h]} size={12} />
      <b>{HAZARD_NAME[h]}.</b> {HAZARD_TEXT[h]}
    </span>
  );
}

/** v1.8: with a Return, go back through a hall you passed by. The room's own two halls wait. */
function GoBack({ state, dispatch, busy }: { state: GameState; dispatch: Dispatch; busy: boolean }) {
  const n = returnsLeft(state);
  const missed = n > 0 ? missedHalls(state) : [];
  if (!missed.length) return null;
  return (
    <div className="goback">
      <div className="label">
        <Icon name="back" size={12} /> Go back · {n} Return{n > 1 ? "s" : ""}
      </div>
      <div className="gobacks">
        {missed
          .slice()
          .reverse()
          .map((m) => {
            const r = mapRoomAt(state, m.room)!;
            const hz = r.hz?.[m.risky ? "red" : "normal"];
            return (
              <button key={m.room} className={`btn small${m.risky ? " danger" : ""}`} disabled={busy} onClick={() => dispatch({ type: "revisit", room: m.room })}>
                Room {m.room}: the {m.risky ? "red" : "normal"} hall
                <small>
                  {packText(r.pack ?? [])}
                  {m.risky ? ", and a red hall's extra mech" : ""}
                  {hz ? ` · ${HAZARD_NAME[hz]}` : ""}. Then back here.
                </small>
              </button>
            );
          })}
      </div>
    </div>
  );
}
