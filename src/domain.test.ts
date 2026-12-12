import { describe, expect, it } from 'vitest';
import { caseFacts } from './data';
import { educationalComparison, lineFailures, presets, productFailures, scenario, sharedProductMix, sources } from './calculations';
import { defaultDesign, evaluatePilot, outcomes, powerPlan } from './pilot';

const evaluate = (lines = presets['Four-line plan'](), monthlyCost = 0, setupCost = 0) =>
  scenario({ lines, costPerFailure: caseFacts.costPerFailure, monthlyCost, setupCost });

describe('case reconciliation', () => {
  it('preserves the three published baselines and estimated costs', () => {
    expect(lineFailures).toBe(4492);
    expect(productFailures).toBe(4390);
    expect(sources.map(source => source.failures)).toEqual([4500, 4492, 4390]);
    expect(sources.map(source => source.cost)).toEqual([9000000, 8984000, 8780000]);
    expect(sources.map(source => source.difference)).toEqual([0, -8, -110]);
    expect(sources[0].cost - 3000 * caseFacts.costPerFailure).toBe(3000000);
  });

  it('applies identical product weights to both synthetic groups', () => {
    expect(sharedProductMix(50)).toEqual([5.5, 7]);
    expect(sharedProductMix(0)).toEqual([1, 2]);
    expect(sharedProductMix(100)).toEqual([10, 12]);
    expect(sharedProductMix(-1)).toBeNull();
  });

  it('illustrates an aggregate ranking reversal using denominators', () => {
    expect(educationalComparison('Aggregate').map(row => row.rate)).toEqual([9.1, 3]);
    expect(educationalComparison('Standard').map(row => row.rate)).toEqual([1, 2]);
    expect(educationalComparison('Complex').map(row => row.rate)).toEqual([10, 12]);
  });
});

describe('scenario economics', () => {
  it('reproduces the fixed-volume single-line and four-line projections', () => {
    expect(evaluate(presets.Baseline())?.gross).toBe(0);
    expect(evaluate(presets['Line 2 at 3.5%']())?.rate).toBeCloseTo(3.604, 8);
    const lineAtThree = evaluate(presets['Line 2 at 3%']());
    expect(lineAtThree?.rate).toBeCloseTo(3.484, 8);
    expect(lineAtThree?.avoided).toBeCloseTo(1008, 8);
    expect(lineAtThree?.gross).toBeCloseTo(2016000, 4);
    const fourLines = evaluate();
    expect(fourLines?.rate).toBeCloseTo(2.868, 8);
    expect(fourLines?.avoided).toBeCloseTo(1624, 8);
    expect(fourLines?.gross).toBeCloseTo(3248000, 4);
    expect(fourLines?.hitsTarget).toBe(true);
  });

  it('keeps volume loss from being credited as quality improvement at unchanged rates and mix', () => {
    const halfVolume = presets.Baseline().map(line => ({ ...line, units: line.units / 2 }));
    expect(evaluate(halfVolume)?.volumeChange).toBe(-50000);
    expect(evaluate(halfVolume)?.gross).toBe(0);
  });

  it('uses a strict target and avoids a division by zero', () => {
    expect(evaluate(presets.Baseline().map(line => ({ ...line, rate: 3 })))?.hitsTarget).toBe(false);
    expect(evaluate(presets.Baseline().map(line => ({ ...line, units: 0 })))?.rate).toBeNull();
  });

  it('applies costs and excludes payback when recurring net value is negative', () => {
    expect(evaluate(presets.Baseline(), 1000, 4000)).toMatchObject({ net: -1000, yearOneNet: -16000, payback: null });
    expect(evaluate(undefined, 3248000, 4000)?.yearOneNet).toBeCloseTo(-4000, 4);
    expect(evaluate(undefined, 248000, 6000000)?.payback).toBeCloseTo(2, 8);
  });

  it('rejects malformed inputs', () => {
    expect(evaluate([{ rate: 6, units: 2 }])).toBeNull();
    expect(evaluate(presets.Baseline().map(line => ({ ...line, units: -1 })))).toBeNull();
    expect(evaluate(undefined, Number.NaN)).toBeNull();
  });
});

