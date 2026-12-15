import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageCount } from '@/lib/pdfMerge';
import { defaultSlots, organizePdf } from '@/lib/pdfOrganize';
import { parsePageList } from '@/lib/pdfSplit';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const MODES = [
  { value: 'delete', label: 'Delete these pages' },
  { value: 'keep', label: 'Keep only these pages' },
] as const;

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function DeletePdfPagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useSaved<(typeof MODES)[number]['value']>('mode', 'delete', (v) => MODES.some((m) => m.value === v));
  const [list, setList] = useSaved('pages', '2');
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

  const kept = (() => {
    if (!file) return null;
    try {
      const chosen = new Set(parsePageList(list, pageCount));
      if (mode === 'keep') return chosen.size;
      return pageCount - chosen.size;
    } catch {
      return null;
    }
  })();

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const chosen = new Set(parsePageList(list, pageCount));
      const slots = defaultSlots(pageCount).filter((slot) => (mode === 'keep' ? chosen.has(slot.source) : !chosen.has(slot.source)));
      const out = await organizePdf(bytes, slots);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-edited.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  useToolRun(file ? `${mode}\u0000${kept ?? 'x'}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="delete-source">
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
            <Choice label="What to do" value={mode} onChange={setMode} options={[...MODES]} />
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              Pages
              <input value={list} onChange={(e) => setList(e.target.value)} aria-label="Pages" placeholder="2, 5-7" className={field} />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || kept === 0 || kept === null}>
              <Download /> Save PDF
            </Button>
          </div>
          <StatusLine tone={kept === null || kept === 0 ? 'error' : 'muted'}>
            {kept === null
              ? 'Type the pages, like 2, 5-7'
              : kept === 0
                ? 'That would leave no pages; a PDF needs at least one'
                : `${kept} of ${pageCount} page${pageCount === 1 ? '' : 's'} kept`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
