import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Get the pictures out of a PDF',
  lede: 'Pull the JPEG photos stored inside a PDF back out as separate files, exactly as they were saved in the document. Nothing is re-encoded and nothing is uploaded.',
  editing: 'The pages can be edited on screen, but this tool saves the pictures inside the file, so edits made here are not in the saved pictures. A white cover is paint over the page, not redaction.',
  steps: [
    { title: 'Drop the PDF', body: 'The file is read on your device; the original is never changed.' },
    { title: 'See what is inside', body: 'Every JPEG picture is listed with its size in pixels, its file size and the pages it appears on. Text and vector drawings are not pictures, so they are not in the list.' },
    { title: 'Save them', body: 'Save them one at a time. Each file is named after the PDF with its number, such as report-image-3.jpg.' },
  ],
  faq: [
    { q: 'Why do I only get some of the pictures?', a: 'This tool copies out pictures that are stored as JPEG. Pictures stored as PNG, JPX or as drawings made of shapes are not extracted, because pulling those out means decoding and re-encoding them, which changes the file. The page says when it finds none.' },
    { q: 'Is the quality the same as in the PDF?', a: 'Yes. The JPEG bytes are copied unchanged, so each file is exactly the picture the document holds, at its original resolution.' },
    { q: 'Can I extract a scan as an image?', a: 'A scanned page is usually one big JPEG, so it comes out as one image per page. If the scan was saved another way, use PDF to image, which redraws each page at the resolution you choose.' },
    { q: 'What if the same picture appears on several pages?', a: 'It is stored once in the PDF and listed once, with all the pages it appears on.' },
    { q: 'Is my file uploaded?', a: 'No. It is read inside the tab.' },
  ],
  example: {
    intro: 'A three-page sample built from JPEG pictures.',
    inputLabel: 'the file',
    input: 'sample.pdf · 3 pages · 3 pictures',
    outputLabel: 'sample-image-1.jpg',
    output: 'Each picture at the size it was placed in the document, such as 600 x 400',
    note: 'Load example builds the sample in the browser, so the list fills in immediately.',
  },
  mistakes: [
    { title: 'Expecting every image', body: 'Only JPEGs are copied out. Vector drawings and other formats are left alone.' },
    { title: 'Wanting the page as a picture', body: 'That is PDF to image: it renders the whole page, including text, at any resolution.' },
    { title: 'Assuming small files mean small pictures', body: 'A picture can be displayed small on the page and still be stored at full resolution; the list shows the stored size.' },
  ],
  sources: [
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'image XObjects and the DCTDecode filter that marks a JPEG' },
    { title: 'pdf-lib', url: 'https://pdf-lib.js.org/', about: 'reading the objects a PDF is built from' },
  ],
  related: ['pdf-to-image', 'compress-pdf', 'pdf-metadata'],
};

export default content;
