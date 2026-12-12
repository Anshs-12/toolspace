import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { markPdf, markedName, type MarkCorner } from '@/lib/pdfImageMark';
import { Button } from '@/components/ui/button';
import { IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import PdfDrop from './pdfDrop';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const CORNERS: { value: MarkCorner; label: string }[] = [
  { value: 'centre', label: 'Centre' },
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'top-right', label: 'Top right' },
  { value: 'top-left', label: 'Top left' },
];

export default function ImageMarkPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [picture, setPicture] = useState<{ bytes: Uint8Array; type: 'png' | 'jpeg'; name: string } | null>(null);
  const [corner, setCorner] = useSaved<MarkCorner>('corner', 'centre', (v) => CORNERS.some((c) => c.value === v));
  const [share, setShare] = useSaved<string>('share', '30', (v) => typeof v === 'string');
  const [opacity, setOpacity] = useSaved<string>('opacity', '100', (v) => typeof v === 'string');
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
    } catch {
      setFile(null);
      setBytes(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const takePicture = async (picked: File) => {
    const type = picked.type === 'image/png' ? 'png' : picked.type === 'image/jpeg' ? 'jpeg' : null;
    if (!type) {
      setError('Use a PNG or a JPEG for the picture');
      return;
    }
    setPicture({ bytes: new Uint8Array(await picked.arrayBuffer()), type, name: picked.name });
    setError(null);
  };

  const save = async () => {
    if (!bytes || !file || !picture) return;
    setBusy(true);
    setError(null);
    try {
      const out = await markPdf(bytes, { bytes: picture.bytes, type: picture.type }, { corner, share: Number(share) / 100, opacity: Number(opacity) / 100, margin: 28 });
      downloadFile(new Blob([out as unknown as BlobPart], { type: 'application/pdf' }), markedName(file.name, 'marked'), 'application/pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The picture could not be added');
    }
    setBusy(false);
  };

  useToolRun(file ? `${corner}\u0000${share}` : null);

  return (
    <>
      <ToolBar
        onExample={async () => {
          try {
            await take(await samplePdf('sample.pdf', 2));
          } catch {
            toast.error('Couldn’t build the sample PDF');
          }
        }}
      />

      {!file ? (
        <PdfDrop onPick={(picked) => void take(picked)} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="mark-source">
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
            <div className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Picture
              <label className="flex h-9 cursor-pointer items-center rounded-lg border bg-background px-3 text-[13px]">
                {picture ? picture.name : 'Choose a PNG or JPEG'}
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  className="sr-only"
                  aria-label="Choose a picture"
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = '';
                    if (picked) void takePicture(picked);
                  }}
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Where
              <select value={corner} onChange={(e) => setCorner(e.target.value as MarkCorner)} aria-label="Where" className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring">
                {CORNERS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Share of page width (%)
              <input value={share} onChange={(e) => setShare(e.target.value)} aria-label="Share of page width" inputMode="numeric" className="h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring" />
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Opacity (%)
              <input value={opacity} onChange={(e) => setOpacity(e.target.value)} aria-label="Opacity" inputMode="numeric" className="h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring" />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || !picture}>
              <Download /> Save PDF
            </Button>
          </div>

          <StatusLine tone={picture ? 'muted' : 'warn'}>
            {picture
              ? `The picture goes on every page, ${Number(share).toFixed(0)}% of the page width, at ${Number(opacity).toFixed(0)}% opacity, in the ${CORNERS.find((c) => c.value === corner)!.label.toLowerCase()}.`
              : 'Choose a PNG or JPEG to place on the pages. A logo with a transparent background works best as a PNG.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
