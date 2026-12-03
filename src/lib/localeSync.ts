/**
 * Locale file sync: check several JSON locale files against a base language,
 * then build fixed copies. Checking and fixing run entirely in the browser.
 *
 * Safety rules the UI relies on:
 * - Fills never invent translations: a missing key is filled with an empty
 *   string, or with a copy of the base value when the user asks for that.
 *   Base-filled values still count as "untranslated" in the re-check.
 * - Extra keys and duplicate keys are never removed silently: extras are
 *   removed only when their exact flattened key is in the approved list, and
 *   duplicate keys are reported but never merged by the fixer.
 */

import { checkJson } from './json';
import { scanJson } from './jsonValue';

export type LeafValue = string | number | boolean | null | unknown[];

export interface LocaleFileInput {
  name: string;
  text: string;
}

export interface DuplicateKey {
  key: string;
  line: number;
  column: number;
}

export interface LoadedLocale {
  /** File name as given, e.g. "en.json". */
  name: string;
  /** Language label: the file name without its .json extension. */
  lang: string;
  /** Flattened leaf values by dot path ("nav.home"). */
  keys: Record<string, LeafValue>;
  /** Flattened keys in document order. */
  order: string[];
  /** The parsed object, or null when the file is not valid JSON or not an object. */
  value: Record<string, unknown> | null;
  error: string | null;
  duplicateCount: number;
  duplicates: DuplicateKey[];
}

/** "en.json" -> "en"; a name without .json is used as-is. */
export function langOf(name: string): string {
  return name.replace(/\.json$/i, '');
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v);

/** Join a dot path and a key; keys that contain dots are quoted ("a.\"b.c\""). */
export function joinPath(prefix: string, key: string): string {
  const part = key.includes('.') || key.includes('"') ? JSON.stringify(key) : key;
  return prefix ? `${prefix}.${part}` : part;
}

/** Split a dot path back into segments (inverse of joinPath). */
export function splitPath(path: string): string[] {
  const out: string[] = [];
  let i = 0;
  let cur = '';
  while (i < path.length) {
    const c = path[i];
    if (c === '"') {
      const end = path.indexOf('"', i + 1);
      if (end === -1) return [...out, cur + path.slice(i)];
      if (cur) out.push(cur);
      out.push(path.slice(i + 1, end));
      cur = '';
      i = end + 2; // skip closing quote and the dot after it
    } else if (c === '.') {
      out.push(cur);
      cur = '';
      i++;
    } else {
      cur += c;
      i++;
    }
  }
  if (cur || path.endsWith('.')) out.push(cur);
  return out;
}

/** Flatten a locale object into dot paths. Arrays and scalars are leaves. */
export function flattenLocale(value: Record<string, unknown>): { keys: Record<string, LeafValue>; order: string[] } {
  const keys: Record<string, LeafValue> = {};
  const order: string[] = [];
  const walk = (obj: Record<string, unknown>, prefix: string) => {
    for (const key of Object.keys(obj)) {
      const v = obj[key];
      const path = joinPath(prefix, key);
      if (isPlainObject(v)) {
        if (Object.keys(v).length === 0) {
          keys[path] = '';
          order.push(path);
        } else {
          walk(v, path);
        }
      } else {
        keys[path] = v as LeafValue;
        order.push(path);
      }
    }
  };
  walk(value, '');
  return { keys, order };
}

/**
 * Placeholder tokens in a string: i18next-style {{name}} (including formats
 * like {{count, number}}), ICU-style {name}, and the argument of an ICU
 * plural, select or selectordinal block, kept as "{count, plural}". The
 * branch labels (one, other, few...) are not compared, because languages
 * differ in which plural categories they use. Compared as sorted sets.
 */
export function placeholders(text: string): string[] {
  const found = new Set<string>();
  const rest = stripIcuBlocks(
    text.replace(/\{\{[^{}]+\}\}/g, (m) => {
      found.add(m.replace(/\s+/g, ' '));
      return '';
    }),
    found,
  );
  for (const m of rest.matchAll(/\{[a-zA-Z_][^{}]*\}/g)) found.add(m[0].replace(/\s+/g, ' '));
  return [...found].sort();
}

