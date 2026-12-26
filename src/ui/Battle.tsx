import { useState } from "react";
import { HAZARD_ICON, HAZARD_NAME, HAZARD_TEXT } from "../game/content18";
import { CARDS, RULES, VARIANTS, cardName, label } from "../game/data";
import {
  canPlay,
  commandsFor,
  ejectedCommand,
  enemyHitChance,
  living,
  validTargets,
  whyNot,
  pilotRoster,
  tapCommands,
  teamSummary,
  type CardInst,
  type Command,
  type GameState,
  type Unit,
} from "../game/engine";

import { shiftPreview } from "./shiftPreview";
import { intentOf, planText, pressTag, statusLines, Token } from "./Token";
import { isFlavor, pct, CardView, Log, SHORT, type Dispatch } from "./shared";
import { Icon } from "./Icons";
import { freeShifts } from "../game/mt";
import { burstCoreReady, giantMarks, giantOf, GIANT_NAMES, LAYOUT } from "../game/giants";
import { GiantArt } from "./Giants";

export type Pending = { cmd: Command } | null;

export function Battle({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const [selUid, setSel] = useState<string | null>(null);
  const [inspect, setInspect] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [shiftCmd, setShiftCmd] = useState<string | null>(null);
  const [feed, setFeed] = useState(false);
  const sel = state.hand.find((c) => c.uid === selUid) ?? null;
  const def = sel ? CARDS[sel.id] : null;
  const targets = sel && canPlay(state, sel) ? validTargets(state, sel) : null;
  const cmdTargets = pending?.cmd.targets ?? null;
  const enemies = living(state, "enemy");
  const friends = living(state, "friendly");
  const recap = state.lastAction === "endTurn" ? state.events : [];
  const inspected = state.units.find((u) => u.uid === inspect && u.hp > 0) ?? null;
  const commands = inspected ? commandsFor(state, inspected) : [];
  const shift = inspected?.kind === "jubey" ? commands.find((c) => c.enabled && c.cmd === shiftCmd) : undefined;
  const destination = shift && inspected ? inspected.slot + (shift.cmd === "shift-left" ? -1 : 1) : null;
  const eject = ejectedCommand(state);

  const clear = () => {
    setShiftCmd(null);
    setSel(null);
    setPending(null);
    setInspect(null);
  };
  const play = (a: { targetId?: string; slot?: number }) => {
    if (!sel) return;
    dispatch({ type: "play", uid: sel.uid, ...a });
    clear();
  };
  const tapUnit = (u: Unit) => {
    if (pending && cmdTargets?.includes(u.uid)) {
      dispatch({ type: "command", uid: pending.cmd.uid, cmd: pending.cmd.cmd, targetId: u.uid });
      return clear();
    }
    if (sel && targets === "column" && u.side === "enemy") return play({ slot: u.slot });
    if (sel && Array.isArray(targets) && targets.includes(u.uid)) return play({ targetId: u.uid });
    setShiftCmd(null);
    setSel(null);
    setPending(null);
    setInspect(inspect === u.uid ? null : u.uid);
  };
  const tapEmpty = (slot: number) => {
    if (sel && targets === "column") play({ slot });
  };
  const tapCard = (c: CardInst) => {
    setShiftCmd(null);
    setInspect(null);
    setPending(null);
    if (selUid === c.uid && canPlay(state, c) && validTargets(state, c) === null) return play({});
    setSel(selUid === c.uid ? null : c.uid);
  };
  const runCmd = (c: Command) => {
    if (inspected?.kind === "jubey" && (c.cmd === "shift-left" || c.cmd === "shift-right")) {
      setShiftCmd(c.cmd);
      return;
    }
    if (c.targets) {
      setPending({ cmd: c });
      setInspect(null);
    } else {
      dispatch({ type: "command", uid: c.uid, cmd: c.cmd });
      clear();
    }
  };

  const noneLeft = state.hand.every((c) => !canPlay(state, c));
  const glow = (u: Unit) => (pending ? !!cmdTargets?.includes(u.uid) : !!sel && ((targets === "column" && u.side === "enemy") || (Array.isArray(targets) && targets.includes(u.uid))));
  const no = sel ? whyNot(state, sel) : null;
  const prompt = pending
    ? `${pending.cmd.label}: tap a highlighted unit.`
    : !sel
      ? "Tap a card or a unit."
      : no
        ? `Can't play: ${no}.`
        : targets === "column"
          ? "Tap a column of the enemy lane."
          : Array.isArray(targets)
            ? "Tap a highlighted unit."
            : "Tap Play, or the card again.";

  const giant = giantOf(state); // v1.6
  const gmarks = giant ? giantMarks(state) : [];
  const markAt = (col: number) => gmarks.filter((m) => m.cols.includes(col));
  const jub = friends.find((u) => u.kind === "jubey");
  const burst = jub ? burstCoreReady(state, jub) : null;

  const lane = (side: Unit[], isEnemy: boolean) => (
    <div className={`lane ${isEnemy ? "enemy" : "friendly"}${isEnemy && giant ? ` giant g-${giant.kind}` : ""}`}>
      {isEnemy && giant && <GiantArt state={state} kind={giant.kind} />}
      {Array.from({ length: RULES.lanes }, (_, i) => {
        const u = side.find((e) => e.slot === i);
        if (!u && !isEnemy && destination === i) {
          return (
            <span key={i} className="token empty shift-dest">
              <Icon name="walk" size={14} />
              Shift to col {i + 1}
            </span>
          );
        }
        if (!u) {
          const pt = pressTag(state, i);
          const tgt = isEnemy && sel && targets === "column";
          const gone = isEnemy && giant ? LAYOUT[giant.kind][i] : undefined; // a giant's part that is gone
          const gm = !isEnemy ? markAt(i) : [];
          const coreHere = !isEnemy && giant?.kind === "batterer" && giant.core === "open" && giant.coreCol === i;
          return (
            <button key={i} className={`token empty ${tgt ? "target" : ""}${pt ? ` press${pt.due ? " due" : ""}` : ""}${gone ? " gone" : ""}${gm.length ? " gmark" : ""}${coreHere ? " coreopen" : ""}`} onClick={() => tapEmpty(i)} aria-label={pt ? `empty column ${i + 1}, ${pt.due ? "press slams this turn" : pt.text.slice(2).toLowerCase()}` : gone ? `column ${i + 1}: the ${SHORT[gone[0]].toLowerCase()} is gone` : `empty column ${i + 1}${gm.length ? `, ${gm.map((m) => `${m.label.toLowerCase()} ${m.dmg}`).join(", ")} lands here` : ""}`}>
              {pt && <div className={`presstag${pt.due ? " due" : ""}`}>{pt.text}</div>}
              {gone && <span className="gonetag">{SHORT[gone[0]]} gone</span>}
              {coreHere && <span className="gcoretag">CORE</span>}
              {gm.length > 0 && (
                <span className="gmarktag">
                  {gm.map((m) => `${m.label} ${m.dmg}`).join(" + ")}
                </span>
              )}
              <span className="colnum">{i + 1}</span>
            </button>
          );
        }
        return <Token key={u.uid} unit={u} state={state} target={glow(u)} open={inspect === u.uid} onClick={() => tapUnit(u)} />;
      })}
    </div>
  );

  const sheet = state.tap ? (
    <div className="sheet">
      <div className="sheet-head">
        <b>Memory Tap connected</b>
        <span>choose one read</span>
      </div>
      {tapCommands(state).map((c) => (
        <button key={c.cmd} className="btn mini" onClick={() => dispatch({ type: "command", uid: "tap", cmd: c.cmd })}>
          {c.label}
          <small>{c.detail}</small>
        </button>
      ))}
    </div>
  ) : inspected ? (
    <div className={`sheet ${inspected.side === "enemy" ? "foe" : "self"}`}>
      <div className="sheet-head">
        <b>
          {label(inspected.kind)}
          {inspected.variant ? ` (${VARIANTS.find((v) => v.id === inspected.variant)?.name})` : ""}
          {inspected.crazy ? " [CRAZY]" : ""}
        </b>
        <span>
          {inspected.hp}/{inspected.maxHp} HP{inspected.armor ? ` · ${inspected.armor} armor` : ""}
          {inspected.atk ? ` · ${inspected.atk} dmg` : ""}
        </span>
        <button className="ib close" onClick={clear} aria-label="Close">
          <Icon name="close" size={14} />
        </button>
      </div>
      {statusLines(state, inspected).map((l, i) => (
        <div key={i} className="sheet-line">
          {l}
        </div>
      ))}
      {shift && destination !== null && (
        <div className="shift-preview">
          <div aria-live="polite" aria-atomic="true">
            <strong>Shift preview · column {destination + 1}</strong>
            {shiftPreview(state, inspected, destination).map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
          <button
            className="btn mini gold"
            onClick={() => {
              dispatch({ type: "command", uid: inspected.uid, cmd: shift.cmd });
              clear();
            }}
          >
            Confirm shift · {freeShifts(state) > 0 ? "free (Speed Blitz)" : state.energy >= RULES.jubeyMoveEnergy ? `${RULES.jubeyMoveEnergy} Energy` : "use cell charge"}
          </button>
          <button className="btn mini" onClick={() => setShiftCmd(null)}>
            Cancel
          </button>
        </div>
      )}
      {commands.map((c) => (
        <button key={c.cmd} className="btn mini" disabled={!c.enabled} onClick={() => runCmd(c)}>
          {inspected.kind === "jubey" && (c.cmd === "shift-left" || c.cmd === "shift-right") ? `Preview ${c.label.toLowerCase()}` : c.label}
          <small>{c.detail}</small>
        </button>
      ))}
    </div>
  ) : null;

  const intents = enemies.map((u) => ({ u, it: intentOf(state, u) })).filter((x) => x.it && x.it.kind !== "idle");
  const latest = latestLines(state.log, 3);

  return (
    <section className={`battle ${sel ? "aiming" : ""} ${inspected || state.tap ? "inspecting" : ""}`}>
      <div className="field">
        {state.team.introduced && enemies.some((u) => u.pilot || u.kind === "relay") && <TeamBar state={state} />}
        <div className="lanehead enemy">
          <span className="label">Enemy lane</span>
          <span className="aimtag" title="Chance an ordinary enemy shot lands this turn">
            <Icon name="target" size={11} /> aim {pct(enemyHitChance(state))}
          </span>
          {state.queue.length > 0 && <span className="tag warn">{state.queue.length} inbound</span>}
          {state.extension && <span className="tag bad">WRONG HALLWAY</span>}
          {state.hallHazard && (
            <span className={`tag ${state.hallHazard === "cache" ? "good" : "warn"} hzchip`} title={HAZARD_TEXT[state.hallHazard]}>
              <Icon name={HAZARD_ICON[state.hallHazard]} size={11} /> {HAZARD_NAME[state.hallHazard].toUpperCase()}
            </span>
          )}
          {state.revisit && <span className="tag good">BACK IN ROOM {state.revisit.room}</span>}
          {giant && (
            <span className="tag bad gname" title={`It leaves after turn ${RULES.giantLeave} if it still stands.`}>
              <Icon name="giant" size={11} /> {GIANT_NAMES[giant.kind].toUpperCase()} · leaves after turn {RULES.giantLeave}
            </span>
          )}
          {state.lvl.press && (
            <span className={`tag ${state.lvl.press.at === state.turn ? "bad" : "warn"}`}>
              <Icon name="press" size={11} /> PRESS col {state.lvl.press.col + 1}
              {state.lvl.press.at === state.turn ? ": SLAMS THIS TURN" : ` · turn ${state.lvl.press.at}`}
            </span>
          )}
        </div>
        <div className="lanes">
          {lane(enemies, true)}
          <Threats state={state} focus={inspect} />
          {lane(friends, false)}
        </div>
        <div className="lanehead friendly">
          <span className="label">Your line</span>
          {state.minesArmed > 0 && <span className="tag">AM Mine armed</span>}
          {(state.wrecks.length > 0 || state.ejected) && <span className="tag">Wrecks {state.wrecks.length}</span>}
          {eject && (
            <button className="btn mini gold" disabled={!eject.enabled} onClick={() => dispatch({ type: "command", uid: "ejected", cmd: "retrieve" })}>
              {eject.label}
              <small>{eject.detail}</small>
            </button>
          )}
        </div>
        <button className="ticker" onClick={() => setFeed(true)} aria-label="Open the log">
          <span className="label">{recap.length ? "Last round" : "Log"}</span>
          <span className="tick">
            {(recap.length ? recap.slice(0, 3) : latest).map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </span>
          <Icon name="log" size={14} />
        </button>
      </div>

      <aside className="intel">
        {sheet ?? (
          <div className="known">
            <div className="label">Known intentions</div>
            {intents.length === 0 && <div className="muted small">{state.hallHazard === "dark" ? "Blackout: nothing to see." : "Nothing telegraphed."}</div>}
            {intents.map(({ u, it }) => (
              <button key={u.uid} className={`kline i-${it!.blocked ? "blocked" : it!.kind}`} onClick={() => tapUnit(u)}>
                <Icon name={it!.blocked ? "plug" : it!.icon} size={12} />
                <b>{SHORT[u.kind]}</b>
                <span>
                  {planText(state, u)}
                  {it!.blocked && <em> · {it!.blocked.toLowerCase()}</em>}
                </span>
              </button>
            ))}
          </div>
        )}
      </aside>
      {sheet && <div className="sheet-float">{sheet}</div>}

      <aside className={`feed ${feed ? "open" : ""}`}>
        <div className="feed-head">
          <span className="label">Combat log</span>
          <button className="ib" onClick={() => setFeed(false)} aria-label="Close the log">
            <Icon name="close" size={14} />
          </button>
        </div>
        {recap.length > 0 && (
          <div className="recap">
            <div className="label">Last round</div>
            {recap.slice(0, 14).map((l, i) => (
              <div key={i} style={{ animationDelay: `${i * 60}ms` }}>
                {l}
              </div>
            ))}
          </div>
        )}
        <Log lines={state.log} />
      </aside>

      <div className="dock">
        {sel && def && (
          <div className="preview">
            <CardView card={sel} big dim={!!no} why={no ? `Can't play: ${no}` : null} />
            <div className="prompt">{prompt}</div>
            <div className="pv-side">
              {!no && targets === null && (
                <button className="btn gold" onClick={() => play({})}>
                  Play<span className="pv-name"> {cardName(sel.id, sel.variant)}</span>
                </button>
              )}
              <button className="btn ghost mini" onClick={clear}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <div className="dockbar">
          <span className={`orb ${state.energy === 0 ? "empty" : ""}`} title={`Energy ${state.energy} of ${state.energyCap + state.bonusEnergy}`}>
            <b>{state.energy}</b>
            <small>/{state.energyCap + state.bonusEnergy}</small>
            <Icon name="energy" size={11} />
          </span>
          <span className="pile" title={`Draw pile: ${state.draw.length}`}>
            <Icon name="deck" size={13} />
            {state.draw.length}
          </span>
          <span className="pile" title={`Used this fight: ${state.discard.length}`}>
            <Icon name="discard" size={13} />
            {state.discard.length}
          </span>
          {state.stripped > 0 && <span className="tag bad">STRIPPED {state.stripped}</span>}
          {burst !== null && jub && (
            <button
              className="btn danger mini burst"
              disabled={burst !== "" || state.energy < RULES.btBurstEnergy}
              onClick={() => dispatch({ type: "command", uid: jub.uid, cmd: "burst-core" })}
              title={burst || `Burst the open core: ${RULES.btBurstNear} to everything of yours beside it, ${RULES.btBurstHull} to the Batterer. It gets nothing.`}
            >
              Burst core · {RULES.btBurstEnergy}
              <Icon name="energy" size={10} />
            </button>
          )}
          <span className="aim">{sel ? "" : prompt}</span>
          {!state.scanned && (
            <button className="btn ghost mini scan" disabled={state.energy < 1} onClick={() => dispatch({ type: "scan" })} title="One more Observation roll on every unidentified enemy modification. Once per fight.">
              Scan · 1
              <Icon name="energy" size={10} />
            </button>
          )}
          <button
            className={`btn endturn ${noneLeft ? "ready" : ""}`}
            onClick={() => {
              clear();
              dispatch({ type: "endTurn" });
            }}
          >
            End turn
          </button>
        </div>
        <div className="hand" style={{ ["--n" as string]: String(Math.max(1, state.hand.length)) }}>
          {state.hand.map((c) => (
            <CardView key={c.uid} card={c} selected={c.uid === selUid} dim={!canPlay(state, c)} onClick={() => tapCard(c)} />
          ))}
          {state.hand.length === 0 && <div className="muted handempty">Hand empty. End the turn.</div>}
        </div>
      </div>
    </section>
  );
}

/** Newest log lines that are not chatter, for the one-line ticker. */
function latestLines(log: string[], n: number): string[] {
  const out: string[] = [];
  for (const l of log) {
    if (l.startsWith("— ")) {
      if (out.length) break;
      continue;
    }
    if (isFlavor(l)) continue;
    out.push(l);
    if (out.length >= n) break;
  }
  return out;
}

/**
 * v1.5: attack lines across the gap between the lanes, Into the Breach style: from each
 * enemy to what its telegraphed shot will hit. Drawn in percentages so they stay straight
 * at any width. The enemy you are looking at is drawn bright.
 */
function Threats({ state, focus }: { state: GameState; focus: string | null }) {
  const lines: { key: string; x1: number; x2: number; kind: string; dim: boolean; dmg: number }[] = [];
  const x = (slot: number) => ((slot + 0.5) / RULES.lanes) * 100;
  for (const u of living(state, "enemy")) {
    const it = intentOf(state, u);
    if (!it || it.blocked) continue;
    const from = it.walk ?? u.slot;
    const dim = !!focus && focus !== u.uid;
    if ((it.kind === "attack" || it.kind === "missile" || it.kind === "chase") && it.target && it.target.side === "friendly") lines.push({ key: u.uid, x1: x(from), x2: x(it.target.slot), kind: it.kind, dim, dmg: it.dmg });
    if (it.kind === "shell" && it.col !== undefined) lines.push({ key: u.uid, x1: x(from), x2: x(it.col), kind: "shell", dim, dmg: it.dmg });
  }
  return (
    <svg className="threats" aria-hidden="true">
      {lines.map((l) =>
        l.kind === "shell" ? (
          <g key={l.key} className={`th-shell ${l.dim ? "dim" : ""}`}>
            <line x1={`${l.x1}%`} y1="0" x2={`${l.x2}%`} y2="100%" />
            <circle cx={`${l.x2}%`} cy="calc(100% - 4px)" r="4" />
          </g>
        ) : (
          <g key={l.key} className={`th-${l.kind} ${l.dim ? "dim" : ""}`}>
            <line x1={`${l.x1}%`} y1="0" x2={`${l.x2}%`} y2="100%" />
            <circle cx={`${l.x2}%`} cy="100%" r="3.5" />
          </g>
        ),
      )}
    </svg>
  );
}

/** Compact R-8 status; tap to expand the pilot roster. */
export function TeamBar({ state }: { state: GameState }) {
  const [open, setOpen] = useState(false);
  const sum = teamSummary(state);
  return (
    <button className="teambar" onClick={() => setOpen(!open)} aria-expanded={open}>
      <span className="teamname">RELAY SECTION R-8</span>
      <span>
        {sum[0].value} · Pursuit: {sum[5].value}
        {state.teamOrder ? ` · ORDER: ${state.teamOrder}` : ""}
      </span>
      {open && (
        <span className="teamopen">
          {sum.map((x) => (
            <span key={x.label}>
              {x.label}: {x.value}
            </span>
          ))}
          {pilotRoster(state).map((x) => (
            <span key={x} className="pilotline">
              {x}
            </span>
          ))}
          {state.team.ending && <span className="pilotline">Outcome: {state.team.ending}</span>}
        </span>
      )}
    </button>
  );
}
