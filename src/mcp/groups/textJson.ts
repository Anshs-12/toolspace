/**
 * The text and JSON tools: everything on the site that takes plain text in and
 * gives plain text back, with no key, no file and no network. Each one calls the
 * same library code its page uses, so the page answer and the MCP answer can't
 * drift apart.
 */
import { compareJson } from '../../lib/jsonChanges';
import { computeDiff } from '../../lib/diffProcessor';
import { extractEmails, type EmailSeparator } from '../../lib/emailExtract';
import { lorem, type LoremUnit } from '../../lib/generate';
import { jsonToTs, type JsonToTsFormat } from '../../lib/jsonToTs';
import { jsonPath } from '../../lib/jsonPath';
import { checkYaml, type YamlVersion } from '../../lib/yamlCheck';
import { CASE_MODES, TITLE_STYLES, convertCase, formatMinutes, textStats, titleCase, type CaseMode, type TitleStyle } from '../../lib/textCase';
import { DEFAULT_SLUG, slugifyLines } from '../../lib/slug';
import { DEFAULT_ITEM_OPTIONS, linesToItems, toSqlIn, type QuoteStyle } from '../../lib/sqlList';
import { runRegex } from '../../lib/regex';
import { nextRuns, parseCron } from '../../lib/cron';
import { modeToNumber, parseOctal, parseSymbolic, toOctal, toSymbolic, type Mode } from '../../lib/chmod';
import { STATUS_CODES, codeLine, filterCodes } from '../../lib/httpStatus';
import { parseUserAgent } from '../../lib/userAgent';
import { markdownToHtml } from '../../lib/markdown';
import { calculate, parseInput } from '../../lib/subnet';
import { abTest } from '../../lib/abTest';
import { breakEven, churn, ltv, recurring, runway } from '../../lib/startupMetrics';
import { generateUuids } from '../../lib/uuid';
import { DEFAULT_FIELDS, formatRows, generateRows, seedFromText, type MockFormat } from '../../lib/mockData';
import { InvalidParams, boolArg, enumArg, intArg, numArg, readJson, sized, strArg, textArg, type ToolDefinition } from '../kit';
import { LIMITS } from '../limits';

const CASE_MODE_IDS = CASE_MODES.map((m) => m.mode);
const TITLE_STYLE_IDS = TITLE_STYLES.map((s) => s.style);
const LOREM_UNITS: readonly LoremUnit[] = ['paragraphs', 'sentences', 'words'];
const TS_FORMATS: readonly JsonToTsFormat[] = ['interface', 'type', 'zod'];
const QUOTES: readonly QuoteStyle[] = ['single', 'double', 'none'];
const SEPARATORS: readonly EmailSeparator[] = ['newline', 'comma', 'semicolon'];
const MOCK_FORMATS: readonly MockFormat[] = ['json', 'json-min', 'jsonl', 'csv'];
const METRICS = ['runway', 'recurring', 'churn', 'ltv', 'break-even'] as const;

/** A required string argument, with a clear error when it is missing. */
function required(args: Record<string, unknown>, key: string, max: number): string {
  const value = strArg(args, key, max);
  if (value === undefined) throw new InvalidParams(`"${key}" is required`);
  return value;
}

