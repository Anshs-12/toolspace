/** Drawing each page of a PDF into pixels, for the checks that look at ink. */
import { baseOptions, pdfjs } from './pdfRender';

export interface PagePixels {
  page: number;
  width: number;
  height: number;
  /** Pixels per point the page was drawn at. */
  scale: number;
  pixels: Uint8ClampedArray;
}

/** Draws every page at this resolution and hands back its pixels. */
export async function pagePixels(bytes: Uint8Array, dpi = 72, onPage?: (page: number, total: number) => void): Promise<PagePixels[]> {
  const lib = await pdfjs();
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  const out: PagePixels[] = [];
  try {
    const scale = dpi / 72;
    for (let number = 1; number <= doc.numPages; number++) {
      onPage?.(number, doc.numPages);
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('This browser would not give the page a canvas to draw on');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      const picture = context.getImageData(0, 0, canvas.width, canvas.height);
      out.push({ page: number, width: canvas.width, height: canvas.height, scale, pixels: picture.data });
      page.cleanup();
    }
    return out;
  } finally {
    void task.destroy();
  }
}
