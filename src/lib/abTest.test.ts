import { describe, expect, it } from 'vitest';
import { abTest, normCdf, normInv, sampleSize } from './abTest';

describe('normal helpers', () => {
  it('matches known values', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 4);
    expect(normCdf(-1.96)).toBeCloseTo(0.025, 4);
    expect(normInv(0.975)).toBeCloseTo(1.959964, 4);
    expect(normInv(0.8)).toBeCloseTo(0.841621, 4);
    expect(normInv(0.5)).toBeCloseTo(0, 6);
  });
});

describe('abTest', () => {
  // Worked example on Wikipedia, Two-proportion Z-test: 120/1000 vs 150/1000
  const r = abTest({ visitors: 1000, conversions: 120 }, { visitors: 1000, conversions: 150 }, 0.95);
  it('reproduces the worked example', () => {
    if ('error' in r) throw new Error(r.error);
    expect(r.rateA).toBeCloseTo(0.12, 6);
    expect(r.rateB).toBeCloseTo(0.15, 6);
    expect(r.z).toBeCloseTo(1.963, 2);
    expect(r.p).toBeGreaterThan(0.0494);
    expect(r.p).toBeLessThan(0.0499);
    expect(r.ciLow).toBeCloseTo(0.0001, 3);
    expect(r.ciHigh).toBeCloseTo(0.0599, 3);
    expect(r.lift).toBeCloseTo(0.25, 6);
    expect(r.significant).toBe(true);
  });
  it('is symmetric in sign', () => {
    const s = abTest({ visitors: 1000, conversions: 150 }, { visitors: 1000, conversions: 120 }, 0.95);
    if ('error' in s) throw new Error(s.error);
    expect(s.z).toBeCloseTo(-1.963, 2);
    expect(s.p).toBeCloseTo((r as { p: number }).p, 8);
  });
  it('is not significant for a small gap', () => {
    const s = abTest({ visitors: 1000, conversions: 100 }, { visitors: 1000, conversions: 105 }, 0.95);
    if ('error' in s) throw new Error(s.error);
    expect(s.significant).toBe(false);
    expect(s.p).toBeGreaterThan(0.6);
  });
  it('flags small counts and bad input', () => {
    const s = abTest({ visitors: 50, conversions: 2 }, { visitors: 50, conversions: 6 }, 0.95);
    if ('error' in s) throw new Error(s.error);
    expect(s.smallCounts).toBe(true);
    expect(abTest({ visitors: 0, conversions: 0 }, { visitors: 10, conversions: 1 }, 0.95)).toHaveProperty('error');
    expect(abTest({ visitors: 10, conversions: 11 }, { visitors: 10, conversions: 1 }, 0.95)).toHaveProperty('error');
    expect(abTest({ visitors: 10, conversions: 1.5 }, { visitors: 10, conversions: 1 }, 0.95)).toHaveProperty('error');
    expect(abTest({ visitors: 10, conversions: 0 }, { visitors: 10, conversions: 0 }, 0.95)).toHaveProperty('error');
  });
  it('gives a null lift when A has no conversions', () => {
    const s = abTest({ visitors: 1000, conversions: 0 }, { visitors: 1000, conversions: 20 }, 0.95);
    if ('error' in s) throw new Error(s.error);
    expect(s.lift).toBeNull();
  });
});

describe('sampleSize', () => {
  it('5% to 6% at 95% confidence and 80% power needs about 8,158 per variant', () => {
    const n = sampleSize(0.05, 0.2, 0.95, 0.8)!;
    expect(n).toBeGreaterThanOrEqual(8150);
    expect(n).toBeLessThanOrEqual(8165);
  });
  it('needs more for a smaller lift and rejects bad input', () => {
    expect(sampleSize(0.05, 0.1, 0.95, 0.8)!).toBeGreaterThan(sampleSize(0.05, 0.2, 0.95, 0.8)!);
    expect(sampleSize(0, 0.2, 0.95, 0.8)).toBeNull();
    expect(sampleSize(0.9, 0.2, 0.95, 0.8)).toBeNull();
    expect(sampleSize(0.05, 0, 0.95, 0.8)).toBeNull();
  });
});
