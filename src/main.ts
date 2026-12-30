import { createAudio } from './audio';
import { playBoot, powerOn } from './boot';
import { createCards, type Cards } from './cards';
import { cv } from './cv/data';
import { previewFaces } from './cv/preview';
import { assemble, renderLeds } from './led';
import { drawIcon } from './led/icons';
import { createScene } from './scene';
import type { CubeScene, SectionId } from './types';

const html = document.documentElement;
html.classList.add('js');

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = <T extends HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];

const menu = $('#menu');
const enter = $<HTMLButtonElement>('#enter');
const stick = $('#stick');
const back = $<HTMLButtonElement>('#back');
const confirm = $<HTMLButtonElement>('#confirm');
const previous = $<HTMLButtonElement>('#previous');
const next = $<HTMLButtonElement>('#next');
const sound = $<HTMLButtonElement>('#sound');
const boot = $('#boot');
const panels = Object.fromEntries(all('.panel').map((p) => [p.dataset.section, p])) as Record<SectionId, HTMLElement>;
const audio = createAudio();

// WebGL can be unavailable. The page then goes from a plain menu to the screens.
let scene: CubeScene | null = null;
try {
  scene = createScene($<HTMLCanvasElement>('#scene'), previewFaces(cv));
} catch (error) {
  console.warn('3D scene unavailable', error);
  html.classList.add('flat');
}

/**
 * boot   -> the start animation
 * menu   -> the cube with the four labels
 * face   -> the cube with one section in front
 * screen -> the dot display with the details
 */
type State = 'boot' | 'menu' | 'face' | 'screen';
let state: State = 'menu';
let section: SectionId | null = null;
let ticket = 0;
let leaving = false; // the cube dissolves

const isSection = (value: string | undefined): value is SectionId => !!value && value in panels;
const pages = (id: SectionId) => all('article', panels[id]).filter((a) => a.parentElement!.classList.contains('screen'));
const page: Record<string, number> = {};
const cards: Partial<Record<SectionId, Cards>> = {};
for (const [id, panel] of Object.entries(panels)) {
  if (panel.classList.contains('cards')) cards[id as SectionId] = createCards(panel, () => void audio.play('move'));
}
// The pictures come while the first animation runs, so the cubes are complete when a panel opens.
window.addEventListener('load', () => setTimeout(() => Object.values(cards).forEach((one) => one.load()), 800));
const links = all<HTMLAnchorElement>('.slots a');
let link = 0;
let tapped = -1; // the link that a finger selected: the next tap opens it

function update(to: State) {
  state = to;
  html.dataset.state = to;
  menu.hidden = to !== 'menu';
  enter.hidden = to !== 'face';
  const paged = to === 'screen' && !!section && panels[section].classList.contains('pages');
  const grid = to === 'screen' && !!section && !!cards[section];
  const chooses = paged || grid || (to === 'screen' && section === 'about');
  stick.hidden = !(to === 'menu' || chooses);
  stick.toggleAttribute('data-row', to === 'screen' && !grid); // only left and right are active
  stick.querySelector('span')!.textContent = to === 'menu' ? 'Menu Selection' : 'Select';
  stick.querySelector('.touch')!.textContent = paged ? 'Swipe' : 'Tap';
  back.hidden = to === 'menu' || to === 'boot';
  back.querySelector('span')!.textContent = to === 'screen' ? 'Finish' : 'Cancel';
  confirm.hidden = !(to === 'face' || (to === 'screen' && section === 'about'));
  previous.hidden = next.hidden = !paged;
  if (paged) {
    const color = getComputedStyle(panels[section!]).getPropertyValue('--lit');
    previous.style.setProperty('--lit', color);
    next.style.setProperty('--lit', color);
  }
  for (const [id, panel] of Object.entries(panels)) panel.hidden = !(to === 'screen' && id === section);
  record();
}

/**
 * The menu, a section face and a screen are three steps in the history of the browser, so its back button goes back to the
 * cube. `base` is the first step that has its own entry: a visitor can start on a screen.
 */
