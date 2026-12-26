// v1.5: the heads-up bar. One slim row of gauges instead of two rows of chips; the
// buttons that open the crew, the codes, the rules and the settings sit top right.
import { returnsLeft } from "../game/content18";
import { RULES } from "../game/data";
import { jubey, rotCards, P, type GameState } from "../game/engine";
import { levelStrip } from "../game/levels";
import { Icon } from "./Icons";
import { BUILD, THEMES, type Prefs } from "./prefs";

function Gauge({ icon, value, label, hot, zero, wide }: { icon: string; value: string; label: string; hot?: boolean; zero?: boolean; wide?: boolean }) {
  return (
    <span className={`gauge ${hot ? "hot" : ""} ${zero ? "zero" : ""} ${wide ? "wide" : ""}`} title={label}>
      <Icon name={icon} size={13} />
      <b>{value}</b>
      <span className="sr">{label}</span>
    </span>
  );
}

/** Jubey's hull as skewed pips (the Jubey Combat Sandbox's bars), with the number beside it. */
export function HullPips({ hp, max, block }: { hp: number; max: number; block?: number }) {
  const n = Math.max(max, 1);
  return (
    <span className={`hull ${hp <= 2 ? "low" : ""}`} title={`Jubey: ${hp} of ${max} HP${block ? `, Block ${block}` : ""}`}>
      <Icon name="hp" size={12} />
      <span className="pips" aria-hidden="true">
        {Array.from({ length: Math.min(n, 14) }, (_, i) => (
          <i key={i} className={i < hp ? "on" : ""} />
        ))}
      </span>
      <b>
        {hp}/{max}
      </b>
      {block ? (
        <span className="blk">
          <Icon name="block" size={11} />
          {block}
        </span>
      ) : null}
      <span className="sr">
        Jubey {hp} of {max} HP
      </span>
    </span>
  );
}

export function Hud({
  state,
  crew,
  codes,
  help,
  settings,
  onCrew,
  onCodes,
  onHelp,
  onSettings,
  onMachine,
  onMap,
}: {
  state: GameState;
  crew: boolean;
  codes: boolean;
  help: boolean;
  settings: boolean;
  onCrew: () => void;
  onCodes: () => void;
  onHelp: () => void;
  onSettings: () => void;
  onMachine?: () => void;
  onMap?: () => void;
}) {
  const j = jubey(state);
  const inRun = state.phase !== "title";
  const gauges = inRun && state.phase !== "loadout";
  const lv = gauges ? levelStrip(state) : null;
  const crewN = P.crewCount(state);
  return (
    <header className="hud">
      <div className="hud-bar">
        <div className="brandmark" aria-label="Mechanica Descent">
          <span className="brand">MECHANICA</span>
          <span className="sub">DESCENT</span>
        </div>
        {lv && (
          <button className="depth" onClick={onMap} title={`Room ${state.room}. ${lv.title}. Open the map.`} aria-label={`Room ${state.room}, ${lv.title}. Open the map.`}>
            <Icon name="map" size={12} />
            <b>R{state.room}</b>
            <span>{lv.title.split(":")[0].replace("Level ", "L")}</span>
          </button>
        )}
        <span className="hud-btns">
          {inRun && (crewN > 0 || state.items.length > 0 || state.parts > 0) && (
            <button className={`ib ${crew ? "on" : ""}`} onClick={onCrew} aria-label={`Crew, ${crewN}`} title="Crew and equipment">
              <Icon name="crew" size={16} />
              <span className="ibn">{crewN}</span>
            </button>
          )}
          <button className={`ib ${codes ? "on" : ""}`} onClick={onCodes} aria-expanded={codes} aria-label="Run codes" title="Run codes">
            <Icon name="codes" size={16} />
          </button>
          <button className={`ib ${help ? "on" : ""}`} onClick={onHelp} aria-expanded={help} aria-label="Rules" title="Rules">
            <Icon name="rules" size={16} />
          </button>
          <button className={`ib ${settings ? "on" : ""}`} onClick={onSettings} aria-expanded={settings} aria-label="Settings" title="Settings">
            <Icon name="menu" size={16} />
          </button>
        </span>
      </div>
      {gauges && (
        <div className="gauges">
          <HullPips hp={j ? j.hp : 0} max={state.jubeyMax} block={state.phase === "player" ? state.block : 0} />
          {/* v1.8: the rare chips come first, so a phone never scrolls them out of sight */}
          {(state.dragon?.tokens ?? 0) > 0 && (
            <button className="gauge dragon" onClick={onMachine} title="Dragon tokens: something hums for them" aria-label={`Dragon tokens, ${state.dragon!.tokens}. Open RA-RE's machine.`}>
              <Icon name="dragon" size={13} />
              <b>{state.dragon!.tokens}</b>
            </button>
          )}
          {returnsLeft(state) > 0 && (
            <button className="gauge returns" onClick={onMap} title="Returns: go back through a hall you passed by, between rooms" aria-label={`Returns, ${returnsLeft(state)}. Open the map.`}>
              <Icon name="back" size={13} />
              <b>{returnsLeft(state)}</b>
            </button>
          )}
          <Gauge icon="scrap" value={String(state.scrap)} label="Scrap" />
          <Gauge icon="threat" value={String(state.threat)} label="Threat" hot={state.threat >= RULES.threatPerDrone} zero={state.threat === 0} />
          <Gauge icon="madness" value={String(state.madness)} label="Madness" hot={state.madness >= RULES.highMadness} zero={state.madness === 0} />
          <Gauge icon="teeth" value={`${state.nightmare}/${RULES.nightmareThreshold}`} label="Nightmare (Teeth)" hot={state.nightmare >= RULES.nightmareThreshold - 2} zero={state.nightmare === 0} wide />
          <Gauge icon="contam" value={String(state.contamination)} label="Contamination" hot={rotCards(state) > 0} zero={state.contamination === 0} />
          {state.cash > 0 && <Gauge icon="cash" value={String(state.cash)} label="Cash" />}
          {state.rs > 0 && <Gauge icon="rs" value={String(state.rs)} label="RS" />}
        </div>
      )}
    </header>
  );
}

