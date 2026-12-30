import type { CV } from './schema';
import type { Faces } from '../types';

/** What each face of the cube shows. */
export const previewFaces = (cv: CV): Faces => ({
  experience: { cards: ['Work', 'Key projects', ...cv.records.map(({ group }) => group)] },
  projects: {
    rows: [
      ['Latest', cv.repositories[0].name],
      ['Total', String(cv.repositories.length).padStart(2, '0')],
    ],
  },
  skills: { cards: cv.skills.map(({ group }) => group) },
  about: {
    rows: [
      ['Name', cv.name],
      ['Place', cv.location.split(/[,(]/)[0].trim()],
    ],
  },
});
