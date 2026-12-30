export interface CV {
  name: string;
  title: string;
  summary: string;
  location: string;
  links: { label: string; url: string }[];
  /** `icon` is a name from src/cv/icons.ts, or a slug from https://simpleicons.org. */
  experience: { role: string; company: string; period: string; icon: string; highlights: string[] }[];
  education: { kind: 'Degree' | 'Certificate' | 'Course'; title: string; school: string; period: string; note: string }[];
  projects: { name: string; description: string; stack: string[]; url?: string }[];
  /** Two groups: the two memory cards of the Skills screen. `area` groups the skills in the PDF. */
  skills: { group: string; items: Skill[] }[];
}
export interface Skill {
  name: string;
  icon: string;
  area: string;
  years: number;
  note: string;
}
