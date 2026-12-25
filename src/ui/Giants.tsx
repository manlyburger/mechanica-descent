// v1.6: the wreck giants on screen. One drawing spans the enemy lane behind the part tiles,
// so each tile sits over the part it is; a part that is destroyed goes dark in the drawing.
// Each giant has its own arrival scene. All of it is placeholder art until Anthony draws them.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GIANT_NAMES, GIANT_OPENING } from "../game/giants";
import type { GameState, GiantKind, GiantPart } from "../game/state";

const W = 600; // six columns of 100

/** Which parts still stand, by part. */
function standing(state: GameState, kind: GiantKind): Set<GiantPart> {
  return new Set(state.units.filter((u) => u.giant === kind && u.hp > 0).map((u) => u.gpart!));
}

/** The drawing behind the enemy lane. It measures the lane so columns line up and round things stay round. */
export function GiantArt({ state, kind }: { state: GameState; kind: GiantKind }) {
  const ref = useRef<SVGSVGElement>(null);
  const [h, setH] = useState(200);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0) setH(Math.max(90, Math.round((W * r.height) / r.width)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const up = standing(state, kind);
  const g = state.giant;
  return (
    <svg ref={ref} className={`giant-art g-${kind}`} viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      {kind === "batterer" && <Batterer h={h} up={up} flare={(g?.flare ?? 0) > 0} down={!!g?.down} />}
      {kind === "barger" && <Barger h={h} up={up} open={g?.move === "chain" || g?.move === "bite" || g?.move === "feed"} />}
      {kind === "deadstick" && <Deadstick h={h} up={up} open={state.turn % 2 === 1 ? "L" : "R"} down={!!g?.down} />}
    </svg>
  );
}

/** A part's layer: lit while it stands, a dark husk once it is gone. */
function P({ on, children }: { on: boolean; children: ReactNode }) {
  return <g className={on ? "gp on" : "gp off"}>{children}</g>;
}

// ---------- the Batterer: dead guns for clubs, its head caved into its chest, one eye ----------

function Batterer({ h, up, flare, down }: { h: number; up: Set<GiantPart>; flare: boolean; down: boolean }) {
  const top = h * (down ? 0.55 : 0.08);
  const sh = top + h * 0.12; // shoulders
  return (
    <g>
      <defs>
        <linearGradient id="bt-paint" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#9d917c" />
          <stop offset="0.45" stopColor="#4a4237" />
          <stop offset="1" stopColor="#141210" />
        </linearGradient>
        <radialGradient id="bt-core">
          <stop offset="0" stopColor={flare ? "#fff1c2" : "#ffd27a"} />
          <stop offset="0.35" stopColor={flare ? "#ffad33" : "#ff9a3c"} stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff6a1a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bt-gun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1916" />
          <stop offset="1" stopColor="#6d6455" />
        </linearGradient>
      </defs>
      {/* the hulk: shoulders high, the middle sunk where its head went into its chest */}
      <path
        d={`M40 ${h} L55 ${sh + h * 0.1} L95 ${sh} L160 ${sh - h * 0.04} L205 ${sh + h * 0.16} L250 ${sh + h * 0.22} L300 ${sh + h * 0.1} L360 ${sh - h * 0.02} L430 ${sh - h * 0.06} L470 ${sh + h * 0.04} L490 ${h} Z`}
        fill="url(#bt-paint)"
        stroke="#0b0a09"
        strokeWidth="2"
      />
      {/* ribs over the reactor */}
      <P on={up.has("hull")}>
        <ellipse cx="350" cy={sh + h * 0.36} rx="58" ry={h * 0.2} fill="url(#bt-core)" className="bt-glow" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${306 + i * 22} ${sh + h * 0.12} q ${8 - i * 4} ${h * 0.22} 0 ${h * 0.46}`} stroke="#120f0c" strokeWidth="7" fill="none" strokeLinecap="round" />
        ))}
        <path d={`M300 ${sh + h * 0.08} L410 ${sh + h * 0.05}`} stroke="#2a2520" strokeWidth="5" />
      </P>
      {/* the jaw, jutting forward under the caved-in head */}
      <P on={up.has("jaw")}>
        <path
          d={`M205 ${sh + h * 0.3} L292 ${sh + h * 0.28} L300 ${sh + h * 0.42} L262 ${sh + h * 0.56} L214 ${sh + h * 0.52} Z`}
          fill="#3b342c"
          stroke="#0b0a09"
          strokeWidth="2"
        />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${222 + i * 18} ${sh + h * 0.31} l6 ${h * 0.07} l6 ${-h * 0.07}`} fill="#cfc4a8" />
        ))}
      </P>
      {/* two dead cannons hung off the shoulders, worn smooth from use as clubs */}
      <P on={up.has("gunL")}>
        <path d={`M62 ${sh + h * 0.02} L98 ${sh - h * 0.02} L84 ${h - h * 0.04} L48 ${h - h * 0.02} Z`} fill="url(#bt-gun)" stroke="#0b0a09" strokeWidth="2" />
        <rect x="42" y={h - h * 0.1} width="46" height={h * 0.09} rx="4" fill="#2a2621" stroke="#0b0a09" />
      </P>
      <P on={up.has("gunR")}>
        <path d={`M432 ${sh - h * 0.04} L470 ${sh + h * 0.02} L486 ${h - h * 0.02} L448 ${h - h * 0.04} Z`} fill="url(#bt-gun)" stroke="#0b0a09" strokeWidth="2" />
        <rect x="446" y={h - h * 0.1} width="46" height={h * 0.09} rx="4" fill="#2a2621" stroke="#0b0a09" />
      </P>
      {/* the scrap heap it builds itself back up from */}
      <P on={up.has("heap")}>
        <path d={`M505 ${h} L520 ${h - h * 0.26} L545 ${h - h * 0.36} L560 ${h - h * 0.3} L585 ${h - h * 0.42} L598 ${h} Z`} fill="#4d4337" stroke="#1a1612" strokeWidth="2" />
        <circle cx="530" cy={h - h * 0.12} r={Math.min(16, h * 0.08)} fill="none" stroke="#2a241d" strokeWidth="5" />
        <path d={`M548 ${h - h * 0.3} L590 ${h - h * 0.08}`} stroke="#6e6252" strokeWidth="6" />
      </P>
      {/* the eye: one, narrow, amber */}
      <P on={up.has("eye")}>
        <path d={`M150 ${sh + h * 0.2} L180 ${sh + h * 0.13} L212 ${sh + h * 0.2} L180 ${sh + h * 0.27} Z`} fill="#0b0a09" />
        <ellipse cx="181" cy={sh + h * 0.2} rx="13" ry={Math.min(8, h * 0.04)} fill="#ffb347" className="bt-eye" />
      </P>
    </g>
  );
}

