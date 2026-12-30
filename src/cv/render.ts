// vite.config.ts runs this file in Node, at build time.
import { icon } from './icons.ts';
import type { CV } from './schema';
import type { SectionId } from '../types';

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (text: string) => text.replace(/[&<>"']/g, (c) => entities[c]);

const label = (text: string) => `<p class="label">${esc(text)}</p>`;
/** Text that the page draws as a dot display. */
const led = (tag: string, text: string, className = '') =>
  `<${tag} class="led${className && ` ${className}`}">${esc(text)}</${tag}>`;

const panel = (id: SectionId, heading: string, help: string, body: string, className = '') =>
  `<section class="panel${className && ` ${className}`}" id="panel-${id}" data-section="${id}" aria-labelledby="${id}-title">` +
  `<div class="screen"><h2 id="${id}-title" tabindex="-1">${heading}</h2><p class="help">${esc(help)}</p>${body}</div></section>`;

/** One file on a memory card. `box` is a short value in a frame, and `more` is the text below. */
interface File {
  icon: string;
  title: string;
  box: string;
  line: string;
  more: string;
}
const COLUMNS = 4;
/** Two memory cards, A and B: a grid of pictures for each one, and below them the details of the selected file. */
function cards(id: SectionId, pair: { name: string; files: File[] }[]): string {
  const rows = Math.max(3, ...pair.map((card) => Math.ceil(card.files.length / COLUMNS)));
  const anchor = (card: number, file: number) => `${id}-${'ab'[card]}${file + 1}`;
  const grids = pair.map(({ name, files }, c) => {
    const tiles = files.map((file, i) => {
      const { svg, tile } = icon(file.icon);
      return `<li><a href="#${anchor(c, i)}" style="--tile:${tile}">${svg}<span>${esc(file.title)}</span></a></li>`;
    });
    const empty = '<li class="empty" aria-hidden="true"></li>'.repeat(rows * COLUMNS - files.length);
    return (
      `<section class="card"><h3><b aria-hidden="true">${'AB'[c]}</b><span>${esc(name)}</span><i aria-hidden="true">${files.length}</i></h3>` +
      `<ul class="files">${tiles.join('')}${empty}</ul></section>`
    );
  });
  const details = pair.flatMap(({ files }, c) =>
    files.map((file, i) => {
      const { svg, tile } = icon(file.icon);
      return (
        `<article id="${anchor(c, i)}"><div class="picture" style="--tile:${tile}">${svg}</div>` +
        `<h4>${esc(file.title)}</h4><p class="line"><b>${esc(file.box)}</b> ${esc(file.line)}</p>${file.more}</article>`
      );
    }),
  );
  return `<div class="pair">${grids.join('')}</div><div class="info">${details.join('')}</div>`;
}

export function renderCv(cv: CV): string {
  const experience = cards('experience', [
    {
      name: 'Work',
      files: cv.experience.map((job) => ({
        icon: job.icon,
        title: job.role,
        box: job.period,
        line: job.company,
        more: `<ul>${job.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`,
      })),
    },
    {
      name: 'Education',
      files: cv.education.map((item) => ({
        icon: item.kind,
        title: item.title,
        box: item.period,
        line: `${item.kind}, ${item.school}`,
        more: `<p>${esc(item.note)}</p>`,
      })),
    },
  ]);

  const projects = cv.projects
    .map(
      (project) =>
        `<article>${label('Project')}${led('h3', project.name)}${label('Built with')}` +
        `<ul class="values">${project.stack.map((item) => `<li>${led('span', item, 'dim')}</li>`).join('')}</ul><p class="text">${esc(project.description)}</p>` +
        (project.url ? `<p class="text"><a href="${esc(project.url)}">${esc(project.url.replace(/^https?:\/\//, ''))}</a></p>` : '') +
        `</article>`,
    )
    .join('');

  const skills = cards(
    'skills',
    cv.skills.map(({ group, items }) => ({
      name: group,
      files: items.map((item) => ({
        icon: item.icon,
        title: item.name,
        box: `${item.years} years`,
        line: item.area,
        more: `<p>${esc(item.note)}</p>`,
      })),
    })),
  );

  const slot = (url: string, name: string, icon: string, note: string, extra = '') =>
    `<li><a href="${esc(url)}" data-icon="${icon}" data-note="${esc(note)}"${extra}>${esc(name)}</a></li>`;
  const picture = (url: string, name: string) => (url.startsWith('mailto:') ? 'mail' : /code|git/i.test(name) ? 'code' : 'globe');
  const about =
    `${label('Name')}${led('h3', cv.name)}${label('Role')}${led('p', cv.title, 'dim')}` +
    `<p class="text">${esc(cv.summary)}</p><p class="text">${esc(cv.location)}</p>` +
    `<ul class="slots">${slot('./cv.pdf', 'Download CV', 'download', 'PDF file', ' class="download-cv" download')}` +
    `${cv.links.map((l) => slot(l.url, l.label, picture(l.url, l.label), l.url.replace(/^(https?:\/\/|mailto:)/, ''))).join('')}</ul>`;

  return [
    panel('experience', 'Experience', `The work and education of ${cv.name}.`, experience, 'cards'),
    panel('projects', 'Projects', `Projects by ${cv.name}.`, projects, 'pages'),
    panel('skills', 'Skills', `The skills of ${cv.name}.`, skills, 'cards'),
    panel('about', 'About me', 'Select a link, or download the CV.', about),
  ].join('\n');
}
