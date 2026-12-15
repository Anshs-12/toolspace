import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Split PDF',
  lede: 'Cut one PDF into several files, or pull pages out of it. Split by ranges, every N pages, or one file per page. Pages are copied as they are, so nothing is re-encoded, and it all happens in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Split where the parts end', body: 'Click the page each part should end on, and click it again to remove that split. Each part is saved on its own, in order.' },
    { title: 'Download the files', body: 'Each part is listed with its page range. Save them one at a time from that list.' },
  ],
  faq: [
    { q: 'How do I split a PDF into separate files?', a: 'Drop the PDF, pick Ranges and type the parts you want, like 1-3, 4-6. Each comma-separated part becomes its own file. Choose Single pages if you want a file per page with no typing.' },
    { q: 'How do I extract a few pages into one PDF?', a: 'Use Extract and list the pages, for example 2-4, 1. You get a single file with those pages in the order you typed, so you can also reorder while extracting.' },
    { q: 'Are my files uploaded to a server?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'Does splitting reduce quality?', a: 'No. Pages are copied from the original document into a new one, so text, images and fonts are the same bytes. Nothing is rendered or re-compressed, and page sizes and rotations are kept.' },
    { q: 'What happens with a page number the file does not have?', a: 'The split stops with a message naming the page count, so you get nothing broken. Page numbers start at 1 and a range like 7-4 is reported as backwards rather than silently swapped.' },
    { q: 'Can I split a password-protected PDF?', a: 'Not while it is locked. The tool refuses it and says so. Open it in a PDF reader, save an unlocked copy, then split that.' },
  ],
  example: {
    intro: 'One 5-page file split at the ranges typed.',
    inputLabel: 'the parts',
    input: '1-2, 3, 4-5',
    outputLabel: 'three files',
    output: 'report-1-2.pdf (2 pages) · report-3.pdf (1 page) · report-4-5.pdf (2 pages)',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Splitting to make a file smaller', body: 'Splitting spreads the pages over more files; the total size is about the same, sometimes slightly larger because each part carries its own copy of shared resources. Compress instead.' },
    { title: 'Expecting Extract to give one file per part', body: 'Extract always returns a single file. If you typed 1-2, 3 there, you get pages 1, 2 and 3 in one document; Ranges is the mode that makes two files.' },
    { title: 'Typing pages past the end', body: 'A range like 20-30 on a 10-page file stops the split with a message. Check the page count shown above the list first.' },
    { title: 'Downloading a hundred files at once', body: 'Browsers block a burst of downloads, so some parts may not save. Split in batches, or use Download all on a set of a few dozen.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'how pages and page trees are defined, which is what a split has to rebuild',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that copies pages into new documents in the browser' },
  ],
  related: ['merge-pdf', 'pdf-page-counter', 'image-to-pdf'],
};

export default content;
