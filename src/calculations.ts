import { caseFacts, lines, products, syntheticComparison } from './data';

export const expectedFailures = (units: number, percent: number) => units * percent / 100;
export const defectRate = (failures: number, units: number) => units > 0 ? failures / units * 100 : null;
export const lineSummary = lines.map(line => ({ ...line, failures: expectedFailures(line.units, line.rate) }));
export const lineFailures = lineSummary.reduce((sum, line) => sum + line.failures, 0);
export const productFailures = products.reduce((sum, product) => sum + expectedFailures(product.units, product.rate), 0);
const managementFailures = expectedFailures(caseFacts.units, caseFacts.managementRate);
export const sources = [
  { label: 'Management estimate', failures: managementFailures },
  { label: 'Production line summary', failures: lineFailures },
  { label: 'Product breakdown', failures: productFailures },
].map(source => ({
  ...source,
  rate: defectRate(source.failures, caseFacts.units),
  cost: source.failures * caseFacts.costPerFailure,
  difference: source.failures - managementFailures,
}));

export type LineInput = { units: number; rate: number };
export type ScenarioInput = {
  lines: LineInput[];
  costPerFailure: number;
  monthlyCost: number;
  setupCost: number;
};
const baselineLines = (): LineInput[] => lines.map(line => ({ units: line.units, rate: line.rate }));
const withRates = (rates: number[]) => baselineLines().map((line, index) => ({ ...line, rate: rates[index] }));
export const presets = {
  Baseline: baselineLines,
  'Line 2 at 3%': () => withRates([3, 3, 4.1, 3.8]),
  'Line 2 at 3.5%': () => withRates([3, 3.5, 4.1, 3.8]),
  'Four-line plan': () => withRates([2.5, 3.5, 2.8, 2.7]),
};
export type Preset = keyof typeof presets | 'Custom';

export function scenario(input: ScenarioInput) {
  const validCost = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1e12;
  const validPercent = (value: number) => Number.isFinite(value) && value >= 0 && value <= 100;
  const validLines = input.lines.length === lines.length && input.lines.every(
    line => Number.isSafeInteger(line.units) && line.units >= 0 && line.units <= 1e9 && validPercent(line.rate),
  );
  if (!validLines || ![input.costPerFailure, input.monthlyCost, input.setupCost].every(validCost)) return null;
  const units = input.lines.reduce((sum, line) => sum + line.units, 0);
  const failures = input.lines.reduce((sum, line) => sum + expectedFailures(line.units, line.rate), 0);
  const rate = defectRate(failures, units);
  const rateChange = rate === null ? null : lineFailures / caseFacts.units - failures / units;
  const avoided = rateChange === null ? null : rateChange * caseFacts.units;
  const gross = avoided === null ? null : avoided * input.costPerFailure;
  const net = gross === null ? null : gross - input.monthlyCost;
  const yearOneCost = input.monthlyCost * 12 + input.setupCost;
  const yearOneNet = net === null ? null : net * 12 - input.setupCost;
  return {
    units, failures, rate, avoided, gross, net, yearOneNet,
    volumeChange: units - caseFacts.units,
    hitsTarget: rate !== null && caseFacts.target - rate > 1e-10,
    payback: net !== null && net > 0 ? input.setupCost / net : null,
    roi: yearOneNet !== null && yearOneCost > 0 ? yearOneNet / yearOneCost * 100 : null,
  };
}

export function educationalComparison(group: 'Aggregate' | 'Standard' | 'Complex') {
  const selected = syntheticComparison.filter(row => group === 'Aggregate' || row.product === group);
  return (['line2', 'peers'] as const).map(key => {
    const counts = selected.reduce((sum, row) => ({
      failures: sum.failures + row[key].failures,
      inspected: sum.inspected + row[key].inspected,
    }), { failures: 0, inspected: 0 });
    return { ...counts, rate: defectRate(counts.failures, counts.inspected) };
  });
}

export function sharedProductMix(complexShare: number) {
  if (!Number.isFinite(complexShare) || complexShare < 0 || complexShare > 100) return null;
  const weight = complexShare / 100;
  const standard = educationalComparison('Standard');
  const complex = educationalComparison('Complex');
  return standard.map((group, index) => {
    const complexRate = complex[index].rate;
    return group.rate === null || complexRate === null ? null : (1 - weight) * group.rate + weight * complexRate;
  });
}
