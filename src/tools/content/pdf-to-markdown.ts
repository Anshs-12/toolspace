import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Turn a PDF into Markdown',
  lede: 'Read the text layer of a PDF and write it as Markdown you can paste into a wiki, a note or a README. Headings are guessed from the type size. Nothing is uploaded.',
  steps: [
    { title: 'Drop the PDF', body: 'The text layer is read on your device, page by page.' },
    { title: 'Read the Markdown', body: 'Lines set in bigger type become headings, the rest becomes paragraphs, and a line separates the pages.' },
    { title: 'Save or copy', body: 'The result copies or saves as a .md file named after the original.' },
  ],
  faq: [
    { q: 'How good is the structure?', a: 'Honest answer: approximate. A PDF stores where each run of text sits, not what it means. Headings are guessed from type size, paragraphs from the lines, so lists, tables and columns come out as plain text. It saves retyping; it does not rebuild a document.' },
    { q: 'What about a scanned PDF?', a: 'A scan has no text layer, so there is nothing to read. Run it through OCR first, then this.' },
    { q: 'Does it keep links and images?', a: 'No. Only the words come across.' },
    { q: 'Is my file uploaded?', a: 'No. It is read inside the tab.' },
  ],
  example: {
    intro: 'The two-page sample, written as Markdown.',
    inputLabel: 'the file',
    input: 'sample.pdf · 2 pages',
    outputLabel: 'sample.md',
    output: 'The text of both pages, with a line between them',
    note: 'Load example builds the sample in the browser so you can see what a PDF with little text produces.',
  },
  mistakes: [
    { title: 'Expecting a clean conversion', body: 'Tables, columns and lists arrive as words in reading order. Expect to tidy the result.' },
    { title: 'Using a scan', body: 'There is no text to read. OCR it first.' },
    { title: 'Trusting the heading levels', body: 'The levels come from type size. A big caption can look like a heading, and a small heading like body text.' },
  ],
  sources: [
    { title: 'Markdown, the original specification', url: 'https://daringfireball.net/projects/markdown/', about: 'the format the output is written in' },
    { title: 'pdf.js, Mozilla', url: 'https://mozilla.github.io/pdf.js/', about: 'reading each run of text and its position' },
  ],
  related: ['pdf-to-text', 'ocr-pdf', 'compare-pdf'],
};

export default content;
