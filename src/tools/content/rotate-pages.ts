import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Turn individual PDF pages',
  lede: 'A scanned page that came out sideways can be turned on its own, without touching the rest of the document. Quarter turns, any page, in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'The page count is read on your device.' },
    { title: 'Pick the pages', body: 'Click a page to select it, then turn it with the arrows in the toolbar. Select several to turn them together, or none to turn the whole file.' },
    { title: 'Save the copy', body: 'The pages are turned and saved with "-rotated" added. A page that was already turned adds to its angle rather than starting again.' },
  ],
  faq: [
    { q: 'How do I rotate one page of a PDF?', a: 'Drop the file, type that page number, choose 90 degrees clockwise, and save. The other pages keep their orientation.' },
    { q: 'Does turning change the page size?', a: 'No. The page keeps its dimensions and gains a rotation, which every reader applies when it draws the page.' },
    { q: 'Why does my page come out upside down?', a: 'The angle adds to what the page already had. If it had a quarter turn from the scanner, a quarter turn more makes it a half turn. Try the other direction.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'The three-page sample with page 2 turned.',
    inputLabel: 'the setting',
    input: 'Page 2, 90 degrees clockwise',
    outputLabel: 'sample-rotated.pdf',
    output: 'Page 2 on its side, pages 1 and 3 untouched',
    note: 'Load example builds the sample so you can try a single page.',
  },
  mistakes: [
    { title: 'Turning every page by mistake', body: 'An empty page list means all pages. Name the pages if only some are wrong.' },
    { title: 'Fighting a scanner that set the rotation', body: 'Some scanners record a rotation the reader applies. Adding a quarter turn to that doubles it.' },
    { title: 'Expecting the text to reflow', body: 'The page turns; the words stay where they are on it.' },
  ],
  sources: [
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'the page rotation entry a reader applies' },
    { title: 'pdf-lib', url: 'https://pdf-lib.js.org/', about: 'setting a page rotation' },
  ],
  related: ['rotate-pdf', 'crop-pdf', 'organize-pdf'],
};

export default content;
