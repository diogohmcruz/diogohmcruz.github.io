// Solids for the small 3D pictures. A shape is a function: it gives the distance from a point to the surface (negative = inside).
// A picture fits in a box from -1 to 1. x goes to the right, y goes up, and z comes to the viewer.
export type Shape = (x: number, y: number, z: number) => number;
export type Color = readonly [number, number, number];
export type Paint = Color | ((x: number, y: number, z: number) => Color);
export type Point = [x: number, y: number];

/** How a surface answers to light: `gloss` = size of the bright dot, `metal` = mirror, `glow` = own light, `glass` = see-through. */
export interface Finish { gloss?: number; metal?: number; glow?: number; glass?: boolean }
export interface Part { shape: Shape; paint: Paint; finish: Finish }

export const TAU = Math.PI * 2;
export const PLASTIC: Finish = { gloss: 0.6 };
export const MATTE: Finish = { gloss: 0.12 };
export const METAL: Finish = { gloss: 0.9, metal: 1 };
export const GLASS: Finish = { gloss: 1, glass: true };
export const glow = (amount: number): Finish => ({ gloss: 0.4, glow: amount });

/** A colour from "#rrggbb", in linear light. */
export const rgb = (hex: string): Color =>
  [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as unknown as Color;
export const mix = (a: Color, b: Color, k: number): Color => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
/** A soft change from 0 to 1 while v goes from a to b. */
export const ease = (v: number, a = 0, b = 1) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// --- Flat shapes, for sheets and lathes ---

type Flat = (x: number, y: number) => number;

export function polygon(points: Point[]): Flat {
  const n = points.length;
  const px = Float64Array.from(points, (p) => p[0]);
  const py = Float64Array.from(points, (p) => p[1]);
  return (x, y) => {
    let best = Infinity;
    let inside = false;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ex = px[j] - px[i];
      const ey = py[j] - py[i];
      const wx = x - px[i];
      const wy = y - py[i];
      const k = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1));
      best = Math.min(best, (wx - ex * k) ** 2 + (wy - ey * k) ** 2);
      if (py[i] > y !== py[j] > y && x < (ex * wy) / ey + px[i]) inside = !inside;
    }
    return inside ? -Math.sqrt(best) : Math.sqrt(best);
  };
}
/** A thick line through some points. */
export function line(points: Point[], width: number): Flat {
  return (x, y) => {
    let best = Infinity;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1];
      const ex = points[i][0] - ax;
      const ey = points[i][1] - ay;
      const k = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
      best = Math.min(best, (x - ax - ex * k) ** 2 + (y - ay - ey * k) ** 2);
    }
    return Math.sqrt(best) - width;
  };
}
export const arc = (r: number, from: number, to: number, steps = 14): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

// --- Solid shapes ---

