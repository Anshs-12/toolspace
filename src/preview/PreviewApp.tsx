import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/lib/theme';
import { pageById, type PageId } from '@/site';
import { Ill, type IllName } from './illustrations';

/**
 * Three landing directions, for choosing one. Each is a whole page on its own
 * route (/preview/a, /preview/b, /preview/c), noindex, linked from nowhere on the
 * site. Nothing here is wired into the real landing.
 */

type Dir = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i';

const DIRS: Dir[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];

const MCP = 'https://toolspace.tech/mcp';

const LABELS: Record<Dir, { name: string; line: string }> = {
  a: { name: 'A · Illustrated bento', line: 'A dense mosaic of small cells, each with its own drawn object, so the grid reads as a bento box in one glance.' },
  b: { name: 'B · Editorial', line: 'One big drawn scene and very few cells, with the type doing the work and a lot of quiet space.' },
  c: { name: 'C · Line-art grid', line: 'A structured, blueprint-like grid: hairline rules, one accent, monospace labels and diagram drawings.' },
  d: { name: 'D · Search first', line: 'One clear search field, then the six most common jobs as small quiet cells. Plain words, no jargon.' },
  e: { name: 'E · Plain rows', line: 'A short list of plain-language jobs as rows, one drawing each. No grid at all, and a lot of air.' },
  f: { name: 'F · Even small grid', line: 'Eight identical small tiles, nothing highlighted, quiet type and generous space. A utility, not a portfolio.' },
  g: { name: 'G · Abstract canvas', line: 'One large abstract composition filling the viewport, the six most common jobs as small labels sitting on it.' },
  h: { name: 'H · Oversized forms', line: 'Big abstract shapes running off the edges, one huge headline, then the jobs as wide full-width rows.' },
  i: { name: 'I · Colour fields', line: 'Large gradient fields edge to edge, each holding one plain job. Minimal type, no card borders at all.' },
};

/** Plain-language jobs, for the three directions that are not for people who love tools. */
const JOBS: { id: PageId; label: string; ill: IllName; note: string }[] = [
  { id: 'merge-pdf', label: 'Merge PDFs', ill: 'pages', note: 'Two or more files into one' },
  { id: 'image-compressor', label: 'Shrink a photo', ill: 'frame', note: 'Smaller file, same picture' },
  { id: 'sign-pdf', label: 'Sign a PDF', ill: 'sign', note: 'Draw or type your name' },
  { id: 'video-to-gif', label: 'Make a GIF', ill: 'film', note: 'A few seconds, on a loop' },
  { id: 'word-counter', label: 'Count words', ill: 'type', note: 'Words, characters, reading time' },
  { id: 'ocr-pdf', label: 'Read a scan', ill: 'scan', note: 'Get the text out of a scan' },
  { id: 'split-pdf', label: 'Split a PDF', ill: 'scissors', note: 'One file per page' },
  { id: 'qr-code', label: 'Make a QR code', ill: 'qr', note: 'For a link or a wifi network' },
  { id: 'image-resizer', label: 'Resize a photo', ill: 'frame', note: 'Exact pixels, either side' },
  { id: 'trim-video', label: 'Cut a video down', ill: 'film', note: 'Keep the part you want' },
  { id: 'compress-pdf', label: 'Make a PDF smaller', ill: 'pages', note: 'For an email limit' },
  { id: 'rotate-pdf', label: 'Turn pages upright', ill: 'pages', note: 'Sideways scans, fixed' },
  { id: 'exif-remover', label: 'Remove photo location', ill: 'frame', note: 'Before you share a picture' },
  { id: 'pdf-to-text', label: 'Copy text out of a PDF', ill: 'type', note: 'As plain text' },
  { id: 'password-generator', label: 'Make a password', ill: 'key', note: 'Strong, and never sent anywhere' },
  { id: 'image-to-pdf', label: 'Photos into a PDF', ill: 'pages', note: 'One page each' },
  { id: 'case-converter', label: 'Change capitals', ill: 'type', note: 'Upper, lower, title' },
  { id: 'audio-to-wav', label: 'Convert audio to WAV', ill: 'cassette', note: 'From MP3, M4A, OGG or FLAC' },
];

const SECTIONS: { id: PageId; label: string }[] = [
  { id: 'pdf-tools', label: 'PDF' },
  { id: 'image-tools', label: 'Image' },
  { id: 'audio-tools', label: 'Audio' },
  { id: 'text-tools', label: 'Text' },
  { id: 'json-tools', label: 'JSON' },
  { id: 'encode-tools', label: 'Encode' },
  { id: 'web-tools', label: 'Web' },
  { id: 'design-tools', label: 'Design' },
  { id: 'formatters-tools', label: 'Formatters' },
];

type Cell = { id: PageId; label: string; ill: IllName; span: string; note?: string };

/* ── small pieces ─────────────────────────────────────────────────────────── */

function useReveal() {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!nodes.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      nodes.forEach((n) => n.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
}

function CopyMcp({ compact = false }: { compact?: boolean }) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MCP);
    } catch {
      const el = document.createElement('textarea');
      el.value = MCP;
      document.body.append(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setDone(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1400);
  };
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  return (
    <div className={compact ? 'mcp mcp-compact' : 'mcp'}>
      <div className="mcp-head">
        <span className="mcp-kicker">MCP</span>
        <button type="button" className="mcp-copy" onClick={copy} aria-label="Copy the MCP endpoint">
          {done ? 'Copied' : 'Copy'}
        </button>
      </div>
      <code className="mcp-url">{MCP}</code>
      <p className="mcp-line">One URL, Streamable HTTP, no key. Point a client at it and the tools are callable.</p>
    </div>
  );
}

function SectionStrip({ tone }: { tone: 'a' | 'b' | 'c' }) {
  return (
    <nav className={`sections sections-${tone}`} aria-label="Sections">
      {SECTIONS.map((s) => (
        <a key={s.id} href={pageById(s.id).path}>
          {s.label}
        </a>
      ))}
    </nav>
  );
}

