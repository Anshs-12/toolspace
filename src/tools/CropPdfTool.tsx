import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { readPdfInfo } from '@/lib/pdfInfo';
import { cropBox, cropPdf, emptiesPage, keptSize, type CropMargins } from '@/lib/pdfCrop';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const small =
  'h-9 w-[74px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const MM = 25.4 / 72;

/** A sheet with the part that stays lit, so the margins can be seen before saving. */
function CropPreview({ size, rotation, margins }: { size: { width: number; height: number }; rotation: number; margins: CropMargins }) {
  const box = cropBox(size, rotation, margins);
  const shown = rotation % 180 === 0 ? size : { width: size.height, height: size.width };
  return (
    <svg viewBox={`0 0 ${shown.width} ${shown.height}`} className="h-[150px] w-auto text-muted-foreground" role="img" aria-label="The part of the page that stays">
      <rect x="1" y="1" width={shown.width - 2} height={shown.height - 2} rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
      {box && (
        <rect
          x={box.x + 0.5}
          y={shown.height - box.y - box.height + 0.5}
          width={box.width}
          height={box.height}
          fill="currentColor"
          fillOpacity="0.14"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="14 8"
        />
      )}
    </svg>
  );
}

export default function CropPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [size, setSize] = useState({ width: 595, height: 842 });
  const [rotation, setRotation] = useState(0);
  const [top, setTop] = useSaved('top', '0');
  const [right, setRight] = useSaved('right', '0');
  const [bottom, setBottom] = useSaved('bottom', '0');
  const [left, setLeft] = useSaved('left', '0');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const info = await readPdfInfo(data);
      if (!info.pageCount) throw new Error('no pages');
      const first = info.pages[0]!;
      setSize({ width: first.width, height: first.height });
      setRotation(first.rotation);
      setPageCount(info.pageCount);
      setFile(picked);
      setBytes(data);
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const margins: CropMargins = { top: Number(top), right: Number(right), bottom: Number(bottom), left: Number(left) };
  const shown = rotation % 180 === 0 ? size : { width: size.height, height: size.width };
  const kept = keptSize(shown, margins);
  const empty = emptiesPage(shown, margins);
  const touched = [top, right, bottom, left].some((v) => Number(v) > 0);

  const save = async () => {
    if (!bytes || !file || empty) return;
    setBusy(true);
    setError(null);
    try {
      const out = await cropPdf(bytes, margins);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-cropped.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  useToolRun(file ? `${touched ? 'cropped' : 'none'}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="crop-source">
            <span>
              {file.name} · {pageCount.toLocaleString()} page{pageCount === 1 ? '' : 's'} · {Math.round(shown.width)} × {Math.round(shown.height)} pt
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Top, pt
              <input value={top} onChange={(e) => setTop(e.target.value)} aria-label="Top" inputMode="decimal" className={small} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Right, pt
              <input value={right} onChange={(e) => setRight(e.target.value)} aria-label="Right" inputMode="decimal" className={small} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Bottom, pt
              <input value={bottom} onChange={(e) => setBottom(e.target.value)} aria-label="Bottom" inputMode="decimal" className={small} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Left, pt
              <input value={left} onChange={(e) => setLeft(e.target.value)} aria-label="Left" inputMode="decimal" className={small} />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              The same on every edge
              <input
                value=""
                onChange={(e) => {
                  const v = e.target.value;
                  setTop(v);
                  setRight(v);
                  setBottom(v);
                  setLeft(v);
                }}
                aria-label="The same on every edge"
                placeholder="e.g. 28"
                className={field}
              />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || empty || !touched}>
              <Download /> Save PDF
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <p className={cn('font-mono text-[12.5px]', empty ? 'text-del' : 'text-faint')} aria-live="polite" aria-label="What stays">
              {empty
                ? 'Those margins would leave nothing of the page'
                : touched
                  ? `Keeps ${Math.round(kept.width)} × ${Math.round(kept.height)} pt (${Math.round(kept.width * MM)} × ${Math.round(kept.height * MM)} mm) of ${Math.round(shown.width)} × ${Math.round(shown.height)} pt`
                  : 'Type a margin on any edge to trim it; 28 pt is about a centimetre'}
            </p>
            <div className="ml-auto">
              <CropPreview size={size} rotation={rotation} margins={margins} />
            </div>
          </div>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
