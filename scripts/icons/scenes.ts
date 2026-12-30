// The small pictures of the memory cards, as moving 3D scenes. t goes from 0 to 1 in one loop.
// The picture at t = 0 is the complete one: people who want no motion see only this one.
import {
  GLASS, MATTE, METAL, PLASTIC, TAU, all, arc, ball, both, box, clamp, cut, disc, ease, egg, glow, join, lathe, line, melt, mix, polygon, rgb, ring,
  rod, sheet, shift, solid, tube, type Color, type Point, type Solid,
} from './shapes.ts';

export interface Scene {
  /** The colour of the wall behind the picture. */
  tile: string;
  /** The number of different frames, 10 for each second. */
  frames: number;
  /** How many more frames the first one stays. */
  hold?: number;
  tilt?: number;
  draw(t: number): Solid;
}

const WHITE = rgb('#f3f5ff');
const PAPER = rgb('#fffaf0');
const SILVER = rgb('#c3cadc');
const DARK = rgb('#1a1c33');
const INK = rgb('#2b2f55');
const GOLD = rgb('#ffc62e');
const COPPER = rgb('#ff9440');
const YELLOW = rgb('#ffd42e');
const ORANGE = rgb('#ff8a1f');
const RED = rgb('#f2263a');
const GREEN = rgb('#22c25a');
const LEAF = rgb('#3fbf3a');
const CYAN = rgb('#35cdf5');
const BLUE = rgb('#2b5bff');
const WOOD = rgb('#b5652a');

const sway = (t: number, size: number, turns = 1) => Math.sin(t * TAU * turns) * size;
/** A full turn that starts and stops softly. */
const turn = (t: number) => ease(t) * TAU;
/** 0, up to 1 at the middle of a to b, and back to 0. */
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(((t - a) / (b - a)) * Math.PI));