function CellLink({ cell, className = '', reveal = true }: { cell: Cell; className?: string; reveal?: boolean }) {
  const page = pageById(cell.id);
  return (
    <a href={page.path} className={`cell ${className}`} {...(reveal ? { 'data-reveal': true } : {})}>
      <span className="cell-ill">
        <Ill name={cell.ill} className="ill" />
      </span>
      <span className="cell-label">{cell.label}</span>
      {cell.note && <span className="cell-note">{cell.note}</span>}
    </a>
  );
}

/* ── A: dense illustrated bento ───────────────────────────────────────────── */

function DirectionA() {
  const cells: Cell[] = [
    { id: 'merge-pdf', label: 'Merge PDF', ill: 'pages', span: 'lg:col-span-2 lg:row-span-2', note: 'Several files into one' },
    { id: 'json-formatter', label: 'Format JSON', ill: 'braces', span: '' },
    { id: 'word-counter', label: 'Word counter', ill: 'type', span: '' },
    { id: 'base64', label: 'Base64', ill: 'swap', span: '' },
    { id: 'color-converter', label: 'Colour', ill: 'palette', span: '' },
    { id: 'image-compressor', label: 'Compress an image', ill: 'frame', span: 'lg:col-span-2' },
    { id: 'video-to-gif', label: 'Video to GIF', ill: 'film', span: '' },
    { id: 'trim-audio', label: 'Trim audio', ill: 'cassette', span: '' },
    { id: 'sql-formatter', label: 'Format SQL', ill: 'gear', span: '' },
    { id: 'regex-tester', label: 'Regex', ill: 'search', span: '' },
    { id: 'ocr-pdf', label: 'Read a scan', ill: 'scan', span: 'lg:col-span-2' },
    { id: 'qr-code', label: 'QR code', ill: 'qr', span: '' },
    { id: 'hash-generator', label: 'Hash', ill: 'lock', span: '' },
  ];
  return (
    <div className="dir dir-a">
      <header className="hero-a" data-reveal>
        <div>
          <h1>Tools that never leave your tab</h1>
          <p>Files, data and code, handled in the browser. No upload, no account, nothing kept.</p>
        </div>
        <span className="hero-ill">
          <Ill name="bento" className="ill" />
        </span>
      </header>

      <div className="grid-a">
        {cells.map((c) => (
          <CellLink key={c.id} cell={c} className={c.span} />
        ))}
        <div className="cell cell-mcp lg:col-span-2" data-reveal>
          <CopyMcp />
        </div>
      </div>

      <SectionStrip tone="a" />
    </div>
  );
}

/* ── B: editorial ─────────────────────────────────────────────────────────── */

function DirectionB() {
  return (
    <div className="dir dir-b">
      <header className="hero-b">
        <div className="hero-b-text" data-reveal>
          <h1>Quiet tools, on your own machine</h1>
          <p>Open a file, do the thing, close the tab. Nothing is sent anywhere, and nothing is kept.</p>
          <a className="hero-b-link" href={pageById('pdf-tools').path}>
            Start with a PDF <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="hero-b-art" data-reveal>
          <Ill name="desk" className="ill" />
        </div>
      </header>

      <section className="band-b" aria-label="Picked tools">
        <a className="cell cell-tall cell-wide" href={pageById('compress-pdf').path} data-reveal>
          <span className="cell-ill">
            <Ill name="pages" className="ill" />
          </span>
          <span className="cell-label">Compress a PDF</span>
          <span className="cell-note">Smaller file, same pages</span>
        </a>
        <a className="cell cell-tall" href={pageById('color-converter').path} data-reveal>
          <span className="cell-ill">
            <Ill name="palette" className="ill" />
          </span>
          <span className="cell-label">Colour converter</span>
        </a>
      </section>

      <section className="band-b band-b-two" aria-label="More tools">
        <a className="cell cell-mid" href={pageById('json-formatter').path} data-reveal>
          <span className="cell-ill">
            <Ill name="braces" className="ill" />
          </span>
          <span className="cell-label">Format JSON</span>
        </a>
        <a className="cell cell-mid" href={pageById('word-counter').path} data-reveal>
          <span className="cell-ill">
            <Ill name="type" className="ill" />
          </span>
          <span className="cell-label">Word counter</span>
        </a>
      </section>

      <section className="band-b band-b-mcp" aria-label="MCP">
        <div className="cell cell-mid cell-wide cell-mcp" data-reveal>
          <CopyMcp />
        </div>
      </section>

      <p className="also-b" data-reveal>
        Also{' '}
        {[
          { id: 'split-pdf' as PageId, label: 'split' },
          { id: 'ocr-pdf' as PageId, label: 'OCR' },
          { id: 'hash-generator' as PageId, label: 'hashes' },
          { id: 'jwt-decoder' as PageId, label: 'JWT' },
          { id: 'slug-generator' as PageId, label: 'slugs' },
          { id: 'contrast-checker' as PageId, label: 'contrast' },
        ].map((l, i) => (
          <span key={l.id}>
            {i > 0 && <span className="dot">·</span>}
            <a href={pageById(l.id).path}>{l.label}</a>
          </span>
        ))}
      </p>

      <SectionStrip tone="b" />
    </div>
  );
}

/* ── C: line-art grid ─────────────────────────────────────────────────────── */

