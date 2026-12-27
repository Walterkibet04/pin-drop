import * as THREE from 'three';
import { buildArena, type Arena } from './arena';
import type { Shot } from './frontPage';
import { DEG } from './maths';
import { INTRUDERS, INTRUDER_IDS, buildCat, type IntruderId } from './people';
import { FRAME_HALF_ANGLE } from './rules';
import { around } from './shapes';

/** Where the photo frame sits on screen, in CSS pixels. */
export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
  pixelsPerDegree: number;
}

/** The part of the screen someone fills in the last photo. */
export interface Outline {
  x: number;
  top: number;
  bottom: number;
}

const CAMERA_BACK = 1.35;
const CAMERA_HEIGHT = 1.5;
const CAMERA_TILT = -3 * DEG;
const FRAME_RATIO = 3 / 2;
const MAX_PIXEL_RATIO = 1.6;
const PRINT_WIDTH = 600;

/** The dark arena, the people in it, and the camera that photographs them. */
export class Stage {
  frame: Frame = { x: 0, y: 0, width: 0, height: 0, pixelsPerDegree: 1 };
  softFlash = false;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(41, 1, 0.05, 70);
  private readonly flash = new THREE.SpotLight(0xffffff, 0, 36, 1.05, 0.5, 3.7);
  private readonly fill = new THREE.AmbientLight(0xffffff, 0);
  /** The arena's own lights, only on for the first lesson. */
  private readonly house = new THREE.HemisphereLight(0xffffff, 0x4a4542, 0);
  private houseLightsAreOn = false;
  private readonly arena: Arena;
  private readonly people: Record<IntruderId, THREE.Group>;
  private readonly cat = buildCat();
  private readonly paper: CanvasRenderingContext2D;
  private readonly grain = filmGrain();
  private hidePhoto = 0;
  private stageWidth = 0;
  private placedPerson?: Pick<Shot, 'who' | 'bearing' | 'distance' | 'turn' | 'sway'>;
  private placedCat?: NonNullable<Shot['cat']>;
  lastShot?: Shot;

  constructor(
    private readonly view: HTMLCanvasElement,
    private readonly photo: HTMLCanvasElement,
    private readonly white: HTMLElement,
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas: view,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.paper = photo.getContext('2d')!;

    this.scene.background = new THREE.Color(0x030202);
    this.scene.add(this.camera, this.fill, this.house);
    this.mountFlash();

    this.arena = buildArena(this.renderer);
    this.scene.add(this.arena.hall, this.arena.alwaysThere);

    this.people = Object.fromEntries(
      INTRUDER_IDS.map((id) => [id, INTRUDERS[id].build()]),
    ) as Record<IntruderId, THREE.Group>;
    for (const model of [...Object.values(this.people), this.cat]) {
      model.visible = false;
      this.scene.add(model);
    }
  }

  /** The flash sits up and to the right of the lens, so shadows fall to the left. */
  private mountFlash(): void {
    const { flash, camera } = this;
    flash.position.set(0.55, 0.62, 0.1);
    flash.target.position.set(0, -0.2, -6);
    flash.castShadow = true;
    flash.shadow.mapSize.set(2048, 2048);
    flash.shadow.camera.near = 0.4;
    flash.shadow.camera.far = 34;
    flash.shadow.bias = -0.0004;
    flash.shadow.normalBias = 0.025;
    flash.shadow.radius = 2;
    camera.add(flash, flash.target);
  }

