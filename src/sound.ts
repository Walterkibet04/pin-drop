import { clamp, randomBetween } from './maths';

/**
 * Every sound in the game is made here from noise and simple tones. There are no
 * recordings, so there is nothing to download and nothing to license.
 */

export type Listening = 'headphones' | 'speakers';
export type StepSound = 'soft' | 'cardboard' | 'squeaky' | 'leafy' | 'double' | 'puffy';

/** One thing making a noise somewhere around the player. */
export interface Voice {
  readonly input: AudioNode;
  /** Angle is where the sound is compared with where the player faces: 0 ahead, positive to the right. */
  place(angle: number, distance: number, instantly?: boolean): void;
  stop(): void;
}

interface Noise {
  pitch: number;
  length: number;
  level: number;
  type?: BiquadFilterType;
  sharpness?: number;
  attack?: number;
}

const SILENCE = 0.0001;

/**
 * How much a sound changes as you turn towards it. Headphones can say left and right, so the change
 * is gentle. Laptop speakers can't, so there the camera behaves like a directional microphone: point
 * it at the footsteps and they get loud and clear, turn away and they fade and go dull.
 */
const EARS = {
  headphones: { dullest: 4200, quietest: 0.62, narrowness: 1.2, level: 3.4, falloff: 0.72 },
  speakers: { dullest: 1400, quietest: 0.42, narrowness: 3.2, level: 3.1, falloff: 0.3 },
} as const;

export class Sound {
  private context?: BaseAudioContext;
  private out!: GainNode;
  private room!: ConvolverNode;
  private noise!: AudioBuffer;
  private listening: Listening = 'headphones';

  /** Browsers only allow sound after a click, so call this from a click handler. */
  start(listening: Listening, context?: BaseAudioContext): void {
    this.listening = listening;
    if (this.context && !context) {
      this.resume();
      return;
    }
    if (!context) this.playInSilentMode();
    this.context = context ?? new AudioContext();
    this.wire(this.context);
  }

  /** An iPhone in silent mode mutes this game unless the page says that sound is the point. Other browsers don't have this. */
  private playInSilentMode(): void {
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    if (audioSession) audioSession.type = 'playback';
  }

  pause(): void {
    if (this.context instanceof AudioContext) void this.context.suspend();
  }

  resume(): void {
    if (this.context instanceof AudioContext) void this.context.resume();
  }

  private get audio(): BaseAudioContext {
    if (!this.context) throw new Error('Call start() before making a sound');
    return this.context;
  }

  private get now(): number {
    return this.audio.currentTime;
  }

  /** Limiter, a second and a half of empty-arena echo, and the hum of the air conditioning. */
  private wire(audio: BaseAudioContext): void {
    const limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.ratio.value = 6;
    this.out = audio.createGain();
    this.out.gain.value = 0.85;
    this.out.connect(limiter).connect(audio.destination);

    this.noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const echo = audio.createBuffer(2, audio.sampleRate * 1.5, audio.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = echo.getChannelData(channel);
      let smoothed = 0;
      for (let i = 0; i < data.length; i++) {
        const seconds = i / audio.sampleRate;
        smoothed += 0.32 * (Math.random() * 2 - 1 - smoothed);
        data[i] = seconds < 0.018 ? 0 : smoothed * Math.exp(-seconds * 4.6);
      }
    }
    this.room = audio.createConvolver();
    this.room.buffer = echo;
    const roomLevel = audio.createGain();
    roomLevel.gain.value = 0.34;
    this.room.connect(roomLevel).connect(this.out);

    const hum = audio.createBufferSource();
    hum.buffer = this.noise;
    hum.loop = true;
    const low = audio.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 150;
    const humLevel = audio.createGain();
    humLevel.gain.value = 0.035;
    hum.connect(low).connect(humLevel).connect(this.out);
    hum.start();
  }

  voice(): Voice {
    const audio = this.audio;
    const ears = EARS[this.listening];
    const input = audio.createGain();
    const muffle = audio.createBiquadFilter();
    muffle.type = 'lowpass';
    const level = audio.createGain();
    const toRoom = audio.createGain();
    const direction = this.listening === 'headphones' ? this.headphoneDirection() : this.speakerDirection();
    input.connect(muffle).connect(level).connect(direction.input);
    muffle.connect(toRoom).connect(this.room);

    return {
      input,
      place: (angle, distance, instantly = false) => {
        const now = audio.currentTime;
        const glide = instantly ? 0.001 : 0.02;
        // 1 straight ahead, 0 directly behind.
        const facing = ((1 + Math.cos(angle)) / 2) ** ears.narrowness;
        const brightness = ears.dullest * (15000 / ears.dullest) ** facing;
        const loudness = (ears.quietest + (1 - ears.quietest) * facing) * (ears.level / (1 + ears.falloff * distance));
        muffle.frequency.setTargetAtTime(brightness, now, glide);
        level.gain.setTargetAtTime(loudness, now, glide);
        toRoom.gain.setTargetAtTime(0.42 / (1 + 0.09 * distance), now, glide);
        direction.point(angle, now, glide);
      },
      stop: () => {
        input.gain.setTargetAtTime(0, audio.currentTime, 0.02);
        setTimeout(() => {
          direction.output.disconnect();
          toRoom.disconnect();
        }, 900);
      },
    };
  }

