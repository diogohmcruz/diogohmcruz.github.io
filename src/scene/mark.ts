import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  MathUtils,
  Matrix3,
  Matrix4,
  Mesh,
  Quaternion,
  ShaderMaterial,
  ShapeUtils,
  Vector2,
  Vector3,
} from 'three';
import { COMPLETE, FALL, LEAP, ROLL, SLAM } from '../boot/times';

/**
 * The DC mark is one line that folds round a cube of 3 x 3 x 3 cells. The line never stops and never crosses itself.
 *
 * It starts at the right corner of the top face and folds over the front corner. The "D" uses the top and the left
 * face, the "C" uses the top and the right face, and they meet at the front edge. The small cube that draws the line
 * then falls into it and grows until it fills the space inside, so the line and the small cube make the large cube.
 * At this moment each letter also gets its bar below the top face: it grows from the tiles at its ends.
 */
const CELL = 2 / 3; // the cube has a half side of 1
const INNER = 1 - CELL;
const CURVE = 0.72; // radius of the letters at the front edge, on the outside
const BEND = 0.26; // the same on the inside, at the top
const NOOK = 0.1; // and at the bottom
const BAR = 0.45; // height of the bar at the top of the letters
const FRONT = 0.46; // width of the "D" at the front edge
const BACK = 0.54; // width of the "C" at the same edge: it is open, so it needs more
const SLIT = (1 - FRONT - INNER) / 2; // where the two halves of the bar of the "D" meet
const DEPTH = 0.15; // thickness of the finished line
const TILE = 0.015; // thickness of the line while the small cube draws it
const SMALL = 1.2; // side of the small cube when it falls into the line
const CORE = 2 - DEPTH - 0.04; // side at the end, when it fills the space inside the line
const ARC = 14; // number of straight parts in a curve

interface Face {
  out: Vector3;
  right: Vector3;
  down: Vector3;
}
const TOP: Face = { out: new Vector3(0, 1, 0), right: new Vector3(1, 0, 0), down: new Vector3(0, 0, 1) };
const LEFT: Face = { out: new Vector3(0, 0, 1), right: new Vector3(1, 0, 0), down: new Vector3(0, -1, 0) };
const RIGHT: Face = { out: new Vector3(1, 0, 0), right: new Vector3(0, 0, -1), down: new Vector3(0, -1, 0) };
const FACES = [TOP, LEFT, RIGHT];

type Stop = { face: Face; column: number; row: number };
const line = (face: Face, cells: string): Stop[] =>
  cells.split(' ').map(([column, row]) => ({ face, column: +column, row: +row }));

/** The way of the small cube: the top of the C and of the D, the D from its stem to its round side, then the C. */
const PATH: Stop[] = [
  ...line(TOP, '20 21 22 12 02'),
  ...line(LEFT, '00 01 02 12 22 21 20'),
  ...line(RIGHT, '00 01 02 12 22'),
];
/** For each cell of the three faces: its place in the line, or -1. */
const ORDER = FACES.flatMap((face) =>
  Array.from({ length: 9 }, (_, i) => PATH.findIndex((s) => s.face === face && s.row * 3 + s.column === i)),
);

const centre = ({ face, column, row }: Stop) =>
  new Vector3()
    .addScaledVector(face.out, 1 + CELL / 2)
    .addScaledVector(face.right, (column - 1) * CELL)
    .addScaledVector(face.down, (row - 1) * CELL);
/** Length of each step: a roll, or a turn round an edge of the large cube. */
const STEPS = PATH.map((stop, i): number => (i === 0 ? 0 : PATH[i - 1].face === stop.face ? 1 : 1.6));
const TOTAL = STEPS.reduce((a, b) => a + b, 0);

/** The moments when the small cube arrives at each cell, in ms. */
export const LANDINGS = STEPS.map((_, i) => FALL + (STEPS.slice(0, i + 1).reduce((a, b) => a + b, 0) / TOTAL) * ROLL);

