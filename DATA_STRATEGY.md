# Data strategy

The three case summaries remain independent and retain their source, reporting scope and fields. Missing nesting among line, product and supplier is represented as an unavailable comparison. Use the line summary for scenario arithmetic. Label a hypothetical scenario even when it is calculated from case data.

The educational fixture is a fixed four-row comparison that intentionally reverses the aggregate line ranking. Pilot fixtures are deterministic synthetic paired batch counts and scheduled-minute exposures. The demo assumes each inspected passing unit is a good unit for the corresponding batch. The generator uses a fixed seed per preset and explicit demo outcomes; its data are unrelated to the factory. No generated records are used to calibrate published aggregates.

Future actual CSV ingestion requires a dataset ID, source, timezone and period; unique unit ID; production line, machine, product, supplier, production time and shift; inspection result and defect type; sensor units; and optional batch and lot IDs. Validate types, duplicate IDs, out-of-range values, missingness, inspection coverage and unknown categories. Reject invalid records before aggregation, report row-level findings, and preserve original inputs. Raw actual records are currently unavailable.
