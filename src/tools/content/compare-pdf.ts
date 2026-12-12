import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'Compare two PDFs',
  lede: 'See what changed between two versions of a document: the words added, the words removed, line by line. Both files are read on your device.',
  steps: [
    { title: 'Pick both files', body: 'The original and the revised copy. Each is read on your device, never uploaded.' },
    { title: 'Compare', body: 'The text of both is compared line by line, with the pages marked, and the changed lines are listed with one line of context either side.' },
    { title: 'Read the changes', body: 'Green lines were added, red struck-through lines were removed. The count above the list says how many of each.' },
  ],
  faq: [
    { q: 'What is compared?', a: 'The text only. Pictures, colours, fonts, layout and anything drawn as a picture are invisible to this comparison, because it reads the words a PDF holds.' },
    { q: 'Why does it say a whole page changed?', a: 'If a document was rescanned or re-exported, every line can differ by a space or a hyphen, and the comparison reports that honestly. Comparing two exports of the same source works best.' },
    { q: 'Does it work on scans?', a: 'Only if the scan already has a text layer. A plain scan has no words to compare; run it through OCR first.' },
    { q: 'Is my document uploaded?', a: 'No. Both files are read inside the tab.' },
  ],
  example: {
    intro: 'Two versions of a two-page report, one figure changed.',
    inputLabel: 'the change',
    input: 'Revenue is up 4% to Revenue is up 6%',
    outputLabel: 'the comparison',
    output: 'One line removed, one line added, with the surrounding lines for context',
    note: 'Load example builds both files in the browser, so the comparison has a real change to find.',
  },
  mistakes: [
    { title: 'Expecting layout changes to show', body: 'Moving a picture or changing a font is not a text change. This tool compares words.' },
    { title: 'Comparing a scan with a text PDF', body: 'One has no text to compare. Get both into the same state first.' },
    { title: 'Reading only the count', body: 'The number of changed lines is a summary. Read the lines themselves before concluding anything.' },
  ],
  sources: [
    { title: 'Longest common subsequence, Wikipedia', url: 'https://en.wikipedia.org/wiki/Longest_common_subsequence', about: 'the method behind a line-by-line comparison' },
    { title: 'pdf.js, Mozilla', url: 'https://mozilla.github.io/pdf.js/', about: 'reading the text out of each page' },
  ],
  related: ['pdf-to-text', 'diff-checker', 'pdf-metadata'],
};

export default content;
