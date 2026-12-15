import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Make a PDF greyscale',
  lede: 'Turn every page of a colour PDF grey, ready for a mono printer or a smaller scan. Each page is redrawn in grey in your browser, and nothing is uploaded.',
  editing: 'The page can be edited first: type, draw, highlight, cover an area with white, or drag a line of text. Whatever you change is then redrawn, so the saved file is a picture and its text cannot be selected. A white cover is paint over the page, not redaction.',
  steps: [
    { title: 'Drop the PDF', body: 'The file is read on your device; the original is never changed.' },
    { title: 'Pick a resolution', body: '72 dpi makes the smallest file and is fine for reading on screen, 150 dpi for normal print, 200 dpi when small print has to stay sharp.' },
    { title: 'Save the grey PDF', body: 'Every page is redrawn in grey and written into a new PDF with "-grey" added to the name. The text stops being selectable, because the page is now a picture.' },
  ],
  faq: [
    { q: 'How do I make a PDF black and white?', a: 'Drop it, choose a resolution, and save. Each page is drawn again with every pixel turned to its brightness, so colours become shades of grey.' },
    { q: 'What happens to the text?', a: 'It becomes part of the picture, so it can no longer be selected, searched or copied, and links and form fields are lost. That is the cost of redrawing the page; a purely visual conversion cannot keep the text layer.' },
    { q: 'Will the file be smaller?', a: 'Usually, because grey pictures compress better than colour ones, but not always. The tool shows both sizes and says so when the rebuilt file is bigger.' },
    { q: 'Does it print better on a mono printer?', a: 'It prints predictably: what you see on screen is what the printer gets, with no surprise colour conversion at the printer driver.' },
    { q: 'Is my file uploaded?', a: 'No. The PDF is read, redrawn and rebuilt inside the tab.' },
  ],
  example: {
    intro: 'The three-page sample, redrawn in grey at 150 dpi.',
    inputLabel: 'the setting',
    input: '150 dpi',
    outputLabel: 'sample-grey.pdf',
    output: 'Three grey pages, with the before and after sizes shown',
    note: 'Load example builds the sample in the browser so the change is visible straight away.',
  },
  mistakes: [
    { title: 'Expecting searchable text afterwards', body: 'The grey pages are pictures. If the file has to stay searchable, keep the colour original.' },
    { title: 'Using 200 dpi for everything', body: 'It keeps small print sharp but makes a much bigger file. 150 dpi is enough for most printing.' },
    { title: 'Greyscaling a signed contract', body: 'Signatures, stamps and seals lose their colour, which can matter for anything that has to be recognised as an original.' },
  ],
  sources: [
    { title: 'pdf.js, Mozilla', url: 'https://mozilla.github.io/pdf.js/', about: 'drawing each page in the browser before it is turned grey' },
    { title: 'Grayscale, Wikipedia', url: 'https://en.wikipedia.org/wiki/Grayscale', about: 'the brightness weights used to turn colour into grey' },
  ],
  related: ['compress-pdf', 'pdf-to-image', 'pdf-metadata'],
};

export default content;
