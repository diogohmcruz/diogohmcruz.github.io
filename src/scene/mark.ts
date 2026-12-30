import {
  AdditiveBlending,
  BoxGeometry,
  DataTexture,
  DoubleSide,
  Group,
  Mesh,
  NearestFilter,
  Plane,
  Quaternion,
  RedFormat,
  ShaderMaterial,
  Vector3,
  type BufferGeometry,
} from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

/**
 * The DC mark is one solid cube, cut so that its left face is a "D" and its right face is a "C".
 * The front edge belongs to both letters: it is the round side of the D and the back of the C.
 *
 * Two plates (top and bottom) and two posts (front and left) make the solid. Seen from the left, they
 * close a ring: the D. Seen from the right, the ring is open: the C. The two ends of the front edge are
 * cut, which gives both letters their round corners.
 */
const CELL = 0.4; // the cube has a half side of 1, so each face has 5 x 5 cells
const INNER = 1 - CELL;
const CUT = 0.5; // length of the cut on the edges, at each end of the front edge
const FILL = 0.265; // the same cut on the inside of the letters: it keeps the line width

const CUTS = [
  new Plane(new Vector3(-1, -1, -1), 3 - CUT), // top front corner
  new Plane(new Vector3(-1, 1, -1), 3 - CUT), // bottom front corner
];

/** A convex solid from its corner points, without the part outside of the two cuts. */
function solid(corners: Vector3[], cuts = CUTS): BufferGeometry {
  let points = corners;
  for (const plane of cuts) {
    const side = points.map((p) => plane.distanceToPoint(p));
    const next = points.filter((_, i) => side[i] >= -1e-6);
    // New points where a line between a kept point and a cut point meets the plane. The hull removes the extra ones.
    points.forEach((a, i) =>
      points.forEach((b, j) => {
        if (side[i] > 1e-6 && side[j] < -1e-6) next.push(a.clone().lerp(b, side[i] / (side[i] - side[j])));
      }),
    );
    points = next;
  }
  return new ConvexGeometry(points);
}

const box = ([x0, x1]: number[], [y0, y1]: number[], [z0, z1]: number[]) =>
  [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => new Vector3(x, y, z))));

/** The inside corner of a letter, for the D (along z) and for the C (along x). */
const wedges = (up: 1 | -1) => {
  const y = up * INNER;
  const low = up * (INNER - FILL);
  const across = [INNER - FILL, INNER];
  return [
    [INNER, 1].flatMap((z) => [new Vector3(across[0], y, z), new Vector3(across[1], y, z), new Vector3(across[1], low, z)]),
    [INNER, 1].flatMap((x) => [new Vector3(x, y, across[0]), new Vector3(x, y, across[1]), new Vector3(x, low, across[1])]),
  ];
};

interface Face {
  out: Vector3;
  right: Vector3;
  down: Vector3;
}
const LEFT: Face = { out: new Vector3(0, 0, 1), right: new Vector3(1, 0, 0), down: new Vector3(0, -1, 0) };
const RIGHT: Face = { out: new Vector3(1, 0, 0), right: new Vector3(0, 0, -1), down: new Vector3(0, -1, 0) };
const TOP: Face = { out: new Vector3(0, 1, 0), right: new Vector3(1, 0, 0), down: new Vector3(0, 0, 1) };

type Stop = { face: Face; column: number; row: number };
const line = (face: Face, ...cells: string[]): Stop[] =>
  cells.flatMap((cell) => [...cell.matchAll(/(\d)(\d)/g)].map(([, c, r]) => ({ face, column: +c, row: +r })));

/**
 * The way of the small cube. It lands on the top front corner and goes down the front edge, which both letters
 * share. It draws the bottom of the C, jumps over the opening, draws the top of the C, and goes round the D.
 */
const PATH: Stop[] = [
  ...line(TOP, '44'),
  ...line(RIGHT, '00 01 02 03 04', '14 24 34 44', '40 30 20 10 00'),
  ...line(LEFT, '40 30 20 10 00', '01 02 03 04', '14 24 34 44'),
];
const centre = ({ face, column, row }: Stop, height = CELL / 2) =>
  new Vector3()
    .addScaledVector(face.out, 1 + height)
    .addScaledVector(face.right, (column - 2) * CELL)
    .addScaledVector(face.down, (row - 2) * CELL);
