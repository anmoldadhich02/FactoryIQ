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

export type Batch = { inspected: number; failures: number; scheduledMinutes: number };
export type Pair = { control: Batch; treatment: Batch };
export type PilotOutcome = {
  pairs: Pair[];
  monthlyNet: number;
  guardrailsPassed: boolean;
};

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
  const validBatch = (batch: Batch) => batch.inspected === size && Number.isSafeInteger(batch.inspected)
    && batch.inspected > 0 && Number.isSafeInteger(batch.failures) && batch.failures >= 0 && batch.failures <= batch.inspected;
  if (!size || pairs.length < 2 || pairs.some(pair => !validBatch(pair.control) || !validBatch(pair.treatment))) return null;

  const quality = pairedInterval(pairs.map(pair => (pair.control.failures - pair.treatment.failures) / size * 100));
  const control = pairs.reduce((sum, pair) => sum + pair.control.failures, 0) / (pairs.length * size) * 100;
  const treatment = pairs.reduce((sum, pair) => sum + pair.treatment.failures, 0) / (pairs.length * size) * 100;
  return { effect: quality.estimate, low: quality.low, high: quality.high, control, treatment, unitsPerArm: pairs.length * size };
}

export const throughputFloor = 0.98;

function pairedThroughput(pairs: Pair[]) {
  const logRate = (batch: Batch) => Number.isFinite(batch.scheduledMinutes) && batch.scheduledMinutes > 0
    ? Math.log(batch.inspected - batch.failures) - Math.log(batch.scheduledMinutes)
    : Number.NaN;
  const logRatios = pairs.map(pair => logRate(pair.treatment) - logRate(pair.control));
  if (logRatios.some(value => !Number.isFinite(value))) return null;
  const interval = pairedInterval(logRatios);
  const ratio = { estimate: Math.exp(interval.estimate), low: Math.exp(interval.low), high: Math.exp(interval.high) };
  return Object.values(ratio).every(value => Number.isFinite(value) && value > 0) ? ratio : null;
}

export function evaluatePilot(outcome: PilotOutcome) {
  const stats = pairedSummary(outcome.pairs);
  const throughput = stats ? pairedThroughput(outcome.pairs) : null;
  const result = (decision: 'SCALE' | 'RETEST' | 'STOP', reason: string) => ({ decision, reason, stats, throughput });
  if (!outcome.guardrailsPassed) return result('STOP', 'A quality or safety guardrail failed.');
  if (Number.isFinite(outcome.monthlyNet) && outcome.monthlyNet <= 0) return result('STOP', 'Estimated net value is zero or negative.');
  if (stats && stats.high < 0) return result('STOP', 'The confidence interval supports an increase in defects.');
  if (throughput && throughput.estimate < throughputFloor - 1e-12) {
    return result('STOP', 'The observed good-units-per-hour loss exceeds the 2% tolerance.');
  }
  if (!stats) return result('RETEST', 'This analysis requires complete pairs with equal inspected batch sizes.');
  if (!throughput || !Number.isFinite(outcome.monthlyNet)) {
    return result('RETEST', 'Valid paired throughput and net value measurements are required.');
  }
  if (stats.effect < 2 || stats.low <= 0) {
    return result('RETEST', 'The improvement falls short of 2 percentage points or the interval includes no benefit.');
  }
  // Log transformation and exponentiation can perturb exact equality by a few ulps.
  if (throughput.low <= throughputFloor + 1e-12) {
    return result('RETEST', 'The throughput lower confidence bound must exceed 0.98, even when the estimate appears acceptable.');
  }
  return result('SCALE', 'Defect improvement, both confidence bounds, positive net value and guardrails meet the proposed thresholds.');
}

function illustrativePairs(meanReduction: number, throughputRatio: number, logSpread: number): Pair[] {
  let seed = 1907;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  return Array.from({ length: 91 }, (_, index) => {
    const control = 2 + Math.floor(sample() * 4);
    const reduction = meanReduction + Math.floor(sample() * 5) - 2;
    const treatment = Math.max(0, control - reduction);
    const ratio = throughputRatio * Math.exp(logSpread * (index % 7 - 3) / 3);
    const controlMinutes = 55 + index % 11;
    // Construct synthetic scheduled exposures at the fixture's specified throughput ratios.
    const treatmentMinutes = controlMinutes * (50 - treatment) / ((50 - control) * ratio);
    return {
      control: { inspected: 50, failures: control, scheduledMinutes: controlMinutes },
      treatment: { inspected: 50, failures: treatment, scheduledMinutes: treatmentMinutes },
    };
  });
}

export const outcomes = {
  'Balanced improvement': { pairs: illustrativePairs(2, 0.994, 0.025), monthlyNet: 84000, guardrailsPassed: true },
  'Uncertain effect': { pairs: illustrativePairs(0, 0.998, 0.025), monthlyNet: 18000, guardrailsPassed: true },
  'Throughput uncertain': { pairs: illustrativePairs(2, 0.99, 0.1), monthlyNet: 84000, guardrailsPassed: true },
  'Throughput loss': { pairs: illustrativePairs(2, 0.958, 0.025), monthlyNet: 40000, guardrailsPassed: true },
} satisfies Record<string, PilotOutcome>;
