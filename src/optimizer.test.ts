import { expect, it } from 'vitest';
import { optimize, optimizerDefaults, portfolioResult } from './optimizer';

it('matches independent arithmetic for every subset and fixed case budgets', () => {
  const gains = [130, 888, 364, 242];
  const capital = [10, 18, 15, 9];
  const recurring = [1, 2, 1.5, 1];
  expect(optimize(optimizerDefaults)!.portfolios).toHaveLength(16);
  for (const candidate of optimize(optimizerDefaults)!.portfolios) {
    const gain = candidate.indices.reduce((sum, i) => sum + gains[i], 0);
    const spend = candidate.indices.reduce((sum, i) => sum + capital[i], 0);
    const cost = candidate.indices.reduce((sum, i) => sum + recurring[i], 0);
    expect(candidate.nominal.failures).toBeCloseTo(4492 - gain);
    expect(candidate.adverse.failures).toBeCloseTo(4492 - 0.99 * gain);
    expect(candidate.nominal.upfront).toBe(spend * 100000);
    expect(candidate.nominal.net).toBeCloseTo(gain * 2000 - cost * 100000);
  }
  expect(optimize(optimizerDefaults)!.closest!.nominal.rate).toBeCloseTo(3.24);
  const fragile = optimize({ ...optimizerDefaults, budgetLakh: 42 })!;
  expect(fragile.maximum!.nominal.rate).toBeCloseTo(2.998);
  expect(fragile.maximum!.nominal.headroomUnits).toBeCloseTo(2);
  expect(fragile.maximum!.effectivenessToTie).toBeCloseTo(99.866131, 5);
  expect(fragile.maximum!.adverse.rate).toBeCloseTo(3.01294, 5);
  expect(fragile.robust).toBeUndefined();
  expect(fragile.minimum!.nominal.upfront).toBe(4200000);
  const all = optimize({ ...optimizerDefaults, budgetLakh: 52 })!;
  expect(all.robust!.adverse.rate).toBeCloseTo(2.88424, 5);
  expect(all.maximum!.nominal.gross).toBeCloseTo(3248000);
  expect(all.maximum!.nominal.net).toBeCloseTo(2698000);
});

it('validates evidence, enforces strict target equality, and keeps the frontier monotonic', () => {
  expect(optimize({ ...optimizerDefaults, target: NaN })).toBeNull();
  const exact = optimize({ ...optimizerDefaults, budgetLakh: 42, target: 2.998 })!;
  expect(exact.maximum).toBeUndefined();
  expect(portfolioResult(optimizerDefaults, [1, 2, 3], 0).failures).toBe(4492);
  const unsupported = { ...optimizerDefaults, packages: optimizerDefaults.packages.map(item => ({ ...item, throughput: 0.97 })) };
  expect(optimize(unsupported)!.infeasibility).toContain('throughput screen');
  const unaffordable = { ...optimizerDefaults, packages: optimizerDefaults.packages.map(item => ({ ...item, monthlyLakh: 100 })) };
  expect(optimize(unaffordable)!.infeasibility).toContain('net value');
  const frontier = optimize(optimizerDefaults)!.frontier;
  expect(frontier[0]).toEqual({ budgetLakh: 0, nominal: 4.492, adverse: 4.492 });
  for (let i = 1; i < frontier.length; i++) {
    expect(frontier[i].nominal).toBeLessThanOrEqual(frontier[i - 1].nominal);
    expect(frontier[i].adverse).toBeLessThanOrEqual(frontier[i - 1].adverse);
  }
  const tied = optimize({ ...optimizerDefaults, target: 5, budgetLakh: 1, packages: optimizerDefaults.packages.map((item, i) => ({
    ...item, targetRate: [2, 3, 2, 3][i], upfrontLakh: 1, monthlyLakh: 0,
  })) })!;
  expect(tied.minimum!.id).toBe(tied.maximum!.id);
});

it('resolves equal modeled net and rate by stable line order', () => {
  const units = [26000, 24000, 28000, 22000];
  const rates = [3, 7.2, 4.1, 3.8];
  const plan = optimize({ ...optimizerDefaults, target: 4.45, budgetLakh: 1,
    packages: rates.map((rate, i) => ({ targetRate: rate - 10000 / units[i], upfrontLakh: 1, monthlyLakh: 0, throughput: 1 })),
  })!;
  expect(plan.minimum?.indices).toEqual([0]);
  expect(plan.maximum?.indices).toEqual([0]);
  expect(plan.robust?.indices).toEqual([0]);
});
