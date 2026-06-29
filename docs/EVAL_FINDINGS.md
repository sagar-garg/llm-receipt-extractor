# Eval Findings — Measuring Trust, Not Vibes

The written companion to the live **Evals** section of the demo. Once the
human-reviewed batch became a benchmark, every claim got measured against it.

> **Public-safe.** All figures are real measured results from the reviewed batch,
> **rounded and directional** per this repo's anonymization policy. Example rows
> are **synthetic** (the GreenField / AgriChem universe used throughout the demo).
> No real receipts, client names, prices, or internal prompts.

---

## 0. The setup

~500 messy sales receipts (handwritten + printed) were extracted by a vision LLM
and, separately, hand-typed into a spreadsheet by a person. **Neither source is
trusted** — the spreadsheet is the thing being *verified*, not a label set. A
reviewer adjudicated the disagreements, and that adjudicated set is the ground
truth every number below is computed against.

---

## 1. The denoising lesson — reviewer keystrokes faked model errors

Naively scoring "model correct = reviewer marked it correct" gave
`invoice_number` accuracy of **~43%**. That was a lie. About half of the
reviewer "fixes" were *no-op rewrites* — e.g. the model wrote `INV31061`, the
reviewer retyped `INV031061` (a leading zero a tolerant comparator treats as
identical). Counting every "fix" as a model error turned data-entry behavior
into fake model failures.

**The fix:** resolve truth by *value*, not status — a "fix" that tolerantly
equals the model value means the model was right. Invoice accuracy went
**~43% → ~97%**; overall **~78% → ~91%**.

> **Talking point:** The first accuracy number was wrong, and the tell was that
> it disagreed with the domain. The bug wasn't the model — it was the
> ground-truth resolution conflating human behavior with model error. Cleaning
> that *is* most of what eval engineering is.

---

## 2. Accuracy is a full-set number, not a smoke sample

| Metric | Value |
|---|---|
| Model accuracy, all fields | **~91%** (full reviewed set) |
| Model accuracy, priority fields (qty, units, date, price) | **~92%** |

Not a 20-row smoke set — the full reviewed batch, with a denominator and a
per-field breakdown behind it.

---

## 3. The human sheet was wrong ~40% — the reason the project exists

Scoring the legacy hand-typed sheet against the verified truth:

| Field | Model | Legacy sheet |
|---|---|---|
| total_price | ~92% | **~34%** |
| quantity | ~88% | **~43%** |
| delivery_date | ~98% | ~67% |
| buyer | ~95% | ~51% |

On the fields that drive the downstream math (price, quantity), the trusted
sheet matched the verified value only ~1 in 3. Synthetic-but-representative:
model `48,000` / sheet `54,000` (a digit typo); a customer name the model read
correctly that the sheet garbled. (Some of the price gap is multi-item
aggregation, not pure typos — hence *flag for a human*, never silently overrule.)

> **Talking point:** The headline insight isn't model accuracy — it's that the
> source everyone trusted was the least reliable input. That reframes the problem
> from "extract better" to "make uncertainty legible."

---

## 4. Calibration + a measured hallucination rate

- **ECE ≈ 0.05** — mildly miscalibrated, skewing slightly **under**-confident.
  Partly by design: the fan-out confidence cap deliberately deflates confidence
  on multi-item receipts so correct items still get routed to review.
- **Hallucination (confident-and-wrong): ~2.6%** at confidence ≥ 0.8. A number
  computed against labels at a stated threshold — not an asserted "<5%".

> **Talking point:** A confidence score is only useful if it's calibrated. With
> ECE and the confident-wrong rate measured, a triage threshold is a defensible
> decision, not a vibe.

---

## 5. The prompt plateau — knowing when to stop tuning (proven)

Three prompt versions scored on the **same** receipts:

| v1 | v2 | v3 |
|---|---|---|
| ~92.7% | ~92.7% | ~92.0% |

Net change across the iterations: **−0.7 pts**, and the last edit **fixed 4
fields, broke 5**. Each change traded one failure mode for another.

> **Talking point:** Empirical proof of the plateau — on identical receipts the
> versions are indistinguishable and changes net out to noise. That's the data
> that justified stopping prompt-tuning and changing levers (image quality, a
> stronger model, a confidence cap), instead of writing rule #12.

---

## 6. LLM-as-judge — measured before believed

The consensus idea is to add a second model to adjudicate disagreements. Before
trusting it, I measured the **bar it had to clear**: on resolvable
disagreements, *"just trust the model"* is right **~99%** of the time — the
hand-typed sheet loses even where the two disagree.

**Implication:** an *arbiter* judge (model-vs-sheet) adds almost nothing here.
The judge's only real value is the hard residual — receipts where *both* sources
fail. There, a stronger independent model re-reading the image recovered only
**~8%**. The honest call: route those to a human; don't spend tokens on a
fancier model.

> **Talking point (senior signal):** I built the judge, evaluated it against a
> trivial baseline, and the baseline won — so the judge belongs only on the hard
> residual, as a value-producer. Knowing when *not* to deploy the fancy thing is
> the point.

---

## Summary scoreboard

| Question a recruiter will probe | Honest, measured answer |
|---|---|
| Accuracy? | ~91% full set / ~92% priority fields (not a smoke sample) |
| Hallucination rate? | ~2.6% confident-wrong @conf≥0.8, measured against labels |
| Calibrated? | ECE ≈ 0.05, reliability curve rendered |
| Why a second model? | Baseline ~99% says arbitration is pointless; the judge only helps on the hard ~19% — and there recovers ~8%. So: human-in-the-loop, not auto-judge |
| Did prompt-tuning work? | Plateaued: −0.7 pts over the iterations, fixed 4 / broke 5 |
| Biggest insight? | The trusted human sheet was the *least* reliable input (~40% wrong) |

---

*The most valuable thing the eval did was tell me where to **stop** — stop tuning
the prompt, stop trusting status-based accuracy, stop spending tokens on
illegible receipts. A measurement system that only ever says "do more" isn't
calibrated.*
