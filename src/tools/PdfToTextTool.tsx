import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { pdfPageTotal } from '@/lib/pdfRender';
import { extractText, joinPages, textFileName, type PageMark, type TextPage } from '@/lib/pdfText';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, OutputActions, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';

const MARKS: { value: PageMark; label: string }[] = [
  { value: 'none', label: 'Just the text' },
  { value: 'label', label: 'A line between pages' },
  { value: 'formfeed', label: 'A form feed' },
];

const BREAKS = [
  { value: 'keep', label: 'Keep line breaks' },
  { value: 'join', label: 'One line per page' },
] as const;

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

/** A three-page PDF with real text in it, built here so the tool can be tried. */
async function samplePdf(): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const lines = [
    ['Quarterly report', 'Revenue is up 4% on the last quarter.', 'Costs held flat.'],
    ['Page two', 'The second page of the sample document.', 'It has three lines of text.'],
    ['Page three', 'The last page.', 'Nothing else to say.'],
  ];
  lines.forEach((page, index) => {
    const sheet = doc.addPage([595, 842]);
    page.forEach((line, line_) => {
      sheet.drawText(line, { x: 64, y: 760 - line_ * 26, size: 14, font, color: rgb(0, 0, 0) });
    });
    if (index === 2) sheet.drawText('(end)', { x: 64, y: 660, size: 12, font, color: rgb(0.4, 0.4, 0.4) });
  });
  const bytes = await doc.save();
  return new File([bytes as unknown as BlobPart], 'sample-report.pdf', { type: 'application/pdf' });
}

export default function PdfToTextTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState<TextPage[] | null>(null);
  const [mark, setMark] = useSaved<PageMark>('mark', 'none', (v) => MARKS.some((m) => m.value === v));
  const [breaks, setBreaks] = useSaved<(typeof BREAKS)[number]['value']>('breaks', 'keep', (v) => BREAKS.some((b) => b.value === v));
  const [only, setOnly] = useSaved('pages', '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (data: Uint8Array, range: string, keep = breaks === 'keep') => {
    setBusy(true);
    setError(null);
    try {
      const result = await extractText(data, { pages: range, keepLineBreaks: keep });
      setPages(result.pages);
    } catch {
      setPages(null);
      setError('Those pages could not be read; check the page list');
    }
    setBusy(false);
  };

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const count = await pdfPageTotal(data);
      setFile(picked);
      setBytes(data);
      setTotal(count);
      setOnly('');
      const result = await extractText(data, { keepLineBreaks: breaks === 'keep' });
      setPages(result.pages);
    } catch {
      setFile(null);
      setBytes(null);
      setPages(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const text = pages ? joinPages(pages, mark) : '';
  const characters = text.length;

  useToolRun(file ? `${mark}\u0000${breaks}\u0000${pages?.length ?? 'x'}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf());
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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="text-source">
            <span>
              {file.name} · {total.toLocaleString()} page{total === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <Choice label="Line breaks" value={breaks} onChange={(v) => { setBreaks(v); if (bytes) void run(bytes, only, v === 'keep'); }} options={[...BREAKS]} />
            <Choice label="Between pages" value={mark} onChange={setMark} options={MARKS} />
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              Only these pages (leave empty for all)
              <input
                value={only}
                onChange={(e) => setOnly(e.target.value)}
                onBlur={() => {
                  if (bytes) void run(bytes, only);
                }}
                aria-label="Only these pages"
                placeholder="2-4, 7"
                className={field}
              />
            </label>
            <OutputActions text={text} fileName={textFileName(file.name)} mime="text/plain" />
            <Button size="sm" variant="outline" onClick={() => void run(bytes!, only)} disabled={busy}>
              <Download /> Read again
            </Button>
          </div>

          <StatusLine tone={characters ? 'muted' : 'warn'}>
            {busy
              ? 'Reading the text…'
              : characters
                ? `${characters.toLocaleString()} characters from ${pages!.length} page${pages!.length === 1 ? '' : 's'}`
                : 'No text found. A scanned page is a picture of words, so there is nothing to read without running OCR on it.'}
          </StatusLine>

          <div className="p-4">
            <textarea
              readOnly
              value={text}
              aria-label="The text"
              className="h-[320px] w-full resize-y rounded-lg border bg-background p-3 font-mono text-[13px] leading-relaxed outline-none"
            />
          </div>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}
