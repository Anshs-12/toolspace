import { describe, expect, it } from 'vitest';
import { encodeWav, formatTime, parseTime, trimFrames, wavBytes } from './audioTrim';

const facts = { seconds: 10, sampleRate: 8000 };

/** Reads a WAV back into its header fields and its samples. */
function readWav(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (at: number, length: number) => String.fromCharCode(...bytes.slice(at, at + length));
  const samples: number[] = [];
  for (let at = 44; at + 1 < bytes.length; at += 2) samples.push(view.getInt16(at, true));
  return {
    riff: text(0, 4),
    wave: text(8, 4),
    fmt: text(12, 4),
    data: text(36, 4),
    riffSize: view.getUint32(4, true),
    format: view.getUint16(20, true),
    channels: view.getUint16(22, true),
    sampleRate: view.getUint32(24, true),
    byteRate: view.getUint32(28, true),
    blockAlign: view.getUint16(32, true),
    bits: view.getUint16(34, true),
    dataSize: view.getUint32(40, true),
    samples,
    length: bytes.length,
  };
}

describe('trimming', () => {
  it('turns start and end times into the samples kept', () => {
    expect(trimFrames(facts, 1, 3)).toEqual({ start: 8000, end: 24000, frames: 16000 });
    // the whole file
    expect(trimFrames(facts, 0, 10)).toEqual({ start: 0, end: 80000, frames: 80000 });
    // past the end is the end, before the start is the start
    expect(trimFrames(facts, -5, 99)).toEqual({ start: 0, end: 80000, frames: 80000 });
    // nothing left
    expect(trimFrames(facts, 4, 4)).toBeNull();
    expect(trimFrames(facts, 6, 2)).toBeNull();
    expect(trimFrames(facts, Number.NaN, Number.NaN)).toEqual({ start: 0, end: 80000, frames: 80000 });
  });

  it('reads times as typed, and refuses what is not a time', () => {
    expect(parseTime('0:01.500')).toBe(1.5);
    expect(parseTime('1:23.5')).toBe(83.5);
    expect(parseTime('90')).toBe(90);
    expect(parseTime('1:02:03')).toBe(3723);
    expect(parseTime(' 0:02 ')).toBe(2);
    expect(parseTime('')).toBeNull();
    expect(parseTime('abc')).toBeNull();
    expect(parseTime('1:2:3:4')).toBeNull();
    expect(parseTime('1:-2')).toBeNull();
    expect(parseTime('one:30')).toBeNull();
  });

  it('shows a time back in the same shape', () => {
    expect(formatTime(0)).toBe('0:00.000');
    expect(formatTime(1.5)).toBe('0:01.500');
    expect(formatTime(83.4567)).toBe('1:23.457');
    expect(formatTime(3600)).toBe('60:00.000');
    expect(formatTime(-1)).toBe('0:00.000');
    expect(formatTime(Number.NaN)).toBe('0:00.000');
  });

  it('says how big the WAV will be', () => {
    expect(wavBytes(8000, 1)).toBe(44 + 16000);
    expect(wavBytes(8000, 2)).toBe(44 + 32000);
  });
});

describe('writing a WAV', () => {
  it('writes a header a player can read, and the samples as 16-bit PCM', () => {
    const left = Float32Array.from([0, 0.5, -0.5, 1, -1]);
    const wav = readWav(encodeWav([left], 8000));
    expect(wav.riff).toBe('RIFF');
    expect(wav.wave).toBe('WAVE');
    expect(wav.fmt).toBe('fmt ');
    expect(wav.data).toBe('data');
    expect(wav.format).toBe(1);
    expect(wav.channels).toBe(1);
    expect(wav.sampleRate).toBe(8000);
    expect(wav.bits).toBe(16);
    expect(wav.blockAlign).toBe(2);
    expect(wav.byteRate).toBe(16000);
    expect(wav.dataSize).toBe(10);
    expect(wav.riffSize).toBe(46);
    expect(wav.length).toBe(54);
    expect(wav.samples).toEqual([0, 16383, -16384, 32767, -32768]);
  });

  it('interleaves two channels and keeps them apart', () => {
    const left = Float32Array.from([0.25, 0.25]);
    const right = Float32Array.from([-0.25, -0.25]);
    const wav = readWav(encodeWav([left, right], 44100));
    expect(wav.channels).toBe(2);
    expect(wav.blockAlign).toBe(4);
    expect(wav.sampleRate).toBe(44100);
    // 0.25 lands on 8191.75, and 16-bit PCM truncates towards zero
    expect(wav.samples).toEqual([8191, -8192, 8191, -8192]);
  });

  it('keeps a value outside the range from wrapping round', () => {
    const wav = readWav(encodeWav([Float32Array.from([2, -2])], 8000));
    expect(wav.samples).toEqual([32767, -32768]);
  });
});
