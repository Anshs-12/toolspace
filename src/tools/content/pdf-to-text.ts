import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'PDF to text',
  lede: 'Copy the text out of a PDF, or save it as a .txt file. Choose the pages, keep the line breaks or run each page together. The file is read in your browser, so nothing is uploaded.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop the PDF', body: 'One file, read on your device. A password-protected file is refused rather than half-read.' },
    { title: 'Read every page', body: 'The text of every page is read in page order. A scan has no text layer, so it says so instead of saving an empty file; OCR PDF reads the words off a scan.' },
    { title: 'Copy or save', body: 'Download a .txt named after the original. The PDF itself is never changed.' },
  ],
  faq: [
    { q: 'Can I save the text as a .txt file?', a: 'Yes. The text appears in the box as it is read, and Download saves it as a plain text file you can open in Notepad, TextEdit or any editor. Copy takes the same text to the clipboard, which is quicker when you only need a paragraph.' },
    { q: 'How do I get the text out of a PDF?', a: 'Drop the file and the text appears. Copy it, or save it as a .txt. The text comes from the file itself, so what you get is exactly what the document stores, not a guess from a picture of the page.' },
    { q: 'Why is the text empty on my scan?', a: 'A scanned page is an image of words: there are no characters in the file to read. Getting text out of a scan needs OCR, which is a different job. This tool says so plainly rather than returning nothing.' },
    { q: 'Are my files uploaded?', a: 'No. The PDF is read in the tab by the PDF library that ships with this page, and the text is assembled in the tab. There is no upload step and nothing is kept.' },
    { q: 'Will the layout survive?', a: 'The words and their line breaks do, but columns, tables and text boxes come out in the order the file stores them, which is not always the order you see. For a table, expect to tidy the result.' },
    { q: 'What about ligatures and unusual characters?', a: 'They come out as the characters the font maps them to. A document that embeds its fonts usually gives clean text; one that relies on a font the file does not carry can give odd characters, which is a limit of the file rather than of the reader.' },
    { q: 'Can I copy text from only some pages?', a: 'Yes. Type the pages, like 2-4, 7, and only those are read. That is useful for skipping a cover page or a long appendix.' },
  ],
  example: {
    intro: 'A three-page report, read with its line breaks kept.',
    inputLabel: 'the settings',
    input: 'All pages · Keep line breaks · Just the text',
    outputLabel: 'sample-report.txt',
    output: 'Quarterly report\nRevenue is up 4% on the last quarter.\nCosts held flat.',
    note: 'The Load example button builds the three-page sample PDF in the browser, so you can try it without a file.',
  },
  mistakes: [
    { title: 'Expecting a scan to work', body: 'A scan has no text in it. If the text cannot be selected in a PDF reader, it cannot be read here either; it needs OCR.' },
    { title: 'Expecting the columns to line up', body: 'The text comes out in the order the file stores it, not the order the page shows. Two columns often interleave; a table usually needs tidying afterwards.' },
    { title: 'Losing the line breaks', body: 'One line per page is right for pasting into a spreadsheet and wrong for reading prose. Switch the option rather than deleting the breaks by hand.' },
    { title: 'Copying a password-protected file', body: 'A file that needs a password to open is refused. Open it in your own reader first, and use a copy that is not locked.' },
  ],
  sources: [
    { title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'how text is stored in a page content stream, which is what is read here' },
    { title: 'pdf.js, the PDF reader used here', url: 'https://mozilla.github.io/pdf.js/', about: 'the library that reads the text layer of each page' },
  ],
  related: ['pdf-to-image', 'pdf-metadata', 'pdf-page-counter'],
};

export default content;
