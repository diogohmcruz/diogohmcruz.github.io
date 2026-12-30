// vite.config.ts runs this file in Node: keep every import type-only.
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

export function renderCv(cv: CV): string {
  const experience = cv.experience
    .map(
      (job) =>
        `<article>${label(job.period)}${led('h3', job.role)}${label('Company')}${led('p', job.company, 'dim')}` +
        `<ul class="text">${job.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></article>`,
    )
    .join('');

  const projects = cv.projects
    .map(
      (project) =>
        `<article>${label('Project')}${led('h3', project.name)}${label('Built with')}` +
        `<ul class="values">${project.stack.map((item) => `<li>${led('span', item, 'dim')}</li>`).join('')}</ul><p class="text">${esc(project.description)}</p>` +
        (project.url ? `<p class="text"><a href="${esc(project.url)}">${esc(project.url.replace(/^https?:\/\//, ''))}</a></p>` : '') +
        `</article>`,
    )
    .join('');

  const skills = cv.skills
    .map(
      (group) =>
        `<h3 class="label">${esc(group.group)}</h3>` +
        `<ul class="values">${group.items.map((item) => `<li>${led('span', item)}</li>`).join('')}</ul>`,
    )
    .join('');
  const education =
    `<h3 class="label">Education</h3><ul class="values stack">` +
    cv.education
      .map((e) => `<li>${led('span', e.degree, 'dim')}<p class="text">${esc(e.school)}, ${esc(e.period)}</p></li>`)
      .join('') +
    `</ul>`;

  const slot = (url: string, name: string, icon: string, note: string, extra = '') =>
    `<li><a href="${esc(url)}" data-icon="${icon}" data-note="${esc(note)}"${extra}>${esc(name)}</a></li>`;
  const icon = (url: string, name: string) => (url.startsWith('mailto:') ? 'mail' : /code|git/i.test(name) ? 'code' : 'globe');
  const about =
    `${label('Name')}${led('h3', cv.name)}${label('Role')}${led('p', cv.title, 'dim')}` +
    `<p class="text">${esc(cv.summary)}</p><p class="text">${esc(cv.location)}</p>` +
    `<ul class="slots">${slot('./cv.pdf', 'Download CV', 'download', 'PDF file', ' class="download-cv" download')}` +
    `${cv.links.map((l) => slot(l.url, l.label, icon(l.url, l.label), l.url.replace(/^(https?:\/\/|mailto:)/, ''))).join('')}</ul>`;

  return [
    panel('experience', 'Experience', `The work experience of ${cv.name}.`, experience, 'pages'),
    panel('projects', 'Projects', `Projects by ${cv.name}.`, projects, 'pages'),
    panel('skills', 'Skills', `The skills and education of ${cv.name}.`, `${skills}${education}`),
    panel('about', 'About me', 'Select a link, or download the CV.', about),
  ].join('\n');
}
