# Final acceptance criteria

- Preserve the public d624ce0 archive. Pass the existing CI unit, build, model-provenance and Chrome checks.
- Verify every portfolio against independent expected failure and cost sums. At default costs, validate ₹35L → 3.240%, ₹42L → 2.998% nominal and 3.01294% at 99%, and ₹52L → 2.868% nominal and 2.88424% at 99%. Exercise exact budget, strict target equality, invalid input, zero effect, finance, throughput, tie ordering and frontier consistency.
- Confirm the report includes the saved planning snapshot plus the separate pilot result. Verify reset clears both scenario state and the snapshot. Run keyboard, 390 px, 1280×720 and 1920×1080 checks.
- Run three cold starts and the presenter flow from a clean extracted archive on M2/8 GB with external requests blocked. Inspect current screenshots and decode the recording. Replace the bundled fallback media after the flow passes. Record the actual verification in [implementation status](IMPLEMENTATION_STATUS.md).
