# Tech stack

One line of rationale per choice — the "why this and not the obvious
alternative" that a developer reading the page will want.

## Core

| Tool | Used for | Why this one |
|---|---|---|
| **Azure OpenAI** (vision + function calling) | Primary extraction from receipt images | Covered by existing cloud credits; function-calling gives schema-enforced structured output out of the box |
| **A second vision model (Claude-class)** | Independent second opinion on doubtful receipts | Run via a subscription agent (no metered per-call cost); an *independent* model is what makes the consensus meaningful — two of the same model would just share the same blind spots |
| **Python 3.11+** | Everything | Best ecosystem for image + LLM + spreadsheet glue |
| **Pydantic v2** | Typed line-item models, validation of every tool call | Turns "did the model return the right shape?" into a one-line `model_validate`; malformed calls are dropped with a warning, not a crash |

## Image pipeline

| Tool | Used for | Why |
|---|---|---|
| **Pillow (PIL)** | Resize, autocrop, autocontrast, unsharp mask, JPEG encode | Mature, dependency-light; the unsharp/contrast tuning is where faded-ink legibility came from |
| **pypdfium2** | Render PDF page 1 → image at 300 DPI | macOS-safe and deterministic, unlike shelling out to `qlmanage` (a mistake from an earlier version) |
| **Magic-byte sniffing** (stdlib) | Detect true file type | Some receipts download as `.bin` but are really PDFs; extensions lie, magic bytes don't |

## Data & output

| Tool | Used for | Why |
|---|---|---|
| **JSONL checkpoints** | Stage-to-stage handoff + on-disk response cache | Append-only, diffable, resumable; lets every downstream stage re-run with zero API cost |
| **pandas** | Joining the model output, the human sheet, and review verdicts | The reconciliation is fundamentally a multi-source join |
| **openpyxl** | The Excel deliverable (provenance workbook) | The client lives in spreadsheets; the output meets them there |
| **Standalone HTML + localStorage** | The human visual-review tool | No backend, runs from `file://`, image + fields side-by-side with keyboard shortcuts; exports review verdicts as JSONL |

## Design conventions

- **Config-driven domain rules** — unit/currency/seller aliases and invoice
  rules live in YAML, not Python.
- **Cache key = `sha256(image_hash | prompt_version | deployment)`** — stores raw
  tool calls, so model/schema changes invalidate correctly while data-model
  edits don't.
- **Deterministic everything downstream of the LLM** — given the same cached
  model output, the workbook rebuilds bit-for-bit.
