import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Download, FileUp, RotateCcw, RotateCw, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageCount } from '@/lib/pdfMerge';
import { defaultSlots, duplicateSlot, moveSlot, organizePdf, removeSlot, turnSlot, type Slot } from '@/lib/pdfOrganize';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

export default function OrganizePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [sizes, setSizes] = useState<{ width: number; height: number }[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const count = await pdfPageCount(data);
      const { PDFDocument } = await import('pdf-lib');
      const doc = await PDFDocument.load(data, { updateMetadata: false });
      setSizes(doc.getPages().map((p) => ({ width: Math.round(p.getWidth()), height: Math.round(p.getHeight()) })));
      setFile(picked);
      setBytes(data);
      setPageCount(count);
      setSlots(defaultSlots(count));
    } catch {
      setFile(null);
      setBytes(null);
      setSlots([]);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const out = await organizePdf(bytes, slots);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-organized.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  const changed = file !== null && slots.some((s, i) => s.source !== i + 1 || s.turn !== 0);

  useToolRun(changed ? `${pageCount}\u0000${slots.length}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="organize-source">
            <span>
              {file.name} · {pageCount.toLocaleString()} page{pageCount === 1 ? '' : 's'} · {slots.length} in the result
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Start over" onClick={() => setSlots(defaultSlots(pageCount))}>
                <RotateCcw />
              </IconButton>
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <ul className="divide-y" aria-label="Pages of the result">
            {slots.map((slot, i) => {
              const size = sizes[slot.source - 1];
              return (
                <li key={`${i}-${slot.source}-${slot.turn}`} className="flex items-center gap-2 px-4 py-2" data-testid="organize-row">
                  <span className="w-6 text-right font-mono text-[12px] text-faint">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px]">
                      Page {slot.source}
                      {slot.turn ? <span className="ml-2 font-mono text-[12px] text-muted-foreground">turned {slot.turn}°</span> : null}
                    </p>
                    {size && (
                      <p className="font-mono text-[11.5px] text-faint">
                        {slot.turn % 180 === 0 ? `${size.width} × ${size.height} pt` : `${size.height} × ${size.width} pt`}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <IconButton label={`Move page ${i + 1} up`} onClick={() => setSlots((s) => moveSlot(s, i, i - 1))} disabled={i === 0}>
                      <ArrowUp />
                    </IconButton>
                    <IconButton label={`Move page ${i + 1} down`} onClick={() => setSlots((s) => moveSlot(s, i, i + 1))} disabled={i === slots.length - 1}>
                      <ArrowDown />
                    </IconButton>
                    <IconButton label={`Turn page ${i + 1} left`} onClick={() => setSlots((s) => turnSlot(s, i, -90))}>
                      <ArrowLeft />
                    </IconButton>
                    <IconButton label={`Turn page ${i + 1} right`} onClick={() => setSlots((s) => turnSlot(s, i, 90))}>
                      <RotateCw />
                    </IconButton>
                    <IconButton label={`Duplicate page ${i + 1}`} onClick={() => setSlots((s) => duplicateSlot(s, i))}>
                      <Copy />
                    </IconButton>
                    <IconButton label={`Delete page ${i + 1}`} onClick={() => setSlots((s) => removeSlot(s, i))}>
                      <Trash2 />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-3 border-t px-4 py-3">
            <p className="font-mono text-[12.5px] text-muted-foreground" data-testid="organize-summary">
              {slots.length} page{slots.length === 1 ? '' : 's'} in the result
            </p>
            <div className="ml-auto">
              <Button size="sm" onClick={() => void save()} disabled={busy || !slots.length}>
                <Download /> Save PDF
              </Button>
            </div>
          </div>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
      {file && <StatusLine tone="muted">Rows show the page they come from. Nothing is saved until you click Save PDF.</StatusLine>}
    </>
  );
}
