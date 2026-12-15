import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Change the page size of a PDF',
  lede: 'Put every page on one paper size: A4, Letter, Legal, A3, A5 or a size you type. Each page is scaled to fit, centred, and keeps its own way round, so a mix of portrait and landscape pages still reads the way it did. It all runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Pick the paper', body: 'A4 for most of the world, Letter for the US. Margin leaves a border around the scaled page: 28 points is about a centimetre.' },
    { title: 'Save the PDF', body: 'One click builds a new file named after the original with "-resized" added. The text stays text, because the pages are scaled, not re-encoded.' },
  ],
  faq: [
    { q: 'How do I change a PDF to A4 or Letter?', a: 'Drop the file, pick the paper, and save. Every page comes out on that size, scaled to fit inside it and centred, with the text still selectable because nothing is turned into a picture.' },
    { q: 'Will the text stay sharp?', a: 'Yes. The scaling is written as a transform on the page, so text, vectors and images keep their own quality. Nothing is rasterised, and a page scaled up stays as sharp as the file allows.' },
    { q: 'What happens to landscape pages?', a: 'They stay landscape. Each page keeps its own way round: a landscape page is fitted to the sheet turned sideways, so a report with a few wide pages keeps them wide instead of forcing them upright.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'Does it crop anything?', a: 'No. Each page is scaled until it fits inside the new size, so nothing is cut off. A page with a different shape from the sheet gets a border on two sides rather than losing an edge. Use the crop tool if you want something cut away.' },
    { q: 'Why does my page have white space at the top and bottom?', a: 'The page keeps its proportions, so a page that is wider or taller than the sheet cannot fill it without being stretched. The gap is split evenly. Set the margin to 0 if you want the page as large as the sheet allows.' },
  ],
  example: {
    intro: 'A 5-page file of wide pages, put on A4 with no margin.',
    inputLabel: 'the settings',
    input: 'Page size: A4 · Margin: 0 pt',
    outputLabel: 'report-resized.pdf',
    output: '5 A4 pages, each on a sheet turned sideways to match the wide page, scaled to fill it as far as its shape allows',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Expecting a stretch to the exact shape', body: 'Pages keep their proportions, so a page of a different shape gets a border on two sides instead of being pulled out of shape. That is what keeps the text readable.' },
    { title: 'A margin bigger than half the page', body: 'The margin is taken off both sides. 28 points is a centimetre; 200 points is most of an A5 page, and the content would shrink to fit what is left.' },
    { title: 'Expecting a smaller file', body: 'Scaling a page does not re-encode its images, so the file stays about the same size. Compress the file if the size is the problem.' },
    { title: 'Expecting the original to change', body: 'The tool downloads a new file with "-resized" added to the name. Save it over the original yourself if that is what you want.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'the media box, page rotation and the transform that scales page content',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that scales each page and sets its new size' },
  ],
  related: ['crop-pdf', 'add-page-numbers', 'watermark-pdf'],
};

export default content;
