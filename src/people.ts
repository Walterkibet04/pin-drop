import * as THREE from 'three';
import { clamp, lerp } from './maths';
import { ball, box, canvasTexture, limb, paint, point, sleeve, solid, tube } from './shapes';
import type { StepSound } from './sound';

export type IntruderId = 'stripes' | 'box' | 'ghost' | 'plant' | 'coat' | 'cloud';

export interface IntruderKind {
  /** Written under their photo. */
  name: string;
  steps: StepSound;
  /** Height in metres, used to circle them in the photo. */
  height: number;
  /** Models face +z, towards the trophy, with their feet at y = 0. */
  build(): THREE.Group;
}

const SIDES = [-1, 1];
const SKIN = '#d9cfc6';
const INK = '#1a1011';
const HOLE = '#070505';

/** Shows up red in a flash photo, as eyes do. */
const RED_EYE = paint('#ff2a1f', { roughness: 0.3 });

interface LegOptions {
  hip?: number;
}

/** Legs caught mid-tiptoe, one foot in the air. */
function legs(group: THREE.Group, trousers: string, shoes: string, { hip = 0.86 }: LegOptions = {}) {
  group.add(
    limb(point(0.11, hip, 0), point(0.15, 0.6, 0.24), 0.075, trousers),
    limb(point(0.15, 0.6, 0.24), point(0.15, 0.27, 0.1), 0.06, trousers),
    limb(point(-0.11, hip, 0), point(-0.12, 0.46, 0.05), 0.075, trousers),
    limb(point(-0.12, 0.46, 0.05), point(-0.12, 0.13, -0.06), 0.06, trousers),
  );
  const raised = ball(0.085, shoes, 0.15, 0.2, 0.17, 0.85, 0.62, 1.55);
  raised.rotation.x = 0.5;
  const planted = ball(0.085, shoes, -0.12, 0.07, 0.02, 0.85, 0.62, 1.55);
  planted.rotation.x = 0.42;
  group.add(raised, planted);
}

/** A pair of startled eyes. */
function eyes(group: THREE.Group, y: number, z: number, gap: number, radius: number, x = 0) {
  for (const side of SIDES) {
    group.add(
      ball(radius, '#ffffff', x + side * gap, y, z),
      ball(radius * 0.5, '#0c0a0a', x + side * gap * 0.9, y, z + radius * 0.62),
      ball(radius * 0.2, RED_EYE, x + side * gap * 0.88, y, z + radius * 1.06),
    );
  }
}

function hand(group: THREE.Group, x: number, y: number, z: number) {
  group.add(ball(0.055, SKIN, x, y, z));
  for (const finger of [-1, 0, 1]) {
    group.add(
      limb(
        point(x + finger * 0.028, y + 0.03, z),
        point(x + finger * 0.045, y + 0.105, z + 0.015),
        0.014,
        SKIN,
      ),
    );
  }
}

function buildStripes(): THREE.Group {
  const group = new THREE.Group();
  legs(group, '#2b2627', '#e8e3dc');
  const jumper = new THREE.MeshStandardMaterial({
    map: canvasTexture(64, 256, (g, width, height) => {
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 2 ? '#181415' : '#f4f0ea';
        g.fillRect(0, (i * height) / 9, width, height / 9 + 1);
      }
    }),
    roughness: 0.9,
  });
  const body = solid(new THREE.CylinderGeometry(0.19, 0.23, 0.56, 36), jumper);
  body.position.set(0, 1.1, 0.03);
  body.rotation.x = 0.1;
  group.add(body, ball(0.193, jumper, 0, 1.36, 0.06, 1, 0.62, 1));

  for (const side of SIDES) {
    group.add(
      sleeve(point(side * 0.18, 1.35, 0.06), point(side * 0.385, 1.17, 0.2), 0.075, 0.066, jumper),
      ball(0.067, '#181415', side * 0.385, 1.165, 0.205),
      sleeve(point(side * 0.385, 1.17, 0.21), point(side * 0.27, 1.37, 0.42), 0.062, 0.052, jumper),
    );
    hand(group, side * 0.26, 1.41, 0.45);
  }

  const hatRoll = solid(new THREE.TorusGeometry(0.172, 0.032, 12, 40), '#3d3738');
  hatRoll.position.set(0, 1.745, 0.09);
  hatRoll.rotation.x = Math.PI / 2;
  group.add(
    ball(0.175, SKIN, 0, 1.63, 0.1),
    ball(0.04, '#cbbfb5', 0, 1.6, 0.285),
    tube(0.178, 0.176, 0.085, '#151112', 0, 1.665, 0.1),
    ball(0.185, '#2d2829', 0, 1.72, 0.09, 1, 0.8, 1),
    ball(0.05, '#e8e3dc', 0, 1.9, 0.08),
    hatRoll,
    ball(0.034, INK, 0, 1.525, 0.245, 1, 1.25, 0.5),
  );
  eyes(group, 1.665, 0.255, 0.066, 0.045);
  return group;
}

