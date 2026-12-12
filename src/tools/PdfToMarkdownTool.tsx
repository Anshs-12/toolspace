import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { markdownName, pdfToMarkdown } from '@/lib/pdfMarkdown';
import { Button } from '@/components/ui/button';
import { IconButton, OutputActions, StatusLine } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useToolRun } from '@/lib/analytics';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/** A short report with a heading and body text, built in the page. */
async function sampleReport(): Promise<File> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const body = await doc.embedFont(StandardFonts.Helvetica);
  const sheet = doc.addPage([595, 842]);
  sheet.drawText('Quarterly report', { x: 64, y: 760, size: 24, font: bold, color: rgb(0, 0, 0) });
  sheet.drawText('Revenue is up 4% on the last quarter.', { x: 64, y: 710, size: 12, font: body, color: rgb(0, 0, 0) });
  sheet.drawText('Costs held flat.', { x: 64, y: 692, size: 12, font: body, color: rgb(0, 0, 0) });
  const second = doc.addPage([595, 842]);
  second.drawText('Outlook', { x: 64, y: 760, size: 20, font: bold, color: rgb(0, 0, 0) });
  second.drawText('Two more hires in the next quarter.', { x: 64, y: 710, size: 12, font: body, color: rgb(0, 0, 0) });
  return new File([(await doc.save()) as unknown as BlobPart], 'sample-report.pdf', { type: 'application/pdf' });
}

export default function PdfToMarkdownTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setMarkdown(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const count = await pdfPageTotal(data);
      if (!count) throw new Error('no pages');
      setFile(picked);
      setBytes(data);
      setPages(count);
      setMarkdown(await pdfToMarkdown(data));
    } catch {
      setFile(null);
      setBytes(null);
      setMarkdown(null);
      setError(`${picked.name} is password-protected, not a PDF, or has no text layer`);
    }
    setBusy(false);
  };

  useToolRun(file ? `${pages}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await sampleReport());
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      {!file ? (
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="markdown-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => { setFile(null); setMarkdown(null); }}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            {markdown && <OutputActions text={markdown} fileName={markdownName(file.name)} mime="text/markdown" />}
            <Button size="sm" onClick={() => void take(file)} disabled={busy}>
              <Download /> Read it again
            </Button>
          </div>

          <StatusLine tone={markdown !== null && !markdown.trim() ? 'warn' : 'muted'}>
            {busy
              ? 'Reading the pages…'
              : markdown === null
                ? 'The text layer is read and written as Markdown.'
                : !markdown.trim()
                  ? 'No text layer found. This PDF is pictures, so there are no words to write out; run it through OCR first.'
                  : `${markdown.length.toLocaleString()} characters of Markdown from ${pages} page${pages === 1 ? '' : 's'}. Headings are guessed from the type size and paragraphs from the lines: a PDF carries no structure of its own, so check the result.`}
          </StatusLine>

          {markdown !== null && markdown.trim() !== '' && (
            <div className="p-4">
              <textarea readOnly value={markdown} aria-label="The Markdown" className="h-[340px] w-full resize-y rounded-lg border bg-background p-3 font-mono text-[13px] leading-relaxed outline-none" />
            </div>
          )}
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}
