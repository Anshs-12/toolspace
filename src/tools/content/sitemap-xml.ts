import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'XML sitemap generator',
  lede: 'Paste a list of URLs and get a valid sitemap.xml, with optional last-modified dates. Or paste an existing sitemap to check it against the protocol limits and field rules. It runs in your browser: your URLs are not uploaded and nothing is crawled.',
  steps: [
    { title: 'Paste your URLs', body: 'One absolute URL per line. Add a date after a URL (YYYY-MM-DD) if you want a lastmod for that page. Repeated URLs are dropped.' },
    { title: 'Choose the optional fields', body: 'Use the dates you typed, one date for every URL, or none. changefreq and priority are optional, and Google says it ignores both.' },
    { title: 'Check and download', body: 'The check reports errors and warnings. Download sitemap.xml, put it on the host it describes, and list it in robots.txt or submit it in Search Console.' },
  ],
  faq: [
    { q: 'Does this crawl my site?', a: 'No. You give it the URLs. It is made for small sites and for lists you already have, such as an export from a CMS, a database or a spreadsheet.' },
    { q: 'How many URLs can one sitemap hold?', a: 'At most 50,000 URLs and 50 MB uncompressed. Past that, the tool splits the list into several files, and you can build a sitemap index that points at them.' },
    { q: 'Do I need lastmod, changefreq and priority?', a: 'None of them is required. Google says it uses lastmod when it is consistently accurate, and ignores changefreq and priority. Leave them out if you cannot keep them true.' },
    { q: 'Where does the sitemap go?', a: 'Usually at /sitemap.xml on the same host as the URLs in it. You can also point to it with a Sitemap line in robots.txt, or submit it in Google Search Console.' },
    { q: 'Why does & turn into &amp;?', a: 'Sitemaps are XML, where a bare & is not allowed. The tool escapes it for you. The check flags an unescaped & in a pasted file.' },
  ],
  example: {
    intro: 'Four URLs, two with dates.',
    inputLabel: 'urls',
    input: 'https://example.com/\nhttps://example.com/pricing 2026-11-20\nhttps://example.com/blog/launch-notes 2026-12-01\nhttps://example.com/contact',
    outputLabel: 'sitemap.xml (first entry)',
    output: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://example.com/</loc>\n  </url>\n  ...\n</urlset>\n',
    note: 'The other entries follow the same shape, with a lastmod line for the two URLs that had a date.',
  },
  mistakes: [
    { title: 'Relative URLs', body: 'Every loc must be a full URL that starts with http:// or https://. A path like /pricing is not valid.' },
    { title: 'URLs from another host', body: 'A sitemap should list only URLs on the host that serves it. Other hosts need their own file or Search Console verification.' },
    { title: 'Wrong dates', body: 'A lastmod that changes on every build, or that is not a real date, teaches search engines to ignore it. Use the date the page content last changed.' },
    { title: 'Listing pages that redirect or are blocked', body: 'Keep the file to canonical pages that return 200 and are not blocked in robots.txt. This tool does not fetch pages, so check that separately.' },
  ],
  sources: [
    { title: 'sitemaps.org protocol', url: 'https://www.sitemaps.org/protocol.html', about: 'the format, tags and limits this tool follows' },
    { title: 'Build and submit a sitemap (Google Search Central)', url: 'https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap', about: 'how Google treats lastmod, changefreq and priority' },
  ],
  related: ['robots-txt', 'llms-txt', 'meta-tag-generator', 'slug-generator'],
};

export default content;