const star = (n: number, out: number, inside: number): Point[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / n;
    const r = i % 2 ? inside : out;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
const CHECK: Point[] = [[-0.62, 0.02], [-0.2, -0.42], [0.62, 0.5]];
const ARROW: Point[] = [[0, 0.62], [0.5, 0.1], [0.2, 0.1], [0.2, -0.62], [-0.2, -0.62], [-0.2, 0.1], [-0.5, 0.1]];
const LETTERS: Record<string, Point[]> = {
  S: [[0.2, 0.26], [0.08, 0.34], [-0.12, 0.34], [-0.21, 0.22], [-0.19, 0.08], [0.17, -0.08], [0.21, -0.22], [0.12, -0.34], [-0.1, -0.34], [-0.22, -0.26]],
  L: [[-0.16, 0.34], [-0.16, -0.34], [0.2, -0.34]],
  I: [[0, 0.32], [0, -0.32]],
  a: [[-0.17, 0.16], [0, 0.23], [0.15, 0.14], [0.17, -0.22], [0.16, -0.05], [-0.02, 0], [-0.19, -0.08], [-0.12, -0.22], [0.05, -0.2], [0.16, -0.06]],
  w: [[-0.27, 0.22], [-0.14, -0.21], [0, 0.17], [0.14, -0.21], [0.27, 0.22]],
  s: [[0.17, 0.17], [0, 0.23], [-0.16, 0.12], [0.14, -0.06], [0.1, -0.2], [-0.05, -0.23], [-0.19, -0.17]],
};
const word = (points: Point[], width: number, half: number) => sheet(line(points, width), half, 0.03);
/** Four white blocks in the sky, or a fluffy cloud. */
const puffs = (k = 1) => melt(0.16, shift(ball(0.4 * k), 0.02, 0.14), shift(ball(0.3), -0.42, -0.06), shift(ball(0.29), 0.45, -0.05), shift(ball(0.24), 0.12, -0.12, 0.2), shift(ball(0.22), -0.18, -0.16, 0.12));

function medal(t: number, ribbon: Color, sign: Solid): Solid {
  const tail = (x: number) => sheet(polygon([[x - 0.17, 0], [x + 0.17, 0], [x + 0.17, -0.72], [x, -0.58], [x - 0.17, -0.72]]), 0.035, 0.015);
  return all(
    solid(disc(0.58, 0.07, 0.05), COPPER, METAL).at(0, 0.24),
    solid(ring(0.56, 0.1), GOLD, METAL).at(0, 0.24),
    sign.at(0, 0.24),
    solid(join(tail(0)), ribbon).z(-0.4).at(-0.16, -0.16, -0.05),
    solid(join(tail(0)), mix(ribbon, WHITE, 0.14)).z(0.4).at(0.16, -0.16, -0.05),
  ).y(turn(t));
}
/** A flag on a mast. The cloth moves more at its free end. */
function flag(t: number, cloth: (x: number, y: number) => Color): Solid {
  const wave = (x: number) => 0.13 * clamp((x + 0.85) / 0.7) * Math.sin(x * 4.4 - t * TAU);
  const flat = box(0.8, 0.52, 0.035, 0.02);
  return all(
    solid((x, y, z) => flat(x, y - 0.05 * Math.sin(x * 4.4 - t * TAU + 1) * clamp(x + 0.8), z - wave(x)) * 0.72, (x, y) => cloth(x, y), { gloss: 0.3 }).at(0.1, 0.2),
    solid(tube(0.055, 0.95), SILVER, METAL).at(-0.76, -0.1),
    solid(ball(0.1), GOLD, METAL).at(-0.76, 0.88),
  ).y(-0.28);
}
const person = (color: Color) =>
  all(
    solid(ball(0.23), color).at(0, 0.36),
    solid(lathe(polygon([[0, 0.14], [0.1, 0.12], [0.2, -0.05], [0.29, -0.42], [0.27, -0.5], [0, -0.5]]), 0.03), color),
  );

export const SCENES: Record<string, Scene> = {
  headset: {
    tile: '#1f4a8c', frames: 12,
    draw: (t) => {
      const cup = (side: number) =>
        all(
          solid(tube(0.29, 0.12, 0.08), CYAN).z(Math.PI / 2).at(side * 0.64, -0.12),
          solid(tube(0.22, 0.09, 0.05), DARK, MATTE).z(Math.PI / 2).at(side * 0.5, -0.12),
        );
      const bars = [0, 1, 2, 3].map((i) => {
        const h = 0.09 + 0.17 * (0.5 + 0.5 * Math.sin(t * TAU * (i % 2 ? 2 : 1) + i * 1.9 + 0.6));
        return solid(box(0.055, h, 0.055, 0.02), GREEN, glow(0.7)).at(-0.255 + i * 0.17, h - 0.36);
      });
      return all(
        solid(both(ring(0.68, 0.085), (x, y) => -y - 0.02), WHITE).at(0, 0.02),
        cup(-1), cup(1), ...bars,
        solid(join(rod([0.66, -0.36, 0.05], [0.44, -0.72, 0.3], 0.045), rod([0.44, -0.72, 0.3], [0.2, -0.76, 0.4], 0.045)), SILVER, METAL),
        solid(ball(0.11), YELLOW).at(0.16, -0.76, 0.42),
      ).y(sway(t, 0.42)).at(0, 0.08);
    },
  },
  payment: {
    tile: '#5a2a86', frames: 16, hold: 8,
    draw: (t) =>
      solid(box(0.86, 0.55, 0.045, 0.04), (x, y, z) => {
        if (z < 0) return y > 0.14 && y < 0.36 ? DARK : y > -0.12 && y < 0.04 && x > -0.4 ? WHITE : BLUE;
        if (x > -0.64 && x < -0.34 && y > 0.02 && y < 0.24) return Math.abs(y - 0.13) < 0.02 || Math.abs(x + 0.49) < 0.02 ? COPPER : GOLD;
        if (Math.hypot(x - 0.42, y - 0.28) < 0.15) return RED;
        if (Math.hypot(x - 0.6, y - 0.28) < 0.15) return ORANGE;
        if (y < -0.12 && y > -0.24 && Math.abs(x) < 0.66 && (x + 0.7) % 0.36 < 0.27) return WHITE;
        if (y < -0.34 && y > -0.42 && x > -0.66 && x < 0) return WHITE;
        return mix(CYAN, BLUE, clamp(0.45 - y * 0.8 + x * 0.35));
      }, { gloss: 0.8 }).y(turn(t) - 0.3).z(0.12),
  },
  car: {
    tile: '#17375e', frames: 8, tilt: 0.34,
    draw: (t) => {
      const wheel = (x: number, z: number) =>
        solid(disc(0.21, 0.09, 0.03), (px, py) => (Math.hypot(px, py) > 0.13 ? DARK : Math.abs(px * py) < 0.0016 ? INK : SILVER), PLASTIC).z(-t * TAU * 0.25).at(x, -0.34, z);
      const cabin = sheet(polygon([[-0.5, 0], [-0.36, 0.36], [0.16, 0.36], [0.44, 0]]), 0.34, 0.07);
      const jump = bump((t * 2) % 1, 0, 1) * 0.03;
      return all(
        solid(melt(0.06, shift(box(0.88, 0.19, 0.42, 0.13), 0, -0.13), shift(cabin, -0.06, 0)), (x, y, z) => {
          const side = y > 0.07 && y < 0.28 && x > -0.44 && x < 0.24 && Math.abs(x + 0.09) > 0.035;
          const front = y > 0.07 && y < 0.29 && Math.abs(z) < 0.27;
          return side || front ? rgb('#16264d') : RED;
        }, { gloss: 0.85 }).at(0, jump),
        solid(join(shift(egg(0.05, 0.09, 0.1), 0.87, -0.1, 0.26), shift(egg(0.05, 0.09, 0.1), 0.87, -0.1, -0.26)), YELLOW, glow(0.6)).at(0, jump),
        solid(shift(box(0.05, 0.05, 0.38), 0.87, -0.26), SILVER, METAL).at(0, jump),
        wheel(-0.5, 0.38), wheel(0.5, 0.38), wheel(-0.5, -0.38), wheel(0.5, -0.38),
      ).y(-0.62 + sway(t, 0.06)).at(0, 0.08);
    },
  },
  bell: {
    tile: '#1f4a8c', frames: 12, hold: 5,
    draw: (t) => {
      const swing = Math.sin(t * TAU * 2) * 0.42 * (1 - t * 0.55) * (t ? 1 : 0);
      const body = lathe(polygon([[0, 0.62], [0.2, 0.58], [0.33, 0.42], [0.4, 0.05], [0.48, -0.2], [0.68, -0.4], [0.66, -0.48], [0, -0.48]]), 0.02);
      return all(
        solid(body, GOLD, METAL),
        solid(ring(0.12, 0.05), GOLD, METAL).at(0, 0.7),
        solid(ball(0.16), COPPER, METAL).at(-swing * 0.5, -0.54),
      ).at(0, -0.72).z(swing).at(0, 0.72);
    },
  },
  coins: {
    tile: '#1b4a3c', frames: 12, hold: 8, tilt: 0.42,
    draw: (t) => {
      const coin = (x: number, i: number, z = 0) => solid(tube(0.36, 0.075, 0.03), i % 2 ? COPPER : GOLD, METAL).at(x + (i % 3) * 0.012, -0.66 + i * 0.16, z);
      const fall = t ? 1 - ease(t, 0.05, 0.6) ** 1.6 : 0;
      const flying = solid(tube(0.36, 0.075, 0.03), GOLD, METAL).x(fall * TAU).at(0.42, 0.3 + fall * 1.5);
      return all(...[0, 1, 2].map((i) => coin(-0.46, i, 0.1)), ...[0, 1, 2, 3, 4, 5].map((i) => coin(0.42, i, -0.1)), ...[0, 1].map((i) => coin(0.02, i, 0.5)), flying);
    },
  },
  monitor: {
    tile: '#3b2a7a', frames: 12, tilt: 0.16,
    draw: (t) => {
      const legs = [-1, 1].flatMap((side) => [-0.13, 0, 0.13].map((x, i) => rod([x, 0.02, 0], [x * 1.7, side * (0.24 + (i % 2 ? 0.02 : -0.02) + 0.02 * Math.sin(t * TAU * 3 + i * 2)), 0], 0.022)));
      const bug = all(solid(egg(0.24, 0.15, 0.1), RED, glow(0.35)), solid(ball(0.1), DARK, PLASTIC).at(0.24, 0), solid(join(...legs), RED, glow(0.3)));
      return all(
        solid(box(0.86, 0.6, 0.09, 0.07), SILVER, PLASTIC).at(0, 0.18),
        solid(box(0.75, 0.48, 0.03, 0.02), (_, y) => (Math.abs(((y + 2) % 0.16) - 0.08) < 0.012 ? rgb('#203a86') : rgb('#101a4a')), { gloss: 0.6, glow: 0.5 }).at(0, 0.18, 0.08),
        bug.z(sway(t, 0.5, 1)).at(-sway(t, 0.36) * -1, 0.18 + sway(t, 0.12, 2), 0.16),
        solid(tube(0.1, 0.16), SILVER, METAL).at(0, -0.5),
        solid(tube(0.42, 0.045, 0.03), SILVER).at(0, -0.68),
      ).y(-0.3 + sway(t, 0.14));
    },
  },
  upload: {
    tile: '#0a4a8c', frames: 10,
    draw: (t) => {
      const lift = ((t + 0.5) % 1) - 0.5;
      const shown = clamp(1.6 - Math.abs(lift) * 3.2, 0.02, 1);
      return all(
        solid(puffs(1.05), WHITE, { gloss: 0.25 }).size(1.18).at(0, 0.24, -0.12),
        solid(sheet(polygon(ARROW), 0.12, 0.04), rgb('#1e6bff'), { gloss: 0.8, glow: 0.15 }).size(0.74 * shown).at(0, -0.28 + lift * 0.9, 0.5),
      ).y(sway(t, 0.1));
    },
  },
  warning: {
    tile: '#7a2430', frames: 12, hold: 4,
    draw: (t) => {
      const on = bump((t * 2) % 1, 0, 1);
      const three = (r: number) => polygon([90, 210, 330].map((a): Point => [Math.cos((a * TAU) / 360) * r, Math.sin((a * TAU) / 360) * r]));
      return all(
        solid((x, y, z) => sheet(three(0.8), 0.09, 0.02)(x, y, z) - 0.13, INK, PLASTIC),
        solid((x, y, z) => sheet(three(0.68), 0.15, 0.02)(x, y, z) - 0.1, YELLOW, { gloss: 0.7, glow: on * 0.35 }),
        solid(join(rod([0, 0.3, 0], [0, -0.08, 0], 0.1, 0.065), shift(ball(0.1), 0, -0.3)), DARK, PLASTIC).at(0, 0, 0.27),
      ).size(0.94).y(sway(t, 0.6)).at(0, -0.14);
    },
  },
  book: {
    tile: '#0e4d48', frames: 12, hold: 5, tilt: 0.75,
    draw: (t) => {
      const text = (x: number, y: number) => (Math.abs(x) > 0.12 && Math.abs(x) < 0.68 && Math.abs(y) < 0.46 && (y + 2) % 0.18 < 0.07 ? rgb('#7d86a8') : PAPER);
      const half = (side: number) =>
        all(
          solid(box(0.42, 0.66, 0.035, 0.02), GREEN).at(side * 0.43, 0),
          solid(box(0.38, 0.59, 0.07, 0.03), (x, y) => text(x + side * 0.4, y), MATTE).at(side * 0.4, 0, 0.09),
        ).y(side * -0.16);
      const angle = Math.PI * ease(t, 0, 1);
      const page = solid((x, y, z) => box(0.36, 0.57, 0.016, 0.01)(x - 0.37, y, z - 0.12 * Math.sin(x * 4.2) * Math.sin(angle)) * 0.7, (x, y) => text(x, y), MATTE).y(-0.12 - angle * 0.93).at(0, 0, 0.13);
      return all(half(-1), half(1), page).z(0.1);
    },
  },
  degree: {
    tile: '#23307c', frames: 12, tilt: 0.24,
    draw: (t) => {
      const stone = rgb('#f1ead9');
      return all(
        solid(join(shift(box(0.88, 0.07, 0.56, 0.02), 0, -0.68), shift(box(0.78, 0.07, 0.48, 0.02), 0, -0.54)), stone, MATTE),
        solid(join(...[-0.57, -0.19, 0.19, 0.57].flatMap((x) => [0.3, -0.3].map((z) => shift(tube(0.095, 0.4), x, -0.08, z)))), stone, MATTE),
        solid(box(0.6, 0.4, 0.2), rgb('#5a78d8'), glow(0.1)).at(0, -0.08),
        solid(box(0.8, 0.07, 0.48, 0.02), stone, MATTE).at(0, 0.36),
        solid(sheet(polygon([[-0.86, 0], [0.86, 0], [0, 0.44]]), 0.5, 0.02), COPPER, PLASTIC).at(0, 0.43),
        solid(ball(0.09), GOLD, METAL).at(0, 0.6, 0.5),
      ).y(sway(t, 0.55)).at(0, 0.02);
    },
  },
  thesis: {
    tile: '#5b1f3a', frames: 12,
    draw: (t) =>
      all(
        solid(join(shift(box(0.56, 0.78, 0.035, 0.02), 0, 0, 0.17), shift(box(0.56, 0.78, 0.035, 0.02), 0, 0, -0.17), shift(box(0.05, 0.78, 0.2, 0.04), -0.55, 0)), (x, y, z) => {
          if (z > 0.18 && Math.abs(Math.max(Math.abs(x - 0.04) - 0.42, Math.abs(y) - 0.66)) < 0.022) return GOLD;
          if (z > 0.18 && ((y > 0.2 && y < 0.3 && Math.abs(x - 0.04) < 0.28) || (y > 0.02 && y < 0.1 && Math.abs(x - 0.04) < 0.18))) return GOLD;
          return rgb('#c3172f');
        }, { gloss: 0.5 }),
        solid(box(0.5, 0.72, 0.14, 0.01), (_, __, z) => ((z + 1) % 0.07 < 0.02 ? SILVER : PAPER), MATTE),
        solid(sheet(polygon(star(5, 0.17, 0.08)), 0.03, 0.01), GOLD, METAL).at(0.04, -0.3, 0.21),
        solid(box(0.05, 0.2, 0.012, 0.005), YELLOW).at(0.2, -0.84, 0),
      ).y(-0.35 + sway(t, 0.5)).z(0.08).at(0.02, 0.06),
  },
  paper: {
    tile: '#1d4f63', frames: 14, hold: 6,
    draw: (t) => {
      const done = t ? t * 4.4 : 9;
      const rows = 4;
      const at = Math.min(done, rows - 0.001);
      const row = Math.floor(at);
      const tip: Point = t ? [-0.42 + (at - row) * 0.8, 0.36 - row * 0.24] : [0.42, -0.42];
      const pencil = all(
        solid(rod([0.1, 0.12, 0.12], [0.5, 0.62, 0.6], 0.075), YELLOW),
        solid(rod([0.5, 0.62, 0.6], [0.56, 0.7, 0.67], 0.08), RED),
        solid(rod([0, 0, 0], [0.1, 0.12, 0.12], 0.015, 0.07), PAPER, MATTE),
      ).at(tip[0], tip[1], 0.05);
      return all(
        solid((x, y, z) => box(0.6, 0.78, 0.025, 0.01)(x, y, z - 0.09 * (x + y * 0.4) ** 2) * 0.85, (x, y) => {
          const line = Math.round((0.36 - y) / 0.24);
          const ink = line >= 0 && line < rows && Math.abs(y - (0.36 - line * 0.24)) < 0.04 && x > -0.44 && x < -0.42 + clamp(done - line) * (line === 3 ? 0.5 : 0.84);
          return ink ? INK : y > 0.52 && y < 0.64 && x > -0.44 && x < 0.1 ? BLUE : PAPER;
        }, MATTE),
        pencil,
      ).y(-0.2).z(-0.06).at(-0.08, 0);
    },
  },
  'medal-1': { tile: '#4b1d5e', frames: 16, hold: 8, tilt: 0.12, draw: (t) => medal(t, RED, solid(word(LETTERS.I, 0.09, 0.15), WHITE)) },
  'medal-2': {
    tile: '#1d3a6e', frames: 16, hold: 8, tilt: 0.12,
    draw: (t) => medal(t, CYAN, solid(join(shift(word(LETTERS.I, 0.08, 0.15), -0.15, 0), shift(word(LETTERS.I, 0.08, 0.15), 0.15, 0)), WHITE)),
  },
  'medal-code': {
    tile: '#1b4a3c', frames: 16, hold: 8, tilt: 0.12,
    draw: (t) => medal(t, GREEN, solid(join(word([[-0.12, 0.23], [-0.33, 0], [-0.12, -0.23]], 0.065, 0.15), word([[0.12, 0.23], [0.33, 0], [0.12, -0.23]], 0.065, 0.15)), WHITE)),
  },
  portuguese: {
    tile: '#123f2a', frames: 12, tilt: 0.1,
    draw: (t) =>
      flag(t, (x, y) => {
        const r = Math.hypot(x + 0.16, y);
        if (Math.abs(x + 0.16) < 0.1 && y > -0.12 && y < 0.12) return Math.abs(x + 0.16) < 0.055 && Math.abs(y) < 0.075 ? WHITE : RED;
        return r < 0.25 ? YELLOW : x < -0.16 ? rgb('#0c8a3e') : rgb('#e8192c');
      }),
  },
  english: {
    tile: '#2c6f8c', frames: 12, tilt: 0.1,
    draw: (t) =>
      flag(t, (x, y) => {
        const cross = Math.min(Math.abs(x), Math.abs(y));
        const slope = 0.545;
        const across = Math.min(Math.abs(y - x * 0.65), Math.abs(y + x * 0.65)) * (1 / Math.hypot(1, 0.65));
        if (cross < 0.085) return RED;
        if (cross < 0.15) return WHITE;
        return across < 0.035 ? RED : across < 0.105 && slope ? WHITE : rgb('#1a2f9e');
      }),
  },
  camera: {
    tile: '#3a3f5c', frames: 12, hold: 5,
    draw: (t) => {
      const flash = bump(t, 0.45, 0.8);
      return all(
        solid(melt(0.05, box(0.82, 0.48, 0.24, 0.09), shift(box(0.27, 0.13, 0.19, 0.05), 0, 0.52)), (_, y) => (y > 0.26 && y < 0.46 ? DARK : SILVER), PLASTIC),
        solid(disc(0.4, 0.17, 0.04), DARK, PLASTIC).at(0, -0.05, 0.3),
        solid(ring(0.36, 0.05), SILVER, METAL).at(0, -0.05, 0.46),
        solid(egg(0.28, 0.28, 0.1), (x, y) => mix(rgb('#7a3cff'), rgb('#22b6ff'), clamp(0.5 + (x + y) * 1.6)), { gloss: 1, glow: 0.35 }).at(0, -0.05, 0.44),
        solid(tube(0.1, 0.06), RED).at(0.55, 0.52),
        solid(box(0.15, 0.09, 0.05, 0.03), flash ? WHITE : PAPER, glow(flash * 3)).at(-0.56, 0.35, 0.22),
        ...(flash > 0.1 ? [solid(sheet(polygon(star(4, 0.62 * flash, 0.1 * flash)), 0.02, 0.005), WHITE, glow(3)).at(-0.56, 0.35, 0.36)] : []),
      ).y(-0.12 + sway(t, 0.4)).at(0, -0.06);
    },
  },
  dice: {
    tile: '#7a1f2b', frames: 14, hold: 9, tilt: 0.5,
    draw: (t) => {
      const pips: Record<string, Point[]> = {
        z: [[0, 0]], '-z': [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]], x: [[-1, -1], [1, 1], [-1, 1], [1, -1]], '-x': [[-1, -1], [0, 0], [1, 1]],
        y: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], '-y': [[-1, -1], [1, 1]],
      };
      const s = 0.58;
      const angle = turn(t);
      return solid(box(s, s, s, 0.15), (x, y, z) => {
        const size = [Math.abs(x), Math.abs(y), Math.abs(z)];
        const axis = size.indexOf(Math.max(...size));
        const [face, a, b] = axis === 0 ? [x < 0 ? '-x' : 'x', y, z] : axis === 1 ? [y < 0 ? '-y' : 'y', x, z] : [z < 0 ? '-z' : 'z', x, y];
        const big = face === 'z';
        return pips[face].some(([u, v]) => Math.hypot(a - u * 0.29, b - v * 0.29) < (big ? 0.19 : 0.12)) ? (big ? RED : DARK) : WHITE;
      }, { gloss: 0.75 }).x(angle).y(-0.62 + angle).at(0, bump(t, 0, 0.8) * 0.3 - 0.04);
    },
  },
  brush: {
    tile: '#4a2c10', frames: 12, tilt: 0.3,
    draw: (t) => {
      const x = -0.12 + sway(t, 0.42);
      const paint = rgb('#12b9ef');
      return all(
        solid(melt(0.12, rod([-0.66, -0.68, 0], [0.5, -0.68, 0], 0.11), shift(egg(0.2, 0.1, 0.16), -0.5, -0.66, 0.08), shift(egg(0.24, 0.1, 0.16), 0.2, -0.7, 0.04)), paint, { gloss: 0.9 }),
        all(
          solid(rod([0, -0.02, 0], [0.13, 0.22, 0.02], 0.03, 0.13), (_, y) => mix(paint, rgb('#7a4a22'), ease(y, 0.06, 0.22)), PLASTIC),
          solid(rod([0.15, 0.26, 0.02], [0.25, 0.46, 0.03], 0.125, 0.105), SILVER, METAL),
          solid(rod([0.26, 0.48, 0.03], [0.66, 1.24, 0.06], 0.11, 0.05), RED, { gloss: 0.8 }),
        ).z(sway(t + 0.25, 0.16)).at(x, -0.52, 0.12),
      ).at(-0.02, -0.02);
    },
  },
  stream: {
    tile: '#2b2f45', frames: 12, tilt: 0.12,
    draw: (t) => {
      const strand = (y: number, phase: number, dir: number, color: Color) =>
        solid((x, py, z) => {
          const a = x * 4.2 - dir * t * TAU + phase;
          return Math.max(Math.hypot(py - y - 0.17 * Math.sin(a), z - 0.17 * Math.cos(a)) * 0.74 - 0.085, Math.abs(x) - 0.92);
        }, (x) => (((x * 4.2 - dir * t * TAU + phase) / TAU + 90) % 0.5 < 0.13 ? WHITE : color), { gloss: 0.8, glow: 0.12 });
      return all(strand(0.52, 0, 1, CYAN), strand(0, 1.2, -1, rgb('#9aa6ff')), strand(-0.52, 2.4, 1, CYAN)).y(-0.25);
    },
  },
  sql: {
    tile: '#274b57', frames: 12,
    draw: (t) =>
      all(
        solid(word(LETTERS.S, 0.085, 0.12), WHITE).at(-0.6, 0.22),
        solid(join(shift(sheet(line([...arc(0.3, 0, TAU, 18)], 0.085), 0.12, 0.03), 0, 0), word([[0.08, -0.14], [0.32, -0.38]], 0.075, 0.13)), WHITE).squash(0.86, 1.13).at(0, 0.22),
        solid(word(LETTERS.L, 0.085, 0.12), WHITE).at(0.62, 0.22),
        solid(box(0.86, 0.13, 0.12, 0.05), CYAN, { gloss: 0.7, glow: 0.35 * (0.5 + 0.5 * Math.cos(t * TAU * 2)) }).at(0, -0.48),
      ).y(sway(t, 0.42)),
  },
  key: {
    tile: '#3a2a8c', frames: 14, hold: 5,
    draw: (t) =>
      all(
        solid(melt(0.05, ring(0.27, 0.095), shift(rod([0, 0, 0], [1.06, 0, 0], 0.085), 0.3, 0)), GOLD, METAL),
        solid(join(shift(box(0.075, 0.18, 0.06, 0.02), 1.02, -0.2), shift(box(0.075, 0.13, 0.06, 0.02), 1.24, -0.16), shift(box(0.05, 0.13, 0.12, 0.02), 0.44, 0)), GOLD, METAL),
      ).at(-0.52, 0).x(turn(t)).size(1.12).z(0.42).y(-0.25),
  },
  database: {
    tile: '#1f4f8a', frames: 9, tilt: 0.42,
    draw: (t) =>
      all(
        ...[0.5, 0, -0.5].flatMap((y, i) => [
          solid(tube(0.66, 0.2, 0.06), i % 2 ? rgb('#dfe6fb') : WHITE, PLASTIC).at(0, y),
          solid(tube(0.6, 0.06, 0.01), BLUE, glow(0.3)).at(0, y - 0.25),
          ...[0, 1, 2].map((k) => {
            const on = (Math.floor(t * 3 + 0.001) + i) % 3 === k;
            return solid(ball(0.065), on ? GREEN : INK, glow(on ? 1.4 : 0)).at(0, 0, 0.66).y(-0.42 + k * 0.42).at(0, y);
          }),
        ]),
      ),
  },
  tasks: {
    tile: '#24508f', frames: 12, hold: 4, tilt: 0.2,
    draw: (t) => {
      const done = t ? t * 3.6 : 3;
      const rows = [0.44, -0.02, -0.48].flatMap((y, i) => {
        const pop = bump(done, i, i + 0.8);
        const on = done > i + 0.2;
        return [
          solid(box(0.15, 0.15, 0.09, 0.04), on ? GREEN : SILVER, on ? glow(0.25 + pop) : PLASTIC).size(1 + pop * 0.3).at(-0.4, y, 0.14),
          ...(on ? [solid(word([[-0.07, 0], [-0.02, -0.06], [0.08, 0.07]], 0.028, 0.03), WHITE, glow(0.4)).size(1 + pop * 0.3).at(-0.4, y, 0.27)] : []),
          solid(box(0.31, 0.065, 0.05, 0.03), on ? INK : rgb('#8b94b8'), PLASTIC).at(0.18, y, 0.1),
        ];
      });
      return all(
        solid(box(0.68, 0.84, 0.05, 0.04), PAPER, MATTE),
        solid(box(0.74, 0.9, 0.05, 0.05), WOOD, PLASTIC).at(0, 0, -0.07),
        solid(box(0.24, 0.1, 0.09, 0.04), SILVER, METAL).at(0, 0.86, 0.04),
        ...rows,
      ).y(-0.3 + sway(t, 0.16)).at(0, -0.03);
    },
  },
  aws: {
    tile: '#232f4e', frames: 12, hold: 6,
    draw: (t) => {
      const end = t ? ease(t, 0.05, 0.75) : 1;
      const smile: Point[] = arc(1.15, -2.3, -2.3 + 1.42 * Math.max(0.05, end), 12).map(([x, y]) => [x, y + 0.72]);
      const [x, y] = smile.at(-1)!;
      return all(
        solid(word(LETTERS.a, 0.068, 0.12), WHITE).at(-0.63, 0.34),
        solid(word(LETTERS.w, 0.068, 0.12), WHITE).at(0, 0.34),
        solid(word(LETTERS.s, 0.068, 0.12), WHITE).at(0.62, 0.34),
        solid(join(word(smile, 0.075, 0.11), sheet(polygon([[x + 0.13, y + 0.14], [x - 0.17, y + 0.12], [x + 0.08, y - 0.18]]), 0.11, 0.03)), ORANGE, { gloss: 0.7, glow: 0.12 }),
      ).y(sway(t, 0.3)).at(0, 0.06);
    },
  },
  cloud: {
    tile: '#0a4a8c', frames: 12,
    draw: (t) => {
      const grow = (k: number) => 1 + 0.07 * Math.sin(t * TAU + k);
      return solid(
        melt(0.14, shift(ball(0.44 * grow(0)), 0.08, 0.16), shift(ball(0.33 * grow(2)), -0.42, -0.02), shift(ball(0.31 * grow(4)), 0.55, -0.06), shift(ball(0.27 * grow(3)), 0.16, -0.18, 0.24), shift(ball(0.25 * grow(1)), -0.2, -0.22, 0.18)),
        (_, y) => mix(rgb('#1f8df0'), rgb('#7be3ff'), ease(y, -0.45, 0.4)), { gloss: 0.6 },
      ).y(sway(t, 0.3)).at(sway(t, 0.06), sway(t + 0.25, 0.05));
    },
  },
  plant: {
    tile: '#2b2f45', frames: 14, hold: 9, tilt: 0.3,
    draw: (t) => {
      const grown = t ? ease(t, 0, 0.75) * 0.75 + 0.25 : 1;
      const leaf = (side: number, y: number, k: number, a: number) => solid(egg(0.34, 0.13, 0.2), (x) => mix(LEAF, rgb('#9be84a'), clamp(0.4 + x)), { gloss: 0.7 }).at(0.32, 0).z(a).y(side > 0 ? 0.3 : Math.PI - 0.3).size(Math.max(0.05, k)).at(0, y, 0);
      return all(
        solid(lathe(polygon([[0, -0.86], [0.31, -0.86], [0.42, -0.36], [0.5, -0.36], [0.5, -0.2], [0, -0.2]]), 0.02), rgb('#d8622b'), PLASTIC),
        solid(tube(0.42, 0.03), rgb('#4a2a18'), MATTE).at(0, -0.17),
        solid(rod([0, -0.2, 0], [0, -0.2 + 0.82 * grown, 0], 0.055, 0.04), LEAF),
        leaf(1, -0.2 + 0.36 * grown, grown * 1.1, 0.45), leaf(-1, -0.2 + 0.5 * grown, grown * 1.05, 0.5),
        leaf(1, -0.2 + 0.8 * grown, ease(grown, 0.5, 1) * 0.85, 0.8), leaf(-1, -0.2 + 0.8 * grown, ease(grown, 0.6, 1) * 0.8, 0.95),
      ).y(sway(t, 0.25)).at(0, 0.03);
    },
  },
  cocktail: {
    tile: '#5c2a55', frames: 12, tilt: 0.3,
    draw: (t) => {
      const drink = lathe(polygon([[0, 0.5], [0.6, 0.5], [0, -0.1]]), 0.005);
      const bubbles = [0, 1, 2].map((i) => {
        const up = (t + i / 3) % 1;
        return solid(ball(0.05), rgb('#d6ffb8'), glow(0.6)).at([-0.16, 0.12, -0.02][i], 0.54 + 0.36 * up, 0.12).size(1);
      });
      return all(
        solid(cut(lathe(polygon([[0, -0.2], [0.05, -0.2], [0.8, 0.62], [0.74, 0.62], [0, -0.12]]), 0.012), ball(0.01)), rgb('#dff2ff'), GLASS),
        solid(join(shift(tube(0.045, 0.34), 0, -0.48), shift(tube(0.4, 0.035), 0, -0.84)), rgb('#e6f4ff'), PLASTIC),
        solid(drink, (_, y) => mix(rgb('#1fae4a'), rgb('#a6f03c'), ease(y, 0, 0.5)), { gloss: 0.9, glow: 0.3 }),
        solid(rod([-0.22, 0.3, 0.1], [0.56, 0.98, 0], 0.03), YELLOW),
        solid(ball(0.14), RED).at(0.02, 0.56, 0.14),
        ...bubbles,
      ).z(sway(t, 0.1)).at(-0.03, 0.02);
    },
  },
  check: {
    tile: '#1c5a34', frames: 12,
    draw: (t) => solid(sheet(line(CHECK, 0.17), 0.19, 0.07), (_, __, z) => (Math.abs(z) > 0.13 ? WHITE : rgb('#8ff0b0')), { gloss: 0.8 }).y(sway(t, 0.8)).at(0, -0.04),
  },
  shield: {
    tile: '#6b3a12', frames: 12, tilt: 0.12,
    draw: (t) => {
      const outline = (k: number): Point[] => [[-0.7, 0.72], [0, 0.82], [0.7, 0.72], [0.68, 0.05], [0.42, -0.48], [0, -0.86], [-0.42, -0.48], [-0.68, 0.05]].map(([x, y]) => [x * k, y * k]);
      const dome = (z: number, x: number, y: number) => z + 0.16 * (x * x + y * y);
      const rim = sheet(polygon(outline(1)), 0.1, 0.05);
      const face = sheet(polygon(outline(0.8)), 0.15, 0.03);
      return all(
        solid((x, y, z) => rim(x, y, dome(z, x, y)) * 0.88, SILVER, METAL),
        solid((x, y, z) => face(x, y, dome(z, x, y)) * 0.88, (x, y) => (x * (y - 0.02) > 0 ? BLUE : CYAN), { gloss: 0.8 }),
        solid(ball(0.13), GOLD, METAL).at(0, 0.02, 0.14),
      ).y(sway(t, 0.65));
    },
  },
  plug: {
    tile: '#203f6b', frames: 12, tilt: 0.2,
    draw: (t) => {
      const push = bump(t, 0.1, 0.9);
      const spark = bump(t, 0.35, 0.7);
      return all(
        all(
          solid(join(shift(box(0.075, 0.24, 0.045, 0.02), -0.24, 0.34), shift(box(0.075, 0.24, 0.045, 0.02), 0.24, 0.34)), GOLD, METAL),
          solid(lathe(polygon([[0, 0.16], [0.46, 0.16], [0.46, -0.1], [0.2, -0.42], [0.12, -0.6], [0, -0.6]]), 0.05), CYAN, PLASTIC),
          solid(join(rod([0, -0.6, 0], [0, -1.1, 0], 0.075)), DARK),
        ).at(0, -0.14 + push * 0.18),
        solid(cut(box(0.62, 0.14, 0.32, 0.07), join(shift(box(0.1, 0.4, 0.07, 0.01), -0.24, -0.1), shift(box(0.1, 0.4, 0.07, 0.01), 0.24, -0.1))), WHITE).at(0, 0.78),
        ...(spark > 0.15 ? [-0.62, 0.62].map((x) => solid(sheet(polygon(star(4, 0.26 * spark, 0.07 * spark)), 0.02, 0.005), YELLOW, glow(2)).z(x + spark).at(x, 0.44, 0.35)) : []),
      ).y(-0.3 + sway(t, 0.12));
    },
  },
  mask: {
    tile: '#2a5a3a', frames: 18, hold: 0, tilt: 0.06,
    draw: (t) => {
      // One side laughs and the other side cries. Each side stays for a moment.
      const angle = (ease(t, 0.25, 0.5) + ease(t, 0.75, 1)) * Math.PI;
      const shape = melt(0.2, shift(egg(0.78, 0.62, 0.36), 0, 0.16), shift(egg(0.66, 0.62, 0.34), 0, -0.2));
      return solid(shape, (x, y, z) => {
        const happy = z > 0;
        const u = Math.abs(x);
        if (happy ? Math.abs(Math.hypot(u - 0.31, y - 0.14) - 0.16) < 0.055 && y > 0.14 : Math.hypot((u - 0.31) / 1.1, (y - 0.2) * (y > 0.2 + (0.31 - u) * 0.5 ? 2.4 : 1)) < 0.12) return DARK;
        const bend = happy ? -0.36 + 0.95 * u * u : -0.32 - 0.8 * u * u;
        const open = (happy ? 0.17 : 0.1) * Math.sqrt(Math.max(0, 1 - (u / 0.5) ** 2));
        if (u < 0.5 && Math.abs(y - bend) < open) return happy && y > bend + open * 0.35 ? WHITE : happy ? rgb('#8a1022') : DARK;
        if (!happy && x > 0 && Math.hypot((x - 0.4) * 1.3, y + 0.06 + 0.5 * Math.abs(x - 0.4)) < 0.1) return WHITE;
        return happy ? YELLOW : rgb('#8fb4ff');
      }, { gloss: 0.7 }).y(angle);
    },
  },
  services: {
    tile: '#0f5a54', frames: 12, tilt: 0.5,
    draw: (t) => {
      const spots: Point[] = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];
      const way = (t % 1) * 4;
      const i = Math.floor(way);
      const [a, b] = [spots[i % 4], spots[(i + 1) % 4]];
      const k = way - i;
      return all(
        ...spots.map(([x, y], n) => solid(box(0.27, 0.27, 0.27, 0.07), n % 2 ? rgb('#e9fbff') : CYAN, { gloss: 0.7, glow: 0.25 * bump((way - n + 4.5) % 4, 0, 1) }).at(x, y)),
        solid(join(...spots.map(([x, y], n) => rod([x, y, 0], [spots[(n + 1) % 4][0], spots[(n + 1) % 4][1], 0], 0.055))), SILVER, METAL),
        solid(ball(0.13), YELLOW, glow(1)).at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0),
      ).size(0.95).y(0.55 + sway(t, 0.12));
    },
  },
  bolt: {
    tile: '#4a2b8c', frames: 14, hold: 6, tilt: 0.12,
    draw: (t) => {
      const flash = bump(t, 0.55, 0.7) + bump(t, 0.78, 0.95);
      return solid(sheet(polygon([[0.2, 0.92], [-0.5, -0.06], [-0.06, -0.06], [-0.26, -0.92], [0.5, 0.2], [0.06, 0.2], [0.42, 0.92]]), 0.17, 0.05), (_, y) => mix(ORANGE, YELLOW, ease(y, -0.8, 0.3)), { gloss: 0.8, glow: 0.12 + flash * 1.2 }).y(sway(t, 0.75));
    },
  },
  exchange: {
    tile: '#1f3f7a', frames: 12, tilt: 0.2,
    draw: (t) => {
      const arrow = sheet(polygon([[0.72, 0], [0.26, 0.34], [0.26, 0.13], [-0.66, 0.13], [-0.66, -0.13], [0.26, -0.13], [0.26, -0.34]]), 0.13, 0.05);
      return all(
        solid(arrow, CYAN, { gloss: 0.8, glow: 0.1 }).at(sway(t, 0.16), 0.38, 0.12),
        solid(arrow, ORANGE, { gloss: 0.8, glow: 0.1 }).y(Math.PI).at(-sway(t, 0.16), -0.38, -0.12),
      ).y(-0.32 + sway(t + 0.25, 0.12));
    },
  },
  shop: {
    tile: '#254a6b', frames: 12, tilt: 0.28,
    draw: (t) =>
      all(
        solid(box(0.78, 0.55, 0.45, 0.03), (x, y, z) => {
          if (z < 0.4) return rgb('#d9c9a4');
          if (x > 0.18 && x < 0.6 && y < 0.3) return Math.hypot(x - 0.27, y + 0.14) < 0.05 ? GOLD : rgb('#a3521f');
          if (x > -0.64 && x < 0.04 && y > -0.3 && y < 0.3) return Math.abs(x + 0.3) < 0.025 || Math.abs(y) < 0.025 ? WHITE : rgb('#8fe6ff');
          return rgb('#f4e4bd');
        }, PLASTIC).at(0, -0.28),
        solid(box(0.86, 0.055, 0.36, 0.03), (x) => (Math.floor((x + 3.01) / 0.215) % 2 ? RED : WHITE), PLASTIC).x(0.52).at(0, 0.3, 0.52),
        solid(box(0.84, 0.09, 0.5, 0.03), rgb('#b8472e')).at(0, 0.36, -0.02),
        solid(box(0.44, 0.17, 0.06, 0.04), YELLOW, glow(0.35 + 0.3 * Math.sin(t * TAU * 2))).at(0, 0.62, 0.2),
        solid(box(0.98, 0.05, 0.75, 0.03), rgb('#7c88a8'), MATTE).at(0, -0.86, 0.1),
      ).size(0.92).y(sway(t, 0.5)).at(0, 0.08),
  },
  bricks: {
    tile: '#5a2350', frames: 14, hold: 9, tilt: 0.24,
    draw: (t) => {
      const wall: [x: number, y: number, half: number][] = [[-0.42, -0.5, 0.4], [0.42, -0.5, 0.4], [-0.63, -0.1, 0.19], [0, -0.1, 0.4], [0.63, -0.1, 0.19], [-0.42, 0.3, 0.4], [0.42, 0.3, 0.4]];
      return all(
        ...wall.map(([x, y, half], i) => {
          const wait = t && i > 2 ? 1 - ease(t, (i - 3) * 0.16, (i - 3) * 0.16 + 0.3) : 0;
          return solid(box(half, 0.175, 0.26, 0.05), i % 3 ? rgb('#e2622c') : rgb('#f08040'), { gloss: 0.35 }).z(wait * 0.6).at(x, y + wait * 1.9);
        }),
      ).y(-0.42).at(0, 0.08);
    },
  },
  cube: {
    tile: '#1a2c5c', frames: 12, tilt: 0.56,
    draw: (t) =>
      solid(box(0.58, 0.58, 0.58, 0.08), (x, y, z) => {
        const [a, b, c] = [Math.abs(x), Math.abs(y), Math.abs(z)];
        const top = b > a && b > c;
        const [u, v] = top ? [a, c] : a > c ? [b, c] : [a, b];
        if (Math.max(u, v) < 0.3 && !(Math.max(u, v) < 0.17)) return WHITE;
        return top ? rgb('#cfd8ff') : a > c ? CYAN : BLUE;
      }, { gloss: 0.8 }).y(Math.PI / 4 + t * Math.PI),
  },
  lips: {
    tile: '#5a1840', frames: 12, tilt: 0.05,
    draw: (t) => {
      const kiss = bump(t, 0.25, 0.75);
      const wide = 1 - 0.3 * kiss;
      const gap = 0.1 * (1 - kiss);
      const lip = rgb('#ee1c46');
      return all(
        solid(melt(0.05, shift(egg(0.44, 0.22, 0.26), -0.3 * wide, 0.18 + gap), shift(egg(0.44, 0.22, 0.26), 0.3 * wide, 0.18 + gap)), lip, { gloss: 0.95 }).squash(wide, 1 + kiss * 0.15),
        solid(egg(0.58, 0.24, 0.3), lip, { gloss: 0.95 }).squash(wide, 1 + kiss * 0.1).at(0, -0.2 - gap, 0.02),
        solid(egg(0.6, 0.16, 0.12), (_, y) => (y > -0.02 ? WHITE : rgb('#4a0a1c')), PLASTIC).squash(wide, 1).at(0, 0, -0.02),
      ).size(1.02 + kiss * 0.12).y(sway(t, 0.2)).at(0, 0, kiss * 0.2);
    },
  },
  'red-green': {
    tile: '#222a55', frames: 12,
    draw: (t) => {
      const k = Math.cos(t * TAU);
      return all(
        solid(join(word([[-0.3, 0.3], [0.3, -0.3]], 0.12, 0.13), word([[0.3, 0.3], [-0.3, -0.3]], 0.12, 0.13)), RED, { gloss: 0.8, glow: 0.12 + Math.max(0, -k) * 0.35 }).size(1 - k * 0.16).y(sway(t, 0.5)).at(-0.42, 0.36, -0.1),
        solid(sheet(line(CHECK, 0.17), 0.16, 0.06), GREEN, { gloss: 0.8, glow: 0.12 + Math.max(0, k) * 0.35 }).size(0.7 * (1 + k * 0.16)).y(-sway(t, 0.5)).at(0.36, -0.36, 0.14),
      );
    },
  },
  agreed: {
    tile: '#164a5a', frames: 12, hold: 4, tilt: 0.16,
    draw: (t) => {
      const pop = 1 + 0.22 * bump(t, 0.1, 0.5);
      return all(
        solid(melt(0.08, box(0.86, 0.56, 0.17, 0.16), shift(sheet(polygon([[-0.3, 0.2], [0.16, 0.2], [-0.4, -0.5]]), 0.13, 0.05), -0.14, -0.6)), WHITE, { gloss: 0.6 }).at(0, 0.18),
        solid(sheet(line(CHECK, 0.17), 0.12, 0.05), GREEN, { gloss: 0.8, glow: 0.15 }).size(0.62 * pop).at(0, 0.2, 0.22),
      ).y(sway(t, 0.4));
    },
  },
  loop: {
    tile: '#1c5570', frames: 12, tilt: 0.3,
    draw: (t) =>
      all(
        ...[0, Math.PI].map((side) => {
          const path = arc(0.6, 0.25, 2.55, 12);
          return solid(join(sheet(line(path, 0.13), 0.13, 0.05), shift(sheet(polygon([[0.33, 0.06], [-0.33, 0.06], [0, -0.4]]), 0.13, 0.04), 0.6, 0.16)), side ? rgb('#8df0a0') : GREEN, { gloss: 0.8 }).z(side);
        }),
      ).z(-t * Math.PI * 2).y(-0.35),
  },
  team: {
    tile: '#273a86', frames: 12, tilt: 0.24,
    draw: (t) =>
      all(
        person(CYAN).at(-0.58, -0.1 + 0.2 * bump(t, 0.02, 0.33), 0),
        person(GREEN).at(0.58, -0.1 + 0.2 * bump(t, 0.68, 0.99), 0),
        person(YELLOW).size(1.25).at(0, -0.06 + 0.2 * bump(t, 0.35, 0.66), 0.3),
      ).y(sway(t, 0.12)),
  },
};
