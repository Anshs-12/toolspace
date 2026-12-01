import { describe, expect, it } from 'vitest';
import { hasPlaceholders, renderPreview } from './icuPreview';

describe('renderPreview', () => {
  it('substitutes i18next-style and simple placeholders with sample values', () => {
    expect(renderPreview('Hi {{name}}!', 'en')).toBe('Hi Sam!');
    expect(renderPreview('Hello {name}', 'en')).toBe('Hello Sam');
    expect(renderPreview('{count} items', 'en')).toBe('2 items');
    expect(renderPreview('{count} items', 'en', { count: 5 })).toBe('5 items');
  });

  it('uses Intl.PluralRules categories for the message language', () => {
    const msg = '{count, plural, one {# item} other {# items}}';
    expect(renderPreview(msg, 'en', { count: 1 })).toBe('1 item');
    expect(renderPreview(msg, 'en', { count: 2 })).toBe('2 items');
    expect(renderPreview(msg, 'de', { count: 1 })).toBe('1 item');
    expect(renderPreview(msg, 'de', { count: 2 })).toBe('2 items');
    // Polish: 2-4 are "few"
    const pl = '{count, plural, one {# plik} few {# pliki} many {# plikow} other {# pliku}}';
    expect(renderPreview(pl, 'pl', { count: 1 })).toBe('1 plik');
    expect(renderPreview(pl, 'pl', { count: 3 })).toBe('3 pliki');
    expect(renderPreview(pl, 'pl', { count: 5 })).toBe('5 plikow');
  });

  it('prefers an exact =N branch over the plural category', () => {
    const msg = '{count, plural, =0 {No items} other {# items}}';
    expect(renderPreview(msg, 'en', { count: 0 })).toBe('No items');
    expect(renderPreview(msg, 'en', { count: 3 })).toBe('3 items');
  });

  it('falls back to other for select and resolves ordinals', () => {
    expect(renderPreview('{g, select, male {He} female {She} other {They}}', 'en')).toBe('They');
    const ord = '{pos, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}';
    expect(renderPreview(ord, 'en', { count: 2 })).toBe('2nd');
    expect(renderPreview(ord, 'en', { count: 3 })).toBe('3rd');
    expect(renderPreview(ord, 'en', { count: 7 })).toBe('7th');
  });

  it('renders nested placeholders inside plural branches', () => {
    const msg = '{count, plural, one {{{name}} has # item} other {{{name}} has # items}}';
    expect(renderPreview(msg, 'en', { count: 2 })).toBe('Sam has 2 items');
  });

  it('leaves unknown argument formats and unbalanced braces as written', () => {
    expect(renderPreview('{count, number} items', 'en')).toBe('{count, number} items');
    expect(renderPreview('open { brace', 'en')).toBe('open { brace');
  });

  it('marks placeholders with no sample value', () => {
    expect(renderPreview('Hi {firstName}', 'en')).toBe('Hi [firstName]');
  });
});

describe('hasPlaceholders', () => {
  it('detects both brace styles and plain text', () => {
    expect(hasPlaceholders('Hi {{name}}')).toBe(true);
    expect(hasPlaceholders('{count} items')).toBe(true);
    expect(hasPlaceholders('plain text')).toBe(false);
  });
});
