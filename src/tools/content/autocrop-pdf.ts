import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Trim the white margins off a PDF',
  lede: 'Scans often carry wide white borders. This measures where the ink actually is on every page and sets the visible area to it, with a little breathing room.',
  steps: [
    { title: 'Drop the PDF', body: 'Read on your device; the original is never changed.' },
    { title: 'Trim', body: 'Each page is drawn and the box around its content is measured, then the page crop is set to that box plus 12 points of space.' },
    { title: 'Check the copy', body: 'The copy is saved with "-trimmed" added. Words and pictures are untouched; only the visible area changes, so the file size barely moves.' },
  ],
  faq: [
    { q: 'Does trimming make the file smaller?', a: 'Barely. The content is still there, hidden by the crop, so the bytes stay. This is about what shows on screen and on paper, not size.' },
    { q: 'Will it cut off a page number?', a: 'No. A page number is ink, so the box includes it. If a page has a single stray mark near the edge, the box stretches to it, which is why 12 points of padding is added.' },
    { q: 'What happens to a blank page?', a: 'It is left as it is. There is no ink to measure, so nothing sensible to crop to.' },
    { q: 'Is my file uploaded?', a: 'No. It is drawn and rewritten inside the tab.' },
  ],
  example: {
    intro: 'The three-page sample, which fills its pages.',
    inputLabel: 'the file',
    input: 'sample.pdf · 3 pages',
    outputLabel: 'sample-trimmed.pdf',
    output: 'The same pages, cropped to their content plus 12 points',
    note: 'Load example builds the sample so you can see the measurement run.',
  },
  mistakes: [
    { title: 'Expecting a smaller download', body: 'Cropping hides, it does not delete. Use compress or extract pages for size.' },
    { title: 'Cropping a page with a watermark at the edge', body: 'The watermark is ink, so the box grows to include it and nothing gets trimmed.' },
    { title: 'Assuming every page trims the same', body: 'Each page is measured on its own, so pages of different shapes each get their own crop.' },
  ],
  sources: [
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'the crop box and how a reader decides what to show' },
    { title: 'pdf.js, Mozilla', url: 'https://mozilla.github.io/pdf.js/', about: 'drawing a page so its ink can be measured' },
  ],
  related: ['crop-pdf', 'remove-blank-pages', 'compress-pdf'],
};

export default content;
