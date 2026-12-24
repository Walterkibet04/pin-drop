import { DEG, clamp, lerp } from './maths';

/** Distances are in metres from the trophy. */
export const START_DISTANCE = 12.5;
export const TROPHY_DISTANCE = 1.2;
/** Near enough to take the photo. The beeps race and the number turns red. */
export const CLOSE_ENOUGH = 3;
/** Any further away than this and it was worth waiting. */
export const TOO_SOON = 4;

/** Half the width of the photo frame, as an angle. */
export const FRAME_HALF_ANGLE = 22 * DEG;

/** Further from the middle of the photo than this, and it shows. */
const OFF_CENTRE = 9 * DEG;

/** How far round the player can turn, each way. The edges of the screen are the wall behind them. */
export const TURN_LIMIT = 165 * DEG;

/** Seconds someone has to stay in the frame before the camera finds them, so sweeping past doesn't count. */
export const FOCUS_TIME = 0.3;

/** Seconds the flash needs before it can fire again. Keeps flashes well under three a second. */
export const FLASH_RECHARGE = 1.1;

export interface Round {
  /** Walking speed in metres per second. */
  speed: number;
  /** How far round the player has to turn to find them, in degrees. */
  minTurn: number;
  maxTurn: number;
  /** How much their path bends, in degrees over six seconds. */
  curve: number;
  /** The cat wanders about with a bell on, as a distraction. */
  cat?: boolean;
}

export const ROUNDS: readonly Round[] = [
  { speed: 1.35, minTurn: 35, maxTurn: 60, curve: 0 },
  { speed: 1.5, minTurn: 50, maxTurn: 95, curve: 0 },
  { speed: 1.65, minTurn: 60, maxTurn: 120, curve: 16 },
  { speed: 1.8, minTurn: 70, maxTurn: 150, curve: 26 },
  { speed: 1.95, minTurn: 80, maxTurn: 160, curve: 34, cat: true },
  { speed: 2.2, minTurn: 60, maxTurn: 160, curve: 42, cat: true },
];

/**
 * Where the next person starts. If there isn't room to turn that far on the chosen side, they come
 * from the other one, so the sound is always on the side the player is able to turn towards.
 */
export function startingBearing(heading: number, turn: number, side: 1 | -1): number {
  const wanted = heading + side * turn;
  if (Math.abs(wanted) <= TURN_LIMIT) return wanted;
  return clamp(heading - side * turn, -TURN_LIMIT, TURN_LIMIT);
}

/**
 * Seconds between beeps while the camera has someone. It works like a parking sensor: slow when they
 * are far away, quicker as they come, and as fast as it goes once they are close enough.
 */
export function beepGap(distance: number): number {
  if (distance <= CLOSE_ENOUGH) return 0.1;
  return lerp(0.24, 0.95, clamp((distance - CLOSE_ENOUGH) / (START_DISTANCE - CLOSE_ENOUGH), 0, 1));
}

export const isInFrame = (offset: number): boolean => Math.abs(offset) < FRAME_HALF_ANGLE;

/**
 * Up to 600 points for nerve (how close you let them get) and 400 for framing
 * (how near the middle of the photo they are).
 */
export function scorePhoto(offset: number, distance: number): number {
  const walked = (START_DISTANCE - distance) / (START_DISTANCE - TROPHY_DISTANCE);
  const nerve = clamp(walked, 0, 1);
  const framing = clamp(1 - Math.abs(offset) / FRAME_HALF_ANGLE, 0, 1);
  return Math.round((600 * nerve ** 1.7 + 400 * framing ** 0.8) / 10) * 10;
}

/** Names the thing that would have made the photo better: the timing first, then the framing. */
export function photoVerdict(offset: number, distance: number): string {
  if (distance > 7) return 'Much too soon';
  if (distance > TOO_SOON) return 'Too soon';
  if (Math.abs(offset) > OFF_CENTRE) return 'Off centre';
  return scorePhoto(offset, distance) >= 850 ? 'Front page!' : 'Lovely';
}

/** Someone who finds people but takes their photo too early needs to hear about that first. */
export function runVerdict(total: number, averageDistance = 0): string {
  if (averageDistance > TOO_SOON) return 'Good ears. Let them come closer for more points.';
  if (total >= 4900) return 'You could hear a pin drop.';
  if (total >= 3900) return 'Sharp ears and steady nerves.';
  if (total >= 2600) return 'Good ears.';
  if (total >= 1200) return 'You heard some of that.';
  return 'The trophy has had better guards.';
}

export function caughtHeadline(caught: number): string {
  if (caught === ROUNDS.length) return 'All six on film';
  return caught === 0 ? 'Not one on film' : `${caught} of ${ROUNDS.length} on film`;
}
