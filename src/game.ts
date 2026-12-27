import { find, usesTouch } from './dom';
import type { Hud, PinState } from './hud';
import { DEG, clamp, lerp, randomBetween, randomSide, shuffled, wrapAngle } from './maths';
import { INTRUDERS, INTRUDER_IDS, type IntruderId } from './people';
import { showResults, type Print } from './results';
import { note } from './playtest';
import { tellTheWall } from './live';
import {
  CLOSE_ENOUGH,
  FLASH_RECHARGE,
  FOCUS_TIME,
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
  scorePhoto,
  startingBearing,
} from './rules';
import type { Listening, Sound, Voice } from './sound';
import type { Stage } from './stage';

type State = 'attract' | 'lesson' | 'round' | 'between' | 'results';

/** The first lesson shows what the mouse does. The second adds the dark, and waiting for the moment. */
type Lesson = 'lights on' | 'lights off';

interface Walker {
  who: IntruderId;
  /** Direction from the trophy, in radians. */
  bearing: number;
  distance: number;
  speed: number;
  /** Change of bearing in radians per second. */
  curve: number;
  voice: Voice;
  stepTime: number;
  untilStep: number;
  foot: 1 | -1;
  /** Which way the player has to turn: -1 left, 1 right. */
  side: number;
  sentAt: number;
  foundAt?: number;
  shots: number;
}

interface Cat {
  bearing: number;
  distance: number;
  turn: number;
  voice: Voice;
  untilBell: number;
}

const STRIDE = 0.76;
/** How fast the arrow keys turn the camera while someone is in the frame, compared with normal. */
const FRAME_GRIP = 0.35;
/** In the second lesson they slow down once they are close enough, so there is time to read what to do. */
const LESSON_SLOWDOWN = 0.4;

export class Game {
  /** Where the player is facing, and where they are turning to. */
  heading = randomBetween(-Math.PI, Math.PI);
  private goal = this.heading;

  private state: State = 'attract';
  private lesson: Lesson = 'lights on';
  private knowsHow = false;
  /** Help with the timing during a round, until the player takes a photo at the right moment. */
  private needsTiming = true;
  private timingWords = '';
  private clock = 0;
  private flashReadyAt = 0;
  private round = 0;
  private line: IntruderId[] = [];
  private prints: Print[] = [];
  private walker?: Walker;
  private cat?: Cat;
  /** 0 when nobody is in the frame, 1 when the camera has found them. */
  private focus = 0;
  private hasFound = false;
  /** The player swung straight past them without stopping. */
  private hasPassed = false;
  private untilBeep = 0;
  private untilHeartbeat = 0;
  private messageEndsAt = Infinity;
  private next?: { at: number; run: () => void };
  private teasers: IntruderId[] = [];

  constructor(
    private readonly stage: Stage,
    private readonly sound: Sound,
    private readonly hud: Hud,
  ) {
    this.after(1, () => this.tease());
  }

  get isPlaying(): boolean {
    return this.state === 'lesson' || this.state === 'round' || this.state === 'between';
  }

  // Turning and moving between screens

  /** The middle of the screen is straight ahead, and the edges are as far round as you can turn. */
  faceScreenPosition(fraction: number): void {
    this.goal = (fraction - 0.5) * 2 * TURN_LIMIT;
  }

  /** For arrow keys and dragging. The camera drags its feet when someone is in the frame, so it is easy to stop on them. */
  turnBy(angle: number): void {
    const grip = this.focus > 0 ? FRAME_GRIP : 1;
    this.goal = clamp(this.goal + angle * grip, -TURN_LIMIT, TURN_LIMIT);
  }

  /** Leave out `listening` to play again the same way. */
  start(screenPosition: number, listening?: Listening): void {
    tellTheWall({ kind: 'clear' });
    if (listening) {
      this.sound.start(listening);
      this.hud.soundIsShown = listening === 'speakers';
    } else {
      this.sound.resume();
    }
    this.clearArena();
    this.stage.clearPhoto();
    this.hud.clearMarks();
    this.prints = [];
    this.round = 0;
    this.line = shuffled(INTRUDER_IDS);
    this.faceScreenPosition(screenPosition);
    this.heading = this.goal;
    find('#start').hidden = true;
    find('#sheet').hidden = true;
    find('#sheet').scrollTop = 0;
    this.hud.show(true);
    this.hud.setPractice(!this.knowsHow);
    if (this.knowsHow) this.announceRounds();
    else this.teachWithLightsOn();
    this.updatePins();
  }

