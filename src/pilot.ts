export const defaultDesign = { baseline: 7.2, treatment: 5.2, power: 80, alpha: 5, batchSize: 50, icc: 0.02 };
export type PilotDesign = typeof defaultDesign;

// Inverse standard normal approximation from Abramowitz and Stegun 26.2.23.
function normalQuantile(p: number) {
  const t = Math.sqrt(-2 * Math.log(Math.min(p, 1 - p)));
  const z = t - (2.515517 + t * (0.802853 + t * 0.010328))
    / (1 + t * (1.432788 + t * (0.189269 + t * 0.001308)));
  return p < 0.5 ? -z : z;
}

export function powerPlan(design: PilotDesign) {
  const { baseline, treatment, power, alpha, batchSize, icc } = design;
  if (!Object.values(design).every(Number.isFinite) || !(baseline > treatment && baseline < 100 && treatment > 0
    && power > 50 && power < 100 && alpha > 0 && alpha < 50
    && Number.isSafeInteger(batchSize) && batchSize >= 2 && icc >= 0 && icc < 1)) return null;
  const controlRisk = baseline / 100;
  const treatmentRisk = treatment / 100;
  const meanRisk = (controlRisk + treatmentRisk) / 2;
  const zAlpha = normalQuantile(1 - alpha / 200);
  const zPower = normalQuantile(power / 100);
  const independent = ((zAlpha * Math.sqrt(2 * meanRisk * (1 - meanRisk))
    + zPower * Math.sqrt(controlRisk * (1 - controlRisk) + treatmentRisk * (1 - treatmentRisk)))
    / (controlRisk - treatmentRisk)) ** 2;
  const effect = 1 + (batchSize - 1) * icc;
  const perArm = Math.ceil(independent * effect / batchSize);
  const total = perArm * batchSize * 2;
  return Number.isSafeInteger(total) ? { effect, perArm, total } : null;
}

export type Batch = { produced: number; inspected: number; failures: number; scheduledMinutes: number };
export type Pair = { control: Batch; treatment: Batch };
export type Check = 'pass' | 'pending' | 'fail';
export type PilotOutcome = {
  pairs: Pair[];
  finance: { eligibleUnits: number; valuePerAvoided: number; monthlyCost: number };
  safety: Check;
  severity: Check;
  records: Check;
};
export const minimumPairs = 91;

function validBatch(batch: Batch) {
  return Number.isSafeInteger(batch.produced) && batch.produced > 0
    && Number.isSafeInteger(batch.inspected) && batch.inspected >= 0 && batch.inspected <= batch.produced
    && Number.isSafeInteger(batch.failures) && batch.failures >= 0 && batch.failures <= batch.inspected
    && Number.isFinite(batch.scheduledMinutes) && batch.scheduledMinutes > 0;
}

const t95 = [
  12.706, 4.303, 3.183, 2.777, 2.571, 2.447, 2.365, 2.307, 2.263, 2.229,
  2.201, 2.179, 2.161, 2.145, 2.132, 2.120, 2.110, 2.101, 2.094, 2.086,
  2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.049, 2.046, 2.043,
];

function pairedInterval(values: number[]) {
  const estimate = values.reduce((sum, value) => sum + value, 0) / values.length;
  const df = values.length - 1;
  const variance = values.reduce((sum, value) => sum + (value - estimate) ** 2, 0) / df;
  // Rounded-up t critical values, with a conservative approximation above 30 df.
  const critical = df <= 30 ? t95[df - 1] : 1.96 + 2.5 / df + 2.5 / df ** 2;
  const margin = critical * Math.sqrt(variance / values.length);
  return { estimate, low: estimate - margin, high: estimate + margin };
}

