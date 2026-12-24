import * as THREE from 'three';
import { DEG, TAU, lerp, wrapAngle } from './maths';
import { around, ball, box, canvasTexture, paint, point, solid, tube } from './shapes';

export interface Arena {
  /** Everything that is only drawn while the flash is lit. */
  hall: THREE.Group;
  /** The exit signs, their glow and the trophy, which are there in the dark too. */
  alwaysThere: THREE.Group;
  /** Turned towards the camera so that it always reads as a star. */
  star: THREE.Object3D;
  trophyMetal: THREE.MeshStandardMaterial;
}

const FLOOR_RADIUS = 15.4;
const ROPE_RADIUS = 3.1;
const DOOR_BEARINGS = [24, 112, 205, 297].map((degrees) => wrapAngle(degrees * DEG));

export function buildArena(renderer: THREE.WebGLRenderer): Arena {
  const hall = new THREE.Group();
  hall.visible = false;
  hall.add(floor(), wall(), ...seats(), ...ropes(), ...banners());

  const alwaysThere = new THREE.Group();
  for (const bearing of DOOR_BEARINGS) {
    hall.add(doorway(bearing));
    alwaysThere.add(exitSign(bearing));
  }
  const trophyMetal = polishedMetal(renderer);
  const { trophy, star } = buildTrophy(trophyMetal);
  alwaysThere.add(trophy);
  return { hall, alwaysThere, star, trophyMetal };
}

function floor(): THREE.Mesh {
  const boards = canvasTexture(1024, 1024, (g, size) => {
    const centre = size / 2;
    const board = centre / 33;
    g.fillStyle = '#6d6866';
    g.fillRect(0, 0, size, size);
    g.lineWidth = board;
    for (let ring = 0; ring < 34; ring++) {
      g.strokeStyle = ring % 2 ? '#575250' : '#7b7573';
      g.beginPath();
      g.arc(centre, centre, (ring + 0.5) * board, 0, TAU);
      g.stroke();
    }
    g.strokeStyle = '#3b3736';
    g.lineWidth = 2;
    for (let ring = 1; ring < 34; ring++) {
      const radius = ring * board;
      g.beginPath();
      g.arc(centre, centre, radius, 0, TAU);
      g.stroke();
      const joints = 6 + ring * 2;
      for (let joint = 0; joint < joints; joint++) {
        const angle = ((joint + (ring % 2) / 2) / joints) * TAU;
        g.beginPath();
        g.moveTo(centre + Math.cos(angle) * radius, centre + Math.sin(angle) * radius);
        g.lineTo(
          centre + Math.cos(angle) * (radius + board),
          centre + Math.sin(angle) * (radius + board),
        );
        g.stroke();
      }
    }
    g.strokeStyle = '#d8d4cf';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(centre, centre, centre * 0.3, 0, TAU);
    g.stroke();
  });
  const mesh = solid(
    new THREE.CircleGeometry(FLOOR_RADIUS, 96),
    new THREE.MeshStandardMaterial({ map: boards, roughness: 0.55 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = false;
  return mesh;
}

function wall(): THREE.Mesh {
  const mesh = solid(
    new THREE.CylinderGeometry(24, 24, 12, 90, 1, true),
    new THREE.MeshStandardMaterial({ color: '#393432', side: THREE.BackSide, roughness: 1 }),
  );
  mesh.position.y = 5;
  mesh.castShadow = false;
  return mesh;
}

/** Seven rising rows of folded seats, with gaps in front of the doors. */
function seats(): THREE.Object3D[] {
  const ROWS = 7;
  const MAX_SEATS = 1200;
  const backs = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.5, 0.62, 0.08),
    paint('#8d8784'),
    MAX_SEATS,
  );
  const pans = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.46, 0.42, 0.09),
    paint('#6b6562'),
    MAX_SEATS,
  );
  const steps: THREE.Mesh[] = [];
  const placer = new THREE.Object3D();
  let count = 0;

  const place = (mesh: THREE.InstancedMesh, position: THREE.Vector3, bearing: number, tilt: number) => {
    placer.position.copy(position);
    placer.rotation.set(0, -bearing, 0);
    placer.rotateX(tilt);
    placer.updateMatrix();
    mesh.setMatrixAt(count, placer.matrix);
  };

  for (let row = 0; row < ROWS; row++) {
    const radius = 16.1 + row * 1.08;
    const height = 0.35 + row * 0.52;

    const riser = solid(
      new THREE.CylinderGeometry(radius - 0.42, radius - 0.42, 0.56, 110, 1, true),
      new THREE.MeshStandardMaterial({ color: '#5a5452', side: THREE.BackSide }),
    );
    riser.position.y = height - 0.28;
    riser.castShadow = false;
    const tread = solid(new THREE.RingGeometry(radius - 0.42, radius + 0.68, 110), '#4c4745');
    tread.rotation.x = -Math.PI / 2;
    tread.position.y = height;
    tread.castShadow = false;
    steps.push(riser, tread);

    const seatsInRow = Math.floor((TAU * radius) / 0.64);
    for (let seat = 0; seat < seatsInRow; seat++) {
      const bearing = wrapAngle((seat / seatsInRow) * TAU);
      const inDoorway = DOOR_BEARINGS.some((door) => Math.abs(wrapAngle(bearing - door)) * radius < 1.75);
      if (inDoorway) continue;
      place(backs, around(bearing, radius + 0.26, height + 0.62), bearing, -0.16);
      place(pans, around(bearing, radius + 0.12, height + 0.52), bearing, -0.34);
      count++;
    }
  }
  for (const mesh of [backs, pans]) {
    mesh.count = count;
    mesh.receiveShadow = true;
  }
  return [...steps, backs, pans];
}

