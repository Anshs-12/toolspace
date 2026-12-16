import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/lib/theme';
import { pageById, type PageId } from '@/site';
import { Ill, type IllName } from './illustrations';

/**
 * Three landing directions, for choosing one. Each is a whole page on its own
 * route (/preview/a, /preview/b, /preview/c), noindex, linked from nowhere on the
 * site. Nothing here is wired into the real landing.
 */

type Dir = 'a' | 'b' | 'c';

const MCP = 'https://toolspace.tech/mcp';

const LABELS: Record<Dir, { name: string; line: string }> = {
  a: { name: 'A · Illustrated bento', line: 'A dense mosaic of small cells, each with its own drawn object, so the grid reads as a bento box in one glance.' },
  b: { name: 'B · Editorial', line: 'One big drawn scene and very few cells, with the type doing the work and a lot of quiet space.' },
  c: { name: 'C · Line-art grid', line: 'A structured, blueprint-like grid: hairline rules, one accent, monospace labels and diagram drawings.' },
};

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

function CellLink({ cell, className = '' }: { cell: Cell; className?: string }) {
  const page = pageById(cell.id);
  return (
    <a href={page.path} className={`cell ${className}`} data-reveal>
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
          {(['a', 'b', 'c'] as Dir[]).map((d) => (
            <a key={d} href={`/preview/${d}`} className={d === dir ? 'switch on' : 'switch'} aria-current={d === dir ? 'page' : undefined}>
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
.preview .bar-right { display: flex; gap: 6px; }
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

@media (prefers-reduced-motion: reduce) {
  .preview .cell, .preview .ill, .preview [data-reveal] { transition: none !important; }
  .preview [data-reveal] { opacity: 1; transform: none; }
  .preview .cell:hover { transform: none; }
  .preview .cell:hover .ill { transform: none; }
}
`;
