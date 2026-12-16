/**
 * Preview of a search result: title, URL trail and description, cut to a pixel width the way
 * a results page cuts them. Google does not publish exact limits, so the widths here are
 * approximations that match what the page usually shows.
 */

export type Device = 'desktop' | 'mobile';
export type Measure = (text: string, px: number, bold?: boolean) => number;

export interface Layout {
  titlePx: number;
  titleWidth: number;
  titleLines: number;
  descPx: number;
  descWidth: number;
  descLines: number;
}

export const LAYOUTS: Record<Device, Layout> = {
  desktop: { titlePx: 20, titleWidth: 600, titleLines: 1, descPx: 14, descWidth: 600, descLines: 2 },
  mobile: { titlePx: 20, titleWidth: 340, titleLines: 2, descPx: 14, descWidth: 340, descLines: 3 },
};

export interface Wrapped {
  lines: string[];
  truncated: boolean;
}

/** Break text into lines of at most `width` pixels. The last allowed line ends with an ellipsis if text is left over. */
export function wrapLines(text: string, width: number, maxLines: number, px: number, measure: Measure, bold = false): Wrapped {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  let i = 0;
  const fits = (s: string) => measure(s, px, bold) <= width;
  while (i < words.length && lines.length < maxLines) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (fits(next)) {
      cur = next;
      i++;
      continue;
    }
    if (!cur) {
      // One word wider than the line: binary search for the longest prefix that fits (cutting one character at a time is
      // quadratic and freezes the page on a long unbroken string)
      const word = words[i];
      let lo = 1;
      let hi = word.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(word.slice(0, mid) + '\u2026')) lo = mid;
        else hi = mid - 1;
      }
      lines.push(word.slice(0, lo) + '\u2026');
      cur = '';
      i = words.length;
      return { lines, truncated: true };
    }
    lines.push(cur);
    cur = '';
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  const truncated = i < words.length;
  if (truncated && lines.length) {
    let last = lines[lines.length - 1];
    while (last.length > 0 && !fits(last + '\u2026')) last = last.replace(/\s*\S+$/, '') || last.slice(0, -1);
    lines[lines.length - 1] = last.replace(/[\s,.;:]+$/, '') + '\u2026';
  }
  return { lines, truncated };
}

/** Site name and breadcrumb trail as a results page shows a URL: example.com › blog › post */
export function urlTrail(raw: string): { site: string; trail: string } | null {
  const t = raw.trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    const parts = u.pathname.split('/').filter(Boolean).map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return p;
      }
    });
    return { site: `${u.protocol}//${u.host}`, trail: parts.length ? ` \u203a ${parts.join(' \u203a ')}` : '' };
  } catch {
    return null;
  }
}

export interface Preview {
  title: Wrapped;
  description: Wrapped;
  titleUsedPx: number;
  descUsedPx: number;
  titleChars: number;
  descChars: number;
}

export function buildPreview(title: string, description: string, device: Device, measure: Measure): Preview {
  const L = LAYOUTS[device];
  const t = title.replace(/\s+/g, ' ').trim();
  const d = description.replace(/\s+/g, ' ').trim();
  return {
    title: wrapLines(t, L.titleWidth, L.titleLines, L.titlePx, measure, false),
    description: wrapLines(d, L.descWidth, L.descLines, L.descPx, measure),
    titleUsedPx: Math.round(measure(t, L.titlePx)),
    descUsedPx: Math.round(measure(d, L.descPx)),
    titleChars: t.length,
    descChars: d.length,
  };
}

export interface Note {
  level: 'warn' | 'note';
  message: string;
}

export function notes(title: string, description: string, device: Device, p: Preview): Note[] {
  const L = LAYOUTS[device];
  const out: Note[] = [];
  if (!title.trim()) out.push({ level: 'warn', message: 'No title. A page without a <title> gets one made up by the search engine.' });
  else if (p.title.truncated) out.push({ level: 'warn', message: `The title is about ${p.titleUsedPx}px wide and is cut off on ${device}. About ${L.titleWidth * L.titleLines}px fits.` });
  else if (p.titleUsedPx < 200) out.push({ level: 'note', message: 'The title is short. There is room to say more.' });
  if (!description.trim()) out.push({ level: 'note', message: 'No description. Search engines often write their own snippet from the page text, so this is not an error.' });
  else if (p.description.truncated) out.push({ level: 'warn', message: `The description is about ${p.descUsedPx}px wide and is cut off on ${device}. About ${L.descWidth * L.descLines}px fits.` });
  out.push({ level: 'note', message: 'A search engine may show a different title or snippet than the ones you wrote.' });
  return out;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, ' ');

/** Pull the title, meta description and canonical URL out of pasted page HTML. */
export function fromHtml(html: string): { title: string; description: string; url: string } {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  let description = '';
  let url = '';
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    if (/name\s*=\s*["']description["']/i.test(tag)) description = tag.match(/content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i)?.slice(1).find((x) => x !== undefined) ?? description;
  }
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    if (/rel\s*=\s*["']canonical["']/i.test(m[0])) url = m[0].match(/href\s*=\s*["']([^"']*)["']/i)?.[1] ?? url;
  }
  return { title: decode(title).trim(), description: decode(description).trim(), url: decode(url).trim() };
}

export const EXAMPLE = {
  title: 'Anvil sizing guide: which weight fits which work | Acme Anvils',
  url: 'https://acme.example/guides/anvil-sizing',
  description:
    'Choosing an anvil weight comes down to the work you do. This guide compares 50, 100 and 150 pound anvils for farrier work, blacksmithing and bladesmithing, with a table of hammer weights, face sizes and prices.',
};
