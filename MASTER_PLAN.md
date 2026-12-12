# FactoryIQ master plan

FactoryIQ helps Quality and Operations reconcile evidence, prioritize a defect investigation, compare scenarios, and specify the evidence needed to scale an intervention. The target is below 3% final inspection failures within one year while protecting throughput.

1. Reconcile the source material and document the design. Use [case analysis](CASE_STUDY_ANALYSIS.md), [research](RESEARCH.md), [architecture](ARCHITECTURE.md), [data strategy](DATA_STRATEGY.md), [decisions](DECISIONS.md), and [assumptions](ASSUMPTIONS.md).
2. Ship the offline baseline and financial simulator, then add the diagnosis and paired-batch pilot workflow. Use the [test plan](TEST_PLAN.md) and [implementation status](IMPLEMENTATION_STATUS.md) for exit evidence.
3. Add the rollout and monitoring plan after the core workflow passes. Freeze development by 16 December. Reserve 17 December for rehearsal and use the [demo plan](DEMO_PLAN.md) and [reviewer questions](REVIEWER_QA.md) for the 18 December presentation.

The live decision path is Baseline → Investigate → Simulate → Pilot → Rollout. Preserve the computed source discrepancies and labels throughout. Defer actual CSV ingestion, production SPC, predictive ML, optimization, cloud hosting, digital twins, and plant integration.
