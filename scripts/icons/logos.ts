// The technology logos as solids. The flat logos come from the package "simple-icons" (CC0). They are trademarks of their
// owners and only name the technology here.
import * as brands from 'simple-icons';
import type { Scene } from './scenes.ts';
import { TAU, all, clamp, ease, mix, rgb, solid, type Point, type Shape, type Solid } from './shapes.ts';

/** How each logo moves. A logo that is not in this list swings. */
type Motion = 'swing' | 'turn' | 'wheel' | 'hop' | 'beat' | 'shake' | 'float';
const MOTION: Record<string, Motion> = {
  quarkus: 'beat', springboot: 'turn', hibernate: 'turn', openapiinitiative: 'wheel', typescript: 'hop', javascript: 'hop', angular: 'turn',
  apachekafka: 'beat', redis: 'hop', googlebigquery: 'float', googlecloud: 'float', flyway: 'turn', kubernetes: 'wheel', redhatopenshift: 'wheel',
  docker: 'float', prometheus: 'beat', grafana: 'wheel', datadog: 'shake', git: 'turn', bitbucket: 'hop', githubactions: 'beat', gitlab: 'beat',
  argo: 'float', jira: 'turn', opsgenie: 'shake', junit5: 'turn', jest: 'shake', sonarqubeserver: 'beat', gatling: 'hop',
};
const MOVES: Record<Motion, { frames: number; hold?: number; move: (logo: Solid, t: number) => Solid }> = {
  swing: { frames: 12, move: (logo, t) => logo.y(Math.sin(t * TAU) * 0.62) },
  turn: { frames: 14, hold: 8, move: (logo, t) => logo.y(ease(t) * TAU) },
  wheel: { frames: 14, move: (logo, t) => logo.z(-ease(t) * TAU).y(-0.38) },
  hop: {
    frames: 12,
    hold: 4,
    move: (logo, t) => {
      const up = t > 0.15 && t < 0.7 ? Math.sin(((t - 0.15) / 0.55) * Math.PI) : 0;
      const flat = t > 0 && t <= 0.15 ? 0.14 : t >= 0.7 && t < 0.85 ? 0.12 : 0;
      return logo.at(0, 0.8).squash(1 + flat * 0.6, 1 - flat).at(0, -0.8 + up * 0.2).y(up * -0.5);
    },
  },
  beat: { frames: 10, hold: 2, move: (logo, t) => logo.size(1 + 0.13 * Math.sin(t * Math.PI) ** 2).y(Math.sin(t * TAU) * 0.3) },
  shake: { frames: 12, hold: 5, move: (logo, t) => logo.z(Math.sin(t * TAU * 2) * 0.3 * (1 - t)).y(-0.25) },
  float: { frames: 12, move: (logo, t) => logo.y(Math.sin(t * TAU) * 0.4).at(0, Math.sin(t * TAU + 1.5) * 0.08) },
};

const NUMBER = '[-+]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[-+]?\\d+)?';
const ARC = new RegExp(['', NUMBER, NUMBER, NUMBER, '[01]', '[01]', NUMBER, NUMBER].map((one) => one && `(${one})`).join('[\\s,]*'), 'g');

