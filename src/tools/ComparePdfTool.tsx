import { useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { comparePdfs, type CompareResult } from '@/lib/pdfCompare';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';

/** A two-page report; `revenue` is the one line that differs between the two versions. */
async function report(name: string, revenue: string): Promise<File> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let page = 1; page <= 2; page++) {
    const sheet = doc.addPage([595, 842]);
    sheet.drawText(`Quarterly report, page ${page}`, { x: 64, y: 760, size: 16, font, color: rgb(0, 0, 0) });
    sheet.drawText(page === 2 ? revenue : 'Revenue is up 4% on the last quarter.', { x: 64, y: 720, size: 12, font, color: rgb(0, 0, 0) });
    sheet.drawText('Costs held flat.', { x: 64, y: 700, size: 12, font, color: rgb(0, 0, 0) });
  }
  return new File([(await doc.save()) as unknown as BlobPart], name, { type: 'application/pdf' });
}

function Picker({ label, file, onPick, onClear }: { label: string; file: File | null; onPick: (file: File) => void; onClear: () => void }) {
  return (
    <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
      {label}
      <div className="flex items-center gap-2">
        <label className="flex h-9 cursor-pointer items-center rounded-lg border bg-background px-3 font-mono text-[12.5px]">
          {file ? file.name : 'Choose a PDF'}
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-label={label}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              e.target.value = '';
              if (picked) onPick(picked);
            }}
          />
        </label>
        {file && (
          <IconButton label={`Clear ${label}`} onClick={onClear}>
            <X />
          </IconButton>
        )}
      </div>
      <LinkInput onFile={onPick} hint="Paste a direct link to a PDF." />
    </div>
  );
}

export default function ComparePdfTool() {
  const [before, setBefore] = useState<File | null>(null);
  const [after, setAfter] = useState<File | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const compare = async () => {
    if (!before || !after) return;
    setBusy(true);
    setError(null);
    try {
      setResult(await comparePdfs(new Uint8Array(await before.arrayBuffer()), new Uint8Array(await after.arrayBuffer())));
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : 'The two files could not be read');
    }
    setBusy(false);
  };

  useToolRun(before && after ? 'ready' : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            setBefore(await report('original.pdf', 'Revenue is up 4% on the last quarter.'));
            setAfter(await report('revised.pdf', 'Revenue is up 6% on the last quarter.'));
            setResult(null);
          } catch {
            toast.error('Couldn’t build the sample PDFs');
          }
        }}
      />

      <div className="flex flex-wrap items-end gap-4 border-b px-4 py-3">
        <Picker label="The original" file={before} onPick={(file) => { setBefore(file); setResult(null); }} onClear={() => { setBefore(null); setResult(null); }} />
        <Picker label="The revised copy" file={after} onPick={(file) => { setAfter(file); setResult(null); }} onClear={() => { setAfter(null); setResult(null); }} />
        <Button size="sm" onClick={() => void compare()} disabled={busy || !before || !after}>
          Compare
        </Button>
      </div>

      <StatusLine tone={result && !result.identical ? 'warn' : 'muted'}>
        {busy
          ? 'Reading both files…'
          : !result
            ? 'Both files are read on your device and compared line by line. Only the text is compared: pictures, colours and layout are not.'
            : result.identical
              ? 'The text of the two files is identical.'
              : `${result.added} line${result.added === 1 ? '' : 's'} added and ${result.removed} removed, with a line of context either side.`}
      </StatusLine>

      {result && !result.identical && (
        <div className="p-4">
          <ol className="max-h-[420px] overflow-auto rounded-lg border font-mono text-[12.5px]" data-testid="compare-lines">
            {result.changed.map((line, at) => (
              <li
                key={`${at}-${line.text}`}
                className={
                  line.kind === 'add'
                    ? 'whitespace-pre-wrap bg-emerald-500/10 px-3 py-0.5 text-emerald-700 dark:text-emerald-300'
                    : line.kind === 'del'
                      ? 'whitespace-pre-wrap bg-rose-500/10 px-3 py-0.5 text-rose-700 line-through dark:text-rose-300'
                      : 'whitespace-pre-wrap px-3 py-0.5 text-muted-foreground'
                }
              >
                {line.kind === 'add' ? '+ ' : line.kind === 'del' ? '- ' : '  '}
                {line.text || ' '}
              </li>
            ))}
          </ol>
        </div>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
    </>
  );
}
