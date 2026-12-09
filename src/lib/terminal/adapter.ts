import { portfolio } from './data';

export const normalize = (value: string) => value.toLowerCase().trim();
export const quoteArgument = (value: string) => /\s|["'\\]/.test(value) ? `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` : value;
export const matchProject = (query: string) => portfolio.projects.find(project => [project.id, project.name, ...project.aliases].some(value => normalize(value) === normalize(query)));
export const matchSkill = (query: string) => portfolio.skills.find(skill => [skill.id, skill.name, ...skill.aliases].some(value => normalize(value) === normalize(query)));
export const entities = [
  ...portfolio.projects.map(p => ({ id: p.id, name: p.name, kind: 'project' as const, description: p.description })),
  ...portfolio.experience.map(e => ({ id: e.id, name: e.organization, kind: 'experience' as const, description: `${e.role} · ${e.period}` })),
  ...portfolio.skills.map(s => ({ id: s.id, name: s.name, kind: s.category === 'capability' ? 'capability' as const : s.category === 'domain' ? 'domain' as const : 'technology' as const, description: s.category })),
];
export type Entity = typeof entities[number];
export const matchEntity = (query: string) => {
  const id = matchProject(query)?.id || matchSkill(query)?.id;
  return entities.find(e => e.id === id || normalize(e.id) === normalize(query) || normalize(e.name) === normalize(query));
};
export const relationshipsFor = (id: string) => portfolio.relationships.filter(r => r.source === id || r.target === id);
export const entityName = (id: string) => entities.find(e => e.id === id)?.name || id;

/** Shared scoring for palette, explorer, and completion; aliases are searchable. */
export function matchScore(query: string, values: string[]): number {
  const q = normalize(query);
  if (!q) return 1;
  return Math.max(0, ...values.map(value => {
    const v = normalize(value);
    return v === q ? 100 : v.startsWith(q) ? 80 : q.split(/\s+/).every(word => v.includes(word)) ? 40 : 0;
  }));
}