/** Where each cell is on the screen: -1 is left, 1 is right. */
export const SIDES = PATH.map((stop) => (centre(stop).x - centre(stop).z) / 3);

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const { lerp } = MathUtils;

type Point = [number, number];
/** A round corner. `from` and `to` are the directions of the two lines that meet there. */
const bend = ([x, y]: Point, from: Point, to: Point, r: number): Point[] =>
  Array.from({ length: ARC + 1 }, (_, i) => {
    const a = (i / ARC) * (Math.PI / 2);
    const [f, t] = [1 - Math.sin(a), 1 - Math.cos(a)];
    return [x + r * (from[0] * f + to[0] * t), y + r * (from[1] * f + to[1] * t)];
  });

/**
 * The outline of the line on each face: the finished letters, or a row of square tiles with the same number of points.
 * The "D" is closed: its outline goes in and out through a slit in the bar, so the two halves of the bar meet there.
 */
const outlines = (finished: boolean): Point[][] => {
  const a = INNER;
  const [left, right, up, down]: Point[] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const [curve, high, low] = finished ? [CURVE, BEND, NOOK] : [0, 0, 0];
  const [side, back] = finished ? [1 - FRONT, 1 - BACK] : [a, a]; // the inside of the letters at the front edge
  const bar = finished ? BAR - 1 : -1;
  const [slit, slot] = finished ? [SLIT, SLIT] : [-a, a];
  const end = finished ? 1 : -a;
  return [
    [[-1, 1], [-1, a], [a, a], [a, -1], [1, -1], ...bend([1, 1], up, left, curve)],
    [
      [-1, 1], [-1, -1], [slit, -1], [slit, bar], [-a, bar], [-a, a], ...bend([side, a], left, up, low),
      ...bend([side, bar], down, left, high), [slot, bar], [slot, -1], ...bend([1, -1], left, down, curve), ...bend([1, 1], up, left, curve),
    ],
    [
      [1, 1], ...bend([-1, 1], right, up, curve), ...bend([-1, -1], down, right, curve), [end, -1], [end, bar],
      ...bend([-back, bar], right, down, high), ...bend([-back, a], up, right, low), [1, a],
    ],
  ];
};

/**
 * The line in its two states: `raw` is the flat row of tiles, `position` is the finished letters. The shader moves
 * between them. `side` is the face that a point belongs to.
 */