interface Step {
  depth: number;
  base: number;
  section: SectionId | null;
}
const DEPTH: Record<State, number> = { boot: 0, menu: 0, face: 1, screen: 2 };
let travelling = false; // the page itself goes back in the history
function record() {
  if (travelling) return;
  const depth = DEPTH[state];
  const now: Step = history.state ?? { depth, base: depth, section };
  const page = location.pathname + location.search;
  if (depth > now.depth) {
    // One entry for each step, also without WebGL, where the menu opens a screen at once.
    for (let next = now.depth + 1; next <= depth; next++) history.pushState({ ...now, depth: next, section }, '', next === 2 ? `#${section}` : page);
  } else if (depth < now.depth && now.depth > now.base) {
    travelling = true;
    history.go(Math.max(depth, now.base) - now.depth);
  } else history.replaceState({ depth, base: Math.min(depth, now.base), section }, '', depth === 2 ? `#${section}` : page);
}
addEventListener('popstate', () => {
  if (travelling) {
    travelling = false;
    return record();
  }
  if (state === 'boot') return;
  // The visitor used the buttons of the browser, or changed the address.
  const typed = location.hash.slice(1);
  const step: Step = history.state ?? { depth: isSection(typed) ? 2 : 0, base: 0, section: isSection(typed) ? typed : null };
  travelling = true; // the history is already at its new place
  if (step.depth === 2 && step.section) {
    const near = state === 'face' && section === step.section;
    if (state !== 'screen' || section !== step.section) {
      state = 'face';
      section = step.section;
      void open(!near);
    }
  } else {
    if (state === 'screen') void close();
    const id = step.depth === 1 && scene ? step.section : null;
    if (section !== id) void show(id);
  }
  travelling = false;
  if (!leaving) record();
});

const leds = (id: SectionId) => all('.led', panels[id]).filter((led) => led.offsetParent !== null);

function turnPage(id: SectionId, index: number) {
  const list = pages(id);
  page[id] = Math.min(list.length - 1, Math.max(0, index));
  list.forEach((article, i) => {
    article.hidden = i !== page[id];
    article.style.transform = article.style.opacity = '';
  });
  previous.disabled = page[id] === 0;
  next.disabled = page[id] === list.length - 1;
}

/** Menu face -> section face, or section face -> menu face. `turned`: the visitor did it by hand. */
async function show(id: SectionId | null, turned = false) {
  const from = section;
  letGo();
  const own = ++ticket;
  void audio.play(id ? 'move' : 'back');
  section = id;
  scene?.highlight(null);
  if (id && !scene) return open();
  update(id ? 'face' : 'menu');
  if (id) confirm.focus({ preventScroll: true });
  else menu.querySelector<HTMLButtonElement>(`[data-section="${from}"]`)?.focus({ preventScroll: true });
  if (!id) scene?.highlight(null);
  if (!turned) await scene?.show(id);
  return own === ticket;
}

/** Section face -> screen. */
async function open(instant = false) {
  if (!section || state === 'screen') return;
  const id = section;
  const own = ++ticket;
  letGo();
  leaving = true;
  void audio.play('select');
  const box = getComputedStyle(html);
  const leave = instant ? scene?.rest(id) : scene?.open();
  if (!instant && scene) await new Promise((resolve) => setTimeout(resolve, 260));
  leaving = false;
  if (own !== ticket) return;
  update('screen');
  cards[id]?.load(true);
  if (panels[id].classList.contains('pages')) turnPage(id, page[id] ?? 0);
  panels[id].scrollTop = 0;
  await document.fonts.ready;
  renderLeds(leds(id));
  panels[id].querySelector<HTMLElement>('h2')!.focus({ preventScroll: true });
  if (id === 'about') select(link, false);
  if (!instant) {
    const middle = { x: innerWidth / 2, y: parseFloat(box.getPropertyValue('--middle')) || innerHeight / 2 };
    cards[id]?.enter(middle);
    void assemble(leds(id), { ...middle, radius: (parseFloat(box.getPropertyValue('--half')) || 200) * 1.1 });
  }
  await leave;
}

/** Screen -> section face. */
async function close() {
  ++ticket;
  void audio.play('back');
  if (!scene) {
    section = null;
    return update('menu');
  }
  update('face');
  confirm.focus({ preventScroll: true });
  await scene.close();
}

