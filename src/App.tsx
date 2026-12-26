import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { RULES } from "./game/data";
import {
  SAVE_VERSION,
  createGame,
  reduce,
  installQa,
  migrate,
  type GameState,
  type Action,
} from "./game/engine";
import { applyRun, bankDragon, blankRecord, cleanRecord, dragonTaken, runSummary, seedFromBest, type ServiceRecord } from "./game/record";
import { loadableRun } from "./game/savecode";
import { Codes } from "./ui/Codes";
import { Battle } from "./ui/Battle";
import { Salvage, Reward, Decon, Tech, End } from "./ui/Between";
import { EventPanel } from "./ui/EventPanel";
import { Gear, Help } from "./ui/Help";
import { Route } from "./ui/Route";
import { Title, Loadout } from "./ui/Start";
import { newSeed, Log } from "./ui/shared";
import { Hud, Settings } from "./ui/Hud";
import { GiantArrival } from "./ui/Giants";
import { Machine } from "./ui/Machine";
import { usePrefs } from "./ui/prefs";
import { Crew } from "./ui/Crew";

import "./ui/legacy.css";
import "./App.css";
import "./ui/v16.css";
import "./ui/v17.css";
import "./ui/v18.css";
import "./ui/v19.css";
import { useSound } from "./ui/soundCues";
import { MapOverlay } from "./ui/DungeonMap";
const KEY = "mechanica-descent-v11";
// v1.4: the service record, the run a code replaced, and the record a code replaced. This browser only.
const RECORD_KEY = "mechanica-descent-record";
const ASIDE_KEY = "mechanica-descent-v11-aside";
const RECORD_ASIDE_KEY = "mechanica-descent-record-aside";
const OLD_KEYS = ["mechanica-descent-v10", "mechanica-descent-v9", "mechanica-descent-v8", "mechanica-descent-v7", "mechanica-descent-v6"];

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeJson(key: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

function load(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as GameState;
      if (s && s.v === SAVE_VERSION && Array.isArray(s.deck) && Array.isArray(s.wrecks) && s.team && Array.isArray(s.roster)) return s;
    }
    // A run saved by an earlier version carries over (v6 gains Observation).
    for (const k of OLD_KEYS) {
      const old = localStorage.getItem(k);
      if (!old) continue;
      const s = migrate(JSON.parse(old));
      if (s && Array.isArray(s.deck) && Array.isArray(s.wrecks) && s.team) return s;
    }
  } catch {
    /* storage unavailable or save unreadable: start clean */
  }
  return createGame(newSeed());
}

