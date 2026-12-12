/**
 * Audio edits done on the decoded samples: a fade, a gain, a change of speed.
 * Plain arithmetic on Float32Arrays, so it is testable without a browser.
 */

export interface Channels {
  channels: Float32Array[];
  sampleRate: number;
}

/** Decibels to a multiplier: -6 dB is about 0.5. */
export function dbToGain(db: number): number {
  return 10 ** (db / 20);
}

/** A multiplier as decibels; silence is -Infinity. */
export function gainToDb(gain: number): number {
  return gain > 0 ? 20 * Math.log10(gain) : -Infinity;
}

/** The loudest sample in the file, as a positive number from 0 to 1 and beyond. */
export function peakOf(channels: Float32Array[]): number {
  let peak = 0;
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i++) {
      const value = Math.abs(channel[i]!);
      if (value > peak) peak = value;
    }
  }
  return peak;
}

/**
 * The gain for every sample: it rises over the fade in, holds at 1, and falls
 * over the fade out. Fades that meet or overlap just multiply.
 */
export function fadeCurve(frames: number, inFrames: number, outFrames: number): Float32Array {
  const curve = new Float32Array(frames);
  const rise = Math.max(0, Math.round(inFrames));
  const fall = Math.max(0, Math.round(outFrames));
  for (let i = 0; i < frames; i++) {
    const up = rise > 0 ? Math.min(1, i / rise) : 1;
    const down = fall > 0 ? Math.min(1, (frames - 1 - i) / fall) : 1;
    curve[i] = Math.max(0, Math.min(up, down));
  }
  return curve;
}

/** A copy of the samples with the fades applied. */
export function applyFade(src: Float32Array[], sampleRate: number, fadeIn: number, fadeOut: number): Float32Array[] {
  const frames = src[0]?.length ?? 0;
  const curve = fadeCurve(frames, fadeIn * sampleRate, fadeOut * sampleRate);
  return src.map((channel) => {
    const out = new Float32Array(channel.length);
    for (let i = 0; i < channel.length; i++) out[i] = channel[i]! * curve[i]!;
    return out;
  });
}

/** The multiplier that brings the loudest sample to the target, in dBFS. */
export function gainForPeak(channels: Float32Array[], targetDb: number): number {
  const peak = peakOf(channels);
  if (peak <= 0) return 0;
  return dbToGain(targetDb) / peak;
}

/** A copy of the samples at a new level, clipped to what 16-bit WAV can hold. */
export function applyGain(src: Float32Array[], gain: number): Float32Array[] {
  return src.map((channel) => {
    const out = new Float32Array(channel.length);
    for (let i = 0; i < channel.length; i++) out[i] = Math.max(-1, Math.min(1, channel[i]! * gain));
    return out;
  });
}

/** How many samples would have to be clipped at this gain. */
export function clippedSamples(channels: Float32Array[], gain: number): number {
  let count = 0;
  for (const channel of channels) {
    for (let i = 0; i < channel.length; i++) if (Math.abs(channel[i]! * gain) > 1) count++;
  }
  return count;
}

/** The length after a speed change: 2x is half as long, 0.5x twice as long. */
export function spedFrames(frames: number, factor: number): number {
  if (!(factor > 0)) return 0;
  return Math.max(0, Math.floor(frames / factor));
}

/**
 * Plays the samples faster or slower by walking them at a different step, with
 * a straight line between neighbours. Pitch moves with the speed: this changes
 * both, which is what a tape machine does and what keeps it dependency-free.
 */
export function changeSpeed(src: Float32Array[], factor: number): Float32Array[] {
  const frames = src[0]?.length ?? 0;
  const outFrames = spedFrames(frames, factor);
  return src.map((channel) => {
    const out = new Float32Array(outFrames);
    for (let j = 0; j < outFrames; j++) {
      const at = j * factor;
      const left = Math.floor(at);
      const right = Math.min(frames - 1, left + 1);
      const part = at - left;
      out[j] = channel[left]! * (1 - part) + channel[right]! * part;
    }
    return out;
  });
}
