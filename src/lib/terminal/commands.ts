import { portfolio } from './data';
import { parseCommand } from './parser';
import { matchProject, matchSkill, matchEntity, normalize, quoteArgument, matchScore } from './adapter';
import { listDirectory, resolvePath, pathCompletions } from './filesystem';

export type Theme = 'light' | 'dark';
export type CommandContext = { history: string[]; theme: Theme; cwd?: string };
export type Completion = { value: string; label: string; description: string };
export type TerminalBlock =
  | { type: 'text'; text: string; tone?: 'muted' | 'accent' | 'warning' | 'error' }
  | { type: 'rows'; rows: { label: string; value: string; href?: string }[] }
  | { type: 'list'; items: { title: string; description?: string; meta?: string; href?: string; command?: string }[] }
  | { type: 'commands'; commands: { label: string; command: string; description?: string }[] }
  | { type: 'code'; text: string; language: string }
  | { type: 'links'; links: { label: string; url: string }[] };
export type TerminalResult = {
  title: string;
  blocks: TerminalBlock[];
  error?: boolean;
  action?: { type: 'clear' } | { type: 'theme'; theme: Theme } | { type: 'navigate'; url: string } | { type: 'directory'; path: string };
};
type CommandDefinition = {
  name: string;
  aliases?: string[];
  group: 'Discover' | 'Explore' | 'Connect' | 'Terminal';
  usage: string;
  description: string;
  examples: string[];
  run: (args: string[], context: CommandContext) => TerminalResult;
};

const publicLink = (id: string) => portfolio.links.find((link) => link.id === id);
const text = (value: string, tone?: Extract<TerminalBlock, { type: 'text' }>['tone']): TerminalBlock => ({ type: 'text', text: value, ...(tone ? { tone } : {}) });
const suggestions = (commands: string[]): TerminalBlock => ({ type: 'commands', commands: commands.map((command) => ({ label: command, command })) });
const result = (title: string, blocks: TerminalBlock[]): TerminalResult => ({ title, blocks });
const error = (message: string, alternatives: string[] = ['help']): TerminalResult => ({
  title: 'error', error: true,
  blocks: [text(message, 'error'), ...(alternatives.length ? [suggestions(alternatives)] : [])],
});
const usageError = (command: string, message = 'Those arguments are not supported.') => error(`${message} Usage: ${command}`, [`help ${command.split(' ')[0]}`]);
const allTags = () => [...new Set(portfolio.projects.flatMap((project) => project.tags))].sort();

function showLinks(title: string, ids: string[]): TerminalResult {
  const links = ids.flatMap((id) => {
    const link = publicLink(id);
    return link ? [{ label: link.label, url: link.url }] : [];
  });
  return result(title, links.length ? [{ type: 'links', links }] : [text('No public link is available in the portfolio data yet.', 'muted')]);
}

function showProjects(args: string[]): TerminalResult {
  let tag: string | undefined;
  if (args.length) {
    if (args.length !== 2 || args[0] !== '--tag' || !args[1] || args[1].startsWith('--')) return usageError('projects [--tag <tag>]');
    tag = normalize(args[1]);
  }
  const projects = portfolio.projects.filter((project) => !tag || project.tags.some((value) => normalize(value) === tag));
  if (!projects.length) return result('No matching projects', [
    text(tag ? `No projects have the tag “${tag}”.` : 'No projects are available yet.', 'muted'),
    text(`Available tags: ${allTags().join(', ') || 'none'}.`, 'muted'),
    suggestions(['projects']),
  ]);
  return { ...result(`${projects.length} project${projects.length === 1 ? '' : 's'}${tag ? ` · ${tag}` : ''}`, [
    { type: 'list', items: projects.map((project) => ({
      title: project.name, description: project.description,
      meta: `${project.id}  ·  ${project.tags.join(' / ')}`,
      command: `project ${quoteArgument(project.id)}`,
    })) },
    text('Select a project or use project <slug> to inspect its stack, links, and related skills.', 'muted'),
  ]) };
}