  /**
   * The browser's head model gives the timing and tone of a sound off to one side, but
   * footsteps came out only about 2 dB louder in the nearer ear. Turning the far ear down
   * brings that to about 12 dB, which people can actually play by.
   */
  private headphoneDirection() {
    const audio = this.audio;
    const panner = audio.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'linear';
    panner.rolloffFactor = 0;
    const split = audio.createChannelSplitter(2);
    const merge = audio.createChannelMerger(2);
    const [left, right] = [audio.createGain(), audio.createGain()];
    panner.connect(split);
    split.connect(left, 0).connect(merge, 0, 0);
    split.connect(right, 1).connect(merge, 0, 1);
    merge.connect(this.out);
    const farEar = (amount: number) => 1 - 0.68 * Math.max(0, amount) ** 0.8;

    return {
      input: panner,
      output: merge,
      point: (angle: number, now: number, glide: number) => {
        panner.positionX.setTargetAtTime(Math.sin(angle) * 2, now, 0.012);
        panner.positionZ.setTargetAtTime(-Math.cos(angle) * 2, now, 0.012);
        left.gain.setTargetAtTime(farEar(Math.sin(angle)), now, glide);
        right.gain.setTargetAtTime(farEar(-Math.sin(angle)), now, glide);
      },
    };
  }

  /** Laptop speakers sit close together, so the panning is exaggerated. */
  private speakerDirection() {
    const panner = this.audio.createStereoPanner();
    panner.connect(this.out);
    return {
      input: panner,
      output: panner,
      point: (angle: number, now: number, _glide: number) => {
        const side = Math.sin(angle);
        panner.pan.setTargetAtTime(Math.sign(side) * Math.abs(side) ** 0.6, now, 0.012);
      },
    };
  }

  // Building blocks

