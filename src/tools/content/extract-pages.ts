import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Extract pages from a PDF',
  lede: 'Copy the pages you want into a PDF of their own, in the order you list them. The pages are copied, not redrawn, so text stays selectable and the file stays on your device.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'The page count is read on your device.' },
    { title: 'Pick the pages', body: 'Click the pages you want to keep; click again to drop one. They are saved in page order, whatever order you clicked them in.' },
    { title: 'Save the copy', body: 'The new file is named after the original with "-pages" added, and the original is untouched.' },
  ],
  faq: [
    { q: 'How do I pull pages out of a PDF?', a: 'Drop the file, list the pages you want, and save. You get a new PDF holding exactly those pages, in the order you listed.' },
    { q: 'Can I reorder the pages while doing it?', a: 'Yes. The order you type is the order in the new file, so 5, 1, 3 gives those three pages in that order.' },
    { q: 'Does the original change?', a: 'No. Nothing is removed from it. To delete pages from a copy instead, use the delete pages tool.' },
    { q: 'Does it keep links and text?', a: 'The pages are copied as they are, so text stays selectable. Links that point inside the original document can break when their target page is not in the new file.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'A four-page sample, keeping pages 2 and 4.',
    inputLabel: 'the pages',
    input: '2, 4',
    outputLabel: 'sample-pages.pdf',
    output: 'A two-page PDF: the old page 2 first, then the old page 4',
    note: 'Load example builds the sample in the browser so you can try the page list.',
  },
  mistakes: [
    { title: 'Typing a range backwards', body: '4-2 is not a range. List the pages you want, in the order you want them.' },
    { title: 'Expecting the file to be smaller', body: 'Only the pages you keep are in the new file, so it is usually smaller, but a single heavy page can still be large.' },
    { title: 'Losing a bookmark', body: 'Bookmarks that pointed at pages you left behind no longer have a target. The pages themselves are unaffected.' },
  ],
  sources: [
    { title: 'pdf-lib, copying pages', url: 'https://pdf-lib.js.org/', about: 'copying pages between documents' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'how a PDF holds its pages' },
  ],
  related: ['delete-pdf-pages', 'split-pdf', 'organize-pdf'],
};

export default content;
