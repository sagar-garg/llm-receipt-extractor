# Metrics

Human-readable companion to `metrics.json`. Every number is traceable to the
project's internal design docs. The domain is anonymized; figures in examples are
representative.

## Headline

| Metric | Value | Context |
|---|---:|---|
| Receipts in source ledger | **488** | handwritten + printed, multi-year |
| Receipts in final reconciled set | **408** | 247 handwritten + 161 printed |
| Line items extracted | **802** | one row per product per receipt |
| Multi-item receipts | **53%** | 215 receipts list >1 product (up to 6) |
| Structured fields per line item | **9–10** | each with value + raw_value + confidence + reasoning |
| Genuine second-opinion catches | **90** | across 9 review chunks |

## Accuracy journey

> No trusted ground truth existed on the first pass — the human sheet was being
> *verified*, not used as a label set. These are directional field-level numbers
> on a stratified smoke set, not a final score. (See `faq.md`.)

| Stage | Result |
|---|---|
| Legacy baseline (prior extraction, 40-receipt sample) | **~57%** |
| After 5 prompt iterations | **~89%** (plateaued) |
| Decision | **Stop tuning the prompt** — fix image quality, change model, accept the ceiling, ship a confidence cap |

## Consensus QA layer

| Metric | Value |
|---|---:|
| Sources reconciled per field | **4** |
| Handwritten "doubtful" receipts through the second model | **218** |
| Review chunks | **9** |
| Genuine catches (per chunk) | 11 · 12 · 21 · 24 · 8 · 6 · 3 · 4 · 1 = **90** |
| Receipts auto-routed to re-check queue | **153** |
| Prior human field verdicts ingested | **4,192** (across 243 receipts) |
| Human re-check decisions applied | **97** |

**Sources:** original vision model · independent second model · human-entered
sheet · prior human review.

**Catch classes (real errors surfaced):** impossible human-typed year ·
dropped/transposed digit on a total (order-of-magnitude error) · invoice-number
digit misread · multi-item collapse (item-count mismatch) · buyer-name misread.

## Duplicate detection

| Metric | Value |
|---|---:|
| Potential duplicates flagged | **56** |
| Duplicate groups | **26** |

**Signals:** identical image bytes (SHA-256) · invoice number + date · content
(buyer + date + total).
**Policy:** flag and suggest, **never auto-delete** — booklet invoice numbers
legitimately repeat, so a bare invoice+date match is flagged but never dropped.

## Cost control

> No dollar figure is published: the cost ledger had a logging bug, so the exact
> spend wasn't reliably recorded. Call counts are exact.

- Dedupe by image before any model call
- On-disk response cache (key = image hash + prompt version + deployment; stores
  raw tool calls so data-model edits don't bust it)
- Second-opinion model run via a subscription agent — **no metered per-call cost**
- Arithmetic-voter re-extraction dropped once it stopped earning its API cost

**Entire consensus build: fewer than ~30 metered API calls.**

## Image pipeline

| Parameter | Value |
|---|---:|
| Longest side (default / hi-res) | 2048 px / up to 6000 px |
| Max JPEG size | 4 MB |
| PDF render DPI | 300 |

**Steps:** magic-byte sniffing → PDF→image render → resize → autocrop →
autocontrast → unsharp mask → progressive JPEG encode.

## Engineering signals

- **8** documented failure modes catalogued and designed against
- Multi-item receipts → all field confidences capped at **0.5** (forced review)
- Structured output via **strict function-calling**, one tool call per line item
- **JSONL checkpointing** between every stage; downstream changes never re-call
  the LLM
- Domain rules (units, currency, names, invoice prefixes) are **config-driven**
