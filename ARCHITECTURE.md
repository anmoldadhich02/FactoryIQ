# Architecture

```mermaid
flowchart LR
  Case[Case-study summaries] --> Domain[TypeScript calculation modules]
  Synthetic[Synthetic fixtures] --> Domain
  Domain --> UI[React workspace]
  Vite[Vite build] --> Local[Loopback static server]
  Local --> UI
```

The browser loads bundled fixtures and keeps scenario edits in memory for a predictable reset. Numeric modules have typed inputs and outputs and no browser dependencies. Shared presentation components handle labels, rates, INR, and accessible navigation. Recharts renders a failure-count chart. All assets and fonts resolve locally.

The offline build has a dependency-free Node loopback server and no HTTP data API, database, telemetry, or authentication. A future CSV adapter maps validated records into an independent dataset with explicit provenance before it reaches the analysis layer.