function buildBox(): THREE.Group {
  const group = new THREE.Group();
  legs(group, '#39332f', '#efeae3', { hip: 0.7 });

  const front = canvasTexture(512, 600, (g, width, height) => {
    g.fillStyle = '#a0958a';
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#cfc6ba';
    g.fillRect(width * 0.42, 0, width * 0.16, height);
    g.fillStyle = '#7d7369';
    g.fillRect(0, height * 0.5 - 2, width, 3);
    // The label is upside down, because so is the box.
    g.save();
    g.translate(width / 2, height * 0.74);
    g.rotate(Math.PI);
    g.fillStyle = '#262021';
    g.font = '900 58px Arial, sans-serif';
    g.textAlign = 'center';
    g.fillText('THIS WAY UP', 0, 60, width * 0.84);
    for (const x of [-120, 120]) {
      g.beginPath();
      g.moveTo(x, -100);
      g.lineTo(x - 50, -40);
      g.lineTo(x + 50, -40);
      g.fill();
      g.fillRect(x - 17, -44, 34, 52);
    }
    g.restore();
  });
  const card = paint('#a0958a');
  const printed = new THREE.MeshStandardMaterial({ map: front, roughness: 1 });
  const carton = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.98, 0.72), [card, card, card, card, printed, card]);
  carton.castShadow = true;
  carton.receiveShadow = true;
  carton.position.y = 1.08;
  carton.rotation.z = 0.05;
  group.add(carton, box(0.44, 0.125, 0.03, HOLE, -0.02, 1.36, 0.352));
  eyes(group, 1.36, 0.352, 0.095, 0.052, -0.02);

  for (const side of SIDES) {
    for (let finger = 0; finger < 4; finger++) {
      const x = side * (0.2 + finger * 0.045);
      group.add(limb(point(x, 0.57, 0.36), point(x, 0.66, 0.385), 0.02, SKIN));
    }
  }
  const flap = solid(
    new THREE.PlaneGeometry(0.86, 0.32),
    new THREE.MeshStandardMaterial({ color: '#b3a99d', side: THREE.DoubleSide }),
  );
  flap.position.set(-0.04, 1.65, 0.44);
  flap.rotation.x = -0.95;
  group.add(flap);
  return group;
}

function buildGhost(): THREE.Group {
  const group = new THREE.Group();
  const profile: [number, number][] = [
    [0.47, 0.26], [0.42, 0.55], [0.375, 0.85], [0.33, 1.15], [0.275, 1.36], [0.2, 1.48], [0.193, 1.56],
    [0.19, 1.67], [0.155, 1.77], [0.09, 1.825], [0.004, 1.84],
  ];
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  const drape = new THREE.LatheGeometry(curve.getPoints(50), 110);
  const positions = drape.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const angle = Math.atan2(x, z);
    // Folds start at the shoulders and deepen towards the hem.
    const looseness = clamp((1.4 - y) / 1.1, 0, 1);
    const fold = 0.045 * Math.sin(angle * 9 + y * 2) + 0.028 * Math.sin(angle * 5 + 1.3);
    const radius = Math.hypot(x, z) + looseness * fold;
    const hem = looseness * looseness * 0.05 * Math.sin(angle * 4);
    positions.setXYZ(i, Math.sin(angle) * radius, y + hem, Math.cos(angle) * radius);
  }
  drape.computeVertexNormals();
  const sheet = paint('#f7f4ee', { side: THREE.DoubleSide, roughness: 1 });
  group.add(solid(drape, sheet), ball(0.032, HOLE, 0, 1.565, 0.19, 1, 1.3, 0.5));

  for (const side of SIDES) {
    group.add(
      sleeve(point(side * 0.1, 1.36, 0.02), point(side * 0.46, 1.53, 0.3), 0.15, 0.07, sheet),
      ball(0.074, sheet, side * 0.465, 1.532, 0.305, 1, 1.15, 1),
      ball(0.2, sheet, side * 0.3, 1.3, 0.15, 0.95, 1.12, 0.42),
      ball(0.1, sheet, side * 0.42, 1.38, 0.27, 0.75, 1.5, 0.45),
      ball(0.042, HOLE, side * 0.072, 1.67, 0.175, 0.95, 1.35, 0.6),
      ball(0.1, '#2a2526', side * 0.15, 0.085, 0.3, 0.95, 0.72, 1.7),
      box(0.17, 0.035, 0.32, '#f2eee8', side * 0.15, 0.03, 0.31),
      tube(0.055, 0.06, 0.2, '#efeae3', side * 0.15, 0.2, 0.18),
    );
  }
  return group;
}