// ---------- the Barger: rib teeth on a keel, two beady eyes in a dark hood, four thin legs ----------

function Barger({ h, up, open }: { h: number; up: Set<GiantPart>; open: boolean }) {
  const back = h * 0.42;
  const knee = h * 0.12;
  return (
    <g>
      <defs>
        <linearGradient id="bg-plate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8cacf" />
          <stop offset="1" stopColor="#56676e" />
        </linearGradient>
      </defs>
      {/* the wrecked frames it eats */}
      {[0, 5].map((c) => (
        <g key={c} className="bg-wreck" opacity={0.95}>
          <path d={`M${c * 100 + 12} ${h} L${c * 100 + 22} ${h - h * 0.2} L${c * 100 + 60} ${h - h * 0.26} L${c * 100 + 88} ${h - h * 0.14} L${c * 100 + 92} ${h} Z`} fill="#3f4a4f" stroke="#111518" strokeWidth="2" />
          <path d={`M${c * 100 + 34} ${h - h * 0.24} a 18 ${h * 0.1} 0 0 1 36 0`} fill="none" stroke="#7d8d93" strokeWidth="3" />
        </g>
      ))}
      {/* the spine and ribs under its plate */}
      <P on={up.has("body")}>
        <path d={`M140 ${back} C 230 ${back - h * 0.12}, 360 ${back - h * 0.1}, 470 ${back + h * 0.02} L 455 ${back + h * 0.24} C 360 ${back + h * 0.32}, 240 ${back + h * 0.3}, 150 ${back + h * 0.22} Z`} fill="url(#bg-plate)" stroke="#1c2326" strokeWidth="2" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${235 + i * 36} ${back - h * 0.06} q 10 ${h * 0.18} 0 ${h * 0.3}`} stroke="#2b3539" strokeWidth="5" fill="none" />
        ))}
      </P>
      {/* four thin legs, the knees up over its back */}
      {(
        [
          ["fore", 105, 150],
          ["hind", 410, 455],
        ] as const
      ).map(([p, a, b]) => (
        <P key={p} on={up.has(p)}>
          {[a, b].map((x, i) => (
            <path key={i} d={`M${x + 20} ${back + h * 0.08} L${x + (i ? 30 : -10)} ${knee} L${x + (i ? 40 : 10)} ${h}`} stroke="#8da0a7" strokeWidth="7" fill="none" strokeLinejoin="round" />
          ))}
        </P>
      ))}
      {/* the neck throws the head forward like a heron's */}
      <path d={`M200 ${back + h * 0.04} C 205 ${back - h * 0.18}, 235 ${back - h * 0.22}, 250 ${back - h * 0.1}`} stroke="#6e838d" strokeWidth="9" fill="none" />
      {/* the head: a hood of broken plate, the dark inside it, the keel with its teeth standing up */}
      <P on={up.has("head")}>
        <path d={`M205 ${h * 0.4} L 228 ${h * 0.18} L 280 ${h * 0.14} L 298 ${h * 0.3} L 292 ${h * 0.5} L 214 ${h * 0.54} Z`} fill="#9fb3ba" stroke="#1c2326" strokeWidth="2" />
        <ellipse cx="252" cy={h * 0.38} rx="34" ry={Math.min(22, h * 0.12)} fill="#020304" />
        <circle cx="242" cy={h * 0.37} r="2.6" fill="#e8f6ff" className="bg-eye" />
        <circle cx="260" cy={h * 0.36} r="2.6" fill="#e8f6ff" className="bg-eye" />
        <g transform={`translate(0 ${open ? h * 0.06 : 0})`}>
          <path d={`M206 ${h * 0.6} L300 ${h * 0.58}`} stroke="#57636b" strokeWidth="6" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <path key={i} d={`M${212 + i * 11} ${h * 0.6} q ${-6 + i * 1.5} ${-h * 0.14} ${4} ${-h * 0.22}`} stroke="#f2eee0" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          ))}
        </g>
      </P>
    </g>
  );
}

// ---------- the plane creature: an airliner on its wing wrists, burst chassis in its skin ----------

function Deadstick({ h, up, open, down }: { h: number; up: Set<GiantPart>; open: "L" | "R"; down: boolean }) {
  const lift = down ? h * 0.35 : 0;
  const cy = h * 0.46 + lift;
  return (
    <g>
      <defs>
        <linearGradient id="ds-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3dade" />
          <stop offset="0.6" stopColor="#8b969d" />
          <stop offset="1" stopColor="#4e5a5f" />
        </linearGradient>
        <radialGradient id="ds-hole">
          <stop offset="0" stopColor="#8dff9a" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#2b8a3a" stopOpacity="0.6" />
          <stop offset="1" stopColor="#0b1a0d" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* the wings, folded down to wrists with wheels grafted on */}
      <P on={up.has("wingL")}>
        <path d={`M210 ${cy - h * 0.06} L70 ${cy - h * 0.18} L24 ${h - h * 0.12} L52 ${h - h * 0.1} L160 ${cy + h * 0.06} Z`} fill="url(#ds-skin)" stroke="#20282c" strokeWidth="2" />
        <circle cx="36" cy={h - h * 0.07} r={Math.min(11, h * 0.06)} fill="#15191b" stroke="#5f6a70" strokeWidth="3" />
        <circle cx="74" cy={cy - h * 0.16} r="3.5" fill="#ff3b30" className="ds-tip" />
      </P>
      <P on={up.has("wingR")}>
        <path d={`M392 ${cy - h * 0.06} L530 ${cy - h * 0.18} L576 ${h - h * 0.12} L548 ${h - h * 0.1} L440 ${cy + h * 0.06} Z`} fill="url(#ds-skin)" stroke="#20282c" strokeWidth="2" />
        <circle cx="564" cy={h - h * 0.07} r={Math.min(11, h * 0.06)} fill="#15191b" stroke="#5f6a70" strokeWidth="3" />
        <circle cx="526" cy={cy - h * 0.16} r="3.5" fill="#2ee05a" className="ds-tip" />
      </P>
      {/* the fuselage, broken-backed, its cabin windows dead */}
      <P on={up.has("fuse")}>
        <path d={`M140 ${cy + h * 0.02} C 150 ${cy - h * 0.3}, 330 ${cy - h * 0.34}, 400 ${cy - h * 0.12} L 410 ${cy + h * 0.2} C 330 ${cy + h * 0.32}, 180 ${cy + h * 0.3}, 140 ${cy + h * 0.02} Z`} fill="url(#ds-skin)" stroke="#20282c" strokeWidth="2" />
        <path d={`M150 ${cy - h * 0.05} L400 ${cy - h * 0.06}`} stroke="#5e7d4a" strokeWidth="3" opacity="0.7" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x={170 + i * 22} y={cy - h * 0.12} width="9" height={Math.min(10, h * 0.05)} rx="3" fill="#2a3236" />
        ))}
        <circle cx="255" cy={cy - h * 0.29} r="4" fill="#ff3b30" className="ds-beacon" />
      </P>
      {/* the flight deck: its eyes */}
      <P on={up.has("deck")}>
        <path d={`M330 ${cy - h * 0.06} L 360 ${cy - h * 0.17} L 400 ${cy - h * 0.13} L 398 ${cy - h * 0.04} Z`} fill="#0f1416" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${338 + i * 18} ${cy - h * 0.08} l 12 ${-h * 0.05} l 4 ${h * 0.05} Z`} fill="#bfe9ff" className="ds-deck" />
        ))}
      </P>
      {/* two burst chassis sunk into its skin, split open from inside, a green light in each hollow */}
      {(
        [
          ["chassisL", 150, "L"],
          ["chassisR", 450, "R"],
        ] as const
      ).map(([p, x, side]) => (
        <g key={p} className={`ds-chassis ${open === side ? "open" : ""}`}>
          <ellipse cx={x} cy={cy + h * 0.04} rx="30" ry={Math.min(26, h * 0.13)} fill="url(#ds-hole)" />
          <path d={`M${x - 26} ${cy + h * 0.1} l -8 ${-h * 0.12} M${x + 26} ${cy + h * 0.1} l 8 ${-h * 0.12} M${x - 12} ${cy - h * 0.06} l -4 ${-h * 0.08} M${x + 12} ${cy - h * 0.06} l 4 ${-h * 0.08}`} stroke="#c7d1d6" strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}

// ---------- arrivals ----------

const seen = new Set<string>();

/** The scene when a giant turns up: once per giant per fight. Tap to skip. */
export function GiantArrival({ state, calm }: { state: GameState; calm: boolean }) {
  const g = state.giant;
  const [, tick] = useState(0);
  const show = !!g && !g.gone && !g.fell && state.turn <= 1 && !seen.has(g.id);
  useEffect(() => {
    if (!show || !g) return;
    const t = setTimeout(() => {
      seen.add(g.id);
      tick((n) => n + 1);
    }, calm ? 2600 : 4600);
    return () => clearTimeout(t);
  }, [show, g?.id, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!show || !g) return null;
  const close = () => {
    seen.add(g.id);
    tick((n) => n + 1);
  };
  const line = GIANT_OPENING[g.kind].replace(/^NIGHTMARE CARD: [^.]+\.\s*/, "");
  return (
    <div className={`arrival a-${g.kind}${calm ? " calm" : ""}`} role="dialog" aria-label={`${GIANT_NAMES[g.kind]} arrives`} onClick={close}>
      <div className="a-fx" aria-hidden="true">
        {g.kind === "batterer" && <BattererArrival />}
        {g.kind === "barger" && <BargerArrival />}
        {g.kind === "deadstick" && <DeadstickArrival />}
      </div>
      <div className="a-text">
        <span className="a-card">Nightmare card</span>
        <h2>{GIANT_NAMES[g.kind]}</h2>
        <p>{line}</p>
        <span className="a-tap">Tap to fight</span>
      </div>
    </div>
  );
}

function Dust({ n, cls }: { n: number; cls: string }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} className={cls} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.21}s`, animationDuration: `${1.6 + (i % 5) * 0.35}s` }} />
      ))}
    </>
  );
}

/** It rises out of the dark; two stamps shake the screen; one amber eye opens and its narrow beam sweeps over you. */
function BattererArrival() {
  return (
    <>
      <svg className="bt-rise" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet">
        <defs>
          <linearGradient id="bta-paint" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#a39682" />
            <stop offset="0.5" stopColor="#4d4438" />
            <stop offset="1" stopColor="#1a1713" />
          </linearGradient>
          <linearGradient id="bta-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ff8a1c" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id="bta-core">
            <stop offset="0" stopColor="#ffd27a" />
            <stop offset="1" stopColor="#ff6a1a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M40 300 L60 120 L120 70 L180 95 L215 125 L260 90 L330 70 L360 120 L370 300 Z" fill="url(#bta-paint)" stroke="#ffb347" strokeOpacity="0.35" strokeWidth="2" />
        <ellipse cx="270" cy="175" rx="62" ry="52" fill="url(#bta-core)" className="bt-glow" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${240 + i * 20} 140 q 6 34 0 72`} stroke="#120f0c" strokeWidth="7" fill="none" strokeLinecap="round" />
        ))}
        <path d="M150 165 L230 160 L238 200 L200 222 L158 214 Z" fill="#2a251f" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${164 + i * 17} 166 l6 16 l6 -16`} fill="#cfc4a8" />
        ))}
        <path d="M60 120 L95 112 L80 300 L42 300 Z" fill="#1c1a17" />
        <path d="M330 70 L362 118 L380 300 L344 300 Z" fill="#1c1a17" />
        <path d="M118 128 L140 120 L162 128 L140 136 Z" fill="#000" />
        <ellipse cx="140" cy="128" rx="10" ry="6" fill="#ffb347" className="bta-eye" />
        {/* its eye's narrow beam, sweeping the floor in front of it */}
        <path d="M140 128 L60 420 L150 430 Z" fill="url(#bta-beam)" className="bta-beam" />
      </svg>
      <Dust n={26} cls="dust" />
    </>
  );
}

/** A chain whips across with a clank; two beady eyes open in a black hood; rib teeth close like a jaw. */
function BargerArrival() {
  return (
    <>
      <svg className="bg-chain" viewBox="0 0 400 300" preserveAspectRatio="none">
        <path d="M-20 40 C 120 120, 220 60, 420 250" stroke="#9fb3ba" strokeWidth="7" strokeDasharray="16 9" fill="none" />
      </svg>
      <div className="bg-void">
        <i className="bg-eyeA" />
        <i className="bg-eyeB" />
      </div>
      <div className="bg-teeth top">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className="bg-teeth bottom">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
    </>
  );
}

/** A shadow the size of an airliner sweeps over; the red beacon turns; landing lights flare; it comes down hard. */
function DeadstickArrival() {
  return (
    <>
      <div className="ds-shadow" />
      <svg className="ds-land" viewBox="0 0 600 240" aria-hidden="true">
        <Deadstick h={240} up={new Set(["wingL", "wingR", "fuse", "deck", "chassisL", "chassisR"] as GiantPart[])} open="L" down={false} />
      </svg>
      <div className="ds-lights">
        <i className="l1" />
        <i className="l2" />
        <i className="l3" />
      </div>
      <i className="ds-beaconA" />
      <Dust n={18} cls="dust up" />
    </>
  );
}
