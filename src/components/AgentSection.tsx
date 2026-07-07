import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Route,
  ScrollText,
  Send,
  UserCheck,
  Wand2,
  XCircle,
  ZoomIn,
} from "lucide-react";

// All figures are real measured results from the agent experiment, ROUNDED and
// directional per this repo's public-safe policy. Trace walkthroughs and every
// example value are synthetic (the GreenField / AgriChem universe).
const headline: { value: string; label: string; tone: string }[] = [
  { value: "+6–14", label: "points over the SAME model single-shot, on every contested field — the tool loop is real", tone: "text-cyan-100" },
  { value: "~6%", label: "of the workflow's verified misses actually recovered — agency didn't rescue the perception ceiling", tone: "text-rose-200" },
  { value: "1 in 3", label: "receipts honestly escalated to a human instead of becoming a confident wrong answer", tone: "text-emerald-200" },
  { value: "~5×", label: "cost per receipt vs single-shot (~$0.05 vs ~$0.01) — the price of investigation", tone: "text-amber-200" },
];

// three-variant per-field accuracy, rounded. workflow = stronger model + tuned
// prompt (confounded); control vs agent is the clean same-model comparison.
const perField: { field: string; workflow: number; control: number; agent: number; priority?: boolean }[] = [
  { field: "delivery_date", workflow: 90, control: 34, agent: 46, priority: true },
  { field: "buyer", workflow: 90, control: 34, agent: 46 },
  { field: "quantity", workflow: 53, control: 38, agent: 52, priority: true },
  { field: "units", workflow: 60, control: 33, agent: 39, priority: true },
  { field: "seller", workflow: 100, control: 54, agent: 57 },
];

const loopSteps = [
  { icon: ClipboardList, label: "record_draft", note: "forced first-pass reading — the baseline" },
  { icon: ZoomIn, label: "zoom_region", note: "crop + upscale the suspect area" },
  { icon: Wand2, label: "enhance_image", note: "contrast / binarize faded ink" },
  { icon: Calculator, label: "check_arithmetic", note: "qty × price ≟ total, deterministically" },
] as const;

type TraceStep = {
  tool: string;
  icon: typeof ZoomIn;
  why: string;
  view: string;
  blur?: boolean;
  tone?: "good" | "bad" | "neutral";
};

// SYNTHETIC walkthroughs — representative of real trace shapes, invented values.
const traces: {
  id: string;
  title: string;
  verdict: { ok: boolean; text: string };
  steps: TraceStep[];
}[] = [
  {
    id: "recovery",
    title: "When the loop works — a recovery",
    verdict: { ok: true, text: "Submitted 1,500 kg — matches the verified value. Draft → final delta shows exactly what the zoom bought." },
    steps: [
      { tool: "record_draft", icon: ClipboardList, why: "quantity is smudged at full-page scale — recording it at low confidence", view: "quantity: 1,300? · conf 0.35", blur: true, tone: "neutral" },
      { tool: "zoom_region", icon: ZoomIn, why: "zooming into the line-item table before committing to the smudged digit", view: "crop reads: 1,500 kg", tone: "good" },
      { tool: "check_arithmetic", icon: Calculator, why: "sanity-checking 1,500 × 32 against the stated total", view: "1,500 × 32 = 48,000 ✓ consistent", tone: "good" },
      { tool: "submit_extraction", icon: Send, why: "every field now defensible from evidence actually looked at", view: "quantity: 1,500 · conf 0.9", tone: "good" },
    ],
  },
  {
    id: "ceiling",
    title: "When it doesn't — the perception ceiling",
    verdict: { ok: false, text: "Submitted the same wrong reading the workflow made. Three investigation rounds 'confirmed' it — no amount of orchestration re-reads illegible ink." },
    steps: [
      { tool: "record_draft", icon: ClipboardList, why: "handwritten quantity is ambiguous — could be 3,500 or something else", view: "quantity: 3,500? · conf 0.55", blur: true, tone: "neutral" },
      { tool: "zoom_region", icon: ZoomIn, why: "zooming into the quantity cell to resolve the ambiguous digits", view: "crop still reads: 3,500", blur: true, tone: "neutral" },
      { tool: "enhance_image", icon: Wand2, why: "binarizing the faded ink for one more attempt", view: "enhanced… still reads: 3,500", blur: true, tone: "neutral" },
      { tool: "submit_extraction", icon: Send, why: "reading is stable across zoom and enhancement — submitting", view: "quantity: 3,500 · verified truth: 6,000 ✗", tone: "bad" },
    ],
  },
];