const goBack = () => {
  if (state === 'screen') void close();
  else if (state === 'face') void show(null);
};
const goOn = () => {
  if (state === 'face') void open();
  else if (state === 'screen' && section === 'about') links[link].click();
};

function browse(step: number) {
  if (state !== 'screen' || !section) return;
  if (section === 'about') return select(link + step);
  if (cards[section]) return void cards[section]!.move(step < 0 ? 'ArrowLeft' : 'ArrowRight');
  if (!panels[section].classList.contains('pages')) return;
  const before = page[section];
  turnPage(section, before + step);
  if (page[section] === before) return;
  void audio.play('move');
  renderLeds(leds(section));
  void assemble(leds(section));
}

let pointer = 'mouse'; // the kind of the last pointer
addEventListener('pointerdown', (e) => (pointer = e.pointerType), true);

// "About me": slots with a banner that describes the selected one.
const banner = document.createElement('div');
banner.className = 'banner';
banner.setAttribute('aria-hidden', 'true');
banner.innerHTML = '<canvas></canvas><p style="margin:0"><strong></strong><small></small></p>';
$('.slots').after(banner);
function select(index: number, noise = true) {
  link = (index + links.length) % links.length;
  tapped = -1;
  links.forEach((a, i) => a.classList.toggle('on', i === link));
  const { icon = '', note = '' } = links[link].dataset;
  drawIcon(banner.querySelector('canvas')!, icon);
  banner.querySelector('strong')!.textContent = links[link].textContent;
  banner.querySelector('small')!.textContent = note;
  if (noise) void audio.play('move');
}
links.forEach((a, i) => {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  drawIcon(canvas, a.dataset.icon!);
  a.append(canvas);
  a.addEventListener('focus', () => link !== i && select(i));
  a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && link !== i && select(i));
  // A finger cannot point at a link before it opens it: the first tap selects, the second tap opens.
  a.addEventListener('click', (e) => {
    if (!e.detail || pointer === 'mouse' || tapped === i) return void (tapped = -1);
    e.preventDefault();
    select(i);
    tapped = i;
    banner.querySelector('small')!.textContent += ' · Tap again to open';
  });
});

/** A press on a label goes all the way: the cube turns, and dissolves before it stops. */
async function visit(id: SectionId) {
  void show(id);
  const own = ticket;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  await new Promise((resolve) => setTimeout(resolve, still ? 0 : 600));
  if (own === ticket && state === 'face' && !hold?.grip) void open();
}
menu.addEventListener('click', (event) => {
  const id = (event.target as HTMLElement).closest('button')?.dataset.section;
  if (isSection(id)) void visit(id);
});
for (const button of all<HTMLButtonElement>('button', menu)) {
  const id = button.dataset.section as SectionId;
  button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && scene?.highlight(id));
  button.addEventListener('pointerleave', () => scene?.highlight(null));
  button.addEventListener('focus', () => button.matches(':focus-visible') && scene?.highlight(id));
  button.addEventListener('blur', () => scene?.highlight(null));
}
enter.addEventListener('click', goOn);
confirm.addEventListener('click', goOn);
back.addEventListener('click', goBack);
previous.addEventListener('click', () => browse(-1));
next.addEventListener('click', () => browse(1));

function renderSound() {
  sound.title = audio.enabled ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-pressed', String(audio.enabled));
}
renderSound();
let dimming = 0;
sound.addEventListener('click', () => {
  audio.setEnabled(!audio.enabled);
  renderSound();
  sound.classList.add('pressed');
  clearTimeout(dimming);
  dimming = window.setTimeout(() => sound.classList.remove('pressed'), 700);
  void audio.play('select');
});

const arrows: Record<string, SectionId> = { ArrowUp: 'experience', ArrowDown: 'about', ArrowLeft: 'skills', ArrowRight: 'projects' };
const opposite: Record<SectionId, string> = { experience: 'ArrowDown', about: 'ArrowUp', skills: 'ArrowRight', projects: 'ArrowLeft' };
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || state === 'boot' || hold?.grip) return;
  const { key } = event;
  const onControl = !!(event.target as HTMLElement).closest?.('button, a');
  if (key === 'Escape' || key === 'Backspace') goBack();
  else if (key === 'Enter' && !onControl) goOn();
  else if (state === 'menu' && arrows[key]) void show(arrows[key]);
  else if (state === 'face' && opposite[section!] === key) void show(null);
  else if (state === 'screen' && cards[section!] && arrows[key]) cards[section!]!.move(key);
  else if (state === 'screen' && (key === 'ArrowLeft' || key === 'ArrowRight')) browse(key === 'ArrowLeft' ? -1 : 1);
  else return;
  event.preventDefault();
});

