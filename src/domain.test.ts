import { describe, expect, it } from 'vitest';
import { caseFacts } from './data';
import { educationalComparison, lineFailures, presets, productFailures, scenario, sources } from './calculations';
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

  it('illustrates an aggregate ranking reversal using denominators', () => {
    expect(educationalComparison('Aggregate').map(row => row.rate)).toEqual([9.1, 3]);
    expect(educationalComparison('Standard').map(row => row.rate)).toEqual([1, 2]);
    expect(educationalComparison('Complex').map(row => row.rate)).toEqual([10, 12]);
  });
});

describe('scenario economics', () => {
  it('reproduces the fixed-volume single-line and four-line projections', () => {
    expect(evaluate(presets.Baseline())?.gross).toBe(0);
    expect(evaluate(presets['Line 2 only']())?.rate).toBeCloseTo(3.604, 8);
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
    const pairs = [2, 4, 6].map(failures => ({ control: { inspected: 100, failures }, treatment: { inspected: 100, failures: 0 } }));
    const result = evaluatePilot({ ...outcomes['Balanced improvement'], pairs });
    expect(result.stats?.effect).toBe(4);
    expect(result.stats?.low).toBeCloseTo(4 - 4.303 * 2 / Math.sqrt(3), 8);
    expect(result.stats?.high).toBeCloseTo(4 + 4.303 * 2 / Math.sqrt(3), 8);
    expect(result.decision).toBe('RETEST');
  });

  it('blocks rollout when batches are incomplete or unequal, or operational checks fail', () => {
    const outcome = outcomes['Balanced improvement'];
    expect(evaluatePilot({ ...outcome, pairs: [] }).decision).toBe('RETEST');
    const malformed = [...outcome.pairs, { control: { inspected: 50, failures: 1 }, treatment: { inspected: 40, failures: 1 } }];
    expect(evaluatePilot({ ...outcome, pairs: malformed }).stats).toBeNull();
    expect(evaluatePilot({ ...outcome, guardrailsPassed: false }).decision).toBe('STOP');
    expect(evaluatePilot({ ...outcome, monthlyNet: 0 }).decision).toBe('STOP');
    expect(evaluatePilot({ ...outcome, throughputChange: Number.NaN }).decision).toBe('RETEST');
  });
});