function buildPlant(): THREE.Group {
  const group = new THREE.Group();
  const shirt = '#4b4546';
  legs(group, '#2f2a2b', '#d9d3cb');
  group.add(
    limb(point(0, 0.92, -0.04), point(0, 1.36, -0.02), 0.19, shirt),
    ball(0.165, '#cfc4ba', 0, 1.6, 0.02),
    tube(0.29, 0.2, 0.36, '#a99c90', 0, 1.03, 0.3),
    tube(0.315, 0.3, 0.075, '#bcafa2', 0, 1.22, 0.3),
    tube(0.27, 0.27, 0.02, '#1d1817', 0, 1.25, 0.3),
  );
  for (const side of SIDES) {
    group.add(
      limb(point(side * 0.2, 1.34, 0), point(side * 0.42, 1.1, 0.12), 0.06, shirt),
      limb(point(side * 0.42, 1.1, 0.12), point(side * 0.3, 0.97, 0.36), 0.052, shirt),
    );
    hand(group, side * 0.285, 0.95, 0.42);
  }

  const LEAVES = 44;
  const GOLDEN_ANGLE = 2.399;
  const greens = ['#3f443f', '#5c625b', '#2c302c', '#7a8178'];
  const leafShape = new THREE.SphereGeometry(1, 18, 12);
  for (let i = 0; i < LEAVES; i++) {
    const turn = i * GOLDEN_ANGLE;
    const spread = (i % 13) / 13;
    const lean = lerp(0.25, 1.25, spread);
    const direction = point(
      Math.cos(turn) * Math.sin(lean),
      Math.cos(lean),
      Math.sin(turn) * Math.sin(lean) * 0.7,
    );
    const hidesFace = direction.z > -0.2 && Math.abs(direction.x) < 0.56 && direction.y < 0.96;
    if (hidesFace) continue;
    const leaf = solid(leafShape, greens[i % greens.length]);
    leaf.scale.set(0.085 + 0.02 * (i % 3), 0.24 + 0.05 * (i % 2), 0.014);
    leaf.position.set(0, 1.27, 0.2).addScaledVector(direction, lerp(0.6, 0.32, spread));
    leaf.quaternion.setFromUnitVectors(point(0, 1, 0), direction);
    leaf.rotateY(turn * 1.7);
    group.add(leaf);
  }
  eyes(group, 1.6, 0.19, 0.08, 0.062);
  group.add(ball(0.034, INK, 0, 1.475, 0.17, 1, 1.3, 0.5));
  return group;
}

/** Two children in one coat. The second pair of eyes is at button height. */
function buildCoat(): THREE.Group {
  const group = new THREE.Group();
  const cloth = '#6b635b';
  const lapel = '#8d847a';
  const felt = '#2b2526';
  const button = '#e9e3da';

  group.add(tube(0.23, 0.43, 1.36, cloth, 0, 1.02, 0), ball(0.235, cloth, 0, 1.68, 0, 1.12, 0.55, 0.95));
  for (const side of SIDES) {
    const flap = box(0.12, 0.5, 0.02, lapel, side * 0.085, 1.5, 0.25);
    flap.rotation.set(-0.12, side * 0.2, side * -0.3);
    const moustache = ball(0.05, '#1a1415', side * 0.052, 1.868, 0.155, 1.35, 0.5, 0.5);
    moustache.rotation.z = side * -0.3;
    group.add(
      limb(point(side * 0.12, 0.5, 0), point(side * 0.13, 0.14, 0.02), 0.062, '#e4dcd2'),
      ball(0.09, '#221d1e', side * 0.14, 0.07, 0.1, 0.9, 0.72, 1.5),
      flap,
      limb(point(side * 0.24, 1.66, 0), point(side * 0.47, 1.28, 0.13), 0.075, cloth),
      limb(point(side * 0.47, 1.28, 0.13), point(side * 0.4, 0.93, 0.36), 0.07, cloth),
      ball(0.05, SKIN, side * 0.385, 0.86, 0.41),
      moustache,
    );
  }
  group.add(
    tube(0.335, 0.35, 0.07, '#2f2a27', 0, 1.1, 0),
    box(0.09, 0.09, 0.03, button, 0.05, 1.1, 0.345),
    ball(0.022, button, 0.13, 1.36, 0.3),
    ball(0.022, button, 0.13, 0.88, 0.355),
    ball(0.022, button, 0.13, 0.46, 0.41),
    box(0.25, 0.105, 0.05, HOLE, -0.02, 0.83, 0.375),
    tube(0.17, 0.2, 0.14, lapel, 0, 1.8, -0.01, true),
    ball(0.155, SKIN, 0, 1.95, 0.02),
    ball(0.036, '#cbbfb5', 0, 1.92, 0.18),
    tube(0.3, 0.3, 0.022, felt, 0, 2.045, 0.01),
    tube(0.15, 0.175, 0.16, felt, 0, 2.13, 0.01),
    tube(0.178, 0.18, 0.04, '#efeae3', 0, 2.07, 0.01),
  );
  eyes(group, 0.83, 0.375, 0.058, 0.038, -0.02);
  eyes(group, 1.975, 0.14, 0.056, 0.037);
  return group;
}

