import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'PDF to image',
  lede: 'Turn PDF pages into PNG or JPEG images at the resolution you pick. The pages are drawn in your browser, so the file is never uploaded, and each page is saved as its own image.',
  editing: 'The page can be edited first: type, draw, highlight, cover an area with white, or drag a line of text. Whatever you change is then redrawn, so the saved file is a picture and its text cannot be selected. A white cover is paint over the page, not redaction.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. A password-protected file is refused rather than half-read.' },
    { title: 'Pick a resolution and format', body: '96 dpi for a screen, 150 for a document, 200 for print. PNG keeps every pixel exactly; JPEG is much smaller. Every page is drawn.' },
    { title: 'Render and download', body: 'Each page is drawn on a canvas and saved as its own image, named after the PDF and the page number. Save them one at a time or all at once.' },
  ],
  faq: [
    { q: 'Are my PDFs uploaded?', a: 'No. The pages are drawn inside this browser tab and the images are encoded there too. The renderer is shipped with the page, so nothing is sent anywhere and nothing is stored.' },
    { q: 'What resolution should I choose?', a: '96 dpi gives a page the size it looks on screen, 150 dpi is about double and good for reading or slides, and 300 dpi is print quality and roughly four times the pixels of 96. A 300 dpi A4 page is about 2480 by 3508 pixels.' },
    { q: 'PNG or JPEG?', a: 'PNG is lossless and keeps thin lines and text sharp, at a larger file size. JPEG is much smaller but blurs fine detail; use it for photos or when the images are only going to be looked at, not printed.' },
    { q: 'Why is the first render slow?', a: 'The renderer and its worker are downloaded the first time you render, then kept by the browser. Later renders in the same tab start immediately.' },
    { q: 'Does this need the fonts installed on my computer?', a: 'A PDF usually carries its fonts. When it does not, the renderer falls back to the standard PDF fonts and to the system fonts, both read from this site or from your machine, never from another server.' },
    { q: 'What happens with a scanned PDF?', a: 'A scan is a picture of a page, so it renders as that picture; there is no text to select in the image either way. If you need the text, the PDF has to be OCRed first, which this tool does not do.' },
  ],
  example: {
    intro: 'A three-page PDF turned into three images at 150 dpi.',
    inputLabel: 'the settings',
    input: 'PNG · 150 dpi · all pages',
    outputLabel: 'three images',
    output: 'report-page-1.png · report-page-2.png · report-page-3.png, one per page at 150 dpi',
    note: 'The Load example button builds a 3-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Rendering a long document at 300 dpi', body: 'Every page becomes a full-size canvas and an image, so a 200-page file at 300 dpi will exhaust the tab. Render a page range at a time.' },
    { title: 'Using JPEG for text', body: 'JPEG throws away detail around edges, which is exactly where letters are. Text stays readable at high quality but PNG is sharper for anything with small type.' },
    { title: 'Expecting searchable images', body: 'The output is a picture of the page, so there is no text in it. Search and selection need the PDF, or an OCR pass afterwards.' },
    { title: 'Blaming the tool for missing glyphs', body: 'If a PDF relies on fonts it does not embed and your machine does not have, a glyph can come out blank. That is the document, not the renderer; embedding fonts in the PDF is the fix.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'how a page and its fonts are defined, which is what a renderer has to interpret',
    },
    { title: 'pdf.js, the renderer this page uses', url: 'https://mozilla.github.io/pdf.js/', about: 'the browser PDF renderer, run as a worker on your device' },
  ],
  related: ['pdf-page-counter', 'image-to-pdf', 'merge-pdf'],
};

export default content;
