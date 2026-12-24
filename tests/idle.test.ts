import { describe, expect, it } from 'vitest';
import { whenQuiet } from '../src/idle';

describe('quiet time', () => {
  it('never leaves the start screen, even after an hour', () => {
    expect(whenQuiet('start', 3600)).toEqual({ leave: false });
  });

  it('leaves a game after 20 seconds, but not before', () => {
    expect(whenQuiet('playing', 19.9)).toEqual({ leave: false });
    expect(whenQuiet('playing', 20)).toEqual({ leave: true });
  });

  it('counts down on the results screen before leaving', () => {
    expect(whenQuiet('results', 29.99)).toEqual({ leave: false });
    expect(whenQuiet('results', 30)).toEqual({ leave: false, countdown: 10 });
    expect(whenQuiet('results', 39.5)).toEqual({ leave: false, countdown: 1 });
    expect(whenQuiet('results', 40)).toEqual({ leave: true });
  });

  it('never shows a countdown during a game', () => {
    expect(whenQuiet('playing', 30)).toEqual({ leave: true });
  });
});
