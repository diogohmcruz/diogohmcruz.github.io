// Generates public/cv.pdf from src/cv/data.ts.
// Node removes the TypeScript types itself, so the .ts file is imported directly.
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { cv } from '../src/cv/data.ts';

const output = fileURLToPath(new URL('../public/cv.pdf', import.meta.url));

const SIZE = 9.5;
const TITLE_SIZE = 10;
const FONT = 'Helvetica';
const BOLD = 'Helvetica-Bold';
const TEXT = '#1a1a1a';
const MUTED = '#555555';
const LINK = '#0b57d0';

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 40, bottom: 36, left: 55, right: 55 },
  info: { Title: `${cv.name} - CV`, Author: cv.name, Subject: cv.title },
  displayTitle: true,
  lang: 'en',
});
const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

await mkdir(new URL('../public/', import.meta.url), { recursive: true });
const stream = doc.pipe(createWriteStream(output));

function style(font = FONT, size = SIZE, color = TEXT) {
  return doc.font(font).fontSize(size).fillColor(color);
}

function heightOf(text, font = FONT, size = SIZE, options = {}) {
  style(font, size);
  return doc.heightOfString(text, { width, lineGap: 1.5, ...options });
}

function write(text, { font, size, color, ...options } = {}) {
  style(font, size, color).text(text, doc.page.margins.left, doc.y, { width, lineGap: 1.5, ...options });
}

/** Starts a new page if a block of this height does not fit on the current one. */
function ensureSpace(height) {
  if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage();
}

const HEADING_HEIGHT = 36;

/** `firstBlockHeight` keeps the heading on the same page as the first entry. */
function heading(title, firstBlockHeight) {
  ensureSpace(HEADING_HEIGHT + firstBlockHeight);
  doc.y += 10;
  write(title.toUpperCase(), { font: BOLD, size: 11 });
  const y = doc.y + 1;
  doc
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.margins.left + width, y)
    .lineWidth(0.5)
    .strokeColor('#999999')
    .stroke();
  doc.y = y + 6;
}

/** Writes a section of entries. No entry is split between two pages. */
function section(title, entries, measure, draw, gap = 4) {
  if (entries.length === 0) return;
  heading(title, measure(entries[0]));
  for (const entry of entries) {
    ensureSpace(measure(entry));
    draw(entry);
    doc.y += gap;
  }
}

const readableUrl = (url) => url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, '').replace(/\/$/, '');

// Header
write(cv.name, { font: BOLD, size: 22 });
write(`${cv.title}, ${cv.location}`, { size: 12, color: MUTED });
doc.x = doc.page.margins.left;
cv.links.forEach(({ label, url }, i) => {
  const last = i === cv.links.length - 1;
  style().text(`${label}: `, { continued: true, link: null, underline: false });
  style(FONT, SIZE, LINK).text(readableUrl(url), { continued: !last, link: url, underline: true });
  if (!last) style().text('     ', { continued: true, link: null, underline: false });
});

section(
  'Summary',
  [cv.summary],
  (text) => heightOf(text),
  (text) => write(text),
);

const BULLET_INDENT = 12;

/** Bullet with a hanging indent: wrapped lines align with the first line of text. */
function bullet(text) {
  ensureSpace(heightOf(text, FONT, SIZE, { width: width - BULLET_INDENT }));
  const x = doc.page.margins.left;
  const y = doc.y;
  style().text('\u2022', x, y, { lineBreak: false });
  doc.text(text, x + BULLET_INDENT, y, { width: width - BULLET_INDENT, lineGap: 1.5 });
}

const stackLine = (stack) => `Technologies: ${stack.join(', ')}`;
const bulletsHeight = (items) => items.reduce((total, item) => total + heightOf(item, FONT, SIZE, { width: width - BULLET_INDENT }), 0);

section(
  'Experience',
  cv.experience,
  (job) =>
    heightOf(`${job.role} - ${job.company}`, BOLD, TITLE_SIZE) +
    heightOf(job.summary) +
    bulletsHeight(job.highlights),
  (job) => {
    const y = doc.y;
    write(job.period, { color: MUTED, align: 'right' });
    doc.y = y;
    write(`${job.role} - ${job.company}`, { font: BOLD, size: TITLE_SIZE });
    write(job.summary);
    job.highlights.forEach(bullet);
  },
);

const projectTitle = ({ title, company, context }) => `${title} - ${company}${context.startsWith('For ') ? `, f${context.slice(1)}` : ''}`;
section(
  'Key projects',
  cv.keyProjects,
  (project) =>
    heightOf(projectTitle(project), BOLD, TITLE_SIZE) + bulletsHeight(project.highlights) + heightOf(stackLine(project.stack)),
  (project) => {
    write(projectTitle(project), { font: BOLD, size: TITLE_SIZE });
    project.highlights.forEach(bullet);
    write(stackLine(project.stack), { color: MUTED });
  },
);

const repoLine = ({ about, stack }) => `: ${about}. ${stack.join(', ')}.`;
section(
  'GitHub projects',
  cv.repositories.slice(0, 4),
  (repo) => heightOf(repo.name + repoLine(repo), BOLD),
  (repo) => {
    write(repo.name, { font: BOLD, color: LINK, link: repo.url, underline: true, continued: true });
    style().text(repoLine(repo), { link: null, underline: false });
  },
  2,
);

const skillLine = ([area, names]) => `${area}: ${names.join(', ')}`;
const areas = new Map();
for (const { name, area } of cv.skills.flatMap(({ items }) => items)) areas.set(area, [...(areas.get(area) ?? []), name]);

section(
  'Skills',
  [...areas],
  (skill) => heightOf(skillLine(skill)),
  (skill) => write(skillLine(skill)),
  2,
);

// An entry with a note has a title and a line of facts. A short entry has one line.
const facts = ({ box, place, note }) => (note ? `${place}, ${box}. ${note}` : `: ${place} (${box})`);
for (const { group, items } of cv.records) {
  section(
    group,
    items,
    (item) => heightOf(item.title, BOLD, SIZE) + (item.note ? heightOf(facts(item)) : 0),
    (item) => {
      const title = item.url ? { color: LINK, link: item.url, underline: true } : {};
      write(item.title, { font: BOLD, ...title, continued: !item.note });
      if (item.note) write(facts(item), { color: MUTED });
      else style().text(facts(item), { link: null, underline: false });
    },
    items.some(({ note }) => note) ? 4 : 2,
  );
}

// The built-in PDF fonts only have the Western European (WinAnsi) characters.
const unsupported = JSON.stringify(cv).match(/[^\x00-\x7F\xA0-\xFF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u2013\u2014\u2018-\u201A\u201C-\u201E\u2020-\u2022\u2026\u2030\u2039\u203A\u20AC\u2122]/gu);

doc.end();
await finished(stream);

if (unsupported) {
  console.warn(`Warning: these characters do not show correctly in the PDF: ${[...new Set(unsupported)].join(' ')}`);
}
console.log(`Created ${output}`);
