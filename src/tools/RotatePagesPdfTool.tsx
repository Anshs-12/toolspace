import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { pagesToTurn, rotatePages, rotatedName } from '@/lib/pdfRotate';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const TURNS = [
  { value: '90', label: '90 degrees clockwise' },
  { value: '-90', label: '90 degrees anticlockwise' },
  { value: '180', label: '180 degrees' },
];

export default function RotatePagesPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [list, setList] = useSaved<string>('pages', '');
  const [turn, setTurn] = useSaved<string>('turn', '90', (v) => typeof v === 'string' && TURNS.some((t) => t.value === v));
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
      const out = await rotatePages(bytes, list, Number(turn));
      downloadFile(new Blob([out.bytes as unknown as BlobPart], { type: 'application/pdf' }), rotatedName(file.name), 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The pages could not be turned');
    }
    setBusy(false);
  };

  const chosen = pages ? pagesToTurn(list, pages) : [];

  useToolRun(file ? `${list}\u0000${turn}` : null);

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
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="rotate-source">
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
              Pages to turn (leave empty for all)
              <input
                value={list}
                onChange={(e) => setList(e.target.value)}
                aria-label="Pages to turn"
                placeholder="1, 4-6"
                className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Turn
              <select value={turn} onChange={(e) => setTurn(e.target.value)} aria-label="Turn" className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring">
                {TURNS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy}>
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {list.trim()
              ? `Turns page ${chosen.join(', ')} by ${Number(turn)} degrees. A page that was already turned adds to that rather than starting again.`
              : 'Every page is turned. This suits a scan where one page came out sideways and the rest of the document should stay as it was: list that page and leave the others alone.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