// The hand: drag the cube to turn it, or a project to the side to see the next one.
interface Hold {
  id: number;
  /** The start: a touch that stays near this place is a tap, also when it is slow or the finger moves a little. */
  from: { x: number; y: number; time: number; target: HTMLElement | null };
  /** The largest distance from the start. */
  far: number;
  x: number;
  y: number;
  /** The thing that moves with the hand. */
  grip: 'cube' | 'page' | null;
  /** The last places of the pointer, for the speed at the end. */
  trail: { x: number; y: number; time: number }[];
}
let hold: Hold | null = null;
let swiped = false;
let swipe = 0;
function letGo() {
  hold = null;
  delete html.dataset.hold;
}
const halfSide = () => parseFloat(html.style.getPropertyValue('--half')) || 200;

function gripFor(e: PointerEvent, across: boolean): Hold['grip'] {
  if (scene && (state === 'menu' || state === 'face') && !leaving) return 'cube';
  const paged = state === 'screen' && panels[section!].classList.contains('pages');
  return paged && across && e.pointerType !== 'mouse' ? 'page' : null; // a mouse selects text
}

/** The page under the finger. At the two ends it gives way a little only. */
function slide(dx: number) {
  const article = pages(section!)[page[section!]];
  const free = dx < 0 ? !next.disabled : !previous.disabled;
  article.style.transform = `translateX(${free ? dx : dx * 0.2}px)`;
  article.style.opacity = String(free ? 1 - Math.min(0.7, Math.abs(dx) / innerWidth) : 1);
}
/** The end of the slide: the next page comes from the side, or the same page goes back to its place. */
async function flip(dx: number, speed: number) {
  const id = section!;
  const article = pages(id)[page[id]];
  const { transform, opacity } = article.style;
  const step = dx < 0 ? 1 : -1;
  const free = step > 0 ? !next.disabled : !previous.disabled;
  const far = Math.abs(dx) > innerWidth * 0.11 || (Math.abs(speed) > 0.2 && speed * dx > 0);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const move = (one: HTMLElement, frames: Keyframe[], duration: number, easing: string) =>
    one.animate(frames, { duration: still ? 0 : duration, easing, fill: 'backwards' }).finished.catch(() => {});
  const here = { transform: 'none', opacity: 1 };
  if (free && far) {
    await move(article, [{ transform, opacity }, { transform: `translateX(${step * -70}vw)`, opacity: 0 }], 130, 'ease-in');
    if (state !== 'screen' || section !== id || hold?.grip) return;
    void audio.play('move');
    turnPage(id, page[id] + step);
    panels[id].scrollTop = 0;
    renderLeds(leds(id));
    void move(pages(id)[page[id]], [{ transform: `translateX(${step * 60}vw)`, opacity: 0 }, here], 260, 'cubic-bezier(.2, .8, .3, 1)');
  } else {
    article.style.transform = article.style.opacity = '';
    void move(article, [{ transform, opacity }, here], 240, 'cubic-bezier(.2, .8, .3, 1)');
  }
}

