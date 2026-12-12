import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { PDFDocument } from 'pdf-lib';
import { pdfPageTotal } from '@/lib/pdfRender';
import { pagePixels } from '@/lib/pdfPixels';
import { boxInPoints, inkBox } from '@/lib/pdfInk';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

export default function AutocropPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [trimmed, setTrimmed] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setTrimmed(null);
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

  const crop = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const drawn = await pagePixels(bytes, 72);
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      for (const drawnPage of drawn) {
        const box = inkBox(drawnPage.pixels, drawnPage.width, drawnPage.height);
        if (!box) continue;
        const page = doc.getPage(drawnPage.page - 1);
        const size = page.getSize();
        const trimmedBox = boxInPoints(box, drawnPage.scale, size, 12);
        page.setCropBox(trimmedBox.x, trimmedBox.y, trimmedBox.width, trimmedBox.height);
      }
      setTrimmed(drawn.length);
      const out = await doc.save();
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-trimmed.pdf`, 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The margins could not be trimmed');
    }
    setBusy(false);
  };

  useToolRun(file ? `${trimmed ?? 'x'}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="crop-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => { setFile(null); setTrimmed(null); }}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <Button size="sm" onClick={() => void crop()} disabled={busy}>
              <Download /> Trim the margins and save
            </Button>
          </div>

          <StatusLine tone="muted">
            {busy
              ? 'Looking at every page…'
              : trimmed
                ? `Trimmed ${trimmed} page${trimmed === 1 ? '' : 's'} to their ink, with 12 points of space around it. The words and pictures are untouched; only the visible area changes, so the file size barely moves.`
                : 'Each page is drawn and the white space around the content is measured. The visible area is then set to that content, which suits scans with wide borders. Pages that are entirely blank are left alone.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}
