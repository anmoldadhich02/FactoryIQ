import { describe, expect, it } from 'vitest';
import { benchmark, exampleUnit, predictSynthetic } from './ml';

describe('synthetic model explanations', () => {
  it('matches the benchmark probability and each additive contribution', () => {
    const prediction = predictSynthetic(exampleUnit)!;
    expect(prediction.risk).toBeCloseTo(benchmark.syntheticExample.probability, 12);
    for (const value of prediction.contributions) {
      expect(value.effect).toBeCloseTo(benchmark.syntheticExample.logOddsContributions[value.key], 12);
    }
    expect(prediction.ruleRisk).toBe(benchmark.ruleRisks[1]);
  });

  it('uses the same rule boundary and rejects out-of-support scores', () => {
    const input = { complexProduct: false, setupException: false, sensorDeviation: 0.49 };
    expect(predictSynthetic(input)?.ruleRisk).toBe(benchmark.ruleRisks[0]);
    expect(predictSynthetic({ ...input, sensorDeviation: 0.5 })?.ruleRisk).toBe(benchmark.ruleRisks[1]);
    expect(predictSynthetic({ ...input, sensorDeviation: 1.01 })).toBeNull();
  });
});
