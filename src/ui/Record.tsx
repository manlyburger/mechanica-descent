// v1.4: the service record on the title, loadout and end screens.
import { GUARDIAN_TITLES, PACKS, type ServiceRecord } from "../game/record";
import type { GameState } from "../game/engine";
import type { Dispatch } from "./shared";

/** One or two lines: runs, clean exits, deepest room, guardians. Nothing on a blank record. */
export function RecordLine({ record }: { record: ServiceRecord }) {
  if (record.runs === 0 && record.bestRoom === 0) return null;
  const g = GUARDIAN_TITLES.filter((t) => record.guardians[t]).map((t) => {
    const x = record.guardians[t];
    return `${t} ${x.beaten}–${x.lost}`;
  });
  return (
    <div className="record">
      <p className="muted">
        <b>Service record.</b> {record.runs} run{record.runs === 1 ? "" : "s"} · {record.clean} clean · deepest room {record.deepestRoom}
        {record.bestRoom ? ` · deepest clean exit: room ${record.bestRoom}` : ""}
        {record.custody ? ` · ${record.custody} taken into custody` : ""}
      </p>
      {g.length > 0 && <p className="muted">Guardians, beaten–lost: {g.join(" · ")}</p>}
    </div>
  );
}

/** The packages on the loadout screen: unlocked ones as picks, locked ones greyed with what opens them. */
export function Packages({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const open = state.meta?.packs ?? [];
  return (
    <>
      <p className="muted packhead">From your service record. Each one takes the place of the three above.</p>
      {PACKS.map((p) => {
        const ok = open.includes(p.id);
        return (
          <button key={p.id} className="btn" disabled={!ok} onClick={() => dispatch({ type: "loadout", pick: p.id })}>
            {p.name}
            <small>{ok ? p.blurb : `Locked. ${p.lock}`}</small>
          </button>
        );
      })}
    </>
  );
}
