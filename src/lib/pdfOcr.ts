/**
 * Reading the words out of a scanned PDF: pdf.js draws each page on a canvas,
 * tesseract.js reads the picture, and the text comes back. Everything runs in
 * the tab; the worker and its files are served from this site, not a CDN.
 */
import { baseOptions, pdfjs } from './pdfRender';
import { parsePageList } from './pdfSplit';

/** Where the OCR files live: copied into public/ocr, so nothing is fetched from anywhere else. */
export const OCR_ASSET_DIR = '/ocr';

/** The languages this build carries. */
export const OCR_LANGS = ['eng'] as const;
export type OcrLang = (typeof OCR_LANGS)[number];

export interface OcrOptions {
  /** Pages to read, 1-based; every page when empty. */
  pages?: string;
  /** Pixels per inch the page is drawn at before reading; 200 suits ordinary print. */
  dpi?: number;
  onProgress?: (done: number, total: number, stage: string) => void;
}

export interface OcrPage {
  page: number;
  text: string;
  /** How sure tesseract was, 0-100. */
  confidence: number;
}

/** Points per inch, the unit a PDF page is measured in. */
const POINTS_PER_INCH = 72;

type Worker = {
  recognize: (image: HTMLCanvasElement) => Promise<{ data: { text: string; confidence: number } }>;
  terminate: () => Promise<void>;
};

let workerPromise: Promise<Worker> | null = null;

/** One worker for the whole visit: starting it costs a few megabytes of downloads. */
async function worker(): Promise<Worker> {
  workerPromise ??= (async () => {
    const mod = (await import('tesseract.js')) as unknown as {
      createWorker: (lang: string, oem?: number, opts?: Record<string, unknown>) => Promise<Worker>;
    };
    return mod.createWorker('eng', 1, {
      workerPath: `${OCR_ASSET_DIR}/worker.min.js`,
      corePath: OCR_ASSET_DIR,
      langPath: OCR_ASSET_DIR,
      gzip: true,
      workerBlobURL: false,
      logger: () => {},
    });
  })();
  return workerPromise;
}

/** Releases the worker's memory when the page is left. */
export async function stopOcr(): Promise<void> {
  const running = workerPromise;
  workerPromise = null;
  if (!running) return;
  try {
    await (await running).terminate();
  } catch {
    // a worker that has already gone needs nothing
  }
}

/** Reads the chosen pages and returns the text of each. */
export async function ocrPdf(bytes: Uint8Array, opts: OcrOptions = {}): Promise<OcrPage[]> {
  const lib = await pdfjs();
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  const out: OcrPage[] = [];
  try {
    const total = doc.numPages;
    const chosen = opts.pages?.trim() ? parsePageList(opts.pages, total) : Array.from({ length: total }, (_, i) => i + 1);
    const scale = (opts.dpi ?? 200) / POINTS_PER_INCH;
    const engine = await worker();
    for (const [at, number] of chosen.entries()) {
      opts.onProgress?.(at, chosen.length, `Reading page ${number} of ${total}`);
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
      const { data } = await engine.recognize(canvas);
      out.push({ page: number, text: data.text.trim(), confidence: Math.round(data.confidence) });
      page.cleanup();
      opts.onProgress?.(at + 1, chosen.length, `Read page ${number} of ${total}`);
    }
    return out;
  } finally {
    void task.destroy();
  }
}

/** The text of every page, with a heading between them when there is more than one. */
export function joinOcrPages(pages: OcrPage[], marks: boolean): string {
  if (pages.length <= 1) return pages.map((page) => page.text).join('\n');
  return pages.map((page) => (marks ? `--- Page ${page.page} ---\n${page.text}` : page.text)).join('\n\n');
}

/** "scan.pdf" becomes "scan.txt". */
export function ocrFileName(source: string): string {
  return `${source.replace(/\.pdf$/i, '') || 'document'}.txt`;
}
