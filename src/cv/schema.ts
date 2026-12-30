export interface CV {
  name: string;
  title: string;
  summary: string;
  location: string;
  links: { label: string; url: string }[];
  experience: { role: string; company: string; period: string; highlights: string[] }[];
  projects: { name: string; description: string; stack: string[]; url?: string }[];
  skills: { group: string; items: string[] }[];
  education: { degree: string; school: string; period: string }[];
}
