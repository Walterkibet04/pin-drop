const KEY = 'pindrop.best';

/** The best score on this computer, or 0 if there isn't one or the browser won't store it. */
export function readBest(): number {
  try {
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score: number): void {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    // Private windows can refuse storage. The game carries on without a saved best.
  }
}
