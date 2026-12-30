// Generates public/cv.pdf from src/cv/data.ts.
// Node removes the TypeScript types itself, so the .ts file is imported directly.
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { cv } from '../src/cv/data.ts';

const output = fileURLToPath(new URL('../public/cv.pdf', import.meta.url));

const FONT = 'Helvetica';
const BOLD = 'Helvetica-Bold';
const TEXT = '#1a1a1a';
const MUTED = '#555555';
const LINK = '#0b57d0';

const doc = new PDFDocument({
  size: 'A4',
  margins: { top: 50, bottom: 50, left: 55, right: 55 },
  info: { Title: `${cv.name} - CV`, Author: cv.name, Subject: cv.title },
  displayTitle: true,
  lang: 'en',
});
const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;

await mkdir(new URL('../public/', import.meta.url), { recursive: true });
const stream = doc.pipe(createWriteStream(output));

function style(font = FONT, size = 10, color = TEXT) {
  return doc.font(font).fontSize(size).fillColor(color);
}

function heightOf(text, font = FONT, size = 10, options = {}) {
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
function section(title, entries, measure, draw) {
  if (entries.length === 0) return;
  heading(title, measure(entries[0]));
  for (const entry of entries) {
    ensureSpace(measure(entry));
    draw(entry);
    doc.y += 5;
  }
}

const readableUrl = (url) => url.replace(/^(https?:\/\/(www\.)?|mailto:|tel:)/, '').replace(/\/$/, '');

// Header
write(cv.name, { font: BOLD, size: 22 });
write(cv.title, { size: 12, color: MUTED });
write(cv.location, { color: MUTED });
for (const { label, url } of cv.links) {
  style().text(`${label}: `, doc.page.margins.left, doc.y, { continued: true, lineGap: 1.5 });
  style(FONT, 10, LINK).text(readableUrl(url), { link: url, underline: true });
}

section(
  'Summary',
  [cv.summary],
  (text) => heightOf(text),
  (text) => write(text),
);

const BULLET_INDENT = 12;

/** Bullet with a hanging indent: wrapped lines align with the first line of text. */
function bullet(text) {
  ensureSpace(heightOf(text, FONT, 10, { width: width - BULLET_INDENT }));
  const x = doc.page.margins.left;
  const y = doc.y;
  style().text('\u2022', x, y, { lineBreak: false });
  doc.text(text, x + BULLET_INDENT, y, { width: width - BULLET_INDENT, lineGap: 1.5 });
}

section(
  'Experience',
  cv.experience,
  (job) =>
    heightOf(`${job.role} - ${job.company}`, BOLD, 10.5) +
    heightOf(job.period) +
    job.highlights.reduce((total, item) => total + heightOf(item, FONT, 10, { width: width - BULLET_INDENT }), 0),
  (job) => {
    write(`${job.role} - ${job.company}`, { font: BOLD, size: 10.5 });
    write(job.period, { color: MUTED });
    job.highlights.forEach(bullet);
  },
);

section(
  'Projects',
  cv.projects,
  (project) =>
    heightOf(project.name, BOLD, 10.5) +
    heightOf(project.description) +
    heightOf(`Stack: ${project.stack.join(', ')}`) +
    (project.url ? heightOf(readableUrl(project.url)) : 0),
  (project) => {
    write(project.name, { font: BOLD, size: 10.5 });
    write(project.description);
    write(`Stack: ${project.stack.join(', ')}`, { color: MUTED });
    if (project.url) write(readableUrl(project.url), { color: LINK, link: project.url, underline: true });
  },
);

const skillLine = ([area, names]) => `${area}: ${names.join(', ')}`;
const areas = new Map();
for (const { name, area } of cv.skills.flatMap(({ items }) => items)) areas.set(area, [...(areas.get(area) ?? []), name]);

section(
  'Skills',
  [...areas],
  (skill) => heightOf(skillLine(skill)),
  (skill) => write(skillLine(skill)),
);

section(
  'Education and certificates',
  cv.education,
  (item) => heightOf(item.title, BOLD, 10.5) + heightOf(`${item.school}, ${item.period}`),
  (item) => {
    write(item.title, { font: BOLD, size: 10.5 });
    write(`${item.school}, ${item.period}`, { color: MUTED });
  },
);

// The built-in PDF fonts only have the Western European (WinAnsi) characters.
const unsupported = JSON.stringify(cv).match(/[^\x00-\x7F\xA0-\xFF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u2013\u2014\u2018-\u201A\u201C-\u201E\u2020-\u2022\u2026\u2030\u2039\u203A\u20AC\u2122]/gu);

doc.end();
await finished(stream);

if (unsupported) {
  console.warn(`Warning: these characters do not show correctly in the PDF: ${[...new Set(unsupported)].join(' ')}`);
}
console.log(`Created ${output}`);
