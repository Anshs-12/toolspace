import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageCount } from '@/lib/pdfMerge';
import {
  addPageNumbers,
  clampMargin,
  labelPosition,
  numberPlan,
  pageNumberText,
  type NumberFont,
  type NumberFormat,
  type NumberPosition,
} from '@/lib/pdfPageNumbers';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const FORMATS: { value: NumberFormat; label: string }[] = [
  { value: 'number', label: '1' },
  { value: 'numberOf', label: '1 of 5' },
  { value: 'pageNumber', label: 'Page 1' },
];

const POSITIONS: { value: NumberPosition; label: string }[] = [
  { value: 'bottom-center', label: 'Bottom centre' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'top-center', label: 'Top centre' },
  { value: 'top-left', label: 'Top left' },
  { value: 'top-right', label: 'Top right' },
];

const FONTS: { value: NumberFont; label: string }[] = [
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'Times', label: 'Times' },
  { value: 'Courier', label: 'Courier' },
];

/** The page drawn in the PDF's own coordinates, with the label where it will land. */
const SHEET = { width: 595, height: 842 };

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** The short boxes: one number each. */
const small =
  'h-9 w-[74px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

/**
 * A small A4 sheet with the label on it, where the label really lands: the spot
 * comes from labelPosition, the same function that places the text in the PDF.
 * The label is drawn larger than life so it can be read at this size.
 */
function PlacementPreview({ position, text, margin }: { position: NumberPosition; text: string; margin: number }) {
  const size = 44;
  // A close-enough advance width for a schematic; the PDF measures the real font.
  const width = text.length * size * 0.52;
  const spot = labelPosition(position, SHEET, width, size, clampMargin(margin));
  return (
    <svg viewBox={`0 0 ${SHEET.width} ${SHEET.height}`} className="h-[190px] w-auto text-muted-foreground" role="img" aria-label={`The number sits ${position.replace('-', ' ')}`}>
      <rect x="1" y="1" width={SHEET.width - 2} height={SHEET.height - 2} rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
      <text x={spot.x} y={SHEET.height - spot.y} fontSize={size} fill="currentColor" fontFamily="Helvetica, Arial, sans-serif">
        {text}
      </text>
    </svg>
  );
}

export default function AddPageNumbersTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [format, setFormat] = useSaved<NumberFormat>('format', 'number', (v) => FORMATS.some((f) => f.value === v));
  const [position, setPosition] = useSaved<NumberPosition>('position', 'bottom-center', (v) => POSITIONS.some((p) => p.value === v));
  const [font, setFont] = useSaved<NumberFont>('font', 'Helvetica', (v) => FONTS.some((f) => f.value === v));
  const [startAt, setStartAt] = useSaved('startAt', '1');
  const [fontSize, setFontSize] = useSaved('fontSize', '11');
  const [margin, setMargin] = useSaved('margin', '28');
  const [only, setOnly] = useSaved('pages', '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      setPageCount(await pdfPageCount(data));
      setFile(picked);
      setBytes(data);
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const start = /^\d+$/.test(startAt.trim()) ? Number(startAt.trim()) : NaN;

  const plan = (() => {
    if (!file || !Number.isFinite(start) || start < 1) return null;
    try {
      return numberPlan(pageCount, { pages: only, startAt: start });
    } catch {
      return null;
    }
  })();

  const save = async () => {
    if (!bytes || !file || !plan || plan.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const out = await addPageNumbers(bytes, { format, position, startAt: start, fontSize: Number(fontSize), margin: Number(margin), font, pages: only });
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-numbered.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  const first = plan?.[0];
  const last = plan?.[plan.length - 1];

  useToolRun(file ? `${format}\u0000${position}\u0000${font}\u0000${plan?.length ?? 'x'}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="numbers-source">
            <span>
              {file.name} · {pageCount.toLocaleString()} page{pageCount === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <Choice label="Style" value={format} onChange={setFormat} options={FORMATS} />
            <Choice label="Font" value={font} onChange={setFont} options={FONTS} />
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Size
              <input value={fontSize} onChange={(e) => setFontSize(e.target.value)} aria-label="Size" inputMode="numeric" className={small} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              From edge
              <input value={margin} onChange={(e) => setMargin(e.target.value)} aria-label="From edge" inputMode="numeric" className={small} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Start at
              <input value={startAt} onChange={(e) => setStartAt(e.target.value)} aria-label="Start at" inputMode="numeric" className={small} />
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              Only these pages (leave empty for all)
              <input value={only} onChange={(e) => setOnly(e.target.value)} aria-label="Only these pages" placeholder="2-4, 7" className={field} />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || !plan || plan.length === 0}>
              <Download /> Save PDF
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <Choice label="Where" value={position} onChange={setPosition} options={POSITIONS} />
            <div className="ml-auto">
              <PlacementPreview position={position} text={pageNumberText(format, Number.isFinite(start) ? start : 1, pageCount)} margin={Number(margin)} />
            </div>
          </div>

          <StatusLine tone={!plan || plan.length === 0 ? 'error' : 'muted'}>
            {!Number.isFinite(start) || start < 1
              ? 'Start at needs a whole number, like 1'
              : !plan || plan.length === 0
                ? 'Those pages are not in this PDF'
                : plan.length === 1
                  ? `Stamps page ${first!.page}, numbered ${first!.number}`
                  : `Stamps ${plan.length} of ${pageCount} pages, numbered ${first!.number} to ${last!.number}`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