function showProject(args: string[]): TerminalResult {
  if (args.length !== 1 || !args[0]) return usageError('project <slug>');
  const project = matchProject(args[0]);
  if (!project) return error(`No project matches “${args[0]}”. Use projects to see the available identifiers.`, ['projects']);
  const linkedUrls = new Set<string>();
  const links = [
    ...(project.demo ? [{ label: 'Live demo', url: project.demo }] : []),
    ...(project.repository ? [{ label: 'Repository', url: project.repository }] : []),
    ...(project.url ? [{ label: project.url === publicLink('skill-map')?.url ? 'Skill-map entry' : 'Public project context', url: project.url }] : []),
  ].filter((link) => {
    if (linkedUrls.has(link.url)) return false;
    linkedUrls.add(link.url);
    return true;
  });
  const skills = project.skills.map((id) => portfolio.skills.find((skill) => skill.id === id)).filter((skill) => skill !== undefined);
  return { ...result(project.name, [
    text(project.description),
    { type: 'rows', rows: [
      { label: 'Identifier', value: project.id },
      { label: 'Stack', value: project.stack.join(' · ') || 'Not specified in the public source' },
      { label: 'Tags', value: project.tags.join(' · ') || 'Uncategorized' },
    ] },
    text(project.architecture ? `Architecture: ${project.architecture}` : 'Architecture details are not documented in the public portfolio.', 'muted'),
    ...(links.length ? [{ type: 'links' as const, links }] : [text('No public repository or demo link is listed for this project.', 'muted')]),
    ...(skills.length ? [text('Related skills', 'muted'), { type: 'commands' as const, commands: skills.map((skill) => ({ label: skill.name, command: `skills ${quoteArgument(skill.id)} --evidence` })) }] : []),
  ]) };
}

function showSkills(args: string[]): TerminalResult {
  const queries: string[] = [];
  let evidence = false;
  for (const argument of args) {
    if (argument === '--evidence' && !evidence) evidence = true;
    else if (argument.startsWith('-') || !argument) return usageError('skills [query] [--evidence]');
    else queries.push(argument);
  }
  if (queries.length > 1) return usageError('skills [query] [--evidence]', 'Wrap a multi-word skill in quotes.');
  const query = normalize(queries[0] || '');
  const exactMatch = query ? matchSkill(query) : undefined;
  const skills = exactMatch ? [exactMatch] : portfolio.skills.filter((skill) => query ? [skill.id, skill.name, skill.category, ...skill.aliases].some((value) => normalize(value).includes(query)) : skill.category !== 'domain');
  if (!skills.length) return result('No matching skills', [text(`No skills match “${queries[0]}”.`, 'muted'), suggestions(['skills', 'skills python --evidence'])]);
  const blocks: TerminalBlock[] = [{ type: 'list', items: skills.map((skill) => ({
    title: skill.name, meta: skill.category,
    description: `${skill.evidence.length} supporting ${skill.evidence.length === 1 ? 'source' : 'sources'}`,
    ...(!evidence ? { command: `skills ${quoteArgument(skill.id)} --evidence` } : {}),
  })) }];
  if (evidence) {
    for (const skill of skills) {
      blocks.push(text(`${skill.name} · evidence`, 'accent'));
      if (!skill.evidence.length) {
        blocks.push(text('No supporting project or experience is linked in the current dataset.', 'muted'));
        continue;
      }
      blocks.push({ type: 'list', items: skill.evidence.map((source) => ({
        title: source.label, description: source.detail, meta: source.kind,
        ...(source.url ? { href: source.url } : {}),
        ...(source.kind === 'project' && matchProject(source.id) ? { command: `project ${quoteArgument(source.id)}` } : {}),
      })) });
    }
  } else blocks.push(text('Inspect supporting work with skills <query> --evidence.', 'muted'));
  return result(`${skills.length} skill${skills.length === 1 ? '' : 's'}${query ? ` · ${queries[0]}` : ''}`, blocks);
}

function entityName(id: string): string {
  return portfolio.projects.find((project) => project.id === id)?.name
    || portfolio.skills.find((skill) => skill.id === id)?.name
    || portfolio.experience.find((experience) => experience.id === id)?.organization
    || id;
}

