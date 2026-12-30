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

/** A section face: the title, and strips with a label and a value, or two memory cards. */
export const faceTexture = (title: string, face: Face) =>
  texture(1024, 1024, (g) => {
    g.textAlign = 'center';
    write(g, title, 512, 130, 118, 960);
    if ('cards' in face) return face.cards.forEach((name, i) => card(g, 'AB'[i], name, i ? 540 : 60));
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

/** A memory card seen through the glass, with its letter and its name below. */
function card(g: CanvasRenderingContext2D, letter: string, name: string, x: number) {
  const [y, width, height] = [250, 424, 440];
  const body = g.createLinearGradient(x, y, x + width, y + height);
  body.addColorStop(0, 'rgba(215, 215, 235, .38)');
  body.addColorStop(1, 'rgba(190, 185, 215, .20)');
  g.fillStyle = body;
  g.fillRect(x, y, width, height);
  g.fillStyle = 'rgba(10, 12, 40, .28)';
  g.fillRect(x + 18, y + 18, width - 36, 44);
  g.strokeStyle = 'rgba(235, 235, 250, .55)';
  g.lineWidth = 5;
  g.strokeRect(x, y, width, height);
  write(g, letter, x + width / 2, y + height + 88, 130, width);
  write(g, name, x + width / 2, y + height + 190, 58, width);
}
