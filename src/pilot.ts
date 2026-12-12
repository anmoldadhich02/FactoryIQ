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

export type Batch = { inspected: number; failures: number };
export type Pair = { control: Batch; treatment: Batch };
export type PilotOutcome = {
  pairs: Pair[];
  throughputChange: number;
  monthlyNet: number;
  guardrailsPassed: boolean;
};

const t95 = [
  12.706, 4.303, 3.183, 2.777, 2.571, 2.447, 2.365, 2.307, 2.263, 2.229,
  2.201, 2.179, 2.161, 2.145, 2.132, 2.120, 2.110, 2.101, 2.094, 2.086,
  2.080, 2.074, 2.069, 2.064, 2.060, 2.056, 2.052, 2.049, 2.046, 2.043,
];

function pairedSummary(pairs: Pair[]) {
  const size = pairs[0]?.control.inspected;
  const validBatch = (batch: Batch) => batch.inspected === size && Number.isSafeInteger(batch.inspected)
    && batch.inspected > 0 && Number.isSafeInteger(batch.failures) && batch.failures >= 0 && batch.failures <= batch.inspected;
  if (!size || pairs.length < 2 || pairs.some(pair => !validBatch(pair.control) || !validBatch(pair.treatment))) return null;
  const differences = pairs.map(pair => (pair.control.failures - pair.treatment.failures) / size * 100);
  const effect = differences.reduce((sum, value) => sum + value, 0) / pairs.length;
  const df = pairs.length - 1;
  const variance = differences.reduce((sum, value) => sum + (value - effect) ** 2, 0) / df;
  // Tabulated upper bounds for small samples, with a conservative approximation above 30 df.
  const critical = df <= 30 ? t95[df - 1] : 1.96 + 2.5 / df + 2.5 / df ** 2;
  const margin = critical * Math.sqrt(variance / pairs.length);
  const control = pairs.reduce((sum, pair) => sum + pair.control.failures, 0) / (pairs.length * size) * 100;
  const treatment = pairs.reduce((sum, pair) => sum + pair.treatment.failures, 0) / (pairs.length * size) * 100;
  return { effect, low: effect - margin, high: effect + margin, control, treatment, unitsPerArm: pairs.length * size };
}

export function evaluatePilot(outcome: PilotOutcome) {
  const stats = pairedSummary(outcome.pairs);
  if (!outcome.guardrailsPassed) return { decision: 'STOP', reason: 'A quality or safety guardrail failed.', stats } as const;
  if (!Number.isFinite(outcome.throughputChange) || !Number.isFinite(outcome.monthlyNet)) {
    return { decision: 'RETEST', reason: 'Throughput and net value measurements are required.', stats } as const;
  }
  if (outcome.throughputChange < -2) return { decision: 'STOP', reason: 'The good-units-per-hour loss exceeds the 2% tolerance.', stats } as const;
  if (outcome.monthlyNet <= 0) return { decision: 'STOP', reason: 'Estimated net value is zero or negative.', stats } as const;
  if (!stats) return { decision: 'RETEST', reason: 'This analysis requires complete pairs with equal batch sizes.', stats } as const;
  if (stats.high < 0) return { decision: 'STOP', reason: 'The confidence interval supports an increase in defects.', stats } as const;
  if (stats.effect < 2 || stats.low <= 0) {
    return { decision: 'RETEST', reason: 'The improvement falls short of 2 percentage points or the interval includes no benefit.', stats } as const;
  }
  return { decision: 'SCALE', reason: 'Defect improvement, statistical evidence, throughput, net value and guardrails meet the proposed thresholds.', stats } as const;
}

function illustrativePairs(meanReduction: number): Pair[] {
  let seed = 1907;
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  return Array.from({ length: 91 }, () => {
    const control = 2 + Math.floor(sample() * 4);
    const reduction = meanReduction + Math.floor(sample() * 5) - 2;
    return { control: { inspected: 50, failures: control }, treatment: { inspected: 50, failures: Math.max(0, control - reduction) } };
  });
}

export const outcomes = {
  'Balanced improvement': { pairs: illustrativePairs(2), throughputChange: -0.6, monthlyNet: 84000, guardrailsPassed: true },
  'Uncertain effect': { pairs: illustrativePairs(0), throughputChange: -0.2, monthlyNet: 18000, guardrailsPassed: true },
  'Throughput loss': { pairs: illustrativePairs(2), throughputChange: -4.2, monthlyNet: 40000, guardrailsPassed: true },
} satisfies Record<string, PilotOutcome>;
