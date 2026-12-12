/**
 * Rebuilding a PDF out of pictures of its own pages. pdf.js draws each page on
 * a canvas, the browser encodes it as a JPEG, and pdf-lib puts those JPEGs back
 * into a PDF of the same page size. It is how a heavy file gets small: the text
 * and the embedded fonts are replaced by one image per page.
 */
import { PDFDocument } from 'pdf-lib';
import { baseOptions, clampDpi, pdfjs } from './pdfRender';

export interface RasterOptions {
  /** Pixels per inch each page is drawn at; 72 is the page's own size. */
  dpi: number;
  /** JPEG quality, 0-1. */
  quality: number;
  /** Turn every page grey rather than colour. */
  gray?: boolean;
}

/** The page as the browser draws it: white paper, the page on top, optionally grey. */
async function drawPage(canvas: HTMLCanvasElement, viewport: { width: number; height: number }, render: (context: CanvasRenderingContext2D) => Promise<void>, gray: boolean) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser would not give the page a canvas to draw on');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  await render(context);
  if (!gray) return;
  const picture = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = picture.data;
  for (let i = 0; i < pixels.length; i += 4) {
    // the usual luma weights: green carries most of what an eye sees
    const luma = 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!;
    pixels[i] = luma;
    pixels[i + 1] = luma;
    pixels[i + 2] = luma;
  }
  context.putImageData(picture, 0, 0);
}

/** Every page as a JPEG, back inside a PDF of the same page sizes. */
export async function rasterizePdf(bytes: Uint8Array, opts: RasterOptions): Promise<Uint8Array> {
  const lib = await pdfjs();
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  const out = await PDFDocument.create();
  try {
    const scale = clampDpi(opts.dpi) / 72;
    for (let number = 1; number <= doc.numPages; number++) {
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      await drawPage(
        canvas,
        viewport,
        async (context) => {
          await page.render({ canvas, canvasContext: context, viewport }).promise;
        },
        Boolean(opts.gray),
      );
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', opts.quality));
      if (!blob) throw new Error(`Page ${number} could not be drawn`);
      const jpeg = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const sheet = out.addPage([viewport.width / scale, viewport.height / scale]);
      sheet.drawImage(jpeg, { x: 0, y: 0, width: sheet.getWidth(), height: sheet.getHeight() });
      page.cleanup();
    }
    return await out.save();
  } finally {
    void task.destroy();
  }
}

/** "report.pdf" becomes "report-compressed.pdf". */
export function rebuiltName(source: string, suffix: string): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-${suffix}.pdf`;
}

/** How much a rebuild changed the file, in whole percent. */
export function sizeChange(before: number, after: number): { percent: number; smaller: boolean; same: boolean } {
  if (before <= 0) return { percent: 0, smaller: false, same: true };
  const percent = Math.round(((after - before) / before) * 100);
  return { percent: Math.abs(percent), smaller: after < before, same: percent === 0 };
}

/** A readable file size for a status line. */
export function showSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
