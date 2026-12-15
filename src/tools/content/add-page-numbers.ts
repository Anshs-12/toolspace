import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Add page numbers to a PDF',
  lede: 'Number a PDF at the corner you choose, in the style you choose, starting from any number. The numbers are drawn into each page, so they print and copy with it. It all runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Pick the spot and the style', body: 'Bottom centre is the usual place. 1 of 5 suits reports, Page 7 suits books, and Start at lets a range carry on counting from where the last file stopped.' },
    { title: 'Save the PDF', body: 'One click builds a new file named after the original with "-numbered" added. The file you dropped is never changed.' },
  ],
  faq: [
    { q: 'Can I number the pages as 1 of 10?', a: 'Yes. Choose the number-of format and each stamp carries its own number and the document total: 1 of 10, 2 of 10, up to 10 of 10. Start at shifts the count, not the total, so starting at 3 on a ten-page file ends at 12 of 10; that is for a stamp that carries on from a document filed before it. The Page 7 format is the plain form when you do not want the total on the page.' },
    { q: 'How do I add page numbers to a PDF?', a: 'Drop the file, choose where the number sits, and save. Every page gets its number drawn into the page itself, so the numbers show up when the file is printed, copied into another document, or opened in any reader.' },
    { q: 'Can I start numbering from 3, or skip the first page?', a: 'Yes. Type the first number into Start at, and list the pages you want numbered under Only these pages, like 2-20. That is how a cover page is left out and the text still starts at 1.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. There is no upload step and nothing is kept.' },
    { q: 'Will the numbers match a PDF that is already numbered?', a: 'No. Numbers printed in the text are part of the page and stay where they are, so a file that already has numbers would end up with two. Number a file that has none, or use Only these pages to leave the numbered ones alone.' },
    { q: 'What about pages that are turned sideways?', a: 'The number is placed where a reader sees the bottom or top of the page, then turned back onto the page itself, so a landscape page in a portrait document still carries its number along the edge you see. Every page keeps its own orientation.' },
    { q: 'Does adding numbers change the page content?', a: 'The text and images already on the page are untouched; the number is an extra line of text in the page. It sits in the margin you set, so give it enough room: 28 points is about a centimetre, and the Size and From edge boxes are honoured up to 48 points and 120 points.' },
  ],
  example: {
    intro: 'A 5-page file numbered at the bottom centre, in the style "1 of 5".',
    inputLabel: 'the settings',
    input: 'Style: 1 of 5 · Bottom centre · Size 11 · From edge 28 · Start at 1',
    outputLabel: 'report-numbered.pdf',
    output: '5 pages, each with its number in the page: 1 of 5 at the foot of the first page, 5 of 5 at the foot of the last',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'Numbering an already numbered file', body: 'A number printed in the page text cannot be replaced, so the file ends up with two. Start from a file without numbers, or leave those pages out with Only these pages.' },
    { title: 'Counting from the wrong page', body: 'Start at sets the first number, and Only these pages decides where it lands. Leaving both alone numbers every page from 1, cover included.' },
    { title: 'A margin too small for the printer', body: 'Most printers cannot print in the outer half centimetre. A From edge of 20 to 30 points keeps the number inside the printable area.' },
    { title: 'Expecting the original to change', body: 'The tool downloads a new file with "-numbered" added to the name. Save it over the original yourself if that is what you want.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'page content streams and page rotation, which is where a drawn number lives',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that draws the number into each page' },
  ],
  related: ['delete-pdf-pages', 'rotate-pdf', 'merge-pdf'],
};

export default content;