const ICU_HEAD = /^\{\s*([a-zA-Z_][\w.]*)\s*,\s*(plural|selectordinal|select)\s*,/;

/** Index of the "}" that closes the "{" at `open`, or -1 when unbalanced. */
function closingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i;
  }
  return -1;
}

/**
 * Remove ICU plural/select blocks from `text`, recording each as "{name, kind}".
 * The text inside each branch is processed the same way, so a {name} or a
 * nested block inside a branch is still recorded, while branch labels and the
 * branch text itself are not mistaken for placeholders. Unbalanced blocks are left as they are.
 */
function stripIcuBlocks(text: string, found: Set<string>): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const head = text[i] === '{' && text[i - 1] !== '{' ? ICU_HEAD.exec(text.slice(i)) : null;
    const end = head ? closingBrace(text, i) : -1;
    if (!head || end < 0) {
      out += text[i];
      continue;
    }
    found.add(`{${head[1]}, ${head[2]}}`);
    let j = i + head[0].length;
    while (j < end) {
      const label = /^\s*[^\s{}]+\s*\{/.exec(text.slice(j, end));
      if (!label) break;
      const open = j + label[0].length - 1;
      const close = closingBrace(text, open);
      if (close < 0 || close > end) break;
      out += stripIcuBlocks(text.slice(open + 1, close), found);
      j = close + 1;
    }
    i = end;
  }
  return out;
}


interface IcuBlock {
  arg: string;
  kind: string;
  labels: string[];
}

