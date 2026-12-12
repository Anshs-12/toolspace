/** A line of text at the top and the bottom of every page. */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface StampOptions {
  header: string;
  footer: string;
  /** Add "Page 3 of 12" to the footer. */
  numbers: boolean;
  /** Font size in points. */
  size: number;
  /** Distance from the page edge, in points. */
  margin: number;
}

/** Fills {page} and {pages} in a line of text. */
export function fillTokens(text: string, page: number, total: number): string {
  return text.replace(/\{page\}/gi, String(page)).replace(/\{pages\}/gi, String(total));
}

/** What goes at the top and the bottom of this page, with the numbers added when asked. */
export function stampLines(opts: StampOptions, page: number, total: number): { header: string; footer: string } {
  const header = fillTokens(opts.header, page, total).trim();
  const footer = fillTokens(opts.footer, page, total).trim();
  const numbers = opts.numbers ? `Page ${page} of ${total}` : '';
  return {
    header,
    footer: [footer, numbers].filter(Boolean).join('   '),
  };
}

/** Writes the header and footer onto every page. */
export async function stampPdf(bytes: Uint8Array, opts: StampOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  pages.forEach((page, index) => {
    const { header, footer } = stampLines(opts, index + 1, pages.length);
    const { width, height } = page.getSize();
    if (header) {
      const size = opts.size;
      const textWidth = font.widthOfTextAtSize(header, size);
      page.drawText(header, { x: Math.max(4, (width - textWidth) / 2), y: height - opts.margin - size, size, font, color: rgb(0.25, 0.25, 0.25) });
    }
    if (footer) {
      const size = opts.size;
      const textWidth = font.widthOfTextAtSize(footer, size);
      page.drawText(footer, { x: Math.max(4, (width - textWidth) / 2), y: opts.margin, size, font, color: rgb(0.25, 0.25, 0.25) });
    }
  });
  return doc.save();
}
