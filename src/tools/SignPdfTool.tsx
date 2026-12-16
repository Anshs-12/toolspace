import { useEffect, useRef, useState } from 'react';
import { Download, Eraser, FileUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { pdfPageTotal } from '@/lib/pdfRender';
import { pdfErrorMessage } from '@/lib/pdfError';
import { pagesToSign, signPdf, type Corner, type Where } from '@/lib/pdfSign';
import { Button } from '@/components/ui/button';
import { LinkInput, IconButton, StatusLine, downloadFile } from './shared';
import ToolBar from './ToolBar';
import { useSaved } from './saved';
import { useToolRun } from '@/lib/analytics';
import { samplePdf } from './pdfSample';

const CORNERS: { value: Corner; label: string }[] = [
  { value: 'bottom-right', label: 'Bottom right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'top-right', label: 'Top right' },
  { value: 'top-left', label: 'Top left' },
];

const MM = 72 / 25.4;

/** A box to sign in, drawn with a finger, a pen or the mouse. */
function SignaturePad({ ink }: { ink: React.RefObject<HTMLCanvasElement | null> }) {
  const drawing = useRef(false);
  useEffect(() => {
    const canvas = ink.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(canvas.clientWidth * ratio);
    canvas.height = Math.floor(canvas.clientHeight * ratio);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.scale(ratio, ratio);
    context.lineWidth = 2.4;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#111111';
  }, [ink]);
  const at = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  return (
    <canvas
      ref={ink}
      aria-label="Signature"
      className="h-[170px] w-full cursor-crosshair touch-none rounded-lg border bg-white text-black"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drawing.current = true;
        const context = event.currentTarget.getContext('2d');
        const point = at(event);
        context?.beginPath();
        context?.moveTo(point.x, point.y);
      }}
      onPointerMove={(event) => {
        if (!drawing.current) return;
        const context = event.currentTarget.getContext('2d');
        const point = at(event);
        context?.lineTo(point.x, point.y);
        context?.stroke();
      }}
      onPointerUp={() => {
        drawing.current = false;
      }}
      onPointerLeave={() => {
        drawing.current = false;
      }}
    />
  );
}

/** The ink on the pad, cropped to what was actually drawn, as a PNG. */
async function inkPng(canvas: HTMLCanvasElement): Promise<{ bytes: Uint8Array; empty: boolean }> {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser would not give the signature a canvas');
  const { width, height } = canvas;
  const picture = context.getImageData(0, 0, width, height);
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = picture.data[(y * width + x) * 4 + 3]!;
      if (alpha > 8) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < left || bottom < top) return { bytes: new Uint8Array(), empty: true };
  const pad = 8;
  const box = {
    x: Math.max(0, left - pad),
    y: Math.max(0, top - pad),
    width: Math.min(width, right + pad) - Math.max(0, left - pad) + 1,
    height: Math.min(height, bottom + pad) - Math.max(0, top - pad) + 1,
  };
  const trimmed = document.createElement('canvas');
  trimmed.width = box.width;
  trimmed.height = box.height;
  trimmed.getContext('2d')?.drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
  const blob = await new Promise<Blob | null>((resolve) => trimmed.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The signature could not be saved');
  return { bytes: new Uint8Array(await blob.arrayBuffer()), empty: false };
}

export default function SignPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pages, setPages] = useState(0);
  const [where, setWhere] = useSaved<Where>('where', 'last', (v) => v === 'last' || v === 'first' || v === 'all' || typeof v === 'number');
  const [corner, setCorner] = useSaved<Corner>('corner', 'bottom-right', (v) => CORNERS.some((c) => c.value === v));
  const [width, setWidth] = useSaved('width', '45');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ink = useRef<HTMLCanvasElement | null>(null);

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

  const save = async () => {
    if (!bytes || !file || !ink.current) return;
    setBusy(true);
    setError(null);
    try {
      const png = await inkPng(ink.current);
      if (png.empty) throw new Error('Sign in the box first: the page needs some ink');
      const signed = await signPdf(bytes, png.bytes, { where, width: Number(width) * MM, margin: 36, corner });
      downloadFile(new Blob([signed as unknown as BlobPart], { type: 'application/pdf' }), `${file.name.replace(/\.pdf$/i, '')}-signed.pdf`, 'application/pdf');
    } catch (e) {
      setError(pdfErrorMessage(e, 'The signature could not be added'));
    }
    setBusy(false);
  };

  const target = pages ? pagesToSign(where, pages) : [];

  useToolRun(file ? `${corner}\u0000${where}` : null);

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
          <div className="flex flex-wrap items-center gap-3 border-y px-4 py-2 font-mono text-[12.5px]" data-testid="sign-source">
            <span>
              {file.name} · {pages.toLocaleString()} page{pages === 1 ? '' : 's'}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <IconButton label="Choose another PDF" onClick={() => setFile(null)}>
                <X />
              </IconButton>
            </div>
          </div>

          <div className="border-b px-4 py-3">
            <p className="mb-2 text-[13px] text-muted-foreground">Sign in the box with a finger, a pen or the mouse</p>
            <SignaturePad ink={ink} />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const canvas = ink.current;
                  const context = canvas?.getContext('2d');
                  if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
                }}
              >
                <Eraser /> Clear
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              On which pages
              <select
                value={String(where)}
                onChange={(e) => setWhere(e.target.value === 'last' || e.target.value === 'first' || e.target.value === 'all' ? (e.target.value as Where) : Number(e.target.value))}
                aria-label="Which pages"
                className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring"
              >
                <option value="last">Last page</option>
                <option value="first">First page</option>
                <option value="all">Every page</option>
                {pages > 1 && <option value="1">Page 1</option>}
                {pages > 1 && <option value="2">Page 2</option>}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Corner
              <select value={corner} onChange={(e) => setCorner(e.target.value as Corner)} aria-label="Corner" className="h-9 rounded-lg border bg-background px-2 font-mono text-[13px] outline-none focus-visible:border-ring">
                {CORNERS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[13px] text-muted-foreground">
              Width (mm)
              <input
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                aria-label="Signature width in millimetres"
                inputMode="decimal"
                className="h-9 w-[110px] rounded-lg border bg-background px-2 text-center font-mono text-[14px] outline-none focus-visible:border-ring"
              />
            </label>
            <Button size="sm" onClick={() => void save()} disabled={busy || !target.length}>
              <Download /> Save signed PDF
            </Button>
          </div>

          <StatusLine tone="muted">
            {target.length
              ? `The signature goes on page ${target.join(', ')} of ${pages}, in the ${CORNERS.find((c) => c.value === corner)!.label.toLowerCase()} corner, ${Number(width).toFixed(0)} mm wide. The signature becomes part of the page, so it stays where it is put.`
              : 'That page is not in this file.'}
          </StatusLine>
        </>
      )}

      {error && <StatusLine tone="error">{error}</StatusLine>}
      {busy && <StatusLine tone="muted">Working…</StatusLine>}
    </>
  );
}
