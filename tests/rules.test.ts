import { describe, expect, it } from 'vitest';
import { DEG } from '../src/maths';
import {
  CLOSE_ENOUGH,
  FLASH_RECHARGE,
  FRAME_HALF_ANGLE,
  ROUNDS,
  START_DISTANCE,
  TOO_SOON,
  TROPHY_DISTANCE,
  TURN_LIMIT,
  beepGap,
  caughtHeadline,
  isInFrame,
  photoVerdict,
  runVerdict,
  scorePhoto,
  startingBearing,
} from '../src/rules';

describe('scoring a photo', () => {
  it('gives full marks for someone dead centre with a hand on the trophy', () => {
    expect(scorePhoto(0, TROPHY_DISTANCE)).toBe(1000);
  });

  it('rewards letting them get closer', () => {
    const scores = [12, 9, 6, 3, 1.5].map((distance) => scorePhoto(0, distance));
    expect(scores).toEqual([...scores].sort((a, b) => a - b));
    expect(new Set(scores).size).toBe(scores.length);
  });

  it('rewards better framing, the same on the left as on the right', () => {
    expect(scorePhoto(2 * DEG, 3)).toBeGreaterThan(scorePhoto(15 * DEG, 3));
    expect(scorePhoto(-8 * DEG, 3)).toBe(scorePhoto(8 * DEG, 3));
  });

  it('never goes below zero or above a thousand', () => {
    expect(scorePhoto(FRAME_HALF_ANGLE, START_DISTANCE + 5)).toBe(0);
    expect(scorePhoto(0, 0)).toBe(1000);
  });

  it('counts only people inside the frame', () => {
    expect(isInFrame(21 * DEG)).toBe(true);
    expect(isInFrame(-21 * DEG)).toBe(true);
    expect(isInFrame(23 * DEG)).toBe(false);
  });
});

describe('rounds', () => {
  it('get faster every time', () => {
    const speeds = ROUNDS.map((round) => round.speed);
    expect(speeds).toEqual([...speeds].sort((a, b) => a - b));
  });

  it('always leave time for a second photo after a miss', () => {
    for (const { speed } of ROUNDS) {
      const seconds = (START_DISTANCE - TROPHY_DISTANCE) / speed;
      expect(seconds).toBeGreaterThan(FLASH_RECHARGE * 3);
    }
  });
});

describe('the beeps', () => {
  it('get faster the closer they come', () => {
    const gaps = [START_DISTANCE, 9, 6, 4, CLOSE_ENOUGH].map(beepGap);
    expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
    expect(new Set(gaps).size).toBe(gaps.length);
  });

  it('jump to full speed when it is time to take the photo', () => {
    expect(beepGap(CLOSE_ENOUGH)).toBeLessThan(beepGap(CLOSE_ENOUGH + 0.1) / 2);
    expect(beepGap(TROPHY_DISTANCE)).toBe(beepGap(CLOSE_ENOUGH));
  });
});

describe('where people start', () => {
  const headings = [-165, -120, -40, 0, 15, 90, 164].map((degrees) => degrees * DEG);
  const turns = ROUNDS.flatMap(({ minTurn, maxTurn }) => [minTurn, maxTurn]).map((degrees) => degrees * DEG);

  it('is always somewhere the player can turn to', () => {
    for (const heading of headings) {
      for (const turn of turns) {
        for (const side of [1, -1] as const) {
          expect(Math.abs(startingBearing(heading, turn, side))).toBeLessThanOrEqual(TURN_LIMIT);
        }
      }
    }
  });

  it('is never more than half a turn away, so the sound comes from the side they can reach', () => {
    for (const heading of headings) {
      for (const turn of turns) {
        const distance = Math.abs(startingBearing(heading, turn, 1) - heading);
        expect(distance).toBeLessThan(180 * DEG);
        expect(distance).toBeGreaterThan(FRAME_HALF_ANGLE);
      }
    }
  });

  it('uses the chosen side when there is room', () => {
    expect(startingBearing(0, 60 * DEG, 1)).toBeCloseTo(60 * DEG);
    expect(startingBearing(0, 60 * DEG, -1)).toBeCloseTo(-60 * DEG);
    expect(startingBearing(150 * DEG, 60 * DEG, 1)).toBeCloseTo(90 * DEG);
  });
});

describe('what the game says', () => {
  it('praises a photo that is close and well framed', () => {
    expect(photoVerdict(0, 1.5)).toBe('Front page!');
    expect(photoVerdict(6 * DEG, 3)).toBe('Lovely');
  });

  it('says so when a photo was taken too early, however well it was framed', () => {
    expect(photoVerdict(0, 8.7)).toBe('Much too soon');
    expect(photoVerdict(0, 4.6)).toBe('Too soon');
  });

  it('blames the framing when the timing was good, on either side', () => {
    for (const distance of [TROPHY_DISTANCE, 2.2, CLOSE_ENOUGH, TOO_SOON]) {
      expect(photoVerdict(16 * DEG, distance)).toBe('Off centre');
      expect(photoVerdict(-16 * DEG, distance)).toBe('Off centre');
    }
  });

  it('matches the verdict to the run', () => {
    expect(runVerdict(6000)).toBe('You could hear a pin drop.');
    expect(runVerdict(0)).toBe('The trophy has had better guards.');
  });

  it('tells someone who keeps clicking early how to do better', () => {
    expect(runVerdict(2530, 7.4)).toBe('Good ears. Let them come closer for more points.');
    expect(runVerdict(5200, 1.9)).toBe('You could hear a pin drop.');
  });

  it('counts the people caught', () => {
    expect(caughtHeadline(6)).toBe('All six on film');
    expect(caughtHeadline(4)).toBe('4 of 6 on film');
    expect(caughtHeadline(0)).toBe('Not one on film');
  });
});