/** Length of each step: a roll, a turn round an edge of the large cube, or the jump. */
const STEPS = PATH.map((stop, i): number => {
  const before = PATH[i - 1];
  if (!before) return 0;
  if (before.face !== stop.face) return 1.7;
  return Math.abs(before.column - stop.column) + Math.abs(before.row - stop.row) > 1 ? 2.8 : 1;
});
const TOTAL = STEPS.reduce((a, b) => a + b, 0);

/** Time limits of the boot, in ms. */
export const FALL = 420;
export const ROLL = 2300;
export const LEAP = 620;
export const SLAM = 150;
/** The moment when the mark is complete. */
export const COMPLETE = FALL + ROLL + LEAP + SLAM;

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

const COMMON = /* glsl */ `
  // White from above, clear violet on the left, deep violet on the right, as in a studio.
  vec3 paint(vec3 n, vec3 at) {
    float top = max(n.y, 0.0);
    float left = max(dot(n, normalize(vec3(-0.75, 0.05, 0.65))), 0.0);
    float right = max(dot(n, normalize(vec3(0.8, 0.0, 0.6))), 0.0);
    vec3 c = vec3(0.10, 0.08, 0.22);
    c += vec3(0.60, 0.56, 0.80) * pow(top, 1.4) * (0.78 + 0.22 * at.y);
    c += vec3(0.36, 0.33, 0.70) * left * (0.80 + 0.26 * at.y);
    c += vec3(0.22, 0.17, 0.50) * right * (0.90 - 0.22 * at.x);
    return c;
  }`;

