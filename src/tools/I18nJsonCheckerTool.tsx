import { useMemo, useRef, useState } from 'react';
import { Download, FileJson, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  analyzeLocales,
  localeIssueId,
  fixLocale,
  fixedLines,
  loadLocale,
  type FixResult,
  type IssueKind,
  type LoadedLocale,
} from '@/lib/localeSync';
import ToolBar from './ToolBar';
import OptionSwitch from './OptionSwitch';
import { copyText, downloadFile, readTextFile } from './shared';
import { useToolRun } from '@/lib/analytics';
import { hasPlaceholders, placeholderNames, renderPreview } from '@/lib/icuPreview';

const EXAMPLE_FILES = [
  {
    name: 'en.json',
    text: JSON.stringify(
      {
        common: { save: 'Save', cancel: 'Cancel', greeting: 'Hello, {{name}}!', items: '{count, plural, one {# item} other {# items}}' },
        nav: { home: 'Home', about: 'About', settings: 'Settings' },
      },
      null,
      2,
    ),
  },
  {
    name: 'de.json',
    text: JSON.stringify(
      {
        common: { save: 'Speichern', cancel: 'Cancel', greeting: 'Hallo, {{username}}!' },
        nav: { home: 'Startseite', about: 'Über uns' },
        legacy: { oldKey: 'Nicht mehr benutzt' },
      },
      null,
      2,
    ),
  },
  {
    name: 'fr.json',
    text: JSON.stringify(
      {
        common: { save: 'Enregistrer', cancel: 'Annuler', greeting: 'Bonjour, {{name}} !', items: '' },
        nav: { home: 'Accueil', about: 'À propos', settings: 'Paramètres' },
      },
      null,
      2,
    ),
  },
];

