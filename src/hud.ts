import { find } from './dom';
import { DEG, TAU, clamp, lerp } from './maths';
import { PIN_COLOURS, pinSvg } from './pins';
import { CLOSE_ENOUGH, FRAME_HALF_ANGLE, TROPHY_DISTANCE } from './rules';
import type { Frame, Outline } from './stage';

export type PinState = 'to come' | 'now' | 'caught';
/** What the camera makes of whoever is in front of it. */
export type Focus = 'nobody' | 'looking' | 'found';

/** Everything drawn over the dark: the viewfinder, the pins, the flash lamp and the red pencil. */
export class Hud {
  private readonly root = find('#hud');
  private readonly frameBox = find('#frame');
  private readonly ticks = find('#ticks');
  private readonly distance = find('#distance');
  private readonly pins = find('#film');
  private readonly lamp = find('#lamp');
  private readonly lampText = find('#lamp em');
  private readonly message = find('#say');
  private readonly leftEar = find('#ear-left');
  private readonly rightEar = find('#ear-right');
  private readonly showSound = find<HTMLButtonElement>('#assist');
  private readonly skip = find<HTMLButtonElement>('#skip');
  private readonly pencil = find('#mark');
  private readonly drawing = find<SVGSVGElement>('#mark svg');
  private readonly note = find('#note');
  private frame: Frame = { x: 0, y: 0, width: 0, height: 0, pixelsPerDegree: 1 };

  constructor() {
    this.showSound.addEventListener('click', () => {
      this.soundIsShown = !this.soundIsShown;
      this.showSound.blur();
    });
  }

  get soundIsShown(): boolean {
    return this.showSound.getAttribute('aria-pressed') === 'true';
  }

  set soundIsShown(shown: boolean) {
    this.showSound.setAttribute('aria-pressed', String(shown));
  }

  show(visible: boolean): void {
    this.root.hidden = !visible;
  }

  /** During practice, the pins, the flash lamp and the sound switch stay out of the way. */
  setPractice(isPractice: boolean): void {
    this.root.classList.toggle('practice', isPractice);
    this.skip.hidden = !isPractice;
  }

  layOut(frame: Frame): void {
    this.frame = frame;
    this.frameBox.style.left = `${frame.x}px`;
    this.frameBox.style.top = `${frame.y}px`;
    this.frameBox.style.width = `${frame.width}px`;
    this.frameBox.style.height = `${frame.height}px`;
    this.root.style.setProperty('--frame-top', `${frame.y}px`);
    this.ticks.style.setProperty('--tick', `${frame.pixelsPerDegree * 5}px`);
  }

  turnTo(heading: number): void {
    this.ticks.style.backgroundPositionX = `${(-heading / DEG) * this.frame.pixelsPerDegree}px`;
  }

  /**
   * Once the camera has someone, the brackets close in and the distance counts down between them,
   * getting bigger as they get nearer.
   */
  setFocus(focus: Focus, metres = 0): void {
    const found = focus === 'found';
    this.frameBox.classList.toggle('looking', focus === 'looking');
    this.frameBox.classList.toggle('found', found);
    this.distance.classList.toggle('close', found && metres <= CLOSE_ENOUGH);
    this.distance.textContent = found ? `${metres.toFixed(1)} m` : '';
    if (!found) return;
    const closeness = clamp(1 - (metres - TROPHY_DISTANCE) / 7, 0, 1);
    this.distance.style.fontSize = `${lerp(32, 88, closeness ** 1.6)}px`;
  }

  setPins(states: PinState[]): void {
    const className = { 'to come': '', now: 'now', caught: 'got' };
    this.pins.innerHTML = states
      .map((state, i) => `<li class="${className[state]}">${pinSvg(PIN_COLOURS[i])}</li>`)
      .join('');
  }

  setFlashReady(ready: boolean): void {
    this.lamp.classList.toggle('ok', ready);
    this.lampText.textContent = ready ? 'Flash ready' : 'Charging';
  }

  say(text: string): void {
    // Lessons call this every frame. Screen readers should only hear it when it changes.
    if (this.message.textContent !== text) this.message.textContent = text;
  }

  /** Lights up the edge of the screen on the side a footstep came from. Straight ahead, nothing. */
  ping(angle: number): void {
    if (Math.abs(angle) < FRAME_HALF_ANGLE) return;
    const edge = angle < 0 ? this.leftEar : this.rightEar;
    edge.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
  }

  /** Marks the photo in red pencil, circling the person if they were caught and giving it a score. */
  markPhoto(verdict: string, person?: Outline, points?: number): void {
    const noteHeight = Math.min(window.innerWidth * 0.075, 92);
    let top = this.frame.y - noteHeight * 1.02;
    this.drawing.innerHTML = '';
    if (person) {
      const circle = roughCircle(person);
      this.drawing.innerHTML = `<path pathLength="1" d="${circle.path}"/>`;
      const above = circle.top - window.innerHeight * 0.02;
      const fitsAbove = above > window.innerHeight * 0.13;
      top = fitsAbove ? above - noteHeight * 0.95 : circle.bottom + window.innerHeight * 0.03;
    }
    this.note.textContent = points === undefined ? verdict : `${verdict} ${points}/1000`;
    this.note.style.top = `${clamp(top, 10, window.innerHeight * 0.84)}px`;
    this.root.classList.add('dim');
    this.pencil.hidden = false;
  }

  clearMarks(): void {
    this.pencil.hidden = true;
    this.root.classList.remove('dim');
  }
}

/** A circle drawn quickly by hand: it wobbles, drifts outwards and overshoots where it started. */
function roughCircle(person: Outline): { path: string; top: number; bottom: number } {
  const POINTS = 78;
  const height = person.bottom - person.top;
  const centre = (person.top + person.bottom) / 2;
  const radiusX = Math.max(38, height * 0.44);
  const radiusY = Math.max(46, height * 0.6);
  const points = Array.from({ length: POINTS + 1 }, (_, i) => {
    const angle = -2.2 + (i / POINTS) * TAU * 1.07;
    const wobble = 1 + 0.045 * Math.sin(i * 0.3) + i * 0.00107;
    const x = person.x + Math.cos(angle) * radiusX * wobble;
    const y = centre + Math.sin(angle) * radiusY * wobble;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return { path: `M${points.join('L')}`, top: centre - radiusY, bottom: centre + radiusY };
}