  /** Whoever sits down next may be new, so they get the lessons again. They can skip them. */
  goHome(): void {
    tellTheWall({ kind: 'clear' });
    this.knowsHow = false;
    this.needsTiming = true;
    this.clearArena();
    this.stage.setHouseLights(false);
    this.hud.clearMarks();
    this.say('');
    this.hud.show(false);
    this.state = 'attract';
    this.heading = wrapAngle(this.heading);
    find('#sheet').hidden = true;
    find('#start').hidden = false;
    this.after(1.2, () => this.tease());
  }

  // Lessons

  /** The player can see everything, so the mouse, the footsteps and the picture make sense together. */
  private teachWithLightsOn(): void {
    this.state = 'lesson';
    this.lesson = 'lights on';
    this.next = undefined;
    this.stage.setHouseLights(true);
    this.send('stripes', startingBearing(this.heading, 60 * DEG, randomSide()), 2.4, 0, 0);
  }

  private turnLightsOff(): void {
    this.stage.setHouseLights(false);
    this.sound.lightsOut();
    this.say('Now the lights are out.');
    this.after(1.7, () => this.teachInTheDark());
  }

  private teachInTheDark(): void {
    this.state = 'lesson';
    this.lesson = 'lights off';
    this.hud.clearMarks();
    this.send('ghost', startingBearing(this.heading, 80 * DEG, randomSide()), 9, 1.1, 0);
  }

  /** What to do next, worked out from where they are facing at this moment. */
  private hint(walker: Walker): string {
    const side = walker.side < 0 ? 'left' : 'right';
    const move = usesTouch() ? 'Drag' : 'Move the mouse';
    const press = usesTouch() ? 'Tap' : 'Click';
    const isLit = this.lesson === 'lights on';

    if (this.hasFound && isLit) return `Fast beeps mean they’re close. ${press} to take the photo.`;
    if (this.hasFound && walker.distance > CLOSE_ENOUGH) return 'Wait. The beeps get faster as they come closer.';
    if (this.hasFound) return `Now! ${press}!`;
    if (this.hasPassed) return `You went past them. ${move} back to the ${side}, slowly.`;
    if (isLit) return `Someone is after the trophy. ${move} ${side} to point the camera at them.`;
    return `Listen. They’re on your ${side}. ${move} ${side} until the camera beeps.`;
  }

  /** Lessons talk all the way through. Rounds only speak up if the last photo came at the wrong time. */
  private coach(walker: Walker): void {
    if (this.state === 'lesson') {
      this.say(this.hint(walker));
      return;
    }
    const timing = walker.distance > CLOSE_ENOUGH ? 'Not yet.' : 'Now!';
    const words = this.needsTiming && this.hasFound ? timing : '';
    if (words === this.timingWords) return;
    this.timingWords = words;
    this.say(words);
  }

  private passLesson(walker: Walker): void {
    note('lesson passed', { lesson: this.lesson, seconds: this.clock - walker.sentAt, shots: walker.shots });
    const outline = this.stage.outlineOf(walker.who, walker.bearing, walker.distance);
    this.hud.markPhoto('That’s it!', outline);
    this.state = 'between';
    this.clearArena();
    this.say('');
    const wasLit = this.lesson === 'lights on';
    this.after(1.5, () => {
      this.hud.clearMarks();
      if (wasLit) this.turnLightsOff();
      else this.finishLessons();
    });
  }

  private repeatLesson(): void {
    note('lesson failed', { lesson: this.lesson });
    this.sound.trophyTaken();
    this.stage.takePhoto(this.heading, 1500);
    this.hud.markPhoto('Too late. Try again');
    this.state = 'between';
    this.clearArena();
    this.say('');
    this.after(1.9, () => this.teachInTheDark());
  }

  private finishLessons(): void {
    this.knowsHow = true;
    this.hud.setPractice(false);
    this.say('Now six are coming. The closer they get, the better the photo. Just don’t let them touch the trophy.', 4.6);
    this.after(4.6, () => this.beginRound());
  }

  skipLessons(): void {
    if (this.knowsHow || !this.isPlaying) return;
    this.knowsHow = true;
    this.clearArena();
    this.stage.setHouseLights(false);
    this.stage.clearPhoto();
    this.hud.clearMarks();
    this.hud.setPractice(false);
    this.announceRounds();
  }

