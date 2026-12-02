import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Code2,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  GitCompare,
  Github,
  HelpCircle,
  Layers,
  Scale,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
} from "lucide-react";
import ConsensusDemo from "./components/ConsensusDemo";
import EvalsSection from "./components/EvalsSection";
import AgentSection from "./components/AgentSection";
import ProductionSection from "./components/ProductionSection";

const REPO_URL = "https://github.com/sagar-garg/llm-receipt-extractor";
const PORTFOLIO_URL = "https://sagargarg.meterhead.in";

const headlineStats: [string, string][] = [
  ["Nearly 500", "handwritten and printed sales receipts reconstructed into structured data"],
  ["~800", "line items extracted — one row per product, with over half the receipts listing several"],
  ["~90", "real errors the second-opinion model caught — on both the machine and the human-entered sheet"],
  ["~150", "receipts auto-routed to a focused human re-check queue instead of a 500-row manual slog"],
];

const productLessons = [
  "The real problem was verification, not extraction. Both the model output and the human-typed spreadsheet could be wrong, so trusting either one blindly was the actual bug.",
  "Prompt tuning plateaued near 90% on a smoke set — each new rule fixed one failure and reopened another. The next real gains came from cleaner inputs and a second opinion, not a longer prompt.",
  "An independent second model (Claude-class) re-read only the doubtful receipts. Agreement between two independent models is real signal; disagreement is worth a human's minute.",
  "The system never silently overrules a person. A model-vs-human disagreement keeps the human value but flags it for re-check, so it catches human errors without crying wolf.",
];

const pipelineSteps = [
  {
    label: "CSV + receipt images",
    detail: "Existing spreadsheet values are comparison points, not assumed truth.",
    icon: FileText,
  },
  {
    label: "Dedupe + cache",
    detail: "One model call per unique image; raw responses cached so reruns cost nothing.",
    icon: Database,
  },
  {
    label: "Preprocess",
    detail: "Sniff true file type, render PDFs, autocrop, and sharpen faded ink to stabilize vision input.",
    icon: ScanLine,
  },
  {
    label: "GPT extraction",
    detail: "Strict function-calling returns value, raw value, confidence, and reasoning — one call per line item.",
    icon: Sparkles,
  },
  {
    label: "Validate + triage",
    detail: "Deterministic normalization; multi-item receipts get confidence capped to force a review.",
    icon: ShieldCheck,
  },
  {
    label: "Consensus QA",
    detail: "An independent Claude-class model re-reads the doubtful receipts; four sources reconciled per field.",
    icon: GitCompare,
  },
  {
    label: "Human review → workbook",
    detail: "A reviewer resolves only the flagged fields; every value ships with its provenance.",
    icon: FileSpreadsheet,
  },
];

const consensusSources = [
  { label: "Model A — GPT", detail: "Original vision extraction", icon: Sparkles },
  { label: "Model B — Claude-class", detail: "Independent re-read of the same image", icon: Bot },
  { label: "Human sheet", detail: "The legacy hand-typed spreadsheet", icon: FileText },
  { label: "Prior human review", detail: "Earlier manual verdicts", icon: UserCheck },
];

const consensusRules = [
  {
    icon: Scale,
    title: "Keep the human, but flag it",
    body: "When the second model disagrees with a human-entered value, the system keeps the human value and flags it for re-check. It never silently overrides a person — an audit that overrules people quietly is worse than useless.",
  },
  {
    icon: GitCompare,
    title: "Agreement resolves, disagreement escalates",
    body: "If both independent models agree, the field resolves automatically. If they disagree, the system checks the human sheet; if nothing corroborates, the receipt goes to a short human queue.",
  },
  {
    icon: Layers,
    title: "Fuzzy matching kills false alarms",
    body: "Spelling variants, unit aliases (\"bags\" vs \"50 kg bags\"), and currency synonyms are not treated as conflicts — so reviewers see genuine disagreements, not noise they'd learn to ignore.",
  },
];

const catchClasses = [
  "Impossible human-typed year (outside the real data range)",
  "Dropped or transposed digit on a total — an order-of-magnitude error",
  "Invoice-number digit misread",
  "Multi-item collapse — a six-line receipt read as four",
];

