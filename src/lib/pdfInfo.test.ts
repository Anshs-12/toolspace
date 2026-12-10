import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { pointsToIn, pointsToMm, readPdfInfo, sheetName } from './pdfInfo';

const encode = (s: string) => new TextEncoder().encode(s);

/** A PDF whose objects are given as they would appear in the file. */
function pdf(body: string): Uint8Array {
  return encode(`%PDF-1.4\n${body}\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`);
}

const TWO_PAGES = `
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] >>
endobj
4 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Rotate 90 >>
endobj
5 0 obj
<< /Title (Quarterly report) /Author (Ansh) /Producer (toolspace) /CreationDate (D:20261210120000+00'00') >>
endobj
trailer
<< /Root 1 0 R /Info 5 0 R /Size 6 >>
%%EOF`;

describe('reading a PDF', () => {
  it('reads the version and the page tree', async () => {
    const info = await readPdfInfo(pdf(TWO_PAGES));
    expect(info.version).toBe('1.4');
    expect(info.pageCount).toBe(2);
    expect(info.pages).toEqual([
      { width: 595.28, height: 841.89, rotation: 0 },
      { width: 612, height: 792, rotation: 90 },
    ]);
    expect(info.sizes).toEqual([
      { width: 595.28, height: 841.89, count: 1 },
      { width: 612, height: 792, count: 1 },
    ]);
    expect(info.encrypted).toBe(false);
    expect(info.fileSize).toBeGreaterThan(100);
  });

  it('reads the document information dictionary', async () => {
    const info = await readPdfInfo(pdf(TWO_PAGES));
    expect(info.metadata.title).toBe('Quarterly report');
    expect(info.metadata.author).toBe('Ansh');
    expect(info.metadata.producer).toBe('toolspace');
    expect(info.metadata.created).toBe("D:20261210120000+00'00'");
    expect(info.metadata.subject).toBeNull();
  });

  it('takes a page size from the page tree when a page has none of its own', async () => {
    const info = await readPdfInfo(
      pdf(`
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 /MediaBox [0 0 612 1008] >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R >>
endobj
4 0 obj
<< /Type /Page /Parent 2 0 R >>
endobj`),
    );
    expect(info.pageCount).toBe(2);
    expect(info.sizes).toEqual([{ width: 612, height: 1008, count: 2 }]);
  });

  it('follows a MediaBox that is an indirect reference', async () => {
    const info = await readPdfInfo(
      pdf(`
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox 4 0 R >>
endobj
4 0 obj
[0 0 419.53 595.28]`),
    );
    expect(info.pages[0]).toEqual({ width: 419.53, height: 595.28, rotation: 0 });
    expect(sheetName(419.53, 595.28)).toBe('A5');
  });

  it('reads a page tree that lives in a compressed object stream', async () => {
    const inner = ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] >>'];
    const parts: string[] = [];
    let offset = 0;
    inner.forEach((body, i) => {
      parts.push(`${2 + i} ${offset}`);
      offset += body.length + 1;
    });
    const header = `${parts.join(' ')} `;
    const content = header + inner.join(' ');
    const packed = deflateSync(Buffer.from(content, 'latin1'));
    const bytes = Buffer.concat([
      Buffer.from(
        '%PDF-1.5\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n4 0 obj\n' +
          `<< /Type /ObjStm /N 2 /First ${header.length} /Filter /FlateDecode /Length ${packed.length} >>\nstream\n`,
        'latin1',
      ),
      packed,
      Buffer.from('\nendstream\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'latin1'),
    ]);
    const info = await readPdfInfo(new Uint8Array(bytes));
    expect(info.objectStreams).toBe(true);
    expect(info.pageCount).toBe(1);
    expect(info.pages[0]).toEqual({ width: 595.28, height: 841.89, rotation: 0 });
  });

  it('says when a file is encrypted, linearized, tagged or PDF/A', async () => {
    const info = await readPdfInfo(
      pdf(`
1 0 obj
<< /Type /Catalog /Pages 2 0 R /MarkInfo << /Marked true >> >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>
endobj
6 0 obj
<< /Filter /Standard /V 2 /R 3 >>
endobj
trailer
<< /Root 1 0 R /Encrypt 6 0 R >>
%%EOF`),
    );
    expect(info.encrypted).toBe(true);
    expect(info.tagged).toBe(true);
    expect(info.linearized).toBe(false);
    expect(info.xmp).toBe(false);
    expect(info.pdfa).toBeNull();
  });

  it('reads a title written as UTF-16 and finds the XMP block', async () => {
    const info = await readPdfInfo(
      pdf(`
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] >>
endobj
5 0 obj
<< /Title <FEFF0051007500610072007400650072006C0079> /Producer (Acme\\040Writer) >>
endobj
6 0 obj
<< /Type /Metadata /Subtype /XML /Length 120 >>
stream
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF><rdf:Description pdfaid:part="2" pdfaid:conformance="B"/></rdf:RDF></x:xmpmeta>
endstream
endobj
trailer
<< /Root 1 0 R /Info 5 0 R >>
%%EOF`),
    );
    expect(info.metadata.title).toBe('Quarterly');
    // \\040 is an octal escape for a space
    expect(info.metadata.producer).toBe('Acme Writer');
    expect(info.xmp).toBe(true);
    expect(info.pdfa).toBe('2');
  });

  it('refuses a file that is not a PDF', async () => {
    await expect(readPdfInfo(encode('just some text'))).rejects.toThrow(/does not start like a PDF/);
  });

  it('reports what it cannot read instead of inventing pages', async () => {
    const info = await readPdfInfo(encode('%PDF-1.7\nnothing else here\n%%EOF\n'));
    expect(info.pageCount).toBe(0);
    expect(info.sizes).toEqual([]);
    expect(info.metadata.title).toBeNull();
  });
});

describe('page sizes in the units people use', () => {
  it('converts points to millimetres and inches', () => {
    expect(pointsToMm(595.28)).toBeCloseTo(210, 1);
    expect(pointsToIn(612)).toBeCloseTo(8.5, 2);
  });

  it('names the common sheets, either way up', () => {
    expect(sheetName(595.28, 841.89)).toBe('A4');
    expect(sheetName(841.89, 595.28)).toBe('A4');
    expect(sheetName(612, 792)).toBe('Letter');
    expect(sheetName(612, 1008)).toBe('Legal');
    expect(sheetName(300, 400)).toBeNull();
  });
});
