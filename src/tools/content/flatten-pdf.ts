import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Flatten a PDF form',
  lede: 'Turn a filled-in form into a plain PDF: the answers become part of the page and the fields stop being editable, so nobody can change them after you send it.',
  editing: 'Pages open here ready to edit: type anywhere, draw freehand, drag a band to highlight, cover an area with white, or drag a line of text that is already on the page. A moved line is moved inside the page, so it stays text and still searches, and Put it back returns it. A white cover is paint over the page, not redaction: what is underneath stays in the file and can still be extracted. Form fields are filled into the page, so after this the fields can no longer be filled in.',
  steps: [
    { title: 'Drop the filled form', body: 'The file is read on your device. If it has no fillable fields, it says so instead of saving a copy that changed nothing.' },
    { title: 'Flatten it', body: 'Every answer written in a field is drawn into the page as it looks now, and the interactive form is removed.' },
    { title: 'Save the copy', body: 'The result is saved with "-flat" added to the name. The original file is untouched.' },
  ],
  faq: [
    { q: 'What does flattening a PDF do?', a: 'It takes whatever is written in each form field and draws it into the page as fixed content, then removes the fields themselves. The document looks the same but is no longer fillable.' },
    { q: 'Why flatten a form?', a: 'So the answers cannot be changed or accidentally cleared after sending, and so the file opens the same in every reader, including ones that show empty fields badly.' },
    { q: 'What if my PDF has no fields?', a: 'Then there is nothing to flatten, and the tool says so. Text, pictures and signatures that were added by other means are already part of the page.' },
    { q: 'Does it remove annotations or comments?', a: 'No. This tool handles form fields only. Sticky notes and comment markup stay where they are.' },
    { q: 'Can I still edit it afterwards?', a: 'Not in a form. The answers are ordinary page content now, which is the point.' },
    { q: 'Is my file uploaded?', a: 'No. It is read and rewritten inside the tab.' },
  ],
  example: {
    intro: 'A one-page form with a name field, flattened.',
    inputLabel: 'the file',
    input: 'form.pdf · 1 page · 1 fillable field',
    outputLabel: 'form-flat.pdf',
    output: 'The same page with "Ansh" drawn into it and no field left to click',
    note: 'Load example gives you a three-page document with no fields, so you can see the "nothing to flatten" message too.',
  },
  mistakes: [
    { title: 'Flattening before the form is filled', body: 'Whatever is in the fields at that moment is what gets kept. Fill it in first.' },
    { title: 'Expecting comments to go', body: 'Annotations are separate from form fields and stay in the file.' },
    { title: 'Flattening to make a file smaller', body: 'It usually changes the size very little. Compressing is a different job.' },
  ],
  sources: [
    { title: 'pdf-lib, form flattening', url: 'https://pdf-lib.js.org/docs/api/classes/pdfdocument', about: 'the library call that draws field appearances into the page' },
    { title: 'PDF reference, Adobe', url: 'https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/PDF32000_2008.pdf', about: 'how interactive form fields are stored in a PDF' },
  ],
  related: ['pdf-metadata', 'sign-pdf', 'add-page-numbers'],
};

export default content;
