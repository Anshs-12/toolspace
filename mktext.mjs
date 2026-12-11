import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { writeFileSync } from 'node:fs';
const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
const page = doc.addPage([595.28, 841.89]);
page.drawText('Standard font, not embedded', { x: 60, y: 760, size: 24, font, color: rgb(0, 0, 0) });
page.drawText('If the standard font data cannot be read, these glyphs go missing.', { x: 60, y: 720, size: 12, font });
writeFileSync('/tmp/text.pdf', await doc.save());
console.log('wrote /tmp/text.pdf');
