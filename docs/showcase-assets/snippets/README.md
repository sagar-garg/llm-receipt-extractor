# Code snippets

Lightly-annotated excerpts of the genuinely interesting techniques — the parts a
developer reading the page will want to see. Each file is prose + one or two
focused code blocks.

| # | File | Technique |
|---|---|---|
| 01 | `01-strict-function-calling-fanout.md` | Schema-enforced structured output; one tool call per line item |
| 02 | `02-fanout-confidence-cap.md` | Clamp confidence on multi-item receipts → forced review |
| 03 | `03-schema-resilient-cache-key.md` | Response cache that survives data-model changes |
| 04 | `04-image-preprocess-pipeline.md` | Magic-byte sniffing, autocrop, tuned sharpen, PDF render |
| 05 | `05-consensus-resolution.md` | Fuzzy field-aware agreement + keep-human-but-flag resolution |
| 06 | `06-duplicate-union-find.md` | Union-find over 3 signals; flag-don't-delete |
| 07 | `07-cost-tracking-dedupe.md` | Dedupe-by-image + a token-accurate, overridable cost ledger |

## A note on the code

These snippets are taken from the real source, then **genericized for
anonymization**:

- Client/company names, the region, and the specific commodity are removed.
- Domain-identifying constants (the real seller name, the invoice-prefix digits,
  the local currency code, branded product names) are replaced with neutral
  placeholders or trimmed from field descriptions.
- A few blocks are lightly condensed (e.g. `...` elides logging or edge-case
  branches) to keep the technique front-and-center.

The **logic and structure are faithful to the implementation** — only
identifying strings and incidental noise were changed.
