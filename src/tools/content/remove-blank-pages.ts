import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Remove blank pages from a PDF',
  lede: 'Find the empty pages in a scan or an export and save a copy without them. Every page is drawn and checked on your device, and the original is never changed.',
  steps: [
    { title: 'Drop the PDF', body: 'The page count is read on your device.' },
    { title: 'Find the blank pages', body: 'Each page is drawn small and measured for ink. A page with almost nothing on it is treated as blank.' },
    { title: 'Save without them', body: 'The tool lists the pages it would drop and saves a copy with "-no-blanks" added, keeping the rest in order.' },
  ],
  faq: [
    { q: 'How does it decide a page is blank?', a: 'The page is drawn and the share of dark pixels is measured. Below about a tenth of one per cent of the page, it counts as blank. A page with a header, a page number or a stamp is not blank.' },
    { q: 'Will it remove a nearly empty page I want?', a: 'It shows the list before saving, so you can see what it found. Nothing is saved until you press the button, and the original file is untouched.' },
    { q: 'Does it change the pages it keeps?', a: 'No. They are copied as they are, so text stays selectable and links and fields survive.' },
    { q: 'Is my file uploaded?', a: 'No. It is drawn and rewritten inside the tab.' },
  ],
  example: {
    intro: 'The three-page sample, which has no blank pages.',
    inputLabel: 'the file',
    input: 'sample.pdf · 3 pages',
    outputLabel: 'sample-no-blanks.pdf',
    output: 'The same pages, with any blank ones dropped',
    note: 'Load example builds the sample so you can see the check run. A scan with blank sides is the real use.',
  },
  mistakes: [
    { title: 'Dropping a page that is only white in the middle', body: 'A page with a single line of print is not blank and stays. Only pages with almost no ink at all go.' },
    { title: 'Expecting a smaller file', body: 'Removing pages does shrink the copy, but the pages that remain keep their full weight.' },
    { title: 'Using it to remove a page you dislike', body: 'This only finds empty pages. To drop a specific page, use delete pages.' },
  ],
  sources: [
    { title: 'pdf.js, Mozilla', url: 'https://mozilla.github.io/pdf.js/', about: 'drawing a page so its pixels can be checked' },
    { title: 'pdf-lib', url: 'https://pdf-lib.js.org/', about: 'copying the pages that stay into a new document' },
  ],
  related: ['delete-pdf-pages', 'autocrop-pdf', 'compress-pdf'],
};

export default content;
