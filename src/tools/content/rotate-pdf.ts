import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Rotate PDF',
  lede: 'Turn pages of a PDF a quarter turn left or right, or upside down, and save a new file. Pages are copied as they are, so nothing is re-encoded, and it runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Pick the turn', body: 'Left or right for a quarter turn, upside down for half. Leave the pages box empty to turn every page, or list the ones to turn, like 2-4, 7.' },
    { title: 'Save the PDF', body: 'One click builds a new file named after the original with the turns applied. The file you dropped is never changed.' },
  ],
  faq: [
    { q: 'How do I rotate a PDF and save it?', a: 'Drop the file, pick Left, Right or Upside down, then Save PDF. The download carries the turns; the original on your disk stays as it was.' },
    { q: 'Can I rotate only some pages?', a: 'Yes. Type the pages in the box, like 2-4, 7, and only those turn. Leave it empty and every page turns the same way, which is what a sideways scan usually needs.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'Does rotating reduce quality?', a: 'No. A turn is a rotation written onto the page, not a redraw: the text, images and fonts are the same bytes. A viewer that honours page rotation shows the page turned.' },
    { q: 'Why does the page still look the same in one viewer?', a: 'Almost every viewer honours page rotation, but a very old tool may ignore it. If a program must see turned pixels, the page has to be rendered again, which this tool does not do.' },
    { q: 'What if I turn a page twice?', a: 'Each save writes the total turn, so saving twice turns the page twice. Undo it by turning it back the other way and saving again from the original file.' },
  ],
  example: {
    intro: 'A sideways scan: every page turned a quarter turn to the right.',
    inputLabel: 'the turn',
    input: 'Right · every page',
    outputLabel: 'scan-rotated.pdf',
    output: 'the same pages, each with a 90° rotation written onto it',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Turning the whole file for one bad page', body: 'List the page in the box instead, like 7, so the pages that were already upright stay upright.' },
    { title: 'Expecting the original to change', body: 'The tool downloads a new file with "-rotated" added to the name. Save it over the original yourself if that is what you want.' },
    { title: 'Turning a page that is already turned', body: 'Turns are written, not toggled: turning right twice gives 180°, not back to upright. Start again from the original to undo.' },
    { title: 'Rotating to fix a scan that is the wrong shape', body: 'A turn changes which way up the page is, not the paper size. A photo of a receipt on an A4 page keeps the white space; crop it, then rotate.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'the /Rotate entry, which is what a turned page records',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that sets page rotation in the browser' },
  ],
  related: ['organize-pdf', 'split-pdf', 'merge-pdf'],
};

export default content;