function DirectionC() {
  const cells: Cell[] = [
    { id: 'diff-checker', label: 'Compare two files', ill: 'compare', span: 'lg:col-span-2 lg:row-span-2' },
    { id: 'json-formatter', label: 'Format JSON', ill: 'braces', span: 'lg:col-span-2' },
    { id: 'word-counter', label: 'Words', ill: 'type', span: '' },
    { id: 'base64', label: 'Base64', ill: 'swap', span: '' },
    { id: 'image-compressor', label: 'Compress', ill: 'frame', span: 'lg:col-span-2' },
    { id: 'color-converter', label: 'Colour', ill: 'palette', span: '' },
    { id: 'hash-generator', label: 'Hash', ill: 'lock', span: '' },
    { id: 'ocr-pdf', label: 'OCR', ill: 'scan', span: 'lg:col-span-2' },
    { id: 'trim-audio', label: 'Audio', ill: 'cassette', span: '' },
    { id: 'video-to-gif', label: 'GIF', ill: 'film', span: '' },
    { id: 'sql-formatter', label: 'SQL', ill: 'gear', span: 'lg:col-span-2' },
  ];
  return (
    <div className="dir dir-c">
      <header className="hero-c" data-reveal>
        <p className="hero-c-kicker">toolspace</p>
        <h1>Work on the file, not on a server</h1>
        <p className="hero-c-sub">Every tool runs in the page. Nothing is uploaded, nothing is stored, nothing to sign up for.</p>
      </header>

      <div className="grid-c">
        {cells.map((c) => (
          <CellLink key={c.id} cell={c} className={c.span} />
        ))}
        <div className="cell cell-mcp lg:col-span-3" data-reveal>
          <CopyMcp compact />
        </div>
        <a className="cell" href={pageById('uuid-generator').path} data-reveal>
          <span className="cell-ill">
            <Ill name="bento" className="ill" />
          </span>
          <span className="cell-label">UUID</span>
        </a>
        <a className="cell" href={pageById('jwt-decoder').path} data-reveal>
          <span className="cell-ill">
            <Ill name="key" className="ill" />
          </span>
          <span className="cell-label">JWT</span>
        </a>
        <a className="cell" href={pageById('password-generator').path} data-reveal>
          <span className="cell-ill">
            <Ill name="type" className="ill" />
          </span>
          <span className="cell-label">Password</span>
        </a>
      </div>

      <SectionStrip tone="c" />
    </div>
  );
}

/* ── D: search first ──────────────────────────────────────────────────────── */

function DirectionD() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const hits = q ? JOBS.filter((j) => j.label.toLowerCase().includes(q) || j.note.toLowerCase().includes(q)) : JOBS.slice(0, 6);
  return (
    <div className="dir dir-d">
      <header className="d-hero">
        <h1>What do you need to do?</h1>
        <p>Merge a PDF, shrink a photo, sign a page. Everything runs in your browser.</p>
        <label className="d-search">
          <span aria-hidden="true" className="d-search-icon">
            <Ill name="search" className="ill" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for a job, like merge a PDF"
            aria-label="Search for a job"
          />
        </label>
      </header>

      {hits.length ? (
        <div className="d-grid">
          {hits.slice(0, 9).map((j) => (
            <CellLink key={j.id} reveal={false} cell={{ id: j.id, label: j.label, ill: j.ill, span: '', note: j.note }} />
          ))}
        </div>
      ) : (
        <p className="d-empty">Nothing here matches that yet. <a href="/all-tools/">See every tool</a>.</p>
      )}

      <p className="d-more">
        <a href="/all-tools/">See all tools</a>
      </p>
    </div>
  );
}

/* ── E: plain-language rows ───────────────────────────────────────────────── */

function DirectionE() {
  const rows = JOBS.slice(0, 7);
  return (
    <div className="dir dir-e">
      <header className="e-hero">
        <h1>What do you want to do?</h1>
        <p>Pick a job. Each one opens a page that does it here, in this tab, with nothing sent anywhere.</p>
      </header>

      <div className="e-list">
        {rows.map((j) => (
          <a key={j.id} href={pageById(j.id).path} className="e-row">
            <span className="e-row-ill">
              <Ill name={j.ill} className="ill" />
            </span>
            <span>
              <span className="e-row-label">{j.label}</span>
              <span className="e-row-hint">{j.note}</span>
            </span>
            <span className="e-row-arrow" aria-hidden="true">→</span>
          </a>
        ))}
      </div>

      <p className="d-more">
        <a href="/all-tools/">See all tools</a>
      </p>
    </div>
  );
}

/* ── F: even small grid ───────────────────────────────────────────────────── */

function DirectionF() {
  const tiles = JOBS.slice(0, 8);
  return (
    <div className="dir dir-f">
      <header className="f-hero">
        <h1>Simple tools for everyday files.</h1>
        <p>Merge a PDF, shrink a photo, sign a page. Nothing is uploaded and nothing is kept.</p>
      </header>

      <div className="f-grid">
        {tiles.map((j) => (
          <CellLink key={j.id} cell={{ id: j.id, label: j.label, ill: j.ill, span: '' }} />
        ))}
      </div>

      <p className="d-more">
        <a href="/all-tools/">See all tools</a>
      </p>
    </div>
  );
}

/* ── G, H, I: abstract, space-filling, still obvious to use ───────────────── */

function GArt() {
  return (
    <svg className="g-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="g-warm" cx="0.72" cy="0.3" r="0.66">
          <stop offset="0" stopColor="var(--i1)" stopOpacity="0.6" />
          <stop offset="1" stopColor="var(--i1)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="g-cool" cx="0.16" cy="0.84" r="0.62">
          <stop offset="0" stopColor="var(--i2)" stopOpacity="0.46" />
          <stop offset="1" stopColor="var(--i2)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="g-band" x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor="var(--i3)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--i1)" stopOpacity="0.06" />
        </linearGradient>
        <pattern id="g-dots" width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="1.6" cy="1.6" r="1.6" fill="var(--ink)" fillOpacity="0.18" />
        </pattern>
      </defs>
      <rect width="1440" height="900" fill="var(--paper)" />
      <rect width="1440" height="900" fill="url(#g-warm)" />
      <rect width="1440" height="900" fill="url(#g-cool)" />
      <path className="g-drift" d="M-80 700 C 240 570 470 810 820 670 S 1300 550 1520 710 L1520 950 L-80 950 Z" fill="url(#g-band)" />
      <g className="g-spin">
        {[130, 200, 270, 340, 410].map((r) => (
          <circle key={r} cx="720" cy="452" r={r} fill="none" stroke="var(--ink)" strokeOpacity="0.12" strokeWidth="1" />
        ))}
        <circle cx="720" cy="452" r="70" fill="none" stroke="var(--ink)" strokeOpacity="0.2" strokeWidth="1.2" />
      </g>
      <circle cx="720" cy="452" r="6" fill="var(--i1)" />
      <rect x="1120" y="560" width="320" height="340" fill="url(#g-dots)" />
    </svg>
  );
}

