import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Fill in a PDF form',
  lede: 'Type into the fields of a fillable PDF and save a copy with your answers in it. The form stays fillable, and the file never leaves your device.',
  steps: [
    { title: 'Drop the form', body: 'The tool lists every field it finds, with whatever the form already says. A flat or scanned PDF has no fields and is refused with an explanation.' },
    { title: 'Type the answers', body: 'Text fields take typing, checkboxes tick, and choice fields offer only the options the form itself allows.' },
    { title: 'Save the copy', body: 'The answers are written into their own fields and the file is saved with "-filled" added. To make the answers fixed, flatten the saved file.' },
  ],
  faq: [
    { q: 'How do I fill in a PDF form?', a: 'Drop the file, type in the fields listed, and save. Each answer goes into the field it belongs to, so any PDF reader shows it in the right place.' },
    { q: 'Why does it say my PDF has no fields?', a: 'A form has to be built with interactive fields. A scan, or a PDF exported flat, is just a picture of a form, and nothing can be typed into it. That needs a different job, such as adding text on top of the page.' },
    { q: 'Can I change the answers afterwards?', a: 'Yes. The saved copy is still a fillable form. Flatten it if you want the answers fixed before sending.' },
    { q: 'What if a field offers a list?', a: 'You get only the options the form allows, because a PDF field with a fixed list rejects anything else. Leaving it as it is keeps the current value.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'A two-page sample, to show what a PDF with no fields looks like here.',
    inputLabel: 'the file',
    input: 'sample.pdf · 2 pages',
    outputLabel: 'sample-filled.pdf',
    output: 'The same pages with the answers written into their fields',
    note: 'The built-in sample has no fields, so it shows the explanation rather than a form. Use your own fillable PDF to see the fields.',
  },
  mistakes: [
    { title: 'Filling a scan', body: 'A scanned form has no fields. Use the annotate tool to write on the page instead.' },
    { title: 'Expecting a signature field to work', body: 'Signature fields need a certificate. Sign the saved file with the sign tool, or flatten it after signing.' },
    { title: 'Sending it unflattened', body: 'A fillable form can still be edited by whoever receives it. Flatten a copy first if the answers must not change.' },
  ],
  sources: [
    { title: 'pdf-lib, form fields', url: 'https://pdf-lib.js.org/', about: 'reading and writing the fields of a PDF form' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'how interactive form fields are stored' },
  ],
  related: ['flatten-pdf', 'sign-pdf', 'annotate-pdf'],
};

export default content;