function ribbon(): BufferGeometry {
  const raw: number[] = [];
  const position: number[] = [];
  const side: number[] = [];
  const add = (id: number, a: Vector3, b: Vector3) => {
    raw.push(a.x, a.y, a.z);
    position.push(b.x, b.y, b.z);
    side.push(id);
  };

  const round = outlines(true);
  outlines(false).forEach((flat, id) => {
    const { out, right, down } = FACES[id];
    const place = ([u, v]: Point, height: number) =>
      new Vector3().addScaledVector(out, height).addScaledVector(right, u).addScaledVector(down, v);
    const point = (i: number, deep: boolean) =>
      add(id, place(flat[i], deep ? 1 - TILE : 1), place(round[id][i], deep ? 1 - DEPTH : 1));
    for (const triangle of ShapeUtils.triangulateShape(round[id].map(([u, v]) => new Vector2(u, v)), []))
      triangle.forEach((i) => point(i, false));
    flat.forEach((_, i) => {
      const next = (i + 1) % flat.length;
      if (Math.abs(flat[i][0] * flat[i][1]) === 1 && `${flat[i]}` === `${flat[next]}`) return; // the ball closes this side
      if (round[id][i][0] === SLIT && round[id][next][0] === SLIT) return; // it is inside the bar
      for (const [k, deep] of [[i, false], [next, false], [next, true], [i, false], [next, true], [i, true]] as const)
        point(k, deep);
    });
  });

  // The two ends of the front edge, where three faces meet: a part of a ball that goes through the three curves.
  // In the row of tiles it has no size.
  for (const y of [1, -1]) {
    const corner = new Vector3(1, y, 1);
    const middle = new Vector3(1, y, 1).multiplyScalar(1 - CURVE);
    const axes = [new Vector3(1, 0, 0), new Vector3(0, y, 0), new Vector3(0, 0, 1)];
    const top = new Vector3(1, y, 1).normalize();
    axes.forEach((axis, k) => {
      const [u, v] = [axes[(k + 1) % 3], axes[(k + 2) % 3]];
      const at = (i: number, ring: number) => {
        const a = (i / ARC) * (Math.PI / 2);
        const edge = axis.clone().addScaledVector(u, Math.cos(a)).addScaledVector(v, Math.sin(a)).normalize();
        return edge.lerp(top, ring / ARC).setLength(CURVE * Math.SQRT2).add(middle);
      };
      for (let i = 0; i < ARC; i++)
        for (let ring = 0; ring < ARC; ring++)
          for (const [di, dr] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) add(3, corner, at(i + di, ring + dr));
    });
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('raw', new Float32BufferAttribute(raw, 3));
  geometry.setAttribute('side', new Float32BufferAttribute(side, 1));
  return geometry;
}

const COMMON = /* glsl */ `
  // White from above, clear violet on the left, deep violet on the right, as in a studio.
  vec3 paint(vec3 n, vec3 at) {
    float top = max(n.y, 0.0);
    float left = max(dot(n, normalize(vec3(-0.75, 0.05, 0.65))), 0.0);
    float right = max(dot(n, normalize(vec3(0.8, 0.0, 0.6))), 0.0);
    vec3 c = vec3(0.10, 0.08, 0.22);
    c += vec3(0.62, 0.58, 0.80) * pow(top, 1.4) * (0.82 + 0.16 * at.y);
    c += vec3(0.38, 0.35, 0.72) * left * (0.82 + 0.26 * at.y);
    c += vec3(0.27, 0.21, 0.60) * right * (0.92 - 0.20 * at.x);
    return c;
  }
  // A band of light that goes across the finished mark, from the D to the C.
  uniform float shine;
  vec3 glint(vec3 at) {
    float d = (at.x - at.z + at.y * 0.35 - shine) / 0.34;
    return vec3(0.62, 0.60, 0.74) * exp(-d * d);
  }`;

export function createMark() {
  const group = new Group();
  const shared = { fade: { value: 1 }, shine: { value: -9 } };

  const letters = new Mesh(
    ribbon(),
    new ShaderMaterial({
      transparent: true,
      side: DoubleSide,
      uniforms: { ...shared, done: { value: 0 }, melt: { value: 0 }, turn: { value: new Matrix3() } },
      vertexShader: /* glsl */ `
        attribute vec3 raw;
        attribute float side;
        uniform float melt;
        varying vec3 vP;
        varying vec3 vWorld;
        varying float vSide;
        void main() {
          vP = mix(raw, position, melt);
          vWorld = mat3(modelMatrix) * vP;
          vSide = side;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(vP, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float done;
        uniform float melt;
        uniform float fade;
        varying vec3 vP;
        varying vec3 vWorld;
        varying float vSide;
        uniform mat3 turn;
        ${COMMON}
        const float ORDER[27] = float[27](${ORDER.map((i) => i.toFixed(1)).join(', ')});
        void main() {
          int side = int(vSide + 0.5);
          vec2 at = side == 0 ? vP.xz : side == 1 ? vec2(vP.x, -vP.y) : vec2(-vP.z, -vP.y);
          vec2 cell = clamp(floor((at + 1.0) * 1.5), 0.0, 2.0);
          // A new tile is bright and gets darker as the small cube goes away.
          float age = side == 3 ? 9.0 : done - ORDER[side * 9 + int(cell.y) * 3 + int(cell.x)];
          if (age < 0.0) discard; // the line is not here yet

          vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
          if (side == 3) n = normalize(turn * (vP - vec3(1.0, sign(vP.y), 1.0) * ${(1 - CURVE).toFixed(2)}));
          vec3 c = paint(n, vP);
          // The thickness of the line: a surface that is not on the outside of the large cube.
          if (side < 3 && dot(normalize(cross(dFdx(vP), dFdy(vP))), vP) < 0.98) c *= 0.42;
          else if (side < 3) {
            // Dark lines between the tiles. They go away when the tiles melt into letters.
            vec2 g = abs(fract((at + 1.0) * 1.5 + 0.5) - 0.5) / 1.5;
            float width = fwidth(at.x) + fwidth(at.y);
            c *= mix(mix(0.12, 1.0, smoothstep(0.010, 0.012 + width, min(g.x, g.y))), 1.0, melt);
          }
          c += vec3(0.42, 0.38, 0.52) * exp(-age * 0.75) * (1.0 - melt);
          c += glint(vP);
          gl_FragColor = vec4(c, fade);
        }`,
    }),
  );
  group.add(letters);

  // The small cube. In the last jump it grows, and it lands inside the line.
  const cubelet = new Mesh(
    new BoxGeometry(1, 1, 1),
    new ShaderMaterial({
      transparent: true,
      uniforms: { ...shared, glow: { value: 0 }, sunk: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vP;
        varying vec3 vMark;
        void main() {
          vNormal = normalize(mat3(modelMatrix) * normal);
          vP = position * 2.0;
          vMark = position * 2.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float fade;
        uniform float glow;
        uniform float sunk;
        varying vec3 vNormal;
        varying vec3 vP;
        varying vec3 vMark;
        ${COMMON}
        void main() {
          vec3 e = 1.0 - abs(vP);
          float rim = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z)));
          vec3 c = paint(vNormal, vP * 0.5) * 1.12 + vec3(0.04, 0.03, 0.07);
          c += vec3(0.22, 0.20, 0.28) * (1.0 - smoothstep(0.01, 0.06, rim)) * (1.0 - sunk) + glow * vec3(0.4, 0.38, 0.5);
          // At the end it is behind the letters, in their shade.
          c *= mix(1.0, mix(0.30, 0.46, smoothstep(0.5, 0.9, vNormal.y)), sunk);
          c += glint(vMark) * sunk * 0.35;
          gl_FragColor = vec4(c, fade);
        }`,
    }),
  );
  group.add(cubelet);

  // The large cube shows for a moment when the small one lands: grey violet faces that fade away, without bright edges.
  const ghost = new Mesh(
    new BoxGeometry(2, 2, 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { fade: { value: 0 } },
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
        varying vec3 vP;
        varying vec3 vN;
        void main() {
          // Each face has its own grey. The faces at the back are a little visible through those in front.
          float face = dot(vN, vec3(-0.02, 0.14, 0.24)) + 0.32;
          face *= gl_FrontFacing ? 1.0 : 0.30;
          // The light starts at the corner where the small cube lands, and it leaves this corner last.
          float near = 1.0 - distance(vP, vec3(1.0, 1.0, -1.0)) / 3.6;
          gl_FragColor = vec4(vec3(0.70, 0.64, 0.98) * face * (0.75 + 0.65 * near) * fade, 1.0);
        }`,
    }),
  );
  ghost.renderOrder = -1;
  group.add(ghost);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const start = centre(PATH[0]);
  const end = centre(PATH[PATH.length - 1]);
  const seat = new Vector3(SMALL / 2 - 1, 1 - SMALL / 2, SMALL / 2 - 1);
  const home = new Vector3(CORE / 2 - 1, 0, CORE / 2 - 1);

  /** Put the small cube at a place on its way, from 0 to 1. The result is the number of finished steps. */
  function roll(progress: number) {
    let left = progress * TOTAL;
    let index = 1;
    while (index < PATH.length - 1 && left > STEPS[index]) left -= STEPS[index++];
    const from = PATH[index - 1];
    const to = PATH[index];
    const part = clamp(left / STEPS[index]);
    // Each roll starts slowly and falls onto the next cell.
    const t = part ** 1.25;
    const a = centre(from);
    const b = centre(to);
    const wrap = from.face !== to.face;
    // A roll turns about the edge between two cells. At an edge of the large cube the small one makes a half turn.
    const axis = wrap ? from.face.out.clone().cross(to.face.out) : from.face.out.clone().cross(b.clone().sub(a).normalize());
    const pivot = wrap ? a.clone().addScaledVector(to.face.out, CELL / 2) : a.clone().add(b).multiplyScalar(0.5);
    pivot.addScaledVector(from.face.out, -CELL / 2);
    turn.setFromAxisAngle(axis, t * (wrap ? Math.PI : Math.PI / 2));
    cubelet.position.copy(a.sub(pivot).applyQuaternion(turn).add(pivot));
    cubelet.quaternion.copy(turn);
    return index - 1 + part;
  }

  return {
    group,
    /** Draw the mark at a moment of the boot, in ms. */
    place(time: number) {
      const { done, melt } = letters.material.uniforms;
      letters.material.uniforms.turn.value.setFromMatrix4(matrix.makeRotationFromQuaternion(group.quaternion));
      const { glow, sunk } = cubelet.material.uniforms;
      const landed = time - FALL;
      const after = time - COMPLETE;
      const leap = clamp((landed - ROLL) / LEAP);
      const slam = clamp((landed - ROLL - LEAP) / SLAM);

      ghost.material.uniforms.fade.value = landed < 0 ? 0 : (1 - clamp(landed / 1000)) ** 2.2;
      ghost.visible = ghost.material.uniforms.fade.value > 0;

      // The tiles melt into letters when the small cube falls into the line.
      const m = clamp((after + 30) / 420);
      melt.value = 1 - (1 - m) ** 3;
      shared.shine.value = after < 0 ? -9 : -3.2 + after / 95;
      sunk.value = smooth(clamp((after + 60) / 260));
      glow.value = 0;
      cubelet.scale.setScalar(CELL);

      if (time < FALL) {
        done.value = -1;
        const t = time / FALL;
        cubelet.position.copy(start).y += 3.6 * (1 - t * t);
        cubelet.quaternion.identity();
      } else if (leap === 0) {
        done.value = roll(landed / ROLL);
        glow.value = (1 - clamp(landed / 260)) * 0.9;
      } else {
        done.value = PATH.length - 1 + leap * 4;
        // Up in an arc over the top corner. It grows on the way, turns once more in the air, and falls into the line.
        const across = smooth(clamp((leap - 0.1) / 0.6));
        const rise = 1 - (1 - leap) ** 3.2;
        const high = 2.35;
        cubelet.position.lerpVectors(end, seat, across);
        cubelet.position.y = end.y + (high - end.y) * rise + (seat.y - high) * slam * slam;
        cubelet.position.x += Math.sin(clamp(leap / 0.7) * Math.PI) * 0.35;
        cubelet.quaternion.setFromAxisAngle(LEFT.out, (1 - (1 - clamp(leap / 0.97)) ** 1.7) * Math.PI * 3);
        cubelet.position.lerp(home, melt.value);
        const size = lerp(CELL, SMALL, smooth(clamp((leap - 0.12) / 0.6)));
        cubelet.scale.setScalar(lerp(size, CORE, melt.value)).setY(lerp(size, CORE * 2 - 2, melt.value));
        glow.value = smooth(leap) * 0.3 * (1 - clamp(after / 260));
      }
    },
    fade(value: number) {
      group.visible = value > 0;
      shared.fade.value = value;
    },
    dispose() {
      for (const mesh of [letters, cubelet, ghost]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