function showConnections(args: string[]): TerminalResult {
  if (args.length !== 1 || !args[0]) return usageError('connections <topic>');
  const query = normalize(args[0]);
  const exact = matchProject(query)?.id || matchSkill(query)?.id || portfolio.experience.find((experience) => [experience.id, experience.organization].some((value) => normalize(value) === query))?.id;
  const ids = new Set(exact ? [exact] : [
    ...portfolio.projects.filter((project) => [project.id, project.name, ...project.aliases].some((value) => normalize(value).includes(query))).map((project) => project.id),
    ...portfolio.skills.filter((skill) => [skill.id, skill.name, ...skill.aliases].some((value) => normalize(value).includes(query))).map((skill) => skill.id),
    ...portfolio.experience.filter((experience) => [experience.id, experience.organization, experience.role].some((value) => normalize(value).includes(query))).map((experience) => experience.id),
  ]);
  const relationships = portfolio.relationships.filter((relationship) => ids.has(relationship.source) || ids.has(relationship.target));
  if (!relationships.length) return result('No recorded connections', [text(`The shared portfolio dataset has no connections for “${args[0]}”.`, 'muted'), suggestions(['connections rag', 'skills', 'open skill-map'])]);
  const visible = relationships.slice(0, 40);
  return { ...result(`${relationships.length} connection${relationships.length === 1 ? '' : 's'} · ${exact ? entityName(exact) : args[0]}`, [
    text('Relationships from the shared portfolio skill map.', 'muted'),
    { type: 'list', items: visible.map((relationship) => ({
      title: `${entityName(relationship.source)} → ${entityName(relationship.target)}`,
      description: relationship.context,
      meta: relationship.label,
      ...(relationship.evidenceUrl ? { href: relationship.evidenceUrl } : {}),
    })) },
    ...(visible.length < relationships.length ? [text(`Showing the first ${visible.length} of ${relationships.length}. Explore the full graph in the skill map.`, 'muted')] : []),
    suggestions(['open skill-map']),
  ]) };
}

/** Destinations come only from committed public content. Visitor URLs are never accepted. */
export function resolveDestination(target: string): { label: string; url: string } | undefined {
  const normalized = normalize(target);
  const aliases = new Map([['main', 'portfolio'], ['home', 'portfolio'], ['website', 'portfolio'], ['skillmap', 'skill-map'], ['map', 'skill-map'], ['cv', 'resume'], ['contact', 'email']]);
  const link = publicLink(aliases.get(normalized) || normalized);
  if (link && isAllowedPublicUrl(link.url)) return { label: link.label, url: link.url };
  const project = matchProject(target);
  const url = project?.demo || project?.url || project?.repository;
  return project && url && isAllowedPublicUrl(url) ? { label: project.name, url } : undefined;
}

function isAllowedPublicUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'mailto:';
  } catch { return false; }
}

function noArguments(command: string, args: string[], run: () => TerminalResult): TerminalResult {
  return args.length ? usageError(command) : run();
}

