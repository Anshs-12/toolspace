/**
 * Waveforms: the samples are folded into a fixed number of columns here, so a
 * page can draw a whole recording without touching a canvas for every sample.
 * Pure functions, so the shape can be tested without a browser.
 */

/** One column of a waveform: the quietest and loudest sample in that slice. */
export interface Peak {
  min: number;
  max: number;
}

/** Averages every channel into one, which is what a waveform shows. */
export function mixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 0) return new Float32Array(0);
  if (channels.length === 1) return channels[0]!;
  const frames = Math.max(...channels.map((channel) => channel.length));
  const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let sum = 0;
    for (const channel of channels) sum += channel[i] ?? 0;
    out[i] = sum / channels.length;
  }
  return out;
}

/**
 * Folds the samples into `buckets` columns of quietest and loudest. Every
 * column is looked at, so a short spike is never skipped over.
 */
export function peaks(samples: Float32Array, buckets: number): Peak[] {
  const columns = Math.max(1, Math.floor(buckets));
  const out: Peak[] = [];
  if (samples.length === 0) {
    for (let i = 0; i < columns; i++) out.push({ min: 0, max: 0 });
    return out;
  }
  for (let column = 0; column < columns; column++) {
    const from = Math.floor((column * samples.length) / columns);
    const to = Math.max(from + 1, Math.floor(((column + 1) * samples.length) / columns));
    let min = 0;
    let max = 0;
    for (let i = from; i < to && i < samples.length; i++) {
      const value = samples[i]!;
      if (value < min) min = value;
      if (value > max) max = value;
    }
    out.push({ min, max });
  }
  return out;
}

/** Where a time sits across a waveform of `seconds`, as a share from 0 to 1. */
export function timeShare(seconds: number, total: number): number {
  if (!Number.isFinite(seconds) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(1, Math.max(0, seconds / total));
}