type AppAction = Action | { type: "replace"; state: GameState };
const appReduce = (prev: GameState, a: AppAction): GameState => (a.type === "replace" ? a.state : reduce(prev, a));
const runId = (seed: number) => `${seed}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

function App() {
  const [state, rawDispatch] = useReducer(appReduce, undefined, load);
  const [help, setHelp] = useState(false);
  const [crew, setCrew] = useState(false);
  const [codes, setCodes] = useState(false);
  const [settings, setSettings] = useState(false);
  const [machine, setMachine] = useState(false); // v1.6: RA-RE's machine, only while you hold a token
  const [mapOpen, setMapOpen] = useState(false); // v1.7: the dungeon map
  const [prefs, setPrefs] = usePrefs();
  useSound(state, prefs); // v1.8
  const [record, setRecord] = useState<ServiceRecord>(() => seedFromBest(cleanRecord(readJson(RECORD_KEY) ?? blankRecord()), state.best ?? 0));
  const [aside, setAside] = useState<GameState | null>(() => loadableRun(readJson(ASIDE_KEY)));
  const [recordAside, setRecordAside] = useState<ServiceRecord | null>(() => {
    const r = readJson(RECORD_ASIDE_KEY);
    return r ? cleanRecord(r) : null;
  });
  const recordRef = useRef(record);
  recordRef.current = record;

  // A new run carries a read-only copy of the record and an id the record counts once.
  const dispatch = useCallback((a: Action) => {
    if (a.type === "start") {
      rawDispatch({ ...a, runId: a.runId ?? runId(a.seed ?? 1), record: recordRef.current });
      setRecord((r) => dragonTaken(r)); // v1.6: carried tokens leave the record with the new run
    } else rawDispatch(a);
  }, []);

  useEffect(() => writeJson(RECORD_KEY, record), [record]);
  useEffect(() => writeJson(ASIDE_KEY, aside), [aside]);
  useEffect(() => writeJson(RECORD_ASIDE_KEY, recordAside), [recordAside]);
  // A finished run goes on the record once (applyRun ignores an id it has seen).
  useEffect(() => {
    if (state.phase === "win" || state.phase === "dead") setRecord((r) => applyRun(r, runSummary(state)));
  }, [state.phase, state.runId]); // eslint-disable-line react-hooks/exhaustive-deps

  const live = state.phase !== "title" && state.phase !== "win" && state.phase !== "dead";
  const keepAside = () => {
    if (live) setAside(structuredClone(state));
  };

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state]);
  useEffect(() => {
    if (import.meta.env.DEV || location.search.includes("qa")) installQa(dispatch, () => state);
  }, [state]);

  const inRun = state.phase !== "title";
  const stain = Math.min(3, Math.floor(state.contamination / RULES.contamPerRot));

  return (
    <div className={`shell phase-${state.phase} ${state.phase === "player" ? "fighting" : ""} stain-${stain} ${prefs.calm ? "calm" : ""} ${prefs.lines ? "" : "nolines"}`}>
      <Hud
        state={state}
        crew={crew}
        codes={codes}
        help={help}
        settings={settings}
        onCrew={() => setCrew(true)}
        onCodes={() => setCodes(!codes)}
        onHelp={() => setHelp(!help)}
        onSettings={() => setSettings(!settings)}
        onMachine={() => setMachine(true)}
        onMap={() => setMapOpen(true)}
      />
      {mapOpen && inRun && state.phase !== "loadout" && <MapOverlay state={state} onClose={() => setMapOpen(false)} />}
      {state.phase === "player" && <GiantArrival state={state} calm={prefs.calm} />}
      {machine && (state.dragon?.tokens || state.dragon?.last) ? <Machine state={state} dispatch={dispatch} calm={prefs.calm} onClose={() => setMachine(false)} /> : null}
      {inRun && <Gear state={state} />}
      {help && <Help />}
      {settings && <Settings prefs={prefs} set={setPrefs} onClose={() => setSettings(false)} />}
      {codes && (
        <Codes
          state={state}
          record={record}
          backup={aside}
          recordBackup={recordAside}
          onRun={(s) => {
            keepAside();
            rawDispatch({ type: "replace", state: s });
          }}
          onSeed={(seed) => {
            keepAside();
            dispatch({ type: "start", seed });
          }}
          onRecord={(r) => {
            setRecordAside(record);
            setRecord(r);
          }}
          onRestore={() => {
            // v1.6: the unfinished run thrown away gives its dragon tokens back to the record
            if (aside && live && state.dragon?.tokens) setRecord((r) => bankDragon(r, state.dragon?.tokens));
            if (aside) rawDispatch({ type: "replace", state: aside });
            setAside(null);
          }}
          onRestoreRecord={() => {
            if (recordAside) setRecord(recordAside);
            setRecordAside(null);
          }}
          onClose={() => setCodes(false)}
        />
      )}

      {inRun && state.notices.length > 0 && (
        <section className="panel notice" role="status">
          <h2>{state.notices[0].title}</h2>
          {state.notices[0].lines.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
          <button className="btn gold" onClick={() => dispatch({ type: "dismiss" })}>
            OK
          </button>
        </section>
      )}
      {state.phase === "title" && <Title record={record} dispatch={dispatch} onCodes={() => setCodes(true)} />}
      {state.phase === "loadout" && <Loadout state={state} record={record} dispatch={dispatch} />}
      {state.phase === "route" && <Route state={state} dispatch={dispatch} calm={prefs.calm} onMap={() => setMapOpen(true)} />}
      {state.phase === "event" && <EventPanel state={state} dispatch={dispatch} />}
      {state.phase === "player" && <Battle state={state} dispatch={dispatch} />}
      {state.phase === "salvage" && <Salvage state={state} dispatch={dispatch} />}
      {state.phase === "reward" && <Reward state={state} dispatch={dispatch} />}
      {state.phase === "decon" && <Decon state={state} dispatch={dispatch} />}
      {state.phase === "tech" && <Tech state={state} dispatch={dispatch} />}
      {(state.phase === "win" || state.phase === "dead") && <End state={state} record={record} dispatch={dispatch} />}

      {inRun && state.phase !== "player" && <Log lines={state.log} />}
      {crew && <Crew state={state} dispatch={dispatch} onClose={() => setCrew(false)} />}
    </div>
  );
}

export default App;
