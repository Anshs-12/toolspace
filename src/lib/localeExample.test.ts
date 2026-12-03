import { describe, expect, it } from 'vitest';
import { EXAMPLE_FILES } from './localeExample';
import { analyzeLocales, loadLocale, type LocaleReport } from './localeSync';

describe('EXAMPLE_FILES', () => {
  const files = EXAMPLE_FILES.map((f) => loadLocale(f));
  const report = analyzeLocales(files, 'en') as LocaleReport;

  it('parses and shows every check the tool makes', () => {
    expect(files.every((f) => f.value)).toBe(true);
    const kinds = new Set(report.issues.map((i) => i.kind));
    for (const kind of ['missing', 'extra', 'empty', 'untranslated', 'placeholder', 'type', 'html', 'icu', 'length']) {
      expect(kinds.has(kind as never), kind).toBe(true);
    }
  });

  it('includes a duplicate key and no bare {count}', () => {
    expect(files.find((f) => f.lang === 'de')?.duplicateCount).toBe(1);
    expect(report.issues.some((i) => i.detail.includes('without a plural form'))).toBe(false);
  });
});