/** The outline of an SVG path as closed lines. */
function outline(path: string): Point[][] {
  const lines: Point[][] = [];
  let points: Point[] = [];
  let [x, y, sx, sy, cx, cy] = [0, 0, 0, 0, 0, 0];
  let last = '';
  const curve = (at: (k: number) => Point, steps = 10) => {
    for (let i = 1; i <= steps; i++) points.push(at(i / steps));
    [x, y] = points.at(-1)!;
  };
  const cubic = (x1: number, y1: number, x2: number, y2: number, ex: number, ey: number) => {
    const [ax, ay] = [x, y];
    curve((k) => {
      const m = 1 - k;
      return [m ** 3 * ax + 3 * m * m * k * x1 + 3 * m * k * k * x2 + k ** 3 * ex, m ** 3 * ay + 3 * m * m * k * y1 + 3 * m * k * k * y2 + k ** 3 * ey];
    });
    [cx, cy] = [x2, y2];
  };
  const round = (rx: number, ry: number, tilt: number, large: number, sweep: number, ex: number, ey: number) => {
    if (!rx || !ry || (ex === x && ey === y)) return void curve(() => [ex, ey], 1);
    const a = (tilt * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [dx, dy] = [(x - ex) / 2, (y - ey) / 2];
    const [px, py] = [c * dx + s * dy, c * dy - s * dx];
    const grow = Math.max(1, Math.sqrt((px / rx) ** 2 + (py / ry) ** 2));
    [rx, ry] = [Math.abs(rx) * grow, Math.abs(ry) * grow];
    const rest = Math.max(0, (rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px) / (rx * rx * py * py + ry * ry * px * px));
    const k = Math.sqrt(rest) * (large === sweep ? -1 : 1);
    const [qx, qy] = [(k * rx * py) / ry, (-k * ry * px) / rx];
    const [mx, my] = [c * qx - s * qy + (x + ex) / 2, s * qx + c * qy + (y + ey) / 2];
    const from = Math.atan2((py - qy) / ry, (px - qx) / rx);
    let by = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - from;
    if (sweep && by < 0) by += TAU;
    if (!sweep && by > 0) by -= TAU;
    curve((i) => {
      const [u, v] = [rx * Math.cos(from + by * i), ry * Math.sin(from + by * i)];
      return [mx + c * u - s * v, my + s * u + c * v];
    }, Math.max(3, Math.ceil(Math.abs(by) * 5)));
    points[points.length - 1] = [ex, ey];
    [x, y] = [ex, ey];
  };
  for (const [, command, rest] of path.matchAll(/([a-z])([^a-z]*)/gi)) {
    const low = command.toLowerCase();
    const near = command === low;
    // The two flags of an arc can stand together with the next number: "a1 1 0 01.5.5".
    const values = low === 'a' ? [...rest.matchAll(ARC)].flatMap((m) => m.slice(1).map(Number)) : (rest.match(new RegExp(NUMBER, 'g')) ?? []).map(Number);
    const size = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 }[low]!;
    if (low === 'z') {
      lines.push(points);
      points = [];
      [x, y] = [sx, sy];
    }
    for (let i = 0; size && i + size <= values.length; i += size) {
      const v = values.slice(i, i + size);
      const [ox, oy] = near ? [x, y] : [0, 0];
      if (low === 'm' && !i) {
        if (points.length) lines.push(points);
        [x, y] = [v[0] + ox, v[1] + oy];
        [sx, sy] = [x, y];
        points = [[x, y]];
      } else {
        if (!points.length) points = [[x, y]];
        if (low === 'm' || low === 'l') curve(() => [v[0] + ox, v[1] + oy], 1);
        else if (low === 'h') curve(() => [v[0] + ox, y], 1);
        else if (low === 'v') curve(() => [x, v[0] + oy], 1);
        else if (low === 'c') cubic(v[0] + ox, v[1] + oy, v[2] + ox, v[3] + oy, v[4] + ox, v[5] + oy);
        else if (low === 's') {
          const [px, py] = 'cs'.includes(last) ? [2 * x - cx, 2 * y - cy] : [x, y];
          cubic(px, py, v[0] + ox, v[1] + oy, v[2] + ox, v[3] + oy);
        } else if (low === 'q' || low === 't') {
          const [px, py] = low === 'q' ? [v[0] + ox, v[1] + oy] : 'qt'.includes(last) ? [2 * x - cx, 2 * y - cy] : [x, y];
          const [ex, ey] = low === 'q' ? [v[2] + ox, v[3] + oy] : [v[0] + ox, v[1] + oy];
          const [ax, ay] = [x, y];
          curve((k) => [(1 - k) ** 2 * ax + 2 * (1 - k) * k * px + k * k * ex, (1 - k) ** 2 * ay + 2 * (1 - k) * k * py + k * k * ey]);
          [cx, cy] = [px, py];
        } else if (low === 'a') round(v[0], v[1], v[2], v[3], v[4], v[5] + ox, v[6] + oy);
      }
      last = low;
    }
    last = low;
  }
  if (points.length) lines.push(points);
  return lines.filter((one) => one.length > 2);
}

