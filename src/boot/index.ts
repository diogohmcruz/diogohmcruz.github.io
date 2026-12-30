import './boot.css';
import type { CubeScene } from '../types';

/** A dark screen with one small light. It waits for a key or a click. */
export function powerOn(root: HTMLElement): Promise<void> {
  const button = document.createElement('button');
  button.className = 'power';
  button.innerHTML = '<i></i><span class="keys">Press any key to start</span><span class="touch">Tap to start</span>';
  root.append(button);
  button.focus();
  return new Promise((resolve) => {
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const go = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      listeners.abort();
      button.remove();
      resolve();
    };
    addEventListener('click', go, options);
    addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.key === 'Shift') return;
        swallowRepeats(e.code);
        go(e);
      },
      options,
    );
  });
}

/** The page part of the boot: the name, the hint, and the input that skips. The scene draws the cube. */
export function playBoot(root: HTMLElement, scene: CubeScene, onSkip: () => void): Promise<void> {
  const screen = document.createElement('div');
  screen.className = 'boot';
  screen.innerHTML =
    '<p class="boot-name" aria-hidden="true"><span>Diogo</span><b>Cruz</b></p><p class="boot-hint">Press any key to skip</p>';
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
