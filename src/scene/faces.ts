// Text on the cube, drawn on canvas.
import { CanvasTexture, LinearFilter } from 'three';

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

/** A section face: the title, and strips with a label and a value. */
export const faceTexture = (title: string, rows: [string, string][]) =>
  texture(1024, 1024, (g) => {
    g.textAlign = 'center';
    write(g, title, 512, 130, 118, 960);
    rows.forEach(([label, value], i) => {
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