  // Rounds

  private announceRounds(): void {
    this.state = 'between';
    this.say('Six are coming.', 1.6);
    this.after(1.6, () => this.beginRound());
  }

  private beginRound(): void {
    const { speed, minTurn, maxTurn, curve, cat } = ROUNDS[this.round];
    const side = randomSide();
    const bearing = startingBearing(this.heading, randomBetween(minTurn, maxTurn) * DEG, side);
    this.state = 'round';
    this.hud.clearMarks();
    this.say('');
    this.updatePins();
    this.send(this.line[this.round], bearing, START_DISTANCE, speed, (randomSide() * curve * DEG) / 6);
    if (cat) this.letCatOut(side);
  }

  private send(who: IntruderId, bearing: number, distance: number, speed: number, curve: number): void {
    const voice = this.sound.voice();
    const angle = this.angleTo(bearing);
    voice.place(angle, distance, true);
    const stepTime = STRIDE / (speed || 1.5);
    const side = Math.sign(angle);
    this.walker = {
      who, bearing, distance, speed, curve, voice, stepTime, side,
      untilStep: 0.25, foot: 1, sentAt: this.clock, shots: 0,
    };
    this.stage.placePerson(who, bearing, distance);
  }

  private letCatOut(side: number): void {
    const distance = 4.4;
    const bearing = clamp(this.walker!.bearing + Math.PI * 0.6 * side, -TURN_LIMIT, TURN_LIMIT);
    this.cat = { bearing, distance, turn: -side * 0.32, voice: this.sound.voice(), untilBell: 0.6 };
    this.stage.placeCat(bearing, distance);
    const isFirstTime = ROUNDS.findIndex((round) => round.cat) === this.round;
    if (isFirstTime) this.say('The bell is only the cat.', 2.4);
  }

  /** The player clicks, taps or presses space. */
  shoot(): void {
    const canShoot = this.state === 'round' || this.state === 'lesson';
    if (!canShoot || !this.walker || this.clock < this.flashReadyAt) return;
    this.flashReadyAt = this.clock + FLASH_RECHARGE;
    const { walker } = this;
    walker.shots++;
    const offset = this.offsetOf(walker);
    // Clicking at the first beep doesn't pass the lesson, or that's what everyone would learn to do.
    const isTooSoon = this.state === 'lesson' && walker.distance > CLOSE_ENOUGH;
    const isKept = isInFrame(offset) && !isTooSoon;
    this.sound.shutter();
    this.stage.takePhoto(this.heading, isKept ? 1250 : 620);
    if (!isKept) {
      this.showMiss(isInFrame(offset) ? 'Too soon' : this.reasonForMiss(offset));
      return;
    }
    this.sound.pinDrop(0.14);
    if (this.state === 'lesson') this.passLesson(walker);
    else this.catchWalker(walker, offset);
  }

  private catchWalker(walker: Walker, offset: number): void {
    const points = scorePhoto(offset, walker.distance);
    const outline = this.stage.outlineOf(walker.who, walker.bearing, walker.distance);
    const verdict = photoVerdict(offset, walker.distance);
    this.hud.markPhoto(verdict, outline, points);
    this.needsTiming = walker.distance > TOO_SOON;
    this.keepPrint(walker, points, true, verdict);
    this.finishRound(1.5);
  }

  private reasonForMiss(offset: number): string {
    const catOffset = this.cat && this.stage.offsetFrom(this.heading, this.cat.bearing, this.cat.distance);
    if (catOffset !== undefined && Math.abs(catOffset) < 20 * DEG) return 'That’s the cat';
    return Math.abs(offset) < FRAME_HALF_ANGLE + 12 * DEG ? 'Just out of frame' : 'Nobody there';
  }

  /** The person is still coming, so the photo only stays up for a moment. */
  private showMiss(reason: string): void {
    note('missed', { reason, distance: this.walker?.distance ?? 0 });
    this.hud.markPhoto(reason);
    window.setTimeout(() => {
      if (this.state === 'round' || this.state === 'lesson') this.hud.clearMarks();
    }, 680);
  }

