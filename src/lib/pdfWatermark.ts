/**
 * Watermarks: where the mark goes is worked out here, pdf-lib draws it into each
 * page's own content stream, so it prints and copies with the page rather than
 * sitting on top as a separate layer.
 */
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { toPageSpace, visibleSize } from './pdfPageNumbers';

/** The colour of a text watermark. */
export type WatermarkColour = 'grey' | 'black' | 'red' | 'blue';

/** One mark in the middle, or the mark repeated across the page. */
export type WatermarkLayout = 'centre' | 'tile';

/** The turn given to the mark, in degrees anticlockwise. */
export type WatermarkAngle = 0 | 45 | 90;

export interface TextWatermark {
  kind: 'text';
  text: string;
  /** Type size in points. */
  size: number;
  colour: WatermarkColour;
  /** 0.05 to 1: how solid the mark is. */
  opacity: number;
  angle: WatermarkAngle;
  layout: WatermarkLayout;
}

export interface ImageWatermark {
  kind: 'image';
  /** PNG or JPEG bytes for the mark itself. */
  image: Uint8Array;
  mime: 'image/png' | 'image/jpeg';
  /** The mark's width as a share of the page's width, 0.1 to 1. */
  scale: number;
  opacity: number;
  layout: WatermarkLayout;
}

export type WatermarkOptions = TextWatermark | ImageWatermark;

export const COLOURS: Record<WatermarkColour, [number, number, number]> = {
  grey: [0.45, 0.45, 0.45],
  black: [0, 0, 0],
  red: [0.72, 0.11, 0.11],
  blue: [0.12, 0.29, 0.66],
};

export const MIN_SIZE = 8;
export const MAX_SIZE = 120;
export const MIN_OPACITY = 0.05;
export const MAX_OPACITY = 1;
export const MIN_SCALE = 0.1;
export const MAX_SCALE = 1;

/** Keeps a typed size inside what a page can carry. */
export function clampSize(size: number): number {
  if (!Number.isFinite(size)) return 48;
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(size)));
}

/** Keeps a typed opacity inside the range that is still visible on paper. */
export function clampOpacity(opacity: number): number {
  if (!Number.isFinite(opacity)) return 0.2;
  return Math.min(MAX_OPACITY, Math.max(MIN_OPACITY, Math.round(opacity * 100) / 100));
}

/** Keeps a typed scale inside the page. */
export function clampScale(scale: number): number {
  if (!Number.isFinite(scale)) return 0.5;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(scale * 100) / 100));
}

/** How many marks a tiled page carries, across and down. */
export const TILE_COLUMNS = 3;
export const TILE_ROWS = 4;

/**
 * Where the middle of each mark sits, in the reader's frame. A centred mark has
 * one; a tiled page has a grid of them, each in the middle of its own cell.
 */
export function watermarkSpots(box: { width: number; height: number }, layout: WatermarkLayout): { x: number; y: number }[] {
  if (layout === 'centre') return [{ x: box.width / 2, y: box.height / 2 }];
  const spots: { x: number; y: number }[] = [];
  for (let row = 0; row < TILE_ROWS; row++) {
    for (let column = 0; column < TILE_COLUMNS; column++) {
      spots.push({ x: (box.width * (column + 0.5)) / TILE_COLUMNS, y: (box.height * (row + 0.5)) / TILE_ROWS });
    }
  }
  return spots;
}

/**
 * The point pdf-lib needs: it draws text from its left edge on the baseline and
 * turns it anticlockwise about that point, so the anchor sits back from the
 * mark's middle by half its width and half its height, in the mark's own frame.
 * `height` is the drawn height (about 0.7 of the type size for a cap height).
 */
export function centreAnchor(
  centre: { x: number; y: number },
  width: number,
  height: number,
  angle: number,
): { x: number; y: number } {
  const turn = (angle * Math.PI) / 180;
  const along = { x: Math.cos(turn), y: Math.sin(turn) };
  const across = { x: -Math.sin(turn), y: Math.cos(turn) };
  return {
    x: centre.x - (width / 2) * along.x - (height / 2) * across.x,
    y: centre.y - (width / 2) * along.y - (height / 2) * across.y,
  };
}

/** How tall drawn text stands: a cap height, used to centre it vertically. */
export function drawnHeight(size: number): number {
  return size * 0.7;
}

/** Marks every page, and gives back the whole document. */
export async function addWatermark(bytes: Uint8Array, opts: WatermarkOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes);
  const opacity = clampOpacity(opts.opacity);

  const font = opts.kind === 'text' ? await doc.embedFont(StandardFonts.HelveticaBold) : null;
  const picture = opts.kind === 'image' ? (opts.mime === 'image/png' ? await doc.embedPng(opts.image) : await doc.embedJpg(opts.image)) : null;
  const size = opts.kind === 'text' ? clampSize(opts.size) : 0;
  const text = opts.kind === 'text' ? opts.text : '';
  const width = font ? font.widthOfTextAtSize(text, size) : 0;
  const height = opts.kind === 'text' ? drawnHeight(size) : 0;

  for (const page of doc.getPages()) {
    const rotation = page.getRotation().angle;
    const shown = visibleSize(page.getSize(), rotation);
    const turn = opts.kind === 'text' ? opts.angle : 0;
    const markWidth = opts.kind === 'image' && picture ? shown.width * clampScale(opts.scale) : width;
    const markHeight = opts.kind === 'image' && picture ? (markWidth * picture.height) / picture.width : height;

    for (const spot of watermarkSpots(shown, opts.layout)) {
      const anchor = centreAnchor(spot, markWidth, markHeight, turn);
      // A turned page's own coordinates are not the reader's: place the mark in
      // the reader's frame, then turn it back onto the page.
      const own = toPageSpace(anchor, shown, page.getSize(), rotation);
      const rotate = degrees(turn - rotation);
      if (opts.kind === 'text' && font) {
        const [r, g, b] = COLOURS[opts.colour] ?? COLOURS.grey;
        page.drawText(text, { x: own.x, y: own.y, size, font, color: rgb(r, g, b), opacity, rotate });
      } else if (picture) {
        page.drawImage(picture, { x: own.x, y: own.y, width: markWidth, height: markHeight, opacity, rotate });
      }
    }
  }
  return doc.save();
}
