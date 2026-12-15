import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Organize PDF',
  lede: 'Reorder, turn, duplicate or delete pages of a PDF, then save it as a new file. Pages are copied as they are, so nothing is re-encoded, and it all runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Fix the pages', body: 'Each thumbnail is one page of the result. Move it up or down, turn it a quarter at a time, duplicate it, or delete it. Start over puts everything back.' },
    { title: 'Save the PDF', body: 'One click builds a new file with the pages in that order and turns, named after the original. The file you dropped is never changed.' },
  ],
  faq: [
    { q: 'How do I reorder pages in a PDF?', a: 'Drop the PDF and use the up and down arrows on a row. Each row is one page of the result, so moving a row moves that page in the saved file.' },
    { q: 'How do I delete a page or turn one?', a: 'The bin removes a page from the result; the two arrows turn it a quarter turn left or right. Both only change the new file, so the original on your disk stays as it was.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'Why do the rows not show a picture of each page?', a: 'Drawing a page needs a full PDF renderer, which is a much larger download than the page copier used here. The rows give the page it comes from, its size and its turn instead, and the saved file shows the result.' },
    { q: 'Does reorganizing reduce quality?', a: 'No. Pages are copied from the original into a new document, so text, images and fonts are the same bytes. Nothing is rendered or re-compressed; a turned page carries a rotation, it is not redrawn.' },
    { q: 'Can I save over the original file?', a: 'The download is a new file, so the original is untouched. Your browser decides where it lands; on most systems it goes to the Downloads folder with "-organized" added to the name.' },
  ],
  example: {
    intro: 'A 5-page file with page 2 deleted, page 1 turned and repeated.',
    inputLabel: 'the plan',
    input: '1 (turned 90°) · 1 · 3 · 4 · 5',
    outputLabel: 'report-organized.pdf',
    output: '5 pages: the first page twice, once upright and once turned, then the pages that were 3, 4 and 5',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Expecting the original to change', body: 'The tool downloads a new file. If you want to replace the original, save the download over it yourself.' },
    { title: 'Turning a page that is already turned', body: 'Turns add up: four right turns put a page back where it started. The row shows the total, so "turned 270°" is one turn left.' },
    { title: 'Deleting the wrong page', body: 'The number on the left is the page’s place in the result, and "Page 7" is where it comes from in the original. Check both before saving; Start over resets the plan.' },
    { title: 'Organizing a scanned file to search it', body: 'Reordering does not add text to a scan. A scanned page stays an image of words; it needs OCR, which this page does not do.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'how page trees and page rotation are defined',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that copies and turns pages in the browser' },
  ],
  related: ['split-pdf', 'merge-pdf', 'pdf-page-counter'],
};

export default content;
