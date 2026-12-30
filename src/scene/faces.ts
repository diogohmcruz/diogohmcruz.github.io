// Text on the cube, drawn on canvas.
import { CanvasTexture, LinearFilter } from 'three';
import type { Face } from '../types';

const FONT = '"M PLUS 1p", system-ui, sans-serif';

function texture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d')!;
  g.textBaseline = 'middle';
  draw(g);
  const result = new CanvasTexture(canvas);
  result.minFilter = LinearFilter;
  result.generateMipmaps = false;
  result.anisotropy = 8;
  return result;
}

/** White text with the short dark shadow of old television menus. */
function write(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, room: number) {
  g.font = `800 ${size}px ${FONT}`;
  const width = g.measureText(text).width;
  if (width > room) g.font = `800 ${(size * room) / width}px ${FONT}`;
  g.fillStyle = 'rgba(0, 0, 10, .6)';
  g.fillText(text, x + size * 0.06, y + size * 0.07);
  g.fillStyle = '#fff';
  g.fillText(text, x, y);
}

/** One label of the menu face. The plane is four times wider than it is high. */
export const labelTexture = (text: string) =>
  texture(1024, 256, (g) => {
    g.textAlign = 'center';
    write(g, text, 512, 132, 158, 1000);
  });

/** A section face: the title, and strips with a label and a value, or memory cards. */
export const faceTexture = (title: string, face: Face) =>
  texture(1024, 1024, (g) => {
    g.textAlign = 'center';
    write(g, title, 512, 130, 118, 960);
    if ('cards' in face) return rack(g, face.cards);
    face.rows.forEach(([label, value], i) => {
      const y = 450 + i * 240;
      const strip = g.createLinearGradient(0, 0, 1024, 0);
      strip.addColorStop(0, 'rgba(190, 185, 215, .20)');
      strip.addColorStop(1, 'rgba(190, 185, 215, .28)');
      g.fillStyle = strip;
      g.fillRect(24, y - 92, 976, 184);
      g.textAlign = 'left';
      write(g, label, 56, y + 24, 54, 300);
      const used = Math.min(300, g.measureText(label).width);
      g.textAlign = 'right';
      write(g, value, 972, y + 4, 84, 860 - used);
    });
  });

/** The places of the memory cards on a face. More than two cards go in two lines. */
function places(count: number) {
  const lines = count > 2 ? 2 : 1;
  const columns = Math.ceil(count / lines);
  const gap = 150 / columns;
  const width = (904 - gap * (columns - 1)) / columns;
  const height = lines === 1 ? 560 : 270;
  return Array.from({ length: count }, (_, i) => ({
    x: 60 + (i % columns) * (width + gap),
    y: 235 + Math.floor(i / columns) * (height + 112),
    width,
    height,
    gap,
  }));
}

/** The number of the memory card at a place on a face, from 0 to 1, or -1. The name below a card is a part of it. */
export function cardAt(face: Face, u: number, v: number): number {
  if (!('cards' in face)) return -1;
  const [px, py] = [u * 1024, v * 1024];
  return places(face.cards.length).findIndex(({ x, y, width, height }) => px >= x && px <= x + width && py >= y && py <= y + height + 80);
}

/** Memory cards seen through the glass, each with its slots and its name. */
function rack(g: CanvasRenderingContext2D, names: string[]) {
  places(names.length).forEach(({ x, y, width, height, gap }, i) => {
    const body = g.createLinearGradient(x, y, x + width, y + height);
    body.addColorStop(0, 'rgba(215, 215, 235, .38)');
    body.addColorStop(1, 'rgba(190, 185, 215, .20)');
    g.fillStyle = body;
    g.fillRect(x, y, width, height);
    g.fillStyle = 'rgba(10, 12, 40, .28)';
    g.fillRect(x + 14, y + 14, width - 28, 32);
    g.strokeStyle = 'rgba(235, 235, 250, .55)';
    g.lineWidth = 5;
    g.strokeRect(x, y, width, height);
    // Three by two slots, as on the screen behind this face.
    const slot = Math.min((width - 28) / 4, (height - 60) / 3);
    for (let n = 0; n < 6; n++) {
      const left = x + width / 2 + ((n % 3) - 1.5) * slot * 1.2 + slot * 0.1;
      const top = y + 23 + height / 2 + (n < 3 ? -1.1 : 0.1) * slot;
      g.fillStyle = 'rgba(200, 210, 255, .5)';
      g.fillRect(left, top, slot, slot);
      g.fillStyle = 'rgba(30, 40, 130, .45)';
      g.fillRect(left + slot * 0.12, top + slot * 0.12, slot * 0.76, slot * 0.76);
    }
    write(g, names[i], x + width / 2, y + height + 50, 56, width + gap * 0.6);
  });
}
