/**
 * llms.txt: build one from a form, and read one back to check it against the
 * format at https://llmstxt.org/ (an H1 with the name, a blockquote summary,
 * optional details, then H2 sections that each hold a list of [name](url) links).
 * Pure functions.
 */

export interface LlmsLink {
  title: string;
  url: string;
  /** Text after the colon, optional. */
  note: string;
}
export interface LlmsSection {
  title: string;
  /** Optional short paragraph before the links. */
  summary: string;
  links: LlmsLink[];
}
export interface LlmsConfig {
  name: string;
  summary: string;
  /** Optional "Base URL:" line for resolving relative links. */
  baseUrl: string;
  /** Optional paragraphs between the summary and the first section. */
  details: string;
  sections: LlmsSection[];
}

export const EMPTY_LLMS: LlmsConfig = { name: '', summary: '', baseUrl: '', details: '', sections: [] };

/** The example shown on the page and loaded by "Load example". */
export const EXAMPLE_LLMS: LlmsConfig = {
  name: 'Acme Anvils',
  summary: 'Acme Anvils sells forged steel anvils and farrier tools, with free returns for 30 days.',
  baseUrl: '',
  details: 'Prices are in US dollars. Shipping times are on the shipping page.',
  sections: [
    {
      title: 'Docs',
      summary: '',
      links: [
        { title: 'Sizing guide', url: 'https://acme.example/sizing', note: 'which anvil weight fits which work' },
        { title: 'Care and use', url: 'https://acme.example/care', note: 'seasoning, storage and rust prevention' },
      ],
    },
    { title: 'Optional', summary: '', links: [{ title: 'Company history', url: 'https://acme.example/history', note: '' }] },
  ],
};

const oneLine = (s: string): string => s.replace(/\s*\n\s*/g, ' ').trim();

/** The llms.txt text for a form. Empty parts and incomplete links are left out. */
export function buildLlmsTxt(c: LlmsConfig): string {
  const parts: string[] = [];
  const name = oneLine(c.name);
  if (name) parts.push(`# ${name}`);
  const summary = c.summary
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (summary.length) parts.push(summary.map((l) => `> ${l}`).join('\n'));
  const base = c.baseUrl.trim();
  if (base) parts.push(`Base URL: ${base}`);
  const details = c.details.trim();
  if (details) parts.push(details);
  for (const s of c.sections) {
    const links = s.links.filter((l) => l.title.trim() && l.url.trim());
    const title = oneLine(s.title);
    const sum = s.summary.trim();
    if (!title || (!links.length && !sum)) continue;
    parts.push(`## ${title}`);
    if (sum) parts.push(sum);
    if (links.length) {
      parts.push(
        links
          .map((l) => {
            const note = oneLine(l.note);
            return `- [${oneLine(l.title)}](${l.url.trim()})${note ? `: ${note}` : ''}`;
          })
          .join('\n'),
      );
    }
  }
  return parts.length ? parts.join('\n\n') + '\n' : '';
}

export type Level = 'error' | 'warn' | 'note';
export interface Problem {
  /** 1-based line, or 0 for the file as a whole. */
  line: number;
  level: Level;
  message: string;
}

export interface LlmsParse {
  config: LlmsConfig;
  problems: Problem[];
  linkCount: number;
}

const LINK = /^[-*+]\s+\[([^\]]+)\]\(([^)\s]+)\)\s*(?::\s*(.*))?$/;

const isAbsolute = (u: string): boolean => /^[a-z][a-z0-9+.-]*:/i.test(u);

