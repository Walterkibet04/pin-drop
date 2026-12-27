import { withCommas } from './maths';
import { readName, writeName } from './names';

export interface Dare {
  score: number;
  /** Empty when the friend didn't give one. */
  name: string;
}

/** The part after the #, such as "beat=4820.Walter". */
export const writeDare = ({ score, name }: Dare): string => `beat=${score}${name && `.${writeName(name)}`}`;

export function readDare(hash: string): Dare | undefined {
  const match = /^#?beat=(\d{1,4})(?:\.(.*))?$/.exec(hash);
  if (!match) return undefined;
  const score = Number(match[1]);
  const name = readName(match[2] ?? '');
  if (score < 1 || score > 6000 || name === undefined) return undefined;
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
