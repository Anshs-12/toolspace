import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal, renderPdfPages, type RenderFormat, type RenderedPage } from '@/lib/pdfRender';
import { Button } from '@/components/ui/button';
import { Choice } from './imageShared';
import { LinkInput, IconButton, StatusLine, downloadFile, formatBytes } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const FORMATS: { value: RenderFormat; label: string }[] = [
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
];
const RESOLUTIONS = [
  { value: '96', label: '96 dpi' },
  { value: '150', label: '150 dpi' },
  { value: '300', label: '300 dpi' },
];

const field =
  'h-9 w-full rounded-lg border bg-background px-3 font-mono text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function PdfToImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [dpi, setDpi] = useSaved('dpi', '150', (v) => RESOLUTIONS.some((r) => r.value === v));
  const [format, setFormat] = useSaved<RenderFormat>('format', 'png', (v) => v === 'png' || v === 'jpeg');
  const [pages, setPages] = useSaved('pages', '');
  const [images, setImages] = useState<(RenderedPage & { preview: string })[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setImages(null);
    setError(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      setTotal(await pdfPageTotal(data));
      setFile(picked);
      setBytes(data);
    } catch {
      setFile(null);
      setBytes(null);
      setTotal(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const render = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setError(null);
    setImages(null);
    try {
      const out = await renderPdfPages(bytes, { dpi: Number(dpi), format, pages }, file.name);
      // The page's policy allows data: images but not blob:, so each preview is a data URL
      const withPreviews = await Promise.all(
        out.map(async (image) => ({
          ...image,
          preview: await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(image.blob);
          }),
        })),
      );
      setImages(withPreviews);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The pages could not be rendered');
    }
    setBusy(false);
  };

  const downloadAll = async () => {
    for (const image of images ?? []) {
      downloadFile(image.blob, image.name, image.blob.type);
      await new Promise((r) => setTimeout(r, 350));
    }
  };

  useToolRun(images ? `${format}\u0000${dpi}\u0000${images.length}` : null);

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
            <p className="font-mono text-[11.5px] text-faint">PDF only · drawn on your device</p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="image-source">
            <span>
              {file.name} · {total?.toLocaleString()} page{total === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <Choice label="Resolution" value={dpi} onChange={setDpi} options={RESOLUTIONS} />
            <Choice label="Format" value={format} onChange={setFormat} options={FORMATS} />
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-[13px] text-muted-foreground">
              Pages (empty for all)
              <input value={pages} onChange={(e) => setPages(e.target.value)} aria-label="Pages" placeholder="1-3, 7" className={field} />
            </label>
            <Button size="sm" onClick={() => void render()} disabled={busy}>
              Render pages
            </Button>
          </div>
          <StatusLine tone="muted">
            {format === 'png' ? 'PNG is lossless, so a 300 dpi page is a large file.' : 'JPEG is smaller; the quality is fixed at 92 to keep text readable.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Drawing the pages…</StatusLine>}

      {images && images.length > 0 && (
        <>
          <div className="flex items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="image-summary">
            <span>
              {images.length} image{images.length === 1 ? '' : 's'} · {dpi} dpi
            </span>
            <div className="ml-auto">
              <Button variant="outline" size="sm" onClick={() => void downloadAll()}>
                <Download /> Download all
              </Button>
            </div>
          </div>
          <ul className="divide-y" aria-label="Images">
            {images.map((image) => (
              <li key={image.page} className="flex items-center gap-3 p-3" data-testid="image-row">
                <img src={image.preview} alt={`Page ${image.page}`} className="h-16 w-12 shrink-0 rounded border bg-muted object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium" title={image.name}>
                    {image.name}
                  </p>
                  <p className="font-mono text-[12px] text-muted-foreground">
                    {image.width} × {image.height} · {formatBytes(image.blob.size)}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => downloadFile(image.blob, image.name, image.blob.type)}>
                  <Download /> Download
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
