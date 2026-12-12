import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Read the text out of a scanned PDF',
  lede: 'Turn a scan into words you can copy: each page is drawn and read on your device, and the text comes back as a file you can edit. Nothing is uploaded.',
  steps: [
    { title: 'Drop the scanned PDF', body: 'A scan or a photo of a page, as a PDF. The first run downloads the reader, about 6 MB, on this page only.' },
    { title: 'Read the text', body: 'Each page is drawn at 200 dpi and read by an OCR engine running in your browser. Choose a page range if you only need part of it.' },
    { title: 'Copy or save', body: 'The text is shown as it was read, with the page headings you asked for, and copies or saves as a .txt file.' },
  ],
  faq: [
    { q: 'What is OCR?', a: 'Optical character recognition: software looks at the shapes in a picture of text and works out which letters they are. It is how a scan becomes words you can select and search.' },
    { q: 'How accurate is it?', a: 'On a clean 300 dpi scan of ordinary print, close to perfect. On a phone photo at an angle, or faint print, it will guess. The status line shows how sure the reader was, and anything that matters should be checked.' },
    { q: 'Why is the first page slow?', a: 'The engine and its English data, about 6 MB, are downloaded the first time you use this page and then cached by the browser. Later pages are much quicker.' },
    { q: 'Which languages work?', a: 'English for now. Other languages need their own data files, each a few megabytes; they are not part of this build.' },
    { q: 'Does it keep the layout?', a: 'The words come out in reading order, page by page, without columns or tables preserved. A table will read as a run of words.' },
    { q: 'Is my file uploaded?', a: 'No. The page is drawn in the tab, the reading happens in a worker on your device, and the engine files are served from this site rather than a third-party CDN.' },
  ],
  example: {
    intro: 'The one-page sample, to show the reader starting up.',
    inputLabel: 'the file',
    input: 'sample.pdf · 1 page',
    outputLabel: 'sample.txt',
    output: 'The words found on the page, with a heading when there is more than one page',
    note: 'The built-in sample is drawn, not scanned, so it reads well. A real scan is the honest test.',
  },
  mistakes: [
    { title: 'Expecting perfect text from a photo', body: 'A phone photo of a page at an angle loses lines. A flat 300 dpi scan reads far better.' },
    { title: 'Reading a PDF that already has text', body: 'If the words are already selectable, this is unnecessary. Copy them instead; OCR only adds guessing.' },
    { title: 'Trusting numbers and names', body: 'OCR confuses 1 and l, 0 and O, 5 and S. Check anything you would not want mistyped.' },
  ],
  sources: [
    { title: 'tesseract.js', url: 'https://tesseract.projectnaptha.com/', about: 'the OCR engine this page runs in the browser' },
    { title: 'Tesseract OCR, the project itself', url: 'https://github.com/tesseract-ocr/tesseract', about: 'how the engine was trained and what its accuracy depends on' },
  ],
  related: ['pdf-to-text', 'pdf-to-image', 'compress-pdf'],
};

export default content;
