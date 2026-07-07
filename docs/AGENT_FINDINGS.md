# Agent Findings — Measuring What Agency Buys

The written companion to the live **Agent Experiment** section of the demo,
and the sequel to [EVAL_FINDINGS.md](./EVAL_FINDINGS.md). The eval said "stop
tuning the prompt"; this experiment asks whether a *real agent* — a tool loop,
not a fixed pipeline — is the better lever.

> **Public-safe.** All figures are real measured results, **rounded and
> directional** per this repo's anonymization policy. Trace walkthroughs and
> every example value are **synthetic** (the GreenField / AgriChem universe
> used throughout the demo). No real receipts, client names, prices, images,
> traces, or internal prompts.

---

## 0. The question, asked properly

"Agents beat pipelines" is a claim you can measure instead of retweet. Setup:

- **Benchmark**: ~30 receipts where the production workflow provably got a
  priority field wrong, per the human-verified ground truth from the eval
  work. An adversarial hard-case set — *not* representative production
  accuracy. Two scoring strata (single-line-item receipts scored per field;
  multi-item receipts scored against consolidated receipt-level verdicts),
  reported separately and combined.
- **Three variants**, so any gain is attributable:

| Variant | Model | Prompt | Calls |
|---|---|---|---|
| Production workflow (cached) | stronger vision model | tuned rulebook | 1 |
| Single-shot control | agent's model | field schema only | 1, forced answer |
| **Agent** | same as control | generic investigation strategy + 7 tools | ≤10-step loop |

Workflow-vs-agent is confounded (different model *and* prompt) — it's context.
**Control-vs-agent is the controlled comparison**: identical model, so the
delta is what the tool loop buys.

The agent is a hand-rolled loop (~200 lines, no framework): the model chooses
each next action — zoom into a region, enhance faded ink, look up domain
conventions, check qty × price against the total — until it either submits or
**escalates to a human**, per field, with a stated reason. A forced
`record_draft` first step captures the unaided reading, so draft-vs-final
measures exactly what investigation changed. Every run emits a replayable
offline trace. Whole experiment: **under $2 of API spend**.

---

## 1. The loop is real: +6–14 points over the identical model

On every contested field, the agent beat the same model answering single-shot
(rounded): delivery_date 34%→46%, buyer 34%→46%, quantity 38%→52%, units
33%→39%, seller 54%→57%. It also *broke fewer* previously-correct fields than
the control. Notably, on quantity — small handwritten numbers, exactly what
zooming should fix — the agent nearly closed the entire gap to the
stronger-model workflow (52% vs 53%).

> **Talking point:** without the single-shot control, all of this would have
> been attributable to model choice, prompt phrasing, or luck. One cheap extra
> run made the "agency helps" claim falsifiable — and it survived.

## 2. The ceiling is real: ~6% recovery on verified failures

On the ~34 priority fields the workflow provably missed, the agent — with
every tool at its disposal — recovered **2** (and 0 in the precise
single-line-item stratum). 25 stayed wrong; 7 were escalated to a human.

The draft→final deltas expose the mechanism. Of the fields the agent *changed*
after investigating: **9 moved toward the truth, 18 moved to a different wrong
answer, 0 moved away.** The traces show repeated zoom/enhance rounds
"confirming" a wrong reading. The agent changes its mind — but it cannot read
what it cannot read. Orchestration is not perception.

## 3. The agent's real value: calibrated refusal

One in three receipts ended in `escalate_to_human` — per-field partials (it
declines only what it can't defend), with an explicit reason. That caught 7
would-be confident errors, the exact failure mode the eval work identified as
most expensive. Honestly measured: by a deterministic proxy label, about half
of its refusals were over-cautious — some other variant could read those
fields. Escalation precision ~50%, reported, not hidden.

## 4. The verdict is a routing decision

- **As a fixer: no.** ~6% recovery at ~5× the per-receipt cost.
- **As a triage layer: not yet.** Its escalation signal competes with the
  calibrated confidence scores the workflow already produces for free
  (ECE ≈ 0.05, see EVAL_FINDINGS) — a bar this experiment did not clear.
- **Next experiment the harness points to:** the same loop on a stronger
  vision model, where the +14 points would stack on a higher base.

> **Talking point:** the most useful outcome was a disciplined negative
> result. "I built an agent" is a claim; "I measured when an agent is worth
> routing to, and the answer today is: not for this" is judgment.

---

## Caveats (read before quoting)

- Small n (~30 receipts / ~230 scoreable fields / ~34 missed fields). Rates
  are directional, with wide intervals.
- Workflow-vs-agent is confounded by model and prompt; only control-vs-agent
  is controlled.
- The tolerant comparator misses some abbreviation variants (e.g.
  "Ltd"/"Limited"), inflating raw breakage counts for *both* same-model
  variants; corrected figures are used here.
- Multi-item receipts are scored against consolidated receipt-level verdicts
  (coarser); both same-model variants bear this equally.
- Run-to-run variance exists even at temperature 0 — one receipt flipped
  between escalate and (wrong) submit across runs after an unrelated prompt
  change.

## Roadmap (deliberately not built)

- Same harness, stronger vision model in the loop.
- Comparator alias fix + re-score.
- Active learning: escalations → human corrections → few-shot exemplars →
  measured improvement per review batch.
- Head-to-head triage: agent escalations vs confidence threshold at matched
  review budgets.
