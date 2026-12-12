import { PDFDocument, rgb } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { addTextField, fieldBox, fieldedName, safeFieldName } from './pdfField';

async function onePage(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([600, 800]).drawRectangle({ x: 5, y: 5, width: 20, height: 20, color: rgb(0, 0, 0) });
  return doc.save();
}

describe('where the field goes', () => {
  it('measures across from the left and down from the top', () => {
    expect(fieldBox({ width: 600, height: 800 }, 0.1, 0.5, 0.5)).toEqual({ x: 60, y: 800 - 400 - 24, width: 300, height: 24 });
  });
  it('keeps the field inside the page', () => {
    expect(fieldBox({ width: 600, height: 800 }, 0.9, 0.1, 0.5).x).toBe(300);
  });
});

describe('field names', () => {
  it('replaces what a reader would reject', () => {
    expect(safeFieldName('Your name')).toBe('Your_name');
    expect(safeFieldName('  ')).toBe('field');
    expect(safeFieldName('a-b.c')).toBe('a_b_c');
  });
});

describe('adding the field', () => {
  it('leaves the PDF with one more field', async () => {
    const out = await addTextField(await onePage(), { page: 1, name: 'Your name', value: 'Ansh', across: 0.1, down: 0.3, share: 0.5 });
    const doc = await PDFDocument.load(out);
    const fields = doc.getForm().getFields();
    expect(fields).toHaveLength(1);
    expect(fields[0]!.getName()).toBe('Your_name');
  });
  it('names the copy', () => {
    expect(fieldedName('form.pdf')).toBe('form-field.pdf');
  });
});
