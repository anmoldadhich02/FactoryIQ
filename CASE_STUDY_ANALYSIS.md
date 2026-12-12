# Case study analysis

100,000 units per month. Reported management baseline 4.5%, or 4,500 failures and ₹90 lakh at ₹2,000 per failure. Exactly 3% costs ₹60 lakh and saves ₹30 lakh monthly on this baseline. The objective is strictly below 3%.

Line-level counts are 780, 1,728, 1,148, and 836, totaling 4,492 (4.492%, ₹89.84 lakh). The product breakdown implies 1,540 Standard, 1,150 Premium, and 1,700 Complex failures, totaling 4,390 (4.390%). The case provides no evidence establishing why the totals differ. Investigate reporting windows, inspection coverage, and rounding before reconciling any reports.

Line 2 accounts for 38.5% of line-derived failures. Its concentration of Complex products, Supplier B, and higher average temperature and vibration motivate comparable-group analysis. They cannot identify a causal factor from the published aggregates.

At fixed volume, Line 2 at 3.5% gives 3.604% overall. Proposed rates of 2.5%, 3.5%, 2.8%, and 2.7% give 2.868%, 1,624 avoided failures and ₹32.48 lakh in gross monthly savings.

## Final PowerPoint reconciliation

The six main slides, two appendices and corresponding notes in `Manufacturing_Quality_Case_Study_Final.pptx` were read from the copy matching the deck in `Ericsson.zip`. This establishes the local submission reference. The upload itself could not be independently verified.

- Slide 1 and Appendix A use 4,500 management failures for the business headline and 4,492 detailed line failures for intervention economics. At the management baseline, 1,501 avoided failures are needed to finish strictly below 3% at fixed volume.
- Slides 2 and 4 show 1,008 avoided failures and 3.484% if only Line 2 reaches 3%, and 1,624 avoided failures and 2.868% for the four-line scenario. Line 2 at 3.5% alone gives 888 avoided failures, 3.604% and ₹17.76 lakh gross monthly. The 3% case gives ₹20.16 lakh gross monthly.
- Slides 3–4 and their notes make recipe verification conditional on a traceable Complex-product changeover failure. Where machine and supplier lot never vary independently, the available records cannot distinguish those effects. A setup discrepancy, maintenance need, or supplier effect remains a hypothesis.
- Slide 5 and Appendix B specify matched-batch quality inference, a point improvement of at least 2 percentage points with a 95% interval excluding zero, throughput ratio lower bound above 0.98, positive net value and quality guardrails. The slide says units per scheduled hour. FactoryIQ applies that bound to total output and retains the existing good-unit endpoint as an additional rollout guardrail. Size throughput separately and use the larger requirement. Include setup delays and analyze by assignment.
- Slide 6 requires below 3% in each of the final three complete months at planned production. Finance verifies incremental costs and separates realized cash savings from recovered production time to avoid double counting.
