import { withCommas } from './maths';

export interface Dare {
  score: number;
  /** Empty when the friend didn't give one. */
  name: string;
}

/** Reads the part after the #, such as "beat=4820.Walter". */
export function readDare(hash: string): Dare | undefined {
  const text = hash.startsWith('#') ? hash.slice(1) : hash;
  const match = /^beat=(\d+)\.(.*)$/.exec(text);
  if (!match) return undefined;

  const score = Number(match[1]);
  if (!Number.isSafeInteger(score) || score < 1 || score > 6000) return undefined;

  let name: string;
  try {
    name = decodeURIComponent(match[2]);
  } catch {
    return undefined;
  }
  if (Array.from(name).length > 12) return undefined;
  return { score, name };
}

/** For the start screen. */
export function dareNote(dare: Dare): string {
  return `${dare.name || 'Your friend'} got ${withCommas(dare.score)}. Beat that.`;
}

/** For the results. */
export function dareResult(dare: Dare, total: number): string {
  if (total > dare.score) return `You beat ${dare.name || 'your friend'} by ${withCommas(total - dare.score)}.`;
  if (total === dare.score) return `Level with ${dare.name || 'your friend'}.`;
  return `${dare.name || 'Your friend'} is still ${withCommas(dare.score - total)} ahead.`;
}
