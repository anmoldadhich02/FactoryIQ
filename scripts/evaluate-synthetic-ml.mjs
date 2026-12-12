// Synthetic feasibility experiment. No network or runtime application dependency.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const verify = process.argv[2] === '--verify';
const seed = Number(verify ? 1907 : process.argv[2] ?? 1907);
if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
  throw new Error('Provide an unsigned 32-bit integer seed.');
}
let state = seed;
function random() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 2 ** 32;
}

const sigmoid = value => 1 / (1 + Math.exp(-value));
const featureNames = ['intercept', 'complexProduct', 'setupException', 'sensorDeviation'];
const rows = Array.from({ length: 6000 }, (_, index) => {
  const period = Math.floor(index / 500) + 1;
  const complexProduct = Number(random() < (period <= 8 ? 0.3 : 0.45));
  const setupException = Number(random() < (complexProduct ? 0.25 : 0.12));
  const sensorDeviation = (random() + random() + random()) / 1.5 - 1;
  const risk = sigmoid(-3.7 + 0.7 * complexProduct + 1.4 * setupException + 1.8 * sensorDeviation + 0.04 * period);
  return {
    period,
    features: [1, complexProduct, setupException, sensorDeviation],
    failed: Number(random() < risk),
  };
});
const train = rows.filter(row => row.period <= 8);
const holdout = rows.filter(row => row.period > 8);
const logit = (weights, features) => weights.reduce((sum, value, index) => sum + value * features[index], 0);
const weights = featureNames.map(() => 0);

for (let epoch = 0; epoch < 500; epoch++) {
  const gradient = featureNames.map(() => 0);
  for (const row of train) {
    const error = sigmoid(logit(weights, row.features)) - row.failed;
    row.features.forEach((value, index) => { gradient[index] += error * value; });
  }
  gradient.forEach((value, index) => { weights[index] -= 0.8 * (value / train.length + (index ? 0.001 * weights[index] : 0)); });
}

function ruleGroup(row) {
  return Number(row.features[2] === 1 || row.features[3] >= 0.5);
}
const ruleRisks = [0, 1].map(group => {
  const matching = train.filter(row => ruleGroup(row) === group);
  return (1 + matching.reduce((sum, row) => sum + row.failed, 0)) / (2 + matching.length);
});

function evaluate(score) {
  const ranked = holdout.map(row => ({ failed: row.failed, probability: score(row) }))
    .sort((a, b) => b.probability - a.probability);
  const positives = ranked.reduce((sum, row) => sum + row.failed, 0);
  const brier = ranked.reduce((sum, row) => sum + (row.probability - row.failed) ** 2, 0) / ranked.length;
  let seenPositives = 0;
  let averagePrecision = 0;
  for (let index = 0; index < ranked.length;) {
    const tied = ranked[index].probability;
    let addedPositives = 0;
    do {
      addedPositives += ranked[index].failed;
      index++;
    } while (index < ranked.length && ranked[index].probability === tied);
    seenPositives += addedPositives;
    if (positives > 0) averagePrecision += (addedPositives / positives) * (seenPositives / index);
  }
  return { averagePrecision: positives > 0 ? averagePrecision : null, brier };
}

const example = [1, 1, 1, 0.4];
const report = {
  source: 'SYNTHETIC ONLY · seeded feasibility benchmark · no factory performance evidence',
  seed,
  training: { periods: '1–8', records: train.length },
  holdout: { periods: '9–12', records: holdout.length, failures: holdout.reduce((sum, row) => sum + row.failed, 0) },
  logistic: evaluate(row => sigmoid(logit(weights, row.features))),
  simpleRule: evaluate(row => ruleRisks[ruleGroup(row)]),
  ruleRisks,
  logisticCoefficients: Object.fromEntries(featureNames.map((name, index) => [name, weights[index]])),
  syntheticExample: {
    probability: sigmoid(logit(weights, example)),
    logOddsContributions: Object.fromEntries(featureNames.map((name, index) => [name, weights[index] * example[index]])),
  },
};
if (verify) {
  const saved = JSON.parse(readFileSync(new URL('../src/synthetic-model.json', import.meta.url), 'utf8'));
  // Tolerate small cross-platform math variance without permitting shape or provenance changes.
  const normalize = (_, value) => typeof value === 'number' ? Math.round(value * 1e9) / 1e9 : value;
  assert.equal(JSON.stringify(report, normalize), JSON.stringify(saved, normalize));
  console.log('Verified the bundled synthetic benchmark against the training script.');
} else {
  console.log(JSON.stringify(report, null, 2));
}
