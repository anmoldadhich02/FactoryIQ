# Reviewer defence practice

- **Why Line 2?** “Line 2 se sabse zyada defects dikh rahe hain. Pehle same product aur comparable batches dekhenge, phir cause test karenge.”
- **Why multiple totals?** “Management estimate, line table aur product table alag totals dete hain. Simulator line table use karta hai, aur report sab values dikhaati hai.”
- **Why batch randomization?** “Setup batch pe lagta hai. Same batch ke units correlated hain. Har matched pair ke andar assignment random rakhenge.”
- **What earns SCALE?** “Meaningful quality gain, statistical support, safe operation, stable throughput aur positive net value. Quality win ke saath throughput drop ho toh rollout rok denge.”
- **Why no prediction model?** “Real history aur action costs ke bina model score defend nahi kar sakte. Pehle data validate karenge aur simple rules se compare karenge.”
- **What changes at a real factory?** “Actual inspection coverage, eligible baseline, batch sizes aur lot IDs validate karenge. Operations thresholds pre-register karega.”
- **Why does 0.99 throughput sometimes RETEST?** “0.99 estimate hai. Rule lower 95% bound ko 0.98 se upar maangta hai. Interval wide ho toh 2% se zyada loss ko rule out nahin kar sakte.”
- **Is 91 batches per arm sufficient to scale?** “Ye defect endpoint ka planning estimate hai. Real eligible rate aur throughput variability measure karke dono endpoints ka sample size nikaalenge. Bada estimate use karenge.”

## Portfolio and industrial deployment defence

**Why exhaustive search?** Four binary packages produce 16 portfolios. Enumerating each exposes every rejected and eligible choice. A later catalog with dependencies and interactions may need integer optimization.

**What changes in the adverse case?** Baseline and costs stay fixed. Apply the stated effectiveness factor to each selected line's reduction, then recalculate defects and net value. The adverse-case strategy needs strictly positive headroom and net value at the chosen floor. This is a deterministic condition.

**Why is ₹42 lakh fragile?** Full effects avoid 1,494 failures and leave 2,998 expected failures, two below the target boundary. The effect must exceed 1,492 ÷ 1,494, or about 99.8661%. At 99% only 1,479.06 failures are avoided and the projected rate is 3.01294%.

**Why defer Monte Carlo and a physical twin?** The case supplies no distributions or correlations for intervention outcomes. A physical twin would also require routing, cycle time, equipment behavior, and observations for validation. The line overview shows only published and modeled quantities.

**Can the Model Lab establish plant accuracy?** It shows how the seeded synthetic model and rule respond on an illustrative holdout. Real temporally separated inspection labels, feature provenance, calibration and drift checks are needed to establish operational performance.

**How does the pilot protect output?** Use matched pairs with scheduled exposure, including setup and downtime. Keep separate total and known-good ratios and require both 95% lower confidence bounds to exceed 0.98. Review severity, coverage, and safety independently.

**Who can approve rollout?** Quality, Operations, and authorized governance review actual randomized outcomes and Finance verifies costs. The budget optimizer identifies a planning candidate. The prototype holds no actual factory evidence or approval authority.

**How does this scale into a plant?** Start with a single MES/QMS lineage and read-only telemetry from one line. Establish clock agreement, inspection denominators and ownership, then shadow quality and model monitoring before integrating dashboards. Establish human approvals and auditable model versions. See the [architecture proposal](ARCHITECTURE.md).