/** Every ICU plural/select/selectordinal block in `text` (nested ones included), in order. */
export function icuBlocks(text: string): IcuBlock[] {
  const blocks: IcuBlock[] = [];
  const scan = (t: string) => {
    for (let i = 0; i < t.length; i++) {
      const head = t[i] === '{' && t[i - 1] !== '{' ? ICU_HEAD.exec(t.slice(i)) : null;
      const end = head ? closingBrace(t, i) : -1;
      if (!head || end < 0) continue;
      const labels: string[] = [];
      let j = i + head[0].length;
      while (j < end) {
        const label = /^\s*([^\s{}]+)\s*\{/.exec(t.slice(j, end));
        if (!label) break;
        const open = j + label[0].length - 1;
        const close = closingBrace(t, open);
        if (close < 0 || close > end) break;
        labels.push(label[1]);
        scan(t.slice(open + 1, close));
        j = close + 1;
      }
      blocks.push({ arg: head[1], kind: head[2], labels });
      i = end;
    }
  };
  scan(text);
  return blocks;
}

/** Plural categories a language uses, or null when the language tag is not recognised. */
function pluralCategories(lang: string, ordinal: boolean): string[] | null {
  try {
    return new Intl.PluralRules(lang, ordinal ? { type: 'ordinal' } : undefined).resolvedOptions().pluralCategories as string[];
  } catch {
    return null;
  }
}

/**
 * Problems in the ICU blocks of a translated string: a block with no "other"
 * branch, a plural label the language does not use (often a translated
 * keyword), or a select label that is not in the base string's block.
 */
export function icuProblems(base: string, translated: string, lang: string): string[] {
  const problems: string[] = [];
  const baseBlocks = icuBlocks(base);
  for (const b of icuBlocks(translated)) {
    const name = `{${b.arg}, ${b.kind}}`;
    if (!b.labels.includes('other')) problems.push(`${name} has no "other" branch`);
    if (b.kind === 'select') {
      const ref = baseBlocks.find((x) => x.arg === b.arg && x.kind === 'select');
      if (ref) {
        const odd = b.labels.filter((l) => !ref.labels.includes(l));
        if (odd.length) problems.push(`${name} has labels not in the base: ${odd.join(', ')}`);
      }
    } else {
      const cats = pluralCategories(lang, b.kind === 'selectordinal');
      if (cats) {
        const odd = b.labels.filter((l) => !/^=\d+$/.test(l) && !cats.includes(l));
        if (odd.length) problems.push(`${name} uses labels ${lang} does not use: ${odd.join(', ')} (valid: ${cats.join(', ')})`);
      }
    }
  }
  return problems;
}

/** A translation longer than the base by more than this share gets a length warning. */
export const LENGTH_WARN_RATIO = 1.3;
const LENGTH_MIN_BASE = 10;

/** Load and parse one file. Invalid JSON or a non-object root yields error, not a throw. */
export function loadLocale(input: LocaleFileInput): LoadedLocale {
  const base: LoadedLocale = {
    name: input.name,
    lang: langOf(input.name),
    keys: {},
    order: [],
    value: null,
    error: null,
    duplicateCount: 0,
    duplicates: [],
  };
  const check = checkJson(input.text);
  if (check.status === 'empty') return { ...base, error: 'The file is empty.' };
  if (check.status === 'invalid') {
    const where = check.line != null ? ` (line ${check.line}, column ${check.column})` : '';
    return { ...base, error: `${check.message}${where}` };
  }
  let value: unknown;
  try {
    value = JSON.parse(input.text);
  } catch (e) {
    return { ...base, error: e instanceof Error ? e.message : 'Could not parse this file.' };
  }
  if (!isPlainObject(value)) return { ...base, error: 'The top level must be a JSON object ({ ... }).' };
  const { keys, order } = flattenLocale(value);
  const scan = scanJson(input.text);
  return {
    ...base,
    value,
    keys,
    order,
    duplicateCount: scan.duplicateCount,
    duplicates: scan.duplicates,
  };
}

export type IssueKind = 'missing' | 'extra' | 'empty' | 'untranslated' | 'placeholder' | 'type' | 'html' | 'icu' | 'length';

export interface LocaleIssue {
  lang: string;
  key: string;
  kind: IssueKind;
  detail: string;
}

export interface LangSummary {
  total: number;
  missing: number;
  extra: number;
  empty: number;
  untranslated: number;
  placeholder: number;
  type: number;
  html: number;
  icu: number;
  length: number;
}

export interface LocaleReport {
  base: string;
  baseKeys: number;
  issues: LocaleIssue[];
  /** Identical-to-base values the user marked as intentional; not counted as issues. */
  ignoredUntranslated: LocaleIssue[];
  summary: Record<string, LangSummary>;
}

export interface AnalyzeOptions {
  /** localeIssueId entries whose identical-to-base flag is suppressed. */
  ignoreUntranslated?: readonly string[];
}

/** Stable id for one issue in one language ( lang + key). */
export const localeIssueId = (lang: string, key: string): string => `${lang}\u0001${key}`;

/**
 * HTML tag names in a string, lowercased, one entry per opening or closing
 * tag (so "<b>x</b>" yields ["b", "b"]). Compared as sorted multisets: a
 * translation should carry the same tags as the base, in any order.
 */
export function htmlTags(text: string): string[] {
  const tags: string[] = [];
  for (const m of text.matchAll(/<\/?\s*([a-zA-Z][a-zA-Z0-9-]*)[^<>]*?>/g)) tags.push(m[1].toLowerCase());
  return tags.sort();
}

/** Render a tag multiset for an issue detail, e.g. "<b> <i>" or "no tags". */
const showTags = (tags: string[]): string => (tags.length ? tags.map((t) => `<${t}>`).join(' ') : 'no tags');

const leafType = (v: LeafValue): string =>
  v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;

const sameLeaf = (a: LeafValue, b: LeafValue): boolean =>
  Array.isArray(a) || Array.isArray(b) ? JSON.stringify(a) === JSON.stringify(b) : a === b;

/**
 * True when a message uses a bare ICU {count} but has no plural form for it, so it
 * reads "1 items". A {count} inside a plural block, {count, number}, and i18next
 * {{count}} (which uses key suffixes for plurals) are not flagged.
 */
export function usesCountWithoutPlural(text: string): boolean {
  if (icuBlocks(text).some((b) => b.arg === 'count' && (b.kind === 'plural' || b.kind === 'selectordinal'))) return false;
  const rest = stripIcuBlocks(text.replace(/\{\{[^{}]+\}\}/g, ''), new Set());
  return /\{\s*count\s*\}/.test(rest);
}

/** Compare every file against the base language. The base itself is not summarized. */
export function analyzeLocales(files: LoadedLocale[], baseLang: string, opts: AnalyzeOptions = {}): LocaleReport | { error: string } {
  const base = files.find((f) => f.lang === baseLang);
  if (!base || !base.value) return { error: `Base language "${baseLang}" has no parsed file.` };
  const ignored = new Set(opts.ignoreUntranslated ?? []);
  const ignoredUntranslated: LocaleIssue[] = [];
  const issues: LocaleIssue[] = [];
  const summary: Record<string, LangSummary> = {};
  for (const key of base.order) {
    const bv = base.keys[key];
    if (typeof bv === 'string' && usesCountWithoutPlural(bv)) {
      issues.push({
        lang: baseLang,
        key,
        kind: 'icu',
        detail: `${baseLang} uses {count} without a plural form, so 1 reads "1 items". Use {count, plural, one {# item} other {# items}}`,
      });
    }
  }
  for (const file of files) {
    if (file.lang === baseLang || !file.value) continue;
    const s: LangSummary = { total: file.order.length, missing: 0, extra: 0, empty: 0, untranslated: 0, placeholder: 0, type: 0, html: 0, icu: 0, length: 0 };
    const push = (key: string, kind: IssueKind, detail: string) => {
      issues.push({ lang: file.lang, key, kind, detail });
      s[kind === 'placeholder' ? 'placeholder' : kind]++;
    };
    for (const key of base.order) {
      const bv = base.keys[key];
      if (!(key in file.keys)) {
        push(key, 'missing', `in ${baseLang} but not in ${file.lang}`);
        continue;
      }
      const fv = file.keys[key];
      if (leafType(bv) !== leafType(fv)) {
        push(key, 'type', `${leafType(bv)} in ${baseLang}, ${leafType(fv)} in ${file.lang}`);
        continue;
      }
      if (typeof bv === 'string' && typeof fv === 'string') {
        const bp = placeholders(bv);
        const fp = placeholders(fv);
        if (bp.join('|') !== fp.join('|')) {
          push(key, 'placeholder', `${baseLang} has ${bp.join(' ') || 'no placeholders'}, ${file.lang} has ${fp.join(' ') || 'none'}`);
        }
        const bt = htmlTags(bv);
        const ft = htmlTags(fv);
        if (bt.join('|') !== ft.join('|')) {
          push(key, 'html', `${baseLang} has ${showTags(bt)}, ${file.lang} has ${showTags(ft)}`);
        }
        for (const p of icuProblems(bv, fv, file.lang)) push(key, 'icu', p);
        if (bv.length >= LENGTH_MIN_BASE && fv.length > bv.length * LENGTH_WARN_RATIO) {
          const pct = Math.round((fv.length / bv.length - 1) * 100);
          push(key, 'length', `${pct}% longer than ${baseLang} (${fv.length} vs ${bv.length} characters), may overflow a button or label`);
        }
      }
      if (typeof fv === 'string' && fv.trim() === '') push(key, 'empty', 'empty string');
      if (typeof bv === 'string' && typeof fv === 'string' && fv.trim() !== '' && sameLeaf(bv, fv)) {
        const detail = `same as ${baseLang}: ${JSON.stringify(bv.length > 40 ? bv.slice(0, 40) + '…' : bv)}`;
        if (ignored.has(localeIssueId(file.lang, key))) ignoredUntranslated.push({ lang: file.lang, key, kind: 'untranslated', detail });
        else push(key, 'untranslated', detail);
      }
    }
    for (const key of file.order) {
      if (!(key in base.keys)) push(key, 'extra', `in ${file.lang} but not in ${baseLang}`);
    }
    summary[file.lang] = s;
  }
  return { base: baseLang, baseKeys: base.order.length, issues, ignoredUntranslated, summary };
}

export interface FixOptions {
  /** Fill missing keys with an empty string, or with a copy of the base value. */
  fillMissing: 'empty' | 'base';
  /** Reorder keys to match the base file's order (extras keep their relative order at the end). */
  sortToBase: boolean;
  /** Flattened extra keys the user explicitly approved for removal. */
  removeExtras: string[];
}

export interface FixResult {
  text: string;
  /** Keys filled in; still untranslated when fillMissing is "base", still empty when "empty". */
  filled: string[];
  /** Missing keys that could not be filled because a non-object sits in their path. */
  blocked: string[];
  /** Extra keys actually removed (only approved ones). */
  removed: string[];
}

function setLeaf(target: Record<string, unknown>, path: string, value: LeafValue): boolean {
  const segs = splitPath(path);
  let node: Record<string, unknown> = target;
  for (let i = 0; i < segs.length - 1; i++) {
    const next = node[segs[i]];
    if (isPlainObject(next)) {
      node = next;
    } else if (next === undefined) {
      const created: Record<string, unknown> = {};
      node[segs[i]] = created;
      node = created;
    } else {
      return false; // a scalar or array blocks this path
    }
  }
  node[segs[segs.length - 1]] = value;
  return true;
}

function deleteLeaf(target: Record<string, unknown>, path: string): void {
  const segs = splitPath(path);
  const chain: Record<string, unknown>[] = [];
  let node: Record<string, unknown> = target;
  for (let i = 0; i < segs.length - 1; i++) {
    const next = node[segs[i]];
    if (!isPlainObject(next)) return;
    chain.push(node);
    node = next;
  }
  delete node[segs[segs.length - 1]];
  // Remove parents that became empty, so no "{}" shells remain.
  for (let i = chain.length - 1; i >= 0; i--) {
    const child = chain[i][segs[i]];
    if (isPlainObject(child) && Object.keys(child).length === 0) delete chain[i][segs[i]];
  }
}

const deepClone = (v: LeafValue): LeafValue => (Array.isArray(v) ? (JSON.parse(JSON.stringify(v)) as unknown[]) : v);

/** Reorder keys of `value` to follow `baseOrder`, then any leftover keys in their original order. */
function orderLike(value: Record<string, unknown>, baseValue: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(baseValue)) {
    if (!(key in value)) continue;
    const v = value[key];
    const bv = baseValue[key];
    out[key] = isPlainObject(v) && isPlainObject(bv) ? orderLike(v, bv) : v;
  }
  for (const key of Object.keys(value)) {
    if (!(key in out)) {
      const v = value[key];
      out[key] = isPlainObject(v) ? orderLike(v, {}) : v;
    }
  }
  return out;
}

