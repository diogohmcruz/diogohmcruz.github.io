// vite.config.ts runs this file in Node, at build time.
import { banner, icon } from './icons.ts';
import type { CV } from './schema';
import type { SectionId } from '../types';

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (text: string) => text.replace(/[&<>"']/g, (c) => entities[c]);

const label = (text: string) => `<p class="label">${esc(text)}</p>`;
/** Text that the page draws as a dot display. */
const led = (tag: string, text: string, className = '') =>
  `<${tag} class="led${className && ` ${className}`}">${esc(text)}</${tag}>`;

const panel = (id: SectionId, heading: string, help: string, body: string, attributes = 'class="panel"') =>
  `<section ${attributes} id="panel-${id}" data-section="${id}" aria-labelledby="${id}-title">` +
  `<div class="screen"><h2 id="${id}-title" tabindex="-1">${heading}</h2><p class="help">${esc(help)}</p>${body}</div></section>`;

const link = (url: string) => `<a href="${esc(url)}">${esc(url.replace(/^https?:\/\/(www\.)?/, '').split('?')[0])}</a>`;
const list = (items: string[], className = '') => `<ul${className && ` class="${className}"`}>${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
const stack = (items: string[]) => `<p class="stack">${esc(items.join(' · '))}</p>`;

/** One file on a memory card. `box` is a short value in a frame, and `more` is the text below. */
interface File {
  icon: string;
  /** A short name for the banner. */
  short: string;
  title: string;
  box: string;
  line: string;
  more: string;
}
interface Card {
  name: string;
  files: File[];
}
const COLUMNS = 3;
/** The memory cards of a section: a grid of cubes with pictures for each one, and below them the details of the selected file. */
function cards(id: SectionId, heading: string, help: string, all: Card[]): string {
  const rows = Math.max(2, ...all.map((card) => Math.ceil(card.files.length / COLUMNS)));
  const anchor = (card: number, file: number) => `${id}-${all[card].name.toLowerCase().replace(/\W+/g, '-')}-${file + 1}`;
  // Narrow screens show the cards in two lines.
  const narrow = all.length > 2 ? Math.ceil(all.length / 2) : all.length;
  const grids = all.map(({ name, files }, c) => {
    const tiles = files.map((file, i) => {
      return `<li><a class="cube" href="#${anchor(c, i)}" style="--late:${(i * 5 + c * 3) % 8}"><i class="far"></i><b class="front">${icon(file.icon)}</b><span>${esc(file.title)}</span></a></li>`;
    });
    const empty = '<li class="empty" aria-hidden="true"><b class="cube"><i class="far"></i><b class="front"></b></b></li>'.repeat(rows * COLUMNS - files.length);
    return (
      `<section class="card" style="--at-wide:${c};--at-narrow:${c % narrow}"><h3><span>${esc(name)}</span><i aria-hidden="true">${files.length}</i></h3>` +
      `<ul class="files">${tiles.join('')}${empty}</ul></section>`
    );
  });
  const details = all.flatMap(({ files }, c) =>
    files.map((file, i) => {
      return (
        `<article id="${anchor(c, i)}">${banner(file.icon, file.short)}` +
        `<h4>${esc(file.title)}</h4><p class="line"><b>${esc(file.box)}</b> ${esc(file.line)}</p>` +
        `${file.more && `<div class="more">${file.more}</div>`}</article>`
      );
    }),
  );
  return panel(
    id,
    heading,
    help,
    `<div class="rack">${grids.join('')}</div><div class="info">${details.join('')}</div>`,
    `class="panel cards" style="--wide:${all.length};--narrow:${narrow}"`,
  );
}

/** A stack can have a version: "Java 21" is the skill "Java". */
const plain = (item: string) => item.replace(/ \d+$/, '');

export function renderCv(cv: CV): string {
  const technologies = (company: string) => [
    ...new Set(cv.keyProjects.filter((project) => project.company === company).flatMap(({ stack }) => stack.map(plain))),
  ];
  const experience = cards('experience', 'Experience', `The work and education of ${cv.name}.`, [
    {
      name: 'Work',
      files: cv.experience.map((job) => ({
        icon: job.icon,
        short: job.company,
        title: job.role,
        box: job.period,
        line: job.company,
        more: `<p>${esc(job.summary)}</p>${list(job.highlights)}${stack(technologies(job.company))}`,
      })),
    },
    {
      name: 'Key projects',
      files: cv.keyProjects.map((project) => ({
        icon: project.icon,
        short: project.name,
        title: project.title,
        box: project.company,
        line: project.context,
        more: `${list(project.highlights)}${stack(project.stack)}`,
      })),
    },
    ...cv.records.map(({ group, items }) => ({
      name: group,
      files: items.map((item) => ({
        icon: item.icon,
        short: item.short ?? item.title,
        title: item.title,
        box: item.box,
        line: item.place,
        more: (item.note ? `<p>${esc(item.note)}</p>` : '') + (item.url ? `<p>${link(item.url)}</p>` : ''),
      })),
    })),
  ]);

  const projects = cv.repositories
    .map(
      (repo, i, all) =>
        `<article>${label(`GitHub repository ${i + 1} of ${all.length}`)}${led('h3', repo.name)}<p class="text">${esc(repo.about)} (${esc(repo.period)})</p>` +
        `${label('Built with')}<ul class="values">${repo.stack.map((item) => `<li>${led('span', item, 'dim')}</li>`).join('')}</ul>` +
        `${repo.highlights.length ? list(repo.highlights, 'text') : ''}<p class="text">${link(repo.url)}</p>` +
        `${repo.demo ? `<p class="text">Try it: ${link(repo.demo)}</p>` : ''}</article>`,
    )
    .join('');

  // A skill was used where its name is in the stack.
  const places = [...cv.keyProjects, ...cv.repositories];
  const used = (skill: string) =>
    places.filter(({ stack }) => stack.some((item) => plain(item) === skill)).map(({ name }) => name);
  const skills = cards(
    'skills',
    'Skills',
    `The skills of ${cv.name}.`,
    cv.skills.map(({ group, items }) => ({
      name: group,
      files: items.map((item) => {
        const where = used(item.name);
        return {
          icon: item.icon,
          short: item.short ?? item.name,
          title: item.name,
          box: item.area,
          line: item.note,
          more: where.length ? `<p>Used in: ${esc(where.join(', '))}.</p>` : '',
        };
      }),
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
    experience,
    panel('projects', 'Projects', `The public code of ${cv.name}.`, projects, 'class="panel pages"'),
    skills,
    panel('about', 'About me', 'Select a link, or download the CV.', about),
  ].join('\n');
}
