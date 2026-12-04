import { describe, expect, it } from 'vitest';
import { breakEven, churn, isErr, ltv, margin, recurring, runway } from './startupMetrics';

function ok<T>(r: T | { error: string }): T {
  if (isErr(r)) throw new Error(r.error);
  return r;
}

describe('runway', () => {
  it('cash over net burn', () => {
    const r = ok(runway(120000, 10000, 20000));
    expect(r.grossBurn).toBe(20000);
    expect(r.netBurn).toBe(10000);
    expect(r.months).toBe(12);
  });
  it('has no runway figure when revenue covers costs', () => {
    expect(ok(runway(5000, 20000, 15000)).months).toBeNull();
    expect(ok(runway(5000, 20000, 20000)).months).toBeNull();
  });
  it('rejects bad input', () => {
    expect(isErr(runway(NaN, 1, 1))).toBe(true);
    expect(isErr(runway(-1, 1, 1))).toBe(true);
  });
});

describe('recurring', () => {
  it('MRR and ARR', () => {
    expect(ok(recurring(200, 49))).toEqual({ mrr: 9800, arr: 117600 });
    expect(isErr(recurring(-1, 5))).toBe(true);
  });
});

describe('churn', () => {
  it('monthly, annual and lifetime', () => {
    const c = ok(churn(1000, 50));
    expect(c.monthly).toBeCloseTo(0.05, 10);
    expect(c.annual).toBeCloseTo(1 - Math.pow(0.95, 12), 10);
    expect(c.annual).toBeCloseTo(0.4596, 3);
    expect(c.lifetimeMonths).toBeCloseTo(20, 10);
  });
  it('zero churn has no lifetime', () => {
    expect(ok(churn(100, 0)).lifetimeMonths).toBeNull();
  });
  it('rejects bad input', () => {
    expect(isErr(churn(0, 0))).toBe(true);
    expect(isErr(churn(10, 11))).toBe(true);
  });
});

describe('ltv', () => {
  it('matches the worked example: $100 x 25% / 5% = $500', () => {
    const r = ok(ltv(100, 25, 5, null));
    expect(r.ltv).toBeCloseTo(500, 8);
    expect(r.monthlyProfit).toBe(25);
    expect(r.paybackMonths).toBeNull();
  });
  it('payback and ratio with CAC', () => {
    const r = ok(ltv(100, 25, 5, 100));
    expect(r.paybackMonths).toBe(4);
    expect(r.ltvToCac).toBeCloseTo(5, 8);
  });
  it('zero churn gives no LTV', () => {
    const r = ok(ltv(100, 80, 0, 200));
    expect(r.ltv).toBeNull();
    expect(r.ltvToCac).toBeNull();
    expect(r.paybackMonths).toBe(2.5);
  });
  it('rejects out of range', () => {
    expect(isErr(ltv(100, 120, 5, null))).toBe(true);
    expect(isErr(ltv(100, 50, 101, null))).toBe(true);
  });
});

describe('breakEven', () => {
  it('fixed costs over unit contribution', () => {
    const r = ok(breakEven(10000, 50, 30));
    expect(r.unitContribution).toBe(20);
    expect(r.units).toBe(500);
    expect(r.revenue).toBe(25000);
  });
  it('no break-even when price is not above variable cost', () => {
    expect(isErr(breakEven(1000, 30, 30))).toBe(true);
    expect(isErr(breakEven(1000, 20, 30))).toBe(true);
  });
});

describe('margin', () => {
  it('margin and markup differ', () => {
    const m = ok(margin(100, 70));
    expect(m.profit).toBe(30);
    expect(m.marginPct).toBeCloseTo(30, 10);
    expect(m.markupPct).toBeCloseTo(42.857142, 5);
  });
  it('zero cost has no markup', () => {
    expect(ok(margin(100, 0)).markupPct).toBeNull();
    expect(isErr(margin(0, 5))).toBe(true);
  });
});