const outcomeSplit = [
  { label: "recovered", n: 2, cls: "bg-emerald-400/80", txt: "text-emerald-300" },
  { label: "still wrong", n: 25, cls: "bg-rose-400/70", txt: "text-rose-300" },
  { label: "escalated to a human", n: 7, cls: "bg-amber-300/80", txt: "text-amber-300" },
];

const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/30">
    <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
  </div>
);

function TraceStepper() {
  const [traceIdx, setTraceIdx] = useState(0);
  const [step, setStep] = useState(0);
  const trace = traces[traceIdx];
  const done = step >= trace.steps.length - 1;
  const current = trace.steps[step];
  const toneCls =
    current.tone === "good" ? "text-emerald-300" : current.tone === "bad" ? "text-rose-300" : "text-white/80";
  return (
    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
      <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <Bot className="h-5 w-5 text-cyan-200" /> Step through an agent trace
      </h3>
      <p className="mb-4 max-w-3xl text-sm leading-6 text-white/55">
        Every run produced a replayable trace: draft, each tool call with its stated <em>why</em>, and the terminal
        decision. These two walkthroughs are synthetic but mirror real trace shapes — one from each side of the verdict.
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        {traces.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTraceIdx(i); setStep(0); }}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
              i === traceIdx ? "border-cyan-300/50 bg-cyan-300/10 text-cyan-100" : "border-white/15 text-white/60 hover:bg-white/10"
            }`}
          >
            {t.title}
          </button>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-2">
          {trace.steps.map((s, i) => {
            const Icon = s.icon;
            const active = i === step;
            const past = i < step;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                className={`flex w-full items-center gap-3 rounded-md border p-2.5 text-left transition-colors ${
                  active ? "border-cyan-300/40 bg-cyan-300/[0.08]" : past ? "border-white/10 bg-white/[0.03]" : "border-white/10 bg-black/20 opacity-60"
                }`}
              >
                <Icon className={`h-4 w-4 flex-shrink-0 ${active ? "text-cyan-200" : "text-white/40"}`} />
                <div className="min-w-0">
                  <div className={`font-mono text-xs ${active ? "text-cyan-100" : "text-white/60"}`}>step {i + 1} · {s.tool}</div>
                  {active && <div className="mt-0.5 text-xs leading-4 text-white/55">“{s.why}”</div>}
                </div>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col justify-between rounded-md border border-white/10 bg-black/30 p-4">
          <div>
            <div className="mb-2 text-[10px] uppercase tracking-wider text-white/35">what the model sees / records</div>
            <div className={`font-mono text-lg leading-8 transition-all ${toneCls} ${current.blur ? "blur-[1.5px]" : ""}`}>
              {current.view}
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="rounded-md border border-white/20 px-3 py-1.5 text-sm text-white/70 transition-colors hover:bg-white/10 disabled:opacity-30"
            >
              back
            </button>
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(trace.steps.length - 1, s + 1))}
              disabled={done}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-300/40 bg-cyan-300/10 px-3 py-1.5 text-sm text-cyan-100 transition-colors hover:bg-cyan-300/20 disabled:opacity-30"
            >
              next step <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
      {done && (
        <div className={`mt-4 flex items-start gap-2 rounded-md border p-3 text-sm leading-6 ${
          trace.verdict.ok ? "border-emerald-300/25 bg-emerald-300/[0.06] text-white/75" : "border-rose-300/25 bg-rose-300/[0.06] text-white/75"
        }`}>
          {trace.verdict.ok
            ? <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-300" />
            : <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-rose-300" />}
          <span>{trace.verdict.text}</span>
        </div>
      )}
      <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-white/45">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-300" />
        Synthetic walkthroughs, like this demo's receipts — real traces (and their crop images) stay private. Shapes,
        tool order, and outcomes mirror the measured runs.
      </p>
    </div>
  );
}

const AgentSection = () => (
  <section id="agent" className="mt-16">
    <div className="mb-2 flex items-center gap-3">
      <Bot className="h-6 w-6 text-cyan-200" />
      <h2 className="text-2xl font-bold">The Agent Experiment — Measuring What Agency Buys</h2>
    </div>
    <p className="mb-6 max-w-3xl leading-7 text-white/72">
      The eval said "stop tuning the prompt." The obvious next question: does a <strong className="text-white">real
      agent</strong> — a tool loop that zooms into handwriting, enhances faded ink, looks up conventions, checks the
      arithmetic, and is allowed to <em>decline to answer</em> — beat the same model answering in one shot? Instead of
      assuming, I ran it on the workflow's <strong className="text-white">verified failure set</strong> with a
      same-model single-shot control, so any gain is attributable to agency — not model strength.
    </p>

    {/* headline stats */}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {headline.map((s) => (
        <div key={s.label} className="rounded-lg border border-white/10 bg-white/[0.055] p-5">
          <div className={`text-3xl font-bold ${s.tone}`}>{s.value}</div>
          <p className="mt-2 text-sm leading-6 text-white/65">{s.label}</p>
        </div>
      ))}
    </div>

    {/* the loop */}
    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
      <h3 className="mb-1 text-lg font-semibold">The loop — hand-rolled, ~200 lines, no framework</h3>
      <p className="mb-4 max-w-3xl text-sm leading-6 text-white/55">
        The model picks its own next action each turn, capped at 10 steps and a hard spend limit. The forced{" "}
        <span className="font-mono text-white/80">record_draft</span> first step is the measurement trick: draft vs
        final shows exactly what investigation changed — without it, "did the zoom help?" is unanswerable.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {loopSteps.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="flex items-center gap-2">
              <div className={`rounded-md border p-3 ${i === 0 ? "border-cyan-300/40 bg-cyan-300/[0.08]" : "border-white/10 bg-black/20"}`}>
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-cyan-200" />
                  <span className="font-mono text-xs text-white/80">{s.label}</span>
                </div>
                <div className="mt-1 text-[10px] leading-4 text-white/45">{s.note}</div>
              </div>
              <ArrowRight className="h-4 w-4 flex-shrink-0 text-white/30" />
            </div>
          );
        })}
        <div className="flex items-center gap-2">
          <div className="rounded-md border border-emerald-300/30 bg-emerald-300/[0.06] p-3">
            <div className="flex items-center gap-2">
              <Send className="h-4 w-4 text-emerald-300" />
              <span className="font-mono text-xs text-white/80">submit_extraction</span>
            </div>
            <div className="mt-1 text-[10px] leading-4 text-white/45">an answer worth standing behind</div>
          </div>
          <span className="text-xs text-white/40">or</span>
          <div className="rounded-md border border-amber-300/30 bg-amber-300/[0.06] p-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-amber-300" />
              <span className="font-mono text-xs text-white/80">escalate_to_human</span>
            </div>
            <div className="mt-1 text-[10px] leading-4 text-white/45">refusal — the one move a pipeline can't make</div>
          </div>
        </div>
      </div>
    </div>

    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {/* three-variant per-field */}
      <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-1 text-lg font-semibold">Three variants, same hard receipts</h3>
        <p className="mb-4 text-sm leading-6 text-white/55">
          The workflow row is a <em>stronger model with a tuned prompt</em> — it's context, not the comparison. The
          controlled result is control vs agent (identical model): the loop wins every contested field. On{" "}
          <span className="font-mono text-white/80">quantity ★</span> — small handwritten numbers, exactly what zooming
          should fix — it nearly closed the whole gap to the stronger model.
        </p>
        <div className="space-y-3">
          {perField.map((f) => (
            <div key={f.field}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-mono text-white/80">{f.field}{f.priority ? " ★" : ""}</span>
                <span className="text-white/45">
                  <span className="text-white/60">{f.workflow}%</span> · <span className="text-rose-200">{f.control}%</span> · <span className="text-cyan-200">{f.agent}%</span>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Bar pct={f.workflow} color="bg-white/40" />
                <Bar pct={f.control} color="bg-rose-300/80" />
                <Bar pct={f.agent} color="bg-cyan-300" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-4 text-xs text-white/50">
          <span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-white/40" />workflow (stronger model)</span>
          <span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-rose-300/80" />single-shot control</span>
          <span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-cyan-300" />agent</span>
        </div>
      </div>

      {/* recovery outcome */}
      <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-1 text-lg font-semibold">…but on the workflow's 34 verified misses</h3>
        <p className="mb-4 text-sm leading-6 text-white/55">
          These fields were selected <em>because</em> the workflow failed them. The agent — with every tool at its
          disposal — recovered two.
        </p>
        <div className="flex h-8 w-full overflow-hidden rounded-md">
          {outcomeSplit.map((o) => (
            <div key={o.label} className={`${o.cls} flex items-center justify-center`} style={{ width: `${(o.n / 34) * 100}%` }}>
              <span className="text-xs font-bold text-black/70">{o.n}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {outcomeSplit.map((o) => (
            <span key={o.label} className={o.txt}>{o.n} {o.label}</span>
          ))}
        </div>
        <p className="mt-4 text-sm leading-6 text-white/55">
          The draft→final deltas show the mechanism: of the fields the agent <em>changed</em> after investigating,{" "}
          <strong className="text-emerald-300">9 moved toward the truth</strong>,{" "}
          <strong className="text-rose-300">18 moved to a different wrong answer</strong>, 0 moved away. The agent
          changes its mind — but it can't read what it can't read.
        </p>
        <div className="mt-3 rounded-md border border-cyan-300/20 bg-cyan-300/[0.06] p-3 text-sm leading-6 text-white/75">
          The real value showed up elsewhere: 1 in 3 receipts <em>escalated</em> — per-field, with a stated reason —
          catching 7 would-be confident errors. Refusal is the one behavior a fixed pipeline cannot express.
          (Honestly measured: ~half of its refusals were over-cautious — another variant could read those fields.)
        </div>
      </div>
    </div>

    {/* interactive trace stepper */}
    <TraceStepper />

    {/* the closing insight */}
    <div className="mt-4 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.05] p-6">
      <div className="flex items-start gap-3">
        <ScrollText className="mt-0.5 h-5 w-5 flex-shrink-0 text-cyan-200" />
        <div>
          <p className="font-semibold text-white">Architecture didn't beat model quality — and measuring that was the point.</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-6 text-white/70">
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-emerald-300" />The tool loop is real: +6–14 points over the identical model single-shot, controlled.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-emerald-300" />The ceiling is real: ~6% recovery on verified failures — orchestration can't re-read illegible ink.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-emerald-300" />So the verdict is a routing decision, not a deployment: don't ship the agent as a fixer; its escalation signal must first beat the calibrated-confidence triage that already exists — at 5× the cost.</li>
          </ul>
          <p className="mt-3 flex items-center gap-2 text-sm text-white/55">
            <Route className="h-4 w-4 text-amber-300" />
            Next experiment the harness points to: the same loop on a stronger vision model — the +14 points would then stack on a higher base.
          </p>
        </div>
      </div>
    </div>
  </section>
);

export default AgentSection;
