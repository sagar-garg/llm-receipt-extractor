# What the provenance workbook looks like

> **Synthetic illustration.** A representative row in the final Excel deliverable.
> Values are invented for the example; the column structure is real.

The deliverable isn't just "the answer." For every extracted field it records
each source's value, **which source the final came from**, and **which sources
agree** — so a reviewer judges *trust*, not just reads a number.

## One line item, every column for the `total_price` field

| Column | Value | Meaning |
|---|---|---|
| `total_price` | **`113500`** | the FINAL value (what to use) |
| `total_price\|src` | `resolved_models` | where the final came from |
| `total_price\|gpt` | `13500` | Model A's reading (here: dropped a digit) |
| `total_price\|sonnet` | `113500` | Model B's reading |
| `total_price\|csv` | `113500` | the human-entered sheet |
| `total_price\|human` | `113500` | the prior human review |
| `total_price\|decision` | *(blank)* | no re-check override needed |
| `total_price\|agreeswith` | `S+C+H` | final matches Sonnet + CSV + Human |
| `total_price\|gpt=sonnet` | `NO` | the two models disagreed → worth a look |

A reviewer scanning this row sees instantly: the final is corroborated by three
sources, only Model A dissented, and no human had to intervene.

## How a reviewer uses the workbook (real filters)

| Goal | Filter |
|---|---|
| Work the re-check queue | `needs_recheck = TRUE` |
| Find model disagreement | `…\|gpt=sonnet = NO` |
| Find pure human-typed values (no source backs them) | `…\|agreeswith` is blank |
| Get the dedup'd, LCA-ready set | `keep_for_lca = TRUE` |
| Triage trust of any value | read `…\|src` + `…\|agreeswith` (more letters = more corroboration) |

## The `agreeswith` code

Letters name the sources that match the FINAL value:

- **G** = Model A · **S** = Model B · **C** = human sheet · **H** = prior human
  review · **D** = your re-check decision
- e.g. `S+C+D` = the final matches Model B, the sheet, and your decision
- **blank** = the final matches *no* source (a pure human entry — inspect it)

## The workbook's three tabs

- **`items`** — one row per line item; the nine-column provenance block above,
  for each field.
- **`receipts`** — one row per receipt; shared fields plus per-line fields rolled
  up, with reconciliation totals (`total_price_sum` vs each source's total).
- **`summary`** — counts: status breakdown, per-field final-source breakdown,
  duplicate stats.

> **The point:** the output is an *audit artifact*, not a black-box answer. Anyone
> — including a non-technical reviewer — can see how much to trust each number
> and exactly where a human looked.
