# Technical research

Use DMAIC to connect the baseline, Pareto, cause investigation, intervention, and a control plan. Use counts and denominator-aware rates together. Compare like products before estimating any line effect. Check overlap before adjustment. [ASQ DMAIC](https://asq.org/quality-resources/dmaic?region=canada)

Block the pilot by comparable conditions and randomize one batch per pair. Batch clustering changes effective sample size. The equal-size design effect is a planning approximation. Validate the matched design against eligible historical batches before launch. [NIST randomized blocks](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm), [Cluster trial analysis](https://academic.oup.com/ije/article/52/5/1648/7172835)

SPC belongs after time-ordered subgroup counts and a stable Phase I baseline. Overdispersion, autocorrelation, and product changes can invalidate a conventional p-chart interpretation. Engineering specification limits come from engineering requirements. [NIST proportions control charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc332.htm)

Industrial products illustrate monitoring and quality prediction. FactoryIQ invests its demo time in auditable scenario comparisons and decisions. Consider logistic regression only after pre-inspection features, temporal holdout data, actionable costs, and operating guardrails exist. [Minitab](https://www.minitab.com/en-us/solutions/analytics/quality-analytics/), [Siemens](https://www.siemens.com/en-gb/products/insights-hub/)

## Optional synthetic prediction evaluation

Run `node scripts/evaluate-synthetic-ml.mjs`. This offline Node experiment generates 6,000 deterministic records with pre-inspection inputs and an explicit change in product mix. It trains on periods 1–8 and evaluates on periods 9–12. The baseline scores a simple setup exception or sensor-deviation rule using training-set rates. The logistic fit reports coefficients and contributions to synthetic log odds. [Time-ordered splitting](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit), [Prediction leakage checks](https://scikit-learn.org/stable/common_pitfalls.html)

Seed 1907 produced 167 failures in the 2,000-record holdout. Logistic average precision was 0.194 versus 0.123 for the rule; Brier loss was 0.073 versus 0.075. The default report was identical on two additional runs. With seed 1908, average precision was 0.287 versus 0.136, demonstrating sensitivity to the synthetic sample. The data generator assumes a logistic mechanism. These scores only test the implementation. A plant model would require pre-inspection timestamps, lot and batch leakage controls, calibrated capacity-aware alerts, a comparison with the approved operational rule, and a shadow trial. Keep the prototype outside the presenter decision path.

## Constrained intervention planning

Enumeration over four binary choices is transparent and small. Larger dependency-heavy catalogs could justify integer optimization after effect and cost estimates are validated. Model input distributions would require measurements or elicited uncertainty plus dependency review. Until then, deterministic stress testing is defensible. [Knapsack reference](https://developers.google.com/optimization/pack/knapsack) · [EPA Monte Carlo guidance](https://www.epa.gov/sites/default/files/2014-11/documents/montecar.pdf)
