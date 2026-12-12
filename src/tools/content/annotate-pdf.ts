import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Write text on a PDF page',
  lede: 'Stamp a word, a note or a reference number anywhere on a page: pick the spot as a share of the page, choose the size and colour, and save. Nothing is uploaded.',
  steps: [
    { title: 'Drop the PDF', body: 'The page count is read on your device.' },
    { title: 'Place the text', body: 'Type it, then set how far across and how far down the page it starts, as percentages. A white box behind it covers what was underneath.' },
    { title: 'Save the copy', body: 'The text is written into the page as real text, so it can be selected and searched afterwards.' },
  ],
  faq: [
    { q: 'How do I add text to a PDF?', a: 'Drop the file, type the text, set where it goes as a percentage from the left and the top, then save. The text is drawn onto that page.' },
    { q: 'Will the text be searchable?', a: 'Yes. It is written with a real font into the page, not drawn as a picture, so a reader can select it and search can find it.' },
    { q: 'What is the white box for?', a: 'It covers what was underneath, which is what a stamp over an address or a price needs. Without it, the text sits on top of the existing print.' },
    { q: 'Can I add text to every page?', a: 'This tool writes on one page. For a line on every page, the header and footer tool does that, with page numbers if you want them.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'A two-page sample with PAID stamped on page 1.',
    inputLabel: 'the setting',
    input: 'Page 1 · 10% from the left · 90% down · 14 pt',
    outputLabel: 'sample-marked.pdf',
    output: 'Page 1 carrying PAID near the bottom left, with the other page unchanged',
    note: 'Load example builds the sample in the browser so you can try the placement.',
  },
  mistakes: [
    { title: 'Measuring from the bottom', body: 'The numbers are percentages from the top left, so a bigger number moves the text further down the page.' },
    { title: 'Text that runs off the edge', body: 'A long line starting near the right edge continues past it. Start further left or use a smaller size.' },
    { title: 'Expecting an editable text box', body: 'The text becomes part of the page. It can be selected, but it is not a box someone can click and retype.' },
  ],
  sources: [
    { title: 'pdf-lib, drawing text', url: 'https://pdf-lib.js.org/', about: 'writing text and rectangles into a page' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'page coordinates, measured in points from the bottom left' },
  ],
  related: ['header-footer-pdf', 'image-watermark', 'sign-pdf'],
};

export default content;
