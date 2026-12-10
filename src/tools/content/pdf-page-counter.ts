import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'PDF page counter',
  lede: 'Drop a PDF to count its pages and see what the file says about itself: each page size in points, millimetres and inches, the PDF version, whether it is encrypted or linearized, and the title, author and producer it carries. Read in your browser.',
  steps: [
    { title: 'Drop a PDF', body: 'One file or several. Each is read on your device; there is no upload and no server that could keep a copy.' },
    { title: 'Read the page count and sizes', body: 'The page count comes from the file’s own page tree, and every distinct page size is listed with how many pages use it.' },
    { title: 'Check what the file carries', body: 'Encryption, linearization, tagging, PDF/A, XMP, and the document properties: title, author, subject, keywords, creator and producer.' },
  ],
  faq: [
    { q: 'How do I count the pages in a PDF?', a: 'Drop it here. The count is read from the page tree inside the file, not by rendering it, so a 2,000 page document is counted in a moment.' },
    { q: 'Is my PDF uploaded?', a: 'No. The file is read in this browser tab. Nothing is sent anywhere, and nothing is stored after you close the page.' },
    { q: 'Why do page sizes show in points?', a: 'PDF measures everything in points, 72 to the inch. A4 is 595.28 × 841.89 points, which is 210 × 297 mm; the tool shows all three so you can check a size against your printer or a spec.' },
    { q: 'What does "encrypted" mean here?', a: 'The file carries a password or an owner password. This tool still reads the page tree, which is not encrypted, but the text, images and metadata may be unreadable to other tools without the password.' },
    { q: 'What is a linearized PDF?', a: 'A file arranged so the first page can be shown before the whole download finishes. It is also called Fast Web View. It is a property of how the file was saved, not of its content.' },
    { q: 'Where do the title and author come from?', a: 'From the document information dictionary and, when present, the XMP block. They are whatever the program that made the file wrote there, which is often wrong or empty.' },
  ],
  example: {
    intro: 'What the tool reports for a three-page file made by this site’s image to PDF tool.',
    inputLabel: 'sample.pdf',
    input: '3 pages · PDF 1.4 · not encrypted · not linearized\n595.3 × 841.9 pt (A4 portrait) and 841.9 × 595.3 pt (A4 landscape)\nProducer: toolspace.tech · Title: toolspace sample',
    outputLabel: 'what it means',
    output: 'Three pages, two different orientations, made by toolspace\nNo password, so any PDF reader opens it\nNo XMP block and no PDF/A claim',
    note: 'The Load example button builds that file in the browser so you can try the tool.',
  },
  mistakes: [
    { title: 'Counting pages by scrolling', body: 'A long PDF in a viewer that renders lazily can look shorter than it is. The page tree is the authority.' },
    { title: 'Trusting the title in the file', body: 'The title field is filled in by whichever program saved the file, and is often the source document name or empty. It is metadata, not a guarantee.' },
    { title: 'Assuming a password protects the content', body: 'An owner password can stop editing while the text is still readable. Check what the file actually allows before treating it as protected.' },
    { title: 'Judging print size from the screen', body: 'A viewer can fit any page to the window. The MediaBox in points is what a printer will use.' },
  ],
  sources: [
    {
      title: 'PDF 1.7 specification, ISO 32000-1 (Adobe copy)',
      url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf',
      about: 'the page tree, MediaBox, the document information dictionary and object streams',
    },
    {
      title: 'PDF/A (Library of Congress)',
      url: 'https://www.loc.gov/preservation/digital/formats/fdd/fdd000318.shtml',
      about: 'what a PDF/A claim in the XMP metadata means',
    },
  ],
  related: ['image-to-pdf', 'exif-remover', 'image-compressor'],
};

export default content;