function DirectionG() {
  const tools = JOBS.slice(0, 6);
  return (
    <div className="dir dir-g">
      <section className="g-stage">
        <GArt />
        <div className="g-inner">
          <header className="g-head">
            <p className="g-kicker">Everything runs in this tab</p>
            <h1>Pick the job. The file never leaves your device.</h1>
          </header>
          <div className="g-foot">
            <p className="g-promise">
              Nothing is uploaded and nothing is kept. <a href="/all-tools/">See all tools</a>
            </p>
            <nav className="g-tools" aria-label="Common jobs">
              {tools.map((j) => (
                <a key={j.id} href={pageById(j.id).path} className="g-tool">
                  <span>{j.label}</span>
                  <span className="g-arrow" aria-hidden="true">&#8594;</span>
                </a>
              ))}
            </nav>
          </div>
        </div>
      </section>
    </div>
  );
}

function HArt() {
  return (
    <svg className="h-art" viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="h-warm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--i1)" stopOpacity="0.8" />
          <stop offset="1" stopColor="var(--i3)" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient id="h-cool" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--i2)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--i2)" stopOpacity="0.04" />
        </linearGradient>
        <radialGradient id="h-sun" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="var(--i3)" stopOpacity="0.65" />
          <stop offset="1" stopColor="var(--i3)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="760" fill="var(--paper)" />
      <circle className="h-float" cx="1290" cy="60" r="430" fill="url(#h-warm)" />
      <circle className="h-float-slow" cx="90" cy="720" r="340" fill="url(#h-cool)" />
      <circle cx="1320" cy="540" r="210" fill="url(#h-sun)" />
      <g className="h-ring">
        <circle cx="1170" cy="300" r="300" fill="none" stroke="var(--ink)" strokeOpacity="0.16" strokeWidth="1" />
        <circle cx="1170" cy="300" r="362" fill="none" stroke="var(--ink)" strokeOpacity="0.1" strokeWidth="1" />
        <circle cx="1170" cy="300" r="436" fill="none" stroke="var(--ink)" strokeOpacity="0.07" strokeWidth="1" />
      </g>
      <path d="M-40 640 L540 -40" stroke="var(--ink)" strokeOpacity="0.08" strokeWidth="1.5" />
      <path d="M-40 730 L640 -40" stroke="var(--ink)" strokeOpacity="0.05" strokeWidth="1.5" />
    </svg>
  );
}

function DirectionH() {
  const rows = JOBS.slice(0, 6);
  return (
    <div className="dir dir-h">
      <section className="h-stage">
        <HArt />
        <div className="h-inner">
          <h1 className="h-head">
            Files,
            <br />
            handled.
          </h1>
          <p className="h-promise">Merge a PDF, shrink a photo, sign a page. Nothing is uploaded and nothing is kept.</p>
        </div>
      </section>
      <nav className="h-rows" aria-label="Common jobs">
        {rows.map((j) => (
          <a key={j.id} href={pageById(j.id).path} className="h-row">
            <span className="h-row-label">{j.label}</span>
            <span className="h-row-note">{j.note}</span>
            <span className="h-row-arrow" aria-hidden="true">&#8594;</span>
          </a>
        ))}
      </nav>
      <p className="h-more">
        <a href="/all-tools/">See all tools</a>
      </p>
    </div>
  );
}

