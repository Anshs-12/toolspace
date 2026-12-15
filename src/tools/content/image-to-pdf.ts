import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Image to PDF',
  lede: 'Drop your pictures, put them in the order you want, and download one PDF. A baseline JPEG goes in byte for byte and other images are stored as their exact pixels, so nothing is re-compressed. It all happens in your browser.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted.',
  steps: [
    { title: 'Drop your images', body: 'JPG, PNG or WebP, as many as you like. Each file is read in this tab and never uploaded anywhere.' },
    { title: 'Put the pages in order', body: 'The list is the page order. Move a picture up or down with the arrows, and remove anything you do not want.' },
    { title: 'Make the PDF', body: 'One page per picture, sized to the picture at 72 dpi; anything bigger than A4 is scaled down to fit A4. The pages open in the workspace, and Download PDF there saves the file.' },
  ],
  faq: [
    { q: 'Are my photos uploaded?', a: 'No. The pictures are read, laid out and written into a PDF inside this browser tab. There is no upload, no server step, and nothing is stored.' },
    { q: 'Is the image quality reduced?', a: 'No. A baseline JPEG is copied into the PDF exactly as it is, so its pixels are the ones you started with. A PNG, a WebP or a phone photo that carries a rotation tag is stored as its exact pixels, compressed without any loss.' },
    { q: 'Why is the PDF bigger than my images?', a: 'A PDF can only keep a JPEG compressed as a JPEG. Anything else is stored as pixels, and pixels are big: a 2000 × 2000 PNG becomes 12 MB of picture data before compression. For photos, a smaller PDF usually means starting from JPEGs.' },
    { q: 'Which page size should I pick?', a: 'A4 for most of the world, Letter for the US and Canada, Legal for long documents. Fit image cuts every page to its picture, which is what you want when the picture is the page rather than something printed on paper.' },
    { q: 'Why did my transparent PNG come out with a white background?', a: 'A PDF page has no transparency behind it here, so see-through areas are drawn on white. If the transparency has to survive, export a PDF from the design tool that made the image.' },
    { q: 'Can I add a page to a PDF I already made?', a: 'Not with this tool. Put every picture in the list before you download and make the PDF once; adding a page to a finished PDF needs a PDF editor.' },
    { q: 'How do I put several pictures on one page?', a: 'Set Columns and Rows above the list. The page is divided into equal cells inside the margins and the pictures fill them left to right, top to bottom, carrying on to another page when the cells run out. Up to 16 columns and 16 rows; on A4 with small margins a 16 × 16 cell is about 12 mm wide and 18 mm tall, which is roughly a contact sheet of thumbnails.' },
    { q: 'What is the difference between Fit and Fill?', a: 'Fit keeps the whole picture inside its cell, so nothing is lost and there may be a gap around it. Fill makes the picture cover its cell and crops whatever hangs over the edge, so the grid has no gaps. Neither one re-encodes the picture: fill crops by clipping when the page is drawn, not by cutting the image up.' },
  ],
  example: {
    intro: 'A folder of pictures turned into one document, in the order they were dropped.',
    inputLabel: 'three pictures',
    input: 'beach.jpg · 4032 × 3024 · baseline JPEG, copied in unchanged\nsunset.png · 1200 × 800 · PNG, stored as its pixels\nticket.jpg · 3024 × 4032 · rotated 90° by its EXIF tag, stored upright',
    outputLabel: 'the PDF',
    output: '3 pages · A4 · one picture per page\nbeach.jpg on page 1, sunset.png on page 2, ticket.jpg on page 3',
    note: 'The Load example button draws two sample pictures so you can try it without finding a file.',
  },
  mistakes: [
    { title: 'Expecting a smaller file than the photos', body: 'A PDF is a container, not a compressor. Unless the picture is already a JPEG, the PDF will be larger than the original file.' },
    { title: 'Sending photos straight from a phone', body: 'Phone photos often carry the GPS location in their EXIF data, and that travels with the picture into the PDF. Strip it first if the place matters.' },
    { title: 'Fitting a portrait photo on a landscape page', body: 'Auto orientation picks the sheet that matches the picture. Forcing landscape leaves wide white bands above and below a tall photo.' },
    { title: 'Gridding pictures that need to be read', body: 'A 4 × 4 grid on A4 gives each picture about 50 mm, which is fine for a contact sheet and too small for a page of text or a detail shot. Print one picture per page when the content matters.' },
    { title: 'One PDF for unrelated documents', body: 'Page order is the order of the list. Mixing invoices and holiday photos makes a file that is awkward to search later; make one PDF per thing.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'image XObjects, the DCTDecode and FlateDecode filters, and how a page tree is written',
    },
    {
      title: 'ITU-T T.81, the JPEG standard',
      url: 'https://www.w3.org/Graphics/JPEG/itu-t81.pdf',
      about: 'the frame header that carries a JPEG’s width, height and colour components',
    },
    {
      title: 'Paper size, ISO 216 and the US sheet sizes (Wikipedia)',
      url: 'https://en.wikipedia.org/wiki/Paper_size',
      about: 'the A4, Letter and Legal measurements the page sizes come from',
    },
  ],
  related: ['merge-pdf', 'resize-pdf', 'pdf-to-image'],
};

export default content;
