import * as THREE from 'three';

type Paint = string | THREE.Material;

const paints = new Map<string, THREE.MeshStandardMaterial>();

/** A matt material. The same colour and options always give back the same material. */
export function paint(
  colour: string,
  options: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial {
  const key = colour + JSON.stringify(options);
  let material = paints.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, ...options });
    paints.set(key, material);
  }
  return material;
}

export const point = (x: number, y: number, z: number): THREE.Vector3 =>
  new THREE.Vector3(x, y, z);

/** A place in the arena, given as a direction and a distance from the trophy. */
export const around = (bearing: number, distance: number, height = 0): THREE.Vector3 =>
  point(Math.sin(bearing) * distance, height, -Math.cos(bearing) * distance);

export function canvasTexture(
  width: number,
  height: number,
  draw: (g: CanvasRenderingContext2D, width: number, height: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.anisotropy = 8;
  return texture;
}

export function solid(geometry: THREE.BufferGeometry, surface: Paint): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, typeof surface === 'string' ? paint(surface) : surface);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function ball(
  radius: number,
  surface: Paint,
  x: number,
  y: number,
  z: number,
  scaleX = 1,
  scaleY = 1,
  scaleZ = 1,
): THREE.Mesh {
  const mesh = solid(new THREE.SphereGeometry(radius, 30, 22), surface);
  mesh.position.set(x, y, z);
  mesh.scale.set(scaleX, scaleY, scaleZ);
  return mesh;
}

export function tube(
  topRadius: number,
  bottomRadius: number,
  height: number,
  surface: Paint,
  x: number,
  y: number,
  z: number,
  openEnded = false,
): THREE.Mesh {
  const geometry = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 36, 1, openEnded);
  const mesh = solid(geometry, surface);
  mesh.position.set(x, y, z);
  return mesh;
}

export function box(
  width: number,
  height: number,
  depth: number,
  surface: Paint,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = solid(new THREE.BoxGeometry(width, height, depth), surface);
  mesh.position.set(x, y, z);
  return mesh;
}

/** Stretches an upright shape so that it runs from one point to another. */
function span(
  from: THREE.Vector3,
  to: THREE.Vector3,
  surface: Paint,
  makeGeometry: (length: number) => THREE.BufferGeometry,
): THREE.Mesh {
  const direction = to.clone().sub(from);
  const mesh = solid(makeGeometry(direction.length()), surface);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(point(0, 1, 0), direction.normalize());
  return mesh;
}

/** A round-ended arm, leg or finger. */
export const limb = (
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  surface: Paint,
): THREE.Mesh =>
  span(from, to, surface, (length) => new THREE.CapsuleGeometry(radius, length, 6, 14));

/** A tapered sleeve. Unlike a limb, it carries a pattern evenly along its length. */
export const sleeve = (
  from: THREE.Vector3,
  to: THREE.Vector3,
  fromRadius: number,
  toRadius: number,
  surface: Paint,
): THREE.Mesh =>
  span(from, to, surface, (length) => new THREE.CylinderGeometry(toRadius, fromRadius, length, 24));
