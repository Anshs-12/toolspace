/** Getting a PDF under a size limit by redrawing its pages smaller and smaller. */
import { rasterizePdf } from './pdfRaster';

export interface Attempt {
  dpi: number;
  quality: number;
  bytes: number;
}

/** The settings to try, from best-looking to smallest. */
export const LADDER: { dpi: number; quality: number }[] = [
  { dpi: 200, quality: 0.8 },
  { dpi: 150, quality: 0.7 },
  { dpi: 150, quality: 0.5 },
  { dpi: 120, quality: 0.5 },
  { dpi: 100, quality: 0.4 },
  { dpi: 72, quality: 0.35 },
];

/** The first attempt that comes in under the limit, or the smallest one tried. */
export function pickAttempt(attempts: Attempt[], limit: number): Attempt | null {
  if (!attempts.length) return null;
  const under = attempts.find((attempt) => attempt.bytes <= limit);
  if (under) return under;
  return attempts.reduce((smallest, attempt) => (attempt.bytes < smallest.bytes ? attempt : smallest));
}

/** True when the result actually fits the limit asked for. */
export function fits(attempt: Attempt | null, limit: number): boolean {
  return Boolean(attempt && attempt.bytes <= limit);
}

/**
 * Tries the settings in order and stops at the first that fits. It keeps going
 * to the end when nothing fits, so the person still gets the smallest copy and
 * an honest message.
 */
export async function compressToTarget(bytes: Uint8Array, limit: number, onTry?: (attempt: Attempt) => void): Promise<{ best: Attempt; result: Uint8Array; attempts: Attempt[] }> {
  const attempts: Attempt[] = [];
  let best: { attempt: Attempt; result: Uint8Array } | null = null;
  for (const step of LADDER) {
    const result = await rasterizePdf(bytes, { dpi: step.dpi, quality: step.quality });
    const attempt: Attempt = { ...step, bytes: result.length };
    attempts.push(attempt);
    onTry?.(attempt);
    if (!best || attempt.bytes < best.attempt.bytes) best = { attempt, result };
    if (attempt.bytes <= limit) return { best: attempt, result, attempts };
  }
  return { best: best!.attempt, result: best!.result, attempts };
}

/** A size typed as "500 KB", "2 MB" or a plain number of kilobytes. */
export function parseSize(text: string): number | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*(kb|k|mb|m)?\s*$/i.exec(text);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  const unit = (match[2] ?? 'kb').toLowerCase();
  return Math.round(unit.startsWith('m') ? value * 1024 * 1024 : value * 1024);
}

export function sizedName(source: string): string {
  return `${source.replace(/\.pdf$/i, '') || 'document'}-small.pdf`;
}
