// v1.8: sound, synthesized in the browser (Web Audio). No files to load. Placeholder
// sound design: short machine thumps, chimes and a low hum under the descent.
// Nothing here touches the game state; it only listens.

export type Sfx =
  | "tap" | "card" | "hit" | "kill" | "hurt" | "turn" | "reward" | "choose" | "door"
  | "giant" | "spin" | "jackpot" | "wake" | "death" | "decon" | "elite" | "back" | "relic" | "anvil";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let fx: GainNode | null = null;
let bed: { gain: GainNode; stop: () => void } | null = null;
let noiseBuf: AudioBuffer | null = null;
const cfg = { on: true, volume: 0.7, hum: true };

function ac(): AudioContext | null {
  if (!cfg.on) return null;
  if (!ctx) {
    try {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = cfg.volume;
      master.connect(ctx.destination);
      fx = ctx.createGain();
      fx.gain.value = 0.9;
      fx.connect(master);
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  return ctx;
}

/** Browsers only let sound start from a tap: the first one wakes it. */
export function unlockSound() {
  const c = ac();
  if (c && cfg.hum && !bed) startBed();
}

export function setSound(on: boolean, volume: number, hum: boolean) {
  cfg.on = on;
  cfg.volume = volume;
  cfg.hum = hum;
  if (master && ctx) master.gain.setTargetAtTime(on ? volume : 0, ctx.currentTime, 0.05);
  if ((!on || !hum) && bed) stopBed();
  if (on && hum && ctx && !bed) startBed();
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseBuf = b;
  return b;
}

/** One voice: an oscillator with a pitch glide and a quick envelope. */
function tone(c: AudioContext, o: { type?: OscillatorType; f0: number; f1?: number; at?: number; dur: number; vol: number; attack?: number }) {
  const t = c.currentTime + (o.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + o.dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol, t + (o.attack ?? 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  osc.connect(g).connect(fx!);
  osc.start(t);
  osc.stop(t + o.dur + 0.05);
}

/** A burst of filtered noise: impacts, steam, crowds of coins. */
function hiss(c: AudioContext, o: { at?: number; dur: number; vol: number; freq: number; q?: number; type?: BiquadFilterType; sweep?: number }) {
  const t = c.currentTime + (o.at ?? 0);
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = o.type ?? "bandpass";
  f.frequency.setValueAtTime(o.freq, t);
  if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + o.dur);
  f.Q.value = o.q ?? 1;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  src.connect(f).connect(g).connect(fx!);
  src.start(t);
  src.stop(t + o.dur + 0.05);
}

export function sfx(name: Sfx) {
  const c = ac();
  if (!c || !fx) return;
  switch (name) {
    case "tap":
      tone(c, { type: "square", f0: 1400, f1: 900, dur: 0.035, vol: 0.025 });
      break;
    case "card":
      hiss(c, { dur: 0.12, vol: 0.12, freq: 2400, sweep: 900, q: 0.8 });
      tone(c, { type: "triangle", f0: 520, f1: 260, dur: 0.1, vol: 0.06 });
      break;
    case "hit":
      tone(c, { f0: 140, f1: 45, dur: 0.18, vol: 0.35 });
      hiss(c, { dur: 0.07, vol: 0.18, freq: 3000, q: 0.7 });
      break;
    case "kill":
      hiss(c, { dur: 0.45, vol: 0.28, freq: 900, sweep: 120, type: "lowpass" });
      tone(c, { type: "sawtooth", f0: 220, f1: 40, dur: 0.4, vol: 0.12 });
      tone(c, { type: "square", f0: 1800, f1: 600, dur: 0.08, vol: 0.04, at: 0.02 });
      break;
    case "hurt":
      tone(c, { f0: 110, f1: 40, dur: 0.22, vol: 0.4 });
      tone(c, { type: "square", f0: 320, f1: 240, dur: 0.16, vol: 0.07, at: 0.03 });
      break;
    case "turn":
      tone(c, { type: "triangle", f0: 660, dur: 0.12, vol: 0.06 });
      tone(c, { type: "triangle", f0: 880, dur: 0.18, vol: 0.06, at: 0.09 });
      break;
    case "reward":
      [523, 659, 784, 1047].forEach((f, i) => tone(c, { type: "triangle", f0: f, dur: 0.25, vol: 0.07, at: i * 0.07 }));
      break;
    case "choose":
    case "door":
      tone(c, { f0: 90, f1: 50, dur: 0.3, vol: 0.3 });
      hiss(c, { dur: 0.5, vol: 0.1, freq: 600, sweep: 2400, q: 0.6, at: 0.05 });
      break;
    case "back":
      hiss(c, { dur: 0.6, vol: 0.1, freq: 2400, sweep: 500, q: 0.6 });
      tone(c, { type: "triangle", f0: 784, f1: 392, dur: 0.4, vol: 0.05 });
      break;
    case "relic": // v1.9: a shimmer, then a low bell
      [1319, 1568, 1976, 2637].forEach((f, i) => tone(c, { type: "sine", f0: f, dur: 0.5, vol: 0.04, at: i * 0.05 }));
      tone(c, { type: "triangle", f0: 196, dur: 1.4, vol: 0.09, at: 0.15 });
      break;
    case "anvil": // v1.9: the bench
      tone(c, { type: "square", f0: 880, f1: 860, dur: 0.25, vol: 0.05 });
      tone(c, { f0: 1760, dur: 0.6, vol: 0.05 });
      hiss(c, { dur: 0.06, vol: 0.2, freq: 4000, q: 0.8 });
      break;
    case "elite":
      tone(c, { type: "sawtooth", f0: 196, dur: 0.35, vol: 0.06 });
      tone(c, { type: "sawtooth", f0: 233, dur: 0.35, vol: 0.05, at: 0.12 });
      break;
    case "giant":
      tone(c, { type: "sawtooth", f0: 55, f1: 38, dur: 2.2, vol: 0.18, attack: 0.4 });
      tone(c, { type: "sawtooth", f0: 55.6, f1: 37, dur: 2.2, vol: 0.16, attack: 0.4 });
      hiss(c, { dur: 2.4, vol: 0.18, freq: 200, sweep: 60, type: "lowpass", q: 0.5 });
      tone(c, { f0: 70, f1: 30, dur: 0.6, vol: 0.5, at: 1.4 });
      hiss(c, { dur: 0.3, vol: 0.25, freq: 1200, q: 0.6, at: 1.4 });
      break;
    case "spin":
      for (let i = 0; i < 14; i++) tone(c, { type: "square", f0: 1800 - i * 40, dur: 0.02, vol: 0.03, at: i * 0.1 });
      break;
    case "jackpot":
      for (let i = 0; i < 18; i++) tone(c, { type: "triangle", f0: 1600 + ((i * 377) % 900), dur: 0.12, vol: 0.05, at: 0.1 + i * 0.07 });
      hiss(c, { dur: 1.2, vol: 0.12, freq: 600, sweep: 3000, q: 0.8 });
      tone(c, { type: "sawtooth", f0: 110, f1: 55, dur: 1.2, vol: 0.08 });
      break;
    case "wake":
      hiss(c, { dur: 1.6, vol: 0.3, freq: 300, sweep: 1400, q: 1.5 });
      tone(c, { type: "sawtooth", f0: 65, f1: 98, dur: 1.6, vol: 0.18, attack: 0.3 });
      tone(c, { type: "sawtooth", f0: 98, f1: 147, dur: 1.4, vol: 0.12, attack: 0.3, at: 0.3 });
      [392, 494, 587, 784].forEach((f, i) => tone(c, { type: "triangle", f0: f, dur: 0.5, vol: 0.06, at: 1.2 + i * 0.1 }));
      break;
    case "death":
      tone(c, { type: "sawtooth", f0: 220, f1: 30, dur: 2, vol: 0.15 });
      hiss(c, { dur: 1.5, vol: 0.15, freq: 800, sweep: 80, type: "lowpass" });
      break;
    case "decon":
      [262, 330, 392, 523].forEach((f) => tone(c, { type: "sine", f0: f, dur: 1.6, vol: 0.05, attack: 0.3 }));
      hiss(c, { dur: 1.5, vol: 0.05, freq: 5000, q: 0.5 });
      break;
  }
}

/** The low hum under the descent: two machine drones and a breath of air, barely there. */
function startBed() {
  const c = ctx;
  if (!c || !master || bed) return;
  const gain = c.createGain();
  gain.gain.value = 0.0001;
  gain.gain.setTargetAtTime(0.05, c.currentTime, 1.5);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 240;
  lp.connect(gain).connect(master);
  const a = c.createOscillator();
  const b = c.createOscillator();
  a.type = b.type = "sawtooth";
  a.frequency.value = 55;
  b.frequency.value = 55.45;
  a.connect(lp);
  b.connect(lp);
  const air = c.createBufferSource();
  air.buffer = noise(c);
  air.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 400;
  bp.Q.value = 0.7;
  const ag = c.createGain();
  ag.gain.value = 0.12;
  air.connect(bp).connect(ag).connect(gain);
  const lfo = c.createOscillator();
  const lg = c.createGain();
  lfo.frequency.value = 0.07;
  lg.gain.value = 120;
  lfo.connect(lg).connect(lp.frequency);
  for (const s of [a, b, air, lfo]) s.start();
  bed = {
    gain,
    stop: () => {
      gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
      for (const s of [a, b, air, lfo]) s.stop(c.currentTime + 2);
    },
  };
}

function stopBed() {
  bed?.stop();
  bed = null;
}
