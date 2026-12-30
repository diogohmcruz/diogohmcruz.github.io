import './boot.css';
import type { CubeScene } from '../types';

/**
 * The console is off, and the visitor turns it on: with the sound, or without it. Browsers permit sound only after a
 * press, so `onPress` runs during the press.
 */
export function powerOn(root: HTMLElement, onPress: (sound: boolean) => void): Promise<void> {
  const screen = document.createElement('div');
  screen.className = 'power';
  screen.innerHTML =
    '<button class="loud"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4v8.2M7.2 6.6a7.6 7.6 0 1 0 9.6 0"/></svg></i><span>Power on</span></button><button class="quiet"><span>Power on muted</span></button>';
  const buttons = [...screen.querySelectorAll('button')];
  for (const button of buttons) button.querySelector('span')!.prepend(document.querySelector('.speakers')!.cloneNode(true));
  root.append(screen);
  buttons[0].focus();
  return new Promise((resolve) => {
    screen.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') swallowRepeats(e.code); // the press itself comes as a click
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      buttons[document.activeElement === buttons[0] ? 1 : 0].focus();
    });
    for (const button of buttons)
      button.addEventListener(
        'click',
        () => {
          const sound = button === buttons[0];
          onPress(sound);
          // The light gets bright, and the screen goes away while the first cube falls.
          screen.classList.add(sound ? 'on' : 'on-quiet');
          screen.inert = true;
          setTimeout(() => screen.remove(), 700);
          resolve();
        },
        { once: true },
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
