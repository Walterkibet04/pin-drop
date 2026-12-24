import { describe, expect, it } from 'vitest';
import { DEG, clamp, shuffled, wrapAngle } from '../src/maths';

describe('wrapAngle', () => {
  it('leaves small turns alone', () => {
    expect(wrapAngle(40 * DEG)).toBeCloseTo(40 * DEG);
    expect(wrapAngle(-40 * DEG)).toBeCloseTo(-40 * DEG);
  });

  it('goes the short way round', () => {
    expect(wrapAngle(350 * DEG)).toBeCloseTo(-10 * DEG);
    expect(wrapAngle(-350 * DEG)).toBeCloseTo(10 * DEG);
    expect(wrapAngle(770 * DEG)).toBeCloseTo(50 * DEG);
  });
});

describe('clamp', () => {
  it('keeps a value between two limits', () => {
    expect([clamp(-5, 0, 10), clamp(5, 0, 10), clamp(50, 0, 10)]).toEqual([0, 5, 10]);
  });
});

describe('shuffled', () => {
  it('keeps everything and leaves the original alone', () => {
    const original = ['a', 'b', 'c', 'd'];
    expect(shuffled(original).sort()).toEqual(original);
    expect(original).toEqual(['a', 'b', 'c', 'd']);
  });
});
