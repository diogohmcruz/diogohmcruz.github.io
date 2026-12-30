import { layout } from './font';

interface Dot {
  x: number;
  y: number;
}
interface Drawn {
  dots: Dot[];
  size: number;
  color: string;
}
const drawn = new WeakMap<HTMLElement, Drawn>();

/** One lit dot: four small squares, as on a dot display. */
function square(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  if (size < 4) return g.fillRect(x, y, size * 0.86, size * 0.86);
  const half = size / 2;
  const side = half - Math.max(0.5, size * 0.07);
  g.fillRect(x, y, side, side);
  g.fillRect(x + half, y, side, side);
  g.fillRect(x, y + half, side, side);
  g.fillRect(x + half, y + half, side, side);
}

/** Draw each `.led` element as a dot display. The real text stays in the page for readers and search engines. */
export function renderLeds(elements: Iterable<HTMLElement>) {
  for (const element of elements) {
    let text = element.querySelector<HTMLElement>(':scope > .led-text');
    let canvas = element.querySelector<HTMLCanvasElement>(':scope > canvas');
    if (!text || !canvas) {
      text = document.createElement('span');
      text.className = 'led-text';
      text.textContent = element.textContent;
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      element.replaceChildren(text, canvas);
    }
    const style = getComputedStyle(element);
    const wanted = parseFloat(style.getPropertyValue('--dot')) || 4;
    const room = (element.closest('.screen') ?? document.body).clientWidth;
    // Long words on narrow screens get smaller dots.
    const longest = Math.max(...text.textContent!.split(/\s+/).map((word) => layout(word, Infinity).width));
    const size = Math.min(wanted, Math.floor((room / longest) * 4) / 4);
    const { width, height, dots } = layout(text.textContent!, Math.floor(room / size));
    const ratio = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.ceil(width * size * ratio);
    canvas.height = Math.ceil(height * size * ratio);
    canvas.style.width = `${width * size}px`;
    canvas.style.height = `${height * size}px`;
    const g = canvas.getContext('2d')!;
    g.scale(ratio, ratio);
    g.fillStyle = style.color;
    dots.forEach(([x, y]) => square(g, x * size, y * size, size));
    drawn.set(element, { size, color: style.color, dots: dots.map(([x, y]) => ({ x: x * size, y: y * size })) });
  }
}

let stop: (() => void) | null = null;

/**
 * The blocks fly in and build the letters. With `origin` they come out of the cube in a spiral;
 * without it they only jump near their place, for a change of value.
 */
export function assemble(elements: HTMLElement[], origin?: { x: number; y: number; radius: number }): Promise<void> {
  stop?.();
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();

  const parts: { x: number; y: number; dx: number; dy: number; wait: number; size: number; color: string }[] = [];
  for (const element of elements) {
    const info = drawn.get(element);
    const box = element.querySelector('canvas')?.getBoundingClientRect();
    if (!info || !box || !box.width || box.top > innerHeight) continue;
    for (const dot of info.dots) {
      const x = box.left + dot.x;
      const y = box.top + dot.y;
      const angle = Math.random() * Math.PI * 2;
      const reach = origin ? origin.radius * (0.5 + Math.random() * 0.7) : 10 + Math.random() * 60;
      parts.push({
        x,
        y,
        dx: (origin ? origin.x : x) + Math.cos(angle) * reach - x,
        dy: (origin ? origin.y : y) + Math.sin(angle) * reach - y,
        wait: origin ? (x / innerWidth) * 0.25 + Math.random() * 0.25 : Math.random() * 0.4,
        size: info.size,
        color: info.color,
      });
    }
  }
  if (!parts.length) return Promise.resolve();
  parts.sort((a, b) => (a.color < b.color ? -1 : 1));

  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'led-flight';
    canvas.setAttribute('aria-hidden', 'true');
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    document.body.append(canvas);
    document.documentElement.classList.add('led-flying');
    const g = canvas.getContext('2d')!;
    const length = origin ? 1150 : 380;
    const turn = origin ? 2.2 : 0.8;
    let frame = 0;
    const end = () => {
      cancelAnimationFrame(frame);
      clearTimeout(safety);
      canvas.remove();
      document.documentElement.classList.remove('led-flying');
      stop = null;
      resolve();
    };
    const safety = setTimeout(end, length + 400); // frames stop in a hidden tab
    stop = end;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const time = (now - start) / length;
      if (time >= 1) return end();
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, innerWidth, innerHeight);
      let color = '';
      for (const part of parts) {
        const t = Math.min(1, Math.max(0, (time - part.wait) / (1 - 0.5)));
        if (t === 0 && !origin) continue;
        const left = (1 - t) ** 3;
        const a = left * turn;
        const x = part.x + (part.dx * Math.cos(a) - part.dy * Math.sin(a)) * left;
        const y = part.y + (part.dx * Math.sin(a) + part.dy * Math.cos(a)) * left;
        if (part.color !== color) g.fillStyle = color = part.color;
        g.globalAlpha = Math.min(1, 0.25 + t * 1.2);
        square(g, x, y, part.size);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });
}
