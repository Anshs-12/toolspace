/** Turning a fillable PDF into a plain one: the answers become part of the page. */
import { PDFDocument } from 'pdf-lib';

export interface FlattenReport {
  fields: number;
  pages: number;
}

/** Fills every field into the page and drops the interactive form. */
export async function flattenPdf(bytes: Uint8Array): Promise<{ bytes: Uint8Array; report: FlattenReport }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const form = doc.getForm();
  const fields = form.getFields().length;
  if (fields) form.flatten();
  const saved = await doc.save();
  return { bytes: saved, report: { fields, pages: doc.getPageCount() } };
}

/** Reads how many fields a PDF has without changing it. */
export async function countFields(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  return doc.getForm().getFields().length;
}

export function flattenedName(source: string): string {
  const base = source.replace(/\.pdf$/i, '') || 'document';
  return `${base}-flat.pdf`;
}
