// Draws a solid as a small picture, with the light of a console menu from 2001: one strong warm lamp, blue light in the
// shadows, bright dots on plastic, and a false sky in the metal.
import { crc32, deflateSync } from 'node:zlib';
import type { Color, Finish, Part, Shape, Solid } from './shapes.ts';

type V = [number, number, number];
const unit = ([x, y, z]: V): V => {
  const size = Math.hypot(x, y, z) || 1;
  return [x / size, y / size, z / size];
};
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const EYE = 7;
const VIEW = 1.13; // half the width that the eye sees at z = 0
const FAR = 1.75; // everything is in a ball of this size
const RAYS = 4; // for each side of a dot, at the edges
const LAMP = unit([-0.5, 0.78, 0.62]);
const FILL = unit([0.85, -0.05, 0.5]);

/** A ball that contains a shape: its middle and its radius. It comes from a coarse grid of points, with a margin. */
function around(shape: Shape): number[] {
  const [N, wide] = [15, 2 * FAR];
  const step = wide / (N - 1);
  const [low, high] = [[9, 9, 9], [-9, -9, -9]];
  for (let i = 0; i < N ** 3; i++) {
    const p = [i % N, Math.floor(i / N) % N, Math.floor(i / N / N)].map((k) => k * step - FAR);
    if (shape(p[0], p[1], p[2]) > step * 0.9) continue;
    p.forEach((v, k) => {
      low[k] = Math.min(low[k], v);
      high[k] = Math.max(high[k], v);
    });
  }
  if (low[0] > high[0]) return [0, 0, 0, 9];
  return [...low.map((v, k) => (v + high[k]) / 2), Math.hypot(...low.map((v, k) => high[k] - v)) / 2 + step];
}

function scene(parts: Part[]) {
  const shapes = parts.map((part) => part.shape);
  // Each part is in a ball. When the ball is farther than the nearest part, the exact distance is not necessary.
  const balls = Float64Array.from(shapes.flatMap(around));
  let nearest = 0;
  const distance = (x: number, y: number, z: number) => {
    let best = Infinity;
    for (let i = 0; i < shapes.length; i++) {
      const far = best + balls[i * 4 + 3];
      if (far > 0 && (x - balls[i * 4]) ** 2 + (y - balls[i * 4 + 1]) ** 2 + (z - balls[i * 4 + 2]) ** 2 > far * far) continue;
      const d = shapes[i](x, y, z);
      if (d < best) {
        best = d;
        nearest = i;
      }
    }
    return best;
  };
  /** The place where a ray meets the solid, or null. */
  const hit = (from: V, dir: V, start: number, end: number): { p: V; t: number; part: Part } | null => {
    let t = start;
    for (let i = 0; i < 90 && t < end; i++) {
      const d = distance(from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t);
      if (d < 0.0015) return { p: [from[0] + dir[0] * t, from[1] + dir[1] * t, from[2] + dir[2] * t], t, part: parts[nearest] };
      t += d * 0.85;
    }
    return null;
  };
  const normal = ([x, y, z]: V): V => {
    const e = 0.004;
    const a = distance(x + e, y - e, z - e);
    const b = distance(x - e, y - e, z + e);
    const c = distance(x - e, y + e, z - e);
    const d = distance(x + e, y + e, z + e);
    return unit([a - b - c + d, -a - b + c + d, -a + b - c + d]);
  };
  /** From 0 (in the shadow) to 1 (in the light). */
  const lit = (p: V, n: V) => {
    let light = 1;
    for (let t = 0.05, i = 0; i < 14 && t < 1.6; i++) {
      const d = distance(p[0] + n[0] * 0.02 + LAMP[0] * t, p[1] + n[1] * 0.02 + LAMP[1] * t, p[2] + n[2] * 0.02 + LAMP[2] * t);
      if (d < 0.002) return 0;
      light = Math.min(light, (d * 7) / t);
      t += Math.max(0.04, d);
    }
    return light;
  };
  /** Corners get less light. */
  const open = (p: V, n: V) => {
    let sum = 0;
    for (const [step, k] of [[0.06, 3.2], [0.14, 1.7], [0.28, 0.8]]) sum += (step - distance(p[0] + n[0] * step, p[1] + n[1] * step, p[2] + n[2] * step)) * k;
    return Math.min(1, Math.max(0.25, 1 - sum));
  };
  return { hit, normal, lit, open };
}

