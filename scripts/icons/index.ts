// Makes the pictures of the memory cards: public/icons/<name>.png has all frames of the small icon side by side, and
// public/icons/<name>-wide.png is the large view for the banner. src/cv/icons.json has the colour and the number of frames.
// The files are in git, because they need some time. The script makes only the pictures that are new or different.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cv } from '../../src/cv/data.ts';
import { logo } from './logos.ts';
import { draw, strip } from './render.ts';
import { SCENES } from './scenes.ts';

const SIZE = 64;
const WIDE = { width: 112, height: 88 };
const COLORS = 128;
const folder = new URL('../../public/icons/', import.meta.url);
const list = new URL('../../src/cv/icons.json', import.meta.url);

type Item = { tile: string; frames: number; stamp: string };
const find = (name: string) => {
  const found = SCENES[name] ?? logo(name);
  if (!found) throw new Error(`No icon with the name "${name}"`);
  return found;
};

function make(name: string) {
  const { frames, hold = 0, tilt, draw: scene, wide: other = scene } = find(name);
  const all = Array.from({ length: frames }, (_, i) => draw(scene(i / frames), { width: SIZE, height: SIZE }, tilt));
  const icon = strip([...Array(hold).fill(all[0]), ...all], SIZE, SIZE, COLORS);
  // The banner shows the same thing from the left and from above, larger than its frame.
  const wide = draw(other(0).y(0.5), { ...WIDE, half: 0.86, x: 0.24, y: 0 }, (tilt ?? 0.26) + 0.12, true);
  writeFileSync(new URL(`${name}.png`, folder), icon);
  writeFileSync(new URL(`${name}-wide.png`, folder), strip([wide], WIDE.width, WIDE.height, 255));
}

if (isMainThread) {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  const shared = [read('render.ts'), read('shapes.ts'), read('index.ts')].join();
  const helpers = read('scenes.ts').split('export const SCENES')[0];
  const old: Record<string, Item> = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {};
  const names = [...new Set([...cv.experience, ...cv.keyProjects, ...[...cv.records, ...cv.skills].flatMap(({ items }) => items as { icon: string }[])].map((item) => item.icon))].sort();
  const items = Object.fromEntries(
    names.map((name): [string, Item] => {
      const one = find(name);
      const source = 'source' in one ? String(one.source) + read('logos.ts') : helpers + String(one.draw) + String(one.wide) + one.frames + one.hold + one.tilt;
      const stamp = createHash('sha1').update(shared + source).digest('hex').slice(0, 10);
      return [name, { tile: one.tile, frames: one.frames + (one.hold ?? 0), stamp }];
    }),
  );
  mkdirSync(folder, { recursive: true });
  const files = new Set(names.flatMap((name) => [`${name}.png`, `${name}-wide.png`]));
  for (const file of readdirSync(folder)) if (!files.has(file)) rmSync(new URL(file, folder));
  const todo = names.filter((name) => old[name]?.stamp !== items[name].stamp || !existsSync(new URL(`${name}-wide.png`, folder)));
  if (todo.length) {
    const begin = performance.now();
    const queue = [...todo];
    await Promise.all(
      Array.from({ length: Math.min(todo.length, Math.max(1, availableParallelism() - 2)) }, () =>
        new Promise<void>((done, fail) => {
          const worker = new Worker(new URL(import.meta.url));
          const next = () => {
            const name = queue.shift();
            if (name) worker.postMessage(name);
            else void worker.terminate().then(() => done());
          };
          worker.on('message', next).on('error', fail);
          next();
        }),
      ),
    );
    console.log(`icons: ${todo.length} pictures in ${Math.round((performance.now() - begin) / 1000)} s`);
  }
  writeFileSync(list, `${JSON.stringify(items, null, 1)}\n`);
} else {
  parentPort!.on('message', (name: string) => {
    make(name);
    parentPort!.postMessage(name);
  });
}