const filesystemCommands: CommandDefinition[] = [
  { name: 'ls', group: 'Explore', usage: 'ls [-l] [path]', description: 'List the current or specified virtual directory. -l includes metadata.', examples: ['ls', 'ls -l /projects'], run: (args, ctx) => filesystemResult(() => {
    const detailed = args[0] === '-l';
    const paths = detailed ? args.slice(1) : args;
    if (paths.length > 1 || paths[0]?.startsWith('-')) return usageError('ls [-l] [path]');
    const path = resolvePath(paths[0] || '.', ctx.cwd);
    const entries = listDirectory(path.path);
    return result(path.path, [{ type: 'list', items: entries.map(n => ({ title: n.name + (n.kind === 'directory' ? '/' : ''), ...(detailed ? { description: n.summary, meta: n.kind === 'directory' ? 'directory · read only' : `text · ${new TextEncoder().encode(n.content).length} bytes` } : { meta: n.kind }), command: `${n.kind === 'directory' ? 'cd' : 'cat'} ${quoteArgument(n.path)}` })) }]);
  }, 'ls') },
  { name: 'cd', group: 'Terminal', usage: 'cd [path]', description: 'Change directory. Bare cd, ~, and / return home; . stays and .. goes up.', examples: ['cd projects', 'cd ~', 'cd /'], run: (args, ctx) => filesystemResult(() => {
    if (args.length > 1) return usageError('cd [path]', 'Quote names containing spaces.');
    if (args[0] === '...') return error('Use two dots to move to the parent directory.', ['cd ..']);
    const node = resolvePath(args[0] || '/', ctx.cwd);
    if (node.kind !== 'directory') return error(`${node.path}: is a file. Read it with cat.`, [`cat ${quoteArgument(node.path)}`]);
    return { title: node.path, blocks: [text(node.summary, 'muted'), ...(node.projectId ? [suggestions([`project ${node.projectId}`, 'cat README.md'])] : [])], action: { type: 'directory', path: node.path } };
  }, 'cd') },
  { name: 'pwd', group: 'Terminal', usage: 'pwd', description: 'Print the absolute virtual directory. / and ~ refer to the same home.', examples: ['pwd'], run: (args, ctx) => noArguments('pwd', args, () => result(ctx.cwd || '/', [])) },
  { name: 'cat', group: 'Explore', usage: 'cat <path>', description: 'Read a portfolio text file: Markdown or JSON.', examples: ['cat about.md', 'cat /projects/LexOrchestrator/README.md'], run: (args, ctx) => filesystemResult(() => {
    if (args.length !== 1) return usageError('cat <path>');
    const node = resolvePath(args[0], ctx.cwd);
    if (node.kind !== 'file') return error(`${node.path}: is a directory. List its contents with ls.`, [`ls ${quoteArgument(node.path)}`]);
    return result(node.path, [{ type: 'code', text: node.content || '', language: node.name.endsWith('.json') ? 'json' : 'markdown' }]);
  }, 'cat') },
  { name: 'tree', group: 'Explore', usage: 'tree [path]', description: 'Show a clickable directory tree. Large trees are limited to 70 entries; choose a directory to explore further.', examples: ['tree', 'tree /projects/LexOrchestrator'], run: (args, ctx) => filesystemResult(() => {
    if (args.length > 1) return usageError('tree [path]');
    const root = resolvePath(args[0] || '.', ctx.cwd);
    const items: Extract<TerminalBlock, { type: 'list' }>['items'] = [];
    function visit(path: string, depth: number) {
      const children = listDirectory(path);
      const preview = root.path === '/' && depth > 0 ? children.slice(0, 5) : children;
      for (const n of preview) {
        if (items.length >= 70) return;
        items.push({ title: `${'  '.repeat(depth)}↳ ${n.name}${n.kind === 'directory' ? '/' : ''}`, command: `${n.kind === 'directory' ? 'cd' : 'cat'} ${quoteArgument(n.path)}` });
        if (n.kind === 'directory' && (root.path !== '/' || depth < 1)) visit(n.path, depth + 1);
      }
      if (preview.length < children.length) items.push({ title: `${'  '.repeat(depth)}↳ … ${children.length - preview.length} more entries`, command: `tree ${quoteArgument(path)}` });
    }
    visit(root.path, 0);
    return result(root.path, [{ type: 'list', items }, ...(items.length === 70 ? [text('Showing 70 entries. Use tree <directory> for a smaller branch.', 'muted')] : [])]);
  }, 'tree') },
];
function filesystemResult(run: () => TerminalResult, command: string): TerminalResult {
  try { return run(); } catch (err) { return error(err instanceof Error ? err.message : 'Unable to read that virtual path.', [`help ${command}`, 'ls']); }
}