export function createMark() {
  const group = new Group();

  // One value for each cell of the two faces: 0 is empty, 1 is a new tile, and it goes down to 0.5 with age.
  const cells = new Uint8Array(5 * 10);
  const map = new DataTexture(cells, 5, 10, RedFormat);
  map.unpackAlignment = 1;
  map.minFilter = map.magFilter = NearestFilter;
  map.needsUpdate = true;

  const uniforms = {
    cells: { value: map },
    wave: { value: 0 }, // radius of the solid part, from the top centre
    fade: { value: 1 },
  };
  const body = new ShaderMaterial({
    transparent: true,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vWorld;
      void main() {
        vP = position;
        vN = normal;
        vWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D cells;
      uniform float wave;
      uniform float fade;
      varying vec3 vP;
      varying vec3 vN;
      varying vec3 vWorld;
      ${COMMON}
      void main() {
        bool left = vN.z > 0.99 && vP.z > 0.999;
        bool right = vN.x > 0.99 && vP.x > 0.999;
        vec2 at = left ? vec2(vP.x, -vP.y) : vec2(-vP.z, -vP.y);
        vec2 cell = clamp(floor((at + 1.0) / ${CELL.toFixed(1)}), 0.0, 4.0);
        float tile = (left || right) ? texture2D(cells, (cell + vec2(0.5, right ? 5.5 : 0.5)) / vec2(5.0, 10.0)).r : 0.0;

        float reach = distance(vP, vec3(0.0, 1.0, 0.0));
        bool made = reach < wave;
        if (tile < 0.1 && !made) discard;

        vec3 c = paint(vWorld, vP);
        // Inside faces get little light, so the letters stay clear.
        float shell = max(abs(vP.x), max(abs(vP.y), abs(vP.z)));
        bool cut = abs(vN.x) > 0.4 && abs(vN.y) > 0.4 && abs(vN.z) > 0.4;
        if (shell < 0.999 && !cut) c *= 0.34;
        if (cut) c = c * 1.15 + vec3(0.10, 0.09, 0.14);
        // Thin lines between the cells of the outer faces.
        vec3 g = abs(fract((vP + 1.0) / ${CELL.toFixed(1)} + 0.5) - 0.5) * ${CELL.toFixed(1)};
        vec3 n = abs(vN);
        float gap = min(n.x > 0.9 ? 1.0 : g.x, min(n.y > 0.9 ? 1.0 : g.y, n.z > 0.9 ? 1.0 : g.z));
        if (!cut && shell > 0.999) c *= mix(0.62, 1.0, smoothstep(0.004, 0.016, gap));

        c += vec3(0.50, 0.46, 0.62) * max(0.0, (tile - 0.5) * 2.0);
        c += vec3(0.75, 0.72, 0.95) * smoothstep(0.35, 0.0, wave - reach) * step(reach, wave) * step(wave, 3.4);
        gl_FragColor = vec4(c, fade);
      }`,
  });
  const parts = [
    solid(box([-1, 1], [INNER, 1], [-1, 1])),
    solid(box([-1, 1], [-1, -INNER], [-1, 1])),
    solid(box([-1, -INNER], [-INNER, INNER], [INNER, 1])),
    solid(box([INNER, 1], [-INNER, INNER], [INNER, 1])),
    ...[...wedges(1), ...wedges(-1)].map((points) => solid(points)),
  ];
  parts.forEach((part) => group.add(new Mesh(part, body)));

  // The small cube. In the last jump it becomes the top plate.
  const cubelet = new Mesh(
    new BoxGeometry(CELL, CELL, CELL),
    new ShaderMaterial({
      transparent: true,
      uniforms: { fade: uniforms.fade, glow: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        varying vec3 vP;
        void main() {
          vWorld = normalize(mat3(modelMatrix) * normal);
          vP = position / ${CELL.toFixed(1)} * 2.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float fade;
        uniform float glow;
        varying vec3 vWorld;
        varying vec3 vP;
        ${COMMON}
        void main() {
          vec3 e = 1.0 - abs(vP);
          float rim = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z)));
          vec3 c = paint(vWorld, vP * 0.4) * 1.18 + vec3(0.05, 0.04, 0.09);
          c += vec3(0.30, 0.28, 0.36) * (1.0 - smoothstep(0.02, 0.10, rim)) + glow * vec3(0.4, 0.38, 0.5);
          gl_FragColor = vec4(c, fade);
        }`,
    }),
  );
  group.add(cubelet);

  // The large cube that shows for a moment when the small one lands: pale glass faces, and all its edges.
  const ghostFade = { value: 0 };
  const ghost = new Mesh(
    new BoxGeometry(2, 2, 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { fade: ghostFade, reach: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vP;
        varying vec3 vN;
        void main() {
          vP = position;
          vN = normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float fade;
        uniform float reach;
        varying vec3 vP;
        varying vec3 vN;
        void main() {
          vec3 e = 1.0 - abs(vP);
          vec3 n = abs(vN);
          float edge = min(n.x > 0.5 ? 9.0 : e.x, min(n.y > 0.5 ? 9.0 : e.y, n.z > 0.5 ? 9.0 : e.z));
          float width = fwidth(edge);
          float lines = 1.0 - smoothstep(0.008 + width * 0.4, 0.008 + width * 1.6, edge);
          float soft = exp(-edge * 7.0) * 0.16;
          // Each face has its own grey. The faces at the back are visible through those in front.
          float face = dot(vN, vec3(0.05, 0.17, 0.12)) + 0.10;
          face *= gl_FrontFacing ? 1.0 : 0.55;
          float gone = distance(vP, vec3(1.0));
          float front = smoothstep(0.7, 0.0, abs(gone - reach)) * 0.5;
          vec3 c = vec3(0.80, 0.80, 0.94) * (lines * (gl_FrontFacing ? 0.85 : 0.30) + soft + face + front * (soft + face + lines));
          gl_FragColor = vec4(c * fade * step(gone, reach), 1.0);
        }`,
    }),
  );
  ghost.renderOrder = -1;
  group.add(ghost);

  const turn = new Quaternion();
  const none = new Quaternion();
  const start = centre(PATH[0]);
  const end = centre(PATH[PATH.length - 1]);

  /** Put the small cube at a place on its way, from 0 to 1. The result is the number of finished stops. */
  function roll(progress: number) {
    let left = progress * TOTAL;
    let index = 1;
    while (index < PATH.length - 1 && left > STEPS[index]) left -= STEPS[index++];
    const from = PATH[index - 1];
    const to = PATH[index];
    // Each roll starts slowly and falls onto the next cell.
    const t = clamp(left / STEPS[index]) ** 1.25;
    const a = centre(from);
    const b = centre(to);
    if (STEPS[index] === 2.8) {
      cubelet.position.lerpVectors(a, b, t).addScaledVector(from.face.out, Math.sin(t * Math.PI) * 0.7);
      cubelet.quaternion.copy(none.setFromAxisAngle(from.face.right, t * Math.PI));
      return index;
    }
    const wrap = from.face !== to.face;
    // A roll turns about the edge between two cells. At an edge of the large cube the cube makes a half turn.
    const axis = wrap ? from.face.out.clone().cross(to.face.out) : from.face.out.clone().cross(b.clone().sub(a).normalize());
    const pivot = wrap ? a.clone().addScaledVector(to.face.out, CELL / 2) : a.clone().add(b).multiplyScalar(0.5);
    pivot.addScaledVector(from.face.out, -CELL / 2);
    turn.setFromAxisAngle(axis, t * (wrap ? Math.PI : Math.PI / 2));
    cubelet.position.copy(a.sub(pivot).applyQuaternion(turn).add(pivot));
    cubelet.quaternion.copy(turn);
    return index;
  }

  function paintCells(done: number, delta: number) {
    for (let i = 0; i < cells.length; i++) if (cells[i] > 128) cells[i] = Math.max(128, cells[i] - delta * 0.5);
    const light = (face: Face, column: number, row: number) => {
      const i = (face === RIGHT ? 25 : 0) + row * 5 + column;
      if (cells[i] === 0) cells[i] = 255;
    };
    for (let i = 0; i < done; i++) {
      const { face, column, row } = PATH[i];
      if (face === TOP) continue;
      light(face, column, row);
      // The front edge is one line for the two letters.
      if (face === RIGHT && column === 0) light(LEFT, 4, row);
    }
    map.needsUpdate = true;
  }

  let last = 0;
  return {
    group,
    /** Draw the mark at a moment of the boot, in ms. */
    place(time: number) {
      const delta = Math.max(0, time - last);
      last = time;
      cubelet.visible = true;
      cubelet.scale.setScalar(1);
      cubelet.material.uniforms.glow.value = 0;
      uniforms.wave.value = 0;

      const landed = time - FALL;
      ghostFade.value = landed < 0 ? 0 : (1 - clamp(landed / 850)) ** 1.6 * 1.5;
      ghost.visible = ghostFade.value > 0;
      ghost.material.uniforms.reach.value = 1.2 + landed / 26;

      if (time < FALL) {
        const t = clamp(time / FALL);
        cubelet.position.copy(start).y += 3.6 * (1 - t * t);
        cubelet.quaternion.identity();
        paintCells(0, delta);
      } else if (time < FALL + ROLL) {
        const progress = landed / ROLL;
        cubelet.material.uniforms.glow.value = (1 - clamp(landed / 260)) * 0.9;
        paintCells(roll(progress), delta);
      } else {
        paintCells(PATH.length, delta);
        const leap = clamp((time - FALL - ROLL) / LEAP);
        const slam = clamp((time - FALL - ROLL - LEAP) / SLAM);
        // Up and over the top, and on the way the cube grows into the top plate.
        const grow = smooth(clamp((leap - 0.35) / 0.6));
        const above = 1.75;
        const rise = 1 - (1 - leap) ** 2.4;
        const seat = 1 - CELL / 2;
        cubelet.position.set(
          end.x * (1 - smooth(clamp((leap - 0.25) / 0.65))),
          end.y + (above - end.y) * rise + (seat - above) * slam * slam,
          end.z + Math.sin(clamp(leap / 0.7) * Math.PI) * 0.8 - end.z * smooth(clamp((leap - 0.25) / 0.65)),
        );
        cubelet.quaternion.setFromAxisAngle(TOP.right, smooth(clamp(leap / 0.75)) * -Math.PI);
        cubelet.scale.set(1 + 4 * grow, 1, 1 + 4 * grow);
        cubelet.material.uniforms.glow.value = grow * 0.35;
        const after = time - COMPLETE;
        if (after >= 0) {
          cubelet.visible = false;
          uniforms.wave.value = 1.45 + after / 160;
        }
      }
    },
    fade(value: number) {
      group.visible = value > 0;
      uniforms.fade.value = value;
    },
    dispose() {
      parts.forEach((part) => part.dispose());
      for (const mesh of [cubelet, ghost]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      body.dispose();
      map.dispose();
    },
  };
}
