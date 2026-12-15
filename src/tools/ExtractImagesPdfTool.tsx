import { useState } from 'react';
import { Download, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { extractJpegs, imageName, type EmbeddedImage } from '@/lib/pdfImages2';
import { showSize } from '@/lib/pdfRaster';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

export default function ExtractImagesPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<EmbeddedImage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const take = async (picked: File) => {
    setBusy(true);
    setError(null);
    setImages(null);
    try {
      const data = new Uint8Array(await picked.arrayBuffer());
      const found = await extractJpegs(data);
      setFile(picked);
      setImages(found);
    } catch {
      setFile(null);
      setError(`${picked.name} is password-protected or not a PDF`);
    }
    setBusy(false);
  };

  const saveOne = (image: EmbeddedImage) => {
    if (!file) return;
    downloadFile(new Blob([image.bytes as unknown as BlobPart], { type: 'image/jpeg' }), imageName(file.name, image.index), 'image/jpeg');
  };

  const saveAll = () => {
    images?.forEach((image, at) => {
      setTimeout(() => saveOne(image), at * 300);
    });
  };

  useToolRun(file ? `${images?.length ?? 0}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="images-source">
            <span>
              {file.name} · {images?.length ?? 0} picture{(images?.length ?? 0) === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          {images && images.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
                <Button size="sm" onClick={saveAll} disabled={busy}>
                  <Download /> Save all {images.length}
                </Button>
              </div>
              <ul className="divide-y border-b">
                {images.map((image) => (
                  <li key={image.index} className="flex flex-wrap items-center gap-3 px-4 py-2 font-mono text-[12.5px]">
                    <span>
                      {imageName(file.name, image.index)} · {image.width} × {image.height} · {showSize(image.bytes.length)}
                    </span>
                    <span className="text-muted-foreground">
                      page{image.pages.length > 1 ? 's' : ''} {image.pages.join(', ')}
                    </span>
                    <div className="ml-auto">
                      <IconButton label={`Save ${imageName(file.name, image.index)}`} onClick={() => saveOne(image)}>
                        <Download />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
              <StatusLine tone="muted">
                These are the JPEG pictures stored inside the PDF, copied out byte for byte, so each one is exactly what the document holds.
                Pictures saved any other way (PNG, JPX or a drawing made of shapes) are not in this list.
              </StatusLine>
            </>
          ) : (
            <StatusLine tone="warn">
              No JPEG pictures are stored in this PDF. Its pictures are either drawn as shapes or saved in another format, and this tool does
              not re-encode them. To turn pages into images instead, use PDF to image.
            </StatusLine>
          )}
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Looking inside the file…</StatusLine>}
    </>
  );
}
