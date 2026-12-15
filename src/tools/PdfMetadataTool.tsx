import { useState } from 'react';
import { Download, Eraser, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { readPdfInfo } from '@/lib/pdfInfo';
import { BLANK, FIELD_LABELS, changedFields, fieldsFrom, writeMetadata, type MetadataFields } from '@/lib/pdfMetadataEdit';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const ORDER: (keyof MetadataFields)[] = ['title', 'author', 'subject', 'keywords', 'creator', 'producer'];

export default function PdfMetadataTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [hasXmp, setHasXmp] = useState(false);
  const [before, setBefore] = useState<MetadataFields>(BLANK);
  const [fields, setFields] = useState<MetadataFields>(BLANK);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const info = await readPdfInfo(data);
      if (!info.pageCount) throw new Error('no pages');
      const current = fieldsFrom(info.metadata);
      setBefore(current);
      setFields(current);
      setHasXmp(info.xmp);
      setPageCount(info.pageCount);
      setFile(picked);
      setBytes(data);
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const changed = changedFields(before, fields);

  const save = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    try {
      const out = await writeMetadata(bytes, fields);
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-metadata.pdf`, 'application/pdf');
      setBefore(fields);
      setHasXmp(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The PDF could not be built');
    }
    setBusy(false);
  };

  useToolRun(file ? `${changed.length}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('report.pdf', 3));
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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="metadata-source">
            <span>
              {file.name} · {pageCount.toLocaleString()} page{pageCount === 1 ? '' : 's'}
              {hasXmp ? ' · carries an XMP block' : ''}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="grid gap-3 border-b px-4 py-3 sm:grid-cols-2">
            {ORDER.map((key) => (
              <label key={key} className="flex min-w-0 flex-col gap-1 text-[13px] text-muted-foreground">
                {FIELD_LABELS[key]}
                <input
                  value={fields[key]}
                  onChange={(e) => setFields({ ...fields, [key]: e.target.value })}
                  aria-label={FIELD_LABELS[key]}
                  placeholder={key === 'keywords' ? 'invoice, q3, report' : 'Empty'}
                  className={field}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <Button size="sm" onClick={() => void save()} disabled={busy || changed.length === 0}>
              <Download /> Save PDF
            </Button>
            <Button size="sm" variant="outline" onClick={() => setFields(BLANK)} disabled={busy}>
              <Eraser /> Remove all
            </Button>
          </div>

          <StatusLine tone={changed.length ? 'muted' : 'muted'}>
            {changed.length === 0
              ? 'Nothing changed yet; edit a field to save a copy with the new values'
              : `${changed.length} field${changed.length === 1 ? '' : 's'} will change: ${changed.map((key) => FIELD_LABELS[key]).join(', ')}${hasXmp ? ', and the XMP block is dropped so readers show these' : ''}`}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
