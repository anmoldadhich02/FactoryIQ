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