/** Read an llms.txt file: the form it came from, and what is off about it. */
export function parseLlmsTxt(raw: string): LlmsParse {
  const text = raw.replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/);
  const config: LlmsConfig = { name: '', summary: '', baseUrl: '', details: '', sections: [] };
  const problems: Problem[] = [];
  const add = (line: number, level: Level, message: string) => problems.push({ line, level, message });

  if (!text.trim()) return { config, problems: [{ line: 0, level: 'error', message: 'The file is empty. It needs at least an H1 with the name of your site.' }], linkCount: 0 };

  const summary: string[] = [];
  const details: string[] = [];
  let section: LlmsSection | null = null;
  let sawH1 = false;
  let firstContent = true;
  let inFence = false;
  let linkCount = 0;
  let relativeCount = 0;
  let nonMarkdown = 0;
  const seenUrls = new Map<string, number>();
  const seenSections = new Set<string>();

  lines.forEach((line, i) => {
    const n = i + 1;
    const t = line.trim();
    if (/^(```|~~~)/.test(t)) {
      inFence = !inFence;
      if (!section) details.push(line);
      return;
    }
    if (inFence) {
      if (!section) details.push(line);
      return;
    }
    if (!t) return;
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(t);
    if (firstContent) {
      firstContent = false;
      if (!h || h[1].length !== 1) add(n, 'error', 'The file must start with an H1 that names the site, like "# toolspace".');
    }
    if (h && h[1].length === 1) {
      if (sawH1) add(n, 'error', 'Only one H1 is allowed. Use H2 for sections.');
      else config.name = h[2];
      sawH1 = true;
      return;
    }
    if (h && h[1].length === 2) {
      const title = h[2];
      if (seenSections.has(title.toLowerCase())) add(n, 'warn', `The section "${title}" appears more than once.`);
      seenSections.add(title.toLowerCase());
      section = { title, summary: '', links: [] };
      config.sections.push(section);
      return;
    }
    if (!section) {
      if (t.startsWith('>')) summary.push(t.replace(/^>\s?/, ''));
      else if (/^base url:/i.test(t)) config.baseUrl = t.replace(/^base url:\s*/i, '');
      else details.push(line);
      return;
    }
    const m = LINK.exec(t);
    if (m) {
      const url = m[2];
      section.links.push({ title: m[1], url, note: (m[3] ?? '').trim() });
      linkCount++;
      if (!isAbsolute(url)) relativeCount++;
      else if (/^http:\/\//i.test(url)) add(n, 'warn', `"${url}" uses http. Use https if the page supports it.`);
      else if (!/^https?:\/\//i.test(url)) add(n, 'warn', `"${url}" is not an http or https URL.`);
      if (!/\.(md|txt)(\?.*)?(#.*)?$/i.test(url)) nonMarkdown++;
      const key = url.replace(/#.*$/, '');
      if (seenUrls.has(key)) add(n, 'warn', `This URL is already listed on line ${seenUrls.get(key)}.`);
      else seenUrls.set(key, n);
      return;
    }
    if (/^[-*+]\s/.test(t)) {
      add(n, 'warn', 'This list item is not a link entry. Use "- [name](url): notes".');
      return;
    }
    if (!section.links.length && !section.summary) section.summary = t;
    else add(n, 'warn', 'Text after the links in a section is not part of the format. Put it in the section summary above the links, or in the details at the top.');
  });

  if (!sawH1) add(0, 'error', 'There is no H1. The name of your site is the one required part.');
  config.summary = summary.join('\n');
  config.details = details.join('\n').trim();
  if (sawH1 && !config.summary) add(0, 'warn', 'No summary. Add a short blockquote under the title ("> what the site is") with the key facts.');
  if (config.sections.length === 0) add(0, 'note', 'No sections yet. Each H2 section holds a list of links to the pages you want agents to read.');
  for (const s of config.sections) {
    if (!s.links.length) add(0, 'warn', `The section "${s.title}" has no links.`);
  }
  if (relativeCount && !config.baseUrl) {
    add(0, 'note', `${relativeCount} relative ${relativeCount === 1 ? 'link resolves' : 'links resolve'} against the URL this file is served from. Add a "Base URL:" line or use full URLs if that is not what you want.`);
  }
  if (nonMarkdown && linkCount) {
    add(0, 'note', `${nonMarkdown} of ${linkCount} links do not end in .md or .txt. That is allowed; links to clean markdown versions of pages are easier for agents to read.`);
  }
  return { config, problems, linkCount };
}