const engineeringDecisions = [
  {
    title: "Structured output via strict function-calling",
    context: "Vision models will happily return JSON in a code fence — a parsing minefield of truncation, trailing commas, and \"here is your JSON\" preambles.",
    decision: "Declare one tool, record_line_item, with strict: true. The provider enforces the schema server-side; a malformed \"ditto\" call missing required fields is rejected before it reaches my code.",
    tradeoff: "Slightly more verbose output, but it removes an entire class of bugs and makes every field an object (value, raw_value, confidence, reasoning) — the foundation for calibrated triage.",
  },
  {
    title: "Calibrated uncertainty beats chasing raw accuracy",
    context: "With no trusted labels, the real production risk is a confidently-wrong value auto-accepting into the accounting sheet.",
    decision: "When a receipt fans out to more than one line item, clamp every field's confidence to ≤ 0.5, forcing those rows into manual review.",
    tradeoff: "Some correct multi-item extractions get reviewed unnecessarily — cheap insurance against the expensive, silent failure.",
  },
  {
    title: "Checkpoint discipline: never re-call the LLM for downstream changes",
    context: "LLM calls are the slow, expensive, non-deterministic part; validation and export logic change constantly during development.",
    decision: "Every stage writes JSONL; raw tool calls are cached on disk keyed by image hash + prompt version + model — so I can rebuild the workbook or retune normalization dozens of times at zero API cost.",
    tradeoff: "A little extra plumbing and disk. It paid for itself on day one.",
  },
  {
    title: "Consensus, not override",
    context: "Two flawed sources existed — the model and the human-entered sheet — plus an earlier partial human review. Trusting any one blindly was wrong.",
    decision: "Reconcile four sources per field on the doubtful subset, with field-specific rules. The hard rule: a second-model-vs-human disagreement keeps the human value but flags it for re-check.",
    tradeoff: "More moving parts than \"the model decides\" — but the deliverable is an audit, and that demands surfacing disagreement, not hiding it.",
  },
];

const capSnippet = `# A receipt that fans out to >1 line item is exactly where the model is
# least sure about structure. Cap every field's confidence so the whole
# receipt lands in the human-review bucket instead of auto-accepting.
FANOUT_CONFIDENCE_CAP = 0.5

if len(items) > 1:
    items = [cap_confidence(it, FANOUT_CONFIDENCE_CAP) for it in items]

# The risk I'm guarding against isn't "the model is wrong."
# It's "the model is *confidently* wrong."`;

const toolSnippet = `# One schema-enforced tool. The model calls it once per line item, so a
# four-product receipt returns four tool calls in a single response.
def field(desc):
    return {
        "type": "object",
        "properties": {
            "value":      {"type": ["string", "null"], "description": f"{desc} Normalized."},
            "raw_value":  {"type": ["string", "null"], "description": "What the receipt literally shows."},
            "confidence": {"type": "number", "minimum": 0, "maximum": 1,
                           "description": "Self-reported. Drop below 0.4 for blurry/guessed."},
            "reasoning":  {"type": "string", "description": "One sentence citing what was seen."},
        },
        "required": ["value", "raw_value", "confidence", "reasoning"],
        "additionalProperties": False,
    }

resp = client.chat.completions.create(
    model=deployment,
    messages=messages,
    tools=[RECORD_LINE_ITEM_TOOL],   # strict: true -> schema enforced server-side
    tool_choice="required",          # force a tool call, but allow several
    parallel_tool_calls=True,        # N line items -> N tool calls
    temperature=0,
)`;

const faqs = [
  {
    q: "What was the final accuracy?",
    a: "Early on there was no single honest number — the existing spreadsheet was the thing being verified, not a trusted label set, so there was nothing to score against. That changed once the human-reviewed batch became a benchmark. Measured against it: ~91% model accuracy on the full reviewed set (~92% on the priority fields), with a ~2.6% confident-and-wrong rate at confidence ≥ 0.8 and ECE ≈ 0.05. The sharper finding is what the same benchmark revealed about the trusted hand-typed sheet — it was ~40% wrong overall. The full breakdown is in the Evals section above.",
  },
  {
    q: "Why two models instead of one good one?",
    a: "A second pass from the same model mostly reproduces the same mistakes — same architecture, same blind spots. An independent model gives genuinely different errors, so agreement is real signal and disagreement is worth a human's time. The second model also ran at no metered cost via a subscription agent, so the marginal price of the second opinion was near zero.",
  },
  {
    q: "What about hallucination?",
    a: "Three guardrails. The prompt bounds plausible values (a year must fall in the real data range; blurry → drop confidence, don't invent). The confidence cap routes structurally-uncertain receipts to humans. And the consensus layer means a hallucination has to survive two independent models plus the sheet to slip through. The honest residual risk is a hallucination both models share — which is why a calibrated-confidence OCR service is on the roadmap as a third voter.",
  },
  {
    q: "Why Excel as the deliverable?",
    a: "The client works in spreadsheets, and the output is an audit artifact, not a database feed. The workbook shows, per field, every source's value, which source won, and which agree — so a non-technical reviewer can judge trust at a glance. Meeting users in their existing tool beats forcing a new one.",
  },
  {
    q: "What's the single most important idea here?",
    a: "Designing for legible uncertainty instead of a headline accuracy number. The system's job isn't to be right every time — it's to know when it isn't, and put a human exactly there. Everything else (the confidence cap, the consensus layer, the keep-human-but-flag rule, flag-don't-delete on duplicates) follows from that.",
  },
];