addEventListener('pointerdown', (e) => {
  swiped = false;
  if (!e.isPrimary || e.button) return;
  const [x, y] = [e.clientX, e.clientY];
  const target = (e.target as Element).closest<HTMLElement>('button, a');
  hold = { id: e.pointerId, from: { x, y, time: e.timeStamp, target }, far: 0, x, y, grip: null, trail: [] };
});
addEventListener('pointermove', (e) => {
  if (e.pointerId !== hold?.id) return;
  const dx = e.clientX - hold.x;
  const dy = e.clientY - hold.y;
  hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.from.x, e.clientY - hold.from.y));
  if (!hold.grip) {
    if (Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 5 : 12)) return;
    hold.grip = gripFor(e, Math.abs(dx) > Math.abs(dy));
    if (!hold.grip) return;
    html.setPointerCapture(e.pointerId);
    html.dataset.hold = '';
    hold.x = e.clientX;
    hold.y = e.clientY;
    if (hold.grip === 'cube') {
      scene!.highlight(null);
      scene!.grab();
    }
  } else if (hold.grip === 'cube') {
    scene!.drag(dx / halfSide(), dy / halfSide());
    // The next movement starts here.
    hold.x = e.clientX;
    hold.y = e.clientY;
  } else slide(dx);
  hold.trail = [...hold.trail.filter((p) => e.timeStamp - p.time < 100), { x: e.clientX, y: e.clientY, time: e.timeStamp }];
});
function drop(e: PointerEvent) {
  if (e.pointerId !== hold?.id) return;
  const { from, far, x, y, grip, trail } = hold;
  letGo();
  const ended = e.type === 'pointerup';
  const finger = e.pointerType !== 'mouse';
  const near = Math.max(far, Math.hypot(e.clientX - from.x, e.clientY - from.y)) < 26;
  const tap = ended && near && (finger || e.timeStamp - from.time < 300);
  const dx = e.clientX - x;
  const dy = e.clientY - y;
  const old = trail.find((p) => e.timeStamp - p.time < 100);
  const time = old && ended ? e.timeStamp - old.time : 0;
  /** In pixels for each ms. */
  const speed = (now: number, before = 0) => (time > 10 && !tap ? (now - before) / time : 0);
  if (grip === 'cube') {
    const scale = 1000 / halfSide();
    // A tap does not choose another face, also when the cube still turns.
    const id = scene!.release(speed(e.clientX, old?.x) * scale, speed(e.clientY, old?.y) * scale, tap ? section : undefined);
    if (id !== section) void show(id, true);
  } else if (grip === 'page') void flip(ended && !tap ? dx : 0, speed(e.clientX, old?.x));
  else if (tap && finger && scene && from.target && from.target !== sound && (state === 'menu' || state === 'face')) {
    // On the cube, the page does not wait for the click of the browser: a phone does not always send it.
  } else {
    if (!ended || state === 'boot' || Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
    const across = Math.abs(dx) > Math.abs(dy);
    if (state === 'menu') void show(arrows[across ? (dx < 0 ? 'ArrowLeft' : 'ArrowRight') : dy < 0 ? 'ArrowUp' : 'ArrowDown']);
    else if (state === 'screen' && across && e.pointerType !== 'mouse') browse(dx < 0 ? 1 : -1);
    else return;
  }
  // The browser can send its own click a little later.
  swiped = true;
  clearTimeout(swipe);
  swipe = window.setTimeout(() => (swiped = false), 500);
  if (tap) from.target?.click();
}
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
// The click at the end of a swipe must not press the button under the finger.
addEventListener(
  'click',
  (e) => {
    if (!swiped || !e.detail) return; // a click from a key or from this page has no detail
    swiped = false;
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);

let resizing = 0;
addEventListener('resize', () => {
  clearTimeout(resizing);
  resizing = window.setTimeout(() => state === 'screen' && section && renderLeds(leds(section)), 120);
});

/** The page waits, as a console that is off. The press that turns it on also chooses the sound. */
async function start() {
  update('boot');
  boot.hidden = false;
  await powerOn(boot, cv.links.find((one) => one.label === 'LinkedIn')!.url, (on) => {
    audio.setEnabled(on);
    renderSound();
    void audio.play('power');
    return audio.wake(1500); // the animation and its sound start together, so it waits for a slow loudspeaker
  });
  if (scene && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    void audio.play('boot');
    await playBoot(boot, scene, audio.skipBoot);
  } else {
    void scene?.show(null);
  }
  boot.hidden = true;
  update('menu');
}

const initial = location.hash.slice(1);
if (isSection(initial)) {
  section = initial;
  state = 'face';
  void open(true);
} else if (scene && history.state?.depth === 1 && isSection(history.state.section)) {
  // The visitor comes back to a section face.
  section = history.state.section as SectionId;
  update('face');
  void scene.show(section);
} else void start();
