export type Dataset = {
  id: string;
  kind: 'case' | 'synthetic' | 'actual';
  label: string;
  period: string;
  provenance: string;
  fields: readonly string[];
  findings: readonly string[];
};

export const caseDataset: Dataset = {
  id: 'case-study-5',
  kind: 'case',
  label: 'Case study',
  period: 'Monthly production summary',
  provenance: 'Published case study, management estimate, line summary and product breakdown',
  fields: ['Line', 'Units', 'Defect rate', 'Mean temperature', 'Mean vibration', 'Predominant product', 'Main supplier'],
  findings: ['Published failure totals differ across summaries.', 'Inspection coverage and line-by-product counts are unavailable.'],
};

export const syntheticDataset: Dataset = {
  id: 'demonstration',
  kind: 'synthetic',
  label: 'Synthetic demonstration',
  period: 'Illustrative batches and educational comparison',
  provenance: 'Fixed comparison cells and deterministic generated batch outcomes',
  fields: ['Product', 'Line group', 'Batch pair', 'Assignment', 'Inspected units', 'Failures'],
  findings: [],
};

export const lines = [
  { id: 'Line 1', units: 26000, rate: 3.0, temperature: 72, vibration: 3.1, mix: 'Mostly Standard', supplier: 'A' },
  { id: 'Line 2', units: 24000, rate: 7.2, temperature: 81, vibration: 4.8, mix: 'Mostly Complex', supplier: 'B' },
  { id: 'Line 3', units: 28000, rate: 4.1, temperature: 75, vibration: 3.6, mix: 'Mixed', supplier: 'A' },
  { id: 'Line 4', units: 22000, rate: 3.8, temperature: 74, vibration: 3.4, mix: 'Mostly Standard', supplier: 'C' },
] as const;

export const products = [
  { name: 'Standard', share: 55, units: 55000, rate: 2.8 },
  { name: 'Premium', share: 25, units: 25000, rate: 4.6 },
  { name: 'Complex', share: 20, units: 20000, rate: 8.5 },
] as const;

export const caseFacts = { units: 100000, managementRate: 4.5, costPerFailure: 2000, target: 3 };
export const syntheticComparison = [
  { product: 'Standard', line2: { failures: 1, inspected: 100 }, peers: { failures: 18, inspected: 900 } },
  { product: 'Complex', line2: { failures: 90, inspected: 900 }, peers: { failures: 12, inspected: 100 } },
] as const;

export const rollout = [
  { months: 'Months 1–2', title: 'Validate the baseline', owner: 'Quality', gate: 'Reconcile first inspections and select one recurring defect with comparable records.' },
  { months: 'Months 3–4', title: 'Run the controlled pilot', owner: 'Process Engineering', gate: 'Randomize eligible pairs and review defect, throughput, cost and guardrail evidence.' },
  { months: 'Months 5–8', title: 'Expand approved changes', owner: 'Line Supervisors', gate: 'Replicate the change on a comparable machine or product before expanding.' },
  { months: 'Months 9–12', title: 'Sustain the improvement', owner: 'Plant Head + Finance', gate: 'Confirm below 3% in each of the final three complete months at scheduled production.' },
] as const;