describe('cluster pilot', () => {
  it('reproduces the reviewed sizing and increases sample size with stronger clustering', () => {
    expect(powerPlan(defaultDesign)).toEqual({ effect: 1.98, perArm: 91, total: 9100 });
    expect(powerPlan({ ...defaultDesign, icc: 0.06 })?.perArm).toBeGreaterThan(91);
    expect(powerPlan({ ...defaultDesign, treatment: 7.2 })).toBeNull();
  });

  it('returns all three decisions from deterministic outcomes', () => {
    expect(evaluatePilot(outcomes['Balanced improvement']).decision).toBe('SCALE');
    expect(evaluatePilot(outcomes['Uncertain effect']).decision).toBe('RETEST');
    expect(evaluatePilot(outcomes['Throughput loss']).decision).toBe('STOP');
    expect(evaluatePilot(outcomes['Throughput loss']).stats?.low).toBeGreaterThan(0);
  });

  it('pairs cluster rates and uses a paired t interval on a hand-checkable fixture', () => {
    const pairs = [2, 4, 6].map(failures => ({ control: { produced: 100, inspected: 100, scheduledMinutes: 50, failures }, treatment: { produced: 100, inspected: 100, scheduledMinutes: 50, failures: 0 } }));
    const result = evaluatePilot({ ...outcomes['Balanced improvement'], pairs });
    expect(result.stats?.effect).toBe(4);
    expect(result.stats?.low).toBeCloseTo(4 - 4.303 * 2 / Math.sqrt(3), 8);
    expect(result.stats?.high).toBeCloseTo(4 + 4.303 * 2 / Math.sqrt(3), 8);
    expect(result.decision).toBe('RETEST');
  });

  it('requires the throughput lower bound to strictly exceed 0.98', () => {
    const uncertain = evaluatePilot(outcomes['Throughput uncertain']);
    expect(uncertain.totalThroughput?.estimate).toBeCloseTo(0.99);
    expect(uncertain.totalThroughput!.low).toBeLessThan(0.98);
    expect(uncertain.stats!.low).toBeGreaterThan(0);
    expect(uncertain.decision).toBe('RETEST');

    const fixture = outcomes['Balanced improvement'];
    const withRatio = (ratio: number) => fixture.pairs.map(pair => ({
      ...pair,
      treatment: { ...pair.treatment, scheduledMinutes: pair.control.scheduledMinutes / ratio },
    }));
    const equal = evaluatePilot({ ...fixture, pairs: withRatio(0.98) });
    expect(equal.totalThroughput?.low).toBeCloseTo(0.98, 10);
    expect(equal.decision).toBe('RETEST');
    expect(evaluatePilot({ ...fixture, pairs: withRatio(0.981) }).decision).toBe('SCALE');
  });

  it('blocks rollout when batches are incomplete or unequal, or operational checks fail', () => {
    const outcome = outcomes['Balanced improvement'];
    expect(evaluatePilot({ ...outcome, pairs: [] }).decision).toBe('RETEST');
    const malformed = [...outcome.pairs, { control: { produced: 50, inspected: 50, scheduledMinutes: 50, failures: 1 }, treatment: { produced: 40, inspected: 40, scheduledMinutes: 50, failures: 1 } }];
    expect(evaluatePilot({ ...outcome, pairs: malformed }).stats).toBeNull();
    expect(evaluatePilot({ ...outcome, safety: 'fail' }).decision).toBe('STOP');
    expect(evaluatePilot({ ...outcome, finance: { ...outcome.finance, monthlyCost: 99999999 } }).decision).toBe('STOP');
    const missingExposure = outcome.pairs.map(pair => ({ ...pair, treatment: { ...pair.treatment, scheduledMinutes: 0 } }));
    expect(evaluatePilot({ ...outcome, pairs: missingExposure }).decision).toBe('RETEST');
  });
  it('blocks SCALE for coverage, pending checks, invalid finance, and too few pairs', () => {
    const standard = outcomes['Balanced improvement'];
    expect(evaluatePilot(standard).net).toBeCloseTo(evaluatePilot(standard).stats!.effect / 100 * 4000 * 2000 - 20000);
    const incomplete = standard.pairs.map((pair, index) => index ? pair : ({ ...pair, treatment: { ...pair.treatment, inspected: 49 } }));
    expect(evaluatePilot({ ...standard, pairs: incomplete }).decision).toBe('RETEST');
    expect(evaluatePilot({ ...standard, pairs: standard.pairs.slice(0, 90) }).decision).toBe('RETEST');
    for (const field of ['records', 'severity', 'safety'] as const) {
      expect(evaluatePilot({ ...standard, [field]: 'pending' }).decision).toBe('RETEST');
    }
    expect(evaluatePilot({ ...standard, severity: 'fail' }).decision).toBe('STOP');
    expect(evaluatePilot({ ...standard, finance: { ...standard.finance, eligibleUnits: 0 } }).decision).toBe('RETEST');
  });

  it('requires the known-good bound even when total throughput clears its floor', () => {
    const pairs = Array.from({ length: 91 }, (_, index) => ({
      control: { produced: 100, inspected: 100, failures: 8, scheduledMinutes: 60 },
      treatment: { produced: 100, inspected: 100, failures: index ? 3 : 99, scheduledMinutes: 60 },
    }));
    const result = evaluatePilot({ ...outcomes['Balanced improvement'], pairs });
    expect(result.stats!.low).toBeGreaterThan(0);
    expect(result.totalThroughput!.low).toBeCloseTo(1);
    expect(result.throughput!.estimate).toBeGreaterThan(0.98);
    expect(result.throughput!.low).toBeLessThan(0.98);
    expect(result.decision).toBe('RETEST');
  });

  it('can distinguish good and total output within the same pairs', () => {
    const result = evaluatePilot(outcomes['Throughput loss']);
    expect(result.totalThroughput!.estimate).toBeLessThan(0.98);
    expect(result.throughput!.estimate).toBeGreaterThan(0.98);
    expect(result.decision).toBe('STOP');
  });

});