/** The distance to the logo, measured once on a fine grid. The logo is 24 units wide, and the solid is 1.7. */
function plate(path: string): (x: number, y: number) => number {
  const lines = outline(path);
  const edges = lines.flatMap((points) => points.map((p, i) => [...p, ...points[(i + 1) % points.length]]));
  const N = 144;
  const [low, step] = [-3, 30 / (N - 1)];
  const grid = new Float32Array(N * N);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const [x, y] = [low + i * step, low + j * step];
      let best = Infinity;
      let turns = 0;
      for (const [ax, ay, bx, by] of edges) {
        const [ex, ey] = [bx - ax, by - ay];
        const k = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
        best = Math.min(best, (x - ax - ex * k) ** 2 + (y - ay - ey * k) ** 2);
        if (ay <= y !== by <= y && x < ax + ((y - ay) / ey) * ex) turns += by > ay ? 1 : -1;
      }
      grid[j * N + i] = Math.sqrt(best) * (turns ? -1 : 1);
    }
  }
  const scale = 1.7 / 24;
  return (x, y) => {
    const u = clamp((x / scale + 12 - low) / step, 0, N - 1.001);
    const v = clamp((12 - y / scale - low) / step, 0, N - 1.001);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const at = j * N + i;
    const d = (grid[at] * (1 - a) + grid[at + 1] * a) * (1 - b) + (grid[at + N] * (1 - a) + grid[at + N + 1] * a) * b;
    return d * scale + Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - 1.05);
  };
}

/** How bright a colour looks, from 0 to 1. */
const light = (hex: string) => {
  const [r, g, b] = rgb(`#${hex}`);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function logo(slug: string): (Scene & { source: string }) | undefined {
  const brand = Object.values(brands).find((item) => item.slug === slug);
  if (!brand) return undefined;
  const bright = light(brand.hex);
  const tile = bright < 0.03 ? '#39406e' : `#${brand.hex}`;
  const white = rgb('#f6f7ff');
  const navy = rgb('#1b1e3d');
  const motion = MOTION[slug] ?? 'swing';
  const { frames, hold, move } = MOVES[motion];
  // A logo that turns shows its back. The back is a second logo, so people can always read it.
  const back = motion === 'turn';
  const flat = lazy(() => plate(brand.path));
  const slab = (grow: number, half: number, round: number): Shape => (x, y, z) => {
    const shape = flat();
    const a = (back ? (Math.abs(z) < 0.03 ? Math.min(shape(x, y), shape(-x, y)) : shape(z < 0 ? -x : x, y)) : shape(x, y)) - grow + round;
    const b = Math.abs(z) - half + round;
    return (Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - round) * (back ? 0.7 : 0.95);
  };
  // In the glass cube there is no wall, so the logo has its own colour and a border. Dark logos become white.
  const [face, border] = bright < 0.03 ? [white, rgb('#39406e')] : bright > 0.6 ? [rgb(tile), navy] : [rgb(tile), white];
  const color = lazy(() => all(solid(slab(0.06, 0.09, 0.03), border, { gloss: 0.7, glow: 0.05 }), solid(slab(0, 0.16, 0.02), face, { gloss: 0.7, glow: 0.12 })));
  // The banner has a wall in the colour of the logo.
  const front = bright > 0.6 ? navy : white;
  const side = mix(rgb(tile), front, 0.45);
  const plain = lazy(() => solid(slab(0, 0.15, 0.022), (_, __, z) => (Math.abs(z) > 0.12 ? front : side), { gloss: 0.75, glow: 0.05 }));
  return { tile, frames, hold, tilt: 0.16, draw: (t) => move(color(), t), wide: (t) => move(plain(), t), source: brand.path + tile + motion };
}
/** Make a value one time, when something needs it. */
function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}
