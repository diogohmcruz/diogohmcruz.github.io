import type { CV } from './schema';
import type { Faces } from '../types';

/** What each face of the cube shows. */
export const previewFaces = (cv: CV): Faces => ({
  experience: { cards: ['Work', 'Education'] },
  projects: {
    rows: [
      ['Latest', cv.projects[0].name],
      ['Total', String(cv.projects.length).padStart(2, '0')],
    ],
  },
  skills: { cards: [cv.skills[0].group, cv.skills[1].group] },
  about: {
    rows: [
      ['Name', cv.name],
      ['Place', cv.location.split(/[,(]/)[0].trim()],
    ],
  },
});
