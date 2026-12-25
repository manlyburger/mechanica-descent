// v1.6: RA-RE's machine. It exists on screen only while you hold a dragon token: the chip in
// the top bar opens it. Three reels, a lever, and two jackpots with their own wild scenes.
// The symbols, the lines and RA-RE's face here are placeholders (drawn from MT's description
// of him: black faceted armour, red chevrons, a masked canine head that splits).

import { useEffect, useRef, useState } from "react";
import { canSpin, SPIN_PHASES } from "../game/dragon";
import type { GameState, SpinResult } from "../game/state";
import type { Dispatch } from "./shared";
import { Icon } from "./Icons";

const ORDER = ["eye", "hoard", "chevron", "scrap", "wrench", "fang"];
const NAMES: Record<string, string> = { eye: "RA-RE's eye", hoard: "the hoard", chevron: "a red chevron", scrap: "scrap", wrench: "a wrench", fang: "a fang" };

/** RA-RE's masked head: black facets, red chevrons, the split down the muzzle. */
export function RareMask({ open = 0, className = "" }: { open?: number; className?: string }) {
  return (
    <svg className={`rare-mask ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="rm-black" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a3d44" />
          <stop offset="1" stopColor="#07080a" />
        </linearGradient>
        <radialGradient id="rm-fire">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.4" stopColor="#ff8a1c" />
          <stop offset="1" stopColor="#c0150f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="128" rx={30 + open * 30} ry={18 + open * 26} fill="url(#rm-fire)" opacity={open} />
      {/* two halves of the mask; they part when it wakes */}
      <g transform={`translate(${-open * 18} 0) rotate(${-open * 8} 100 60)`}>
        <path d="M100 18 L58 34 L30 78 L44 122 L74 160 L100 170 Z" fill="url(#rm-black)" stroke="#000" strokeWidth="2" />
        <path d="M58 34 L84 70 L100 64 M30 78 L72 92 M44 122 L82 116" stroke="#565a63" strokeWidth="1.5" fill="none" />
        <path d="M46 60 L70 74 L46 88 M58 52 L82 66 L58 80" stroke="#e0221b" strokeWidth="6" fill="none" strokeLinejoin="miter" />
        <path d="M62 98 L90 92 L84 104 Z" fill="#ff2a1f" className="rm-eye" />
      </g>
      <g transform={`translate(${open * 18} 0) rotate(${open * 8} 100 60)`}>
        <path d="M100 18 L142 34 L170 78 L156 122 L126 160 L100 170 Z" fill="url(#rm-black)" stroke="#000" strokeWidth="2" />
        <path d="M142 34 L116 70 L100 64 M170 78 L128 92 M156 122 L118 116" stroke="#565a63" strokeWidth="1.5" fill="none" />
        <path d="M154 60 L130 74 L154 88 M142 52 L118 66 L142 80" stroke="#e0221b" strokeWidth="6" fill="none" strokeLinejoin="miter" />
        <path d="M138 98 L110 92 L116 104 Z" fill="#ff2a1f" className="rm-eye" />
      </g>
      {/* ears / horns */}
      <path d="M58 34 L48 4 L78 26 Z M142 34 L152 4 L122 26 Z" fill="#0c0d10" stroke="#e0221b" strokeWidth="2" />
    </svg>
  );
}

/** The six symbols on the reels. */
export function Sym({ s }: { s: string }) {
  switch (s) {
    case "eye":
      return (
        <svg viewBox="0 0 48 48" className="sym s-eye" aria-label={NAMES.eye}>
          <path d="M4 24 C 14 10, 34 10, 44 24 C 34 38, 14 38, 4 24 Z" fill="#14070a" stroke="#ff2a1f" strokeWidth="3" />
          <ellipse cx="24" cy="24" rx="5" ry="11" fill="#ff2a1f" />
          <path d="M8 10 L18 16 M40 10 L30 16" stroke="#e0221b" strokeWidth="4" />
        </svg>
      );
    case "hoard":
      return (
        <svg viewBox="0 0 48 48" className="sym s-hoard" aria-label={NAMES.hoard}>
          <path d="M6 40 Q 24 14 42 40 Z" fill="#c98a12" stroke="#5a3b05" strokeWidth="2" />
          {[
            [14, 34],
            [24, 27],
            [33, 34],
            [20, 37],
            [28, 38],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4.5" fill="#ffd34a" stroke="#8a5b06" strokeWidth="1.5" />
          ))}
          <path d="M18 18 L24 8 L30 18 L24 22 Z" fill="#e0221b" stroke="#5a0a07" />
        </svg>
      );
    case "chevron":
      return (
        <svg viewBox="0 0 48 48" className="sym s-chev" aria-label={NAMES.chevron}>
          <path d="M8 12 L24 26 L40 12 M8 24 L24 38 L40 24" stroke="#ff2a1f" strokeWidth="6" fill="none" />
        </svg>
      );
    case "scrap":
      return (
        <svg viewBox="0 0 48 48" className="sym s-scrap" aria-label={NAMES.scrap}>
          <path d="M24 6 l4 6 l7 -2 l1 7 l7 2 l-3 6 l4 6 l-7 2 l-1 7 l-7 -2 l-5 5 l-5 -5 l-7 2 l-1 -7 l-7 -2 l4 -6 l-3 -6 l7 -2 l1 -7 l7 2 Z" fill="#a9a093" stroke="#2c2924" strokeWidth="2" />
          <circle cx="24" cy="25" r="7" fill="#2c2924" />
        </svg>
      );
    case "wrench":
      return (
        <svg viewBox="0 0 48 48" className="sym s-wrench" aria-label={NAMES.wrench}>
          <path d="M30 8 a10 10 0 1 0 10 10 l-6 2 l-6 -6 Z M28 22 L10 40" stroke="#7fd1ff" strokeWidth="6" fill="none" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" className="sym s-fang" aria-label={NAMES.fang}>
          <path d="M14 8 Q 24 46 34 8 Q 24 16 14 8 Z" fill="#f4efe2" stroke="#6b6253" strokeWidth="2" />
        </svg>
      );
  }
}

/** One reel: a strip that spins and lands on its symbol. */
function Reel({ symbol, spinning, delay }: { symbol: string; spinning: boolean; delay: number }) {
  const strip = [...ORDER, ...ORDER, symbol];
  return (
    <div className={`reel ${spinning ? "spinning" : ""}`} style={{ ["--d" as string]: `${delay}ms` }}>
      <div className="strip" key={spinning ? "s" : "x"}>
        {(spinning ? strip : [symbol]).map((s, i) => (
          <div className="cell" key={i}>
            <Sym s={s} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Machine({ state, dispatch, onClose, calm }: { state: GameState; dispatch: Dispatch; onClose: () => void; calm: boolean }) {
  const d = state.dragon;
  const last = d?.last;
  const shown = useRef(last?.n ?? 0);
  const [spinning, setSpinning] = useState(false);
  const [big, setBig] = useState<SpinResult | null>(null);
  const [reveal, setReveal] = useState(true);
  // A new result: run the reels, then show what came out (and a jackpot's scene).
  const lastRef = useRef(last);
  lastRef.current = last;
  useEffect(() => {
    const r = lastRef.current;
    if (!r || r.n === shown.current) return;
    shown.current = r.n;
    setSpinning(true);
    setReveal(false);
    const t = setTimeout(
      () => {
        setSpinning(false);
        setReveal(true);
        if (r.tier === "wake" || r.tier === "hoard") setBig(r);
      },
      calm ? 300 : 1500,
    );
    return () => clearTimeout(t);
  }, [last?.n, calm]); // eslint-disable-line react-hooks/exhaustive-deps
  const can = canSpin(state);
  const where = SPIN_PHASES.includes(state.phase) ? "" : "It only wakes between rooms.";
  const reels = last?.reels ?? ["chevron", "eye", "chevron"];
  return (
    <div className="machine-wrap" role="dialog" aria-label="RA-RE's machine">
      <div className={`machine ${last && reveal ? `t-${last.tier}` : ""}`}>
        <button className="ib close" onClick={onClose} aria-label="Close the machine">
          <Icon name="close" size={14} />
        </button>
        <div className="m-head">
          <RareMask open={spinning ? 0.15 : 0} />
          <div>
            <span className="m-kicker">Dragon tokens · {d?.tokens ?? 0}</span>
            <h2>RA-RE's machine</h2>
          </div>
        </div>
        <div className="m-window">
          {reels.map((s, i) => (
            <Reel key={i} symbol={s} spinning={spinning} delay={i * 280} />
          ))}
          <i className="m-line" />
        </div>
        <div className="m-out" aria-live="polite">
          {spinning ? "The reels scream round…" : last && reveal ? last.text : "Feed it a token. Every spin pays something."}
        </div>
        <button className="btn gold m-lever" disabled={!can || spinning} onClick={() => dispatch({ type: "spin" })}>
          {(d?.tokens ?? 0) > 0 ? "Feed it a token" : "No tokens left"}
          <small>{where || `${d?.tokens ?? 0} left`}</small>
        </button>
        <div className="m-pays">
          <span>
            <Sym s="eye" />
            ×3 RA-RE wakes
          </span>
          <span>
            <Sym s="hoard" />
            ×3 Dragon's hoard
          </span>
          <span>Two of a kind: something good. Anything else: something small.</span>
        </div>
      </div>
      {big && <Jackpot result={big} calm={calm} onDone={() => setBig(null)} />}
    </div>
  );
}

/** The two jackpots' scenes. Tap to close. */
function Jackpot({ result, calm, onDone }: { result: SpinResult; calm: boolean; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const t = setTimeout(() => done.current(), calm ? 2500 : 5200);
    return () => clearTimeout(t);
  }, [calm]);
  const wake = result.tier === "wake";
  return (
    <div className={`jackpot ${wake ? "j-wake" : "j-hoard"}${calm ? " calm" : ""}`} onClick={onDone} role="dialog" aria-label={wake ? "RA-RE wakes" : "Dragon's hoard"}>
      {wake ? <WakeScene /> : <HoardScene />}
      <div className="j-text">
        <h2>{wake ? "RA-RE WAKES" : "DRAGON'S HOARD"}</h2>
        <p>{result.text.replace(/^[A-Z' -]+:\s*/, "")}</p>
      </div>
    </div>
  );
}

/** One red dragon wing, its root at the left. The left wing is this one mirrored. */
function Wing() {
  return (
    <svg className="w-wing" viewBox="0 0 300 200" preserveAspectRatio="xMinYMid meet">
      <defs>
        <radialGradient id="ww-red" cx="0" cy="0.6" r="1.1">
          <stop offset="0" stopColor="#1c0303" />
          <stop offset="0.45" stopColor="#6e0a07" />
          <stop offset="1" stopColor="#e0221b" />
        </radialGradient>
      </defs>
      <path d="M0 120 L112 28 L298 8 Q238 58 292 80 Q222 106 252 150 Q192 158 182 192 Q104 170 22 194 Z" fill="url(#ww-red)" />
      <g stroke="#ff5a2e" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d="M0 120 L112 28" strokeWidth="9" />
        <path d="M112 28 L298 8 M112 28 L292 80 M112 28 L252 150 M112 28 L182 192" />
      </g>
      <path d="M112 28 L126 4 L124 30 Z" fill="#ff5a2e" />
    </svg>
  );
}

/** RA-RE's mask rushes out of the dark and splits, red dragon wings open behind it, and the screen goes up in fire. */
function WakeScene() {
  return (
    <div className="wake" aria-hidden="true">
      <div className="w-eyes">
        <i />
        <i />
      </div>
      <div className="w-wings">
        <div className="w-side l">
          <Wing />
        </div>
        <div className="w-side r">
          <Wing />
        </div>
      </div>
      <div className="w-mask">
        <RareMask open={1} />
      </div>
      <div className="w-fire">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${i * 7.4 - 2}%`, animationDelay: `${0.9 + (i % 5) * 0.08}s`, ["--h" as string]: `${38 + ((i * 29) % 34)}%` }} />
        ))}
      </div>
      <div className="w-embers">
        {Array.from({ length: 34 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 31) % 100}%`, animationDelay: `${1 + (i % 11) * 0.13}s`, animationDuration: `${1.4 + (i % 7) * 0.22}s` }} />
        ))}
      </div>
      <div className="w-chev">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

/** The red dragon, side on, its head to the left. `breath` adds fire from its jaws. */
function Dragon({ className, breath }: { className: string; breath?: boolean }) {
  const id = `hd-${className}`;
  return (
    <svg className={className} viewBox="0 0 300 140" overflow="visible">
      <defs>
        <linearGradient id={`${id}-red`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff4a2e" />
          <stop offset="1" stopColor="#7a0c08" />
        </linearGradient>
        <linearGradient id={`${id}-fire`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4b0" />
          <stop offset="0.3" stopColor="#ffb020" />
          <stop offset="0.65" stopColor="#ff4a10" stopOpacity="0.85" />
          <stop offset="1" stopColor="#aa0a05" stopOpacity="0" />
        </linearGradient>
      </defs>
      {breath && <path className="h-breath" d="M62 90 C 52 112, 34 146, 14 204 L 92 206 C 84 154, 78 118, 72 94 Z" fill={`url(#${id}-fire)`} />}
      <path d="M150 70 L40 10 L70 50 L10 40 L60 70 L20 88 L120 80 Z" fill={`url(#${id}-red)`} className="h-wingL" />
      <path d="M150 70 L260 10 L230 50 L290 40 L240 70 L280 88 L180 80 Z" fill={`url(#${id}-red)`} className="h-wingR" />
      <path d="M110 78 C 140 60, 170 60, 200 72 C 220 80, 250 84, 280 70 L 286 76 C 250 96, 220 94, 196 88 C 170 82, 140 86, 112 96 Z" fill="#a3140e" />
      <path d="M280 70 L300 60 L293 80 Z" fill="#c21b12" />
      <path d="M84 84 L112 78 L112 96 L80 98 L70 92 Z" fill="#c21b12" />
      <path d="M100 80 L124 62 L108 83 Z M92 82 L108 64 L98 84 Z" fill="#7a0c08" />
      <path d="M76 88 L58 84 L66 92 Z" fill="#ffd34a" />
      <circle className="h-eye" cx="96" cy="86" r="2.5" fill="#ffe680" />
    </svg>
  );
}

/** A red dragon sweeps across trailing fire, then comes back to hang over the hoard, breathing fire, as it pours down. */
function HoardScene() {
  return (
    <div className="hoard" aria-hidden="true">
      <div className="h-glow" />
      <Dragon className="h-dragon" />
      <div className="h-trail" />
      <Dragon className="h-guard" breath />
      <div className="h-coins">
        {Array.from({ length: 54 }, (_, i) => (
          <i
            key={i}
            className={i % 5 === 0 ? "scale" : ""}
            style={{ left: `${(i * 37 + (i % 3) * 11) % 100}%`, animationDelay: `${0.7 + (i % 13) * 0.11}s`, animationDuration: `${1.3 + (i % 6) * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}
