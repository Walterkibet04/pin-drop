export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

export const lerp = (from: number, to: number, amount: number): number =>
  from + (to - from) * amount;

export const randomBetween = (low: number, high: number): number =>
  low + Math.random() * (high - low);

export const randomSide = (): 1 | -1 => (Math.random() < 0.5 ? -1 : 1);

/** Keeps an angle between -PI and PI, so a turn is always measured the short way round. */
export function wrapAngle(angle: number): number {
  const turned = (angle + Math.PI) % TAU;
  return (turned < 0 ? turned + TAU : turned) - Math.PI;
}

export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** A distance as "2.8". It is rounded to the centimetre first, like in a front-page link, so every screen prints the same number. */
export const inMetres = (distance: number): string => (Math.round(distance * 100) / 100).toFixed(1);

/** 4820 becomes "4,820". */
export const withCommas = (points: number): string => points.toLocaleString('en');
