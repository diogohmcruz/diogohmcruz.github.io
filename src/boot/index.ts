import './boot.css';
import type { CubeScene } from '../types';
import { LIGHT } from './times';

/**
 * One line joins the three buttons and the light: straight as a cube, round at each button. It starts at the power
 * button and goes both ways, as the current does when the console comes on.
 */
const LINES = [
  'M20.8 25A10.3 10.3 0 0 0 10.5 14.7V0',
  'M20.8 25A10.3 10.3 0 0 1 10.5 35.3V77.5A9.5 9.5 0 0 1 20 87V88.6L38 90.4Q50 94.8 62 90.4L80 88.6V87A9.5 9.5 0 0 1 89.5 77.5V0',
];
const icon = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;

/**
 * The console is off, and the visitor turns it on: with the sound, or without it. It is a small tribute to the top of
 * the real console. The name does the same as the power button. Browsers permit sound only after a press, so `onPress`
 * runs during the press. The result comes when the screen is black and `onPress` is ready.
 */
export function powerOn(root: HTMLElement, profile: string, onPress: (sound: boolean) => Promise<unknown>): Promise<void> {
  const screen = document.createElement('div');
  screen.className = 'power';
  screen.innerHTML = `<div class="console">
    <svg class="lines" viewBox="0 0 100 112" aria-hidden="true">
      ${['wire', 'current'].map((kind) => `<g class="${kind}">${LINES.map((d) => `<path pathLength="1" d="${d}"/>`).join('')}</g>`).join('')}
      <path class="lamp" d="M38 90.4Q50 94.8 62 90.4Q50 91.8 38 90.4Z"/>
    </svg>
    <button class="name wordmark" tabindex="-1" aria-hidden="true"><i class="aura"></i><span>Diogo</span><b>Cruz</b></button>
    <button class="loud" aria-label="Power on"><span>Power on</span></button>
    <button class="quiet" aria-label="Power on muted"><span>Power on muted</span></button>
    <a class="open" href="${profile}" aria-label="LinkedIn">${icon('M6.6 10.2v7.6M6.6 6.4v.1M11 17.8v-7.6M11 13.6c0-4.4 6.6-4.6 6.6 0v4.2')}<span>LinkedIn</span></a>
  </div>`;
  const $ = (selector: string) => screen.querySelector<HTMLElement>(selector)!;
  const [name, loud, quiet, open] = ['.name', '.loud', '.quiet', '.open'].map($);
  quiet.prepend(document.querySelector('.speakers')!.cloneNode(true));
  root.append(screen);

  return new Promise((resolve) => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const press = async (sound: boolean) => {
      listeners.abort();
      const ready = onPress(sound);
      screen.classList.add('on');
      screen.inert = true;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      await Promise.all([ready, new Promise((done) => setTimeout(done, still ? 500 : LIGHT))]);
      resolve();
      setTimeout(() => screen.remove(), 60); // the next picture is there first
    };
    for (const button of [name, loud]) button.addEventListener('click', () => void press(true), { signal });
    quiet.addEventListener('click', () => void press(false), { signal });
    // No button has the focus at the start, so Enter turns the console on. The arrows go to the buttons.
    const places: Record<string, HTMLElement> = { ArrowUp: loud, ArrowDown: quiet, ArrowLeft: quiet, ArrowRight: open };
    addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const onControl = screen.contains(document.activeElement);
        if (e.key === 'Enter') swallowRepeats(e.code);
        if ((e.key === 'Enter' || e.key === ' ') && !onControl) void press(true);
        else if (places[e.key]) places[e.key].focus();
        else return;
        e.preventDefault();
      },
      { signal },
    );
  });
}

/** The page part of the boot: the name, the hint, and the input that skips. The scene draws the cube. */
export function playBoot(root: HTMLElement, scene: CubeScene, onSkip: () => void): Promise<void> {
  const screen = document.createElement('div');
  screen.className = 'boot';
  screen.innerHTML =
    '<p class="boot-name wordmark" aria-hidden="true"><span>Diogo</span><b>Cruz</b></p><p class="boot-hint">Press any key to skip</p>';
  root.append(screen);
  const name = screen.querySelector<HTMLElement>('.boot-name')!;

  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  let release = 0;
  const run = scene.boot((beat) => {
    name.dataset.beat = beat;
  });
  const skip = () => {
    onSkip();
    run.skip();
  };

  // Capture on window and stop there, so the menu never sees the input that skips.
  addEventListener('pointerdown', (e) => e.stopPropagation(), options);
  addEventListener(
    'pointerup',
    (e) => {
      e.stopPropagation();
      // Skip on "click", so that it cannot land on the menu underneath.
      // A drag or a right button gives no click: the timer covers them.
      release = window.setTimeout(skip, 350);
    },
    options,
  );
  addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      skip();
    },
    options,
  );
  addEventListener(
    'keydown',
    (e) => {
      // Browser shortcuts (reload, developer tools) stay usable.
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      swallowRepeats(e.code);
      skip();
    },
    options,
  );

  return run.done.finally(() => {
    clearTimeout(release);
    listeners.abort();
    screen.remove();
  });
}

/** A skip key that stays down must not start to navigate the menu. */
function swallowRepeats(code: string) {
  const held = new AbortController();
  const options = { capture: true, signal: held.signal };
  addEventListener(
    'keydown',
    (e) => {
      if (e.code !== code) return;
      if (!e.repeat) return held.abort();
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    options,
  );
  addEventListener('keyup', (e) => e.code === code && held.abort(), options);
}
