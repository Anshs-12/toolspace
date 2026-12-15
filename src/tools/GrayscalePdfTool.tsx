import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { rasterizePdf, rebuiltName, showSize, sizeChange } from '@/lib/pdfRaster';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const DPI = [
  { value: '120', label: '120 dpi · screen' },
  { value: '150', label: '150 dpi · normal print' },
  { value: '200', label: '200 dpi · small print' },
];

export default function GrayscalePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [dpi, setDpi] = useSaved('dpi', '150', (v) => DPI.some((d) => d.value === v));
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const count = await pdfPageTotal(data);
      if (!count) throw new Error('no pages');
      setFile(picked);
      setBytes(data);
      setPages(count);
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const convert = async () => {
    if (!bytes) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await rasterizePdf(bytes, { dpi: Number(dpi), quality: 0.85, gray: true }));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : 'The PDF could not be rebuilt');
    }
    setBusy(false);
  };

  const change = file && result ? sizeChange(file.size, result.length) : null;

  useToolRun(file ? dpi : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('sample.pdf', 3));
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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="gray-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'} · {showSize(file.size)}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => { setFile(null); setResult(null); }}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Resolution
              <select value={dpi} onChange={(e) => setDpi(e.target.value)} aria-label="Resolution" className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring">
                {DPI.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <Button size="sm" variant="outline" onClick={() => void convert()} disabled={busy}>
              Make it grey
            </Button>
            <Button
              size="sm"
              onClick={() => {
                if (!result || !file) return;
                downloadFile(new Blob([result as unknown as BlobPart], { type: 'application/pdf' }), rebuiltName(file.name, 'grey'), 'application/pdf');
              }}
              disabled={busy || !result}
            >
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {busy
              ? 'Redrawing every page in grey…'
              : result && change
                ? `Every page is now grey: ${showSize(file.size)} became ${showSize(result.length)}${change.smaller ? `, ${change.percent}% smaller` : ''}. The text is part of the picture, so it can no longer be selected or searched.`
                : 'Pages are redrawn as grey pictures, which suits printing and scans. Text stops being selectable, and links and form fields go.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}
