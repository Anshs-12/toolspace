import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { nUpPdf, sheetOrder } from '@/lib/pdfNup';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const PER_SHEET = [
  { value: '2', label: '2 pages a sheet' },
  { value: '4', label: '4 pages a sheet' },
];

const ORDERS = [
  { value: 'straight', label: 'In order' },
  { value: 'booklet', label: 'Booklet (folded)' },
];

export default function NupPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [per, setPer] = useSaved<string>('per', '2', (v) => typeof v === 'string' && ['2', '4'].includes(v));
  const [order, setOrder] = useSaved<string>('order', 'straight', (v) => typeof v === 'string' && ['straight', 'booklet'].includes(v));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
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

  const columns = 2;
  const rows = per === '4' ? 2 : 1;
  const sheets = order === 'booklet' ? sheetOrder(pages, 'booklet').length : Math.ceil(pages / Number(per));

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const out = await nUpPdf(bytes, { columns, rows, order: order === 'booklet' ? 'booklet' : 'straight', margin: 18, gap: 12 });
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-${per}up.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The sheets could not be built');
    }
    setBusy(false);
  };

  useToolRun(file ? `${per}\u0000${order}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('sample.pdf', 4));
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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="nup-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Pages a sheet
              <select value={per} onChange={(e) => setPer(e.target.value)} aria-label="Pages a sheet" className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring">
                {PER_SHEET.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Order
              <select value={order} onChange={(e) => setOrder(e.target.value)} aria-label="Order" className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring">
                {ORDERS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || !pages}>
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {order === 'booklet'
              ? `${pages} pages become ${sheets} printed sides, in the order a folded booklet needs: the outside of the first sheet holds page ${pages} and page 1. Print double-sided, flipping on the short edge.`
              : `${pages} pages become ${sheets} sheet${sheets === 1 ? '' : 's'}, each holding up to ${per}. Every page keeps its shape; the pages are scaled to fit, not stretched.`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}
