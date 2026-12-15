import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageCount } from '@/lib/pdfMerge';
import { SHEETS, resizePdf, sheetSize, type ResizeOptions, type SheetName } from '@/lib/pdfResize';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const SHEET_CHOICES: { value: SheetName | 'custom'; label: string }[] = [
  { value: 'a4', label: 'A4' },
  { value: 'letter', label: 'Letter' },
  { value: 'legal', label: 'Legal' },
  { value: 'a3', label: 'A3' },
  { value: 'a5', label: 'A5' },
  { value: 'custom', label: 'Custom' },
];

const small =
  'h-9 w-[86px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const MM = 25.4 / 72;

export default function ResizePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [sheet, setSheet] = useSaved<SheetName | 'custom'>('sheet', 'a4', (v) => SHEET_CHOICES.some((s) => s.value === v));
  const [width, setWidth] = useSaved('width', '595');
  const [height, setHeight] = useSaved('height', '842');
  const [margin, setMargin] = useSaved('margin', '0');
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

  const options: ResizeOptions = { sheet, width: Number(width), height: Number(height), margin: Number(margin) };
  const target = sheetSize(options);
  const label = sheet === 'custom' ? 'your size' : SHEETS[sheet].label;

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const out = await resizePdf(bytes, options);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-resized.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  useToolRun(file ? `${sheet}\u0000${margin}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="resize-source">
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
            <Choice label="Page size" value={sheet} onChange={setSheet} options={SHEET_CHOICES} />
            {sheet === 'custom' && (
              <>
                <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
                  Width, pt
                  <input value={width} onChange={(e) => setWidth(e.target.value)} aria-label="Width" inputMode="numeric" className={small} />
                </label>
                <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
                  Height, pt
                  <input value={height} onChange={(e) => setHeight(e.target.value)} aria-label="Height" inputMode="numeric" className={small} />
                </label>
              </>
            )}
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Margin, pt
              <input value={margin} onChange={(e) => setMargin(e.target.value)} aria-label="Margin" inputMode="numeric" className={small} />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy}>
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {`Puts ${pageCount} page${pageCount === 1 ? '' : 's'} on ${label} (${Math.round(target.width)} × ${Math.round(target.height)} pt, ${Math.round(target.width * MM)} × ${Math.round(target.height * MM)} mm), each page scaled to fit and keeping its own way round`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
