// v1.4: what a guardian shows of your last meeting (record.ts). Kept apart so
// levels.ts can read it without importing the record.
//
// TENTATIVE: every line is a first pick for Anthony to replace. Text only: a
// guardian's rules do not change. Lines describe the machine, not a voice.

export const MEMORY: Record<string, { beaten: string; lost: string }> = {
  FOREMAN: {
    beaten: "FOREMAN's chest plate carries a fresh weld where you opened it last time. It sets its feet wider.",
    lost: "There is ivory paint on FOREMAN's knuckles. It has not cleaned them.",
  },
  "LINE BOSS": {
    beaten: "LINE BOSS has re-routed its feed belt to the other shoulder, away from where you hit it last time.",
    lost: "LINE BOSS's counter reads one more than it should. It has been keeping score.",
  },
  SURVEYOR: {
    beaten: "SURVEYOR's mapping lamp sweeps to the spot where you broke it last time, then holds there.",
    lost: "SURVEYOR has your rig's outline traced on the fogged glass of its canopy.",
  },
  WARDEN: {
    beaten: "WARDEN's lock-arms are new, still in primer. It flexes them once at you.",
    lost: "WARDEN keeps one cell door open. The plate on it reads JUBEY.",
  },
};

export function memoryLine(title: string, last: "beaten" | "lost" | null | undefined): string | null {
  if (!last) return null;
  return MEMORY[title]?.[last] ?? null;
}
