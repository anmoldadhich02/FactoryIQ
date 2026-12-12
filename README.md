# FactoryIQ

An offline manufacturing quality decision workspace for Ericsson NextGen Innovate Case Study 5. The flow covers the published baseline, Line 2 investigation, intervention scenarios, a controlled pilot, and a proposed rollout.

## Run the frozen demo

Use Node.js 24. In the extracted offline bundle or built project, run:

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

- [Demo plan and invitation details](DEMO_PLAN.md)
- [Reviewer practice questions](REVIEWER_QA.md)
- [Verified business calculations](CASE_STUDY_ANALYSIS.md)
- [Implementation roadmap](MASTER_PLAN.md) and [verification status](IMPLEMENTATION_STATUS.md)

Case figures, hypothetical scenarios, and synthetic evidence have separate labels. Use the submitted presentation as the primary material for the panel. The case brief quotes proposed slide content, and the actual submitted deck and its speaker notes have yet to be compared with the demo.