/** The false sky: dark ground, a bright line, and blue air. */
function sky(y: number): V {
  if (y < -0.08) return [0.1 + 0.1 * (y + 1), 0.09 + 0.09 * (y + 1), 0.16 + 0.2 * (y + 1)];
  if (y < 0.22) return [1.25, 1.22, 1.2];
  const k = (y - 0.22) / 0.78;
  return [0.95 - 0.55 * k, 1 - 0.38 * k, 1.12 - 0.1 * k];
}

function shade(color: Color, { gloss = 0.5, metal = 0, glow = 0 }: Finish, n: V, v: V, light: number, open: number): V {
  const lamp = Math.max(0, dot(n, LAMP)) * light;
  const fill = Math.max(0, dot(n, FILL)) * open;
  const up = n[1] * 0.5 + 0.5;
  const half = unit([LAMP[0] + v[0], LAMP[1] + v[1], LAMP[2] + v[2]]);
  const spot = Math.max(0, dot(n, half)) ** (10 + gloss * 70) * gloss * (0.35 + 0.65 * light);
  const facing = Math.max(0, dot(n, v));
  const mirror = sky(2 * dot(n, v) * n[1] - v[1]);
  const edge = (1 - facing) ** 3 * (0.12 + 0.55 * gloss) * open;
  const body = 1 - 0.62 * metal;
  const warm: V = [1.62, 1.52, 1.36];
  const cool: V = [0.2, 0.3, 0.62];
  const high: V = [0.42, 0.46, 0.6];
  const low: V = [0.2, 0.15, 0.27];
  return [0, 1, 2].map((i) => {
    const around = (low[i] + (high[i] - low[i]) * up) * open;
    const surface = color[i] * (warm[i] * lamp + cool[i] * fill + around) * body;
    return surface + color[i] * mirror[i] * metal * (0.35 + 0.65 * open) * 1.15 + mirror[i] * edge * (metal ? color[i] : 1) + spot * 1.15 + color[i] * glow;
  }) as V;
}

/** Bright light becomes white slowly, and the dots go from linear light to the screen. */
const toScreen = (v: number) => {
  const soft = v < 0.7 ? v : 0.7 + 0.3 * (1 - Math.exp(-(v - 0.7) / 0.45));
  return Math.round(255 * Math.min(1, Math.max(0, soft)) ** (1 / 2.2));
};

/** The part of the scene that the picture shows: its size in dots, its middle, and half of its height. */
export interface Window { width: number; height: number; x?: number; y?: number; half?: number }