/** JSON text for one value, cut short so a huge document can't flood the answer. */
function compact(value: unknown, max = 160): string {
  const text = JSON.stringify(value) ?? 'undefined';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** A YAML issue as one line. */
const issueLine = (i: { message: string; line: number | null; column: number | null; doc: number }): string =>
  `- ${i.line !== null && i.column !== null ? `line ${i.line}, column ${i.column}: ` : ''}${i.message}`;

export const TEXT_JSON_TOOLS: ToolDefinition[] = [
  {
    name: 'word_count',
    title: 'Count words and characters',
    description: 'Count words, characters, sentences, paragraphs and lines, with reading and speaking time.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', description: 'The text to measure.', maxLength: LIMITS.textChars } },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const s = textStats(textArg(args));
      const lines = [
        `Words: ${s.words}`,
        `Characters: ${s.characters} (${s.charactersNoSpaces} without spaces)`,
        `Letters: ${s.letters}`,
        `Sentences: ${s.sentences}`,
        `Paragraphs: ${s.paragraphs}`,
        `Lines: ${s.lines}`,
        `Average word length: ${s.averageWordLength}`,
        `Reading time: ${formatMinutes(s.readingMinutes)}`,
        `Speaking time: ${formatMinutes(s.speakingMinutes)}`,
      ];
      if (s.longestWord) lines.push(`Longest word: ${s.longestWord}`);
      if (s.topWords.length) lines.push(`Most frequent: ${s.topWords.slice(0, 10).map(([word, n]) => `${word} (${n})`).join(', ')}`);
      return sized(lines.join('\n'));
    },
  },
  {
    name: 'case_convert',
    title: 'Change text case',
    description: 'Convert text to upper, lower, sentence, title, camel, pascal, snake, constant, kebab or dot case.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The text to convert.', maxLength: LIMITS.textChars },
        mode: { type: 'string', enum: CASE_MODE_IDS, description: 'Target case. Default "upper".' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const mode = enumArg<CaseMode>(args, 'mode', CASE_MODE_IDS, 'upper');
      return sized(convertCase(textArg(args), mode));
    },
  },
  {
    name: 'title_case',
    title: 'Title case',
    description: 'Capitalize a title in AP, Chicago, APA, MLA or New York Times style.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The title to capitalize.', maxLength: LIMITS.textChars },
        style: { type: 'string', enum: TITLE_STYLE_IDS, description: 'Style guide. Default "ap".' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const style = enumArg<TitleStyle>(args, 'style', TITLE_STYLE_IDS, 'ap');
      return sized(titleCase(textArg(args), style));
    },
  },
  {
    name: 'lorem_ipsum',
    title: 'Placeholder text',
    description: 'Generate lorem ipsum placeholder text by paragraph, sentence or word.',
    inputSchema: {
      type: 'object',
      properties: {
        unit: { type: 'string', enum: LOREM_UNITS, description: 'What to generate. Default "paragraphs".' },
        count: { type: 'integer', description: 'How many. Default 3, at most 100.', minimum: 1, maximum: 100 },
        classic: { type: 'boolean', description: 'Use the classic opening sentence. Default true.' },
      },
      additionalProperties: false,
    },
    run(args) {
      const unit = enumArg<LoremUnit>(args, 'unit', LOREM_UNITS, 'paragraphs');
      const count = intArg(args, 'count', 3, 1, 100);
      return sized(lorem(unit, count, { classic: boolArg(args, 'classic', true) }).join('\n\n'));
    },
  },
  {
    name: 'slug_generate',
    title: 'URL slug',
    description: 'Turn titles into clean URL slugs, one per line for a list of titles.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', description: 'One title per line.', maxLength: LIMITS.textChars } },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const out = slugifyLines(textArg(args), DEFAULT_SLUG);
      if (!out.trim()) return { text: 'No letters or numbers to turn into a slug.', isError: true };
      return sized(out);
    },
  },
  {
    name: 'list_to_sql_in',
    title: 'Lines to a SQL IN list',
    description: 'Turn lines of values into a SQL IN (...) list, quoted or bare.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'One value per line.', maxLength: LIMITS.textChars },
        quote: { type: 'string', enum: QUOTES, description: 'Quoting style. Default "single".' },
        escape: { type: 'boolean', description: 'Escape quotes inside values. Default true.' },
        wrap: { type: 'boolean', description: 'Wrap the list in IN (...). Default true.' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const items = linesToItems(textArg(args), DEFAULT_ITEM_OPTIONS);
      if (!items.length) return { text: 'No values found in the text.', isError: true };
      const quote = enumArg<QuoteStyle>(args, 'quote', QUOTES, 'single');
      return sized(toSqlIn(items, { quote, escape: boolArg(args, 'escape', true), wrap: boolArg(args, 'wrap', true) }));
    },
  },
  {
    name: 'email_extract',
    title: 'Extract email addresses',
    description: 'Pull the email addresses out of any text, with optional de-duplication and domain filtering.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The text to search.', maxLength: LIMITS.textChars },
        dedupe: { type: 'boolean', description: 'Drop repeats. Default true.' },
        lowercase: { type: 'boolean', description: 'Lowercase the part before the @. Default false.' },
        sort: { type: 'boolean', description: 'Sort the addresses. Default false.' },
        domains: { type: 'string', description: 'Keep only these domains, comma or space separated. Default all.' },
        separator: { type: 'string', enum: SEPARATORS, description: 'Between addresses. Default "newline".' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const r = extractEmails(textArg(args), {
        dedupe: boolArg(args, 'dedupe', true),
        lowercase: boolArg(args, 'lowercase', false),
        sort: boolArg(args, 'sort', false),
        domains: strArg(args, 'domains', 2000, '') ?? '',
        separator: enumArg<EmailSeparator>(args, 'separator', SEPARATORS, 'newline'),
      });
      if (!r.emails.length) return { text: 'No email addresses found.', isError: true };
      return sized(`${r.output}\n\n${r.emails.length} address(es); ${r.found} found, ${r.duplicates} duplicate(s), ${r.filtered} filtered out.`);
    },
  },
  {
    name: 'json_to_typescript',
    title: 'JSON to TypeScript',
    description: 'Turn a JSON sample into TypeScript interfaces, type aliases or a Zod schema.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The JSON sample.', maxLength: LIMITS.textChars },
        format: { type: 'string', enum: TS_FORMATS, description: 'What to write. Default "interface".' },
        rootName: { type: 'string', description: 'Name of the top-level type. Default "Root".' },
        exported: { type: 'boolean', description: 'Mark the types export. Default true.' },
        readonly: { type: 'boolean', description: 'Make the fields readonly. Default false.' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const read = readJson(textArg(args));
      if (!read.ok) return { text: read.message, isError: true };
      const r = jsonToTs(read.value, {
        format: enumArg<JsonToTsFormat>(args, 'format', TS_FORMATS, 'interface'),
        rootName: strArg(args, 'rootName', 64, 'Root'),
        exported: boolArg(args, 'exported', true),
        readonly: boolArg(args, 'readonly', false),
      });
      if (!r.ok) return { text: r.error, isError: true };
      return sized(r.code);
    },
  },
  {
    name: 'jsonpath_query',
    title: 'Query JSON with JSONPath',
    description: 'Run a JSONPath expression against a JSON document and list every match with its path.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The JSON document.', maxLength: LIMITS.textChars },
        expression: { type: 'string', description: 'The JSONPath expression, such as $.store.book[*].title.' },
      },
      required: ['text', 'expression'],
      additionalProperties: false,
    },
    run(args) {
      const read = readJson(textArg(args));
      if (!read.ok) return { text: read.message, isError: true };
      const expression = required(args, 'expression', 2000);
      const r = jsonPath(read.value, expression);
      if (!r.ok) return { text: `${r.error} (at character ${r.pos + 1})`, isError: true };
      const notes = r.warnings.length ? `\n\nNotes:\n${r.warnings.join('\n')}` : '';
      if (!r.matches.length) return sized(`No matches for ${expression}.${notes}`);
      const shown = r.matches.slice(0, 200);
      const lines = shown.map((m) => `${m.path} = ${compact(m.value)}`);
      const more = r.matches.length > shown.length ? `\n\nShowing the first ${shown.length} of ${r.matches.length} matches.` : '';
      return sized(`${r.matches.length} match(es):\n${lines.join('\n')}${more}${notes}`);
    },
  },
  {
    name: 'yaml_validate',
    title: 'Validate YAML',
    description: 'Check YAML syntax, report errors with their line and column, and return the parsed JSON.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The YAML to check.', maxLength: LIMITS.textChars },
        version: { type: 'string', enum: ['1.2', '1.1'], description: 'YAML version. Default "1.2".' },
      },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      const version = enumArg<YamlVersion>(args, 'version', ['1.2', '1.1'], '1.2');
      const r = checkYaml(textArg(args), version);
      if (r.status === 'empty') return { text: 'The text is empty.', isError: true };
      if (r.status === 'invalid') {
        return { text: `Invalid YAML, ${r.errors.length} error(s):\n${r.errors.map(issueLine).join('\n')}`, isError: true };
      }
      const warnings = r.warnings.length ? `\n\nWarnings:\n${r.warnings.map(issueLine).join('\n')}` : '';
      return sized(`Valid YAML, ${r.documents} document(s).\n\n${r.json}${warnings}`);
    },
  },
  {
    name: 'json_diff',
    title: 'Compare two JSON documents',
    description: 'Compare two JSON documents by path, ignoring key order, and list what was added, removed or changed.',
    inputSchema: {
      type: 'object',
      properties: {
        before: { type: 'string', description: 'The original JSON.', maxLength: LIMITS.textChars },
        after: { type: 'string', description: 'The changed JSON.', maxLength: LIMITS.textChars },
        ignoreArrayOrder: { type: 'boolean', description: 'Compare arrays as sets. Default false.' },
      },
      required: ['before', 'after'],
      additionalProperties: false,
    },
    run(args) {
      const before = readJson(textArg(args, 'before'));
      if (!before.ok) return { text: `"before": ${before.message}`, isError: true };
      const after = readJson(textArg(args, 'after'));
      if (!after.ok) return { text: `"after": ${after.message}`, isError: true };
      const r = compareJson(before.value, after.value, { ignoreArrayOrder: boolArg(args, 'ignoreArrayOrder', false) });
      if (!r.changes.length) return sized('The two documents are identical.');
      const lines = r.changes.map((c) =>
        c.kind === 'added'
          ? `+ ${c.path}: ${c.after}`
          : c.kind === 'removed'
            ? `- ${c.path}: ${c.before}`
            : `~ ${c.path}: ${c.before} -> ${c.after}${c.typeChange ? ` (${c.typeChange})` : ''}`,
      );
      const more = r.truncated ? `\n\nShowing ${r.changes.length} of ${r.total} changes.` : '';
      return sized(`${r.total} change(s):\n${lines.join('\n')}${more}`);
    },
  },
  {
    name: 'text_diff',
    title: 'Compare two texts',
    description: 'Compare two texts line by line and return a unified-style diff with counts of added and removed lines.',
    inputSchema: {
      type: 'object',
      properties: {
        left: { type: 'string', description: 'The original text.', maxLength: LIMITS.textChars },
        right: { type: 'string', description: 'The changed text.', maxLength: LIMITS.textChars },
        ignoreWhitespace: { type: 'boolean', description: 'Ignore leading and trailing whitespace. Default false.' },
        ignoreCase: { type: 'boolean', description: 'Ignore letter case. Default false.' },
      },
      required: ['left', 'right'],
      additionalProperties: false,
    },
    run(args) {
      const left = textArg(args, 'left');
      const right = textArg(args, 'right');
      const count = (t: string) => (t ? t.split('\n').length : 0);
      if (count(left) > 20_000 || count(right) > 20_000) {
        return { text: 'One side has more than 20000 lines; send less text.', isError: true };
      }
      const d = computeDiff(left, right, {
        ignoreWhitespace: boolArg(args, 'ignoreWhitespace', false),
        ignoreCase: boolArg(args, 'ignoreCase', false),
        charLevel: false,
        ignorePatterns: [],
      });
      if (!d.stats.added && !d.stats.removed) return sized('The two texts are identical.');
      const out: string[] = [];
      for (const line of d.lines) {
        if (line.type === 'unchanged') out.push(`  ${line.leftContent ?? ''}`);
        else if (line.type === 'removed') out.push(`- ${line.leftContent ?? ''}`);
        else if (line.type === 'added') out.push(`+ ${line.rightContent ?? ''}`);
        else out.push(`- ${line.leftContent ?? ''}`, `+ ${line.rightContent ?? ''}`);
      }
      return sized(`${d.stats.added} added, ${d.stats.removed} removed.\n\n${out.join('\n')}`);
    },
  },
  {
    name: 'regex_test',
    title: 'Test a regular expression',
    description: 'Run a regular expression against text: list the matches with their positions and groups, and optionally replace.',
    inputSchema: {
      type: 'object',
      properties: {
        pattern: { type: 'string', description: 'The pattern, without slashes.' },
        flags: { type: 'string', description: 'Flags such as "gi". Default none.' },
        text: { type: 'string', description: 'The text to search.', maxLength: LIMITS.textChars },
        replacement: { type: 'string', description: 'Replacement string, with $1 and $<name>. Omit to skip replacing.' },
      },
      required: ['pattern', 'text'],
      additionalProperties: false,
    },
    run(args) {
      const r = runRegex({
        pattern: required(args, 'pattern', 2000),
        flags: strArg(args, 'flags', 10, '') ?? '',
        text: textArg(args),
        replacement: strArg(args, 'replacement', 2000) ?? null,
      });
      if (!r.ok) return { text: r.message, isError: true };
      const head = `${r.matches.length} match(es)${r.truncated ? ', stopped at the match limit' : ''}.`;
      const body = r.matches
        .slice(0, 50)
        .map((m, i) => `${i + 1}. ${m.start}-${m.end}: ${compact(m.value, 120)}`)
        .join('\n');
      const replaced = r.replaced === null ? '' : `\n\nReplaced:\n${r.replaced}`;
      return sized([head, body].filter(Boolean).join('\n') + replaced);
    },
  },
  {
    name: 'cron_explain',
    title: 'Explain a cron expression',
    description: 'Check a cron expression and list the next times it runs, in UTC.',
    inputSchema: {
      type: 'object',
      properties: {
        expression: { type: 'string', description: 'A 5- or 6-field cron expression, or a macro such as @daily.' },
        count: { type: 'integer', description: 'How many future runs to list. Default 5, at most 20.', minimum: 1, maximum: 20 },
      },
      required: ['expression'],
      additionalProperties: false,
    },
    run(args) {
      const parsed = parseCron(required(args, 'expression', 200));
      if (!parsed.ok) return { text: `${parsed.message}${parsed.field ? ` (in the ${parsed.field} field)` : ''}`, isError: true };
      const schedule = parsed.schedule;
      const count = intArg(args, 'count', 5, 1, 20);
      const runs = nextRuns(schedule, new Date(), count);
      const lines = [
        `${schedule.expression} (${schedule.hasSeconds ? '6 fields, with seconds' : '5 fields'})`,
        ...runs.map((d) => `${d.toISOString().replace('.000Z', 'Z')} UTC`),
      ];
      if (runs.length < count) lines.push(`Only ${runs.length} run(s) fall in the next 8 years.`);
      return sized(lines.join('\n'));
    },
  },
  {
    name: 'chmod_calc',
    title: 'Explain a chmod mode',
    description: 'Turn a chmod mode such as 755 or rwxr-xr-x into octal, symbolic and numeric forms.',
    inputSchema: {
      type: 'object',
      properties: { mode: { type: 'string', description: 'A mode like 755, 0755 or rwxr-xr-x.' } },
      required: ['mode'],
      additionalProperties: false,
    },
    run(args) {
      const input = required(args, 'mode', 32);
      const octal = parseOctal(input);
      const symbolic = octal.ok ? null : parseSymbolic(input);
      const mode: Mode | null = octal.ok ? octal.mode : symbolic && symbolic.ok ? symbolic.mode : null;
      if (!mode) {
        const why = symbolic && !symbolic.ok ? symbolic.error : !octal.ok ? octal.error : '';
        return { text: why || 'Not a mode I can read.', isError: true };
      }
      const special = [mode.setuid ? 'setuid' : '', mode.setgid ? 'setgid' : '', mode.sticky ? 'sticky' : ''].filter(Boolean);
      const lines = [`Octal: ${toOctal(mode)}`, `Symbolic: ${toSymbolic(mode)}`, `Numeric: ${modeToNumber(mode)}`];
      if (special.length) lines.push(`Special bits: ${special.join(', ')}`);
      return sized(lines.join('\n'));
    },
  },
  {
    name: 'http_status',
    title: 'Look up an HTTP status code',
    description: 'Look up HTTP status codes by number or by name, such as 404 or "teapot".',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'A code or part of a name.' } },
      required: ['query'],
      additionalProperties: false,
    },
    run(args) {
      const query = required(args, 'query', 100);
      const codes = filterCodes(STATUS_CODES, 'all', query);
      if (!codes.length) return { text: `No HTTP status code matches "${query}".`, isError: true };
      const lines = codes.slice(0, 25).map((c) => `${codeLine(c)} - ${c.meaning}`);
      const more = codes.length > lines.length ? `\n\nShowing ${lines.length} of ${codes.length} matches.` : '';
      return sized(lines.join('\n') + more);
    },
  },
  {
    name: 'user_agent_parse',
    title: 'Parse a User-Agent string',
    description: 'Parse a User-Agent string into browser, engine, operating system and device type, as JSON.',
    inputSchema: {
      type: 'object',
      properties: { userAgent: { type: 'string', description: 'The User-Agent string.' } },
      required: ['userAgent'],
      additionalProperties: false,
    },
    run(args) {
      const ua = required(args, 'userAgent', 2000);
      return sized(JSON.stringify(parseUserAgent(ua), null, 2));
    },
  },
  {
    name: 'markdown_to_html',
    title: 'Markdown to HTML',
    description: 'Render Markdown to HTML.',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', description: 'The Markdown to render.', maxLength: LIMITS.textChars } },
      required: ['text'],
      additionalProperties: false,
    },
    run(args) {
      return sized(markdownToHtml(textArg(args)));
    },
  },
  {
    name: 'subnet_calc',
    title: 'Subnet calculator',
    description: 'Work out the network, broadcast, mask, host range and host count for an IPv4 CIDR block.',
    inputSchema: {
      type: 'object',
      properties: { cidr: { type: 'string', description: 'An address with a prefix, such as 192.168.1.10/24.' } },
      required: ['cidr'],
      additionalProperties: false,
    },
    run(args) {
      const parsed = parseInput(required(args, 'cidr', 64));
      if (!parsed.ok) return { text: parsed.error, isError: true };
      const s = calculate(parsed.value.ip, parsed.value.prefix);
      const lines = [
        `CIDR: ${s.cidr}`,
        `Network: ${s.network}`,
        `Broadcast: ${s.broadcast}`,
        `Mask: ${s.mask}`,
        `Wildcard: ${s.wildcard}`,
        `First host: ${s.firstHost}`,
        `Last host: ${s.lastHost}`,
        `Total addresses: ${s.total}`,
        `Usable hosts: ${s.usable}`,
        `Class: ${s.addressClass}`,
      ];
      if (s.hostNote) lines.push(s.hostNote);
      return sized(lines.join('\n'));
    },
  },
  {
    name: 'ab_test',
    title: 'A/B test significance',
    description: 'Compare two variants with a two-proportion z-test and say whether the difference is significant.',
    inputSchema: {
      type: 'object',
      properties: {
        visitorsA: { type: 'number', description: 'Visitors in variant A.' },
        conversionsA: { type: 'number', description: 'Conversions in variant A.' },
        visitorsB: { type: 'number', description: 'Visitors in variant B.' },
        conversionsB: { type: 'number', description: 'Conversions in variant B.' },
        confidence: { type: 'number', description: 'Confidence level, such as 0.95. Default 0.95.' },
      },
      required: ['visitorsA', 'conversionsA', 'visitorsB', 'conversionsB'],
      additionalProperties: false,
    },
    run(args) {
      const confidence = args.confidence === undefined ? 0.95 : numArg(args, 'confidence');
      if (!(confidence > 0.5 && confidence < 1)) throw new InvalidParams('"confidence" must be between 0.5 and 1, such as 0.95');
      const r = abTest(
        { visitors: numArg(args, 'visitorsA'), conversions: numArg(args, 'conversionsA') },
        { visitors: numArg(args, 'visitorsB'), conversions: numArg(args, 'conversionsB') },
        confidence,
      );
      if ('error' in r) return { text: r.error, isError: true };
      const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
      const lines = [
        `A: ${pct(r.rateA)}`,
        `B: ${pct(r.rateB)}`,
        `Difference: ${pct(r.diff)}${r.lift === null ? '' : ` (${r.lift > 0 ? '+' : ''}${(r.lift * 100).toFixed(2)}% relative)`}`,
        `${(confidence * 100).toFixed(0)}% interval for the difference: ${pct(r.ciLow)} to ${pct(r.ciHigh)}`,
        `z = ${r.z.toFixed(3)}, p = ${r.p.toFixed(4)}`,
        r.significant ? 'Significant at this confidence level.' : 'Not significant at this confidence level.',
      ];
      if (r.smallCounts) lines.push('The counts are small, so read this as a rough guide.');
      return sized(lines.join('\n'));
    },
  },
  {
    name: 'startup_metrics',
    title: 'Startup metrics',
    description: 'Work out runway, MRR, churn, LTV or break-even from your numbers.',
    inputSchema: {
      type: 'object',
      properties: {
        metric: { type: 'string', enum: METRICS, description: 'Which metric to work out. Default "runway".' },
        cash: { type: 'number', description: 'runway: cash on hand.' },
        monthlyRevenue: { type: 'number', description: 'runway: revenue per month.' },
        monthlyCosts: { type: 'number', description: 'runway: costs per month.' },
        customers: { type: 'number', description: 'recurring: paying customers.' },
        avgMonthlyPayment: { type: 'number', description: 'recurring: average payment per customer per month.' },
        startCustomers: { type: 'number', description: 'churn: customers at the start of the period.' },
        lostCustomers: { type: 'number', description: 'churn: customers lost in the period.' },
        arpa: { type: 'number', description: 'ltv: average revenue per account per month.' },
        grossMarginPct: { type: 'number', description: 'ltv: gross margin, as a percentage.' },
        monthlyChurnPct: { type: 'number', description: 'ltv: monthly churn, as a percentage.' },
        cac: { type: 'number', description: 'ltv: cost to acquire a customer. Optional.' },
        fixedCosts: { type: 'number', description: 'break-even: fixed costs per month.' },
        price: { type: 'number', description: 'break-even: price per unit.' },
        variableCost: { type: 'number', description: 'break-even: variable cost per unit.' },
      },
      additionalProperties: false,
    },
    run(args) {
      const metric = enumArg(args, 'metric', METRICS, 'runway');
      let r: unknown;
      if (metric === 'runway') r = runway(numArg(args, 'cash'), numArg(args, 'monthlyRevenue'), numArg(args, 'monthlyCosts'));
      else if (metric === 'recurring') r = recurring(numArg(args, 'customers'), numArg(args, 'avgMonthlyPayment'));
      else if (metric === 'churn') r = churn(numArg(args, 'startCustomers'), numArg(args, 'lostCustomers'));
      else if (metric === 'ltv')
        r = ltv(numArg(args, 'arpa'), numArg(args, 'grossMarginPct'), numArg(args, 'monthlyChurnPct'), args.cac === undefined ? null : numArg(args, 'cac'));
      else r = breakEven(numArg(args, 'fixedCosts'), numArg(args, 'price'), numArg(args, 'variableCost'));
      if (r && typeof r === 'object' && 'error' in r) return { text: String((r as { error: string }).error), isError: true };
      return sized(JSON.stringify(r, null, 2));
    },
  },
  {
    name: 'uuid_generate',
    title: 'Generate UUIDs',
    description: 'Generate random (v4) or time-ordered (v7) UUIDs.',
    inputSchema: {
      type: 'object',
      properties: {
        count: { type: 'integer', description: 'How many. Default 1, at most 1000.', minimum: 1, maximum: 1000 },
        version: { type: 'integer', enum: [4, 7], description: 'UUID version. Default 4.' },
      },
      additionalProperties: false,
    },
    run(args) {
      const version = intArg(args, 'version', 4, 4, 7);
      if (version !== 4 && version !== 7) throw new InvalidParams('"version" must be 4 or 7');
      const count = intArg(args, 'count', 1, 1, 1000);
      return sized(generateUuids(count, version).join('\n'));
    },
  },
  {
    name: 'mock_json',
    title: 'Mock JSON data',
    description: 'Generate fake JSON rows of people, emails, dates and numbers for testing.',
    inputSchema: {
      type: 'object',
      properties: {
        rows: { type: 'integer', description: 'How many rows. Default 5, at most 1000.', minimum: 1, maximum: 1000 },
        format: { type: 'string', enum: MOCK_FORMATS, description: 'Output format. Default "json".' },
        seed: { type: 'string', description: 'Any text; the same seed gives the same rows. Default "toolspace".' },
      },
      additionalProperties: false,
    },
    run(args) {
      const rows = intArg(args, 'rows', 5, 1, 1000);
      const format = enumArg<MockFormat>(args, 'format', MOCK_FORMATS, 'json');
      const seed = seedFromText(strArg(args, 'seed', 200, 'toolspace') ?? 'toolspace');
      return sized(formatRows(generateRows(DEFAULT_FIELDS, { rows, seed }), DEFAULT_FIELDS, format));
    },
  },
];
