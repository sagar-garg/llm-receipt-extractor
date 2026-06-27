# LLM Receipt Extractor — GPT · Claude · Human-in-the-Loop

An interactive, **zero-token** demo of a vision-LLM pipeline that turns nearly 500
messy handwritten and printed sales receipts into audit-ready structured data.

> **The hard part wasn't extraction — it was trust.** Both the model output and the
> human-typed spreadsheet could be wrong, so trusting either one blindly was the
> actual bug. The differentiator is a **consensus QA layer**: GPT extracts, an
> independent Claude-class model re-reads the doubtful receipts, and a human
> adjudicates only where the sources disagree.

**▶ Live demo:** https://sagar-garg.github.io/llm-receipt-extractor/
*(synthetic fixtures, runs entirely in the browser — no API keys, no live inference)*

> ⚠️ **Illustrative / synthetic.** This is a public-safe reconstruction built from
> synthetic assets and sanitized project learnings — **not** a copy of private code.
> No real receipts, client/vendor names, internal prompts, or credentials. Figures
> are rounded and directional.

---

## The story

A field operation collected ~500 sales receipts — handwritten and printed, multi-year,
often with several products on one slip. A legacy process had a person hand-type the
values into a spreadsheet. That sheet was the thing being **verified**, not a trusted
label set: it had typos, impossible dates, and collapsed multi-item rows. A naive
"let the model read it" approach just trades one fallible source for another.

So the system is built around **legible uncertainty** rather than a headline accuracy
number:

- **GPT (Azure OpenAI)** is the primary vision extractor. Strict function-calling
  returns every field as an object — `value`, `raw_value`, `confidence`, `reasoning` —
  one tool call per line item.
- **An independent Claude-class model** is the second opinion. It re-reads only the
  *doubtful* receipts. Two *independent* models give genuinely different errors, so
  agreement is real signal and disagreement is worth a human's minute.
- **A human adjudicates** where sources disagree — on a short, focused re-check queue,
  not the full 500-row slog.

The hard rule that ties it together: a **model-vs-human disagreement keeps the human
value but flags it for re-check** — the system never silently overrules a person.

## What the demo shows

Four synthetic scenarios you can step through, each reconciling GPT · Claude · human:

| Scenario | What happens | Outcome |
|---|---|---|
| **Printed receipt** | All sources agree at high confidence | Auto-accepted — no human needed |
| **Handwritten date** | Both models agree on a plausible year; the typed sheet is wrong | Caught — the **human** was wrong |
| **Multi-item fan-out** | Several products on one slip; models disagree on the row count | Forced to human review (confidence capped) |
| **Dropped digit** | The model dropped a leading digit; the second model + sheet corroborate | Caught — the **model** was wrong |

Each catch scenario has a **"what would a single model have shipped?"** reveal — the
silent error a one-model pipeline would have let through.

## By the numbers *(rounded / directional)*

- **≈500** receipts reconstructed into structured data
- **≈800** line items extracted (over half the receipts list several products)
- **≈90** real errors the second-opinion model caught — on **both** the model and the human sheet
- **≈150** receipts auto-routed to a focused human re-check queue
- Accuracy on a stratified smoke set: **~57% legacy baseline → nearly 90%**, then plateaued

> No single final accuracy % is claimed: with no trusted ground truth on the first
> pass, there was nothing to score against. "Works" here means *no confident-wrong
> value reaches the accounting sheet* — not *the model is always right.*

## Engineering decisions worth reading

- **Strict function-calling** so the schema is enforced server-side — no JSON-in-a-code-fence parsing minefield.
- **Multi-item confidence cap:** a receipt that fans out to >1 line item gets every field's confidence clamped to ≤ 0.5, forcing review. The risk isn't "the model is wrong" — it's "the model is *confidently* wrong."
- **Checkpoint discipline:** every stage writes JSONL and caches raw tool calls by `image hash + prompt version + model`, so the workbook rebuilds dozens of times at zero API cost.
- **Consensus, not override:** four sources reconciled per field with field-specific fuzzy matching, so reviewers see genuine disagreements, not noise.

(The live demo expands on each of these under **"For Engineers."**)

## Tech stack

GPT (Azure OpenAI) vision + function calling · an independent Claude-class second model ·
Python 3.11 + Pydantic v2 · Pillow + pypdfium2 for image preprocessing · pandas + openpyxl
for the provenance workbook · JSONL checkpoints · a standalone HTML + localStorage review tool.

*This repo* is the front-end demo: **React + Vite + TypeScript + Tailwind**, with
`framer-motion` and `lucide-react`. The scenarios render entirely in JSX — no image
files, no backend.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
```

Build a static version:

```bash
npm run build
npm run preview
```

## Anonymization

This is a public reconstruction. It contains **no** real receipts, file paths, PII,
client/region/commodity names, internal prompts, proprietary URLs, or credentials.
All vendor and buyer names in the demo are fabricated, all figures are rounded, and
the receipts are rendered synthetically in the browser.

---

Built by **Sagar Garg** — AI / Data / Climate. More work at
[sagargarg.meterhead.in](https://sagargarg.meterhead.in).
