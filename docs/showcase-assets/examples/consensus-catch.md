# What a consensus catch looks like

> **Synthetic illustration.** These rows are representative of *real* catches the
> consensus layer produced; the specific values have been changed for
> anonymization. No real receipt data appears here.

The consensus layer caught errors on **both** sides — the model *and* the humans
who'd typed the data. Four classes, each shown as the layer saw it.

## 1. Human-typed impossible value (the sheet was wrong)

A field agent's year was misread when the data was first keyed in — a year far
outside the range the business has operated in.

| Source | `delivery_date` |
|---|---|
| Model A (original) | `2024-06-26` |
| **Model B (re-read)** | **`2024-06-26`** |
| Human sheet | `2018-06-26`  ← impossible |
| Prior human review | `2018-06-26` |

**Verdict:** both models agree on a plausible year; the human value is outside
the valid range. → **flagged `sonnet_vs_human`, routed to re-check**, corrected to
`2024-06-26`. *This is exactly the error class the layer exists to catch.*

## 2. Model dropped a digit (the model was wrong)

The original extraction lost a leading digit on a total — an order-of-magnitude
error that would have badly skewed the downstream math.

| Source | `total_price` |
|---|---|
| Model A (original) | `13500`  ← dropped a digit |
| **Model B (re-read)** | **`113500`** |
| Human sheet | `113500` |

**Verdict:** Model B and the sheet agree; Model A is off by 100,000. →
**`resolved_csv` / `resolved_models`**, final `113500`. A single model would have
shipped the wrong number with high confidence.

## 3. Invoice-number digit misread

| Source | `invoice_number` |
|---|---|
| Model A (original) | `INV-00 6 6` |
| **Model B (re-read)** | **`INV-0006`** |
| Human sheet | `INV-0006` |

**Verdict:** flagged for re-check; the corroborated reading wins. (Note: invoice
matching strips prefixes and leading zeros, so cosmetic differences alone never
trigger a flag — this was a genuine digit difference.)

## 4. Multi-item collapse (structural error)

The original single pass collapsed a six-line receipt; the re-read found all six.

| Signal | Value |
|---|---|
| Model A item count | 4 |
| Model B item count | 6 |
| Σ line totals (A) | 84,000 |
| Σ line totals (B) | 126,000 |

**Verdict:** item-count and total-sum mismatch → receipt **flagged for re-check**.
This is the multi-item failure mode (the hardest case) surfaced *automatically*
instead of slipping through.

---

### Why this is the headline, not an accuracy %

Each catch above is a real error that a single source — model *or* human — would
have let through silently. The value isn't "the model is accurate"; it's that
**disagreement between independent sources is turned into a short, prioritized
human queue**, and the human only looks where it matters.
