import { describe, expect, it } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { pdfErrorMessage } from './pdfError';

describe('pdfErrorMessage', () => {
  it('explains a character the standard fonts cannot write', async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage();
    let caught: unknown;
    try {
      page.drawText('机密', { font });
    } catch (e) {
      caught = e;
    }
    const message = pdfErrorMessage(caught, 'fallback');
    expect(message).toContain('cannot write "机"');
    expect(message).not.toContain('WinAnsi');
  });

  it('keeps any other message, and falls back for a non-error', () => {
    expect(pdfErrorMessage(new Error('No PDF is open'), 'fallback')).toBe('No PDF is open');
    expect(pdfErrorMessage('boom', 'fallback')).toBe('fallback');
    expect(pdfErrorMessage(new Error(''), 'fallback')).toBe('fallback');
  });
});
