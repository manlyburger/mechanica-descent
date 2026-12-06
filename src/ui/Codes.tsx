// v1.4: run codes. Copy this run, start a friend's seed, carry a run or the
// service record to another device.
import { useState } from "react";
import { levelFor } from "../game/levels";
import type { GameState } from "../game/engine";
import type { ServiceRecord } from "../game/record";
import { copy, readCode, recordCode, runCode, seedCode, type ReadCode } from "../game/savecode";

export interface CodesProps {
  state: GameState;
  record: ServiceRecord;
  /** The run kept aside when a code replaced it, if there is one. */
  backup: GameState | null;
  /** The record kept aside when a code replaced it, if there is one. */
  recordBackup: ServiceRecord | null;
  onRun: (s: GameState) => void;
  onSeed: (seed: number) => void;
  onRecord: (r: ServiceRecord) => void;
  onRestore: () => void;
  onRestoreRecord: () => void;
  onClose: () => void;
}

export const inRun = (s: GameState) => s.phase !== "title" && s.phase !== "win" && s.phase !== "dead";
const where = (s: GameState) => (s.room > 0 ? `room ${s.room}, Level ${levelFor(s.room).number}` : "the loadout");

function describe(c: ReadCode): string {
  if (c.kind === "seed") return `Seed ${c.seed}: a fresh run on the same rooms, from the loadout.`;
  if (c.kind === "record") return `A service record: ${c.record.runs} runs, ${c.record.clean} clean, deepest room ${c.record.deepestRoom}.`;
  const s = c.state;
  if (!inRun(s)) return `A finished run (seed ${s.seed}, ${s.phase === "win" ? "walked out clean" : "lost"} in room ${s.room}).`;
  const j = s.units.find((u) => u.kind === "jubey" && u.hp > 0);
  return `A run in ${where(s)}, Jubey ${j ? j.hp : 0}/${s.jubeyMax} HP, ${s.deck.length} cards, seed ${s.seed}.`;
}

function CopyRow({ label, make }: { label: string; make: () => Promise<string> }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <div className="coderow">
      <button
        className="btn mini"
        onClick={async () => {
          const t = await make();
          setText(t);
          setMsg((await copy(t)) ? "Copied." : "Copy it from the box.");
        }}
      >
        {label}
      </button>
      {msg && <span className="muted"> {msg}</span>}
      {text && <textarea className="codebox" readOnly value={text} rows={3} onFocus={(e) => e.currentTarget.select()} />}
    </div>
  );
}

export function Codes(p: CodesProps) {
  const [paste, setPaste] = useState("");
  const [read, setRead] = useState<ReadCode | null>(null);
  const [err, setErr] = useState("");
  const live = inRun(p.state);
  const replaces = read && (read.kind === "run" || read.kind === "seed") && live;

  const load = () => {
    if (!read) return;
    if (read.kind === "run") p.onRun(read.state);
    else if (read.kind === "seed") p.onSeed(read.seed);
    else p.onRecord(read.record);
    setPaste("");
    setRead(null);
    p.onClose();
  };

  return (
    <section className="panel codes">
      <h2>Run codes</h2>
      <p className="muted">A code is your run as text. Paste it on another device to carry on, or send it to someone to play from the same spot.</p>
      {live && <CopyRow label="Copy this run's code" make={() => runCode(p.state)} />}
      {p.state.room > 0 && <CopyRow label={`Copy seed ${p.state.seed} (a fresh start on these rooms)`} make={() => seedCode(p.state.seed)} />}
      {p.record.runs > 0 && <CopyRow label="Copy your service record" make={() => recordCode(p.record)} />}

      <label className="muted codelabel" htmlFor="codein">
        Paste a code
      </label>
      <textarea
        id="codein"
        className="codebox"
        rows={3}
        value={paste}
        placeholder="MDX1.g.…"
        onChange={(e) => {
          setPaste(e.target.value);
          setRead(null);
          setErr("");
        }}
      />
      <button
        className="btn mini"
        disabled={!paste.trim()}
        onClick={async () => {
          try {
            setRead(await readCode(paste));
            setErr("");
          } catch (e) {
            setRead(null);
            setErr(`Can't load it: ${(e as Error).message}.`);
          }
        }}
      >
        Read the code
      </button>
      {err && <p className="muted warn">{err}</p>}
      {read && (
        <div className="coderead">
          <p>{describe(read)}</p>
          {replaces && <p className="muted warn">This takes the place of your run in {where(p.state)}. Your run is kept aside: "Back to my run" brings it back.</p>}
          {read.kind === "record" && <p className="muted warn">This takes the place of this browser's record ({p.record.runs} runs). Yours is kept aside.</p>}
          <button className="btn gold" onClick={load}>
            {read.kind === "seed" ? "Start this seed" : read.kind === "record" ? "Use this record" : "Load this run"}
          </button>
        </div>
      )}
      {p.recordBackup && (
        <button className="btn mini ghost" onClick={() => (p.onRestoreRecord(), p.onClose())}>
          Back to my record ({p.recordBackup.runs} runs)
        </button>
      )}
      {p.backup && (
        <button className="btn mini ghost" onClick={() => (p.onRestore(), p.onClose())}>
          Back to my run ({where(p.backup)})
        </button>
      )}
    </section>
  );
}
