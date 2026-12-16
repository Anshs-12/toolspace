import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { pdfErrorMessage } from '@/lib/pdfError';
import { annotatePdf, annotatedName } from '@/lib/pdfAnnotate';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const field =
  'h-9 rounded-lg border bg-background px-2 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function AnnotatePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useSaved<string>('page', '1', (v) => typeof v === 'string');
  const [text, setText] = useSaved<string>('text', '');
  const [across, setAcross] = useSaved<string>('across', '10', (v) => typeof v === 'string');
  const [down, setDown] = useSaved<string>('down', '90', (v) => typeof v === 'string');
  const [size, setSize] = useSaved<string>('size', '14', (v) => typeof v === 'string');
  const [colour, setColour] = useSaved<string>('colour', '#b91c1c', (v) => typeof v === 'string');
  const [boxed, setBoxed] = useSaved<string>('boxed', 'no', (v) => v === 'yes' || v === 'no');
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
      const out = await annotatePdf(bytes, {
        page: Number(page),
        text,
        across: Number(across) / 100,
        down: Number(down) / 100,
        size: Number(size),
        colour,
        box: boxed === 'yes' ? '#ffffff' : null,
      });
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), annotatedName(file.name), 'application/pdf');
    } catch (e) {
      setError(pdfErrorMessage(e, 'The text could not be added'));
    }
    setBusy(false);
  };

  useToolRun(file ? `${page}\u0000${boxed}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="annotate-source">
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
              Text
              <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Text to add" placeholder="PAID" className={`${field} w-[220px]`} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Page
              <input value={page} onChange={(e) => setPage(e.target.value)} aria-label="Page" inputMode="numeric" className={`${field} w-[80px] text-center`} />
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
              Size (pt)
              <input value={size} onChange={(e) => setSize(e.target.value)} aria-label="Size" inputMode="numeric" className={`${field} w-[80px] text-center`} />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Colour
              <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} aria-label="Colour" className="h-9 w-[60px] rounded-lg border bg-background px-1" />
            </label>
            <label className="flex items-center gap-2 pb-2 text-[13px]">
              <input type="checkbox" checked={boxed === 'yes'} onChange={(e) => setBoxed(e.target.checked ? 'yes' : 'no')} aria-label="White box behind the text" className="size-4" />
              White box behind
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || !text.trim()}>
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {text.trim()
              ? `"${text.trim()}" goes on page ${Math.min(pages, Math.max(1, Number(page) || 1))} of ${pages}, starting ${Number(across).toFixed(0)}% in from the left and ${Number(down).toFixed(0)}% down from the top. The text is written into the page, so it can be selected afterwards.`
              : 'Type the text to write on the page. The box behind it covers whatever was underneath, which is what a stamp over a line of print needs.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
