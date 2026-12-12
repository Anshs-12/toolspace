/**
 * Looking at a page's pixels: is it blank, and where does the ink start and
 * end? Used to drop empty pages and to trim white margins. The pixel helpers
 * take plain numbers, so they can be tested without a browser.
 */

/** A pixel counts as ink when it is darker than this on the 0-255 scale. */
export const INK_LEVEL = 200;

/** The share of a page that has to be ink before it counts as anything but blank. */
export const BLANK_SHARE = 0.001;

/** How much of the picture is ink, from 0 to 1. */
export function inkShare(pixels: Uint8ClampedArray): number {
  const total = Math.floor(pixels.length / 4);
  if (!total) return 0;
  let ink = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    // the eye's own weighting: green carries most of the brightness
    const luma = 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!;
    const alpha = pixels[i + 3]!;
    if (alpha > 8 && luma < INK_LEVEL) ink++;
  }
  return ink / total;
}

/** A page with almost nothing on it, such as a blank side of a scan. */
export function isBlank(share: number): boolean {
  return share < BLANK_SHARE;
}

export interface InkBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** The smallest box that holds every inked pixel, in pixels; null when there is none. */
export function inkBox(pixels: Uint8ClampedArray, width: number, height: number): InkBox | null {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      const luma = 0.2126 * pixels[at]! + 0.7152 * pixels[at + 1]! + 0.0722 * pixels[at + 2]!;
      if (pixels[at + 3]! > 8 && luma < INK_LEVEL) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return right < left || bottom < top ? null : { left, top, right, bottom };
}

/** The same box in points, for a page drawn at this many pixels per point. */
export function boxInPoints(box: InkBox, scale: number, page: { width: number; height: number }, pad = 12): { x: number; y: number; width: number; height: number } {
  const left = Math.max(0, box.left / scale - pad);
  const right = Math.min(page.width, box.right / scale + pad);
  const top = Math.max(0, box.top / scale - pad);
  const bottom = Math.min(page.height, box.bottom / scale + pad);
  return { x: left, y: page.height - bottom, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}

/** The pages that survive: everything except the ones marked blank. */
export function keptPages(total: number, blank: boolean[]): number[] {
  return Array.from({ length: total }, (_, i) => i + 1).filter((page) => !blank[page - 1]);
}
