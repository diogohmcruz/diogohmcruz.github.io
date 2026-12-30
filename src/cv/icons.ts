// Runs in Node, at build time: the HTML and the styles of the pictures that scripts/icons makes.
import { readFileSync } from 'node:fs';

const LIST = new URL('./icons.json', import.meta.url);
const read = (): Record<string, { tile: string; frames: number }> => JSON.parse(readFileSync(LIST, 'utf8'));
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function tile(name: string): string {
  const found = read()[name];
  if (!found) throw new Error(`No picture with the name "${name}". Run "npm run icons".`);
  return found.tile;
}

/** The small moving picture on a cube. */
export const icon = (name: string) => `<b class="art icon-${name}" data-icon="${name}" style="--tile:${tile(name)}" aria-hidden="true"></b>`;

/** The wide picture in the details, like the title of a game: the same thing from a different side, and a short name. */
export const banner = (name: string, title: string) =>
  `<div class="poster wide-${name}" data-icon="${name}-wide" style="--tile:${tile(name)}" aria-hidden="true"><svg viewBox="0 0 96 32">${lettering(title)}</svg></div>`;

/** The name in one, two or three lines, as large as possible. */
function lettering(title: string): string {
  const [left, width, height] = [38, 55, 27];
  const words = title.toUpperCase().split(' ');
  const wide = (text: string) => [...text].reduce((sum, c) => sum + (/[MW]/.test(c) ? 0.92 : /[I.,'/ ]/.test(c) ? 0.36 : /[CDGNOQU]/.test(c) ? 0.76 : 0.68), 0);
  const breaks = Array.from({ length: 2 ** (words.length - 1) }, (_, bits) =>
    words.reduce<string[]>((lines, word, i) => (i && !((bits >> (i - 1)) & 1) ? [...lines.slice(0, -1), `${lines.at(-1)} ${word}`] : [...lines, word]), []),
  );
  const size = (lines: string[]) => Math.min(width / Math.max(...lines.map(wide)), height / (lines.length * 0.98), 17);
  const lines = breaks.filter((one) => one.length <= 3).sort((a, b) => size(b) - size(a))[0];
  const font = size(lines);
  return lines
    .map((text, i) => {
      const y = 16 + (i - (lines.length - 1) / 2) * font * 0.98 + font * 0.36;
      return `<text x="${left + width / 2}" y="${y.toFixed(1)}" font-size="${font.toFixed(1)}">${esc(text)}</text>`;
    })
    .join('');
}

/** One rule for each picture. The banner loads when its details are open. */
export const iconStyles = () =>
  Object.entries(read())
    .map(([name, { frames }]) => `.icon-${name}{--frames:${frames}}.js .icon-${name}::before{background-image:url(icons/${name}.png)}.on .wide-${name}::before,.on .wide-${name}::after{background-image:url(icons/${name}-wide.png)}`)
    .join('\n');
