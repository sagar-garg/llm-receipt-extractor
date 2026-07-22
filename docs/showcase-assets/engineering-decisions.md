# Engineering decisions

The judgment calls behind the pipeline, each as a short decision record:
**context → decision → why → trade-off.** These are the parts a technical
reviewer tends to care about more than the framework list.

---

## 1. Structured output via strict function-calling, not JSON-in-a-string

**Context.** Vision models will happily return JSON in a markdown code fence,
but that path is a parsing minefield: truncation, trailing commas, "here is your
JSON" preambles, hallucinated fields.

**Decision.** Declare one tool, `record_line_item`, with `strict: true` and an
explicit schema. The provider enforces the schema server-side; malformed calls
(e.g. a shorthand "ditto" second call missing required fields) are rejected
before they reach my code.

**Why.** It eliminates an entire class of bugs (parse errors) and makes the
contract explicit. Each field is an object — `value`, `raw_value`, `confidence`,
`reasoning` — which is the foundation for everything downstream.

**Trade-off.** Slightly more verbose output (every field repeats the four-key
shape), and `strict` mode forbids some schema features. Worth it.

---

## 2. Multi-item fan-out at the API boundary

**Context.** Over half the receipts list multiple products. The classic failure
mode is collapsing them to one generic row, or — when over-corrected — splitting
one item into several hallucinated rows.

**Decision.** `tool_choice="required"` + `parallel_tool_calls=True`, and the
model is instructed to call the tool **once per line item**. A four-line receipt
returns four tool calls; each becomes one row in the export.

**Why.** Pinning the model to a *single named* function call tended to cap it at
one tool call and collapse multi-item receipts. Letting it emit parallel calls
is what makes per-line extraction work without a second pass.

**Trade-off.** Fan-out is also where the model is least reliable — handled next.

---

## 3. Calibrated uncertainty beats chasing raw accuracy

**Context.** With no trusted labels, "accuracy" is a soft target. The real
production risk is a **confidently wrong** value that auto-accepts into the
accounting sheet.

**Decision.** When a receipt fans out to more than one line item, **clamp every
field's confidence to ≤ 0.5**, forcing those rows into the manual-review bucket.

**Why.** Multi-item receipts are exactly where structural uncertainty lives. A
blanket cap is crude but honest: it says "I'm not sure about the *shape* of this
receipt, so don't trust any field on it." It converts a silent-error risk into a
review task.

**Trade-off.** Some correct multi-item extractions get reviewed unnecessarily.
Cheap insurance against the expensive failure.

---

## 4. The accuracy-plateau call: stop tuning the prompt

**Context.** Five prompt iterations moved field-level accuracy on a stratified
smoke set from a ~57% legacy baseline up to ~89%, then **stalled** — each new
rule fixed one failure mode and re-opened another (the multi-item count rule, for
instance, started over-splitting single-item receipts).

**Decision.** Stop adding prompt rules. Instead: (a) improve **image quality**
first — every model benefits from that — and (b) treat **model choice** as the
next lever, with a fair A/B once inputs were clean. When even model swaps didn't
break the ceiling, accept it and ship the confidence cap instead.

**Why.** Two receipts accounted for ~70% of the errors, and the remaining
mistakes were at the model class's ceiling. Continuing to bolt rules onto the
prompt is how you get a brittle 600-line system prompt that's worse on the next
batch. Recognizing a plateau and changing levers is the actual engineering.

**Trade-off.** Accepting a known ceiling feels unfinished. But shipping honest
uncertainty beat shipping a fragile prompt chasing a vanity number.

> **Principle:** when accuracy plateaus, fix the inputs and change the model —
> don't keep adding prompt rules. Tuning past the plateau usually trades a
> visible failure for an invisible one.

---

## 5. Checkpoint discipline: never re-call the LLM to change downstream logic

**Context.** LLM calls are the expensive, slow, non-deterministic part. Validation
and export logic changes constantly during development.

**Decision.** Every stage writes JSONL; downstream stages read it. The raw model
output is cached on disk, keyed by `(image_hash | prompt_version | deployment)`,
and stores the **raw tool calls** — not the parsed object — so I can change the
Pydantic models without invalidating the cache.

**Why.** I can rebuild the Excel, retune normalization, or re-run triage dozens
of times with zero API cost. The cache key includes prompt version and model, so
a genuine change *does* correctly bust it.

