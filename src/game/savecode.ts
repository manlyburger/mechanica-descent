// v1.4: run codes.
//
// Ported from Deep Blue Sea's DBSShared.SaveCode (update 107): plain data in,
// text out, no game knowledge in the packing. A code is
//   MDX1.g.<length>.<base64 of gzip(JSON)>   where the browser can compress
//   MDX1.j.<length>.<base64 of JSON>         where it cannot
// The length lets a code be found inside other text (a pasted message), even
// wrapped across lines, and lets a cut-short code say so.
//
// Changes from the Deep Blue Sea version:
// - A code that is not valid base64 or not valid JSON says so in words instead of throwing a browser error.
// - The payload says what it is: a whole run, a seed to start fresh, or a service record.
// - readCode() checks a run against the same rules as a save from this browser, migrates an older one,
//   and refuses one from a newer version. App.tsx keeps your own run aside before a code replaces it
//   (Deep Blue Sea 107 could overwrite your run when you loaded someone else's code).

import { migrate, SAVE_VERSION, type GameState } from "./engine";
import { cleanRecord, type ServiceRecord } from "./record";

export const PREFIX = "MDX1";

export type CodePayload =
  | { k: "run"; v: number; s: GameState }
  | { k: "seed"; seed: number }
  | { k: "record"; r: ServiceRecord };

export type ReadCode =
  | { kind: "run"; state: GameState }
  | { kind: "seed"; seed: number }
  | { kind: "record"; record: ServiceRecord };

const b64 = (u8: Uint8Array) => {
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const unb64 = (s: string) => {
  let b: string;
  try {
    b = atob(s);
  } catch {
    throw new Error("the code has characters that do not belong in it");
  }
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return u;
};
async function pipe(u8: Uint8Array, t: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const rd = new Blob([u8 as BlobPart]).stream().pipeThrough(t).getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value);
    n += value.length;
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export async function encode(obj: unknown, prefix = PREFIX): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== "undefined") {
    try {
      const b = b64(await pipe(raw, new CompressionStream("gzip")));
      return `${prefix}.g.${b.length}.${b}`;
    } catch {
      /* fall back to plain */
    }
  }
  const b = b64(raw);
  return `${prefix}.j.${b.length}.${b}`;
}

/** The code inside a longer text, or null. Throws if the code is there but cut short. */
export function find(text: string, prefix = PREFIX): { kind: "g" | "j"; body: string } | null {
  const esc = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(esc + "\\.([gj])\\.(\\d+)\\.([A-Za-z0-9+/=\\s]+)").exec(String(text ?? ""));
  if (!m) return null;
  const body = m[3].replace(/\s+/g, "");
  const n = Number(m[2]);
  if (body.length < n) throw new Error(`the code is cut short (${body.length} of ${n} characters)`);
  return { kind: m[1] as "g" | "j", body: body.slice(0, n) };
}

export async function decode(text: string, prefix = PREFIX): Promise<unknown> {
  const f = find(text, prefix);
  if (!f) throw new Error("no run code found in that text");
  let u = unb64(f.body);
  if (f.kind === "g") {
    if (typeof DecompressionStream === "undefined") throw new Error("this browser cannot unpack a compressed code");
    try {
      u = await pipe(u, new DecompressionStream("gzip"));
    } catch {
      throw new Error("the code is damaged");
    }
  }
  try {
    return JSON.parse(new TextDecoder().decode(u));
  } catch {
    throw new Error("the code is damaged");
  }
}

/** A run is loadable when it passes the same checks as a save from this browser. */
export function loadableRun(raw: unknown): GameState | null {
  const r = raw as GameState | null;
  if (!r || typeof r !== "object") return null;
  const s = r.v === SAVE_VERSION ? r : migrate(r);
  if (!s || !Array.isArray(s.deck) || !Array.isArray(s.wrecks) || !s.team || !Array.isArray(s.roster) || !Array.isArray(s.units)) return null;
  return s;
}

export async function readCode(text: string): Promise<ReadCode> {
  const p = (await decode(text)) as Partial<CodePayload> & Record<string, unknown>;
  if (!p || typeof p !== "object") throw new Error("the code is damaged");
  if (p.k === "seed") {
    const seed = Number(p.seed);
    if (!Number.isInteger(seed) || seed <= 0) throw new Error("the seed in the code is not a seed");
    return { kind: "seed", seed };
  }
  if (p.k === "record") return { kind: "record", record: cleanRecord(p.r) };
  if (p.k === "run") {
    const v = Number((p.s as GameState | undefined)?.v ?? p.v);
    if (v > SAVE_VERSION) throw new Error("the code is from a newer version of the game");
    const s = loadableRun(p.s);
    if (!s) throw new Error("the code's run is from a version this game cannot read");
    return { kind: "run", state: { ...s, fromCode: true } };
  }
  throw new Error("the code is not a Descent code");
}

export const runCode = (state: GameState) => encode({ k: "run", v: SAVE_VERSION, s: state } satisfies CodePayload);
export const seedCode = (seed: number) => encode({ k: "seed", seed } satisfies CodePayload);
export const recordCode = (r: ServiceRecord) => encode({ k: "record", r } satisfies CodePayload);

/** The clipboard where the page may write it; false where it may not (show the text instead). */
export async function copy(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand?.("copy");
    ta.remove();
    return !!ok;
  } catch {
    return false;
  }
}
