/** Adding a fillable text field to a page. */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface FieldOptions {
  /** 1-based page the field goes on. */
  page: number;
  /** The field's name, which is what a reader shows and what a form reader reports. */
  name: string;
  /** Text already in the field. */
  value: string;
  /** Where it sits, as a share of the page from the left and the top. */
  across: number;
  down: number;
  /** Share of the page width the field takes. */
  share: number;
}

/** Where the field goes, in points from the bottom left. */
export function fieldBox(page: { width: number; height: number }, across: number, down: number, share: number, height = 24): { x: number; y: number; width: number; height: number } {
  const clamp = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const width = Math.max(40, page.width * clamp(share));
  return {
    x: Math.min(page.width - width, clamp(across) * page.width),
    y: page.height - clamp(down) * page.height - height,
    width,
    height,
  };
}

/** A field name that a PDF reader will accept: letters, digits and underscores. */
export function safeFieldName(name: string): string {
  const cleaned = name.trim().replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned || 'field';
}

/** Writes the field into the page and saves. */
export async function addTextField(bytes: Uint8Array, opts: FieldOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  const page = pages[Math.min(pages.length, Math.max(1, Math.round(opts.page))) - 1];
  if (!page) throw new Error('That page is not in this PDF');
  const form = doc.getForm();
  const field = form.createTextField(safeFieldName(opts.name));
  if (opts.value) field.setText(opts.value);
  const { width, height } = page.getSize();
  const box = fieldBox({ width, height }, opts.across, opts.down, opts.share);
  field.addToPage(page, { x: box.x, y: box.y, width: box.width, height: box.height, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 1 });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  void font;
  return doc.save();
}

export function fieldedName(source: string): string {
  return `${source.replace(/\.pdf$/i, '') || 'document'}-field.pdf`;
}
