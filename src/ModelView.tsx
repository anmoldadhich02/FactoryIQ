import { useState } from 'react';
import { benchmark, exampleUnit, predictSynthetic } from './ml';
import { Metric, Note, Tag, number, percent } from './ui';

const labels = { intercept: 'Intercept', complexProduct: 'Complex product', setupException: 'Setup exception', sensorDeviation: 'Sensor deviation' };

export function ModelView() {
  const [input, setInput] = useState(exampleUnit);
  const prediction = predictSynthetic(input)!;
  return <>
    <section className="panel">
      <div className="panel-head"><div><h2>Change the inputs for one synthetic unit</h2><p>Use the same inputs for logistic regression and the simple rule.</p></div><Tag tone="amber">Synthetic only</Tag></div>
      <div className="model-inputs">
        <label className="check-field"><input type="checkbox" checked={input.complexProduct}
          onChange={event => setInput({ ...input, complexProduct: event.currentTarget.checked })} /> Complex product</label>
        <label className="check-field"><input type="checkbox" checked={input.setupException}
          onChange={event => setInput({ ...input, setupException: event.currentTarget.checked })} /> Setup exception</label>
        <label className="mix-slider"><span>Normalized sensor deviation <output>{input.sensorDeviation.toFixed(2)}</output></span>
          <input type="range" min={-1} max={1} step={0.05} value={input.sensorDeviation}
            onChange={event => setInput({ ...input, sensorDeviation: event.currentTarget.valueAsNumber })} /></label>
        <button type="button" className="secondary" onClick={() => setInput(exampleUnit)}>Reset example</button>
      </div>
    </section>
    <div className="split even" aria-live="polite">
      <Metric title="Logistic regression · estimated synthetic risk" value={percent(prediction.risk * 100, 2)} detail={'Additive log odds ' + prediction.logOdds.toFixed(3)} accent />
      <Metric title="Simple rule · synthetic training-group risk" value={percent(prediction.ruleRisk * 100, 2)}
        detail={prediction.ruleFlag ? 'Flagged: setup exception or sensor deviation ≥ 0.50' : 'No setup exception or high sensor deviation'} />
    </div>
    <div className="split even">
      <section className="panel">
        <div className="panel-head"><div><h2>What moved the score</h2><p>Contribution = feature value × fitted coefficient. The intercept is the starting log odds.</p></div></div>
        <div className="table-scroll"><table><thead><tr><th scope="col">Input</th><th scope="col">Value</th><th scope="col">Coefficient</th><th scope="col">Log odds added</th></tr></thead>
        <tbody>{prediction.contributions.map(row => <tr key={row.key}><th scope="row">{labels[row.key]}</th><td>{row.value.toFixed(2)}</td>
          <td>{row.coefficient.toFixed(3)}</td><td className={row.effect > 0 ? 'risk-up' : ''}>{row.effect > 0 ? '+' : ''}{row.effect.toFixed(3)}</td></tr>)}</tbody></table></div>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Held-out synthetic benchmark</h2><p>Seed {benchmark.seed}. Trained on periods {benchmark.training.periods}; tested on {benchmark.holdout.periods} ({number(benchmark.holdout.records)} units).</p></div></div>
        <div className="table-scroll"><table><thead><tr><th scope="col">Model</th><th scope="col">Average precision ↑</th><th scope="col">Brier loss ↓</th></tr></thead>
          <tbody><tr><th scope="row">Logistic</th><td>{benchmark.logistic.averagePrecision?.toFixed(3)}</td><td>{benchmark.logistic.brier.toFixed(3)}</td></tr>
          <tr><th scope="row">Simple rule</th><td>{benchmark.simpleRule.averagePrecision?.toFixed(3)}</td><td>{benchmark.simpleRule.brier.toFixed(3)}</td></tr></tbody></table></div>
      </section>
    </div>
    <Note title="What the sandbox can show">The generator assumes a logistic risk mechanism. These scores illustrate prediction and explanation on simulated data. Coefficients are predictive associations. Deploying an alert would require real time-ordered validation, calibrated thresholds and a trial against the operating rule.</Note>
  </>;
}
