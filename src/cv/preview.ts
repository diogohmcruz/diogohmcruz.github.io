import type { CV } from './schema';
import type { FaceRows } from '../types';

/** The two lines on each face of the cube. */
export const previewRows = (cv: CV): FaceRows => ({
  experience: [
    ['Now', cv.experience[0].role],
    ['Since', cv.experience[cv.experience.length - 1].period.split(/\s*[-–]\s*/)[0]],
  ],
  projects: [
    ['Latest', cv.projects[0].name],
    ['Total', String(cv.projects.length).padStart(2, '0')],
  ],
  skills: cv.skills.slice(1, 3).map((s): [string, string] => [s.group, s.items[0]]),
  about: [
    ['Name', cv.name],
    ['Place', cv.location.split(/[,(]/)[0].trim()],
  ],
});
