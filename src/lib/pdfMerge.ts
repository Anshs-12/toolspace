/** Joining PDFs, with pdf-lib doing the object copying. Everything stays in the tab. */
import { EncryptedPDFError, PDFDocument } from 'pdf-lib';

export interface MergeSource {
  /** Shown in an error message, so people know which file is the problem. */
  name: string;
  bytes: Uint8Array;
}

export interface MergeResult {
  bytes: Uint8Array;
  pageCount: number;
  /** Pages taken from each source, in the order they were merged. */
  sources: { name: string; pages: number }[];
}

/** How many pages a PDF has, without changing it. */
export async function pdfPageCount(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return doc.getPageCount();
}

/**
 * Joins PDFs in the order given. Pages are copied as they are, so nothing is
 * re-encoded; a file with a password is refused rather than half-read.
 */
export async function mergePdfs(sources: MergeSource[], opts: { title?: string; now?: Date } = {}): Promise<MergeResult> {
  if (!sources.length) throw new Error('There is nothing to merge');
  const out = await PDFDocument.create();
  const counts: { name: string; pages: number }[] = [];
  for (const source of sources) {
    let doc: PDFDocument;
    try {
      doc = await PDFDocument.load(source.bytes, { updateMetadata: false });
    } catch (e) {
      if (e instanceof EncryptedPDFError) throw new Error(`${source.name} is password-protected, so it cannot be merged until it is unlocked`);
      throw new Error(`${source.name} could not be read as a PDF`);
    }
    const pages = await out.copyPages(doc, doc.getPageIndices());
    for (const page of pages) out.addPage(page);
    counts.push({ name: source.name, pages: pages.length });
  }
  out.setProducer('toolspace.tech');
  out.setCreator('toolspace.tech merge PDF');
  if (opts.title?.trim()) out.setTitle(opts.title.trim());
  const created = opts.now ?? new Date();
  out.setCreationDate(created);
  out.setModificationDate(created);
  return { bytes: await out.save(), pageCount: counts.reduce((n, c) => n + c.pages, 0), sources: counts };
}