/** Shows a preview line with any placeholder that was left unfilled (not in the base file) in red. */
function PreviewText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{\{[^{}]+\}\}|\{[^{}]+\})/).map((part, n) =>
        n % 2 === 1 ? (
          <span key={n} className="font-mono text-red-600 dark:text-red-400">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

const KIND_LABEL: Record<IssueKind, string> = {
  missing: 'missing',
  extra: 'extra',
  empty: 'empty',
  untranslated: 'untranslated?',
  placeholder: 'placeholder',
  type: 'type mismatch',
  html: 'html tags',
  icu: 'icu branches',
  length: 'length',
};

const KIND_CLASS: Record<IssueKind, string> = {
  missing: 'text-red-600 dark:text-red-400',
  placeholder: 'text-red-600 dark:text-red-400',
  type: 'text-red-600 dark:text-red-400',
  html: 'text-red-600 dark:text-red-400',
  icu: 'text-red-600 dark:text-red-400',
  length: 'text-amber-600 dark:text-amber-400',
  untranslated: 'text-amber-600 dark:text-amber-400',
  empty: 'text-amber-600 dark:text-amber-400',
  extra: 'text-muted-foreground',
};

export default function I18nJsonCheckerTool() {
  // Plain state on purpose: locale files are never saved or put in a link (PRIVATE_TOOLS).
  const [files, setFiles] = useState<LoadedLocale[]>([]);
  const [baseLang, setBaseLang] = useState<string>('');
  const [fillMissing, setFillMissing] = useState<'empty' | 'base'>('empty');
  const [sortToBase, setSortToBase] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [sampleCount, setSampleCount] = useState(2);
  const [approvedExtras, setApprovedExtras] = useState<Set<string>>(new Set());
  const [ignoredKeys, setIgnoredKeys] = useState<Set<string>>(new Set());
  const [fixes, setFixes] = useState<Record<string, FixResult> | null>(null);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = files.filter((f) => f.value);
  // The chosen base, if that file is still loaded and parsed; otherwise the file with the most keys.
  const base = parsed.some((f) => f.lang === baseLang)
    ? baseLang
    : parsed.length
      ? parsed.reduce((a, b) => (a.order.length >= b.order.length ? a : b)).lang
      : '';
  const [baseNote, setBaseNote] = useState('');

  const report = useMemo(() => {
    if (parsed.length < 2 || !base) return null;
    const r = analyzeLocales(parsed, base, { ignoreUntranslated: [...ignoredKeys] });
    return 'error' in r ? null : r;
  }, [files, base, ignoredKeys]); // eslint-disable-line react-hooks/exhaustive-deps

  useToolRun(report ? `${report.issues.length}` : null);

  const addFiles = async (list: FileList | File[]) => {
    const loaded: LoadedLocale[] = [];
    for (const file of Array.from(list)) {
      const text = await readTextFile(file);
      if (text != null) loaded.push(loadLocale({ name: file.name, text }));
    }
    if (!loaded.length) return;
    setBaseNote('');
    setFiles((prev) => {
      const names = new Set(loaded.map((f) => f.name));
      return [...prev.filter((f) => !names.has(f.name)), ...loaded];
    });
    setIgnoredKeys(new Set());
    setFixes(null);
  };

  const removeFile = (name: string) => {
    const removed = files.find((f) => f.name === name);
    const rest = files.filter((f) => f.name !== name);
    if (removed && removed.lang === base) {
      // The base file was removed: use the first remaining file that parsed, and say so.
      const next = rest.find((f) => f.value);
      setBaseLang(next ? next.lang : '');
      setBaseNote(next && rest.filter((f) => f.value).length > 1 ? `${next.name} is now the base file, because ${name} was removed. Change it with the base buttons.` : '');
    } else setBaseNote('');
    setFiles(rest);
    setIgnoredKeys(new Set());
    setFixes(null);
  };

  const extras = useMemo(() => (report ? report.issues.filter((i) => i.kind === 'extra') : []), [report]);

  // Rendered sample for a flagged key, e.g. en: "2 items" · de: "2 Artikel".
  const previewFor = (lang: string, key: string): string | null => {
    if (!showPreview) return null;
    const bv = parsed.find((f) => f.lang === base)?.keys[key];
    const lv = parsed.find((f) => f.lang === lang)?.keys[key];
    const parts: string[] = [];
    if (typeof bv === 'string' && hasPlaceholders(bv)) parts.push(`${base}: "${renderPreview(bv, base, { count: sampleCount })}"`);
    // Only the base file's placeholders are filled in; any other name in a translation stays as written, so a mismatch is not hidden.
    const known = typeof bv === 'string' ? placeholderNames(bv) : new Set<string>();
    if (typeof lv === 'string' && hasPlaceholders(lv) && lv !== bv) parts.push(`${lang}: "${renderPreview(lv, lang, { count: sampleCount, known })}"`);
    return parts.length ? parts.join(' · ') : null;
  };

  // Plain-text rows for pasting into a PR: language, kind, key, detail, and the rendered sample with its count.
  const issuesText = (): string =>
    (report?.issues ?? [])
      .map((i) => {
        const pv = previewFor(i.lang, i.key);
        return `${i.lang} | ${KIND_LABEL[i.kind]} | ${i.key} | ${i.detail}` + (pv ? ` | preview (count ${sampleCount}): ${pv}` : '');
      })
      .join('\n');

  const ignoreKey = (lang: string, key: string) => {
    setIgnoredKeys((prev) => new Set(prev).add(extraId(lang, key)));
    setFixes(null);
  };
  const unignoreKey = (id: string) => {
    setIgnoredKeys((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setFixes(null);
  };
  const extraId = localeIssueId;

  const prepareFixes = () => {
    if (!report) return;
    const baseFile = parsed.find((f) => f.lang === report.base);
    if (!baseFile) return;
    const out: Record<string, FixResult> = {};
    for (const lang of Object.keys(report.summary)) {
      const file = parsed.find((f) => f.lang === lang);
      if (!file) continue;
      out[lang] = fixLocale(file, baseFile, {
        fillMissing,
        sortToBase,
        removeExtras: extras.filter((i) => i.lang === lang && approvedExtras.has(extraId(i.lang, i.key))).map((i) => i.key),
      });
    }
    setFixes(out);
  };

  const issueCount = report?.issues.length ?? 0;

  return (
    <>
      <ToolBar
        onExample={() => {
          setFiles(EXAMPLE_FILES.map((f) => loadLocale(f)));
          setBaseLang('en');
          setBaseNote('');
          setApprovedExtras(new Set());
          setIgnoredKeys(new Set());
          setFixes(null);
        }}
      >
        <OptionSwitch id="i18n-sort" label="Sort keys like the base file" checked={sortToBase} onChange={(v) => { setSortToBase(v); setFixes(null); }} />
        <OptionSwitch id="i18n-preview" label="Preview messages" checked={showPreview} onChange={setShowPreview} />
        {showPreview && (
          <label className="flex items-center gap-1 text-[13px] text-muted-foreground">
            count
            <input
              type="number"
              min={0}
              max={999}
              value={sampleCount}
              onChange={(e) => setSampleCount(Math.max(0, Math.min(999, Number(e.target.value) || 0)))}
              aria-label="Preview sample count"
              className="h-8 w-16 rounded-md border bg-background px-2 text-[13px]"
            />
          </label>
        )}
        <select
          value={fillMissing}
          onChange={(e) => { setFillMissing(e.target.value as 'empty' | 'base'); setFixes(null); }}
          aria-label="Fill missing keys with"
          className="h-8 rounded-md border bg-background px-2 text-[13px]"
        >
          <option value="empty">Fill missing keys with empty strings</option>
          <option value="base">Copy the base text into missing keys</option>
        </select>
      </ToolBar>

      <div
        className={cn('border-b px-4 py-4', over && 'bg-accent/40')}
        onDragOver={(e) => {
          if (Array.from(e.dataTransfer.types).includes('Files')) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={async (e) => {
          e.preventDefault();
          setOver(false);
          await addFiles(e.dataTransfer.files);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          multiple
          className="hidden"
          onChange={async (e) => {
            if (e.target.files) await addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <Upload /> Add locale files
          </Button>
          <span className="text-[12.5px] text-muted-foreground">
            Compares each language file with a base file and lists missing keys, extra keys and placeholder problems. Add or drop one JSON file per language (en.json, de.json). Files are read in this tab and never uploaded or saved.
          </span>
        </div>
        {files.length > 0 && (
          <ul className="mt-3 space-y-1">
            {files.map((f) => (
              <li key={f.name} className="flex items-center gap-2 font-mono text-[12.5px]">
                <FileJson className="size-3.5 shrink-0 text-muted-foreground" />
                <span>{f.name}</span>
                {f.error ? (
                  <span className="text-red-600 dark:text-red-400">{f.error}</span>
                ) : (
                  <span className="text-muted-foreground">
                    {f.order.length} keys
                    {f.duplicateCount > 0 && (
                      <span className="text-amber-600 dark:text-amber-400">
                        {' '}
                        · {f.duplicateCount} duplicate {f.duplicateCount === 1 ? 'key' : 'keys'} (first at line {f.duplicates[0]?.line})
                      </span>
                    )}
                  </span>
                )}
                {files.length > 1 && (
                  <label className="ml-1 flex items-center gap-1 text-muted-foreground">
                    <input type="radio" name="i18n-base" checked={base === f.lang} onChange={() => { setBaseLang(f.lang); setFixes(null); }} disabled={!f.value} />
                    base
                  </label>
                )}
                <button className="ml-auto text-muted-foreground hover:text-foreground" onClick={() => removeFile(f.name)} aria-label={`Remove ${f.name}`}>
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {parsed.length < 2 && (
        <div className="px-4 py-3 text-[13px] text-faint" aria-live="polite">
          Add at least two locale files to compare them, or load the example.
        </div>
      )}

      {baseNote && parsed.length >= 2 && (
        <div className="px-4 py-2 text-[12.5px] text-muted-foreground" aria-live="polite">
          {baseNote}
        </div>
      )}

      {report && (
        <>
          <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-1 border-b px-4 py-2 font-mono text-[12.5px] text-muted-foreground" aria-live="polite">
            <span>
              base: <b className="font-medium text-foreground">{report.base}</b> ({report.baseKeys} keys)
            </span>
            {Object.entries(report.summary).map(([lang, s]) => (
              <span key={lang}>
                {lang}: {s.missing > 0 ? <b className="font-medium text-red-600 dark:text-red-400">{s.missing} missing</b> : '0 missing'}
                {s.untranslated > 0 && <> · {s.untranslated} untranslated</>}
                {s.empty > 0 && <> · {s.empty} empty</>}
                {s.placeholder > 0 && <> · <b className="font-medium text-red-600 dark:text-red-400">{s.placeholder} placeholder</b></>}
                {s.html > 0 && <> · <b className="font-medium text-red-600 dark:text-red-400">{s.html} html</b></>}
                {s.icu > 0 && <> · <b className="font-medium text-red-600 dark:text-red-400">{s.icu} icu</b></>}
                {s.length > 0 && <> · {s.length} long</>}
                {s.type > 0 && <> · {s.type} type</>}
                {s.extra > 0 && <> · {s.extra} extra</>}
              </span>
            ))}
            {issueCount === 0 && <span className="text-green-600 dark:text-green-400">No issues found.</span>}
          </div>

          {issueCount > 0 && (
            <div className="flex justify-end border-b px-4 pt-2">
              <Button variant="outline" size="xs" onClick={() => copyText(issuesText(), 'issues copied')} aria-label="Copy issues as text">
                Copy issues
              </Button>
            </div>
          )}

          {issueCount > 0 && (
            <div className="max-h-72 overflow-auto border-b px-4 py-2" role="region" tabIndex={0} aria-label="Issues">
              <table className="w-full text-[12.5px]">
                <caption className="sr-only">Differences found between the locale files and the base file</caption>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Language</th>
                    <th scope="col">Problem</th>
                    <th scope="col">Key</th>
                    <th scope="col">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {report.issues.map((i, n) => (
                    <tr key={n} className="border-b border-border/50 last:border-0">
                      <td className="py-1 pr-2 font-mono text-muted-foreground">{i.lang}</td>
                      <td className={cn('py-1 pr-2 whitespace-nowrap', KIND_CLASS[i.kind])}>{KIND_LABEL[i.kind]}</td>
                      <td className="py-1 pr-2 font-mono">{i.key}</td>
                      <td className="py-1 text-muted-foreground">
                        {i.detail}
                        {i.kind === 'untranslated' && (
                          <button
                            className="ml-2 rounded border px-1.5 py-px text-[11px] text-muted-foreground hover:text-foreground"
                            onClick={() => ignoreKey(i.lang, i.key)}
                            aria-label={`Ignore ${i.key} in ${i.lang}`}
                          >
                            ignore
                          </button>
                        )}
                        {previewFor(i.lang, i.key) && (
                          <div className="mt-0.5 text-[12px] text-faint">preview (count {sampleCount}): <PreviewText text={previewFor(i.lang, i.key) ?? ''} /></div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {report.ignoredUntranslated.length > 0 && (
            <div className="border-b px-4 py-2">
              <div className="mb-1 text-[13px] font-medium">
                Ignored as intentional ({report.ignoredUntranslated.length})
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {report.ignoredUntranslated.map((i) => {
                  const id = extraId(i.lang, i.key);
                  return (
                    <span key={id} className="flex items-center gap-1.5 font-mono text-[12.5px] text-muted-foreground">
                      {i.lang}: {i.key}
                      <button className="text-muted-foreground hover:text-foreground" onClick={() => unignoreKey(id)} aria-label={`Stop ignoring ${i.key} in ${i.lang}`}>
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
              {showPreview && (
                <div className="mt-1 space-y-0.5 text-[12px] text-faint">
                  {report.ignoredUntranslated.map((i) => {
                    const p = previewFor(i.lang, i.key);
                    return p ? <div key={`prev-${i.lang}-${i.key}`}>{i.key} → <PreviewText text={p} /></div> : null;
                  })}
                </div>
              )}
            </div>
          )}

          {extras.length > 0 && (
            <div className="border-b px-4 py-3">
              <div className="mb-1.5 text-[13px] font-medium">Extra keys (removed only if you tick them)</div>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {extras.map((i) => {
                  const id = extraId(i.lang, i.key);
                  return (
                    <label key={id} className="flex items-center gap-1.5 font-mono text-[12.5px] text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={approvedExtras.has(id)}
                        onChange={(e) => {
                          setApprovedExtras((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.add(id);
                            else next.delete(id);
                            return next;
                          });
                          setFixes(null);
                        }}
                      />
                      {i.lang}: {i.key}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="border-b px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={prepareFixes} disabled={issueCount === 0 && approvedExtras.size === 0 && !sortToBase}>
                Preview fixed files
              </Button>
              <span className="text-[12.5px] text-muted-foreground">
                {fillMissing === 'empty'
                  ? 'Missing keys are added as empty strings, ready to translate.'
                  : 'Missing keys get the base text and still count as untranslated in the re-check.'}
              </span>
            </div>
            {fixes && (
              <ul className="mt-3 space-y-1.5" aria-label="Fixed files">
                {Object.entries(fixes).map(([lang, r]) => (
                  <li key={lang} className="flex flex-wrap items-center gap-2 text-[12.5px]">
                    <span className="font-mono">{lang}.json</span>
                    <span className="text-muted-foreground">
                      {r.filled.length > 0 && `${r.filled.length} filled (${fillMissing === 'base' ? 'untranslated' : 'empty'}) · `}
                      {r.removed.length > 0 && `${r.removed.length} removed · `}
                      {r.blocked.length > 0 && <span className="text-amber-600 dark:text-amber-400">{r.blocked.length} blocked by type conflicts · </span>}
                      {sortToBase && 'sorted'}
                      {r.filled.length === 0 && r.removed.length === 0 && r.blocked.length === 0 && !sortToBase && 'unchanged'}
                    </span>
                    <span className="ml-auto flex gap-1">
                      <Button variant="outline" size="xs" onClick={() => copyText(r.text, `${lang}.json copied`)} aria-label={`Copy fixed ${lang}.json`}>
                        Copy
                      </Button>
                      <Button variant="outline" size="xs" onClick={() => downloadFile(r.text, `${lang}.json`, 'application/json;charset=utf-8')} aria-label={`Download fixed ${lang}.json`}>
                        <Download /> Download
                      </Button>
                    </span>
                    <details className="basis-full">
                      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                        Show {lang}.json{r.filled.length > 0 ? ` (${r.filled.length} added ${r.filled.length === 1 ? 'key' : 'keys'} highlighted)` : ''}
                      </summary>
                      <pre className="mt-1 max-h-72 overflow-auto rounded-md border bg-muted/30 py-2 font-mono text-[12px] leading-5" aria-label={`Fixed ${lang}.json`} tabIndex={0}>
                        {fixedLines(r.text, r.filled).map((l, n) => (
                          <div key={n} className={cn('px-3 whitespace-pre', l.added && 'bg-green-500/15 text-green-700 dark:text-green-300')}>
                            {l.line || ' '}
                          </div>
                        ))}
                      </pre>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </>
  );
}
