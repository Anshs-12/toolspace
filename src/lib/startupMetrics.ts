/** Small-business and subscription arithmetic: runway, MRR/ARR, churn, LTV, break-even, margin. */

export type R<T> = T | { error: string };
export const isErr = <T,>(r: R<T>): r is { error: string } => typeof r === 'object' && r !== null && 'error' in r;

const bad = (...n: number[]) => n.some((x) => !Number.isFinite(x));

export interface Runway {
  grossBurn: number;
  netBurn: number;
  /** Months until cash runs out at this burn, or null when revenue covers the costs. */
  months: number | null;
}
/** Net burn is monthly costs minus monthly revenue. Runway is cash divided by net burn, if both stay as entered. */
export function runway(cash: number, monthlyRevenue: number, monthlyCosts: number): R<Runway> {
  if (bad(cash, monthlyRevenue, monthlyCosts)) return { error: 'Enter cash, monthly revenue and monthly costs.' };
  if (cash < 0 || monthlyRevenue < 0 || monthlyCosts < 0) return { error: 'Use zero or positive numbers.' };
  const net = monthlyCosts - monthlyRevenue;
  return { grossBurn: monthlyCosts, netBurn: net, months: net <= 0 ? null : cash / net };
}

export interface Recurring {
  mrr: number;
  arr: number;
}
/** MRR is average monthly payment times customers. ARR is twelve months of MRR. */
export function recurring(customers: number, avgMonthlyPayment: number): R<Recurring> {
  if (bad(customers, avgMonthlyPayment)) return { error: 'Enter customers and the average monthly payment.' };
  if (customers < 0 || avgMonthlyPayment < 0) return { error: 'Use zero or positive numbers.' };
  const mrr = customers * avgMonthlyPayment;
  return { mrr, arr: mrr * 12 };
}

export interface Churn {
  monthly: number;
  /** Share of a starting group gone after 12 months if the monthly rate stays constant. */
  annual: number;
  /** Average customer lifetime in months, 1 / monthly churn, or null with no churn. */
  lifetimeMonths: number | null;
}
export function churn(startCustomers: number, lostCustomers: number): R<Churn> {
  if (bad(startCustomers, lostCustomers)) return { error: 'Enter customers at the start and customers lost.' };
  if (startCustomers <= 0) return { error: 'Customers at the start must be above zero.' };
  if (lostCustomers < 0 || lostCustomers > startCustomers) return { error: 'Customers lost must be between zero and the starting number.' };
  const m = lostCustomers / startCustomers;
  return { monthly: m, annual: 1 - Math.pow(1 - m, 12), lifetimeMonths: m === 0 ? null : 1 / m };
}

export interface Ltv {
  monthlyProfit: number;
  /** null when churn is zero, because the simple formula divides by it. */
  ltv: number | null;
  paybackMonths: number | null;
  ltvToCac: number | null;
}
/** LTV = average monthly revenue per customer x gross margin / monthly churn. Payback = CAC / monthly gross profit. */
export function ltv(arpa: number, grossMarginPct: number, monthlyChurnPct: number, cac: number | null): R<Ltv> {
  if (bad(arpa, grossMarginPct, monthlyChurnPct)) return { error: 'Enter revenue per customer, gross margin and monthly churn.' };
  if (arpa < 0 || monthlyChurnPct < 0) return { error: 'Use zero or positive numbers.' };
  if (grossMarginPct < 0 || grossMarginPct > 100 || monthlyChurnPct > 100) return { error: 'Percentages must be between 0 and 100.' };
  const profit = (arpa * grossMarginPct) / 100;
  const value = monthlyChurnPct === 0 ? null : profit / (monthlyChurnPct / 100);
  const hasCac = cac !== null && Number.isFinite(cac) && cac > 0;
  return {
    monthlyProfit: profit,
    ltv: value,
    paybackMonths: hasCac && profit > 0 ? (cac as number) / profit : null,
    ltvToCac: hasCac && value !== null ? value / (cac as number) : null,
  };
}

export interface BreakEven {
  unitContribution: number;
  units: number;
  revenue: number;
}
/** Break-even units = fixed costs / (price - variable cost per unit). */
export function breakEven(fixedCosts: number, price: number, variableCost: number): R<BreakEven> {
  if (bad(fixedCosts, price, variableCost)) return { error: 'Enter fixed costs, price and variable cost per unit.' };
  if (fixedCosts < 0 || price < 0 || variableCost < 0) return { error: 'Use zero or positive numbers.' };
  const c = price - variableCost;
  if (c <= 0) return { error: 'Price is not above the variable cost per unit, so each sale adds nothing toward fixed costs and there is no break-even.' };
  const units = fixedCosts / c;
  return { unitContribution: c, units, revenue: units * price };
}

export interface Margin {
  profit: number;
  marginPct: number;
  markupPct: number | null;
}
/** Margin is profit as a share of the selling price. Markup is profit as a share of cost. */
export function margin(revenue: number, cost: number): R<Margin> {
  if (bad(revenue, cost)) return { error: 'Enter revenue and cost.' };
  if (revenue <= 0) return { error: 'Revenue must be above zero.' };
  if (cost < 0) return { error: 'Use zero or positive numbers.' };
  const p = revenue - cost;
  return { profit: p, marginPct: (p / revenue) * 100, markupPct: cost === 0 ? null : (p / cost) * 100 };
}
