import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Add a fillable field to a PDF',
  lede: 'Turn a flat PDF into a form: drop a text field anywhere on a page, name it, and save. Anyone with a reader can then type into it.',
  steps: [
    { title: 'Drop the PDF', body: 'A flat form, a scan or any document with a blank line where an answer should go.' },
    { title: 'Place the field', body: 'Give it a name, then set the page and where it sits as a share of the page from the left and the top, and how wide it is.' },
    { title: 'Save and test', body: 'The copy is saved with "-field" added. Open it in a reader and click the box to type.' },
  ],
  faq: [
    { q: 'What does this do?', a: 'It adds a real form field to the page, the same kind a fillable PDF has, so a reader shows a box you can click and type in.' },
    { q: 'Can I add more than one field?', a: 'Yes, one at a time: save, then open the saved file and add the next. Each field needs its own name.' },
    { q: 'Will it work in every reader?', a: 'Text fields are the most widely supported kind of field. Every mainstream reader shows them; a few minimal viewers show only the page.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'A two-page sample with one field added near the bottom of page 1.',
    inputLabel: 'the field',
    input: 'Your name · page 1 · 10% from the left · 50% wide',
    outputLabel: 'sample-field.pdf',
    output: 'The same pages with an empty, clickable box on page 1',
    note: 'Load example builds the sample so you can try the placement.',
  },
  mistakes: [
    { title: 'Two fields with the same name', body: 'A reader treats them as one field, so typing in one fills both. Give each a different name.' },
    { title: 'Putting the field over existing print', body: 'A field is a box, not a cover. Place it on the blank line, not on top of the words.' },
    { title: 'Expecting the answers to be fixed', body: 'A field is editable by design. Flatten the filled copy if the answers must not change.' },
  ],
  sources: [
    { title: 'pdf-lib, creating form fields', url: 'https://pdf-lib.js.org/', about: 'adding a text field to a page' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'how interactive fields are stored' },
  ],
  related: ['fill-pdf-form', 'flatten-pdf', 'annotate-pdf'],
};

export default content;
