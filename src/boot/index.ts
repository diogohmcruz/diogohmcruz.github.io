import './boot.css';
import type { CubeScene } from '../types';

/** The page part of the boot: the name, the hint, and the input that skips. The scene draws the cube. */
export function playBoot(root: HTMLElement, scene: CubeScene): Promise<void> {
  const screen = document.createElement('div');
  screen.className = 'boot';
  screen.innerHTML =
    '<p class="boot-name" aria-hidden="true"><span>Diogo</span><b>Cruz</b></p><p class="boot-hint">Press any key to skip</p>';
  root.append(screen);
  const name = screen.querySelector<HTMLElement>('.boot-name')!;

  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  let release = 0;
  // When a letter faces the viewer, its name gets the light: D for Diogo, C for Cruz.
  const { done, skip } = scene.boot((beat) => {
    name.dataset.beat = beat;
  });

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

  return done.finally(() => {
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
