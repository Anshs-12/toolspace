import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { baseOptions, pdfjs } from '@/lib/pdfRender';
import { cn } from '@/lib/utils';
import { useToolRun } from '@/lib/analytics';
import CodeEditor from './CodeEditor';
import { IconButton, Panel, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';

/** A document that shows what the page does: text, maths, a table and a figure, all built in. */
const EXAMPLE = `\\documentclass[11pt]{article}
\\usepackage[a4paper,margin=2.5cm]{geometry}
\\usepackage{amsmath,amssymb}
\\usepackage{booktabs}
\\usepackage{xcolor}
\\usepackage{tikz}
\\usepackage{hyperref}

\\title{Compiling \\LaTeX{} in the browser}
\\author{you}
\\date{\\today}

\\begin{document}
\\maketitle

\\begin{abstract}
This document is compiled by pdf\\TeX{} running as WebAssembly in this tab. Nothing
you type is uploaded, and the PDF on the right is built on your own machine.
\\end{abstract}

\\section{Mathematics}
An equation can be set inline, like $E = mc^2$, or on its own line:
\\begin{equation}
  \\int_0^1 x^2\\,\\mathrm{d}x = \\frac{1}{3},
  \\qquad
  \\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}.
\\end{equation}

\\section{A table}
\\begin{table}[h]
  \\centering
  \\begin{tabular}{@{}lrr@{}}
    \\toprule
    Item  & Quantity & Price \\\\
    \\midrule
    Apples & 3 & 1.20 \\\\
    Pears  & 5 & 2.10 \\\\
    \\bottomrule
  \\end{tabular}
  \\caption{A table set with booktabs.}
\\end{table}

\\section{A picture}
\\begin{center}
\\begin{tikzpicture}[scale=1.1]
  \\draw[->,thick] (0,0) -- (3,0) node[right] {$x$};
  \\draw[->,thick] (0,0) -- (0,2) node[above] {$y$};
  \\draw[red,thick] (1,1) circle (0.5);
  \\node at (1,1) {\\small $r$};
\\end{tikzpicture}
\\end{center}

\\section{Links and colours}
A \\textcolor{blue}{coloured word}, a \\textbf{bold one}, and a
\\href{https://toolspace.tech/}{link} that hyperref makes clickable.

\\end{document}
`;

type Problem = { text: string; line: number | null };
type State = 'idle' | 'working' | 'ok' | 'failed';

interface Result {
  ok: boolean;
  pdf: Uint8Array | null;
  problems: Problem[];
  ms: number;
}

/** The compiled PDF: every page drawn by pdf.js, fitted to the panel's width. */
function Preview({ pdf, busy }: { pdf: Uint8Array<ArrayBuffer> | null; busy: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(0);

  useEffect(() => {
    if (!pdf || !holder.current) return;
    let cancelled = false;
    const box = holder.current;
    const render = async () => {
      box.replaceChildren();
      const lib = await pdfjs();
      const doc = await lib.getDocument({ data: pdf.slice(), ...baseOptions() }).promise;
      if (cancelled) return;
      setPages(doc.numPages);
      for (let number = 1; number <= doc.numPages; number++) {
        const page = await doc.getPage(number);
        if (cancelled) return;
        const width = Math.max(240, box.clientWidth - 24);
        const base = page.getViewport({ scale: 1 });
        const scale = (width / base.width) * Math.min(2, window.devicePixelRatio || 1);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        canvas.style.width = `${Math.round(viewport.width / Math.min(2, window.devicePixelRatio || 1))}px`;
        canvas.style.height = `${Math.round(viewport.height / Math.min(2, window.devicePixelRatio || 1))}px`;
        canvas.className = 'mx-auto mb-3 block max-w-full bg-white shadow-sm ring-1 ring-black/10';
        box.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await page.render({ canvasContext: ctx, canvas, viewport }).promise;
      }
    };
    void render();
    return () => {
      cancelled = true;
    };
  }, [pdf]);

  if (!pdf)
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">
        {busy ? 'Compiling…' : 'Press Compile and the PDF appears here.'}
      </div>
    );

  return (
    <div className="h-full overflow-auto p-3" ref={holder} aria-label={`PDF preview, ${pages} pages`} />
  );
}

export default function LatexTool() {
  const [source, setSource] = useSaved('latex', EXAMPLE);
  const [state, setState] = useState<State>('idle');
  const [status, setStatus] = useState('');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [pdf, setPdf] = useState<Uint8Array<ArrayBuffer> | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const worker = useRef<Worker | null>(null);
  const waiting = useRef(false);

  useToolRun(pdf ? 'latex-compile' : null);

  useEffect(() => {
    const w = new Worker('/latex/worker.js');
    w.onmessage = (event: MessageEvent) => {
      const data = event.data as { type: string; step?: string; ok?: boolean; pdf?: ArrayBuffer; problems?: Problem[]; ms?: number; message?: string };
      if (data.type === 'status') {
        setStatus(data.step === 'engine' ? 'Downloading the TeX engine (about 13 MB, once)' : data.step === 'files' ? 'Loading LaTeX' : 'Compiling');
        return;
      }
      waiting.current = false;
      if (data.type === 'failed') {
        setState('failed');
        setStatus('');
        setProblems([{ text: data.message ?? 'The compiler could not start', line: null }]);
        return;
      }
      const bytes = data.pdf ? new Uint8Array(data.pdf) : null;
      setState(data.ok ? 'ok' : 'failed');
      setStatus(data.ok ? 'Compiled in this tab' : 'The document did not compile');
      setProblems(data.problems ?? []);
      setPdf(bytes);
      setSeconds(data.ms ? Math.round(data.ms / 100) / 10 : null);
    };
    w.onerror = (event) => {
      waiting.current = false;
      setState('failed');
      setStatus('');
      setProblems([{ text: event.message || 'The compiler worker failed to load', line: null }]);
    };
    worker.current = w;
    return () => {
      w.terminate();
      worker.current = null;
    };
  }, []);

  const compile = useCallback(() => {
    if (!worker.current || waiting.current) return;
    waiting.current = true;
    setState('working');
    setProblems([]);
    setStatus('Starting');
    worker.current.postMessage({ type: 'compile', source });
  }, [source]);

  // Cmd/Ctrl+Enter compiles from inside the editor too
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        compile();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [compile]);

  const busy = state === 'working';

  return (
    <div className="latex-tool">
      <ToolBar
        onExample={() => {
          setSource(EXAMPLE);
          setProblems([]);
          setState('idle');
          setStatus('');
          setPdf(null);
        }}
        extra={
          <Button size="sm" onClick={compile} disabled={busy}>
            <Play /> {busy ? 'Compiling…' : 'Compile'}
          </Button>
        }
      />
      <div className="tool-panes">
        <Panel
          title="document.tex"
          actions={
            <IconButton label="Reset to the example" onClick={() => setSource(EXAMPLE)} disabled={source === EXAMPLE}>
              <RotateCcw />
            </IconButton>
          }
        >
          <CodeEditor value={source} onChange={setSource} lang={null} wrap placeholder="Write LaTeX here" ariaLabel="LaTeX source" className="tool-editor" />
        </Panel>
        <Panel
          title="PDF"
          actions={
            <IconButton label="Download the PDF" onClick={() => pdf && downloadFile(pdf, 'document.pdf', 'application/pdf')} disabled={!pdf}>
              <Download />
            </IconButton>
          }
        >
          <Preview pdf={pdf} busy={busy} />
        </Panel>
      </div>
      <div className={cn('latex-status border-t px-3 py-2', state === 'failed' && problems.length > 0 && 'bg-destructive/5')}>
        <StatusLine tone={busy ? 'muted' : state === 'failed' ? 'error' : state === 'ok' ? 'ok' : 'muted'}>
          {busy
            ? status || 'Compiling'
            : state === 'ok'
              ? `${status}${seconds ? ` (${seconds}s)` : ''}`
              : state === 'failed'
                ? status || 'Fix the errors below and compile again'
                : 'LaTeX compiles here, on your device. Cmd or Ctrl + Enter compiles.'}
        </StatusLine>
        {problems.length > 0 && (
          <ul className="mt-1 space-y-0.5 font-mono text-xs text-destructive">
            {problems.slice(0, 6).map((problem, index) => (
              <li key={index}>
                {problem.line ? `line ${problem.line}: ` : ''}
                {problem.text}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
