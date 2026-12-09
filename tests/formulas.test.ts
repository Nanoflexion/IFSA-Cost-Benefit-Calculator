import { describe, it, expect } from 'vitest';
import { calculate, defaultValues } from '../src/formulas';

const sum = (s: { value: number }[]) => s.reduce((t, d) => t + d.value, 0);

describe('calculate (matches Nanoflexion formula PDF)', () => {
  const r = calculate(defaultValues());

  it('annual savings', () => expect(r.annualSavings).toBeCloseTo(110427.88, 1));
  it('monthly savings = annual / 12', () => expect(r.monthlySavings).toBeCloseTo(110427.88 / 12, 1));
  it('3-year savings', () => expect(r.netSavings).toBeCloseTo(331283.63, 1));
  it('ROI', () => expect(r.roi).toBeCloseTo(368.09, 1));
  it('leaks prevented = 4.308/year', () => expect(r.leaksPrevented).toBeCloseTo(4.308, 3));
  it('bar difference equals monthly savings', () =>
    expect(sum(r.standard) - sum(r.patch)).toBeCloseTo(r.monthlySavings, 2));
  it('expected leak cost scales with the leak-cost input', () => {
    const a = calculate({ ...defaultValues(), leakCost: 20000 });
    const b = calculate({ ...defaultValues(), leakCost: 40000 });
    const leak = (x: typeof a) => x.standard.find(s => s.key === 'extended')!.value;
    expect(leak(b) / leak(a)).toBeCloseTo(2, 5);
  });
});