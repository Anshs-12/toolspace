import type { ToolContent } from '../content';

const content: ToolContent = {
  h1: 'LaTeX editor',
  lede: 'Write LaTeX on one side and read the PDF on the other. A real TeX Live engine, compiled to WebAssembly, runs in this tab: the document is built on your device and never uploaded.',
  steps: [
    {
      title: 'Write or paste your document',
      body: 'The editor takes a normal .tex file: document class, packages, body. Cmd or Ctrl + Enter compiles it, or use the Compile button.',
    },
    {
      title: 'The engine loads once',
      body: 'The first compile downloads the TeX engine (about 13 MB) and only the LaTeX files your document actually uses. The browser keeps them, so later compiles start instantly.',
    },
    {
      title: 'Read the PDF, then download it',
      body: 'The PDF appears beside the source. Errors show the line they came from. The download button saves the same PDF you are looking at.',
    },
  ],
  faq: [
    {
      q: 'Is my document uploaded anywhere?',
      a: 'No. The engine and its files come from this site to your browser; your document is compiled inside the tab and never leaves it. There is no server that could keep a copy.',
    },
    {
      q: 'Which engine is this?',
      a: 'pdfTeX from TeX Live 2026, compiled to WebAssembly by the BusyTeX project, running the standard LaTeX format. It is the same program that produces a PDF on a desktop TeX installation, so the output is a normal PDF with embedded Type 1 fonts.',
    },
    {
      q: 'Which packages work?',
      a: 'The classes article, report, book, letter, proc and minimal; amsmath, amssymb, amsfonts, mathtools; graphicx, xcolor, tikz and pgfplots; geometry, fancyhdr, titlesec, tocloft, setspace, parskip, ragged2e; booktabs, tabularray, multirow, longtable, threeparttable, makecell; hyperref, url, cleveref, natbib; listings, fancyvrb, framed, tcolorbox; siunitx, mhchem, physics, stmaryrd, wasysym, eurosym; microtype, enumitem, caption, float, wrapfig, adjustbox, pdfpages, pdflscape, comment; babel with English, German, French, Spanish, Italian, Portuguese, Dutch, Russian, Swedish, Danish, Norwegian, Finnish, Polish, Czech, Greek, Turkish, Ukrainian, Hungarian, Romanian, Catalan, Indonesian, Latin and Esperanto hyphenation. A package that is not there fails with "File not found", and the error names it.',
    },
    {
      q: 'What does not work?',
      a: 'XeLaTeX and LuaLaTeX (so no fontspec or system fonts), biber and biblatex, shell escape (so no minted, and no writing files), and image uploads: graphicx works with the sample pictures, but you cannot add your own files to the project yet. Bibliographies through BibTeX do work, on a single file.',
    },
    {
      q: 'Why is the first compile slow?',
      a: 'It is fetching the engine and the files your document needs. That download is cached by the browser, so the second compile of the same document takes a moment rather than a minute.',
    },
    {
      q: 'Can I use it offline?',
      a: 'After a document has compiled once, its engine and files are in the browser cache, so it keeps working while the network is down, as long as the cache is not cleared.',
    },
  ],
  example: {
    intro: 'What the Load example button puts in the editor, and what it produces.',
    inputLabel: 'document.tex',
    input: '\\documentclass[11pt]{article}\n\\usepackage{amsmath}\n\\begin{document}\n\\section{Mathematics}\n\\begin{equation}\n  \\int_0^1 x^2\\,dx = \\frac{1}{3}\n\\end{equation}\n\\end{document}',
    outputLabel: 'document.pdf',
    output: 'One A4 page: a numbered section heading and the integral, set in Computer Modern, with the fonts embedded',
    note: 'The example in the editor goes further: a table with booktabs, a TikZ picture and a link.',
  },
  mistakes: [
    {
      title: 'Assuming the editor is a full TeX installation',
      body: 'It is a real engine with a curated set of packages, not all of CTAN. If a package is missing the log says so by name, and there is no way to install it from here.',
    },
    {
      title: 'Closing the tab mid-compile',
      body: 'The compile happens in the tab, so closing it cancels the work. Nothing is lost: the source is saved in the browser, and compiling again is one click.',
    },
    {
      title: 'Expecting PDF features the engine does not build',
      body: 'No shell escape and no external programs, so anything that needs to run another command (minted, some glossary and index workflows) will not work.',
    },
  ],
  sources: [
    {
      title: 'BusyTeX: TeX Live programs compiled to WebAssembly',
      url: 'https://github.com/busytex/busytex',
      about: 'the engine that runs in the tab',
    },
    {
      title: 'pdfTeX manual (PDF)',
      url: 'https://www.tug.org/applications/pdftex/NEWS',
      about: 'the program and the options this page runs it with',
    },
    {
      title: 'LaTeX project: the standard document classes',
      url: 'https://www.latex-project.org/help/documentation/classes.pdf',
      about: 'the classes and their options',
    },
  ],
  related: ['pdf-to-text', 'markdown-preview', 'pdf-page-counter'],
};

export default content;
