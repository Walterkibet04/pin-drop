export interface Entry {
  name: string;
  score: number;
  /** When it was set, as an ISO date. */
  at: string;
  /** Their best photo from the run, as a JPEG data URL. */
  photo: string;
}

export const MAX_ENTRIES = 10;

export const TOP_TEN_KEY = 'pindrop.topTen';

export const isSameEntry = (a: Entry, b: Entry): boolean =>
  a.name === b.name && a.score === b.score && a.at === b.at;

/** The entry that is in `after` but not in `before`, or undefined if nothing was added. */
export function addedEntry(before: readonly Entry[], after: readonly Entry[]): Entry | undefined {
  return after.find((entry) => !before.some((previous) => isSameEntry(previous, entry)));
}

export function makesTheList(entries: readonly Entry[], score: number): boolean {
  if (!Number.isFinite(score) || score <= 0) return false;
  return entries.length < MAX_ENTRIES || score > entries[entries.length - 1].score;
}

export function addEntry(entries: readonly Entry[], entry: Entry): Entry[] {
  return [...entries, entry].sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES);
}

export function readEntries(): Entry[] {
  try {
    const stored = localStorage.getItem(TOP_TEN_KEY);
    if (stored === null) return [];

    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed) || parsed.length > MAX_ENTRIES || !parsed.every(isEntry)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveEntries(entries: readonly Entry[]): void {
  try {
    localStorage.setItem(TOP_TEN_KEY, JSON.stringify(entries));
  } catch {
    // Private windows can refuse storage. The game carries on without a saved list.
  }
}

function isEntry(value: unknown): value is Entry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.name === 'string'
    && typeof entry.score === 'number'
    && Number.isFinite(entry.score)
    && typeof entry.at === 'string'
    && typeof entry.photo === 'string';
}
