import { describe, expect, it } from 'vitest';
import { applyFade, applyGain, changeSpeed, clippedSamples, dbToGain, fadeCurve, gainForPeak, gainToDb, peakOf, spedFrames } from './audioEdit';

const ramp = (n: number) => Float32Array.from({ length: n }, (_, i) => (i + 1) / n);

describe('decibels', () => {
  it('turns dB into a multiplier and back', () => {
    expect(dbToGain(0)).toBe(1);
    expect(dbToGain(-6)).toBeCloseTo(0.5012, 4);
    expect(dbToGain(6)).toBeCloseTo(1.9953, 4);
    expect(gainToDb(1)).toBe(0);
    expect(gainToDb(0)).toBe(-Infinity);
    expect(gainToDb(dbToGain(-12))).toBeCloseTo(-12, 10);
  });
});

describe('peak', () => {
  it('finds the loudest sample across channels', () => {
    expect(peakOf([Float32Array.from([0.1, -0.5]), Float32Array.from([0.25, -0.75])])).toBe(0.75);
    expect(peakOf([new Float32Array(8)])).toBe(0);
  });
  it('gives the gain that reaches a target', () => {
    const gain = gainForPeak([Float32Array.from([0.5, -0.5])], 0);
    expect(gain).toBeCloseTo(2, 10);
    expect(gainForPeak([new Float32Array(4)], -1)).toBe(0);
  });
});

describe('fade', () => {
  it('starts at silence, holds, and ends at silence', () => {
    const curve = fadeCurve(100, 10, 20);
    expect(curve[0]).toBe(0);
    expect(curve[10]).toBe(1);
    expect(curve[50]).toBe(1);
    expect(curve[99]).toBe(0);
  });
  it('rises in a straight line', () => {
    const curve = fadeCurve(11, 10, 0);
    [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((want, i) => expect(curve[i]).toBeCloseTo(want, 5));
  });
  it('leaves the samples alone when both fades are zero', () => {
    const src = [ramp(50)];
    const out = applyFade(src, 1000, 0, 0);
    expect(Array.from(out[0]!)).toEqual(Array.from(src[0]!));
  });
  it('scales the first and last samples to silence', () => {
    const out = applyFade([new Float32Array(8).fill(1)], 2, 1, 1);
    expect(out[0]![0]).toBe(0);
    expect(out[0]![1]).toBeCloseTo(0.5, 6);
    expect(out[0]![2]).toBe(1);
    expect(out[0]![7]).toBe(0);
  });
});

describe('gain', () => {
  it('doubles the samples and clips what runs past full scale', () => {
    const out = applyGain([Float32Array.from([0.25, -0.5, 0.75])], 2);
    expect(Array.from(out[0]!)).toEqual([0.5, -1, 1]);
  });
  it('counts the samples that would clip', () => {
    expect(clippedSamples([Float32Array.from([0.25, -0.75, 0.1])], 2)).toBe(1);
    expect(clippedSamples([Float32Array.from([0.25, -0.75])], 1)).toBe(0);
  });
});

describe('speed', () => {
  it('makes the file shorter or longer', () => {
    expect(spedFrames(1000, 2)).toBe(500);
    expect(spedFrames(1000, 0.5)).toBe(2000);
    expect(spedFrames(1000, 0)).toBe(0);
  });
  it('takes every other sample at double speed', () => {
    const out = changeSpeed([Float32Array.from([0, 1, 2, 3, 4, 5])], 2);
    expect(Array.from(out[0]!)).toEqual([0, 2, 4]);
  });
  it('fills between neighbours at a fractional speed', () => {
    const out = changeSpeed([Float32Array.from([0, 1, 2, 3])], 1.5);
    expect(Array.from(out[0]!)).toEqual([0, 1.5]);
  });
  it('is unchanged at 1x', () => {
    const src = [ramp(64), ramp(64)];
    const out = changeSpeed(src, 1);
    expect(Array.from(out[0]!)).toEqual(Array.from(src[0]!));
    expect(out).toHaveLength(2);
  });
});
