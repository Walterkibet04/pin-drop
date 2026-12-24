export type Screen = 'start' | 'playing' | 'results';

/** What to do after a number of seconds without anyone touching the game. */
export function whenQuiet(screen: Screen, seconds: number): { leave: boolean; countdown?: number } {
  if (screen === 'playing') return { leave: seconds >= 20 };
  if (screen === 'results') {
    if (seconds >= 40) return { leave: true };
    if (seconds >= 30) return { leave: false, countdown: Math.ceil(40 - seconds) };
  }
  return { leave: false };
}
