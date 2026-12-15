import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Delete PDF pages',
  lede: 'Remove pages from a PDF, or keep only the ones you want, and save a new file. Pages are copied as they are, so nothing is re-encoded, and it all runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Pick the pages', body: 'Click the pages you want gone; click again to put one back. The download leaves them out and keeps everything else.' },
    { title: 'Save the PDF', body: 'One click builds a new file named after the original with "-edited" added. The file you dropped is never changed.' },
  ],
  faq: [
    { q: 'How do I delete pages from a PDF?', a: 'Drop the file, type the pages to remove, like 2, 5-7, and save. The download has those pages gone and every other page exactly as it was.' },
    { q: 'Can I keep only a few pages instead?', a: 'Yes. Switch to Keep only these pages and list the ones to keep; everything else is dropped. That is quicker than listing a long run of pages to delete.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'What happens to page numbers and links?', a: 'Page content and annotations are copied as they are, but links and bookmarks that point at a page you removed stop working, and printed page numbers in the text are not renumbered. Anything that must stay correct needs editing in a full PDF editor.' },
    { q: 'Does deleting pages make the file smaller?', a: 'Usually a little, because the removed pages are no longer there, but resources shared with the pages that remain are kept. Removing pages is not a way to shrink a large scan; compress it instead.' },
    { q: 'What if I delete every page?', a: 'The tool refuses: a PDF needs at least one page, so the Save button stays off and the line under the box says so. Adjust the list until at least one page is left.' },
  ],
  example: {
    intro: 'A 5-page file with the second page removed.',
    inputLabel: 'the pages',
    input: 'Delete these pages: 2',
    outputLabel: 'report-edited.pdf',
    output: '4 pages: the pages that were 1, 3, 4 and 5, in that order',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Deleting the wrong page', body: 'The page numbers are the ones your reader shows, counted from the first page of the file, not the numbers printed on the paper. Check the count line before saving.' },
    { title: 'Expecting the original to change', body: 'The tool downloads a new file with "-edited" added to the name. Save it over the original yourself if that is what you want.' },
    { title: 'Leaving broken links behind', body: 'A link or bookmark pointing at a deleted page cannot follow it. If the file has a table of contents, check it after saving.' },
    { title: 'Removing pages to hide something', body: 'Deleted pages are gone from the new file, but the original is untouched on your disk. If the point is that a page must not exist, the original file is what matters.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'how pages are listed in the page tree, which is what deleting a page edits',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that copies the pages that stay into a new document' },
  ],
  related: ['organize-pdf', 'split-pdf', 'merge-pdf'],
};

export default content;
