import { portfolio } from './data';
import { matchProject, quoteArgument } from './adapter';

export type VirtualNode = { name: string; path: string; kind: 'directory' | 'file'; summary: string; content?: string; projectId?: string };
const nodes = new Map<string, VirtualNode>();
function add(path: string, summary: string, content?: string, projectId?: string) {
  nodes.set(path, { path, name: path.split('/').pop() || '~', kind: content === undefined ? 'directory' : 'file', summary, content, projectId });
}
add('/', 'Portfolio home');
add('/projects', `${portfolio.projects.length} projects`);
add('/skills', `${portfolio.skills.length} skill and domain entries`);
add('/experience', `${portfolio.experience.length} roles`);
add('/about.md', portfolio.person.role, `# ${portfolio.person.name}\n\n${portfolio.person.intro}\n\n${portfolio.person.focus.join(' · ')}`);
add('/contact.md', 'Public contact links', portfolio.links.filter(l => ['email', 'linkedin', 'github', 'portfolio'].includes(l.id)).map(l => `${l.label}: ${l.url}`).join('\n'));
for (const p of portfolio.projects) {
  const path = `/projects/${p.id}`;
  add(path, p.description, undefined, p.id);
  add(`${path}/README.md`, 'Overview and public links', `# ${p.name}\n\n${p.description}\n\nStack: ${p.stack.join(', ') || 'Not documented'}\n\n${[p.repository && `Repository: ${p.repository}`, p.demo && `Demo: ${p.demo}`, p.url && `Portfolio context: ${p.url}`].filter(Boolean).join('\n')}`, p.id);
  add(`${path}/stack.json`, `${p.stack.length} technologies`, JSON.stringify({ project: p.id, stack: p.stack, skills: p.skills }, null, 2), p.id);
  if (p.architecture) add(`${path}/architecture.md`, 'Documented project context', `# ${p.name} · architecture context\n\n${p.architecture}`, p.id);
}
for (const s of portfolio.skills) add(`/skills/${s.id}.md`, s.category, `# ${s.name}\n\n${s.category}\n\n${s.evidence.map(e => `${e.label} (${e.kind})\n${e.detail || 'Recorded in the portfolio skill map.'}\n${e.url || ''}`).join('\n\n') || 'No supporting sources recorded.'}`);
for (const e of portfolio.experience) add(`/experience/${e.id}.md`, `${e.role} · ${e.organization}`, `# ${e.organization}\n${e.role} · ${e.period}\n\n${e.description}\n\n${e.url || ''}`);

/** Pure virtual path handling. No host APIs, evaluation, expansion, or network. */
export function normalizePath(path: string, cwd = '/'): string {
  if (path.length > 2048 || [...path].some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) throw new Error('Path contains unsupported characters.');
  if (path.startsWith('~') && path !== '~' && !path.startsWith('~/')) throw new Error('Use ~ or ~/path for the virtual home.');
  const rooted = path.startsWith('/') || path.startsWith('~');
  const parts = rooted ? [] : cwd.split('/').filter(Boolean);
  for (const part of path.replace(/^~(?=\/|$)/, '').split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return '/' + parts.join('/');
}
export function resolvePath(path: string, cwd = '/'): VirtualNode {
  const normalized = normalizePath(path, cwd);
  let current = '';
  for (const part of normalized.split('/').filter(Boolean)) {
    const parent = nodes.get(current || '/');
    if (parent?.kind === 'file') throw new Error(`${parent.path}: is a file, not a directory.`);
    const canonical = current === '/projects' ? matchProject(part)?.id || part : part;
    const next = `${current}/${canonical}`;
    const found = nodes.get(next) || [...nodes.values()].find(n => n.path.toLowerCase() === next.toLowerCase());
    if (!found) throw new Error(`${path}: no such file or directory.`);
    current = found.path;
  }
  return nodes.get(current || '/')!;
}
export function listDirectory(path: string, cwd = '/'): VirtualNode[] {
  const node = resolvePath(path, cwd);
  if (node.kind !== 'directory') throw new Error(`${node.path}: is a file. Use cat ${quoteArgument(node.path)}.`);
  const prefix = node.path === '/' ? '/' : `${node.path}/`;
  return [...nodes.values()].filter(n => n.path !== node.path && n.path.startsWith(prefix) && !n.path.slice(prefix.length).includes('/'));
}
export const promptPath = (cwd: string) => cwd === '/' ? '~' : `~${cwd}`;
export function pathCompletions(command: string, partial: string, cwd: string) {
  const slash = partial.lastIndexOf('/');
  const base = slash >= 0 ? partial.slice(0, slash + 1) : '';
  const prefix = partial.slice(slash + 1).toLowerCase();
  try {
    return listDirectory(base || '.', cwd)
      .filter(n => (command !== 'cd' || n.kind === 'directory') && n.name.toLowerCase().startsWith(prefix))
      .map(n => ({ value: base + n.name + (n.kind === 'directory' ? '/' : ''), label: n.name + (n.kind === 'directory' ? '/' : ''), description: n.summary }));
  } catch { return []; }
}
