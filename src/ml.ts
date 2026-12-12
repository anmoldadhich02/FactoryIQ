import data from './synthetic-model.json';

export const benchmark = data;
export type PredictionInput = {
  complexProduct: boolean;
  setupException: boolean;
  sensorDeviation: number;
};
export const exampleUnit: PredictionInput = { complexProduct: true, setupException: true, sensorDeviation: 0.4 };

export function predictSynthetic(input: PredictionInput) {
  if (!Number.isFinite(input.sensorDeviation) || Math.abs(input.sensorDeviation) > 1) return null;
  const features = { intercept: 1, complexProduct: Number(input.complexProduct), setupException: Number(input.setupException), sensorDeviation: input.sensorDeviation };
  const keys = ['intercept', 'complexProduct', 'setupException', 'sensorDeviation'] as const;
  const contributions = keys.map(key => ({
    key, value: features[key], coefficient: benchmark.logisticCoefficients[key],
    effect: features[key] * benchmark.logisticCoefficients[key],
  }));
  const logOdds = contributions.reduce((sum, contribution) => sum + contribution.effect, 0);
  const ruleFlag = input.setupException || input.sensorDeviation >= 0.5;
  return { contributions, logOdds, risk: 1 / (1 + Math.exp(-logOdds)), ruleFlag, ruleRisk: benchmark.ruleRisks[Number(ruleFlag)] };
}