**Trade-off.** A little extra plumbing and disk. It paid for itself on day one.

---

## 6. Cost discipline as a design constraint, not an afterthought

**Context.** The whole thing had to run inside existing cloud credits, with no
open-ended API budget.

**Decisions, stacked:**
- **Dedupe by image before any call** — multiple ledger rows often point to the
  same receipt; one call per unique image.
- **Schema-resilient response cache** (see #5).
- **Second-opinion model via a subscription agent** — no metered per-call cost
  for the consensus re-reads.
- **Drop the arithmetic voter** once the re-extraction it depended on was no
  longer worth its API cost. Numeric fields fall back to model-agreement → sheet.

**Result.** The entire consensus build completed in **fewer than ~30 metered API
calls.**

**Why it matters.** "Make it cheap" is usually framed as ops hygiene. Here it
shaped the architecture: dedupe, caching, and the choice of which model runs
where were all cost decisions first.

> **Note on honesty:** I deliberately do *not* publish a dollar figure. The
> cost-tracking ledger had a key-mismatch logging bug, so the exact spend wasn't
> reliably recorded — the *call counts* are exact, so that's what I report.

---

## 7. Consensus, not override: four sources, surface disagreement

**Context.** Two flawed sources existed — the model and the human-entered sheet
— plus an earlier partial human review. Trusting any one blindly was wrong.

**Decision.** On the doubtful subset, reconcile **four** sources (original model,
a second independent model, the human sheet, the prior human review) with
field-specific rules. The hard rule: **where the second model disagrees with a
human, keep the human value but flag it for re-check** — never silently override
a person.

**Why.** This is what let the system catch errors on *both* sides — an
impossible human-typed year, a model that dropped a digit on a total — without
generating a wall of "the machine disagrees with you" noise that reviewers would
learn to ignore. Resolution rules are field-specific: dates anchor on the sheet
unless both models agree it's wrong; numeric LCA fields prefer model-agreement,
then the sheet; names use fuzzy matching so spelling variants aren't "conflicts."

**Trade-off.** More moving parts than "model decides." But the deliverable is an
*audit*, and an audit that overrules the human silently is worse than useless.

---

## 8. Capture quality dominates → don't spend the second model on printed docs

**Context.** The batch was a mix of handwritten field receipts and clean printed
PDFs.

**Decision.** Send only the **handwritten** doubtful receipts to the second
model. Printed invoices are GPT-trusted (printed text reconciles reliably) and
only get an arithmetic sanity check.

**Why.** The bottleneck is capture quality, not model IQ. Printed text is already
near-perfect; spending a second model pass on it buys nothing. Concentrate the
expensive second opinion where the ambiguity actually is.

**Trade-off.** Assumes printed = reliable; mitigated by still sanity-checking
totals on printed rows.

---

## 9. Duplicates: flag, never auto-drop

**Context.** The same receipt can appear multiple times; and duplicate-book
(booklet) invoices legitimately **reuse the same number** across different dates.

**Decision.** Detect duplicates with a union-find over three independent signals
— identical image bytes (SHA-256), invoice-number-plus-date, and content
(buyer + date + total). **Flag** every group; only *suggest* dropping a row when
the match is corroborated (same image bytes or a matching total). A bare
invoice+date match is flagged but never dropped.

**Why.** Auto-deleting "duplicates" on a booklet-number collision would silently
destroy real, distinct transactions. The conservative default — flag, suggest,
let a human confirm — respects that the data is someone's accounting record.

**Trade-off.** Leaves some manual confirmation on the table. Correct for
irreversible operations on real financial data.

> **Principle:** for irreversible actions on real data, default to *flag and
> suggest*, not *act*. The cost of a missed duplicate is a review; the cost of a
> wrongly-deleted record is unrecoverable.

---

## 10. Config-driven domain rules, not hard-coded branches

**Context.** Unit aliases, currency names, seller-name canonicalization, invoice
prefixes — all region/domain specific.

**Decision.** Push them into YAML. The Python is region-agnostic; a new
region/document type is a config file, not a code change.

**Why.** Keeps domain churn out of the logic and makes the same pipeline
reusable. The normalization functions (fuzzy name match, unit canonicalization,
invoice-prefix stripping) read their rules from config.

**Trade-off.** A layer of indirection. Pays off the second time you reuse it.
