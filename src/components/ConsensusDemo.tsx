import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  ReceiptText,
} from "lucide-react";
import { scenarios } from "../fixtures";
import type { Outcome } from "../types";

const outcomeMeta: Record<Outcome, { label: string; tone: string; icon: typeof CheckCircle2 }> = {
  "auto-accept": {
    label: "Auto-accepted — no human needed",
    tone: "border-emerald-300/30 bg-emerald-300/10 text-emerald-100",
    icon: CheckCircle2,
  },
  "caught-human": {
    label: "Caught — the human sheet was wrong",
    tone: "border-rose-300/30 bg-rose-300/10 text-rose-100",
    icon: AlertTriangle,
  },
  "caught-model": {
    label: "Caught — the model was wrong",
    tone: "border-rose-300/30 bg-rose-300/10 text-rose-100",
    icon: AlertTriangle,
  },
  "forced-review": {
    label: "Forced to human review",
    tone: "border-amber-300/30 bg-amber-300/10 text-amber-100",
    icon: AlertTriangle,
  },
};

function confidenceTone(c: number) {
  if (c >= 0.8) return "bg-emerald-300/12 text-emerald-200 border-emerald-300/25";
  if (c >= 0.6) return "bg-amber-300/12 text-amber-200 border-amber-300/25";
  return "bg-rose-300/12 text-rose-200 border-rose-300/25";
}

function agreementTone(agree: boolean) {
  return agree
    ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-100"
    : "border-rose-300/30 bg-rose-300/10 text-rose-100";
}

const ConsensusDemo = () => {
  const [active, setActive] = useState(0);
  const [reveal, setReveal] = useState(false);
  const scenario = scenarios[active];
  const outcome = outcomeMeta[scenario.outcome];
  const isCatch = scenario.outcome !== "auto-accept";

  const select = (i: number) => {
    setActive(i);
    setReveal(false);
  };

  return (
    <section className="mt-16">
      <h2 className="mb-2 text-2xl font-bold">Try It — Watch Consensus Catch It</h2>
      <p className="mb-6 max-w-3xl leading-7 text-white/72">
        Pick a receipt. The same sources reconcile each field, and the system decides whether a human is
        needed. Everything here is a synthetic illustration — no live model calls.
      </p>

      {/* Scenario picker */}
      <div className="mb-5 flex flex-wrap gap-2">
        {scenarios.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => select(i)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              i === active
                ? "border-cyan-300/50 bg-cyan-300/15 text-cyan-100"
                : "border-white/12 bg-white/[0.04] text-white/65 hover:border-white/25 hover:text-white/85"
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={scenario.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]"
        >
          {/* Left: synthetic receipt + extracted fields */}
          <div className="space-y-4">
            <div
              className={`overflow-hidden rounded-lg border shadow-xl ${
                scenario.style === "printed"
                  ? "border-white/15 bg-white text-slate-900"
                  : "border-amber-200/20 bg-[#f4ecd8] text-stone-800"
              }`}
            >
              <div className="flex items-center justify-between border-b border-black/10 px-5 py-3">
                <span className={`flex items-center gap-2 text-sm font-semibold ${scenario.style === "printed" ? "" : "italic"}`}>
                  <ReceiptText className="h-4 w-4" />
                  {scenario.receipt.vendor}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-black/45">
                  {scenario.style === "printed" ? "Printed" : "Handwritten"}
                </span>
              </div>
              <div className={`px-5 py-4 ${scenario.style === "printed" ? "font-mono text-sm" : "font-serif italic text-[15px]"}`}>
                <div className="mb-3 space-y-0.5 text-black/55">
                  {scenario.receipt.meta.map((m) => (
                    <div key={m}>{m}</div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {scenario.receipt.lines.map((l) => (
                    <div key={l.desc} className="flex justify-between gap-4 border-b border-dashed border-black/10 pb-1.5">
                      <span>{l.desc}</span>
                      <span className="whitespace-nowrap text-black/60">{l.qty}</span>
                      <span className="whitespace-nowrap font-semibold">{l.amount}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex justify-between border-t border-black/20 pt-2 font-semibold">
                  <span>Total</span>
                  <span>{scenario.receipt.total}</span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-slate-950 p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
                GPT extraction · per-field confidence
              </p>
              <div className="space-y-2">
                {scenario.fields.map((f) => (
                  <div key={f.field} className="flex items-center justify-between gap-3">
                    <span className="font-mono text-sm text-cyan-100">{f.field}</span>
                    <span className="ml-auto font-mono text-sm text-white/75">{f.value}</span>
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${confidenceTone(f.confidence)}`}>
                      {f.confidence.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: consensus resolution */}
          <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
            <p className="leading-7 text-white/72">{scenario.blurb}</p>

            <p className="mb-2 mt-5 text-xs uppercase tracking-[0.2em] text-white/45">
              Reconciling: <span className="font-mono text-white/65">{scenario.focusField}</span>
            </p>
            <div className="space-y-2">
              {scenario.sources.map((src) => (
                <div
                  key={src.label}
                  className={`flex items-center justify-between rounded-md border px-4 py-3 ${agreementTone(src.agree)}`}
                >
                  <span className="flex items-center gap-2 text-sm text-white/80">
                    <src.icon className="h-4 w-4 opacity-80" />
                    {src.label}
                  </span>
                  <span className="font-mono text-sm">{src.value}</span>
                </div>
              ))}
            </div>

            <div className={`mt-4 flex items-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium ${outcome.tone}`}>
              <outcome.icon className="h-4 w-4" />
              {outcome.label}
            </div>

            {isCatch ? (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setReveal((r) => !r)}
                  className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.04] px-3 py-2 text-sm text-white/80 transition-colors hover:border-cyan-300/30 hover:text-white"
                >
                  {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {reveal ? "Hide the single-model outcome" : "What would a single model have shipped?"}
                </button>
                <AnimatePresence initial={false}>
                  {reveal && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 space-y-3">
                        <div className="rounded-md border border-rose-300/25 bg-rose-300/8 p-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-rose-200/80">Single source ships</p>
                          <p className="mt-1 text-sm leading-6 text-white/75">{scenario.singleModelShips}</p>
                        </div>
                        <div className="rounded-md border border-emerald-300/25 bg-emerald-300/8 p-3">
                          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200/80">Consensus does</p>
                          <p className="mt-1 text-sm leading-6 text-white/75">{scenario.consensusResult}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-white/60">{scenario.consensusResult}</p>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <p className="mt-4 text-xs text-white/40">
        Illustrative — synthetic receipts and representative values, not live inference. The real batch ran once,
        offline; this replays the kind of decisions the system made.
      </p>
    </section>
  );
};

export default ConsensusDemo;