/** One picture: red, green, blue and alpha for each dot. `tilt` is how much the viewer looks from above. `wall` adds a shadow behind the solid. */
export function draw(model: Solid, { width, height, x: midX = 0, y: midY = 0, half = VIEW }: Window, tilt = 0.26, wall = false): Uint8Array {
  const { parts } = model.x(tilt);
  const body = scene(parts.filter((part) => !part.finish.glass));
  const clear = parts.some((part) => part.finish.glass) ? scene(parts.filter((part) => part.finish.glass)) : null;
  const from: V = [0, 0, EYE];

  interface Ray { color: V; alpha: number; part?: Part; n?: V }
  const ray = (px: number, py: number): Ray => {
    const dir = unit([((px / height) * 2 - width / height) * half + midX, (1 - (py / height) * 2) * half + midY, -EYE]);
    const middle = -dot(from, dir);
    const reach = FAR * FAR - (EYE * EYE - middle * middle);
    if (reach <= 0) return { color: [0, 0, 0], alpha: 0 };
    const [start, end] = [middle - Math.sqrt(reach), middle + Math.sqrt(reach)];
    const v: V = [-dir[0], -dir[1], -dir[2]];
    const found = body.hit(from, dir, start, end);
    const out: Ray = { color: [0, 0, 0], alpha: 0 };
    if (found) {
      const { p, part } = found;
      const n = body.normal(p);
      const paint = typeof part.paint === 'function' ? part.paint(p[0], p[1], p[2]) : part.paint;
      // Each ray is limited, so one very bright dot does not make a rough edge.
      out.color = shade(paint, part.finish, n, v, dot(n, LAMP) > 0 ? body.lit(p, n) : 0, body.open(p, n)).map((c) => Math.min(c, 1.6)) as V;
      out.alpha = 1;
      out.part = part;
      out.n = n;
    }
    const pane = clear?.hit(from, dir, start, found?.t ?? end);
    if (pane) {
      const n = clear!.normal(pane.p);
      const tint = typeof pane.part.paint === 'function' ? pane.part.paint(...pane.p) : pane.part.paint;
      const top = shade(tint, pane.part.finish, n, v, 1, 1);
      const shine = Math.max(0, dot(n, unit([LAMP[0] + v[0], LAMP[1] + v[1], LAMP[2] + v[2]]))) ** 60;
      const k = Math.min(1, 0.16 + 0.6 * (1 - Math.abs(dot(n, v))) ** 2 + shine);
      out.color = [0, 1, 2].map((i) => out.color[i] * out.alpha * (1 - k) + Math.min(top[i], 1.6) * k) as V;
      out.alpha += k - out.alpha * k;
      out.part = undefined;
    }
    return out;
  };

  const light = new Float64Array(width * height * 3);
  const cover = new Float64Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const add = (rays: Ray[]) => {
        const at = y * width + x;
        cover[at] = rays.reduce((sum, one) => sum + one.alpha, 0) / rays.length;
        for (let i = 0; i < 3; i++) light[at * 3 + i] = rays.reduce((sum, one) => sum + one.color[i], 0) / rays.length;
      };
      // Four rays are sufficient for a dot that is all on one smooth surface, or all empty.
      const four = [[0.15, 0.4], [0.6, 0.15], [0.85, 0.6], [0.4, 0.85]].map(([dx, dy]) => ray(x + dx, y + dy));
      const [first] = four;
      const same = four.every(
        (one) => one.part === first.part && one.alpha === first.alpha && (!one.n || dot(one.n, first.n!) > 0.93) && one.color.every((c, i) => Math.abs(c - first.color[i]) < 0.12),
      );
      if (same) add(four);
      else add(Array.from({ length: RAYS * RAYS }, (_, i) => ray(x + ((i % RAYS) + 0.5) / RAYS, y + (Math.floor(i / RAYS) + 0.5) / RAYS)));
    }
  }
  const shadow = wall ? soften(cover, width, height) : cover.map(() => 0);
  const out = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const a = cover[i];
    const under = (1 - a) * shadow[i] * 0.5;
    const total = a + under;
    if (total < 0.02) continue;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round((toScreen(a ? light[i * 3 + c] / a : 0) * a + (c === 2 ? 26 : 4) * under) / total);
    out[i * 4 + 3] = Math.round(total * 255);
  }
  return out;
}

/** The shadow of the solid on the wall behind it: lower, to the right, and soft. */
function soften(cover: Float64Array, width: number, height: number): Float64Array {
  const [dx, dy, r] = [Math.round(height * 0.045), Math.round(height * 0.07), Math.max(1, Math.round(height * 0.045))];
  let now = cover.map((_, i) => {
    const [x, y] = [(i % width) - dx, Math.floor(i / width) - dy];
    return x < 0 || y < 0 ? 0 : cover[y * width + x];
  });
  for (const step of [1, width, 1, width]) {
    now = now.map((_, i) => {
      let sum = 0;
      for (let k = -r; k <= r; k++) {
        const j = i + k * step;
        const same = step === 1 ? Math.floor(j / width) === Math.floor(i / width) : j >= 0 && j < width * height;
        if (same) sum += now[j];
      }
      return sum / (2 * r + 1);
    });
  }
  return now;
}

