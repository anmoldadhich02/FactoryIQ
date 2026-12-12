# Test plan

- Check source totals, costs, all scenario presets, exact 3%, zero volume, penalties, and invalid inputs against independent arithmetic.
- Verify the synthetic aggregate and within-product rankings reverse, retaining case and synthetic labels when navigating.
- Verify default pilot sizing, ICC sensitivity, paired confidence intervals, invalid/unequal batches, and SCALE, RETEST and STOP (including throughput-only failure).
- Build TypeScript and assets, launch the production bundle from loopback, then exercise the core decision path with external network requests blocked. Check mobile layout, keyboard navigation, and repeat fresh starts.
- Capture fallback evidence from the verified frozen build.

- Verify both Line 2 targets at fixed volumes, including 3.484% and ₹20.16 lakh at 3% and 3.604% and ₹17.76 lakh at 3.5%. Test a paired throughput lower bound below, equal to and above 0.98. Keep a throughput-only RETEST distinct from a throughput-loss STOP. Invalid exposure cannot pass.
- Verify the shared 50:50 mix gives 5.5% versus 7.0% on the synthetic data, and its 0% and 100% endpoints reproduce the strata. Check that recommendations carry the same scenario totals as the simulator.
- Verify all six guided steps, back/finish controls and restored focus. Test 390 px layout, three fresh loads, no external requests, and the extracted bundle without `node_modules`. Decode the fallback WebM and inspect the screenshots from the current release.

## Competitive enhancement acceptance

- Edit the first-inspection count and recover the original decision through preset restore. Check that pending assignment, safety or severity, invalid exposure, insufficient pairs and invalid financial assumptions prevent SCALE. Check that either throughput endpoint can fail independently and equality at 0.98 never passes.
- Confirm browser inference matches the generated model coefficients and rule threshold, and that the demo guide remains a six-step path. Verify model provenance by regenerating the reference metrics from the seeded benchmark.
- Download an offline executive brief from the current pilot and verify the decision, evidence, financial assumptions, uncertainty and limitations. Confirm the downloaded HTML has no scripts or remote assets.
- Review all seven desktop snapshots and assert horizontal fit in all seven routes at 390 px. Run a cold-start loopback-only browser walk from an archive extracted with no `node_modules`.

## Portfolio acceptance

See [release acceptance](FINAL_ACCEPTANCE_CRITERIA.md). The optimizer tests cross-check the 16 subsets and stable tie behavior. The browser flow changes the budget, evaluates nominal and adverse results, inspects a line, downloads a pinned brief, resets, and checks framing at presentation and mobile widths.