/**
 * Build a fixed copy of one file. Starts from the file's own parsed object:
 * approved extras are deleted, missing keys are filled, and keys are
 * optionally reordered to the base. Nothing else changes, so existing
 * translations and formatting values survive byte-for-byte.
 */
export function fixLocale(file: LoadedLocale, base: LoadedLocale, opts: FixOptions): FixResult {
  const result: FixResult = { text: '', filled: [], blocked: [], removed: [] };
  if (!file.value || !base.value) return result;
  const value: Record<string, unknown> = JSON.parse(JSON.stringify(file.value)) as Record<string, unknown>;

  const approved = new Set(opts.removeExtras);
  for (const key of file.order) {
    if (!(key in base.keys) && approved.has(key)) {
      deleteLeaf(value, key);
      result.removed.push(key);
    }
  }
  for (const key of base.order) {
    if (key in file.keys) continue;
    const fill = opts.fillMissing === 'base' ? deepClone(base.keys[key]) : '';
    if (setLeaf(value, key, fill)) result.filled.push(key);
    else result.blocked.push(key);
  }
  const finalValue = opts.sortToBase ? orderLike(value, base.value) : value;
  result.text = JSON.stringify(finalValue, null, 2) + '\n';
  return result;
}

/** The lines of a fixed file's JSON, each marked when it holds a key that was added. Keys are matched by their path, from the indent. */
export function fixedLines(text: string, added: string[]): { line: string; added: boolean }[] {
  const addedSet = new Set(added);
  const stack: string[] = [];
  return text
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => {
      const m = /^( *)"((?:[^"\\]|\\.)*)"\s*:/.exec(line);
      if (!m) return { line, added: false };
      let key = m[2];
      try {
        key = JSON.parse(`"${m[2]}"`) as string;
      } catch {
        /* keep the raw key */
      }
      const depth = Math.floor(m[1].length / 2) - 1;
      stack.length = Math.max(0, depth);
      stack[depth] = key;
      const path = stack.slice(0, depth + 1).reduce((acc, k) => joinPath(acc, k), '');
      return { line, added: addedSet.has(path) };
    });
}
