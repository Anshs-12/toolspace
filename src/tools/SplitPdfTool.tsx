import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageCount } from '@/lib/pdfMerge';
import { splitPdf, type SplitMode, type SplitPart } from '@/lib/pdfSplit';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, StatusLine, downloadFile, formatBytes } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const MODES: { value: SplitMode; label: string }[] = [
  { value: 'ranges', label: 'Ranges' },
  { value: 'every', label: 'Every N pages' },
  { value: 'each', label: 'Single pages' },
  { value: 'extract', label: 'Extract' },
];

const HINTS: Record<SplitMode, string> = {
  ranges: 'One file per part: 1-3, 5, 8-10',
  every: 'One file per group of pages',
  each: 'One file per page',
  extract: 'One file with these pages, in this order: 2-4, 1',
};

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-del';

export default function SplitPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState<number | null>(null);
  const [mode, setMode] = useSaved<SplitMode>('mode', 'ranges', (v) => MODES.some((m) => m.value === v));
  const [ranges, setRanges] = useSaved('ranges', '1-2');
  const [every, setEvery] = useSaved('every', 2);
  const [list, setList] = useSaved('pages', '1-3');
  const [parts, setParts] = useState<SplitPart[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setParts(null);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const count = await pdfPageCount(data);
      setFile(picked);
      setBytes(data);
      setPages(count);
    } catch {
      setFile(null);
      setBytes(null);
      setPages(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const run = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const result = await splitPdf(bytes, { mode, ranges, every, pages: list }, { name: file.name });
      setParts(result);
      if (!result.length) setError('Nothing to split');
    } catch (e) {
      setParts(null);
      setError(e instanceof Error ? e.message : 'The split failed');
    }
    setBusy(false);
  };

  const downloadAll = async () => {
    for (const part of parts ?? []) {
      downloadFile(new Blob([part.bytes as unknown as BlobPart], { type: 'application/pdf' }), part.name, 'application/pdf');
      await new Promise((r) => setTimeout(r, 350));
    }
  };

  useToolRun(parts ? `${mode}\u0000${parts.length}\u0000${parts.map((p) => p.pages.length).join('-')}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('report.pdf', 5));
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      {!file ? (
        <div className="p-4">
          <div
            onDragOver={(e) => {
              if (![...e.dataTransfer.types].includes('Files')) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
            }}
            onDrop={(e) => {
              e.preventDefault();
              const picked = [...e.dataTransfer.files].find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
              if (picked) void take(picked);
              else toast.error('Drop a PDF file');
            }}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center"
          >
            <FileUp className="size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-[13.5px]">
              Drop a PDF here, or{' '}
              <label className="cursor-pointer font-medium underline underline-offset-4">
                choose a file
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  aria-label="Choose a PDF"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) void take(picked);
                  }}
                />
              </label>
            </p>
            <LinkInput onFile={take} hint="Paste a direct link to a PDF." />
            <p className="font-mono text-[11.5px] text-faint">PDF only · read on your device</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="split-source">
            <span>
              {file.name} · {pages?.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <Choice label="How to split" value={mode} onChange={setMode} options={MODES} />
            {mode === 'every' ? (
              <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
                Pages per file
                <input
                  type="number"
                  min={1}
                  value={every}
                  aria-label="Pages per file"
                  onChange={(e) => setEvery(Number(e.target.value))}
                  className={`${field} w-20`}
                />
              </label>
            ) : mode === 'each' ? null : (
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
                {mode === 'ranges' ? 'Parts' : 'Pages to keep'}
                <input
                  value={mode === 'ranges' ? ranges : list}
                  onChange={(e) => (mode === 'ranges' ? setRanges(e.target.value) : setList(e.target.value))}
                  aria-label={mode === 'ranges' ? 'Page ranges' : 'Pages to keep'}
                  placeholder={HINTS[mode]}
                  className={field}
                />
              </label>
            )}
            <Button size="sm" onClick={() => void run()} disabled={busy}>
              Split
            </Button>
          </div>
          <StatusLine tone="muted">{HINTS[mode]}</StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}

      {parts && parts.length > 0 && (
        <>
          <div className="flex items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="split-summary">
            <span>
              {parts.length} file{parts.length === 1 ? '' : 's'} · {parts.reduce((n, p) => n + p.pages.length, 0)} pages in total
            </span>
            <div className="ml-auto">
              <Button variant="outline" size="sm" onClick={() => void downloadAll()}>
                <Download /> Download all
              </Button>
            </div>
          </div>
          <ul className="divide-y" aria-label="Split files">
            {parts.map((part) => (
              <li key={part.name} className="flex items-center gap-3 p-3" data-testid="split-part">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium" title={part.name}>
                    {part.name}
                  </p>
                  <p className="font-mono text-[12px] text-muted-foreground">
                    {part.pages.length} page{part.pages.length === 1 ? '' : 's'} · {formatBytes(part.bytes.length)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadFile(new Blob([part.bytes as unknown as BlobPart], { type: 'application/pdf' }), part.name, 'application/pdf')}
                >
                  <Download /> Download
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
