import { expectedFailures, lineFailures, lineSummary, presets, scenario } from './calculations';
import { caseFacts } from './data';

export type PackageInput = { targetRate: number; upfrontLakh: number; monthlyLakh: number; throughput: number };
export type OptimizerInput = { budgetLakh: number; target: number; minimumEffectiveness: number; throughputFloor: number; packages: PackageInput[] };

export const optimizerDefaults: OptimizerInput = {
  budgetLakh: 35, target: caseFacts.target, minimumEffectiveness: 99, throughputFloor: 0.98,
  packages: presets['Four-line plan']().map(({ rate }, index) => ({
    targetRate: rate, upfrontLakh: [10, 18, 15, 9][index], monthlyLakh: [1, 2, 1.5, 1][index], throughput: 1,
  })),
};

const inRange = (value: number, max: number) => Number.isFinite(value) && value >= 0 && value <= max;
// Store cost inputs as integer paise during addition and budget comparison.
const paise = (lakh: number) => Math.round(lakh * 1e7);
const strictMargin = 1e-7; // Expected units, only to absorb floating-point noise at equality.

export function portfolioResult(input: OptimizerInput, indices: number[], effectiveness: number) {
  const selected = new Set(indices);
  const packages = indices.map(index => input.packages[index]);
  const upfront = packages.reduce((sum, item) => sum + paise(item.upfrontLakh), 0) / 100;
  const recurring = packages.reduce((sum, item) => sum + paise(item.monthlyLakh), 0) / 100;
  const modeledLines = lineSummary.map((line, index) => ({
    ...line,
    modeledRate: selected.has(index) ? line.rate - (line.rate - input.packages[index].targetRate) * effectiveness / 100 : line.rate,
  }));
  const totals = scenario({
    lines: modeledLines.map(line => ({ units: line.units, rate: line.modeledRate })),
    costPerFailure: caseFacts.costPerFailure,
    monthlyCost: recurring,
    setupCost: upfront,
  })!;
  const headroomUnits = expectedFailures(caseFacts.units, input.target) - totals.failures;
  return {
    ...totals, modeledLines, upfront, recurring, headroomUnits,
    headroomPoints: headroomUnits / caseFacts.units * 100,
    qualifies: headroomUnits > strictMargin && (totals.net ?? 0) > 0,
  };
}

export function optimize(input: OptimizerInput) {
  if (!inRange(input.budgetLakh, 1e6) || !inRange(input.target, 100) || input.target <= 0
    || !inRange(input.minimumEffectiveness, 100) || !inRange(input.throughputFloor, 2)
    || input.packages.length !== lineSummary.length
    || input.packages.some((item, index) => !inRange(item.targetRate, lineSummary[index].rate)
      || !inRange(item.upfrontLakh, 1e6) || !inRange(item.monthlyLakh, 1e6) || !inRange(item.throughput, 2))) return null;

  const portfolios = Array.from({ length: 2 ** lineSummary.length }, (_, id) => {
    const indices = lineSummary.map((_, index) => index).filter(index => (id & (1 << index)) !== 0);
    const nominal = portfolioResult(input, indices, 100);
    const adverse = portfolioResult(input, indices, input.minimumEffectiveness);
    const gain = lineFailures - nominal.failures;
    const requiredAvoided = lineFailures - expectedFailures(caseFacts.units, input.target);
    return {
      id, indices, nominal, adverse,
      throughputPassed: indices.every(index => input.packages[index].throughput >= input.throughputFloor),
      inBudget: Math.round(nominal.upfront * 100) <= paise(input.budgetLakh),
      effectivenessToTie: requiredAvoided < 0 ? null : gain > strictMargin ? requiredAvoided / gain * 100 : Infinity,
    };
  });
  const screened = portfolios.filter(item => item.throughputPassed);
  const nominalQualifiers = screened.filter(item => item.nominal.qualifies);
  const eligible = screened.filter(item => item.inBudget && (item.id === 0 || item.nominal.net! > 0));
  const unitDifference = (a: number, b: number) => Math.abs(a - b) <= strictMargin ? 0 : a - b;
  const compareNet = (a: number, b: number) => Math.round(a * 100) - Math.round(b * 100);
  const bestRate = (a: Portfolio, b: Portfolio) => unitDifference(a.nominal.failures, b.nominal.failures)
    || a.nominal.upfront - b.nominal.upfront || a.id - b.id;
  const minimum = [...nominalQualifiers].sort((a, b) => a.nominal.upfront - b.nominal.upfront || bestRate(a, b))[0];
  const maximum = nominalQualifiers.filter(item => item.inBudget)
    .sort((a, b) => compareNet(b.nominal.net!, a.nominal.net!) || bestRate(a, b))[0];
  const robust = nominalQualifiers.filter(item => item.inBudget && item.adverse.qualifies)
    .sort((a, b) => unitDifference(b.adverse.headroomUnits, a.adverse.headroomUnits) || compareNet(b.adverse.net!, a.adverse.net!)
      || a.nominal.upfront - b.nominal.upfront || a.id - b.id)[0];
  const closest = [...eligible].sort(bestRate)[0];
  const spends = [...new Set(screened.filter(item => item.id === 0 || item.nominal.net! > 0 || item.adverse.net! > 0)
    .map(item => item.nominal.upfront))].sort((a, b) => a - b);
  const frontier = spends.map(upfront => {
    const options = screened.filter(item => item.nominal.upfront <= upfront);
    const best = (mode: 'nominal' | 'adverse') => Math.min(...options
      .filter(item => item.id === 0 || item[mode].net! > 0).map(item => item[mode].rate!));
    return { budgetLakh: upfront / 1e5, nominal: best('nominal'), adverse: best('adverse') };
  }).filter((point, index, all) => index === 0 || point.nominal !== all[index - 1].nominal || point.adverse !== all[index - 1].adverse);
  const infeasibility = maximum ? null
    : minimum ? 'Budget is below the minimum qualifying investment.'
    : portfolios.some(item => !item.throughputPassed && item.nominal.qualifies)
      ? 'The assumed throughput screen excludes every otherwise qualifying portfolio.'
      : screened.some(item => item.nominal.headroomUnits > strictMargin)
        ? 'Portfolios that meet the defect target have no positive monthly net value.'
        : 'The modeled defect reductions do not reach the target, even before applying the budget.';
  return { portfolios, eligible, minimum, maximum, robust, closest, frontier, infeasibility };
}

export type Portfolio = {
  id: number; indices: number[]; nominal: ReturnType<typeof portfolioResult>; adverse: ReturnType<typeof portfolioResult>;
  throughputPassed: boolean; inBudget: boolean; effectivenessToTie: number | null;
};
export type PlanningSnapshot = { input: OptimizerInput; portfolio: Portfolio; effectiveness: number; sensitivity: ReturnType<typeof portfolioResult> };
export const portfolioLabel = (item: Portfolio) => item.indices.length ? 'Lines ' + item.indices.map(index => index + 1).join(', ') : 'Baseline';
