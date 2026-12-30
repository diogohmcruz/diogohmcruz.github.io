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
  history.replaceState(null, '', to === 'screen' ? `#${section}` : location.pathname + location.search);
}

const leds = (id: SectionId) => all('.led', panels[id]).filter((led) => led.offsetParent !== null);

function turnPage(id: SectionId, index: number) {
  const list = pages(id);
  page[id] = Math.min(list.length - 1, Math.max(0, index));
  list.forEach((article, i) => (article.hidden = i !== page[id]));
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

// "About me": slots with a banner that describes the selected one.
const banner = document.createElement('div');
banner.className = 'banner';
banner.setAttribute('aria-hidden', 'true');
banner.innerHTML = '<canvas></canvas><p style="margin:0"><strong></strong><small></small></p>';
$('.slots').after(banner);
function select(index: number, noise = true) {
  link = (index + links.length) % links.length;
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
  a.addEventListener('pointerenter', () => link !== i && select(i));
});

menu.addEventListener('click', (event) => {
  const id = (event.target as HTMLElement).closest('button')?.dataset.section;
  if (isSection(id)) void show(id);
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
  sound.textContent = audio.enabled ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-pressed', String(audio.enabled));
}
renderSound();
sound.addEventListener('click', () => {
  audio.setEnabled(!audio.enabled);
  renderSound();
  void audio.play('select');
});

const arrows: Record<string, SectionId> = { ArrowUp: 'experience', ArrowDown: 'about', ArrowLeft: 'skills', ArrowRight: 'projects' };
const opposite: Record<SectionId, string> = { experience: 'ArrowDown', about: 'ArrowUp', skills: 'ArrowRight', projects: 'ArrowLeft' };
addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || state === 'boot' || hold?.moving) return;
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

// The hand: drag the cube to turn it. On a screen, a swipe to the left or the right changes the page.
interface Hold {
  id: number;
  x: number;
  y: number;
  moving: boolean;
  /** The last places of the pointer, for the speed at the end. */
  trail: { x: number; y: number; time: number }[];
}
let hold: Hold | null = null;
let swiped = false;
function letGo() {
  hold = null;
  delete html.dataset.hold;
}
const halfSide = () => parseFloat(html.style.getPropertyValue('--half')) || 200;

addEventListener('pointerdown', (e) => {
  swiped = false;
  if (!e.isPrimary || e.button) return;
  hold = { id: e.pointerId, x: e.clientX, y: e.clientY, moving: false, trail: [] };
});
addEventListener('pointermove', (e) => {
  if (!scene || e.pointerId !== hold?.id) return;
  const dx = e.clientX - hold.x;
  const dy = e.clientY - hold.y;
  if (!hold.moving) {
    const turns = (state === 'menu' || state === 'face') && !leaving;
    if (!turns || Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 5 : 9)) return;
    // The way starts here, so the cube does not jump.
    hold = { ...hold, x: e.clientX, y: e.clientY, moving: true };
    html.setPointerCapture(e.pointerId);
    html.dataset.hold = '';
    scene.highlight(null);
    scene.grab(Math.abs(dx) > Math.abs(dy));
  } else scene.drag(dx / halfSide(), dy / halfSide());
  hold.trail = [...hold.trail.filter((p) => e.timeStamp - p.time < 100), { x: e.clientX, y: e.clientY, time: e.timeStamp }];
});
function drop(e: PointerEvent) {
  if (e.pointerId !== hold?.id) return;
  const { x, y, moving, trail } = hold;
  letGo();
  const dx = e.clientX - x;
  const dy = e.clientY - y;
  if (moving && scene) {
    const old = trail.find((p) => e.timeStamp - p.time < 100);
    const time = old && e.type === 'pointerup' ? (e.timeStamp - old.time) / 1000 : 0;
    const speed = (now: number, before: number) => (time > 0.01 ? (now - before) / time / halfSide() : 0);
    const id = scene.release(speed(e.clientX, old?.x ?? 0), speed(e.clientY, old?.y ?? 0));
    if (id !== section) void show(id, true);
  } else {
    if (e.type !== 'pointerup' || state === 'boot' || Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
    const across = Math.abs(dx) > Math.abs(dy);
    if (state === 'menu') void show(arrows[across ? (dx < 0 ? 'ArrowLeft' : 'ArrowRight') : dy < 0 ? 'ArrowUp' : 'ArrowDown']);
    else if (state === 'screen' && across && e.pointerType !== 'mouse') browse(dx < 0 ? 1 : -1);
    else return;
  }
  swiped = true;
  setTimeout(() => (swiped = false), 60);
}
addEventListener('pointerup', drop);
addEventListener('pointercancel', drop);
// The click at the end of a swipe must not press the button under the finger.
addEventListener(
  'click',
  (e) => {
    if (!swiped) return;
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

async function start(scene: CubeScene) {
  update('boot');
  boot.hidden = false;
  // With the sound on, the browser wants a click or a key first: the page waits, as a console that is still off.
  if (audio.enabled && !(await audio.wake())) await powerOn(boot);
  void audio.play('boot');
  await playBoot(boot, scene, audio.skipBoot);
  boot.hidden = true;
  update('menu');
}

const initial = location.hash.slice(1);
if (isSection(initial)) {
  section = initial;
  update('face');
  void open(true);
} else if (scene && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  void start(scene);
} else {
  update('menu');
  void scene?.show(null);
}