function doorway(bearing: number): THREE.Group {
  const group = facing(bearing, 15.7);
  group.add(box(3.3, 3.5, 0.5, '#77716e', 0, 1.75, -0.32), box(2.1, 2.45, 0.1, '#050404', 0, 1.22, -0.05));
  return group;
}

const facing = (bearing: number, distance: number): THREE.Group => {
  const group = new THREE.Group();
  group.position.copy(around(bearing, distance));
  group.rotation.y = -bearing;
  return group;
};

let signTexture: THREE.Texture | undefined;
let glowTexture: THREE.Texture | undefined;

function exitSign(bearing: number): THREE.Group {
  signTexture ??= canvasTexture(520, 200, (g, width, height) => {
    g.fillStyle = '#1a0302';
    g.fillRect(0, 0, width, height);
    g.strokeStyle = '#5a0d08';
    g.lineWidth = 10;
    g.strokeRect(5, 5, width - 10, height - 10);
    g.fillStyle = '#ff3a2c';
    g.font = '900 164px "Arial Narrow", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('EXIT', width / 2, height / 2 + 10, width - 70);
  });
  glowTexture ??= canvasTexture(256, 256, (g, size) => {
    const centre = size / 2;
    const glow = g.createRadialGradient(centre, centre, 0, centre, centre, centre);
    glow.addColorStop(0, 'rgba(255, 50, 34, .85)');
    glow.addColorStop(0.3, 'rgba(255, 40, 26, .26)');
    glow.addColorStop(1, 'rgba(255, 30, 20, 0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, size, size);
  });
  const glowPatch = (width: number, height: number, opacity: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        map: glowTexture,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.58),
    new THREE.MeshBasicMaterial({ map: signTexture, toneMapped: false }),
  );
  sign.position.set(0, 2.95, 0.02);
  const halo = glowPatch(6.4, 4.2, 0.42);
  halo.position.set(0, 2.95, 0.1);
  const onTheFloor = glowPatch(4.6, 8, 0.3);
  onTheFloor.rotation.x = -Math.PI / 2;
  onTheFloor.position.set(0, 0.02, 3);

  const group = facing(bearing, 15.7);
  group.add(sign, halo, onTheFloor);
  return group;
}

/** The posts and ropes round the trophy. */
function ropes(): THREE.Mesh[] {
  const POSTS = 12;
  const parts: THREE.Mesh[] = [];
  for (let i = 0; i < POSTS; i++) {
    const post = around(((i + 0.5) / POSTS) * TAU, ROPE_RADIUS);
    const next = around(((i + 1.5) / POSTS) * TAU, ROPE_RADIUS);
    parts.push(
      tube(0.024, 0.024, 0.94, '#cfcac4', post.x, 0.47, post.z),
      tube(0.15, 0.17, 0.04, '#cfcac4', post.x, 0.02, post.z),
      ball(0.045, '#efebe5', post.x, 0.96, post.z),
    );
    const sag = [0, 0.2, 0.5, 0.8, 1].map((t) =>
      point(lerp(post.x, next.x, t), 0.86 - 0.806 * t * (1 - t), lerp(post.z, next.z, t)),
    );
    parts.push(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sag), 18, 0.02, 8), '#57504e'));
  }
  return parts;
}

