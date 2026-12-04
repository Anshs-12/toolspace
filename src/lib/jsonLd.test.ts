import { describe, expect, it } from 'vitest';
import { buildObject, checkJsonLd, EMPTY, EXAMPLES, extractJson, nodes, toJson, toScript, TYPES, type TypeId } from './jsonLd';

const spec = (id: TypeId) => TYPES.find((t) => t.id === id)!;

describe('buildObject', () => {
  it('nests dotted paths with their @type and turns numbers into numbers', () => {
    const o = buildObject(spec('Product'), EXAMPLES.Product);
    expect(o).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: '100 lb forged anvil',
      image: 'https://acme.example/img/anvil-100.jpg',
      description: 'Forged steel anvil for farrier work.',
      offers: { '@type': 'Offer', price: 499, priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    });
  });
  it('returns null for an empty form and skips blank fields', () => {
    expect(buildObject(spec('Article'), EMPTY)).toBeNull();
    expect(toJson(null)).toBe('');
    expect(buildObject(spec('Article'), { fields: { headline: ' x ', image: '  ' }, crumbs: [] })).toEqual({ '@context': 'https://schema.org', '@type': 'Article', headline: 'x' });
  });
  it('builds breadcrumbs with positions and no item on the last when blank', () => {
    const o = buildObject(spec('BreadcrumbList'), EXAMPLES.BreadcrumbList) as { itemListElement: { position: number; item?: string }[] };
    expect(o.itemListElement.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(o.itemListElement[2].item).toBeUndefined();
  });
  it('makes sameAs a list when there are several urls', () => {
    const o = buildObject(spec('Organization'), { fields: { name: 'A', sameAs: 'https://a.com\nhttps://b.com' }, crumbs: [] });
    expect(o?.sameAs).toEqual(['https://a.com', 'https://b.com']);
  });
  it('wraps in a script tag and escapes <', () => {
    expect(toScript('{"a":"</script>"}')).toBe('<script type="application/ld+json">\n{"a":"\\u003c/script>"}\n</script>');
    expect(toScript('')).toBe('');
  });
});

describe('checkJsonLd', () => {
  it('passes every example it builds without errors or warnings', () => {
    for (const t of TYPES) {
      const j = toJson(buildObject(t, EXAMPLES[t.id]));
      const c = checkJsonLd(j);
      expect(c.problems.filter((p) => p.level !== 'note'), t.id).toEqual([]);
      expect(c.found).toEqual([t.id]);
    }
  });
  it('reads a script block and an @graph', () => {
    const j = '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"A"},{"@type":"Article","headline":"h"}]}</script>';
    expect(extractJson(j).startsWith('{')).toBe(true);
    expect(nodes(JSON.parse(extractJson(j)))).toHaveLength(2);
    expect(checkJsonLd(j).found).toEqual(['Organization', 'Article']);
  });
  it('reports invalid JSON, a missing type and an empty input', () => {
    expect(checkJsonLd('{oops').problems[0].message).toMatch(/Not valid JSON/);
    expect(checkJsonLd('{"a":1}').problems[0].message).toMatch(/No object with an @type/);
    expect(checkJsonLd('').problems[0].level).toBe('error');
  });
  it('flags missing required and recommended fields, a bad price and a bad date', () => {
    const c = checkJsonLd('{"@context":"http://x.com","@type":"SoftwareApplication","offers":{"price":"free"},"datePublished":"yesterday"}');
    const m = c.problems.map((p) => p.message).join('\n');
    expect(m).toMatch(/@context should be/);
    expect(m).toMatch(/name is required/);
    expect(m).toMatch(/offers.price must be a number/);
    expect(m).toMatch(/include one of aggregateRating or review/);
    expect(m).toMatch(/datePublished should be an ISO/);
  });
  it('checks breadcrumb items', () => {
    const m = checkJsonLd('{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","name":"Home"},{"@type":"ListItem","position":2,"name":"Last"}]}').problems.map((p) => p.message).join('\n');
    expect(m).toMatch(/item 1: position is missing/);
    expect(m).toMatch(/item 1: item \(the page URL\) is missing/);
    expect(m).not.toMatch(/item 2: item/);
  });
});
