import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'llms.txt generator',
  lede: 'Build an llms.txt file from a form: the name of your site, a short summary, and sections of links to the pages you want AI agents to read. Or paste an existing file to check it against the format. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Name the site and summarize it', body: 'The H1 is the only required part. A blockquote summary under it gives agents the key facts before they read anything else.' },
    { title: 'Add sections of links', body: 'Each H2 section holds a list of links as a name in square brackets followed by the url in round brackets, with an optional note after a colon. A section called Optional marks links that can be skipped when context is short.' },
    { title: 'Check it and copy the file', body: 'The check flags a missing H1 or summary, http links, repeated URLs and list items that are not links. Download llms.txt and put it at the root of your site, at /llms.txt.' },
  ],
  faq: [
    { q: 'What is llms.txt?', a: 'A markdown file, proposed at llmstxt.org, that gives AI agents a short guide to a site: what it is, and links to the pages that matter, ideally as clean markdown.' },
    { q: 'Is llms.txt a web standard?', a: 'No. It is a proposal. Sites publish it and some tools read it, but whether a given agent or search engine uses it is up to that service.' },
    { q: 'What goes in the file, and in what order?', a: 'An H1 with the name (required), a blockquote summary, an optional Base URL line, optional details with no H1 or H2 headings, then H2 sections that each hold a list of links, each a name followed by a url.' },
    { q: 'Where does the file go?', a: 'At /llms.txt in the root of the site. The proposal also allows one at a subpath, such as /docs/llms.txt, which covers the pages under that path.' },
    { q: 'How is it different from robots.txt and a sitemap?', a: 'robots.txt tells crawlers what they may fetch, and a sitemap lists pages for search engines. llms.txt is a curated overview for agents that need to find the right page on demand, and it can link to pages on other sites.' },
  ],
  example: {
    intro: 'A small shop with two guides and one optional page.',
    inputLabel: 'form',
    input: 'name: Acme Anvils\nsummary: Acme Anvils sells forged steel anvils and farrier tools, with free returns for 30 days.\ndetails: Prices are in US dollars. Shipping times are on the shipping page.\nDocs: Sizing guide, Care and use\nOptional: Company history',
    outputLabel: 'llms.txt',
    output: '# Acme Anvils\n\n> Acme Anvils sells forged steel anvils and farrier tools, with free returns for 30 days.\n\nPrices are in US dollars. Shipping times are on the shipping page.\n\n## Docs\n\n- [Sizing guide](https://acme.example/sizing): which anvil weight fits which work\n- [Care and use](https://acme.example/care): seasoning, storage and rust prevention\n\n## Optional\n\n- [Company history](https://acme.example/history)\n',
    note: 'The check finds no errors or warnings. It adds one note: the links do not end in .md or .txt, which is allowed, but markdown versions are easier for agents to read.',
  },
  mistakes: [
    { title: 'Linking only to heavy HTML pages', body: 'Links to markdown versions of your pages are easier for agents to read than pages full of navigation and scripts.' },
    { title: 'Putting H1 or H2 headings in the details', body: 'H1 and H2 are reserved: H1 for the name, H2 for the sections of links. Use H3 or lower inside the details.' },
    { title: 'Listing everything', body: 'The file is meant to stay small. Pick the pages an agent needs first, and put the rest under an Optional section.' },
    { title: 'Relative links with no base', body: 'A relative link resolves against the URL the file is served from. Add a Base URL line or use full URLs if you want something else.' },
  ],
  sources: [
    { title: 'The /llms.txt file (llmstxt.org)', url: 'https://llmstxt.org/', about: 'the proposed format this tool builds and checks' },
  ],
  related: ['robots-txt', 'meta-tag-generator', 'slug-generator', 'url-encoder'],
};

export default content;
