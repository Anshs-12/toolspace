/**
 * Build and check schema.org JSON-LD for the types Google documents as structured data.
 * Required and recommended fields follow Google Search Central's structured data pages.
 */

export type TypeId = 'Organization' | 'Article' | 'Product' | 'SoftwareApplication' | 'LocalBusiness' | 'BreadcrumbList';
export type Level = 'required' | 'recommended' | 'optional';

export interface Field {
  /** Dotted path in the JSON, such as author.name */
  path: string;
  label: string;
  level: Level;
  kind?: 'text' | 'long' | 'url' | 'date' | 'number';
  placeholder?: string;
}

export interface TypeSpec {
  id: TypeId;
  label: string;
  /** @type used for nested objects, by the first path segment. */
  objects: Record<string, string>;
  fields: Field[];
  /** Properties where at least one must be present, as a group of paths. */
  oneOf?: string[][];
}

export const TYPES: TypeSpec[] = [
  {
    id: 'Organization',
    label: 'Organization',
    objects: { address: 'PostalAddress', contactPoint: 'ContactPoint' },
    fields: [
      { path: 'name', label: 'Name', level: 'recommended', placeholder: 'Acme Anvils' },
      { path: 'url', label: 'Website URL', level: 'recommended', kind: 'url', placeholder: 'https://acme.example/' },
      { path: 'logo', label: 'Logo URL', level: 'recommended', kind: 'url', placeholder: 'https://acme.example/logo.png' },
      { path: 'description', label: 'Description', level: 'optional', kind: 'long' },
      { path: 'sameAs', label: 'Other profile URLs (one per line)', level: 'optional', kind: 'long', placeholder: 'https://www.linkedin.com/company/acme' },
      { path: 'email', label: 'Email', level: 'optional' },
      { path: 'telephone', label: 'Telephone', level: 'optional' },
      { path: 'address.streetAddress', label: 'Street address', level: 'optional' },
      { path: 'address.addressLocality', label: 'City', level: 'optional' },
      { path: 'address.addressRegion', label: 'Region', level: 'optional' },
      { path: 'address.postalCode', label: 'Postal code', level: 'optional' },
      { path: 'address.addressCountry', label: 'Country (2-letter code)', level: 'optional', placeholder: 'US' },
    ],
  },
  {
    id: 'Article',
    label: 'Article',
    objects: { author: 'Person', publisher: 'Organization' },
    fields: [
      { path: 'headline', label: 'Headline', level: 'recommended', placeholder: 'Anvil sizing guide' },
      { path: 'image', label: 'Image URL', level: 'recommended', kind: 'url' },
      { path: 'datePublished', label: 'Date published', level: 'recommended', kind: 'date', placeholder: '2026-12-01' },
      { path: 'dateModified', label: 'Date modified', level: 'recommended', kind: 'date' },
      { path: 'author.name', label: 'Author name', level: 'recommended' },
      { path: 'author.url', label: 'Author page URL', level: 'recommended', kind: 'url' },
      { path: 'description', label: 'Description', level: 'optional', kind: 'long' },
      { path: 'publisher.name', label: 'Publisher name', level: 'optional' },
    ],
  },
  {
    id: 'Product',
    label: 'Product',
    objects: { offers: 'Offer', brand: 'Brand', aggregateRating: 'AggregateRating' },
    fields: [
      { path: 'name', label: 'Name', level: 'required', placeholder: '100 lb forged anvil' },
      { path: 'image', label: 'Image URL', level: 'recommended', kind: 'url' },
      { path: 'description', label: 'Description', level: 'recommended', kind: 'long' },
      { path: 'sku', label: 'SKU', level: 'optional' },
      { path: 'brand.name', label: 'Brand', level: 'optional' },
      { path: 'offers.price', label: 'Price', level: 'recommended', kind: 'number', placeholder: '499.00' },
      { path: 'offers.priceCurrency', label: 'Currency (3-letter code)', level: 'recommended', placeholder: 'USD' },
      { path: 'offers.availability', label: 'Availability', level: 'recommended', placeholder: 'https://schema.org/InStock' },
      { path: 'offers.url', label: 'Offer URL', level: 'optional', kind: 'url' },
      { path: 'aggregateRating.ratingValue', label: 'Average rating', level: 'optional', kind: 'number' },
      { path: 'aggregateRating.reviewCount', label: 'Number of reviews', level: 'optional', kind: 'number' },
    ],
  },
  {
    id: 'SoftwareApplication',
    label: 'Software app',
    objects: { offers: 'Offer', aggregateRating: 'AggregateRating' },
    oneOf: [['aggregateRating', 'review']],
    fields: [
      { path: 'name', label: 'Name', level: 'required' },
      { path: 'offers.price', label: 'Price (0 if free)', level: 'required', kind: 'number', placeholder: '0' },
      { path: 'offers.priceCurrency', label: 'Currency (3-letter code)', level: 'recommended', placeholder: 'USD' },
      { path: 'applicationCategory', label: 'Category', level: 'recommended', placeholder: 'BusinessApplication' },
      { path: 'operatingSystem', label: 'Operating system', level: 'recommended', placeholder: 'Web' },
      { path: 'aggregateRating.ratingValue', label: 'Average rating', level: 'optional', kind: 'number' },
      { path: 'aggregateRating.ratingCount', label: 'Number of ratings', level: 'optional', kind: 'number' },
      { path: 'description', label: 'Description', level: 'optional', kind: 'long' },
      { path: 'url', label: 'URL', level: 'optional', kind: 'url' },
    ],
  },
  {
    id: 'LocalBusiness',
    label: 'Local business',
    objects: { address: 'PostalAddress', geo: 'GeoCoordinates' },
    oneOf: [['address']],
    fields: [
      { path: 'name', label: 'Name', level: 'required' },
      { path: 'address.streetAddress', label: 'Street address', level: 'recommended' },
      { path: 'address.addressLocality', label: 'City', level: 'recommended' },
      { path: 'address.addressRegion', label: 'Region', level: 'optional' },
      { path: 'address.postalCode', label: 'Postal code', level: 'optional' },
      { path: 'address.addressCountry', label: 'Country (2-letter code)', level: 'optional', placeholder: 'US' },
      { path: 'telephone', label: 'Telephone', level: 'recommended' },
      { path: 'url', label: 'URL', level: 'recommended', kind: 'url' },
      { path: 'priceRange', label: 'Price range', level: 'recommended', placeholder: '$$' },
      { path: 'image', label: 'Image URL', level: 'optional', kind: 'url' },
      { path: 'geo.latitude', label: 'Latitude', level: 'optional', kind: 'number' },
      { path: 'geo.longitude', label: 'Longitude', level: 'optional', kind: 'number' },
    ],
  },
  { id: 'BreadcrumbList', label: 'Breadcrumbs', objects: {}, fields: [] },
];

