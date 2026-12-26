// "Do this again" in Journey (owner, 22 Dec 2026): a past session is repeated exactly, from what was kept on the
// device. Only the practice itself is kept: never the words the person typed.
import type { MeditationSession } from "./types";

export type Replay = Omit<MeditationSession, "id" | "fixed" | "enhancements"> & Pick<MeditationSession, "enhancements">;
export type Repeat = "session" | "om" | "sleep" | "spa" | "reset" | "timer";

// Enough for the sessions Journey shows, without filling the device's storage
export const REPLAYS_KEPT = 10;

export function toReplay(session: MeditationSession): Replay {
  const { id: _id, fixed: _fixed, ...rest } = session;
  return rest;
}

/** A fresh session from a kept one. No feeling was chosen this time, so it is `fixed`: none is saved. */
export function fromReplay(replay: Replay): MeditationSession {
  return { ...replay, id: `sess_${Date.now()}`, fixed: true };
}

export function trimReplays<T extends { replay?: Replay }>(logs: T[]): T[] {
  return logs.map((l, i) => {
    if (i < REPLAYS_KEPT || !l.replay) return l;
    const { replay: _old, ...rest } = l;
    return rest as T;
  });
}

const BY_NAME: Record<string, Repeat> = {
  "Om chanting": "om", "Sleep wind-down": "sleep",
  "The Mental SPA": "spa", "60-second reset": "reset", "Silent timer": "timer",
};

/** How an entry can be repeated; undefined for older personalised sessions, whose steps were not kept. */
export function repeatOf(log: { technique: string; replay?: Replay }): Repeat | undefined {
  // Om always repeats as the current practice (short how-to, then the chant), not an older kept version;
  // the humming breath is not offered for now (owner, 26 Dec)
  if (log.technique === "Om chanting") return "om";
  if (log.technique === "Humming bee breath") return undefined;
  if (Array.isArray(log.replay?.steps) && log.replay.steps.length > 0) return "session";
  return Object.hasOwn(BY_NAME, log.technique) ? BY_NAME[log.technique] : undefined;
}