  resize(width: number, height: number, pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)): void {
    this.stageWidth = width;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.photo.width = this.view.width;
    this.photo.height = this.view.height;

    // The frame always covers the same angle, so the game is equally hard on every screen.
    const frameWide = Math.tan(FRAME_HALF_ANGLE);
    const frameHigh = frameWide / FRAME_RATIO;
    const aspect = width / height;
    const viewHigh = Math.max(frameHigh / 0.7, frameWide / 0.9 / aspect);
    const viewWide = viewHigh * aspect;
    this.camera.fov = (2 * Math.atan(viewHigh)) / DEG;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    const frameWidth = (frameWide / viewWide) * width;
    const frameHeight = (frameHigh / viewHigh) * height;
    this.frame = {
      x: (width - frameWidth) / 2,
      y: (height - frameHeight) / 2,
      width: frameWidth,
      height: frameHeight,
      pixelsPerDegree: (width / 2 / viewWide) * DEG,
    };
  }

  aim(heading: number): void {
    this.camera.position.set(
      -Math.sin(heading) * CAMERA_BACK,
      CAMERA_HEIGHT,
      Math.cos(heading) * CAMERA_BACK,
    );
    this.camera.rotation.set(CAMERA_TILT, -heading, 0, 'YXZ');
    this.arena.star.rotation.y = -heading;
  }

  /** How far a place is from the middle of the picture, as an angle. Positive is to the right. */
  offsetFrom(heading: number, bearing: number, distance: number): number {
    const place = around(bearing, distance);
    const x = place.x + Math.sin(heading) * CAMERA_BACK;
    const z = place.z - Math.cos(heading) * CAMERA_BACK;
    return Math.atan2(
      x * Math.cos(heading) + z * Math.sin(heading),
      x * Math.sin(heading) - z * Math.cos(heading),
    );
  }

  /** Sway goes from -1 to 1 with each step, and rocks them from foot to foot. */
  placePerson(who: IntruderId, bearing: number, distance: number, { turn = 0, sway = 0 } = {}): void {
    this.placedPerson = { who, bearing, distance, turn, sway };
    const model = this.people[who];
    place(model, bearing, distance);
    model.rotation.y += turn;
    model.rotation.z = sway * 0.075;
    model.position.y = Math.abs(sway) * 0.04;
  }

  placeCat(bearing: number, distance: number): void {
    this.placedCat = { bearing, distance };
    place(this.cat, bearing, distance);
  }

  hidePerson(who: IntruderId): void {
    this.people[who].visible = false;
    if (this.placedPerson?.who === who) this.placedPerson = undefined;
  }

  hideEveryone(): void {
    for (const model of Object.values(this.people)) model.visible = false;
    this.cat.visible = false;
    this.placedPerson = undefined;
    this.placedCat = undefined;
  }

  setHouseLights(on: boolean): void {
    this.houseLightsAreOn = on;
    this.restoreRoom();
  }

  private restoreRoom(): void {
    const on = this.houseLightsAreOn;
    this.arena.hall.visible = on;
    this.house.intensity = on ? 0.9 : 0;
    this.light(0);
    if (on) this.arena.trophyMetal.envMapIntensity = 0.7;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  /** Lights the room for one frame and leaves that frame on screen for a moment. */
  takePhoto(heading: number, holdFor: number, brightness = 1): void {
    this.lastShot = this.placedPerson
      ? { ...this.placedPerson, heading, ...(this.placedCat ? { cat: { ...this.placedCat } } : {}) }
      : undefined;
    this.expose(heading, brightness);

    this.photo.classList.add('on');
    this.white.animate([{ opacity: this.softFlash ? 0.18 : 0.95 * brightness }, { opacity: 0 }], {
      duration: this.softFlash ? 420 : 230,
      easing: 'ease-out',
    });
    window.clearTimeout(this.hidePhoto);
    this.hidePhoto = window.setTimeout(() => this.clearPhoto(), holdFor);
  }

  retake(shot: Shot): void {
    this.hideEveryone();
    this.placePerson(shot.who, shot.bearing, shot.distance, { turn: shot.turn, sway: shot.sway });
    if (shot.cat) this.placeCat(shot.cat.bearing, shot.cat.distance);
    this.expose(shot.heading, 1);
  }

  private expose(heading: number, brightness: number): void {
    this.aim(heading);
    this.light(brightness);
    this.house.intensity = 0;
    this.arena.hall.visible = true;
    this.renderer.shadowMap.needsUpdate = true;
    this.render();
    this.develop();
    this.restoreRoom();
  }

  clearPhoto(): void {
    this.photo.classList.remove('on');
  }

  private light(brightness: number): void {
    this.flash.intensity = 3.05 * brightness;
    this.fill.intensity = 0.045 * brightness;
    this.arena.trophyMetal.envMapIntensity = 1.25 * brightness;
  }

  /** Copies the lit frame onto the photo layer with darker corners and a little grain. */
  private develop(): void {
    const { paper, photo } = this;
    const { width, height } = photo;
    paper.drawImage(this.view, 0, 0);
    const corners = paper.createRadialGradient(
      width / 2, height / 2, height * 0.3,
      width / 2, height / 2, Math.hypot(width, height) * 0.56,
    );
    corners.addColorStop(0, 'rgba(0, 0, 0, 0)');
    corners.addColorStop(1, 'rgba(0, 0, 0, .72)');
    paper.fillStyle = corners;
    paper.fillRect(0, 0, width, height);
    paper.fillStyle = paper.createPattern(this.grain, 'repeat')!;
    paper.fillRect(0, 0, width, height);
  }

  /** The part of the last photo inside the frame, as a picture of its own. */
  print(width = PRINT_WIDTH): HTMLCanvasElement {
    const print = document.createElement('canvas');
    print.width = width;
    print.height = width / FRAME_RATIO;
    const scale = this.photo.width / this.stageWidth;
    const { x, y, width: frameWidth, height: frameHeight } = this.frame;
    print
      .getContext('2d')!
      .drawImage(
        this.photo,
        x * scale, y * scale, frameWidth * scale, frameHeight * scale,
        0, 0, print.width, print.height,
      );
    return print;
  }

  outlineOf(who: IntruderId, bearing: number, distance: number): Outline {
    const feet = around(bearing, distance, 0.02).project(this.camera);
    const head = around(bearing, distance, INTRUDERS[who].height).project(this.camera);
    return {
      x: ((head.x + 1) / 2) * window.innerWidth,
      top: ((1 - head.y) / 2) * window.innerHeight,
      bottom: ((1 - feet.y) / 2) * window.innerHeight,
    };
  }
}

function place(model: THREE.Object3D, bearing: number, distance: number): void {
  model.position.copy(around(bearing, distance));
  model.rotation.y = -bearing;
  model.visible = true;
}

function filmGrain(): HTMLCanvasElement {
  const SIZE = 220;
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d')!;
  const image = g.createImageData(SIZE, SIZE);
  for (let i = 0; i < image.data.length; i += 4) {
    const grey = Math.random() * 255;
    image.data.set([grey, grey, grey, 19], i);
  }
  g.putImageData(image, 0, 0);
  return canvas;
}
