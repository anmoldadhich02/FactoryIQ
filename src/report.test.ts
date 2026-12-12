import { describe, expect, it } from 'vitest';
import { outcomes } from './pilot';
import { executiveReport } from './report';

describe('executive brief', () => {
  it('exports the current decision, case projection and evidence warnings without scripts', () => {
    const outcome = { ...outcomes['Balanced improvement'], safety: 'fail' as const };
    const report = executiveReport('<edited>', outcome);
    expect(report).toContain('<strong>STOP</strong>');
    expect(report).toContain('2.868%');
    expect(report).toContain('Total output ratio');
    expect(report).toContain('Good output ratio');
    expect(report).toContain('synthetic result cannot authorize');
    expect(report).toContain('&lt;edited&gt;');
    expect(report).not.toContain('<script');
  });
});

it('shares the individual pilot gate evidence with the brief', () => {
  const report = executiveReport('Illustrative', { ...outcomes['Balanced improvement'], safety: 'pending' });
  expect(report).toContain('Total throughput 95% lower bound above 0.98</th><td>Pass');
  expect(report).toContain('Safety</th><td>Unavailable');
  expect(report).toContain('<strong>RETEST</strong>');
});

it('includes a pinned planning estimate separately from the pilot decision', async () => {
  const { optimize, optimizerDefaults, portfolioResult } = await import('./optimizer');
  const input = { ...optimizerDefaults, budgetLakh: 42 };
  const portfolio = optimize(input)!.maximum!;
  const report = executiveReport('Illustrative', outcomes['Throughput loss'], {
    input, portfolio, effectiveness: 99, sensitivity: portfolioResult(input, portfolio.indices, 99),
  });
  expect(report).toContain('Pinned hypothetical portfolio');
  expect(report).toContain('3.01294%');
  expect(report).toContain('<strong>STOP</strong>');
});
