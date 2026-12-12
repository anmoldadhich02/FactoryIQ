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

## Proposed production evolution

This is a deployment proposal. The competition build remains the offline React workspace and Node loopback server.

```mermaid
flowchart LR
  MES[MES work orders and batch genealogy] --> Data[Validated time-aligned data]
  QMS[First inspection quality records] --> Data
  Edge[Read-only edge telemetry via OPC UA or MQTT] --> Data
  Data --> Stats[SPC and model monitoring]
  Stats --> Review[Quality and Operations review]
  Review --> Finance[Finance and authorized approval]
  Finance --> View[Enterprise dashboards and audit history]
```

Use asset, product, recipe, work order and batch identifiers with synchronized UTC timestamps and scheduled production exposure. Stage raw readings separately, validate units and completeness, and reconcile first inspections against MES counts. Keep telemetry read-only across an OT/IT boundary with authenticated collectors, least privilege and transport protection. Quality owns measurement and coverage, Engineering owns model versions and drift review, Operations owns throughput, and Finance owns realized benefit. Record model and rule versions, approval reasons and rollback owners. Pilot a single line in shadow mode, then integrate an approved analytics view once data quality and monitoring work. [ISA-95](https://www.isa.org/standards/isa-95-series-of-standards) · [MQTT 5.0](https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html)
