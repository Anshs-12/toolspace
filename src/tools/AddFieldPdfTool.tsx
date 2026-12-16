import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { pdfErrorMessage } from '@/lib/pdfError';
import { addTextField, fieldedName } from '@/lib/pdfField';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const field =
  'h-9 rounded-lg border bg-background px-2 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function AddFieldPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [name, setName] = useSaved<string>('name', 'Your name', (v) => typeof v === 'string');
  const [page, setPage] = useSaved<string>('page', '1', (v) => typeof v === 'string');
  const [across, setAcross] = useSaved<string>('across', '10', (v) => typeof v === 'string');
  const [down, setDown] = useSaved<string>('down', '85', (v) => typeof v === 'string');
  const [share, setShare] = useSaved<string>('share', '50', (v) => typeof v === 'string');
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

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const out = await addTextField(bytes, {
        page: Number(page),
        name,
        value: '',
        across: Number(across) / 100,
        down: Number(down) / 100,
        share: Number(share) / 100,
      });
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), fieldedName(file.name), 'application/pdf');
    } catch (e) {
      setError(pdfErrorMessage(e, 'The field could not be added'));
    }
    setBusy(false);
  };

  useToolRun(file ? `${page}\u0000${share}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('sample.pdf', 2));
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      {!file ? (
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="addfield-source">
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
              Field name
              <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Field name" className={`${field} w-[180px]`} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Page
              <input value={page} onChange={(e) => setPage(e.target.value)} aria-label="Page" inputMode="numeric" className={`${field} w-[70px] text-center`} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              From left (%)
              <input value={across} onChange={(e) => setAcross(e.target.value)} aria-label="From left" inputMode="numeric" className={`${field} w-[90px] text-center`} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              From top (%)
              <input value={down} onChange={(e) => setDown(e.target.value)} aria-label="From top" inputMode="numeric" className={`${field} w-[90px] text-center`} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Width (%)
              <input value={share} onChange={(e) => setShare(e.target.value)} aria-label="Width" inputMode="numeric" className={`${field} w-[80px] text-center`} />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || !name.trim()}>
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {`A text field called "${name || 'field'}" goes on page ${Math.min(pages, Math.max(1, Number(page) || 1))}, ${Number(share).toFixed(0)}% of the page wide. It is empty and ready to type in, so this turns a flat PDF into a fillable one.`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