  private reachTrophy(walker: Walker): void {
    this.heading = walker.bearing;
    if (this.state === 'lesson') {
      this.repeatLesson();
      return;
    }
    this.sound.trophyTaken();
    this.stage.takePhoto(walker.bearing, 1500);
    this.hud.markPhoto('They got the trophy');
    this.needsTiming = true;
    this.keepPrint(walker, 0, false, 'They got the trophy');
    this.finishRound(1.9);
  }

  private keepPrint(walker: Walker, points: number, caught: boolean, verdict: string): void {
    const { who, distance, sentAt, foundAt, shots } = walker;
    const photo = this.stage.print();
    this.prints[this.round] = { caught, photo, who, points, distance, shot: this.stage.lastShot! };
    tellTheWall({
      kind: 'photo',
      photo: photo.toDataURL('image/jpeg', 0.8),
      name: INTRUDERS[who].name,
      verdict,
      points,
      soft: this.stage.softFlash,
    });
    const secondsToFind = foundAt === undefined ? -1 : foundAt - sentAt;
    const degreesOff = this.offsetOf(walker) / DEG;
    note('round', { round: this.round + 1, who, caught, points, distance, degreesOff, secondsToFind, shots });
  }

  private finishRound(pause: number): void {
    this.state = 'between';
    this.clearArena();
    this.say('');
    this.updatePins();
    this.round++;
    this.after(pause, () => {
      this.hud.clearMarks();
      if (this.round < ROUNDS.length) this.after(0.7, () => this.beginRound());
      else this.finishRun();
    });
  }

  private finishRun(): void {
    const total = this.prints.reduce((sum, print) => sum + print.points, 0);
    note('run finished', { total });
    tellTheWall({
      kind: 'total',
      total,
      headline: caughtHeadline(this.prints.filter((print) => print.caught).length),
    });
    this.state = 'results';
    this.hud.show(false);
    showResults(this.prints);
  }

  private clearArena(): void {
    this.walker?.voice.stop();
    this.cat?.voice.stop();
    this.walker = undefined;
    this.cat = undefined;
    this.focus = 0;
    this.hasFound = false;
    this.hasPassed = false;
    this.timingWords = '';
    this.hud.setFocus('nobody');
    this.stage.hideEveryone();
  }

  // Start screen

  /** Every few seconds the flash goes off and catches someone behind the title. */
  private tease(): void {
    if (this.state !== 'attract') return;
    if (this.teasers.length === 0) this.teasers = shuffled(INTRUDER_IDS);
    const who = this.teasers.pop()!;
    const isWide = window.innerWidth > window.innerHeight * 1.15;
    const side = isWide ? 32 * DEG : 0;
    this.stage.placePerson(who, wrapAngle(this.heading + side), randomBetween(2.3, 2.8), { turn: side * 0.45 });
    this.stage.takePhoto(this.heading, 1700, 0.82);
    this.stage.hidePerson(who);
    const prefersLess = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.after(prefersLess ? 12 : 5.6, () => this.tease());
  }

  // Clock

  update(seconds: number): void {
    if (this.state === 'results') return;
    this.clock += seconds;
    if (this.state === 'attract') this.heading = wrapAngle(this.heading + seconds * 0.09);
    else this.heading += (this.goal - this.heading) * (1 - Math.exp(-seconds * 16));

    if (this.walker) this.moveWalker(this.walker, seconds);
    if (this.walker) this.updateFocus(this.walker, seconds);
    if (this.walker) this.coach(this.walker);
    if (this.cat) this.moveCat(this.cat, seconds);

    if (this.clock > this.messageEndsAt) this.say('');
    if (this.next && this.clock >= this.next.at) {
      const { run } = this.next;
      this.next = undefined;
      run();
    }
    this.hud.setFlashReady(this.clock >= this.flashReadyAt);
    this.hud.turnTo(this.heading);
    this.stage.aim(this.heading);
  }

  private moveWalker(walker: Walker, seconds: number): void {
    const isWaitingForClick = this.state === 'lesson' && walker.distance < CLOSE_ENOUGH;
    walker.distance -= walker.speed * (isWaitingForClick ? LESSON_SLOWDOWN : 1) * seconds;
    walker.bearing = clamp(walker.bearing + walker.curve * seconds, -TURN_LIMIT, TURN_LIMIT);
    walker.untilStep -= seconds;
    const angle = this.angleTo(walker.bearing);
    if (walker.untilStep <= 0) this.takeStep(walker, angle);

    walker.voice.place(angle, Math.max(walker.distance, 0.8));
    const sway = walker.foot * Math.sin(Math.PI * clamp(walker.untilStep / walker.stepTime, 0, 1));
    this.stage.placePerson(walker.who, walker.bearing, Math.max(walker.distance, 0.6), { sway });

    if (this.state === 'round') this.beatHeart(walker, seconds);
    if (walker.distance <= TROPHY_DISTANCE) this.reachTrophy(walker);
  }

