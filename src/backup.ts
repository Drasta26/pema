// Reads a PeMA history file (made by "Export history") so it can be restored on this or another device.
// Strict on purpose: only well-formed entries are kept, text is capped, and nothing in the file can run.
import type { EmotionalState } from "./types";

export interface HistoryEntry {
  id: string;
  date: string;
  state?: EmotionalState;
  technique: string;
  minutes?: number;
  rating: "up" | "down" | null;
  notes: string;
  endState?: EmotionalState;
}

const STATES: EmotionalState[] = ["Anxious / Overthinking", "Stressed / Overwhelmed", "Sad / Low mood", "Angry / Irritated",
  "Restless / Distracted", "Neutral / Balanced", "Tired / Burnout", "Happy / Joyful", "Euphoric / High-Energy", "Calm / Content",
  "Emotionally numb / Disconnected", "Breath Meditation", "Breath Scanning Meditation"];
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
const isState = (v: unknown): v is EmotionalState => typeof v === "string" && (STATES as string[]).includes(v);

function entry(x: any): HistoryEntry | null {
  if (!x || typeof x !== "object") return null;
  if (typeof x.id !== "string" || !/^[\w.-]{1,80}$/.test(x.id)) return null;
  if (typeof x.date !== "string" || Number.isNaN(Date.parse(x.date))) return null;
  if (typeof x.technique !== "string") return null;
  const e: HistoryEntry = {
    id: x.id,
    date: new Date(x.date).toISOString(),
    technique: x.technique.slice(0, 120),
    rating: x.rating === "up" || x.rating === "down" ? x.rating : null,
    notes: typeof x.notes === "string" ? x.notes.slice(0, 2000) : "",
  };
  if (Number.isInteger(x.minutes) && x.minutes > 0 && x.minutes <= 60) e.minutes = x.minutes;
  if (isState(x.state)) e.state = x.state;
  if (isState(x.endState)) e.endState = x.endState;
  return e;
}

/** The entries in a backup file, or null if it is not a PeMA history file. */
export function parseBackup(text: string): HistoryEntry[] | null {
  if (text.length > MAX_BACKUP_BYTES) return null;
  let data: any;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || data.app !== "PeMA" || !Array.isArray(data.history)) return null;
  return data.history.map(entry).filter((e: HistoryEntry | null): e is HistoryEntry => !!e);
}

/** Adds restored entries to the current history: no duplicates, newest first. */
export function mergeHistory<T extends { id: string; date: string }>(current: T[], restored: T[]): T[] {
  const byId = new Map<string, T>();
  for (const e of [...restored, ...current]) byId.set(e.id, e);
  return [...byId.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