const techStack: [string, string][] = [
  ["GPT (Azure OpenAI) — vision + function calling", "Schema-enforced structured output out of the box; ran on existing cloud credits."],
  ["Independent second model (Claude-class)", "Genuinely different errors make agreement meaningful; ran via a subscription agent at no metered per-call cost."],
  ["Python 3.11 + Pydantic v2", "Typed line-item validation turns \"did the model return the right shape?\" into one line; malformed calls are dropped, not crashed on."],
  ["Pillow + pypdfium2", "Autocrop and a tuned unsharp mask recover faded ink; deterministic 300-DPI PDF rendering instead of shelling out."],
  ["pandas + openpyxl", "The reconciliation is fundamentally a multi-source join; the output meets the client in the spreadsheet they already live in."],
  ["JSONL checkpoints", "Append-only, diffable, resumable — every downstream stage re-runs with zero API cost."],
  ["Standalone HTML + localStorage review tool", "No backend; image and fields side-by-side with keyboard shortcuts; exports verdicts as JSONL."],
];

const FaqAccordion = ({ items }: { items: { q: string; a: string }[] }) => {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="w-full">
      {items.map((faq, i) => {
        const isOpen = open === i;
        return (
          <div key={faq.q} className="border-b border-white/10 last:border-b-0">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-4 py-4 text-left text-base text-white/90 transition-colors hover:text-white"
            >
              <span>{faq.q}</span>
              <ChevronDown className={`h-4 w-4 flex-shrink-0 text-white/50 transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <p className="pb-4 text-sm leading-7 text-white/65">{faq.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};

const App = () => {
  const [showEngineering, setShowEngineering] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#111827] text-white">
      <div className="fixed inset-0 bg-[radial-gradient(#374151_1.5px,transparent_1.5px)] [background-size:18px_18px] opacity-30 pointer-events-none" />
      <div className="relative mx-auto max-w-6xl px-4 py-10 md:px-6">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="mb-4 inline-flex items-center rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm font-medium text-cyan-100">
            Sanitized production-style reconstruction
          </p>
          <h1 className="mb-3 text-4xl font-bold leading-tight tracking-normal md:text-6xl">
            LLM Receipt Extractor
          </h1>
          <p className="mb-6 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200/80">
            GPT · Claude · Human-in-the-Loop
          </p>
          <p className="max-w-4xl text-lg leading-8 text-white/76">
            A vision-LLM pipeline that turns nearly 500 messy handwritten and printed sales receipts into
            audit-ready structured data. The hard part wasn't extraction — it was{" "}
            <strong className="text-white">trust</strong>: both the model and the human-typed spreadsheet could be
            wrong. So a second, independent model re-reads the doubtful receipts and a human adjudicates only where
            the sources disagree.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-cyan-300/40 hover:bg-white/10"
            >
              <Github className="h-4 w-4" />
              View source
            </a>
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-transparent px-4 py-2.5 text-sm font-medium text-white/85 transition-colors hover:border-white/30 hover:text-white"
            >
              <ExternalLink className="h-4 w-4" />
              Full portfolio
            </a>
          </div>
        </motion.section>

        {/* Interactive consensus demo — the hook, right at the top */}
        <ConsensusDemo />

        {/* Stat cards */}
        <section className="mt-16 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {headlineStats.map(([value, label]) => (
            <div key={label} className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
              <h2 className="mb-2 text-3xl font-bold text-cyan-100">{value}</h2>
              <p className="leading-7 text-white/70">{label}</p>
            </div>
          ))}
        </section>

        {/* What actually mattered */}
        <section className="mt-16 grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
            <h2 className="mb-4 text-2xl font-bold">What Actually Mattered</h2>
            <p className="mb-5 leading-7 text-white/72">
              There was no trusted ground truth — the human sheet was the thing being verified, not a label set. So
              the system wins by making its uncertainty legible and putting a human exactly where one is needed, not
              by claiming perfect extraction.
            </p>
            <div className="space-y-4">
              {productLessons.map((lesson) => (
                <div key={lesson} className="flex gap-3">
                  <CheckCircle2 className="mt-1 h-5 w-5 flex-shrink-0 text-emerald-300" />
                  <p className="leading-7 text-white/72">{lesson}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-slate-950 p-6">
            <h2 className="mb-4 flex items-center gap-3 text-2xl font-bold">
              <ClipboardCheck className="h-6 w-6 text-cyan-200" />
              The accuracy plateau
            </h2>
            <div className="space-y-3">
              {[
                ["Legacy baseline", "~57%", "prior single-pass extraction on a smoke set", "neutral"],
                ["After 5 prompt iterations", "Nearly 90%", "plateaued — each new rule reopened another failure", "neutral"],
                ["The decision", "Change levers", "stop tuning the prompt; fix image quality, change the model, accept the ceiling, ship a confidence cap", "accent"],
              ].map(([stage, value, detail, tone]) => (
                <div
                  key={stage as string}
                  className={`rounded-lg border p-4 ${
                    tone === "accent" ? "border-cyan-300/30 bg-cyan-300/8" : "border-white/10 bg-white/[0.055]"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium text-white/85">{stage}</p>
                    <p className={`font-mono text-sm ${tone === "accent" ? "text-cyan-100" : "text-white/70"}`}>{value}</p>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-white/55">{detail}</p>
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm leading-6 text-white/55">
              Recognizing a plateau and changing levers — instead of bolting a 12th rule onto a brittle prompt — is
              the actual engineering call.
            </p>
          </div>
        </section>

        {/* Pipeline */}
        <section className="mt-16">
          <div className="mb-6 flex items-center gap-3">
            <Workflow className="h-6 w-6 text-cyan-200" />
            <h2 className="text-2xl font-bold">Processing Pipeline</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {pipelineSteps.map((step, index) => (
              <div key={step.label} className="rounded-lg border border-white/10 bg-slate-900/80 p-4">
                <div className="mb-4 flex items-center justify-between">
                  <step.icon className="h-5 w-5 text-cyan-200" />
                  <span className="text-xs text-white/40">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <p className="mb-2 text-sm font-semibold leading-6 text-white/85">{step.label}</p>
                <p className="text-xs leading-5 text-white/55">{step.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Consensus QA layer — the differentiator */}
        <section className="mt-16">
          <div className="mb-2 flex items-center gap-3">
            <GitCompare className="h-6 w-6 text-cyan-200" />
            <h2 className="text-2xl font-bold">The Consensus QA Layer</h2>
          </div>
          <p className="mb-6 max-w-3xl leading-7 text-white/72">
            The interesting part. On the doubtful subset — multi-item receipts, model-vs-sheet conflicts, and
            human-flagged rows — four independent sources are reconciled per field. It caught errors on{" "}
            <strong className="text-white">both</strong> sides without flooding reviewers with false alarms.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {consensusSources.map((src) => (
              <div key={src.label} className="rounded-lg border border-white/10 bg-white/[0.055] p-5">
                <src.icon className="mb-3 h-5 w-5 text-cyan-200" />
                <p className="font-semibold text-white/88">{src.label}</p>
                <p className="mt-1 text-sm leading-6 text-white/55">{src.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {consensusRules.map((rule) => (
              <div key={rule.title} className="rounded-lg border border-white/10 bg-slate-900/80 p-5">
                <rule.icon className="mb-3 h-5 w-5 text-cyan-200" />
                <p className="mb-2 font-semibold text-white/88">{rule.title}</p>
                <p className="text-sm leading-6 text-white/62">{rule.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-white/50">
              Real error classes it surfaced
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {catchClasses.map((c) => (
                <div key={c} className="flex gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-300" />
                  <p className="text-sm leading-6 text-white/72">{c}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Evals — measured results from the reviewed batch */}
        <EvalsSection />

        {/* Agent experiment — what agency buys, measured */}
        <AgentSection />

        {/* chapter 2 — productionizing and handover */}
        <ProductionSection />

        {/* For engineers (collapsible) */}
        <section className="mt-16">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
            <div className="flex items-center gap-3">
              <Code2 className="h-6 w-6 text-cyan-200" />
              <div>
                <h2 className="text-2xl font-bold">For Engineers</h2>
                <p className="text-sm text-white/55">The judgment calls and the two snippets worth reading.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowEngineering((s) => !s)}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-transparent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              {showEngineering ? "Hide depth" : "Show depth"}
              <ChevronDown className={`h-4 w-4 transition-transform ${showEngineering ? "rotate-180" : ""}`} />
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showEngineering && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-4">
                  <div className="grid gap-4 lg:grid-cols-2">
                    {engineeringDecisions.map((d) => (
                      <div key={d.title} className="rounded-lg border border-white/10 bg-slate-900/80 p-6">
                        <h3 className="mb-3 text-lg font-semibold text-white/90">{d.title}</h3>
                        <dl className="space-y-2 text-sm leading-6">
                          <div>
                            <dt className="inline font-semibold text-cyan-200">Context. </dt>
                            <dd className="inline text-white/65">{d.context}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold text-cyan-200">Decision. </dt>
                            <dd className="inline text-white/65">{d.decision}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold text-cyan-200">Trade-off. </dt>
                            <dd className="inline text-white/65">{d.tradeoff}</dd>
                          </div>
                        </dl>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border border-white/10 bg-slate-950 p-6">
                      <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                        <ShieldCheck className="h-5 w-5 text-cyan-200" />
                        The multi-item confidence cap
                      </h3>
                      <pre className="overflow-auto rounded-md border border-white/10 bg-black/50 p-4 text-xs leading-6 text-cyan-50">
                        {capSnippet}
                      </pre>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-slate-950 p-6">
                      <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                        <Sparkles className="h-5 w-5 text-cyan-200" />
                        Strict tool + parallel fan-out
                      </h3>
                      <pre className="overflow-auto rounded-md border border-white/10 bg-black/50 p-4 text-xs leading-6 text-cyan-50">
                        {toolSnippet}
                      </pre>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* FAQ */}
        <section className="mt-16 grid gap-6 lg:grid-cols-[0.78fr_1.22fr]">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <HelpCircle className="h-6 w-6 text-cyan-200" />
              <h2 className="text-2xl font-bold">FAQ</h2>
            </div>
            <p className="leading-7 text-white/60">
              The sharp questions an interviewer or fellow engineer would actually ask — answered honestly,
              limitations included.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.055] px-6">
            <FaqAccordion items={faqs} />
          </div>
        </section>

        {/* Tech stack */}
        <section className="mt-16">
          <div className="mb-6 flex items-center gap-3">
            <Layers className="h-6 w-6 text-cyan-200" />
            <h2 className="text-2xl font-bold">Tech Stack</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {techStack.map(([tool, why]) => (
              <div key={tool} className="rounded-lg border border-white/10 bg-white/[0.055] p-5">
                <p className="font-semibold text-cyan-100">{tool}</p>
                <p className="mt-1 text-sm leading-6 text-white/62">{why}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Source & demo */}
        <section className="mt-16 rounded-lg border border-white/10 bg-white/[0.055] p-6">
          <h2 className="mb-4 text-2xl font-bold">Source &amp; Demo</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-white/10 bg-slate-950/70 p-4">
              <div className="flex items-center gap-3">
                <ClipboardCheck className="h-5 w-5 text-cyan-200" />
                <p className="font-medium text-white">Live demo</p>
              </div>
              <p className="mt-2 text-sm leading-6 text-white/65">
                You're looking at it. The interactive scenarios above run entirely in the browser — synthetic
                fixtures, zero API credentials, no live inference.
              </p>
            </div>

            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="group rounded-lg border border-white/10 bg-slate-950/70 p-4 transition-colors hover:border-cyan-300/40"
            >
              <div className="flex items-center gap-3">
                <Github className="h-5 w-5 text-cyan-200" />
                <p className="font-medium text-white">Source code</p>
                <ExternalLink className="ml-auto h-4 w-4 text-white/40 transition-colors group-hover:text-cyan-200" />
              </div>
              <p className="mt-2 text-sm leading-6 text-white/65">
                This repo — a sanitized React reconstruction built from synthetic fixtures and project learnings.
                No private code, prompts, or credentials.
              </p>
            </a>

            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noreferrer"
              className="group rounded-lg border border-white/10 bg-slate-950/70 p-4 transition-colors hover:border-cyan-300/40"
            >
              <div className="flex items-center gap-3">
                <Code2 className="h-5 w-5 text-cyan-200" />
                <p className="font-medium text-white">Full portfolio</p>
                <ExternalLink className="ml-auto h-4 w-4 text-white/40 transition-colors group-hover:text-cyan-200" />
              </div>
              <p className="mt-2 text-sm leading-6 text-white/65">
                The wider case study and the rest of my AI, data, and climate work.
              </p>
            </a>
          </div>
          <p className="mt-5 text-xs leading-6 text-white/40">
            Public-safe framing: synthetic receipts, rounded figures, and no client names, internal prompts,
            proprietary URLs, or real documents.
          </p>
        </section>

        <footer className="mt-16 border-t border-white/10 pt-6 text-sm text-white/45">
          Sagar Garg · Illustrative reconstruction · synthetic data only
        </footer>
      </div>
    </div>
  );
};

export default App;