function pairedSummary(pairs: Pair[]) {
  const size = pairs[0]?.control.inspected;
  if (!size || pairs.length < 2 || pairs.some(pair => pair.control.inspected !== size || pair.treatment.inspected !== size)) return null;

  const quality = pairedInterval(pairs.map(pair => (pair.control.failures - pair.treatment.failures) / size * 100));
  const control = pairs.reduce((sum, pair) => sum + pair.control.failures, 0) / (pairs.length * size) * 100;
  const treatment = pairs.reduce((sum, pair) => sum + pair.treatment.failures, 0) / (pairs.length * size) * 100;
  return { effect: quality.estimate, low: quality.low, high: quality.high, control, treatment, unitsPerArm: pairs.length * size };
}

export const throughputFloor = 0.98;

function pairedThroughput(pairs: Pair[], count: (batch: Batch) => number) {
  if (pairs.length < 2) return null;
  const logRate = (batch: Batch) => Math.log(count(batch)) - Math.log(batch.scheduledMinutes);
  const logRatios = pairs.map(pair => logRate(pair.treatment) - logRate(pair.control));
  if (logRatios.some(value => !Number.isFinite(value))) return null;
  const interval = pairedInterval(logRatios);
  const ratio = { estimate: Math.exp(interval.estimate), low: Math.exp(interval.low), high: Math.exp(interval.high) };
  return Object.values(ratio).every(value => Number.isFinite(value) && value > 0) ? ratio : null;
}

export function evaluatePilot(outcome: PilotOutcome) {
  const batches = outcome.pairs.flatMap(pair => [pair.control, pair.treatment]);
  const valid = batches.length > 0 && batches.every(validBatch);
  const completeCoverage = valid && batches.every(batch => batch.inspected === batch.produced);
  const coverage = valid
    ? batches.reduce((sum, batch) => sum + batch.inspected, 0) / batches.reduce((sum, batch) => sum + batch.produced, 0)
    : null;
  const stats = completeCoverage ? pairedSummary(outcome.pairs) : null;
  const totalThroughput = valid ? pairedThroughput(outcome.pairs, batch => batch.produced) : null;
  const throughput = completeCoverage ? pairedThroughput(outcome.pairs, batch => batch.inspected - batch.failures) : null;
  const { eligibleUnits, valuePerAvoided, monthlyCost } = outcome.finance;
  const validFinance = Number.isSafeInteger(eligibleUnits) && eligibleUnits > 0
    && Number.isFinite(valuePerAvoided) && valuePerAvoided >= 0
    && Number.isFinite(monthlyCost) && monthlyCost >= 0;
  const projectedGross = stats && validFinance ? stats.effect / 100 * eligibleUnits * valuePerAvoided : Number.NaN;
  const gross = Number.isFinite(projectedGross) ? projectedGross : null;
  const net = gross === null ? null : gross - monthlyCost;
  const passed = (value: boolean | null) => value === null ? 'Unavailable' : value ? 'Pass' : 'Fail';
  const reviewed = (value: Check) => passed(value === 'pending' ? null : value === 'pass');
  // Preserve the strict threshold despite log round-trip noise.
  const clearsThroughput = (ratio: typeof throughput) => ratio ? ratio.low > throughputFloor + 1e-12 : null;
  const validNet = net !== null && Number.isFinite(net) ? net : null;
  const gates = [
    { label: 'Valid batch data', status: passed(batches.length ? valid : null) },
    { label: 'Assignment and records', status: reviewed(outcome.records) },
    { label: 'Complete first-inspection coverage', status: passed(valid ? completeCoverage : null) },
    { label: 'At least 91 complete equal-size pairs', status: passed(valid && completeCoverage ? Boolean(stats && outcome.pairs.length >= minimumPairs) : null) },
    { label: 'Defect gain ≥2 points with 95% lower bound above zero', status: passed(stats ? stats.effect >= 2 && stats.low > 0 : null) },
    { label: 'Total throughput 95% lower bound above 0.98', status: passed(clearsThroughput(totalThroughput)) },
    { label: 'Good throughput 95% lower bound above 0.98', status: passed(clearsThroughput(throughput)) },
    { label: 'Positive projected net value', status: passed(validNet === null ? null : validNet > 0) },
    { label: 'Safety', status: reviewed(outcome.safety) },
    { label: 'Critical defects and escapes', status: reviewed(outcome.severity) },
  ];
  const result = (decision: 'SCALE' | 'RETEST' | 'STOP', reason: string) => ({
    decision, reason, stats, throughput, totalThroughput, coverage, gross, net: validNet, gates,
  });

  if (outcome.safety === 'fail') return result('STOP', 'A safety breach requires immediate containment.');
  if (outcome.severity === 'fail') return result('STOP', 'A critical defect or escape requires immediate containment.');
  if (!valid) return result('RETEST', 'A batch has missing or invalid production, inspection, failure, or scheduled-minute records.');
  if (outcome.records !== 'pass') return result('RETEST', 'Assignment and batch records must be reconciled.');
  if (!completeCoverage) return result('RETEST', 'First-inspection coverage must be 100% in each batch for this illustrative protocol.');
  if (stats && stats.high < 0) return result('STOP', 'The confidence interval supports an increase in defects.');
  if (totalThroughput && totalThroughput.estimate < throughputFloor - 1e-12) {
    return result('STOP', 'The observed total-units-per-hour loss exceeds the 2% tolerance.');
  }
  if (throughput && throughput.estimate < throughputFloor - 1e-12) {
    return result('STOP', 'The observed good-units-per-hour loss exceeds the 2% tolerance.');
  }
  if (!stats || outcome.pairs.length < minimumPairs) {
    return result('RETEST', 'The illustrative protocol requires at least 91 complete pairs with equal inspected batch sizes.');
  }
  if (!throughput || !totalThroughput || net === null || !Number.isFinite(net)) {
    return result('RETEST', 'Valid paired throughput and financial assumptions are required.');
  }
  if (outcome.safety !== 'pass' || outcome.severity !== 'pass') {
    return result('RETEST', 'Safety and critical-defect reviews both require confirmation.');
  }
  if (stats.effect < 2 || stats.low <= 0) {
    return result('RETEST', 'The improvement falls short of 2 percentage points or the interval includes no benefit.');
  }
  if (net <= 0) return result('STOP', 'Estimated net value is zero or negative.');
  if (!clearsThroughput(totalThroughput) || !clearsThroughput(throughput)) {
    return result('RETEST', 'The throughput lower confidence bound must exceed 0.98 for both total and good output.');
  }
  return result('SCALE', 'Quality, both throughput bounds, positive net value and evidence checks meet the illustrative protocol.');
}

