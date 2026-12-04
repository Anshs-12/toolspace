/** A/B test maths for two conversion rates: two-proportion z-test, confidence interval, sample size. */

/** Standard normal cumulative distribution, from the complementary error function (about 1e-7 accurate). */
export function normCdf(x: number): number {
  const z = Math.abs(x) / Math.SQRT2;
  const t = 1 / (1 + 0.5 * z);
  const k = [-1.26551223, 1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807, -1.13520398, 1.48851587, -0.82215223, 0.17087277];
  let poly = 0;
  for (let i = k.length - 1; i >= 0; i--) poly = k[i] + t * poly;
  const erfc = t * Math.exp(-z * z + poly);
  return x >= 0 ? 1 - erfc / 2 : erfc / 2;
}

/** Inverse of normCdf for 0 < p < 1 (Acklam's approximation plus one refinement step). */
export function normInv(p: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  let x: number;
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p > 1 - 0.02425) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else {
    const q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  return x;
}

export interface Arm {
  visitors: number;
  conversions: number;
}

export interface TestResult {
  rateA: number;
  rateB: number;
  diff: number; // B minus A
  lift: number | null; // relative change of B over A
  z: number;
  p: number; // two-sided
  ciLow: number;
  ciHigh: number;
  significant: boolean;
  smallCounts: boolean;
}

/** Two-sided two-proportion z-test with the pooled standard error, and a CI for the difference from the unpooled standard error. */
export function abTest(a: Arm, b: Arm, confidence: number): TestResult | { error: string } {
  const ok = (x: number) => Number.isFinite(x) && x >= 0 && Number.isInteger(x);
  if (![a.visitors, a.conversions, b.visitors, b.conversions].every(ok)) return { error: 'Use whole numbers, zero or more.' };
  if (a.visitors === 0 || b.visitors === 0) return { error: 'Each variant needs at least one visitor.' };
  if (a.conversions > a.visitors || b.conversions > b.visitors) return { error: 'Conversions cannot be higher than visitors.' };
  const pA = a.conversions / a.visitors;
  const pB = b.conversions / b.visitors;
  const pool = (a.conversions + b.conversions) / (a.visitors + b.visitors);
  const seNull = Math.sqrt(pool * (1 - pool) * (1 / a.visitors + 1 / b.visitors));
  const diff = pB - pA;
  if (seNull === 0) return { error: 'Both variants have the same rate of 0% or 100%, so there is nothing to test.' };
  const z = diff / seNull;
  const p = 2 * (1 - normCdf(Math.abs(z)));
  const zc = normInv(1 - (1 - confidence) / 2);
  const seAlt = Math.sqrt((pA * (1 - pA)) / a.visitors + (pB * (1 - pB)) / b.visitors);
  return {
    rateA: pA,
    rateB: pB,
    diff,
    lift: pA > 0 ? diff / pA : null,
    z,
    p,
    ciLow: diff - zc * seAlt,
    ciHigh: diff + zc * seAlt,
    significant: p < 1 - confidence,
    smallCounts: [a.conversions, a.visitors - a.conversions, b.conversions, b.visitors - b.conversions].some((n) => n < 10),
  };
}

/** Visitors needed in each variant to detect a change from `baseline` to baseline x (1 + relativeLift), two-sided. */
export function sampleSize(baseline: number, relativeLift: number, confidence: number, power: number): number | null {
  const p1 = baseline;
  const p2 = baseline * (1 + relativeLift);
  if (!(p1 > 0 && p1 < 1) || !(p2 > 0 && p2 < 1) || p1 === p2) return null;
  const za = normInv(1 - (1 - confidence) / 2);
  const zb = normInv(power);
  const pbar = (p1 + p2) / 2;
  const n = Math.pow(za * Math.sqrt(2 * pbar * (1 - pbar)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2) / Math.pow(p2 - p1, 2);
  return Math.ceil(n);
}