/** A flat shape with thickness: `half` in front of the middle and `half` behind it, with round edges. */
export const sheet = (flat: Flat, half: number, round = 0.03): Shape => (x, y, z) => {
  const a = flat(x, y) + round;
  const b = Math.abs(z) - half + round;
  return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - round;
};
/** A flat shape that turns around the y axis, like clay on a wheel. */
export const lathe = (flat: Flat, round = 0): Shape => (x, y, z) => flat(Math.hypot(x, z), y) - round;
export const ball = (r: number): Shape => (x, y, z) => Math.sqrt(x * x + y * y + z * z) - r;
export const egg = (rx: number, ry: number, rz: number): Shape => (x, y, z) => {
  const a = Math.hypot(x / rx, y / ry, z / rz);
  return a < 1e-6 ? -Math.min(rx, ry, rz) : (a * (a - 1)) / Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
};
export const box = (hx: number, hy: number, hz: number, round = 0.04): Shape => (x, y, z) => {
  const a = Math.abs(x) - hx + round;
  const b = Math.abs(y) - hy + round;
  const c = Math.abs(z) - hz + round;
  return Math.min(Math.max(a, b, c), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) - round;
};
/** A round column: it stands on the y axis. */
export const tube = (r: number, half: number, round = 0.03): Shape => (x, y, z) => {
  const a = Math.hypot(x, z) - r + round;
  const b = Math.abs(y) - half + round;
  return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - round;
};
/** A round plate that looks at the viewer. */
export const disc = (r: number, half: number, round = 0.03): Shape => {
  const shape = tube(r, half, round);
  return (x, y, z) => shape(x, z, y);
};
/** A ring that looks at the viewer. */
export const ring = (r: number, thick: number): Shape => (x, y, z) => Math.hypot(Math.hypot(x, y) - r, z) - thick;
/** A rod with round ends, from a to b. */
export function rod(a: [number, number, number], b: [number, number, number], r: number, end = r): Shape {
  const [ex, ey, ez] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const size = ex * ex + ey * ey + ez * ez;
  return (x, y, z) => {
    const k = clamp(((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / size);
    return Math.hypot(x - a[0] - ex * k, y - a[1] - ey * k, z - a[2] - ez * k) - r - (end - r) * k;
  };
}

export const join = (...shapes: Shape[]): Shape => (x, y, z) => {
  let d = Infinity;
  for (const shape of shapes) d = Math.min(d, shape(x, y, z));
  return d;
};
/** Join shapes with a soft corner, like clay. */
export const melt = (k: number, ...shapes: Shape[]): Shape => (x, y, z) => {
  let d = shapes[0](x, y, z);
  for (let i = 1; i < shapes.length; i++) {
    const e = shapes[i](x, y, z);
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - (h * h * k) / 4;
  }
  return d;
};
export const cut = (a: Shape, b: Shape): Shape => (x, y, z) => Math.max(a(x, y, z), -b(x, y, z));
export const both = (a: Shape, b: Shape): Shape => (x, y, z) => Math.max(a(x, y, z), b(x, y, z));
export const shift = (shape: Shape, dx: number, dy: number, dz = 0): Shape => (x, y, z) => shape(x - dx, y - dy, z - dz);

/** One or more parts that move together. Each method gives a new solid. */
export class Solid {
  readonly parts: Part[];
  constructor(parts: Part[]) {
    this.parts = parts;
  }
  private map(warp: <T>(f: (x: number, y: number, z: number) => T) => (x: number, y: number, z: number) => T, size = 1): Solid {
    return new Solid(
      this.parts.map(({ shape, paint, finish }) => {
        const moved = warp(shape);
        return { shape: size === 1 ? moved : (x, y, z) => moved(x, y, z) * size, paint: typeof paint === 'function' ? warp(paint) : paint, finish };
      }),
    );
  }
  at(dx: number, dy: number, dz = 0) {
    return this.map((f) => (x, y, z) => f(x - dx, y - dy, z - dz));
  }
  /** Turn around the x axis: the top comes to the viewer. */
  x(angle: number) {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return this.map((f) => (x, y, z) => f(x, c * y + s * z, c * z - s * y));
  }
  /** Turn around the y axis: the front goes to the right. */
  y(angle: number) {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return this.map((f) => (x, y, z) => f(c * x - s * z, y, s * x + c * z));
  }
  /** Turn around the z axis, against the clock. */
  z(angle: number) {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return this.map((f) => (x, y, z) => f(c * x + s * y, c * y - s * x, z));
  }
  /** Change the colours. The function gets the colour and the place, after all moves. */
  over(change: (color: Color, x: number, y: number, z: number) => Color) {
    return new Solid(
      this.parts.map((part) => {
        const { paint } = part;
        return { ...part, paint: (x, y, z) => change(typeof paint === 'function' ? paint(x, y, z) : paint, x, y, z) };
      }),
    );
  }
  size(k: number) {
    return this.map((f) => (x, y, z) => f(x / k, y / k, z / k), k);
  }
  /** A different size on each side, for a soft body. The distances are not exact, so keep it small. */
  squash(kx: number, ky: number) {
    return this.map((f) => (x, y, z) => f(x / kx, y / ky, z / kx), Math.min(kx, ky));
  }
}
export const solid = (shape: Shape, paint: Paint, finish: Finish = PLASTIC) => new Solid([{ shape, paint, finish }]);
export const all = (...solids: Solid[]) => new Solid(solids.flatMap((s) => s.parts));