/** v1.5: Settings. Screen only: theme, text size, attack lines, motion. */
export function Settings({ prefs, set, onClose }: { prefs: Prefs; set: (p: Partial<Prefs>) => void; onClose: () => void }) {
  return (
    <section className="panel settings" role="dialog" aria-label="Settings">
      <div className="panel-head">
        <h2>Settings</h2>
        <button className="ib" onClick={onClose} aria-label="Close settings">
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="label">Theme</div>
      <div className="seg">
        {THEMES.map((t) => (
          <button key={t.id} className={`segb ${prefs.theme === t.id ? "on" : ""}`} onClick={() => set({ theme: t.id })}>
            {t.name}
            <small>{t.note}</small>
          </button>
        ))}
      </div>
      <div className="label">Text size</div>
      <div className="seg">
        {([0.92, 1, 1.12] as const).map((v) => (
          <button key={v} className={`segb ${prefs.text === v ? "on" : ""}`} onClick={() => set({ text: v })}>
            {v < 1 ? "Small" : v > 1 ? "Large" : "Normal"}
          </button>
        ))}
      </div>
      <div className="label">Battle</div>
      <div className="seg">
        <button className={`segb ${prefs.lines ? "on" : ""}`} onClick={() => set({ lines: !prefs.lines })}>
          Attack lines {prefs.lines ? "on" : "off"}
          <small>Lines from each enemy to what it will hit</small>
        </button>
        <button className={`segb ${prefs.calm ? "on" : ""}`} onClick={() => set({ calm: !prefs.calm })}>
          Motion {prefs.calm ? "off" : "on"}
          <small>Pulses, slides and glows</small>
        </button>
      </div>
      <div className="label">Sound</div>
      <div className="seg">
        <button className={`segb ${prefs.sound ? "on" : ""}`} onClick={() => set({ sound: !prefs.sound })}>
          Sound {prefs.sound ? "on" : "off"}
          <small>Hits, doors, giants, the machine</small>
        </button>
        <button className={`segb ${prefs.hum && prefs.sound ? "on" : ""}`} disabled={!prefs.sound} onClick={() => set({ hum: !prefs.hum })}>
          Hum {prefs.hum ? "on" : "off"}
          <small>A low drone under the descent</small>
        </button>
      </div>
      <label className="soundrow small">
        Volume
        <input type="range" id="volume" min={0} max={1} step={0.05} value={prefs.volume} disabled={!prefs.sound} onChange={(e) => set({ volume: Number(e.target.value) })} aria-label="Volume" />
        {Math.round(prefs.volume * 100)}%
      </label>
      <p className="muted small">These live in this browser only. They change nothing in a run, a save or a run code. Build {BUILD}.</p>
    </section>
  );
}
