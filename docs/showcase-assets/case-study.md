---
title: "Vision-LLM Document Extraction with a Consensus QA Layer"
slug: "azure-openai-document-processing"
summary: "Turning 488 handwritten and printed field receipts into audit-ready structured data — with a multi-model consensus layer that caught both machine and human errors."
role: "Sole designer & engineer"
domain: "Agricultural supply-chain · downstream impact accounting"
stack: ["Azure OpenAI (vision + function calling)", "Python", "Pydantic", "Pillow / pypdfium2", "pandas / openpyxl", "Claude (second-opinion model)"]
status: "Shipped (batch deliverable)"
---

> **Note on anonymization.** This write-up describes a real client engagement.
> Company names, the region, the specific commodity, and identifying constants
> have been removed; numbers and techniques are real. Example values are
> representative, with figures altered.

## One line

I built a vision-LLM pipeline that extracts structured line-item data from
**488 handwritten and printed field receipts**, then layered a **multi-model
consensus check** on top that surfaced errors made by *both* the model and the
humans who had previously typed the data by hand.

## The problem

An agricultural supply-chain operator records every field transaction on a paper
receipt — some handwritten by field agents in 2024, some printed invoices from
later years. Those receipts are the **ground-truth source** for downstream
**impact / sustainability accounting**: the quantity, units, date, and price on
each receipt flow into life-cycle calculations that the business reports on.

Historically the numbers were keyed into a spreadsheet by hand. That manual step
was the weakest link:

- **Silent data-entry errors.** Transposed digits, impossible dates, and dropped
  line items entered the accounting sheet with no flag and no audit trail.
- **No provenance.** When a number looked wrong, there was no way to tell whether
  it came from the receipt, a typo, or a guess.
- **It didn't scale.** Hundreds of multi-item receipts, two writing styles, mixed
  file formats (JPG, PNG, PDFs — some mislabeled `.bin`).

The goal: extract every field automatically, **flag disagreements instead of
silently trusting any single source**, and produce an Excel deliverable where
every value carries its provenance.

## Why it's hard

This is not "OCR a clean invoice." The hard parts:

- **Handwriting + bad capture.** Faded ink, skewed phone photos, blurry years.
- **Multi-item receipts.** ~53% of receipts list more than one product (up to six
  lines). Naïve extraction collapses them into one row or hallucinates extra rows.
- **No trusted ground truth.** The existing human-entered sheet was the thing
  being *verified*, not a label set to train against. Accuracy couldn't be the
  only success metric — **calibrated uncertainty** mattered more.
- **LCA-critical fields.** `quantity`, `units`, `delivery_date`, and
  `total_price` drive the downstream math, so they earned the strictest triage.

## The approach

A four-stage, **checkpointed** pipeline. Each stage writes JSONL so a downstream
change never forces an expensive re-run of the LLM.

```
dedupe + download
  → extract        (vision LLM, strict function-calling, per-field confidence)
  → validate + normalize   (deterministic, config-driven)
  → score + triage (calibrated confidence; multi-item → forced review)
  → Excel export   (every field flagged vs the human sheet)
  → human visual review → feedback → merge → final workbook
```

Then, as a second pass, a **consensus QA layer** (see below) that re-reads the
*doubtful* subset with a second, independent model and reconciles four sources.

### Extraction: structured output, not string parsing

Each image is sent to an Azure OpenAI vision model with **one function-calling
tool**, `record_line_item`, declared `strict: true`. The model calls it **once
per line item** (`parallel_tool_calls=True`), so a four-product receipt returns
four tool calls in a single response — multi-item fan-out handled at the API
boundary, not with brittle text parsing.

Every field returns four things: a normalized `value`, the literal `raw_value`,
a `confidence` (0–1), and one sentence of `reasoning`. That shape is what makes
calibrated triage possible downstream.

### Calibrated uncertainty over raw accuracy

The single most useful safety mechanism: **when a receipt fans out to more than
one line item, every field's confidence is clamped to ≤ 0.5.** Multi-item
receipts are exactly where the model is structurally unsure, so this routes them
to human review instead of letting a confident-but-wrong value auto-accept. The
production failure mode I was guarding against isn't "model is wrong" — it's
"model is *confidently* wrong."

### Image quality as a first-class lever

When prompt iteration plateaued, the bigger wins came from preprocessing:
magic-byte file sniffing (recovering PDFs mislabeled `.bin`), PDF→image rendering
at 300 DPI, autocrop to the receipt bounding box, autocontrast, a tuned unsharp
mask for faded ink, and progressive JPEG encoding under a 4 MB ceiling.

### The consensus QA layer (the interesting part)

The original extraction had already been partially reviewed by humans. Rather
than trust either the model or the humans, I added a **four-source consensus**
on the subset of receipts most likely to be wrong (multi-item, model-vs-sheet
conflicts, and human-flagged rows):

1. **Model A** — the original vision extraction.
2. **Model B** — an independent second model re-reading the same image.
3. **The human-entered sheet** — the legacy spreadsheet value.
4. **The prior human review** — earlier manual verdicts.

Where the second model disagrees with a human verdict, the pipeline **keeps the
human value but flags it for re-check** — it never silently overrides a person.
That single rule is what let the system catch *human* errors (an impossible year,
a transposed total) without creating a flood of false "the machine says you're
wrong" noise.

It also stays cheap: the second model ran via a subscription agent (no metered
per-call cost), and the whole consensus build was completed in **fewer than ~30
metered API calls** thanks to dedupe-by-image and a schema-resilient response
cache.

## Results & impact

- **488 receipts → 408 reconciled receipts / 802 line items**, every value
  carrying provenance (which sources it came from and which agree).
- **~90 genuine second-opinion catches** across nine review chunks — including a
  human-typed *impossible year*, a *dropped digit* on a total (an order-of-
  magnitude error), invoice-digit misreads, and multi-item collapses that the
  original single-pass extraction had missed.
- **153 receipts auto-routed to a focused human re-check queue** instead of a
  488-row manual slog — the humans only look where the sources disagree.
- **56 potential duplicate receipts** surfaced across 26 groups via deterministic
  signals — flagged, never auto-deleted (booklet invoice numbers legitimately
  repeat, so a bare invoice match is never enough to drop a row).
- **An audit trail by construction.** The final workbook shows, per field, the
  value from each source, which source won, and which sources agree — so a
  reviewer can judge *trust*, not just read a number.

The headline isn't a single accuracy percentage (there was no trusted ground
truth to score against — see the FAQ). The headline is that the system makes its
**uncertainty legible** and puts a human exactly where one is needed.

## What I'd do next

- Evaluate a dedicated document-understanding OCR service (calibrated token-level
  confidence, no hallucination) as a *third* voter on the hardest handwriting.
- Promote the human-reviewed output to a real benchmark and run prompt/model
  changes against it as a regression suite.
- Generalize the region/format rules (already config-driven) to additional
  document types without code changes.

---

**See also:** `engineering-decisions.md` (the judgment calls), `metrics.md` (the
numbers), `diagrams/` (architecture), `snippets/` (the interesting code),
`examples/` (what a catch and a provenance row actually look like).
