import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { joinOcrPages, ocrFileName, ocrPdf, stopOcr, type OcrPage } from '@/lib/pdfOcr';
import { Button } from '@/components/ui/button';
import { IconButton, OutputActions, StatusLine } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { buildImagePdf } from '@/lib/pdfImages';
import { canvasOf, ctx2d } from './imageShared';

/** A page that looks like a scan: words drawn on a picture, put inside a PDF. */
async function sampleScan(): Promise<File> {
  const canvas = canvasOf(620, 860);
  const ctx = ctx2d(canvas);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('INVOICE 2026', 40, 100);
  ctx.font = '24px sans-serif';
  ctx.fillText('Total due 128.50', 40, 170);
  ctx.fillText('Paid in full', 40, 230);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no picture'))), 'image/jpeg', 0.92));
  const pdf = buildImagePdf([{ data: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height, components: 3 }], { size: 'a4', orientation: 'auto', margin: 0, title: 'sample scan' });
  return new File([pdf as unknown as BlobPart], 'scanned-invoice.pdf', { type: 'application/pdf' });
}

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function OcrPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [only, setOnly] = useSaved<string>('pages', '');
  const [marks, setMarks] = useSaved<string>('marks', 'yes', (v) => v === 'yes' || v === 'no');
  const [result, setResult] = useState<OcrPage[] | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => void stopOcr(), []);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const count = await pdfPageTotal(data);
      if (!count) throw new Error('no pages');
      setFile(picked);
      setBytes(data);
      setPages(count);
      setOnly('');
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const read = async () => {
    if (!bytes) return;
    setBusy(true);
    setError(null);
    setProgress('Starting the reader…');
    try {
      const found = await ocrPdf(bytes, { pages: only, dpi: 150, onProgress: (_done, _total, stage) => setProgress(stage) });
      setResult(found);
      const empty = found.filter((page) => !page.text).length;
      if (empty) toast.message(`${empty} page${empty === 1 ? '' : 's'} came back empty; the scan may be too faint.`);
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : typeof e === 'string' ? e : `The pages could not be read: ${String(e).slice(0, 160)}`);
    }
    setProgress(null);
    setBusy(false);
  };

  const text = result ? joinOcrPages(result, marks === 'yes') : '';
  const confidence = result && result.length ? Math.round(result.reduce((sum, page) => sum + page.confidence, 0) / result.length) : 0;

  useToolRun(file ? `${only}\u0000${marks}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await sampleScan());
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      {!file ? (
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="ocr-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => { setFile(null); setResult(null); }}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              Only these pages (leave empty for all)
              <input value={only} onChange={(e) => setOnly(e.target.value)} aria-label="Only these pages" placeholder="2-4, 7" className={field} />
            </label>
            <Button size="sm" onClick={() => void read()} disabled={busy}>
              <Download /> Read the text
            </Button>
            {result && (
              <>
                <OutputActions text={text} fileName={ocrFileName(file.name)} mime="text/plain" />
                <label className="flex items-center gap-2 pb-2 text-[13px]">
                  <input type="checkbox" checked={marks === 'yes'} onChange={(e) => setMarks(e.target.checked ? 'yes' : 'no')} aria-label="Page headings" className="size-4" />
                  Page headings
                </label>
              </>
            )}
          </div>

          <StatusLine tone={error ? 'error' : result ? 'muted' : 'muted'}>
            {progress
              ? `${progress}… the first page takes a few seconds while the reader loads.`
              : result
                ? `${result.length} page${result.length === 1 ? '' : 's'} read, ${text.length.toLocaleString()} characters, about ${confidence}% sure. Check anything that matters: OCR guesses at smudged print.`
                : 'Every page is drawn and read on your device. The reader is about 6 MB and is downloaded the first time you use this page only.'}
          </StatusLine>

          {result && (
            <div className="p-4">
              <textarea readOnly value={text} aria-label="The text" className="h-[320px] w-full resize-y rounded-lg border bg-background p-3 font-mono text-[13px] leading-relaxed outline-none" />
            </div>
          )}
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && !progress && <StatusLine tone="muted">Reading the file…</StatusLine>}
    </>
  );
}
