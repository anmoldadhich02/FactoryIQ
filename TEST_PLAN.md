# Test plan

- Check source totals, costs, all scenario presets, exact 3%, zero volume, penalties, and invalid inputs against independent arithmetic.
- Verify the synthetic aggregate and within-product rankings reverse, retaining case and synthetic labels when navigating.
- Verify default pilot sizing, ICC sensitivity, paired confidence intervals, invalid/unequal batches, and SCALE, RETEST and STOP (including throughput-only failure).
- Build TypeScript and assets, launch the production bundle from loopback, then exercise the core decision path with external network requests blocked. Check mobile layout, keyboard navigation, and repeat fresh starts.
- Capture fallback evidence from the verified frozen build.

- Verify both Line 2 targets at fixed volumes, including 3.484% and ₹20.16 lakh at 3% and 3.604% and ₹17.76 lakh at 3.5%. Test a paired throughput lower bound below, equal to and above 0.98. Keep a throughput-only RETEST distinct from a throughput-loss STOP. Invalid exposure cannot pass.
- Verify the shared 50:50 mix gives 5.5% versus 7.0% on the synthetic data, and its 0% and 100% endpoints reproduce the strata. Check that recommendations carry the same scenario totals as the simulator.
- Verify all six guided steps, back/finish controls and restored focus. Test 390 px layout, three fresh loads, no external requests, and the extracted bundle without `node_modules`. Decode the fallback WebM and inspect the screenshots from the current release.
