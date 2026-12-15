import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Add a header and footer to a PDF',
  lede: 'Put a line of text at the top and the bottom of every page, with page numbers if you want them. The text is written into the page, and the file never leaves your device.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'Read on your device, never uploaded.' },
    { title: 'Type the lines', body: 'A header, a footer, or both, at the size you pick. The same line goes on every page of the file you save.' },
    { title: 'Save the PDF', body: 'The text is added to every page in the margin, and the file is saved with "-headers" added to its name.' },
  ],
  faq: [
    { q: 'How do I add page numbers to a PDF?', a: 'Tick Page numbers and leave the footer empty if you want nothing else. Every page gets "Page 3 of 12" in the footer, centred.' },
    { q: 'Can I put different text on each page?', a: 'The same line goes on every page, with the page number filled in where you write {page}. Different text per page is not part of this tool.' },
    { q: 'Does the header overlap the content?', a: 'It sits in the margin you choose, measured from the paper edge. If the document already prints right up to the edge, pick a wider margin and check a page before sending it on.' },
    { q: 'Is the text selectable afterwards?', a: 'Yes. Unlike compressing, this writes real text into the page, so the header and footer can be selected and searched.' },
    { q: 'Is my file uploaded?', a: 'No. The pages are changed inside the tab.' },
  ],
  example: {
    intro: 'The three-page sample with a footer and page numbers.',
    inputLabel: 'the text',
    input: 'Footer "Draft of {page} of {pages}" · page numbers on',
    outputLabel: 'sample-headers.pdf',
    output: 'Three pages, each with "Draft of 1 of 3 · Page 1 of 3" centred at the bottom',
    note: 'Load example builds the sample PDF so you can see the placement without a document.',
  },
  mistakes: [
    { title: 'Typing the page number by hand', body: 'It would be the same on every page. Write {page} instead and it fills itself in.' },
    { title: 'A margin that lands on the text', body: 'A document with almost no margin needs a wider setting, or the header sits on top of the first line.' },
    { title: 'Expecting the original to change', body: 'The tool saves a new file with "-headers" added. The file you dropped is untouched.' },
  ],
  sources: [
    { title: 'pdf-lib', url: 'https://pdf-lib.js.org/', about: 'writing text into the pages of a PDF' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'page coordinates, measured in points from the bottom left' },
  ],
  related: ['add-page-numbers', 'watermark-pdf', 'sign-pdf'],
};

export default content;
