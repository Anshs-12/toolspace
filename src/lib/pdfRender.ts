/**
 * PDF to image: pdf.js draws the page, the browser's canvas turns it into a
 * file. The library and its worker are loaded on first use, so a visitor who
 * never opens a PDF downloads none of it.
 */
import { parsePageList } from './pdfSplit';

/** Where the build puts pdf.js's fallback files: character maps, standard fonts and its wasm codecs. */
export const PDFJS_ASSET_DIR = '/pdfjs/';

/** Points per inch: a PDF page is measured in these, a screen in pixels. */
const POINTS_PER_INCH = 72;

export type RenderFormat = 'png' | 'jpeg';

export interface RenderOptions {
  /** Pixels per inch of the rendered page; 72 is the page's own size. */
  dpi: number;
  format: RenderFormat;
  /** 0–1, for JPEG only; PNG is always lossless. */
  quality?: number;
  /** Pages to render, 1-based; every page when empty. */
  pages?: string;
}

export interface RenderedPage {
  /** 1-based page number in the document. */
  page: number;
  name: string;
  blob: Blob;
  width: number;
  height: number;
}

const MIN_DPI = 36;
const MAX_DPI = 600;

/** Keeps a typed resolution inside what a browser can draw without running out of memory. */
export function clampDpi(dpi: number): number {
  if (!Number.isFinite(dpi)) return 150;
  return Math.min(MAX_DPI, Math.max(MIN_DPI, Math.round(dpi)));
}

/** The canvas scale that turns a page's own points into pixels at this resolution. */
export function scaleForDpi(dpi: number): number {
  return clampDpi(dpi) / POINTS_PER_INCH;
}

/** The file a page is saved as: the document's name, the page number, the format. */
export function pageFileName(source: string, page: number, format: RenderFormat): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-page-${page}.${format === 'png' ? 'png' : 'jpg'}`;
}

type Pdfjs = typeof import('pdfjs-dist');

let loading: Promise<Pdfjs> | null = null;

/** Loads pdf.js once, with its worker and fallback files served from this site. */
export async function pdfjs(): Promise<Pdfjs> {
  loading ??= (async () => {
    const lib = await import('pdfjs-dist');
    const worker = await import('pdfjs-dist/build/pdf.worker.mjs?url');
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  })();
  return loading;
}

/** Options every document gets: no eval (the page's policy blocks it), and our own asset files. */
export const baseOptions = () => ({
  cMapUrl: `${PDFJS_ASSET_DIR}cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `${PDFJS_ASSET_DIR}standard_fonts/`,
  wasmUrl: `${PDFJS_ASSET_DIR}wasm/`,
  isEvalSupported: false,
  useSystemFonts: true,
});

/** How many pages a document has, without rendering anything. */
export async function pdfPageTotal(bytes: Uint8Array): Promise<number> {
  const lib = await pdfjs();
  // pdf.js takes ownership of the buffer it is given and detaches it, so it gets a copy
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  try {
    return doc.numPages;
  } finally {
    void task.destroy();
  }
}

/**
 * Renders the chosen pages to images. Each page is drawn on a canvas at the
 * asked resolution and encoded by the browser; the document is destroyed
 * afterwards so its memory goes back.
 */
export async function renderPdfPages(bytes: Uint8Array, opts: RenderOptions, source = 'document.pdf'): Promise<RenderedPage[]> {
  const lib = await pdfjs();
  const task = lib.getDocument({ data: bytes.slice(), ...baseOptions() });
  const doc = await task.promise;
  try {
    const pages = opts.pages?.trim() ? parsePageList(opts.pages, doc.numPages) : Array.from({ length: doc.numPages }, (_, i) => i + 1);
    const scale = scaleForDpi(opts.dpi);
    const out: RenderedPage[] = [];
    for (const number of pages) {
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('This browser would not give the page a canvas to draw on');
      // JPEG has no transparency: white behind the page, so nothing turns black
      if (opts.format === 'jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, opts.format === 'png' ? 'image/png' : 'image/jpeg', opts.quality ?? 0.92));
      if (!blob) throw new Error(`Page ${number} could not be turned into an image`);
      out.push({ page: number, name: pageFileName(source, number, opts.format), blob, width: canvas.width, height: canvas.height });
      page.cleanup();
    }
    return out;
  } finally {
    void task.destroy();
  }
}
