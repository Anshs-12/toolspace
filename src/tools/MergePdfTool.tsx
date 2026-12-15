import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Download, FileUp, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { mergePdfs, pdfPageCount } from '@/lib/pdfMerge';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile, formatBytes } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const MAX_BYTES = 100 * 1024 * 1024;

interface Item {
  id: number;
  file: File;
  bytes: Uint8Array | null;
  pages: number | null;
  error: string | null;
}

let nextId = 1;

export default function MergePdfTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [result, setResult] = useState<{ blob: Blob; pageCount: number } | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async (files: File[]) => {
    setBusy(true);
    for (const file of files) {
      const id = nextId++;
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} is larger than 100 MB`);
        continue;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      try {
        const pages = await pdfPageCount(bytes);
        setItems((list) => [...list, { id, file, bytes, pages, error: null }]);
      } catch {
        setItems((list) => [...list, { id, file, bytes, pages: null, error: 'password-protected or not a PDF' }]);
      }
    }
    setBusy(false);
  };

  const move = (id: number, by: -1 | 1) =>
    setItems((list) => {
      const at = list.findIndex((i) => i.id === id);
      const to = at + by;
      if (at < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      const [moved] = next.splice(at, 1);
      next.splice(to, 0, moved!);
      return next;
    });

  const ready = items.filter((i) => i.bytes && i.pages != null);
  const signature = ready.map((i) => i.id).join(',');

  useEffect(() => {
    let cancelled = false;
    if (!ready.length) {
      setResult(null);
      setMergeError(null);
      return;
    }
    setBusy(true);
    mergePdfs(
      ready.map((i) => ({ name: i.file.name, bytes: i.bytes! })),
      { title: 'Merged PDF' },
    )
      .then((merged) => {
        if (cancelled) return;
        setResult({ blob: new Blob([merged.bytes as unknown as BlobPart], { type: 'application/pdf' }), pageCount: merged.pageCount });
        setMergeError(null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setResult(null);
        setMergeError(e instanceof Error ? e.message : 'The merge failed');
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const total = ready.reduce((n, i) => n + (i.pages ?? 0), 0);
  useToolRun(result ? `${ready.length}\u0000${result.pageCount}\u0000${result.blob.size}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await add([await samplePdf('first.pdf', 2), await samplePdf('second.pdf', 3)]);
          } catch {
            toast.error('Couldn’t build the sample PDFs');
          }
        }}
      />

      <div className="p-4">
        <div
          onDragOver={(e) => {
            if (![...e.dataTransfer.types].includes('Files')) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            e.preventDefault();
            const files = [...e.dataTransfer.files].filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
            if (files.length) void add(files);
            else toast.error('Drop PDF files');
          }}
          className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center"
        >
          <FileUp className="size-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-[13.5px]">
            Drop PDFs here, or{' '}
            <label className="cursor-pointer font-medium underline underline-offset-4">
              choose files
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="sr-only"
                aria-label="Choose PDFs"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = '';
                  if (files.length) void add(files);
                }}
              />
            </label>
          </p>
          <p className="font-mono text-[11.5px] text-faint">PDF only · several at once · stays on your device</p>
          <div className="mt-1 flex justify-center">
            <LinkInput onFile={(file) => void add([file])} hint="Paste a direct link to a PDF. Add one link at a time." />
          </div>
        </div>
      </div>

      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" aria-label="Merged file" data-testid="merge-summary">
          <span>
            {ready.length} file{ready.length === 1 ? '' : 's'} · {total.toLocaleString()} page{total === 1 ? '' : 's'}
            {result && ` · ${formatBytes(result.blob.size)}`}
          </span>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" size="sm" disabled={!result} onClick={() => result && downloadFile(result.blob, 'merged.pdf', 'application/pdf')}>
              <Download /> Download merged PDF
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setItems([])}>
              <Trash2 /> Clear
            </Button>
          </div>
        </div>
      )}

      {mergeError && <StatusLine tone="error">{mergeError}</StatusLine>}
      {busy && <StatusLine tone="muted">Merging…</StatusLine>}

      {items.length > 0 && (
        <ul className="divide-y" aria-label="Files">
          {items.map((item, i) => (
            <li key={item.id} className="flex items-center gap-3 p-3" data-testid="merge-item">
              <span className="w-6 text-right font-mono text-[12.5px] text-faint tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium" title={item.file.name}>
                  {item.file.name}
                </p>
                <p className="font-mono text-[12px] text-muted-foreground">
                  {formatBytes(item.file.size)}
                  {item.pages != null ? ` · ${item.pages.toLocaleString()} page${item.pages === 1 ? '' : 's'}` : ` · ${item.error}`}
                </p>
              </div>
              <div className="flex items-center gap-0.5">
                <IconButton label={`Move ${item.file.name} up`} onClick={() => move(item.id, -1)} disabled={i === 0}>
                  <ArrowUp />
                </IconButton>
                <IconButton label={`Move ${item.file.name} down`} onClick={() => move(item.id, 1)} disabled={i === items.length - 1}>
                  <ArrowDown />
                </IconButton>
              </div>
              <IconButton label={`Remove ${item.file.name}`} onClick={() => setItems((list) => list.filter((it) => it.id !== item.id))}>
                <X />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