export interface Crumb {
  name: string;
  url: string;
}
export interface Values {
  fields: Record<string, string>;
  crumbs: Crumb[];
}
export const EMPTY: Values = { fields: {}, crumbs: [{ name: '', url: '' }] };

export const EXAMPLES: Record<TypeId, Values> = {
  Organization: { fields: { name: 'Acme Anvils', url: 'https://acme.example/', logo: 'https://acme.example/logo.png', sameAs: 'https://www.linkedin.com/company/acme-anvils', email: 'hello@acme.example' }, crumbs: EMPTY.crumbs },
  Article: { fields: { headline: 'Anvil sizing guide', image: 'https://acme.example/img/sizing.jpg', datePublished: '2026-12-01', dateModified: '2026-12-02', 'author.name': 'Sam Rivera', 'author.url': 'https://acme.example/about/sam' }, crumbs: EMPTY.crumbs },
  Product: { fields: { name: '100 lb forged anvil', image: 'https://acme.example/img/anvil-100.jpg', description: 'Forged steel anvil for farrier work.', 'offers.price': '499.00', 'offers.priceCurrency': 'USD', 'offers.availability': 'https://schema.org/InStock' }, crumbs: EMPTY.crumbs },
  SoftwareApplication: { fields: { name: 'Anvil Planner', 'offers.price': '0', 'offers.priceCurrency': 'USD', applicationCategory: 'BusinessApplication', operatingSystem: 'Web', 'aggregateRating.ratingValue': '4.6', 'aggregateRating.ratingCount': '120' }, crumbs: EMPTY.crumbs },
  LocalBusiness: { fields: { name: 'Acme Anvil Shop', 'address.streetAddress': '12 Forge Lane', 'address.addressLocality': 'Austin', 'address.addressRegion': 'TX', 'address.postalCode': '78701', 'address.addressCountry': 'US', telephone: '+1-512-555-0100', url: 'https://acme.example/shop', priceRange: '$$' }, crumbs: EMPTY.crumbs },
  BreadcrumbList: { fields: {}, crumbs: [{ name: 'Home', url: 'https://acme.example/' }, { name: 'Guides', url: 'https://acme.example/guides/' }, { name: 'Anvil sizing', url: '' }] },
};