function illustrativePairs(meanReduction: number, throughputRatio: number, logSpread: number): Pair[] {
  let seed = 1907;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  return Array.from({ length: minimumPairs }, (_, index) => {
    const control = 2 + Math.floor(sample() * 4);
    const reduction = meanReduction + Math.floor(sample() * 5) - 2;
    const treatment = Math.max(0, control - reduction);
    const ratio = throughputRatio * Math.exp(logSpread * (index % 7 - 3) / 3);
    const controlMinutes = 55 + index % 11;
    // Build synthetic scheduled exposure for the chosen total-output ratio.
    const treatmentMinutes = controlMinutes / ratio;
    return {
      control: { produced: 50, inspected: 50, failures: control, scheduledMinutes: controlMinutes },
      treatment: { produced: 50, inspected: 50, failures: treatment, scheduledMinutes: treatmentMinutes },
    };
  });
}

const checks = { safety: 'pass', severity: 'pass', records: 'pass' } as const;
const finance = { eligibleUnits: 4000, valuePerAvoided: 2000, monthlyCost: 20000 };

export const outcomes = {
  'Balanced improvement': { ...checks, finance, pairs: illustrativePairs(2, 0.994, 0.025) },
  'Uncertain effect': { ...checks, finance, pairs: illustrativePairs(0, 1.01, 0.025) },
  'Throughput uncertain': { ...checks, finance, pairs: illustrativePairs(2, 0.99, 0.1) },
  'Throughput loss': { ...checks, finance, pairs: illustrativePairs(2, 0.958, 0.025) },
} satisfies Record<string, PilotOutcome>;