/** Cloths hanging over the seats: a star, three chevrons and a ring, in turn. */
function banners(): THREE.Mesh[] {
  const COUNT = 14;
  const marks: ((g: CanvasRenderingContext2D) => void)[] = [
    (g) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 ? 38 : 92;
        const angle = (i / 10) * TAU;
        g.lineTo(128 + Math.sin(angle) * radius, 300 - Math.cos(angle) * radius);
      }
      g.fill();
    },
    (g) => {
      for (let i = 0; i < 3; i++) {
        const y = 250 + i * 70;
        g.beginPath();
        g.moveTo(48, y);
        g.lineTo(128, y - 60);
        g.lineTo(208, y);
        g.lineTo(208, y + 36);
        g.lineTo(128, y - 24);
        g.lineTo(48, y + 36);
        g.fill();
      }
    },
    (g) => {
      g.beginPath();
      g.arc(128, 300, 84, 0, TAU);
      g.moveTo(174, 300);
      g.arc(128, 300, 46, 0, TAU, true);
      g.fill();
    },
  ];
  const cloths = ['#8b8480', '#3b3635', '#6a6461'].map(
    (colour, i) =>
      new THREE.MeshStandardMaterial({
        map: canvasTexture(256, 512, (g, width, height) => {
          g.fillStyle = colour;
          g.fillRect(0, 0, width, height);
          g.fillStyle = '#ece7e0';
          marks[i](g);
        }),
        side: THREE.DoubleSide,
        roughness: 1,
      }),
  );
  return Array.from({ length: COUNT }, (_, i) => {
    const bearing = ((i + 0.5) / COUNT) * TAU;
    const banner = solid(new THREE.PlaneGeometry(2.1, 4.2), cloths[i % cloths.length]);
    banner.position.copy(around(bearing, 18.4, 6.9));
    banner.rotation.y = -bearing;
    banner.castShadow = false;
    return banner;
  });
}

/** Silver that reflects a few bright windows. It has no light of its own until the flash turns it up. */
function polishedMetal(renderer: THREE.WebGLRenderer): THREE.MeshStandardMaterial {
  const room = canvasTexture(512, 256, (g, width, height) => {
    const shade = g.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, '#1a1718');
    shade.addColorStop(0.5, '#5b5654');
    shade.addColorStop(0.52, '#0d0b0b');
    shade.addColorStop(1, '#332f2e');
    g.fillStyle = shade;
    g.fillRect(0, 0, width, height);
    g.fillStyle = '#fff';
    g.fillRect(20, 40, 34, 70);
    g.fillRect(150, 22, 60, 44);
    g.fillRect(262, 54, 26, 62);
    g.fillRect(372, 30, 70, 40);
    g.fillRect(470, 60, 22, 60);
  });
  room.mapping = THREE.EquirectangularReflectionMapping;
  return new THREE.MeshStandardMaterial({
    color: '#e9e4dc',
    metalness: 1,
    roughness: 0.2,
    side: THREE.DoubleSide,
    envMap: new THREE.PMREMGenerator(renderer).fromEquirectangular(room).texture,
    envMapIntensity: 0,
  });
}

function buildTrophy(metal: THREE.MeshStandardMaterial): { trophy: THREE.Group; star: THREE.Mesh } {
  const trophy = new THREE.Group();
  const turned = (profile: [number, number][]) =>
    solid(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 52), metal);

  const cup = turned([
    [0.001, 0], [0.12, 0], [0.12, 0.025], [0.05, 0.055], [0.03, 0.12], [0.055, 0.155], [0.034, 0.18],
    [0.075, 0.215], [0.118, 0.285], [0.138, 0.37], [0.15, 0.385], [0.15, 0.4], [0.128, 0.405],
  ]);
  const lid = turned([
    [0.135, 0.4], [0.128, 0.42], [0.1, 0.45], [0.055, 0.475], [0.022, 0.49], [0.016, 0.52], [0.03, 0.535],
    [0.001, 0.55],
  ]);
  trophy.add(cup, lid);

  for (const side of [-1, 1]) {
    const handle = new THREE.CatmullRomCurve3([
      point(side * 0.132, 0.36, 0),
      point(side * 0.2, 0.41, 0),
      point(side * 0.245, 0.36, 0),
      point(side * 0.21, 0.27, 0),
      point(side * 0.15, 0.235, 0),
      point(side * 0.1, 0.255, 0),
    ]);
    trophy.add(solid(new THREE.TubeGeometry(handle, 30, 0.0125, 10), metal));
  }

  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? 0.03 : 0.072;
    const angle = (i / 10) * TAU;
    const x = Math.sin(angle) * radius;
    const y = Math.cos(angle) * radius;
    if (i === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: 0.016,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -0.008);
  const star = solid(geometry, '#bdb5aa');
  star.position.y = 0.612;
  star.scale.setScalar(1.12);

  const plinth = tube(0.16, 0.185, 0.9, '#2c2726', 0, -0.45, 0);
  trophy.add(star, plinth);
  trophy.position.y = 0.565;
  trophy.scale.setScalar(0.98);
  return { trophy, star };
}