// --- The file: all frames side by side, with a small table of colours ---

/** The colours of the GameCube icons: 5 bits for red, green and blue; or 4 bits, and 3 bits for alpha. */
const round = (v: number, bits: number) => Math.round((v / 255) * (2 ** bits - 1)) * (255 / (2 ** bits - 1));

export function strip(frames: Uint8Array[], width: number, height: number, most = 255): Buffer {
  const wide = width * frames.length;
  const dots = new Uint32Array(wide * height);
  const count = new Map<number, number>();
  frames.forEach((frame, f) => {
    for (let i = 0; i < width * height; i++) {
      const [r, g, b, a] = frame.subarray(i * 4, i * 4 + 4);
      const solid = a > 238;
      const alpha = solid ? 255 : Math.round(round(a, 3));
      const bits = solid ? 5 : 4;
      const key = alpha ? ((Math.round(round(r, bits)) << 24) | (Math.round(round(g, bits)) << 16) | (Math.round(round(b, bits)) << 8) | alpha) >>> 0 : 0;
      dots[Math.floor(i / width) * wide + f * width + (i % width)] = key;
      if (key) count.set(key, (count.get(key) ?? 0) + 1);
    }
  });
  const table = palette(count, most);
  const place = new Map<number, number>([[0, 0]]);
  for (const key of count.keys()) {
    let [best, at] = [Infinity, 0];
    table.forEach((color, i) => {
      const d = [24, 16, 8, 0].reduce((sum, s) => sum + (((key >>> s) & 255) - ((color >>> s) & 255)) ** 2, 0);
      if (d < best) [best, at] = [d, i];
    });
    place.set(key, at + 1);
  }
  const rows = Buffer.alloc((wide + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < wide; x++) rows[y * (wide + 1) + 1 + x] = place.get(dots[y * wide + x])!;

  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(wide, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 3], 8); // 8 bits, with a table of colours
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('PLTE', Buffer.from([0, 0, 0, ...table.flatMap((c) => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255])])),
    chunk('tRNS', Buffer.from([0, ...table.map((c) => c & 255)])),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The best `most` colours: divide the largest group again and again, and use the mean of each group. */
function palette(count: Map<number, number>, most: number): number[] {
  const parts = (c: number) => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255, c & 255];
  const spread = (group: number[]) => {
    const all = group.map(parts);
    const wide = [0, 1, 2, 3].map((i) => Math.max(...all.map((c) => c[i])) - Math.min(...all.map((c) => c[i])));
    const axis = wide.indexOf(Math.max(...wide));
    return { axis, score: wide[axis] * Math.sqrt(group.reduce((sum, c) => sum + count.get(c)!, 0)) };
  };
  const groups = [[...count.keys()]].map((group) => ({ group, ...spread(group) }));
  while (groups.length < most) {
    groups.sort((a, b) => b.score - a.score);
    const { group, axis } = groups[0];
    if (group.length < 2 || !groups[0].score) break;
    group.sort((a, b) => parts(a)[axis] - parts(b)[axis]);
    const half = group.reduce((sum, c) => sum + count.get(c)!, 0) / 2;
    let [sum, at] = [0, 0];
    while (at < group.length - 1 && sum < half) sum += count.get(group[at++])!;
    groups.splice(0, 1, ...[group.slice(0, Math.max(1, at)), group.slice(Math.max(1, at))].filter((g) => g.length).map((g) => ({ group: g, ...spread(g) })));
  }
  return groups.map(({ group }) => {
    const total = group.reduce((sum, c) => sum + count.get(c)!, 0);
    const mean = [0, 1, 2, 3].map((i) => Math.round(group.reduce((sum, c) => sum + parts(c)[i] * count.get(c)!, 0) / total));
    return ((mean[0] << 24) | (mean[1] << 16) | (mean[2] << 8) | mean[3]) >>> 0;
  });
}
