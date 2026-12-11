import { describe, expect, it } from 'vitest';
import { mixToMono, peaks, timeShare } from './audioWaveform';

describe('folding samples into a waveform', () => {
  it('takes the quietest and loudest sample in each column', () => {
    const samples = Float32Array.from([0.5, -0.25, 0.1, 0.75, -0.9, 0.2, 0.3, 0.4]);
    // four columns of two samples each; rounded because the samples are 32-bit floats
    const folded = peaks(samples, 4).map((column) => ({ min: Number(column.min.toFixed(3)), max: Number(column.max.toFixed(3)) }));
    expect(folded).toEqual([
      { min: -0.25, max: 0.5 },
      { min: 0, max: 0.75 },
      { min: -0.9, max: 0.2 },
      { min: 0, max: 0.4 },
    ]);
  });

  it('keeps a short spike that a coarser fold would skip', () => {
    const samples = new Float32Array(1000);
    samples[500] = 1;
    const folded = peaks(samples, 100);
    expect(folded.filter((column) => column.max > 0)).toHaveLength(1);
    expect(Math.max(...folded.map((column) => column.max))).toBe(1);
  });

  it('copes with more columns than samples, and with no samples', () => {
    // one sample spread over three columns shows in every one of them
    expect(peaks(Float32Array.from([0.5]), 3)).toEqual([
      { min: 0, max: 0.5 },
      { min: 0, max: 0.5 },
      { min: 0, max: 0.5 },
    ]);
    expect(peaks(new Float32Array(0), 2)).toEqual([
      { min: 0, max: 0 },
      { min: 0, max: 0 },
    ]);
    expect(peaks(Float32Array.from([0.5]), 0)).toHaveLength(1);
  });

  it('averages the channels for one line', () => {
    const left = Float32Array.from([1, 1, 0]);
    const right = Float32Array.from([-1, 0, 0]);
    expect(Array.from(mixToMono([left, right]))).toEqual([0, 0.5, 0]);
    expect(mixToMono([left])).toBe(left);
    expect(mixToMono([])).toHaveLength(0);
  });

  it('says where a time sits across the recording', () => {
    expect(timeShare(0, 10)).toBe(0);
    expect(timeShare(5, 10)).toBe(0.5);
    expect(timeShare(20, 10)).toBe(1);
    expect(timeShare(-1, 10)).toBe(0);
    expect(timeShare(5, 0)).toBe(0);
  });
});
