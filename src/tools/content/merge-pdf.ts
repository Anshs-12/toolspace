import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Merge PDF',
  lede: 'Drop your PDFs, put them in the order you want, and download one file. Pages are copied across as they are, so nothing is re-encoded or flattened, and the merge happens in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDFs', body: 'One file or many, up to 100 MB each. They are read on your device; nothing is uploaded.' },
    { title: 'Set the order', body: 'The list is the page order of the result: this document first, then the files under it. Move a file up or down, or remove it, then Merge.' },
    { title: 'Download the merged PDF', body: 'Merging replaces what is on screen with the joined file, and Download PDF saves it. The originals are left untouched.' },
  ],
  faq: [
    { q: 'Can I change the order the PDFs are joined in?', a: 'Yes. Drop the files, then drag the rows into the order you want; the list is the order the pages land in. Each row also has a remove button, so a file added by mistake comes back out without starting over.' },
    { q: 'How do I merge PDF files?', a: 'Drop them here in the order you want, then download. Pages are copied into a new document, so each file keeps its own page size and orientation.' },
    { q: 'Are my PDFs uploaded?', a: 'No. The files are read and joined inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is stored.' },
    { q: 'Does merging reduce quality?', a: 'No. Pages are copied as objects, so images, text and fonts are the same bytes they were. Merging does not render or re-compress anything.' },
    { q: 'Can I merge a password-protected PDF?', a: 'Not while it is locked. This tool refuses a file with a password rather than produce a broken result, and names the file so you know which one. Unlock it in your PDF reader first.' },
    { q: 'Is there a page or file limit?', a: 'No count limit. The practical limit is your device’s memory: files up to 100 MB each are accepted, and a very large set may take a few seconds and need the tab to itself.' },
    { q: 'What happens to bookmarks, links and forms?', a: 'Pages are copied with their content and annotations, but document-level bookmarks and the form definitions are not carried over. Text, images and page-level links are.' },
  ],
  example: {
    intro: 'Two files joined in the order they are listed.',
    inputLabel: 'the list',
    input: '1. first.pdf · 2 pages · A4\n2. second.pdf · 3 pages · A4',
    outputLabel: 'merged.pdf',
    output: '5 pages · pages 1 and 2 from first.pdf, pages 3 to 5 from second.pdf',
    note: 'The Load example button builds two sample PDFs in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Merging before checking the order', body: 'The list order is the page order. Put the cover first, then the body; the arrows move a file one place at a time.' },
    { title: 'Expecting bookmarks to survive', body: 'Document bookmarks and named destinations are not merged. If navigation matters, add it after merging in a PDF editor.' },
    { title: 'Merging a locked file', body: 'A PDF with a password cannot be read, so it is refused. Unlock it first, then merge.' },
    { title: 'One giant file for everything', body: 'Merging unrelated documents makes a file that is slow to open and hard to search. Merge what belongs together.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'how pages, page trees and document catalogues are structured',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that copies pages between documents in the browser' },
  ],
  related: ['pdf-page-counter', 'image-to-pdf'],
};

export default content;
