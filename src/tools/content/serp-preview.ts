import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'SERP snippet preview',
  lede: 'Type a title, URL and meta description and see roughly how they look as a search result, on desktop or mobile, in light or dark. The cut-off is measured in pixels, not characters, and you can paste a page\'s HTML to fill the fields. Runs in your browser; nothing is uploaded.',
  steps: [
    { title: 'Enter the title, URL and description', body: 'Type them in, or paste the HTML of a page and press Fill from HTML to read the title, meta description and canonical URL.' },
    { title: 'Pick a device', body: 'Desktop shows a single-line title and a two-line description. Mobile uses a narrower column that allows two title lines and three description lines.' },
    { title: 'Fix what is cut off', body: 'A warning tells you how wide the text is and how much fits. Shorten it until the warning goes away, then copy the text into your page.' },
  ],
  faq: [
    { q: 'What is the title length limit?', a: 'There is no fixed character limit. Search engines cut a title by its width in pixels, so a title with narrow letters fits more characters than one with wide letters. This tool measures the width, and shows about 600px as the desktop limit.' },
    { q: 'How long should a meta description be?', a: 'Often 120 to 160 characters fits, but it depends on the letters and the device. Search engines also often replace the description with text from the page.' },
    { q: 'Will Google show exactly this?', a: 'Not always. Google can rewrite the title and choose a different snippet to match the query, and the real layout changes over time. Treat the preview as a check for cut-off text, not a promise.' },
    { q: 'Does it fetch my page?', a: 'No. It cannot read a live page. Paste the HTML if you want the fields filled for you.' },
    { q: 'Where do the title and description go?', a: 'The title goes in the <title> tag and the description in <meta name="description"> in the head of the page. The meta tag generator on this site writes both.' },
  ],
  example: {
    intro: 'A title that fits and a description that is too long.',
    inputLabel: 'page',
    input: 'title: Anvil sizing guide: which weight fits which work | Acme Anvils\nurl: https://acme.example/guides/anvil-sizing\ndescription: Choosing an anvil weight comes down to the work you do. This guide compares 50, 100 and 150 pound anvils for farrier work, blacksmithing and bladesmithing, with a table of hammer weights, face sizes and prices.',
    outputLabel: 'result',
    output: 'On desktop the title fits on one line. The description needs more than two lines, so its end is replaced by an ellipsis, and a warning shows how wide it is and how much fits. On mobile the title wraps to two lines and the description is cut sooner.',
    note: 'Shorten the description and the warning goes away.',
  },
  mistakes: [
    { title: 'Counting characters instead of width', body: 'Ten wide letters take more room than ten narrow ones. Check the pixel width, not only the character count.' },
    { title: 'Putting the key words at the end', body: 'The end is what gets cut. Put the main words first and the brand name last.' },
    { title: 'Repeating the same title everywhere', body: 'Each page needs its own title and description, or the results look the same.' },
    { title: 'Trusting the preview as final', body: 'Search engines can show a different title or snippet. The preview only shows what your own text would look like.' },
  ],
  sources: [
    { title: 'Influence your title links in search results (Google Search Central)', url: 'https://developers.google.com/search/docs/appearance/title-link', about: 'how Google picks and rewrites titles' },
    { title: 'Control your snippets in search results (Google Search Central)', url: 'https://developers.google.com/search/docs/appearance/snippet', about: 'how Google builds the description snippet' },
  ],
  related: ['meta-tag-generator', 'sitemap-xml', 'robots-txt', 'slug-generator'],
};

export default content;
