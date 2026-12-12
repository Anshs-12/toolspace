import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { PDFDocument } from 'pdf-lib';
import { pdfPageTotal } from '@/lib/pdfRender';
import { pagePixels } from '@/lib/pdfPixels';
import { inkShare, isBlank, keptPages } from '@/lib/pdfInk';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

export default function RemoveBlankPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [blank, setBlank] = useState<boolean[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setBlank(null);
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

  const scan = async () => {
    if (!bytes) return;
    setBusy(true);
    setError(null);
    try {
      const drawn = await pagePixels(bytes, 60);
      setBlank(drawn.map((page) => isBlank(inkShare(page.pixels))));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The pages could not be checked');
    }
    setBusy(false);
  };

  const save = async () => {
    if (!bytes || !file || !blank) return;
    setBusy(true);
    setError(null);
    try {
      const keep = keptPages(pages, blank);
      if (!keep.length) throw new Error('Every page looks blank, so there would be nothing left');
      const source = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(source, keep.map((page) => page - 1));
      copied.forEach((page) => out.addPage(page));
      downloadFile(new Blob([(await out.save()) as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-no-blanks.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The copy could not be made');
    }
    setBusy(false);
  };

  const found = blank ? blank.filter(Boolean).length : 0;

  useToolRun(file ? `${blank ? found : 'x'}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="blank-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => { setFile(null); setBlank(null); }}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <Button size="sm" variant="outline" onClick={() => void scan()} disabled={busy}>
              Find blank pages
            </Button>
            <Button size="sm" onClick={() => void save()} disabled={busy || !blank || !found}>
              <Download /> Save without them
            </Button>
          </div>

          <StatusLine tone={blank && found ? 'warn' : 'muted'}>
            {busy
              ? 'Looking at every page…'
              : !blank
                ? 'Each page is drawn small and checked for ink. A page with almost nothing on it is treated as blank; a page with a header, a page number or a stamp is not.'
                : found
                  ? `${found} of ${pages} pages look blank: ${blank.map((isBlankPage, at) => (isBlankPage ? at + 1 : null)).filter(Boolean).join(', ')}. Saving keeps the other ${pages - found}.`
                  : 'No blank pages found. Nothing to remove.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}
