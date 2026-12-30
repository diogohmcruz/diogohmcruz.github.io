/**
 * The pictures of the memory cards. The page gets them itself and keeps them, and does not leave this to the styles:
 * a browser never asks again for a picture that failed, or that stopped because the visitor left the page.
 */
const kept = new Set<string>();
const urgent = new Set<string>();
const waiting: string[] = [];
const LINES = 6; // pictures at the same time
const busy = new Set<string>();
const failures = new Map<string, number>();
let line = new AbortController();

/** First the pictures that the visitor needs now, then the cubes, then the banners. */
const rank = (name: string) => (urgent.has(name) ? 0 : name.endsWith('-wide') ? 2 : 1);

export function want(names: string[], now = false) {
  for (const name of names) {
    if (now) urgent.add(name);
    if (!kept.has(name) && !busy.has(name) && !waiting.includes(name)) waiting.push(name);
  }
  waiting.sort((a, b) => rank(a) - rank(b));
  while (busy.size < LINES && waiting.length) void get(waiting.shift()!);
}

async function get(name: string) {
  busy.add(name);
  const { signal } = line;
  try {
    const answer = await fetch(`icons/${name}.png`, { signal, priority: urgent.has(name) ? 'auto' : 'low' });
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    const picture = `url(${URL.createObjectURL(await answer.blob())})`;
    kept.add(name);
    for (const place of document.querySelectorAll<HTMLElement>(`[data-icon="${name}"]`)) place.style.setProperty('--picture', picture);
  } catch {
    // Without a network, wait longer each time. The signal ends the wait.
    const times = failures.get(name) ?? 0;
    failures.set(name, times + 1);
    if (!signal.aborted) {
      await new Promise<unknown>((resolve) => {
        setTimeout(resolve, Math.min(20_000, 400 * 2 ** times));
        signal.addEventListener('abort', resolve, { once: true });
      });
    }
    waiting.push(name);
  }
  busy.delete(name);
  want([]);
}

// Back on the page, or on the network: do not wait, and start all requests again.
const again = () => {
  failures.clear();
  line.abort();
  line = new AbortController();
  want([]);
};
addEventListener('pageshow', (event) => event.persisted && again());
document.addEventListener('visibilitychange', () => document.hidden || again());
addEventListener('online', again);
