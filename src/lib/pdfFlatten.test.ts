import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { countFields, flattenPdf, flattenedName } from './pdfFlatten';

async function formPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Name', { x: 56, y: 700, size: 12, font });
  const field = doc.getForm().createTextField('name');
  field.setText('Ansh');
  field.addToPage(page, { x: 56, y: 660, width: 200, height: 24 });
  return doc.save();
}

describe('flattening a form', () => {
  it('reports the fields it found', async () => {
    expect(await countFields(await formPdf())).toBe(1);
  });
  it('leaves a PDF with no fields behind', async () => {
    const { bytes, report } = await flattenPdf(await formPdf());
    expect(report).toEqual({ fields: 1, pages: 1 });
    expect(await countFields(bytes)).toBe(0);
    const out = await PDFDocument.load(bytes);
    expect(out.getPageCount()).toBe(1);
  });
  it('does nothing to a PDF that has no form', async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    const { report } = await flattenPdf(await doc.save());
    expect(report.fields).toBe(0);
  });
  it('names the copy', () => {
    expect(flattenedName('form.pdf')).toBe('form-flat.pdf');
    expect(flattenedName('.pdf')).toBe('document-flat.pdf');
  });
});
