import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Sign a PDF',
  lede: 'Draw your signature once and put it on the page you choose: a simple electronic signature stamped onto the page, with no account and no upload.',
  steps: [
    { title: 'Drop the PDF', body: 'The file is read on your device and never sent anywhere.' },
    { title: 'Sign in the box', body: 'Draw with a finger, a pen or the mouse. Only the ink is kept: the empty space around it is trimmed away, so the signature sits neatly in the corner.' },
    { title: 'Choose where it goes', body: 'Last page, first page, every page, or page 1 or 2; pick a corner and a width in millimetres, then save the signed PDF.' },
  ],
  faq: [
    { q: 'Is this a legally binding signature?', a: 'It is a simple electronic signature: an image of your signature placed on the page. Whether that is enough depends on the document and the law where you are. Many everyday documents accept it; anything that needs a certified or qualified signature, such as some contracts and government forms, needs a proper signing service.' },
    { q: 'Can someone remove the signature afterwards?', a: 'It is drawn into the page content, so it cannot be clicked and deleted the way a form field can. Someone determined can still rebuild the PDF, which is true of any signature image.' },
    { q: 'Where does the signature go?', a: 'Whichever corner you pick, 36 points (about 13 mm) from the edges, at the width you set in millimetres. The default is 45 mm in the bottom right of the last page.' },
    { q: 'Does it work on a phone?', a: 'Yes. The box takes touch input, so you can sign with a finger.' },
    { q: 'Is my file uploaded?', a: 'No. The PDF and the signature are handled inside the tab. Nothing is sent or stored, and the signature is not remembered between visits.' },
  ],
  example: {
    intro: 'The three-page sample, signed on its last page.',
    inputLabel: 'the placement',
    input: 'Last page · bottom right · 45 mm',
    outputLabel: 'sample-signed.pdf',
    output: 'The same three pages with the signature drawn into the bottom right of page 3',
    note: 'Load example builds the sample PDF so you can try the placement without a document.',
  },
  mistakes: [
    { title: 'Signing the wrong page', body: 'Check the page count in the bar above the controls. The default is the last page, which is where most documents want it.' },
    { title: 'A signature that is too small', body: 'Below about 30 mm the ink gets soft. 45 mm is a normal width for a page signature.' },
    { title: 'Expecting a certified signature', body: 'This adds an image, not a certificate. Documents that need a verified identity need a signing service that issues one.' },
  ],
  sources: [
    { title: 'eIDAS and simple electronic signatures, European Commission', url: 'https://digital-strategy.ec.europa.eu/en/policies/eidas-regulation', about: 'why an image signature and a qualified signature are different things' },
    { title: 'pdf-lib', url: 'https://pdf-lib.js.org/', about: 'the library that draws the signature into the page' },
  ],
  related: ['pdf-metadata', 'watermark-pdf', 'add-page-numbers'],
};

export default content;