export const commandRegistry: readonly CommandDefinition[] = [
  ...filesystemCommands,
  { name: 'graph', group: 'Explore', usage: 'graph [topic-or-project]', description: 'Open the skill map, focused on a topic or project.', examples: ['graph', 'graph python', 'graph LexOrchestrator'], run: (args) => {
    if (args.length > 1) return usageError('graph [topic-or-project]');
    const entity = args[0] ? matchEntity(args[0]) : undefined;
    if (args[0] && !entity) return error(`No graph entity matches “${args[0]}”.`, ['graph', 'graph python']);
    const url = entity ? `/skill-map/?node=${encodeURIComponent(entity.id)}` : '/skill-map/';
    return { title: entity ? `Graph · ${entity.name}` : 'Portfolio graph', blocks: [text('Opening the skill map…', 'muted'), { type: 'links', links: [{ label: 'Skill map', url }] }], action: { type: 'navigate', url } };
  } },
  { name: 'help', aliases: ['man'], group: 'Discover', usage: 'help [command]', description: 'Commands, examples, and keyboard shortcuts.', examples: ['help', 'help projects'], run: (args) => {
    if (args.length > 1) return usageError('help [command]');
    if (args.length === 1) {
      const command = findCommand(args[0]);
      if (!command) return error(`No help is available for “${args[0]}”.`, ['help']);
      return commandHelp(command);
    }
    return result('A few ways to explore', [
      text('This is a read-only virtual portfolio. ~ is the virtual home (/). Paths stay inside it. Quote names containing spaces. Every command supports --help.'),
      ...(['Discover', 'Explore', 'Connect', 'Terminal'] as const).flatMap((group): TerminalBlock[] => [
        text(group, 'accent'),
        { type: 'rows', rows: commandRegistry.filter((command) => command.group === group).map((command) => ({ label: command.usage, value: command.description })) },
      ]),
      text('Enter runs · Tab completes · Escape closes suggestions · ↑/↓ recalls history when suggestions are closed · Shift+Tab moves focus · Ctrl+C clears input when no text is selected.', 'muted'),
      suggestions(['projects --tag ai', 'skills python --evidence', 'connections rag']),
    ]);
  } },
  { name: 'whoami', aliases: ['about'], group: 'Discover', usage: 'whoami', description: 'Meet Sanket and explore his focus.', examples: ['whoami', 'about'], run: (args) => noArguments('whoami', args, () => result(portfolio.person.name, [text(portfolio.person.intro), { type: 'rows', rows: [{ label: 'Role', value: portfolio.person.role }, { label: 'Focus', value: portfolio.person.focus.join(' · ') }] }, suggestions(['projects', 'experience', 'contact'])])) },
  { name: 'projects', group: 'Explore', usage: 'projects [--tag <tag>]', description: 'Browse projects or filter by a tag.', examples: ['projects', 'projects --tag ai'], run: showProjects },
  { name: 'project', aliases: ['inspect'], group: 'Explore', usage: 'project <slug>', description: 'Purpose, stack, architecture, links, and skills.', examples: ['project MatterGraph', 'inspect LanguageLineage'], run: showProject },
  { name: 'skills', group: 'Explore', usage: 'skills [query] [--evidence]', description: 'Find skills and the work that supports them.', examples: ['skills', 'skills python --evidence'], run: showSkills },
  { name: 'connections', group: 'Explore', usage: 'connections <topic>', description: 'Explore relationships in the portfolio skill map.', examples: ['connections rag'], run: showConnections },
  { name: 'experience', group: 'Discover', usage: 'experience', description: 'Professional experience from the main portfolio.', examples: ['experience'], run: (args) => noArguments('experience', args, () => result('Experience', portfolio.experience.length ? [{ type: 'list', items: portfolio.experience.map((experience) => ({ title: `${experience.role} · ${experience.organization}`, description: experience.description, meta: experience.period, ...(experience.url ? { href: experience.url } : {}) })) }] : [text('No professional experience is listed in the public dataset yet.', 'muted')])) },
  { name: 'resume', group: 'Connect', usage: 'resume', description: 'Open the current public résumé.', examples: ['resume'], run: (args) => noArguments('resume', args, () => showLinks('Résumé', ['resume', 'resume-pdf'])) },
  { name: 'contact', group: 'Connect', usage: 'contact', description: 'Verified public email and social links.', examples: ['contact'], run: (args) => noArguments('contact', args, () => showLinks('Let’s connect', ['email', 'linkedin', 'github'])) },
  { name: 'github', group: 'Connect', usage: 'github', description: 'Visit Sanket’s GitHub profile.', examples: ['github'], run: (args) => noArguments('github', args, () => showLinks('GitHub', ['github'])) },
  { name: 'open', group: 'Connect', usage: 'open <target>', description: 'Open a known destination or project.', examples: ['open skill-map', 'open portfolio', 'open MatterGraph'], run: (args) => {
    if (args.length !== 1 || !args[0]) return usageError('open <target>');
    const destination = resolveDestination(args[0]);
    if (!destination) return error(`“${args[0]}” is not a recognized destination. Use a portfolio link or a project identifier.`, ['open portfolio', 'open skill-map', 'projects']);
    return { title: `Open ${destination.label}`, blocks: [text(destination.url.startsWith('/') ? 'Opening…' : 'Opening in a new tab. If your browser blocks it, use the link below.', 'muted'), { type: 'links', links: [destination] }], action: { type: 'navigate', url: destination.url } };
  } },
  { name: 'theme', group: 'Terminal', usage: 'theme [light|dark]', description: 'Switch the site between light and dark.', examples: ['theme', 'theme dark', 'theme light'], run: (args, context) => {
    if (!args.length) return result('Appearance', [text(`Current theme: ${context.theme}.`, 'muted'), { type: 'commands', commands: [{ label: 'light', command: 'theme light', description: 'Light window on a light page.' }, { label: 'dark', command: 'theme dark', description: 'Dark window on a dark page.' }] }]);
    if (args.length !== 1 || !['light', 'dark'].includes(args[0])) return usageError('theme [light|dark]');
    const theme = args[0] as Theme;
    return { title: 'Appearance updated', blocks: [text(`The ${theme} theme is now active.`)], action: { type: 'theme', theme } };
  } },
  { name: 'clear', group: 'Terminal', usage: 'clear', description: 'Clear the transcript and keep exploring.', examples: ['clear'], run: (args) => noArguments('clear', args, () => ({ title: 'Transcript cleared', blocks: [], action: { type: 'clear' } })) },
  { name: 'history', group: 'Terminal', usage: 'history', description: 'Commands from this session.', examples: ['history'], run: (args, context) => noArguments('history', args, () => result('Session history', context.history.length ? [{ type: 'rows', rows: context.history.map((command, index) => ({ label: String(index + 1).padStart(2, '0'), value: command })) }] : [text('No commands in this session yet. Try projects to get started.', 'muted')])) },
  { name: 'echo', group: 'Terminal', usage: 'echo [text]', description: 'Print text back. Nothing is expanded or evaluated.', examples: ['echo hello', 'echo "quoted text"'], run: (args) => result('', [text(args.join(' '))]) },
  { name: 'date', group: 'Terminal', usage: 'date', description: 'Print the current date and time.', examples: ['date'], run: (args) => noArguments('date', args, () => result('', [text(new Date().toString())])) },
  { name: 'sudo', group: 'Terminal', usage: 'sudo <command>', description: 'Ask for elevated privileges.', examples: ['sudo ls'], run: () => error('This shell is read-only, so there is nothing to elevate.', ['help']) },
  { name: 'exit', aliases: ['logout'], group: 'Terminal', usage: 'exit', description: 'Leave the shell and return to the home page.', examples: ['exit'], run: (args) => noArguments('exit', args, () => ({ title: '', blocks: [text('[Process completed]', 'muted')], action: { type: 'navigate', url: '/' } })) },
];