function buildCloud(): THREE.Group {
  const group = new THREE.Group();
  const white = '#fbf9f5';
  const tights = '#231e1f';
  const glove = '#f2eee8';
  legs(group, tights, glove, { hip: 0.9 });

  const puffs: [x: number, y: number, z: number, radius: number][] = [
    [-0.44, 1.12, 0, 0.23], [-0.17, 1.5, -0.02, 0.33], [0.2, 1.42, -0.02, 0.27], [0.47, 1.14, -0.01, 0.2],
    [0, 1.2, 0.08, 0.36], [-0.3, 1.22, 0.02, 0.27], [0.33, 1.2, 0.02, 0.25],
  ];
  for (const [x, y, z, radius] of puffs) group.add(ball(radius, white, x, y, z));
  group.add(ball(0.4, white, 0, 1.05, 0.02, 1.5, 0.5, 0.78));

  for (const side of SIDES) {
    group.add(
      limb(point(side * 0.56, 1.2, 0), point(side * 0.76, 1.42, 0.08), 0.034, tights),
      limb(point(side * 0.76, 1.42, 0.08), point(side * 0.68, 1.72, 0.14), 0.034, tights),
      ball(0.078, glove, side * 0.67, 1.78, 0.15, 1, 1.15, 0.8),
      ball(0.045, '#cfc7c0', side * 0.23, 1.17, 0.375, 1.1, 0.65, 0.3),
    );
    for (const finger of [-1, 0, 1]) {
      group.add(
        limb(
          point(side * 0.67 + finger * 0.04, 1.82, 0.15),
          point(side * 0.67 + finger * 0.065, 1.9, 0.16),
          0.021,
          glove,
        ),
      );
    }
  }
  eyes(group, 1.3, 0.4, 0.105, 0.066);
  group.add(ball(0.048, INK, 0, 1.15, 0.425, 1, 1.25, 0.5));
  return group;
}

export const INTRUDERS: Record<IntruderId, IntruderKind> = {
  stripes: { name: 'The classic', steps: 'soft', height: 1.85, build: buildStripes },
  box: { name: 'Just a box', steps: 'cardboard', height: 1.85, build: buildBox },
  ghost: { name: 'A real ghost', steps: 'squeaky', height: 1.85, build: buildGhost },
  plant: { name: 'Office plant', steps: 'leafy', height: 1.85, build: buildPlant },
  coat: { name: 'One tall adult', steps: 'double', height: 2.2, build: buildCoat },
  cloud: { name: 'Weather event', steps: 'puffy', height: 1.85, build: buildCloud },
};

export const INTRUDER_IDS = Object.keys(INTRUDERS) as IntruderId[];

export function buildCat(): THREE.Group {
  const group = new THREE.Group();
  const fur = '#2a2526';
  const white = '#f2eee8';
  group.add(
    ball(0.14, fur, 0, 0.2, -0.04, 1, 1.35, 1.15),
    ball(0.105, fur, 0, 0.44, 0.06),
    ball(0.07, white, 0, 0.25, 0.09, 0.9, 1.3, 0.6),
    limb(point(0, 0.08, -0.17), point(0.12, 0.3, -0.27), 0.022, fur),
    limb(point(0.12, 0.3, -0.27), point(0.06, 0.5, -0.25), 0.02, fur),
    ball(0.02, '#f3efe8', 0, 0.335, 0.14),
  );
  for (const side of SIDES) {
    const ear = solid(new THREE.ConeGeometry(0.042, 0.085, 4), fur);
    ear.position.set(side * 0.06, 0.545, 0.05);
    ear.rotation.z = side * -0.18;
    group.add(
      ear,
      ball(0.03, white, side * 0.055, 0.05, 0.13, 1, 0.7, 1.5),
      ball(0.023, '#ffffff', side * 0.04, 0.455, 0.145),
      ball(0.011, RED_EYE, side * 0.04, 0.455, 0.165),
    );
  }
  return group;
}