function DirectionI() {
  const fields = JOBS.slice(0, 6);
  return (
    <div className="dir dir-i">
      <header className="i-head">
        <h1>What are you working with?</h1>
        <p>Nothing is uploaded and nothing is kept. Pick a job and it opens here, in this tab.</p>
      </header>
      <nav className="i-fields" aria-label="Common jobs">
        {fields.map((j, n) => (
          <a key={j.id} href={pageById(j.id).path} className={`i-field i-field-${n + 1}`}>
            <span className="i-field-label">{j.label}</span>
            <span className="i-field-note">{j.note}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

/* ── the preview shell ────────────────────────────────────────────────────── */

export default function PreviewApp({ dir }: { dir: Dir }) {
  const { resolved, setChoice } = useTheme();
  useReveal();
  const meta = LABELS[dir];
  return (
    <div className="preview">
      <style>{CSS}</style>
      <div className="bar">
        <div className="bar-left">
          <span className="bar-tag">Preview</span>
          <strong>{meta.name}</strong>
          <span className="bar-line">{meta.line}</span>
        </div>
        <div className="bar-right">
          {DIRS.map((d) => (
            <a key={d} href={`/preview/${d}/`} className={d === dir ? 'switch on' : 'switch'} aria-current={d === dir ? 'page' : undefined}>
              {d.toUpperCase()}
            </a>
          ))}
          <button type="button" className="switch" onClick={() => setChoice(resolved === 'dark' ? 'light' : 'dark')} aria-label="Switch theme">
            {resolved === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      {dir === 'a' && <DirectionA />}
      {dir === 'b' && <DirectionB />}
      {dir === 'c' && <DirectionC />}
      {dir === 'd' && <DirectionD />}
      {dir === 'e' && <DirectionE />}
      {dir === 'f' && <DirectionF />}
      {dir === 'g' && <DirectionG />}
      {dir === 'h' && <DirectionH />}
      {dir === 'i' && <DirectionI />}

      <p className="foot">Preview only. Nothing on this page is linked from the site.</p>
    </div>
  );
}

const CSS = `
.preview { --ink: #1c1917; --paper: #fdfbf6; --card: #ffffff; --edge: #e7e2d6; --muted: #6b6560;
  --i1: #f0653a; --i2: #2f6df6; --i3: #f7c948;
  background: var(--paper); color: var(--ink); min-height: 100vh;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; }
:root[data-theme='dark'] .preview { --ink: #f4efe4; --paper: #100e0c; --card: #191512; --edge: #2c2620; --muted: #a49c90;
  --i1: #ff7a4d; --i2: #7d9dff; --i3: #ffd15c; }
.preview .bar { position: sticky; top: 0; z-index: 30; display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center;
  justify-content: space-between; padding: 10px 20px; background: var(--card); border-bottom: 1px solid var(--edge); }
.preview .bar-left { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; min-width: 0; }
.preview .bar-tag { font: 600 11px/1 ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--muted);
  border: 1px solid var(--edge); border-radius: 999px; padding: 5px 9px; }
.preview .bar-left strong { font-size: 14px; }
.preview .bar-line { font-size: 13px; color: var(--muted); }
.preview .bar-right { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
.preview .switch { font: 600 12px/1 ui-monospace, monospace; padding: 7px 11px; border-radius: 8px; border: 1px solid var(--edge);
  color: var(--ink); background: transparent; cursor: pointer; text-decoration: none; }
.preview .switch.on { background: var(--ink); color: var(--paper); border-color: var(--ink); }
.preview .dir { max-width: 1240px; margin: 0 auto; padding: 34px 20px 26px; }
.preview .foot { max-width: 1240px; margin: 0 auto; padding: 0 20px 40px; font-size: 12.5px; color: var(--muted); }

/* shared cell */
.preview .cell { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; min-height: 156px;
  padding: 14px; border-radius: 16px; background: var(--card); border: 1px solid var(--edge); overflow: hidden;
  text-decoration: none; color: inherit; transition: transform 170ms cubic-bezier(.2,.7,.3,1), box-shadow 170ms, border-color 170ms; }
.preview .cell:hover { transform: translateY(-3px); border-color: color-mix(in srgb, var(--ink) 22%, var(--edge));
  box-shadow: 0 14px 26px -18px rgba(0,0,0,.5); }
.preview .cell-ill { position: absolute; inset: 12px 12px 46px 12px; display: grid; place-items: center; color: var(--ink); }
.preview .ill { width: 100%; height: 100%; transition: transform 220ms cubic-bezier(.2,.7,.3,1); }
.preview .cell:hover .ill { transform: rotate(-2.2deg) scale(1.04); }
.preview .cell-label { font-size: 14px; font-weight: 650; letter-spacing: -.01em; }
.preview .cell-note { font-size: 12.5px; color: var(--muted); }
.preview [data-reveal] { opacity: 0; transform: translateY(8px); transition: opacity 180ms ease, transform 180ms ease; }
.preview [data-reveal].in { opacity: 1; transform: none; }

/* MCP */
.preview .mcp { display: flex; flex-direction: column; gap: 7px; }
.preview .mcp-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.preview .mcp-kicker { font: 600 11px/1 ui-monospace, monospace; letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
.preview .mcp-copy { font: 600 11.5px/1 ui-sans-serif, system-ui, sans-serif; padding: 6px 10px; border-radius: 7px;
  border: 1px solid var(--edge); background: transparent; color: var(--ink); cursor: pointer; }
.preview .mcp-copy:hover { border-color: color-mix(in srgb, var(--ink) 30%, var(--edge)); }
.preview .mcp-url { font: 500 12.5px/1.35 ui-monospace, monospace; word-break: break-all; background: none; padding: 0; }
.preview .mcp-line { font-size: 12.5px; color: var(--muted); max-width: 44ch; }
.preview .mcp-compact .mcp-line { max-width: 60ch; }

/* D, E, F: for people with a file to deal with, not people who like tools */
.preview .dir-d, .preview .dir-e, .preview .dir-f { max-width: 940px; }
.preview .dir-d .cell-ill, .preview .dir-f .cell-ill { position: static; inset: auto; height: 46px; }
.preview .d-hero, .preview .f-hero { text-align: center; padding: 30px 0 6px; }
.preview .e-hero { padding: 34px 0 6px; }
.preview .d-hero h1, .preview .e-hero h1, .preview .f-hero h1 {
  font-size: clamp(25px, 3.2vw, 36px); line-height: 1.1; letter-spacing: -.02em; font-weight: 650; }
.preview .d-hero p, .preview .e-hero p, .preview .f-hero p {
  margin-top: 10px; font-size: 15px; line-height: 1.5; color: var(--muted); }
.preview .e-hero p, .preview .f-hero p { max-width: 54ch; }
.preview .f-hero p { margin-left: auto; margin-right: auto; }

.preview .d-search { display: flex; align-items: center; gap: 10px; margin: 22px auto 0; max-width: 520px; height: 52px;
  padding: 0 14px; border: 1px solid var(--edge); border-radius: 12px; background: var(--card); }
.preview .d-search:focus-within { border-color: color-mix(in srgb, var(--ink) 30%, var(--edge)); }
.preview .d-search-icon { width: 20px; height: 20px; flex: none; color: var(--muted); }
.preview .d-search-icon .ill { width: 20px; height: 20px; }
.preview .d-search input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; font: inherit;
  font-size: 15px; color: var(--ink); }
.preview .d-search input::placeholder { color: var(--muted); }

.preview .d-grid, .preview .f-grid { display: grid; gap: 14px; margin-top: 26px; grid-template-columns: minmax(0,1fr); }
.preview .f-grid { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; }
@media (min-width: 620px) { .preview .d-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } }
@media (min-width: 900px) { .preview .d-grid { grid-template-columns: repeat(3, minmax(0,1fr)); } }
@media (min-width: 820px) { .preview .f-grid { grid-template-columns: repeat(4, minmax(0,1fr)); } }
.preview .d-grid .cell, .preview .f-grid .cell { align-items: center; justify-content: center; text-align: center;
  gap: 9px; padding: 16px 12px; min-height: 156px; }
.preview .d-grid .cell-label, .preview .f-grid .cell-label { font-size: 15px; font-weight: 600; letter-spacing: -.005em; }
.preview .d-grid .cell-note { font-size: 12.5px; color: var(--muted); line-height: 1.35; }
.preview .f-grid .cell { min-height: 168px; border-radius: 14px; }
.preview .f-grid .cell-label { font-size: 14.5px; font-weight: 550; color: color-mix(in srgb, var(--ink) 88%, var(--muted)); }

.preview .e-list { max-width: 680px; margin-top: 26px; border-top: 1px solid var(--edge); }
.preview .e-row { display: grid; grid-template-columns: 46px minmax(0,1fr) 16px; align-items: center; gap: 18px;
  padding: 19px 4px; border-bottom: 1px solid var(--edge); text-decoration: none; color: inherit;
  transition: background 160ms ease; }
.preview .e-row:hover { background: color-mix(in srgb, var(--ink) 4%, transparent); }
.preview .e-row-ill { width: 42px; height: 30px; color: var(--ink); }
.preview .e-row-label { display: block; font-size: 16.5px; font-weight: 600; letter-spacing: -.01em; }
.preview .e-row-hint { display: block; margin-top: 3px; font-size: 13px; color: var(--muted); }
.preview .e-row-arrow { color: var(--muted); font-size: 15px; }

.preview .d-more { margin-top: 22px; text-align: center; font-size: 14px; }
.preview .dir-e .d-more { max-width: 680px; text-align: left; padding-left: 4px; }
.preview .d-more a { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
.preview .d-empty { margin-top: 26px; text-align: center; font-size: 14px; color: var(--muted); }
.preview .d-empty a { color: var(--ink); }


/* sections */
.preview .sections { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 22px; padding-top: 14px; border-top: 1px solid var(--edge); }
.preview .sections a { font-size: 12.5px; color: var(--muted); text-decoration: none; }
.preview .sections a:hover { color: var(--ink); }

/* A */
.preview .hero-a { display: grid; grid-template-columns: minmax(0,1fr) 260px; gap: 18px; align-items: center; margin-bottom: 18px; }
.preview .hero-a h1 { font-size: clamp(28px, 4vw, 44px); line-height: 1.03; letter-spacing: -.035em; font-weight: 700; max-width: 18ch; }
.preview .hero-a p { margin-top: 10px; font-size: 15px; color: var(--muted); max-width: 46ch; }
.preview .hero-ill { color: var(--ink); align-self: end; }
.preview .cell.lg\:col-span-2 .ill { transform: scale(1.12); }
.preview .cell.lg\:col-span-2:hover .ill { transform: rotate(-2.2deg) scale(1.17); }
.preview .grid-a { display: grid; gap: 12px; grid-template-columns: minmax(0,1fr); }
@media (min-width: 640px) { .preview .grid-a { grid-template-columns: repeat(2, minmax(0,1fr)); grid-auto-rows: 168px; } }
@media (min-width: 1024px) { .preview .grid-a { grid-template-columns: repeat(4, minmax(0,1fr)); grid-auto-rows: 168px; } }
@media (max-width: 639px) { .preview .grid-a .cell { min-height: 150px; } }
/* On a phone the grid is the hero: the headline gets the whole width */
@media (max-width: 759px) { .preview .hero-a { grid-template-columns: minmax(0,1fr); } .preview .hero-ill { display: none; } }
.preview .cell-mcp { justify-content: center; }

/* B */
.preview .hero-b { display: grid; grid-template-columns: minmax(0,1fr); gap: 26px; align-items: center; padding: 26px 0 34px; }
@media (min-width: 900px) { .preview .hero-b { grid-template-columns: minmax(0,1fr) minmax(0,1.05fr); } }
.preview .hero-b h1 { font-size: clamp(32px, 5vw, 58px); line-height: 1.02; letter-spacing: -.04em; font-weight: 700; max-width: 15ch; }
.preview .hero-b p { margin-top: 14px; font-size: 16px; line-height: 1.55; color: var(--muted); max-width: 40ch; }
.preview .hero-b-link { display: inline-block; margin-top: 18px; font-size: 14px; font-weight: 600; color: var(--ink); text-decoration: none; border-bottom: 1px solid var(--ink); padding-bottom: 2px; }
.preview .hero-b-art { color: var(--ink); background: color-mix(in srgb, var(--i1) 12%, var(--card)); border-radius: 22px; padding: 26px; }
.preview .band-b { display: grid; gap: 14px; grid-template-columns: minmax(0,1fr); margin-bottom: 14px; }
@media (min-width: 760px) { .preview .band-b { grid-template-columns: repeat(3, minmax(0,1fr)); } }
.preview .band-b-two { grid-template-columns: repeat(2, minmax(0,1fr)); }
.preview .band-b-mcp { grid-template-columns: minmax(0,1fr); }
.preview .cell-tall { min-height: 240px; }
.preview .cell-mid { min-height: 190px; }
.preview .cell-wide { grid-column: span 2; }
.preview .also-b { margin: 18px 0 4px; font-size: 13px; color: var(--muted); }
.preview .also-b a { color: var(--ink); text-decoration: none; border-bottom: 1px solid color-mix(in srgb, var(--ink) 35%, transparent); }
.preview .also-b .dot { padding: 0 7px; opacity: .5; }

/* C */
.preview .hero-c { padding: 24px 0 26px; border-bottom: 1px solid var(--edge); margin-bottom: 16px; }
.preview .hero-c-kicker { font: 600 11px/1 ui-monospace, monospace; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); }
.preview .hero-c h1 { margin-top: 12px; font-size: clamp(26px, 3.6vw, 40px); line-height: 1.06; letter-spacing: -.03em; font-weight: 700; max-width: 22ch; }
.preview .hero-c-sub { margin-top: 10px; font-size: 14px; color: var(--muted); max-width: 62ch; }
.preview .dir-c { --i1: #1f4fd8; --i2: #1f4fd8; --i3: #9db4f5;
  background-image: repeating-linear-gradient(0deg, color-mix(in srgb, var(--ink) 6%, transparent) 0 1px, transparent 1px 22px),
                    repeating-linear-gradient(90deg, color-mix(in srgb, var(--ink) 6%, transparent) 0 1px, transparent 1px 22px);
  background-position: 0 0; border-radius: 4px; }
:root[data-theme='dark'] .preview .dir-c { --i1: #7f9cff; --i2: #7f9cff; --i3: #35507f; }
.preview .grid-c { display: grid; gap: 8px; grid-template-columns: minmax(0,1fr); }
@media (min-width: 640px) { .preview .grid-c { grid-template-columns: repeat(3, minmax(0,1fr)); grid-auto-rows: 178px; } }
@media (min-width: 1024px) { .preview .grid-c { grid-template-columns: repeat(6, minmax(0,1fr)); grid-auto-rows: 178px; } }
@media (max-width: 639px) { .preview .grid-c .cell { min-height: 150px; } }
.preview .dir-c .cell { border-radius: 3px; background:
  linear-gradient(var(--card), var(--card)) padding-box,
  repeating-linear-gradient(0deg, color-mix(in srgb, var(--i1) 12%, transparent) 0 1px, transparent 1px 18px) border-box; }
.preview .dir-c .cell-label { font: 600 12px/1.3 ui-monospace, monospace; letter-spacing: .04em; text-transform: uppercase; }
.preview .dir-c .cell-note { font: 500 11.5px/1.3 ui-monospace, monospace; }

/* G, H, I: the whole viewport, abstract, still obvious */
.preview .dir-g, .preview .dir-h, .preview .dir-i { max-width: none; padding: 0; }

/* G — one abstract canvas, the jobs as small labels on it */
.preview .g-stage { position: relative; overflow: hidden; min-height: min(820px, calc(100svh - 49px)); }
.preview .g-art { position: absolute; inset: 0; width: 100%; height: 100%; }
.preview .g-inner { position: relative; min-height: inherit; display: flex; flex-direction: column;
  justify-content: space-between; gap: 48px; padding: clamp(40px, 6vw, 76px) clamp(20px, 5vw, 72px) clamp(26px, 3vw, 40px); }
.preview .g-kicker { font: 600 11.5px/1 ui-monospace, monospace; letter-spacing: .16em; text-transform: uppercase;
  color: color-mix(in srgb, var(--ink) 60%, transparent); }
.preview .g-head { text-align: center; }
.preview .g-head h1 { margin: 16px auto 0; max-width: 19ch; font-size: clamp(31px, 5.4vw, 68px); line-height: 1.02;
  letter-spacing: -.038em; font-weight: 680; }
.preview .g-foot { align-items: stretch; }
.preview .g-promise { text-align: center; }
.preview .g-foot { display: flex; flex-direction: column; gap: 18px; }
.preview .g-promise { font-size: 13.5px; color: color-mix(in srgb, var(--ink) 68%, transparent); }
.preview .g-promise a { color: var(--ink); text-decoration: none; border-bottom: 1px solid color-mix(in srgb, var(--ink) 40%, transparent); }
.preview .g-tools { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0 clamp(10px, 2vw, 30px);
  border-top: 1px solid color-mix(in srgb, var(--ink) 20%, transparent); }
.preview .g-tool { display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 16px 0 0; text-decoration: none; color: var(--ink); font-size: 14.5px; font-weight: 600; letter-spacing: -.012em; }
.preview .g-tool:hover { color: color-mix(in srgb, var(--ink) 62%, transparent); }
.preview .g-arrow { color: color-mix(in srgb, var(--ink) 45%, transparent); font-size: 13px; transition: transform 180ms ease; }
.preview .g-tool:hover .g-arrow { transform: translateX(3px); }
.preview .g-spin { transform-origin: 720px 452px; animation: g-turn 120s linear infinite; }
.preview .g-drift { animation: g-breathe 24s ease-in-out infinite alternate; transform-origin: 50% 100%; }
@keyframes g-turn { to { transform: rotate(360deg); } }
@keyframes g-breathe { from { transform: translateY(0) scaleY(1); } to { transform: translateY(-14px) scaleY(1.05); } }
@media (max-width: 899px) {
  .preview .g-tools { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 22px; }
  .preview .g-tool { padding: 14px 0; border-bottom: 1px solid color-mix(in srgb, var(--ink) 10%, transparent); }
  .preview .g-inner { min-height: auto; gap: 34px; }
  .preview .g-stage { min-height: 0; }
  .preview .g-art { opacity: .8; }
}

/* H — oversized forms off the edges, one huge headline, wide rows */
.preview .h-stage { position: relative; overflow: hidden; padding: clamp(60px, 11vh, 120px) 0 clamp(52px, 9vh, 104px); }
.preview .h-art { position: absolute; inset: 0; width: 100%; height: 100%; }
.preview .h-inner { position: relative; padding: 0 clamp(20px, 5vw, 72px); }
.preview .h-head { font-size: clamp(56px, 13.5vw, 190px); line-height: .84; letter-spacing: -.055em; font-weight: 720; }
.preview .h-promise { margin-top: clamp(18px, 2.4vw, 28px); max-width: 42ch; font-size: clamp(14px, 1.25vw, 17px);
  line-height: 1.5; color: color-mix(in srgb, var(--ink) 72%, transparent); }
.preview .h-rows { display: grid; }
.preview .h-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr) 44px; align-items: center;
  gap: clamp(14px, 2vw, 28px); padding: clamp(20px, 2.4vw, 30px) clamp(20px, 5vw, 72px);
  border-top: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); text-decoration: none; color: inherit;
  transition: background 180ms ease; }
.preview .h-row:hover { background: color-mix(in srgb, var(--ink) 5%, transparent); }
.preview .h-row-label { font-size: clamp(19px, 2.1vw, 30px); font-weight: 650; letter-spacing: -.022em; }
.preview .h-row-note { font-size: 14px; color: var(--muted); }
.preview .h-row-arrow { justify-self: end; color: color-mix(in srgb, var(--ink) 45%, transparent); transition: transform 180ms ease; }
.preview .h-row:hover .h-row-arrow { transform: translateX(4px); }
.preview .h-more { padding: 18px clamp(20px, 5vw, 72px) 0; font-size: 14px; }
.preview .h-more a { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
.preview .h-float { animation: h-drift 30s ease-in-out infinite alternate; transform-origin: 1290px 60px; }
.preview .h-float-slow { animation: h-drift 44s ease-in-out infinite alternate-reverse; transform-origin: 90px 720px; }
.preview .h-ring { animation: g-turn 160s linear infinite; transform-origin: 1170px 300px; }
@keyframes h-drift { from { transform: translate(0, 0) scale(1); } to { transform: translate(-26px, 18px) scale(1.04); } }
@media (max-width: 720px) {
  .preview .h-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; }
  .preview .h-row-label { flex: 1 1 auto; }
  .preview .h-row-arrow { order: 2; margin-left: auto; }
  .preview .h-row-note { order: 3; flex: 1 1 100%; }
  .preview .h-art { opacity: .55; }
}

/* I — abstract colour fields, edge to edge, no borders */
.preview .i-head { padding: clamp(40px, 7vh, 84px) clamp(20px, 5vw, 72px) clamp(24px, 3.4vh, 44px); }
.preview .i-head h1 { max-width: 18ch; font-size: clamp(30px, 4.8vw, 60px); line-height: 1.02; letter-spacing: -.038em; font-weight: 680; }
.preview .i-head p { margin-top: 14px; max-width: 56ch; font-size: 14.5px; color: var(--muted); }
.preview .i-fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: minmax(230px, 33vh); }
.preview .i-field { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px;
  padding: clamp(18px, 2vw, 28px); text-decoration: none; color: var(--ink);
  transition: filter 200ms ease; }
.preview .i-field:hover { filter: saturate(1.08) brightness(1.03); }
.preview .i-field-label { font-size: clamp(17px, 1.55vw, 22px); font-weight: 650; letter-spacing: -.018em; }
.preview .i-field-note { font-size: 12.5px; color: color-mix(in srgb, var(--ink) 64%, transparent); }
.preview .i-field-1 { background:
  radial-gradient(120% 90% at 15% 10%, color-mix(in srgb, var(--i3) 60%, transparent) 0%, transparent 60%),
  linear-gradient(155deg, color-mix(in srgb, var(--i1) 42%, var(--paper)) 0%, color-mix(in srgb, var(--i1) 8%, var(--paper)) 100%); }
.preview .i-field-2 { background:
  radial-gradient(90% 80% at 85% 20%, color-mix(in srgb, var(--i2) 52%, transparent) 0%, transparent 62%),
  linear-gradient(20deg, color-mix(in srgb, var(--i2) 26%, var(--paper)) 0%, color-mix(in srgb, var(--i3) 24%, var(--paper)) 100%); }
.preview .i-field-3 { background:
  radial-gradient(110% 100% at 30% 0%, color-mix(in srgb, var(--i2) 34%, transparent) 0%, transparent 70%),
  linear-gradient(200deg, color-mix(in srgb, var(--i3) 46%, var(--paper)) 0%, color-mix(in srgb, var(--paper) 92%, var(--i2)) 100%); }
.preview .i-field-4 { background:
  repeating-linear-gradient(135deg, color-mix(in srgb, var(--ink) 4%, transparent) 0 10px, transparent 10px 20px),
  linear-gradient(160deg, color-mix(in srgb, var(--i2) 40%, var(--paper)) 0%, color-mix(in srgb, var(--i1) 16%, var(--paper)) 100%); }
.preview .i-field-5 { background:
  radial-gradient(80% 70% at 70% 85%, color-mix(in srgb, var(--i1) 44%, transparent) 0%, transparent 66%),
  linear-gradient(120deg, color-mix(in srgb, var(--i3) 34%, var(--paper)) 0%, color-mix(in srgb, var(--i2) 20%, var(--paper)) 100%); }
.preview .i-field-6 { background:
  repeating-linear-gradient(0deg, color-mix(in srgb, var(--ink) 5%, transparent) 0 1px, transparent 1px 14px),
  linear-gradient(210deg, color-mix(in srgb, var(--i1) 30%, var(--paper)) 0%, color-mix(in srgb, var(--i3) 40%, var(--paper)) 100%); }
@media (max-width: 899px) {
  .preview .i-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(180px, 26vh); }
}
@media (max-width: 560px) {
  .preview .i-fields { grid-template-columns: minmax(0, 1fr); grid-auto-rows: minmax(150px, auto); }
  .preview .i-field { padding: 20px 22px; min-height: 148px; }
}

@media (prefers-reduced-motion: reduce) {
  .preview .cell, .preview .ill, .preview [data-reveal], .preview .g-spin, .preview .g-drift,
  .preview .h-float, .preview .h-float-slow, .preview .h-ring { animation: none !important; transition: none !important; }
  .preview [data-reveal] { opacity: 1; transform: none; }
  .preview .cell:hover { transform: none; }
  .preview .cell:hover .ill { transform: none; }
}
`;
