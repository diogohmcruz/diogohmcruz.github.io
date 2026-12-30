export interface Cards {
  /** Move the cursor with an arrow key. The result is false when there is no file on that side. */
  move(key: string): boolean;
  /** Get the pictures before the panel opens. */
  load(): void;
  /** The files fly in from a place on the screen. */
  enter(from?: { x: number; y: number }): void;
}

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
    if (noise) onMove();
  }
  for (const file of files) {
    file.link.addEventListener('click', (event) => {
      event.preventDefault();
      select(file);
    });
    file.link.addEventListener('focus', () => select(file));
    file.link.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && select(file));
  }
  // The pointer can be on a card but not on a file: the nearest file gets the cursor.
  for (const card of cards) {
    card.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || card === current.card) return;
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
      if (!next) return false;
      next.file.link.focus({ preventScroll: true });
      next.file.link.scrollIntoView({ block: 'nearest' });
      return true;
    },
    load() {
      // One after the other: first the cubes, then the banners. Other files have priority.
      const names = [...new Set([...panel.querySelectorAll<HTMLElement>('.art, .poster')].map((one) => one.dataset.icon!))];
      names.sort((a, b) => Number(a.endsWith('-wide')) - Number(b.endsWith('-wide')));
      const next = () => {
        const name = names.shift();
        if (!name) return;
        const image = new Image();
        image.fetchPriority = 'low';
        image.onload = image.onerror = next;
        image.src = `icons/${name}.png`;
      };
      for (let i = 0; i < 6; i++) next();
    },
    enter(from) {
      if (!from) return;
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
