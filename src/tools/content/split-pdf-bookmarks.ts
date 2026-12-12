import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Split a PDF at its bookmarks',
  lede: 'Cut a book into its chapters: every bookmark starts a new file, running to the page before the next one, named after the chapter. Done on your device.',
  steps: [
    { title: 'Drop the book', body: 'The bookmarks are read from the file on your device, top level only.' },
    { title: 'Check the sections', body: 'Each bookmark is listed with the pages it covers, so you can see the split before anything is saved.' },
    { title: 'Save the files', body: 'One file per chapter, named after the bookmark, such as "book-Chapter-1-4-8.pdf".' },
  ],
  faq: [
    { q: 'What counts as a bookmark?', a: 'The top-level entries in the PDF outline, the list a reader shows in its sidebar. Nested sub-bookmarks are ignored, so a chapter split stays at chapter level.' },
    { q: 'My PDF has no bookmarks. Why?', a: 'Plenty of PDFs are exported without an outline, especially scans. Without bookmarks there is nothing to split on; split by page ranges instead.' },
    { q: 'Does it change the pages?', a: 'No. Each section is copied page for page, so text, links and fields stay as they were.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'A book with three chapters.',
    inputLabel: 'the bookmarks',
    input: 'Introduction page 1, Chapter 1 page 4, Chapter 2 page 9',
    outputLabel: 'three files',
    output: 'book-Introduction-1-3.pdf, book-Chapter-1-4-8.pdf, book-Chapter-2-9-12.pdf',
    note: 'The built-in sample has no bookmarks, so the example above is what a real book produces.',
  },
  mistakes: [
    { title: 'Expecting sub-sections to split', body: 'Only top-level bookmarks start a file. A bookmark nested under a chapter stays with that chapter.' },
    { title: 'Splitting a scan', body: 'A scan usually has no outline at all. Split it by page ranges instead.' },
    { title: 'Wondering where the files went', body: 'Browsers save several downloads at once to the same folder, sometimes asking first. Allow multiple downloads for this site if it asks.' },
  ],
  sources: [
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'document outlines and destinations' },
    { title: 'pdf-lib', url: 'https://pdf-lib.js.org/', about: 'copying pages into separate documents' },
  ],
  related: ['split-pdf', 'extract-pages', 'pdf-page-counter'],
};

export default content;