type Json = string | number | Json[] | { [k: string]: Json };

const NUMERIC = /^-?\d+(\.\d+)?$/;

function setPath(obj: Record<string, Json>, path: string, value: Json, objects: Record<string, string>) {
  const parts = path.split('.');
  let cur = obj;
  parts.forEach((p, i) => {
    if (i === parts.length - 1) {
      cur[p] = value;
      return;
    }
    if (typeof cur[p] !== 'object' || Array.isArray(cur[p])) {
      const t = i === 0 ? objects[p] : undefined;
      cur[p] = t ? { '@type': t } : {};
    }
    cur = cur[p] as Record<string, Json>;
  });
}

/** The JSON-LD object for the values. Empty fields are left out. */
export function buildObject(spec: TypeSpec, v: Values): Record<string, Json> | null {
  const out: Record<string, Json> = { '@context': 'https://schema.org', '@type': spec.id };
  if (spec.id === 'BreadcrumbList') {
    const items = v.crumbs.filter((c) => c.name.trim());
    if (!items.length) return null;
    out.itemListElement = items.map((c, i) => {
      const li: Record<string, Json> = { '@type': 'ListItem', position: i + 1, name: c.name.trim() };
      if (c.url.trim()) li.item = c.url.trim();
      return li;
    });
    return out;
  }
  let any = false;
  for (const f of spec.fields) {
    const raw = (v.fields[f.path] ?? '').trim();
    if (!raw) continue;
    any = true;
    let val: Json = raw;
    if (f.kind === 'number' && NUMERIC.test(raw)) val = Number(raw);
    if (f.path === 'sameAs') {
      const list = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      val = list.length === 1 ? list[0] : list;
    }
    setPath(out, f.path, val, spec.objects);
  }
  return any ? out : null;
}

export function toJson(o: Record<string, Json> | null): string {
  return o ? JSON.stringify(o, null, 2) : '';
}

export function toScript(json: string): string {
  return json ? `<script type="application/ld+json">\n${json.replace(/</g, '\\u003c')}\n</script>` : '';
}

export interface Problem {
  level: 'error' | 'warn' | 'note';
  message: string;
}

const get = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((c, p) => (c && typeof c === 'object' ? (c as Record<string, unknown>)[p] : undefined), o);
const present = (x: unknown) => x !== undefined && x !== null && x !== '' && !(Array.isArray(x) && x.length === 0);

/** Nodes with an @type, from a single object, an array, or an @graph. */
export function nodes(data: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const walk = (d: unknown) => {
    if (Array.isArray(d)) d.forEach(walk);
    else if (d && typeof d === 'object') {
      const o = d as Record<string, unknown>;
      if ('@graph' in o) walk(o['@graph']);
      if ('@type' in o) out.push(o);
    }
  };
  walk(data);
  return out;
}

