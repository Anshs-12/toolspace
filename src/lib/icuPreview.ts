/**
 * Quick sanity preview for i18n messages with sample values.
 *
 * Supports i18next-style {{name}}, simple {name} / {count}, and ICU
 * plural / selectordinal / select arguments (nested content included).
 * Plural categories come from Intl.PluralRules for the message's language.
 * This is a preview helper, not a full ICU formatter: anything it cannot
 * parse is left as written.
 */

export interface PreviewOptions {
  /** Sample number for {count} and '#' inside plural branches. Default 2. */
  count?: number;
  /** Sample values for named placeholders, e.g. { name: 'Sam' }. */
  values?: Record<string, string>;
  /**
   * Placeholder names that may be filled in. A name outside this set stays in the
   * output exactly as written, so a translation that uses {username} where the base
   * has {name} still shows {username} instead of a made-up value. Omit to fill all.
   */
  known?: ReadonlySet<string>;
}

/** Names used by the placeholders in a message, e.g. "Hi {{name}}, {count, plural, ...}" gives name and count. */
export function placeholderNames(text: string): Set<string> {
  const names = new Set<string>();
  for (const m of text.matchAll(/\{\{\s*([A-Za-z0-9_.-]+)\s*[,}]|(?<!\{)\{\s*([A-Za-z_][\w.-]*)\s*[,}]/g)) names.add(m[1] ?? m[2]);
  return names;
}

const DEFAULT_VALUES: Record<string, string> = { name: 'Sam', user: 'Sam', username: 'Sam' };

const argValue = (arg: string, count: number, values?: Record<string, string>): string => {
  const base = arg.split(',')[0].trim();
  if (base === 'count') return String(count);
  return values?.[base] ?? DEFAULT_VALUES[base] ?? `[${base}]`;
};

/** Index of the '}' that closes a group opened just before `start`, or -1. */
const findMatching = (text: string, start: number): number => {
  let depth = 1;
  for (let j = start; j < text.length; j++) {
    if (text[j] === '{') depth++;
    else if (text[j] === '}') {
      depth--;
      if (depth === 0) return j;
    }
  }
  return -1;
};

/** Parse an ICU argument body like `one {# item} other {# items}` into label -> content. */
const parseOptions = (body: string): Map<string, string> => {
  const map = new Map<string, string>();
  let j = 0;
  while (j < body.length) {
    const m = /^\s*(=\d+|[A-Za-z]+)\s*\{/.exec(body.slice(j));
    if (!m) break;
    const contentStart = j + m[0].length;
    const end = findMatching(body, contentStart);
    if (end === -1) break;
    map.set(m[1], body.slice(contentStart, end));
    j = end + 1;
  }
  return map;
};

/** Render one message string for `lang` with the sample values. */
export function renderPreview(message: string, lang: string, opts: PreviewOptions = {}): string {
  const count = opts.count ?? 2;
  return render(message, lang, count, opts.values, opts.known);
}

const render = (text: string, lang: string, count: number, values?: Record<string, string>, known?: ReadonlySet<string>): string => {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '{') {
      out += text[i];
      i++;
      continue;
    }
    if (text[i + 1] === '{') {
      const end = text.indexOf('}}', i + 2);
      if (end === -1) {
        out += text[i];
        i++;
        continue;
      }
      const inner = text.slice(i + 2, end);
      out += known && !known.has(inner.split(',')[0].trim()) ? text.slice(i, end + 2) : argValue(inner, count, values);
      i = end + 2;
      continue;
    }
    const head = /^\{\s*([A-Za-z0-9_.-]+)\s*(\}|,)/.exec(text.slice(i));
    if (!head) {
      out += text[i];
      i++;
      continue;
    }
    const arg = head[1];
    if (head[2] === '}') {
      out += known && !known.has(arg) ? head[0] : argValue(arg, count, values);
      i += head[0].length;
      continue;
    }
    const afterHead = i + head[0].length;
    const typeM = /^\s*(plural|selectordinal|select)\s*,/.exec(text.slice(afterHead));
    if (!typeM) {
      // Unknown argument format: copy up to its closing brace unchanged.
      const end = text.indexOf('}', afterHead);
      if (end === -1) {
        out += text[i];
        i++;
        continue;
      }
      out += text.slice(i, end + 1);
      i = end + 1;
      continue;
    }
    const type = typeM[1];
    const bodyStart = afterHead + typeM[0].length;
    const bodyEnd = findMatching(text, bodyStart);
    if (bodyEnd === -1) {
      out += text[i];
      i++;
      continue;
    }
    if (known && !known.has(arg)) {
      out += text.slice(i, bodyEnd + 1);
      i = bodyEnd + 1;
      continue;
    }
    const options = parseOptions(text.slice(bodyStart, bodyEnd));
    let label: string;
    if (type === 'select') {
      label = options.has('other') ? 'other' : [...options.keys()][0] ?? '';
    } else {
      const pr = new Intl.PluralRules(lang, type === 'selectordinal' ? { type: 'ordinal' } : undefined);
      const cat = pr.select(count);
      label = options.has(`=${count}`) ? `=${count}` : options.has(cat) ? cat : 'other';
    }
    const content = (options.get(label) ?? options.get('other') ?? '').replace(/#/g, String(count));
    out += render(content, lang, count, values, known);
    i = bodyEnd + 1;
  }
  return out;
};

/** True when a string contains anything the preview would substitute. */
export const hasPlaceholders = (text: string): boolean => /\{\{?[A-Za-z0-9_.-]/.test(text);