  private takeStep(walker: Walker, angle: number): void {
    this.sound.step(walker.voice, INTRUDERS[walker.who].steps);
    walker.untilStep += walker.stepTime * randomBetween(0.95, 1.05);
    walker.foot = walker.foot === 1 ? -1 : 1;
    if (this.state === 'round' && walker.distance < 3.4) this.sound.rattle(1.2 - walker.distance / 3.4);
    if (this.hud.soundIsShown || this.state === 'lesson') this.hud.ping(angle);
  }

  private beatHeart(walker: Walker, seconds: number): void {
    this.untilHeartbeat -= seconds;
    if (this.untilHeartbeat > 0) return;
    const danger = 1 - walker.distance / START_DISTANCE;
    this.sound.heartbeat(0.35 + danger * 0.65);
    this.untilHeartbeat = lerp(1.05, 0.46, danger);
  }

  /** The camera ticks as someone comes into the frame, and starts beeping once they have stayed a moment. */
  private updateFocus(walker: Walker, seconds: number): void {
    const offset = this.offsetOf(walker);
    const isSteady = isInFrame(offset * 1.12);
    if (isSteady && this.focus === 0) this.sound.focusTick();
    this.focus = clamp(this.focus + (isSteady ? seconds / FOCUS_TIME : -seconds / 0.12), 0, 1);
    if (this.focus === 1 && !this.hasFound) {
      this.hasFound = true;
      this.untilBeep = 0;
      walker.foundAt ??= this.clock;
    }
    if (this.focus === 0) this.hasFound = false;
    if (this.hasFound) this.beep(walker, seconds);

    const side = Math.sign(offset) || walker.side;
    this.hasPassed = !this.hasFound && (this.hasPassed || side !== walker.side);
    walker.side = side;

    this.hud.setFocus(this.hasFound ? 'found' : this.focus > 0 ? 'looking' : 'nobody', walker.distance);
  }

  private beep(walker: Walker, seconds: number): void {
    this.untilBeep -= seconds;
    if (this.untilBeep > 0) return;
    this.sound.rangeBeep(walker.distance <= CLOSE_ENOUGH, this.offsetOf(walker) / FRAME_HALF_ANGLE);
    this.untilBeep += beepGap(walker.distance);
  }

  private moveCat(cat: Cat, seconds: number): void {
    cat.bearing += cat.turn * seconds;
    if (Math.abs(cat.bearing) > TURN_LIMIT) cat.turn = -Math.sign(cat.bearing) * Math.abs(cat.turn);
    cat.voice.place(this.angleTo(cat.bearing), cat.distance);
    this.stage.placeCat(cat.bearing, cat.distance);
    cat.untilBell -= seconds;
    if (cat.untilBell <= 0) {
      this.sound.bell(cat.voice);
      cat.untilBell = randomBetween(0.42, 0.7);
    }
  }

  /**
   * How far the player would have to turn to face a bearing. Nobody can turn past the wall behind
   * them, so this never points the short way round through it.
   */
  private angleTo(bearing: number): number {
    return clamp(bearing - this.heading, -Math.PI, Math.PI);
  }

  /** How far someone is from the middle of the picture. */
  private offsetOf(walker: Walker): number {
    const inPicture = this.stage.offsetFrom(this.heading, walker.bearing, walker.distance);
    const toTurn = this.angleTo(walker.bearing);
    return Math.abs(toTurn) > Math.PI / 2 ? toTurn : inPicture;
  }

  private after(seconds: number, run: () => void): void {
    this.next = { at: this.clock + seconds, run };
  }

  private say(text: string, seconds = Infinity): void {
    this.hud.say(text);
    this.messageEndsAt = this.clock + seconds;
  }

  private updatePins(): void {
    this.hud.setPins(
      ROUNDS.map((_, i): PinState => {
        if (this.prints[i]?.caught) return 'caught';
        return i === this.round && this.state === 'round' ? 'now' : 'to come';
      }),
    );
  }
}
