// formulas.ts
// Contains the calculations for the cost-benefit analysis

import { COLORS, CONSTANTS, INPUTS, SETTINGS } from './config';

export type Values = Record<string, number>;

// Defines the segments of the stacked bar chart
export interface Segment {
  key: string;       // unique identifier for the segment
  label: string;     // label displayed in the legend and tooltip
  value: number;     // height of the segment in the bar chart
  color?: string;    // optional; if not provided, a default color will be used
  detail?: string;   // textshown in the tooltip
}

// Defines the results of the calculations; used to render the charts and display the summary
export interface Results {
  netSavings: number;        // savings over X years = annual savings × years
  annualSavings: number;     // annual savings = monthly savings × 12
  monthlySavings: number;    // monthly savings = expected leak cost without patch − expected leak cost with patch − patch program cost
  roi: number;               // return on investment = annual savings ÷ patch program cost × 100
  leaksPrevented: number;    // per year = procedures per year × leak rate × leak reduction
  standard: Segment[];       // bar segment 1: expected monthly cost, without patch
  patch: Segment[];          // bar segment 2: expected monthly cost, with patch
  curve: { day: number; value: number }[]; // line chart: expected cost over time, without patch
  patchLine: number; // line chart: expected cost over time, with patch
  noLeak: { day: number; cost: number };   // discharge day and cost, patient without a leak
  leak: { day: number; cost: number };     // discharge day and cost, patient with a leak
}

// Format numbers as USD currency, with and without compact notation
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usdCompact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
export const money = (n: number) => usd.format(n);
export const moneyCompact = (n: number) => usdCompact.format(n);

// Returns the default values for the calculator inputs, based on the INPUTS array in config.ts
export const defaultValues = (): Values =>
  Object.fromEntries(INPUTS.map(i => [i.id, i.default]));

// Calculates the results of the cost-benefit analysis, based on the input values
export function calculate(v: Values): Results {
  const C = CONSTANTS;
  const m = v.proceduresPerMonth;         // procedures per month
  const N = C.monthsPerYear * m;          // procedures per year
  const p = v.leakRate / 100;             // leak rate as a decimal
  const CL = v.leakCost;                  // cost per leak
  const P = 500;                          // price of the patch (not finalized quote)
  const { leakReduction: e, patchesPerCase: q, implementationCost: I } = C; // e: % of leaks prevented, q: patches per case, I: annual implementation cost

  // Monthly costs
  const expectedLeaksMonth = m * p;                                          // can be fractional
  const leakCostMonth = expectedLeaksMonth * CL;                             // expected cost of leaks, without patch
  const patchCostMonth = m * q * P + I / C.monthsPerYear;                    // expected cost of leaks, with patches
  const residualLeakMonth = expectedLeaksMonth * (1 - e) * CL;               // expected cost of leaks, with patches
  const monthlySavings = leakCostMonth - residualLeakMonth - patchCostMonth; // expected savings per month

  // Annual costs
  const annualSavings = monthlySavings * C.monthsPerYear;                          // expected savings per year
  const patchProgramCost = patchCostMonth * C.monthsPerYear;                       // expected cost of the patch program per year
  const roi = patchProgramCost > 0 ? (annualSavings / patchProgramCost) * 100 : 0; // return on investment, as a percentage
  const leaksPrevented = N * p * e;                                                // expected number of leaks prevented per year

  // Bar segment: expected leak cost, without patch
  const standard: Segment[] = [
    { key: 'extended', label: 'Expected leak cost', value: leakCostMonth, color: COLORS.leakage_existingTreatment,
      detail: `${m} surgeries × ${v.leakRate}% leak rate × ${money(CL)} per leak = ${money(leakCostMonth)}` },
  ];

  // Bar segment: expected leak cost, with patch
  const patch: Segment[] = [
    { key: 'device', label: 'Nanoflexion patch cost', value: patchCostMonth, color: COLORS.leakage_withPatch,
      detail: `${m} patches × ${money(P)} = ${money(m * q * P)}` },
  ].filter(s => s.value > 0);

  // Line chart values
  const extraDays = C.daysLeak - C.daysNoLeak; // extra days in hospital for a patient with a leak

  const slope = CL / extraDays;   // allocated cost per extra day
  const standardCost = (t: number) =>
    C.baseSurgeryCost + Math.max(0, t - C.daysNoLeak) * slope; // expected cost for a patient without a patch, as a function of days in hospital

  const wholeDays = Array.from(
    { length: SETTINGS.maxDay - SETTINGS.minDay + 1 }, (_, i) => SETTINGS.minDay + i);       // all whole days in the range of the line chart
  const days = [...new Set([...wholeDays, C.daysNoLeak, C.daysLeak])].sort((a, b) => a - b); // all days in the range of the line chart, plus the discharge days for patients with and without a leak
  const curve = days.map(day => ({ day, value: standardCost(day) }));                        // expected cost for a patient without a patch, as a function of days in hospital

  return {
    netSavings: annualSavings * SETTINGS.years,
    annualSavings, monthlySavings, roi, leaksPrevented,
    standard, patch, curve,                                          // line chart: expected cost over time, without patch
    patchLine: C.baseSurgeryCost + q * P,                            // line chart: expected cost for a patient with patch
    noLeak: { day: C.daysNoLeak, cost: standardCost(C.daysNoLeak) }, // line chart: discharge day and cost, patient without a leak
    leak: { day: C.daysLeak, cost: standardCost(C.daysLeak) },       // line chart: discharge day and cost, patient with a leak
  };
}