function findCommand(name: string) {
  return commandRegistry.find((command) => command.name === normalize(name) || command.aliases?.includes(normalize(name)));
}

function commandHelp(command: CommandDefinition): TerminalResult {
  return result(command.usage, [
    text(command.description),
    ...(command.aliases?.length ? [text(`Aliases: ${command.aliases.join(', ')}`, 'muted')] : []),
    ...(command.name === 'projects' ? [text(`Available tags: ${allTags().join(', ')}`, 'muted')] : []),
    ...(command.name === 'open' ? [text(`Destinations: ${portfolio.links.map((link) => link.id).join(', ')}, or a project identifier.`, 'muted')] : []),
    ...(command.name === 'skills' ? [text('Queries match skill names, aliases, or categories. Quote queries containing spaces.', 'muted')] : []),
    text('Examples', 'muted'),
    suggestions(command.examples),
  ]);
}

export function executeCommand(input: string, context: CommandContext): TerminalResult {
  const parsed = parseCommand(input);
  if (!parsed.ok) return error(parsed.error);
  if (!parsed.tokens.length) return result('Ready when you are', [text('Try help, or choose a suggested command.', 'muted')]);
  const [name, ...args] = parsed.tokens;
  const command = findCommand(name);
  if (!command) {
    const alternatives = commandRegistry.filter((entry) => entry.name.startsWith(normalize(name).slice(0, 2))).map((entry) => entry.name).slice(0, 3);
    return error(`Command “${name}” is not available.${alternatives.length ? ' Try one of these:' : ' Type help to see what you can do.'}`, alternatives.length ? alternatives : ['help']);
  }
  if (args.length === 1 && ['--help', '-h'].includes(args[0])) return commandHelp(command);
  return command.run(args, context);
}

