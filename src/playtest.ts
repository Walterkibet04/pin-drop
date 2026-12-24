const KEY = 'pindrop.playtest';
const MOST_NOTES = 400;

/**
 * Keeps notes on how each run went, so the game can be tuned by what real players do. They stay in
 * this browser, and only while developing: the built version doesn't make any.
 */
export function note(what: string, details: Record<string, string | number | boolean> = {}): void {
  if (!import.meta.env.DEV) return;
  try {
    const notes: unknown[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    notes.push({ at: new Date().toISOString(), what, ...details });
    localStorage.setItem(KEY, JSON.stringify(notes.slice(-MOST_NOTES)));
  } catch {
    // Storage can be full or switched off. The game goes on without its notes.
  }
}
