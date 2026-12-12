import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { extractPages, extractedName } from '@/lib/pdfExtract';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

export default function ExtractPagesPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [list, setList] = useSaved<string>('pages', '');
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
      setList('');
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
      const { bytes: out, pages: chosen } = await extractPages(bytes, list, pages);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), extractedName(file.name), 'application/pdf');
      toast.success(`Saved ${chosen.length} page${chosen.length === 1 ? '' : 's'}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Those pages could not be copied');
    }
    setBusy(false);
  };

  useToolRun(file ? list : null);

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
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="extract-source">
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
            <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              Pages to keep
              <input
                value={list}
                onChange={(e) => setList(e.target.value)}
                aria-label="Pages to keep"
                placeholder="2-4, 7 (leave empty for all)"
                className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy}>
              <Download /> Save those pages
            </Button>
          </div>

          <StatusLine tone="muted">
            {list.trim()
              ? 'The new file holds the pages you listed, in the order you listed them: 3, 1 gives a two-page file with the old page 3 first.'
              : `Leave the box empty to copy all ${pages} pages into a new file.`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}
