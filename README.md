# FactoryIQ

An offline manufacturing quality decision workspace for Ericsson NextGen Innovate Case Study 5. Select Start guided demo to follow the published baseline, Line 2 investigation, recommendation, financial scenarios, controlled pilot and rollout.

## Run the frozen demo

Download the [prebuilt offline bundle](https://github.com/anmoldadhich02/FactoryIQ/raw/refs/heads/main/FactoryIQ-offline.zip) and extract it. With Node.js 24, run this from the extracted bundle or built project:

```sh
npm start
```

Open [FactoryIQ on localhost](http://127.0.0.1:4173). The frozen bundle includes compiled assets and requires no installation or internet access. To use a different port, set `FACTORYIQ_PORT`.

## Develop and verify from the source checkout

```sh
npm ci
npm test
npm run build
node scripts/verify-demo.mjs
```

The browser check uses local Google Chrome on macOS. Set `FACTORYIQ_CHROME` for a different Chrome executable. Pass a local output directory as the last argument to save fallback screenshots and a WebM walkthrough.

## Presentation materials

- [FactoryIQ explained, with a one-page website walkthrough (PDF)](output/pdf/FactoryIQ-explained.pdf)
- [11-minute rehearsal script with slide changes, website clicks and spoken lines (PDF)](output/pdf/FactoryIQ-rehearsal-script.pdf)
- [Demo plan and invitation details](DEMO_PLAN.md)
- [Reviewer practice questions](REVIEWER_QA.md)
- [Verified business calculations](CASE_STUDY_ANALYSIS.md)
- [Implementation roadmap](MASTER_PLAN.md) and [verification status](IMPLEMENTATION_STATUS.md)

Case figures, hypothetical scenarios, and synthetic evidence have separate labels. Use the final PowerPoint as the primary material for the panel. The case analysis records how the app was reconciled with the local Ericsson ZIP copy and speaker notes.

Run `node scripts/evaluate-synthetic-ml.mjs` from the source checkout for the optional synthetic-only model benchmark. It is separate from the presenter workspace.

Open **Model lab** for the optional synthetic model comparison. In **Pilot**, edit an illustrative batch or finance assumption and select **Download decision brief** for a standalone printable HTML snapshot. The [previous verified bundle](https://github.com/anmoldadhich02/FactoryIQ/raw/a0e35c274cf42f6c19534ad921a5e5ce62b50a1d/FactoryIQ-offline.zip) remains available.

Use **Simulate → Compare budgets** for portfolio ranking, headroom, deterministic stress-testing, and comparison. The **Reset demo** control clears the pinned brief and restores the starting screen. The [pre-optimizer d624ce0 bundle](https://github.com/anmoldadhich02/FactoryIQ/raw/d624ce0bfcf721ec50905fd620b806c03370cb79/FactoryIQ-offline.zip) remains available.