function candidatesFor(name: string, previous: string[]): Completion[] {
  const command = findCommand(name)?.name;
  const entry = (value: string, description: string, label = value): Completion => ({ value, label, description });
  if (command === 'project' && !previous.length) return portfolio.projects.flatMap((project) => [entry(project.id, project.description, project.name), ...project.aliases.map((alias) => entry(alias, `Inspect ${project.name}`, alias))]);
  if (command === 'skills') {
    if (!previous.length || previous.length === 1 && previous[0] === '--evidence') return [
      ...portfolio.skills.map((skill) => entry(skill.id, skill.category, skill.name)),
      ...(previous.includes('--evidence') ? [] : [entry('--evidence', 'Show supporting projects and experience')]),
    ];
    if (previous.length === 1) return [entry('--evidence', 'Show supporting projects and experience')];
  }
  if ((command === 'connections' || command === 'graph') && !previous.length) return [
    ...portfolio.skills.flatMap((skill) => [entry(skill.id, `Connections for ${skill.name}`, skill.name), ...skill.aliases.map((alias) => entry(alias, `Connections for ${skill.name}`))]),
    ...portfolio.projects.map((project) => entry(project.id, `Connections for ${project.name}`, project.name)),
  ];
  if (command === 'projects') {
    if (!previous.length) return [entry('--tag', `Filter by ${allTags().join(', ')}`)];
    if (previous.length === 1 && previous[0] === '--tag') return allTags().map((tag) => entry(tag, `${portfolio.projects.filter((project) => project.tags.includes(tag)).length} projects`));
  }
  if (command === 'open' && !previous.length) return [
    ...portfolio.links.map((link) => entry(link.id, link.label)),
    ...portfolio.projects.filter((project) => resolveDestination(project.id)).map((project) => entry(project.id, `Open ${project.name}`, project.name)),
  ];
  if (command === 'theme' && !previous.length) return [entry('light', 'Light theme'), entry('dark', 'Dark theme')];
  if (command === 'help' && !previous.length) return commandRegistry.map((definition) => entry(definition.name, definition.description));
  return [];
}

/** Each completion contains the full replacement input; no command is run by completing. */
export function complete(input: string, cwd = '/'): Completion[] {
  let parsed = parseCommand(input);
  if (!parsed.ok && /^(cd|cat|ls|tree)\s/.test(input)) {
    for (const quote of ['"', "'"]) { const attempt = parseCommand(input + quote); if (attempt.ok) { parsed = attempt; break; } }
  }
  if (!parsed.ok) return [];
  const tokens = parsed.tokens;
  const hasTrailingSpace = /\s$/.test(input);
  if (tokens.length === 0 || tokens.length === 1 && !hasTrailingSpace) {
    const prefix = normalize(tokens[0] || '');
    return commandRegistry.flatMap((command) => [command.name, ...(command.aliases || [])].map((name) => ({ value: `${name} `, label: name, description: command.description }))).filter((entry) => matchScore(prefix, [entry.label]) > 0).sort((a, b) => matchScore(prefix, [b.label]) - matchScore(prefix, [a.label])).slice(0, 8);
  }
  const name = tokens[0];
  const argumentsSoFar = tokens.slice(1);
  const partial = hasTrailingSpace ? '' : argumentsSoFar.pop() || '';
  const candidates = [
    ...(['cd', 'cat', 'ls', 'tree'].includes(name.toLowerCase()) && (!argumentsSoFar.length || argumentsSoFar.join() === '-l') ? pathCompletions(name.toLowerCase(), partial, cwd) : candidatesFor(name, argumentsSoFar)),
    ...(findCommand(name) && argumentsSoFar.length === 0 ? [{ value: '--help', label: '--help', description: `Usage and examples for ${name}` }] : []),
  ];
  const prefix = normalize(partial);
  const base = [name, ...argumentsSoFar].map(quoteArgument).join(' ');
  const seen = new Set<string>();
  return candidates
    .filter((candidate) => matchScore(prefix, [candidate.value, candidate.label]) > 0)
    .filter((candidate) => {
      const key = normalize(candidate.value);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8)
    .map((candidate) => ({ ...candidate, value: `${base} ${quoteArgument(candidate.value)}${candidate.value === '--tag' || candidate.value === '--evidence' ? ' ' : ''}` }));
}
