import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Put a picture on every PDF page',
  lede: 'Place a logo, a stamp or a signature block on every page at the size, corner and opacity you choose. Both files stay on your device.',
  steps: [
    { title: 'Drop the PDF', body: 'Then choose a PNG or JPEG for the picture. A PNG with a transparent background makes the best logo.' },
    { title: 'Choose the place', body: 'Centre, or a corner, at a share of the page width, at the opacity you set. A faint mark reads as a watermark; a solid one reads as a stamp.' },
    { title: 'Save the copy', body: 'The picture is drawn onto every page and the file is saved with "-marked" added.' },
  ],
  faq: [
    { q: 'How do I add a logo to every page?', a: 'Drop the PDF, choose the logo file, pick a corner and a size, then save. The picture is drawn on each page at the same place.' },
    { q: 'Can I make it a faint watermark?', a: 'Yes. Lower the opacity, to 10 or 15 per cent, and place it in the centre. The picture then sits behind the reading without hiding it.' },
    { q: 'Does it work with a transparent logo?', a: 'Yes. A PNG with transparency keeps it, so the page shows through around the mark.' },
    { q: 'Can I put different pictures on different pages?', a: 'Not with this tool: one picture goes on every page. For one page only, the annotate tool writes text anywhere, or use the watermark tool for text.' },
    { q: 'Is my file uploaded?', a: 'No. Both files are read and combined inside the tab.' },
  ],
  example: {
    intro: 'A two-page sample with a mark in the centre.',
    inputLabel: 'the setting',
    input: 'Centre · 30% of the page width · 100% opacity',
    outputLabel: 'sample-marked.pdf',
    output: 'Both pages carrying the picture at the same place',
    note: 'Load example builds the sample PDF; choose any PNG or JPEG as the picture.',
  },
  mistakes: [
    { title: 'A huge opaque mark', body: 'At full opacity across half the page, a mark hides the text. Use 10 to 20 per cent for a watermark.' },
    { title: 'A JPEG logo with a white box', body: 'JPEG has no transparency, so a logo saved as JPEG carries a white rectangle. Use PNG instead.' },
    { title: 'Expecting it to be removable', body: 'The picture is drawn into the page, so it is part of the file. Keep the original if you might need a clean copy.' },
  ],
  sources: [
    { title: 'pdf-lib, drawing images', url: 'https://pdf-lib.js.org/', about: 'embedding a PNG or JPEG into pages with an opacity' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'image XObjects and transparency' },
  ],
  related: ['watermark-pdf', 'annotate-pdf', 'sign-pdf'],
};

export default content;
