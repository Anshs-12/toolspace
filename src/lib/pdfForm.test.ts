import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { fillForm, filledName, readForm } from './pdfForm';

async function formPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Name', { x: 56, y: 700, size: 12, font });
  const form = doc.getForm();
  form.createTextField('name').addToPage(page, { x: 56, y: 660, width: 200, height: 24 });
  form.createCheckBox('agree').addToPage(page, { x: 56, y: 620, width: 16, height: 16 });
  const country = form.createDropdown('country');
  country.addOptions(['India', 'Ireland']);
  country.addToPage(page, { x: 56, y: 580, width: 200, height: 24 });
  return doc.save();
}

describe('reading a form', () => {
  it('lists each field with what it holds', async () => {
    const fields = await readForm(await formPdf());
    expect(fields.map((f) => [f.name, f.kind])).toEqual([
      ['name', 'text'],
      ['agree', 'checkbox'],
      ['country', 'choice'],
    ]);
    expect(fields[2]!.options).toEqual(['India', 'Ireland']);
  });
});

describe('writing answers', () => {
  it('fills text, ticks a box and picks an option', async () => {
    const { bytes, filled, skipped } = await fillForm(await formPdf(), { name: 'Ansh', agree: 'yes', country: 'Ireland' });
    expect(filled).toBe(3);
    expect(skipped).toEqual([]);
    const after = await readForm(bytes);
    expect(after.find((f) => f.name === 'name')!.value).toBe('Ansh');
    expect(after.find((f) => f.name === 'agree')!.value).toBe('yes');
    expect(after.find((f) => f.name === 'country')!.value).toBe('Ireland');
  });
  it('refuses an option the field does not offer', async () => {
    const { skipped } = await fillForm(await formPdf(), { country: 'Peru' });
    expect(skipped).toEqual(['country']);
  });
  it('names the copy', () => {
    expect(filledName('form.pdf')).toBe('form-filled.pdf');
  });
});
