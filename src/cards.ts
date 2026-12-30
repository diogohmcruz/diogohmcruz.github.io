import { want } from './pictures';

export interface Cards {
  /** Move the cursor with an arrow key. */
  move(key: string): void;
  /** Select a file of one card, by chance. */
  pick(card: number): void;
  /** Get the pictures. `now`: the panel opens, so its cubes come first. */
  load(now?: boolean): void;
  /** The files fly in from a place on the screen. */
  enter(from: { x: number; y: number }): void;
}

// A panel can open under a mouse that does not move. The browser then says that the mouse enters a card, but nobody pointed at it.
let mouse = '';
const place = (event: PointerEvent) => `${event.clientX} ${event.clientY}`;
for (const type of ['pointermove', 'pointerdown'] as const) addEventListener(type, (event) => (mouse = place(event)), true);
const points = (event: PointerEvent) => event.pointerType === 'mouse' && place(event) !== mouse;

/** The memory cards of a panel: a cursor on the pictures, and the details of the selected file below them. */
export function createCards(panel: HTMLElement, onMove: () => void): Cards {
  const cards = [...panel.querySelectorAll<HTMLElement>('.card')];
  const files = cards.flatMap((card) =>
    [...card.querySelectorAll<HTMLAnchorElement>('.files a')].map((link) => ({
      link,
      card,
      details: panel.querySelector<HTMLElement>(link.hash)!,
    })),
  );
  let current = files[0];
  const icons = (root: HTMLElement, kind: string) => [...root.querySelectorAll<HTMLElement>(kind)].map((one) => one.dataset.icon!);
  const wide = (file: (typeof files)[number]) => icons(file.details, '.poster');
  const names = panel.dataset.section === 'skills' ? document.createElement('p') : null;
  if (names) {
    names.className = 'names';
    names.setAttribute('aria-hidden', 'true'); // the links have the same names
    panel.querySelector('.info')!.after(names);
  }

  function select(file: (typeof files)[number], noise = true) {
    if (noise && file === current) return;
    current = file;
    for (const other of files) {
      const on = other === file;
      other.link.tabIndex = on ? 0 : -1;
      other.link.toggleAttribute('aria-current', on);
      other.details.classList.toggle('on', on);
    }
    cards.forEach((card) => card.classList.toggle('on', card === file.card));
    names?.replaceChildren(
      ...files
        .filter((other) => other.card === file.card)
        .flatMap((other, i) => {
          const name = document.createElement(other === file ? 'b' : 'span');
          name.textContent = other.link.textContent;
          return i ? ['\u00a0· ', name] : [name];
        }),
    );
    if (noise) {
      want(wide(file), true);
      onMove();
    }
  }
  for (const file of files) {
    file.link.addEventListener('click', (event) => {
      event.preventDefault();
      select(file);
    });
    file.link.addEventListener('focus', () => select(file));
    file.link.addEventListener('pointerenter', (event) => points(event) && select(file));
  }
  // The pointer can be on a card but not on a file: the nearest file gets the cursor.
  for (const card of cards) {
    card.addEventListener('pointerenter', (event) => {
      if (!points(event) || card === current.card) return;
      const distance = ({ link }: (typeof files)[number]) => {
        const box = link.parentElement!.getBoundingClientRect();
        return Math.hypot(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2);
      };
      select(files.filter((file) => file.card === card).sort((a, b) => distance(a) - distance(b))[0]);
    });
  }
  panel.querySelector('.info')!.setAttribute('aria-live', 'polite');
  select(current, false);

  return {
    move(key) {
      const across = key === 'ArrowLeft' || key === 'ArrowRight';
      const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      // The places come from the screen, because narrow screens show the cards in two lines.
      const spots = files.map((file) => {
        const box = file.link.parentElement!.getBoundingClientRect();
        return { file, x: Math.round(box.left), y: Math.round(box.top), side: Math.round(file.card.getBoundingClientRect().left) };
      });
      const from = spots.find((spot) => spot.file === current)!;
      // The nearest file in the same row, or in the next row of the cards at the same side.
      const next = spots
        .filter((spot) => (across ? spot.y === from.y && (spot.x - from.x) * step > 0 : spot.side === from.side && (spot.y - from.y) * step > 0))
        .sort((a, b) => Math.abs(a.y - from.y) - Math.abs(b.y - from.y) || Math.abs(a.x - from.x) - Math.abs(b.x - from.x))[0];
      if (!next) return;
      next.file.link.focus({ preventScroll: true });
      next.file.link.scrollIntoView({ block: 'nearest' });
    },
    pick(card) {
      const own = files.filter((file) => file.card === cards[card] && file !== current);
      if (own.length) select(own[Math.floor(Math.random() * own.length)], false);
    },
    load(now = false) {
      want([...icons(panel, '.art'), ...wide(current)], now);
      want(icons(panel, '.poster'));
    },
    enter(from) {
      for (const { link } of files) {
        const box = link.getBoundingClientRect();
        link.style.setProperty('--from', `${from.x - box.left - box.width / 2}px, ${from.y - box.top - box.height / 2}px`);
        link.style.setProperty('--wait', `${Math.round(Math.random() * 260)}ms`);
      }
      panel.classList.add('arriving');
      setTimeout(() => panel.classList.remove('arriving'), 1100);
    },
  };
}
