export interface CV {
  name: string;
  title: string;
  summary: string;
  location: string;
  links: { label: string; url: string }[];
  /** The first memory card of the Experience screen. `icon` is a name from scripts/icons/scenes.ts, or a slug from https://simpleicons.org. */
  experience: { role: string; company: string; period: string; icon: string; summary: string; highlights: string[] }[];
  /**
   * The second memory card of the Experience screen: the projects at work. `name` is a short name for the skills.
   * `company` is the same text as in `experience`: each job shows the technologies of its projects.
   */
  keyProjects: { name: string; icon: string; title: string; company: string; context: string; highlights: string[]; stack: string[] }[];
  /** The other memory cards of the Experience screen. Each group is one card, and one section of the PDF. */
  records: { group: string; items: Entry[] }[];
  /** The Projects screen: public repositories, one on each page. The PDF has the first four only. */
  repositories: { name: string; about: string; period: string; highlights: string[]; stack: string[]; url: string; demo?: string }[];
  /** Each group is one memory card of the Skills screen: six groups at most, with 12 skills at most. `area` groups the skills in the PDF. */
  skills: { group: string; items: Skill[] }[];
}
interface Entry {
  icon: string;
  title: string;
  /** A shorter title for the banner. */
  short?: string;
  /** A short value in a frame: a year, or a level. */
  box: string;
  place: string;
  note?: string;
  url?: string;
}
/** The page finds where a skill was used: it looks for `name` in the `stack` of each project and repository. */
interface Skill {
  name: string;
  /** A shorter name for the banner. */
  short?: string;
  icon: string;
  area: string;
  note: string;
}
