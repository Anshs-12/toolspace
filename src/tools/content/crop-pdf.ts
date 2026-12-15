import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Crop a PDF',
  lede: 'Trim a margin off every page: white space from a scan, a header you do not want, a wide border from a slide export. Type the amounts, watch the page that stays, and save. It all runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Type what comes off each edge', body: 'Amounts are in points, the unit a PDF uses: 28 points is about a centimetre, 72 is an inch. There is a box for each edge, and the same amounts come off every page. What is outside the crop is hidden rather than deleted, and the text stays text.' },
    { title: 'Save the PDF', body: 'One click builds a new file named after the original with "-cropped" added. Every page gets the same crop, so a document stays even.' },
  ],
  faq: [
    { q: 'How do I remove the white margins from a PDF?', a: 'Type the margin that is already there as the amount to cut: a typical white border is 20 to 30 points, and a scan often has 50 or more. If the border is different on every page, the Auto-crop PDF tool on this site measures the content on each page and cuts the white away to fit, which saves guessing.' },
    { q: 'How do I crop a PDF?', a: 'Drop the file, type how much comes off each edge, and save. The crop is set on every page, so the file opens trimmed in any reader, and the content outside the crop is still in the file if the crop is ever widened.' },
    { q: 'What is a point?', a: 'The unit PDF pages are measured in: 72 points to an inch, about 28.35 to a centimetre. A margin of 20 to 30 points is a typical white border; a scanned page often has 50 or more.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'Does cropping delete what is outside the crop?', a: 'No. The page keeps everything; the crop is a window onto it. That is what makes the change safe and reversible, and it also means a cropped file is not smaller. To remove the content for good, print the cropped pages to a new PDF in a full editor.' },
    { q: 'What happens to a page that is turned sideways?', a: 'The margins are taken off the page as you see it, not as it is stored, so the amount you type comes off the edge you are looking at. A landscape page in a portrait document is cropped the same way as the rest.' },
    { q: 'Can I crop each page differently?', a: 'Not here: one set of margins applies to every page, which is what a document with an even border needs. A page that needs a different crop has to be cropped on its own.' },
  ],
  example: {
    intro: 'A 5-page A4 file with a 28-point margin taken off every edge.',
    inputLabel: 'the margins',
    input: 'Top 28 · Right 28 · Bottom 28 · Left 28 points',
    outputLabel: 'report-cropped.pdf',
    output: '5 pages, each showing 539 × 786 points of the original 595 × 842, so about a centimetre off every side',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Typing millimetres into a points box', body: 'The boxes take points: 10 means 10 points, about 3.5 mm, not a centimetre. Multiply millimetres by 2.83 to get points.' },
    { title: 'Cropping a scan that is already straight', body: 'A scan usually needs its white border taken off, not the text. Start with 20 to 30 points and check the saved page before going further.' },
    { title: 'Expecting a smaller file', body: 'Cropping sets a window on the page and keeps the content behind it, so the file is the same size or a little larger. Compress the file if the size is the problem.' },
    { title: 'Expecting the original to change', body: 'The tool downloads a new file with "-cropped" added to the name. Save it over the original yourself if that is what you want.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'the media box, the crop box and page rotation, which decide what a reader shows',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that sets each page crop box' },
  ],
  related: ['add-page-numbers', 'watermark-pdf', 'delete-pdf-pages'],
};

export default content;