  private hiss(to: AudioNode, at: number, { pitch, length, level, type, sharpness, attack }: Noise): void {
    const rise = attack ?? 0.002;
    const source = this.audio.createBufferSource();
    source.buffer = this.noise;
    const filter = this.audio.createBiquadFilter();
    filter.type = type ?? 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = sharpness ?? 0.7;
    const envelope = this.audio.createGain();
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + rise);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, at + rise + length);
    source.connect(filter).connect(envelope).connect(to);
    source.start(at, Math.random() * 1.6, rise + length + 0.05);
  }

  private tone(
    to: AudioNode,
    at: number,
    fromPitch: number,
    toPitch: number,
    length: number,
    level: number,
    shape: OscillatorType = 'sine',
    attack = 0.002,
  ): void {
    const oscillator = this.audio.createOscillator();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(fromPitch, at);
    oscillator.frequency.exponentialRampToValueAtTime(toPitch, at + length);
    const envelope = this.audio.createGain();
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, at + attack + length);
    oscillator.connect(envelope).connect(to);
    oscillator.start(at);
    oscillator.stop(at + attack + length + 0.03);
  }

  // Footsteps

  step(voice: Voice, kind: StepSound, at = this.now + 0.004): void {
    const to = voice.input;
    switch (kind) {
      case 'soft':
        this.shoe(to, at);
        break;
      case 'cardboard':
        this.tone(to, at, 130, 78, 0.07, 0.22);
        this.hiss(to, at, { pitch: randomBetween(950, 1300), length: 0.07, level: 0.85 });
        this.hiss(to, at + 0.03, { pitch: randomBetween(2700, 3700), length: 0.13, level: 0.95, attack: 0.04 });
        this.hiss(to, at + 0.05, { type: 'highpass', pitch: 5000, length: 0.1, level: 0.4, attack: 0.03 });
        break;
      case 'squeaky':
        this.shoe(to, at, 0.9);
        if (Math.random() < 0.7) {
          const from = randomBetween(1900, 2300);
          this.tone(to, at + 0.03, from, randomBetween(2800, 3400), 0.075, 0.15, 'triangle', 0.012);
        }
        break;
      case 'leafy':
        this.shoe(to, at, 0.8);
        for (let i = 0; i < 4; i++) {
          this.hiss(to, at + 0.02 + i * randomBetween(0.03, 0.05), {
            type: 'highpass',
            pitch: randomBetween(3400, 5800),
            length: 0.05,
            level: randomBetween(0.35, 0.65),
            attack: 0.01,
          });
        }
        break;
      case 'double':
        this.shoe(to, at, 0.95);
        this.shoe(to, at + randomBetween(0.1, 0.14), 0.72);
        break;
      case 'puffy':
        this.tone(to, at, 105, 50, 0.13, 0.36);
        this.hiss(to, at, { pitch: 720, length: 0.09, level: 0.6, attack: 0.01 });
        this.hiss(to, at + 0.01, { pitch: 2700, length: 0.08, level: 1 });
        this.hiss(to, at + 0.03, { type: 'highpass', pitch: 4600, length: 0.1, level: 0.5, attack: 0.02 });
        this.tone(to, at + 0.05, 900, 1500, 0.06, 0.06, 'square', 0.01);
        break;
    }
  }

  /** Mostly high, crisp sound, because the ear can't tell where a low thud comes from. */
  private shoe(to: AudioNode, at: number, level = 1): void {
    this.tone(to, at, randomBetween(165, 200), 82, 0.06, 0.24 * level);
    this.hiss(to, at, { pitch: randomBetween(2000, 2800), length: 0.042, level: 1.2 * level });
    this.hiss(to, at + 0.002, {
      pitch: randomBetween(4000, 4900),
      sharpness: 0.9,
      length: 0.032,
      level: 0.95 * level,
    });
    this.hiss(to, at + 0.014, {
      type: 'highpass',
      pitch: 5600,
      length: 0.07,
      level: 0.5 * level,
      attack: 0.008,
    });
  }

  bell(voice: Voice): void {
    const at = this.now + 0.004;
    const partials = [[4180, 0.2, 0.22], [6290, 0.12, 0.16], [8800, 0.06, 0.1]];
    for (const [pitch, level, length] of partials) {
      this.tone(voice.input, at, pitch * randomBetween(0.995, 1.005), pitch, length, level);
    }
  }

  // Everything that happens at the trophy

  shutter(): void {
    const at = this.now;
    this.hiss(this.out, at, { pitch: 3100, length: 0.02, level: 0.9 });
    this.hiss(this.out, at + 0.03, { pitch: 1100, length: 0.045, level: 0.7 });
    this.hiss(this.out, at + 0.01, { type: 'lowpass', pitch: 1500, length: 0.26, level: 0.55 });
    // The whine of the flash charging again.
    this.tone(this.out, at + 0.12, 2400, 7600, 0.95, 0.016, 'sine', 0.08);
  }

  /** Someone has come into the frame and the lens is hunting for them. */
  focusTick(): void {
    this.hiss(this.out, this.now, { pitch: 2600, length: 0.022, level: 0.5 });
  }

  /**
   * The camera has someone in the frame. The beep comes from the side of the picture they are on, -1 for the left
   * edge and 1 for the right, so a beep in the middle means a photo in the middle. It is quiet enough that the
   * footsteps still come through.
   */
  rangeBeep(isClose: boolean, side: number): void {
    const panner = this.audio.createStereoPanner();
    panner.pan.value = clamp(side, -1, 1);
    panner.connect(this.out);
    const pitch = isClose ? 2637 : 1976;
    this.tone(panner, this.now, pitch, pitch, isClose ? 0.07 : 0.1, isClose ? 0.3 : 0.26, 'triangle');
  }

  /** The breaker going, then the lamps winding down. */
  lightsOut(): void {
    const at = this.now;
    this.hiss(this.out, at, { pitch: 1500, length: 0.05, level: 1 });
    this.tone(this.out, at, 120, 45, 0.3, 0.6);
    this.tone(this.out, at + 0.04, 410, 60, 0.9, 0.09, 'sawtooth', 0.02);
    this.tone(this.room, at, 130, 60, 0.3, 0.6);
  }

  /** A pin landing and settling. You hear it when you catch someone. */
  pinDrop(delay = 0): void {
    const start = this.now + delay;
    const bounces = [[0, 1], [0.17, 0.62], [0.28, 0.42], [0.35, 0.3], [0.395, 0.2], [0.42, 0.13]];
    const partials = [[3370, 0.17, 0.2], [5620, 0.12, 0.16], [8450, 0.07, 0.1]];
    for (const [wait, strength] of bounces) this.ring(start + wait, partials, strength);
  }

  trophyTaken(): void {
    this.ring(this.now, [[392, 0.3, 1.5], [1046, 0.2, 1.1], [1771, 0.13, 0.8], [2894, 0.09, 0.5]]);
  }

  private ring(at: number, partials: number[][], strength = 1): void {
    for (const [pitch, level, length] of partials) {
      this.tone(this.out, at, pitch, pitch * 0.998, length, level * strength);
      this.tone(this.room, at, pitch, pitch * 0.998, length, level * strength * 0.5);
    }
  }

  /** The trophy lid shaking as heavy feet get near: the last warning. */
  rattle(strength: number): void {
    for (let i = 0; i < 3; i++) {
      const at = this.now + 0.03 + i * randomBetween(0.028, 0.04);
      this.tone(this.out, at, randomBetween(2300, 2500), 2300, 0.05, (0.05 * strength) / (1 + i * 0.5));
      this.tone(this.out, at, randomBetween(4300, 4600), 4300, 0.035, 0.03 * strength);
    }
  }

  heartbeat(strength: number): void {
    const at = this.now;
    this.tone(this.out, at, 62, 42, 0.11, 0.5 * strength);
    this.tone(this.out, at + 0.17, 56, 40, 0.12, 0.36 * strength);
  }
}
