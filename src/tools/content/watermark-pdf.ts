import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Watermark a PDF',
  lede: 'Put a word or a logo on every page: CONFIDENTIAL, DRAFT, a client name, your company mark. Set the size, the colour and how solid it is, once in the middle or repeated across the page. It all runs in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. Nothing is uploaded, and a password-protected file is refused rather than half-read.' },
    { title: 'Write the mark', body: 'Type the words, then set how big the mark is and how faint it sits. Keep it faint so the page still reads underneath.' },
    { title: 'Save the PDF', body: 'One click builds a new file named after the original with "-watermarked" added. The mark is drawn into each page, so it prints and copies with the page.' },
  ],
  faq: [
    { q: 'How do I add a watermark to a PDF?', a: 'Drop the file, type the words you want, choose where they go, and save. Every page gets the mark drawn into it, so it shows up when the file is printed or opened anywhere, not just in the tab that made it.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read and rebuilt inside this browser tab, with the PDF library shipped as part of the page. Your file and your logo never leave the device.' },
    { q: 'One mark in the middle, or repeated across the page?', a: 'One mark suits a client name or a status. Repeating it in a grid of twelve suits a draft stamp that has to be hard to crop out. Repeating covers more of the page, so keep the opacity lower.' },
    { q: 'Can someone remove the watermark?', a: 'A mark drawn into the page cannot be switched off in a reader the way a separate layer can, but a determined person with an editor can still crop or paint over it. A watermark discourages casual reuse; it is not a lock. For a file that must not be changed, protect it with a password instead.' },
    { q: 'Why is my logo stretched?', a: 'It is not: the logo keeps its own shape, and the width you set decides how wide it is drawn. A wide logo takes a small share of the page width and still looks right; try 30 to 50 percent.' },
    { q: 'Does the watermark change the text of my pages?', a: 'The text and images already on the page are untouched; the mark is an extra drawing in the page, at the opacity you set. Set a low opacity (10 to 25 percent) if the pages are dense, so the original stays readable.' },
  ],
  example: {
    intro: 'A 5-page file marked CONFIDENTIAL, diagonally, in the middle of every page.',
    inputLabel: 'the settings',
    input: 'Words: CONFIDENTIAL · Grey · Diagonal · Size 48 · Opacity 20% · One, in the middle',
    outputLabel: 'report-watermarked.pdf',
    output: '5 pages, each with CONFIDENTIAL across the middle at a fifth of full strength',
    note: 'The Load example button builds a 5-page sample PDF in the browser so you can try it.',
  },
  mistakes: [
    { title: 'An opacity that hides the text', body: 'A solid mark over a dense page makes it unreadable. 10 to 25 percent is enough to be seen in a print and still let the page be read.' },
    { title: 'Expecting a watermark to stop edits', body: 'The mark is drawn into the page, so it cannot be switched off in a reader, but an editor can still crop it out. Password protection is the tool for a file that must not change.' },
    { title: 'Marking a file you will print in black and white', body: 'Colour marks come out as grey. If the file will be printed, a grey mark at a low opacity reads better than a red one.' },
    { title: 'Expecting the original to change', body: 'The tool downloads a new file with "-watermarked" added to the name. Save it over the original yourself if that is what you want.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'page content streams, where a drawn watermark lives, and graphics state opacity',
    },
    { title: 'pdf-lib documentation', url: 'https://pdf-lib.js.org/', about: 'the library that draws the words or the logo into each page' },
  ],
  related: ['add-page-numbers', 'delete-pdf-pages', 'merge-pdf'],
};

export default content;