const typeOf = (n: Record<string, unknown>): string[] => ([] as unknown[]).concat(n['@type']).filter((t): t is string => typeof t === 'string');

/** Accepts bare JSON or a full <script type="application/ld+json"> block. */
export function extractJson(text: string): string {
  const m = text.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
  return (m ? m[1] : text).trim();
}

export interface Check {
  problems: Problem[];
  found: string[];
}

export function checkJsonLd(text: string): Check {
  const problems: Problem[] = [];
  const add = (level: Problem['level'], message: string) => problems.push({ level, message });
  const src = extractJson(text);
  if (!src) return { problems: [{ level: 'error', message: 'Nothing to check. Paste JSON-LD or a script block.' }], found: [] };
  let data: unknown;
  try {
    data = JSON.parse(src);
  } catch (e) {
    return { problems: [{ level: 'error', message: `Not valid JSON: ${(e as Error).message}` }], found: [] };
  }
  const ns = nodes(data);
  if (!ns.length) {
    add('error', 'No object with an @type found.');
    return { problems, found: [] };
  }
  const root = data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  const ctx = root ? root['@context'] : undefined;
  if (root && !/^https?:\/\/schema\.org\/?$/.test(String(ctx ?? ''))) add('warn', '@context should be "https://schema.org".');
  const found: string[] = [];
  for (const n of ns) {
    for (const t of typeOf(n)) {
      const spec = TYPES.find((s) => s.id === t || (t === 'Restaurant' && s.id === 'LocalBusiness') || (s.id === 'LocalBusiness' && /Store$|Business$/.test(t)));
      if (!spec) continue;
      found.push(t);
      if (spec.id === 'BreadcrumbList') {
        const items = get(n, 'itemListElement');
        const list = Array.isArray(items) ? items : items ? [items] : [];
        if (!list.length) add('error', `${t}: itemListElement is missing.`);
        list.forEach((li, i) => {
          if (!present(get(li, 'name'))) add('error', `${t} item ${i + 1}: name is missing.`);
          if (!present(get(li, 'position'))) add('error', `${t} item ${i + 1}: position is missing.`);
          if (!present(get(li, 'item')) && i < list.length - 1) add('error', `${t} item ${i + 1}: item (the page URL) is missing. Only the last item may leave it out.`);
        });
        if (list.length === 1) add('warn', `${t}: a trail usually has at least two items.`);
        continue;
      }
      for (const f of spec.fields) {
        if (f.level === 'optional') continue;
        if (present(get(n, f.path))) continue;
        if (f.path.startsWith('offers.') && !present(get(n, 'offers')) && spec.id === 'Product') continue;
        add(f.level === 'required' ? 'error' : 'warn', `${t}: ${f.path} is ${f.level === 'required' ? 'required' : 'recommended'} and missing.`);
      }
      for (const group of spec.oneOf ?? []) {
        if (!group.some((p) => present(get(n, p)))) add('error', `${t}: include one of ${group.join(' or ')}.`);
      }
      if (spec.id === 'Product' && !['offers', 'review', 'aggregateRating'].some((p) => present(get(n, p)))) add('warn', 'Product: Google shows price or review details when offers, review or aggregateRating is present.');
      const price = get(n, 'offers.price');
      if (present(price) && typeof price === 'string' && !NUMERIC.test(price)) add('error', `${t}: offers.price must be a number, not "${price}".`);
      for (const d of ['datePublished', 'dateModified']) {
        const dv = get(n, d);
        if (present(dv) && !/^\d{4}-\d{2}-\d{2}/.test(String(dv))) add('error', `${t}: ${d} should be an ISO 8601 date such as 2026-12-01.`);
      }
    }
  }
  if (!found.length) add('note', 'No type here is one this check knows (Organization, Article, Product, SoftwareApplication, LocalBusiness, BreadcrumbList). The JSON itself is valid.');
  add('note', 'This checks fields against Google\u2019s documentation. It does not run Google\u2019s Rich Results Test, and valid markup does not guarantee a rich result.');
  return { problems, found };
}
