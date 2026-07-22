# FAQ — the questions a reviewer will actually ask

Written to pre-empt the sharp questions an interviewer or a fellow engineer
would raise. Honest answers, including the limitations.

### What was the final accuracy?

There's no single honest number, and claiming one would be a red flag. The
existing human-entered spreadsheet was the thing being *verified*, not a trusted
label set — so there was nothing to score against on the first pass. What I *can*
report: a stratified smoke set showed field-level accuracy improving from a
**~57% legacy baseline to ~89%** before plateauing, and the consensus layer
produced **~90 genuine catches** of real errors. The reviewed output is now
being promoted to a benchmark so future model/prompt changes *can* be scored.

### If you can't measure accuracy, how do you know it works?

By making **uncertainty legible** and verifying where it matters. Multi-item
receipts (the unreliable cases) are force-flagged for human review; the consensus
layer surfaces every source disagreement; and a human adjudicated the 153-row
re-check queue. "Works" here means *no confident-wrong value reaches the
accounting sheet*, not *the model is always right*.

### Why two models instead of one good one?

Because a second pass from the *same* model mostly reproduces the same mistakes
— same architecture, same blind spots. An **independent** model gives genuinely
different errors, so agreement between them is real signal and disagreement is
worth a human's time. The second model also ran at no metered cost (subscription
agent), so the marginal price of the second opinion was ~zero.

### Doesn't a second model just create more noise to reconcile?

It would, if you treated every disagreement as a conflict. Two things prevent
that: (1) **field-specific fuzzy matching** — spelling variants, unit aliases
("bags" vs "50 kg bags"), and currency synonyms don't count as disagreements;
(2) the **keep-human-but-flag** rule means a model-vs-human disagreement becomes
a *re-check suggestion*, not an override. On the first chunk this cut false flags
from 26 down to 11 — and all 11 were genuine.

### Why not fine-tune a model on the receipts?

No trusted labels to fine-tune on (same root problem as accuracy), the batch is a
one-off (~500 receipts, not a recurring stream), and it had to run on existing
credits. Fine-tuning would have been more expensive, slower to iterate, and no
more correct than prompt + preprocessing + consensus. If this became a recurring
pipeline with a growing labeled set, fine-tuning a small model would be the right
next step.

### How did you keep cost down?

Four stacked levers: dedupe by image before any call (many ledger rows point to
one receipt), an on-disk response cache keyed by image+prompt+model, running the
second model via a subscription agent, and dropping the arithmetic-voter
re-extraction once it stopped earning its API cost. The entire consensus build
ran in **fewer than ~30 metered calls**. (I don't publish a dollar figure — the
cost ledger had a logging bug, so I report exact call counts instead of an
unreliable estimate.)

### What about hallucination?

Three guardrails. The prompt bounds plausible values (e.g. a date's year must
fall in the real data range; blurry → drop confidence, don't invent). The
confidence cap routes structurally-uncertain receipts to humans. And the
consensus layer means a hallucination has to survive *two independent models plus
the sheet* to slip through. The honest residual risk is a hallucination both
models share — which is why a calibrated-confidence OCR service is on the
roadmap as a third voter.

### Why Excel as the deliverable?

The client works in spreadsheets and the output is an *audit artifact*, not a
database feed. The workbook shows, per field, every source's value, which source
won, and which agree — so a non-technical reviewer can judge trust at a glance.
Meeting users in their existing tool beats forcing a new one.

### What would you change with more time?

Add a calibrated-confidence document-OCR service as a third voter on the hardest
handwriting; promote the reviewed output to a regression benchmark; and generalize
the (already config-driven) domain rules to new document types without code
changes. See the end of `case-study.md`.

### What's the single most important idea here?

Designing for **legible uncertainty** instead of a headline accuracy number. The
system's job isn't to be right every time — it's to know when it isn't, and put a
human exactly there. Everything else (the confidence cap, the consensus layer,
the flag-don't-override rule, flag-don't-delete on duplicates) follows from that.
