import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'JSON-LD schema generator',
  lede: 'Fill in a short form and get schema.org JSON-LD for an organization, article, product, software app, local business or breadcrumb trail, ready to paste into a page. Or paste existing JSON-LD to check it for missing required and recommended fields. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Pick a type and fill the fields', body: 'Each field says whether Google lists it as required or recommended. Empty fields are left out of the output.' },
    { title: 'Copy the script tag', body: 'Choose JSON only, or the full script tag with type application/ld+json. Paste it into the head or body of the page it describes.' },
    { title: 'Check it', body: 'The check reads the JSON above or something you paste, including a whole script block or an @graph, and lists missing fields, a bad price or a bad date.' },
  ],
  faq: [
    { q: 'What is JSON-LD?', a: 'A way to describe a page to search engines as data, using the schema.org vocabulary, in a script tag that is not shown to visitors.' },
    { q: 'Will it give me rich results?', a: 'Not by itself. Valid markup makes a page eligible for some rich results, and search engines decide whether to show them. Mark up only what is visible on the page.' },
    { q: 'Why is there no FAQ type?', a: 'Google has stopped showing FAQ rich results, so adding that markup for Google no longer earns anything. The types here are ones Google still documents for search features.' },
    { q: 'Does this replace the Rich Results Test?', a: 'No. This checks fields against Google\'s documentation, in your browser. It does not fetch the page or run Google\'s tool, so use that too before you rely on a result.' },
    { q: 'Where does the script tag go?', a: 'Anywhere in the head or body of the page that the data describes. A page can hold several script tags, or one with an @graph.' },
  ],
  example: {
    intro: 'A product with a price.',
    inputLabel: 'form',
    input: 'type: Product\nname: 100 lb forged anvil\nprice: 499.00 USD\navailability: InStock',
    outputLabel: 'json-ld',
    output: '{\n  "@context": "https://schema.org",\n  "@type": "Product",\n  "name": "100 lb forged anvil",\n  "offers": {\n    "@type": "Offer",\n    "price": 499,\n    "priceCurrency": "USD",\n    "availability": "https://schema.org/InStock"\n  }\n}',
    note: 'The price is written as a number, as Google asks, and the offer is nested with its own type.',
  },
  mistakes: [
    { title: 'Marking up what is not on the page', body: 'Data that visitors cannot see on the page, such as a rating that is not shown, can lead to the markup being ignored.' },
    { title: 'A price with a currency symbol', body: 'Write 499.00 in the price and USD in the currency. A value like $499 is not a number.' },
    { title: 'Dates in a local format', body: 'Use ISO 8601, such as 2026-12-01, not 12/01/2026.' },
    { title: 'Pasting the output with a typo', body: 'A missing comma breaks the whole block. The check tells you if the JSON does not parse.' },
  ],
  sources: [
    { title: 'Intro to structured data (Google Search Central)', url: 'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data', about: 'what structured data is and how Google uses it' },
    { title: 'Structured data gallery (Google Search Central)', url: 'https://developers.google.com/search/docs/appearance/structured-data/search-gallery', about: 'which types have documented search features' },
    { title: 'schema.org', url: 'https://schema.org/', about: 'the vocabulary the types and properties come from' },
  ],
  related: ['meta-tag-generator', 'serp-preview', 'sitemap-xml', 'json-formatter'],
};

export default content;
