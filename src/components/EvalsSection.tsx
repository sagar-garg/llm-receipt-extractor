import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  Gauge,
  GitCompare,
  Scale,
  ScrollText,
  SlidersHorizontal,
  TrendingDown,
} from "lucide-react";

// All figures are real measured results from the reviewed batch, ROUNDED and
// directional per this repo's public-safe policy. Example rows are synthetic.
const headline: { value: string; label: string; tone: string }[] = [
  { value: "~91%", label: "model accuracy on the full reviewed set (not a smoke sample)", tone: "text-cyan-100" },
  { value: "~40%", label: "of the trusted hand-typed sheet was WRONG vs the verified value", tone: "text-amber-200" },
  { value: "~2.6%", label: "confident-and-wrong rate at confidence ≥ 0.8 — measured, not asserted", tone: "text-rose-200" },
  { value: "0.05", label: "expected calibration error (ECE) — confidence means what it says", tone: "text-emerald-200" },
];

// model vs legacy sheet, rounded. final_product / seller / currency omitted:
// the first is a known comparison artifact, the others are trivially constant.
const perField: { field: string; model: number; sheet: number; priority?: boolean }[] = [
  { field: "invoice_number", model: 97, sheet: 95 },
  { field: "delivery_date", model: 98, sheet: 67, priority: true },
  { field: "buyer", model: 95, sheet: 51 },
  { field: "units", model: 90, sheet: 77, priority: true },
  { field: "quantity", model: 88, sheet: 43, priority: true },
  { field: "total_price", model: 92, sheet: 34, priority: true },
];

// faithful (rounded) reliability bins: mean confidence -> empirical accuracy
const calib: { c: number; a: number }[] = [
  { c: 0.0, a: 0.85 },
  { c: 0.7, a: 0.81 },
  { c: 0.8, a: 0.93 },
  { c: 0.97, a: 0.98 },
];

// ILLUSTRATIVE triage distribution. No real per-item confidence distribution is
// published, so the per-bin COUNTS (mass) are synthetic — like the demo's
// receipts. The shape is anchored to the real measured points: at conf >= 0.8
// the confident-and-wrong rate works out to ~2.6%, matching the eval.
const triageBins: { conf: number; mass: number; acc: number }[] = [
  { conf: 0.95, mass: 0.45, acc: 0.99 },
  { conf: 0.85, mass: 0.30, acc: 0.95 },
  { conf: 0.75, mass: 0.12, acc: 0.88 },
  { conf: 0.55, mass: 0.08, acc: 0.75 },
  { conf: 0.30, mass: 0.05, acc: 0.55 },
];

const plateau = [
  { label: "v0.5", acc: 92.7 },
  { label: "v0.6a", acc: 92.7 },
  { label: "v0.6b", acc: 92.0 },
];

const syntheticCatches: { tone: "human" | "model" | "hard"; field: string; model: string; sheet: string; truth: string }[] = [
  { tone: "human", field: "total_price", model: "48,000", sheet: "54,000", truth: "48,000" },
  { tone: "human", field: "buyer", model: "GreenField Supplies", sheet: "Greenfield Supply Co", truth: "GreenField Supplies" },
  { tone: "model", field: "delivery_date", model: "2025-03-14", sheet: "2025-08-14", truth: "2025-08-14" },
  { tone: "model", field: "total_price", model: "300", sheet: "12,000", truth: "12,000" },
  { tone: "hard", field: "final_product", model: "Liquid Additive", sheet: "Granules + Bio", truth: "Slow-Release Topper" },
];

const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/30">
    <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
  </div>
);

function CalibrationCurve() {
  const S = 220;
  const pad = 30;
  const X = (v: number) => pad + v * (S - 2 * pad);
  const Y = (v: number) => S - pad - v * (S - 2 * pad);
  const line = calib.map((p) => `${X(p.c).toFixed(1)},${Y(p.a).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="w-full max-w-[260px]">
      <rect x={pad} y={pad} width={S - 2 * pad} height={S - 2 * pad} fill="#0b1220" stroke="#22304d" />
      <line x1={X(0)} y1={Y(0)} x2={X(1)} y2={Y(1)} stroke="#475569" strokeDasharray="4 4" />
      <polyline points={line} fill="none" stroke="#22d3ee" strokeWidth={2} />
      {calib.map((p) => (
        <circle key={p.c} cx={X(p.c)} cy={Y(p.a)} r={4} fill="#22d3ee" fillOpacity={0.7} stroke="#22d3ee" />
      ))}
      <text x={X(0.5)} y={S - 8} textAnchor="middle" fill="#64748b" fontSize="10">self-reported confidence</text>
      <text x={12} y={Y(0.5)} transform={`rotate(-90 12 ${Y(0.5)})`} textAnchor="middle" fill="#64748b" fontSize="10">empirical accuracy</text>
      <text x={X(0.58)} y={Y(0.32)} fill="#64748b" fontSize="9">ideal = diagonal</text>
    </svg>
  );
}

function PlateauSpark() {
  const W = 240;
  const H = 96;
  const pad = 18;
  const lo = 90;
  const hi = 94;
  const X = (i: number) => pad + (i / (plateau.length - 1)) * (W - 2 * pad);
  const Y = (v: number) => H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad);
  const line = plateau.map((p, i) => `${X(i).toFixed(1)},${Y(p.acc).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-[280px]">
      <polyline points={line} fill="none" stroke="#22d3ee" strokeWidth={2} />
      {plateau.map((p, i) => (
        <g key={p.label}>
          <circle cx={X(i)} cy={Y(p.acc)} r={3.5} fill="#22d3ee" />
          <text x={X(i)} y={H - 4} textAnchor="middle" fill="#94a3b8" fontSize="10">{p.label}</text>
          <text x={X(i)} y={Y(p.acc) - 8} textAnchor="middle" fill="#cbd5e1" fontSize="9">{p.acc}%</text>
        </g>
      ))}
    </svg>
  );
}

const catchMeta = {
  human: { label: "caught the sheet", cls: "text-emerald-300" },
  model: { label: "caught the model", cls: "text-amber-300" },
  hard: { label: "both wrong", cls: "text-rose-300" },
} as const;

const Tile = ({ value, label, tone, highlight }: { value: string; label: string; tone: string; highlight?: boolean }) => (
  <div className={`rounded-lg border p-3 text-center ${highlight ? "border-rose-300/40 bg-rose-300/[0.08]" : "border-white/10 bg-black/20"}`}>
    <div className={`text-2xl font-bold ${tone}`}>{value}</div>
    <p className="mt-1 text-[11px] leading-4 text-white/55">{label}</p>
  </div>
);

function TriageSlider() {
  const [t, setT] = useState(0.8);
  const accepted = triageBins.filter((b) => b.conf >= t);
  const acceptMass = accepted.reduce((s, b) => s + b.mass, 0);
  const acceptErr = accepted.reduce((s, b) => s + b.mass * (1 - b.acc), 0);
  const autoAccept = Math.round(acceptMass * 100);
  const confWrong = acceptMass > 0 ? (acceptErr / acceptMass) * 100 : 0;
  const atMeasured = Math.abs(t - 0.8) < 0.006;
  return (
    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
      <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <SlidersHorizontal className="h-5 w-5 text-cyan-200" /> Make the triage tradeoff playable
      </h3>
      <p className="mb-5 max-w-3xl text-sm leading-6 text-white/55">
        A calibrated confidence score turns one number — the auto-accept threshold — into a real lever. Drag it: raise
        the bar and fewer wrong values slip through, but more correct ones get sent to a human. This is the decision
        the calibration curve exists to inform.
      </p>
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm text-white/60">auto-accept threshold</span>
            <span className="font-mono text-lg text-cyan-100">{t.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={0.97}
            step={0.01}
            value={t}
            onChange={(e) => setT(parseFloat(e.target.value))}
            className="w-full accent-cyan-400"
            aria-label="auto-accept confidence threshold"
          />
          <div className="mt-1 flex justify-between text-[10px] text-white/35">
            <span>accept more (riskier)</span>
            <span>accept less (safer)</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Tile value={`${autoAccept}%`} label="auto-accepted" tone="text-cyan-100" />
          <Tile value={`${100 - autoAccept}%`} label="routed to a human" tone="text-amber-200" />
          <Tile
            value={`${confWrong.toFixed(1)}%`}
            label={atMeasured ? "confident-wrong — measured @0.80" : "confident-wrong (of accepted)"}
            tone="text-rose-200"
            highlight={atMeasured}
          />
        </div>
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-md border border-amber-300/20 bg-amber-300/[0.05] p-3 text-xs leading-5 text-white/55">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-300" />
        <span>
          Illustrative. The shape is anchored to the real measured points — at the 0.80 threshold the confident-wrong
          rate is the actual <strong className="text-white/80">~2.6%</strong> from the eval — but the per-bin counts are
          synthetic, like this demo's receipts. It shows the <em>tradeoff</em>, not a published distribution.
        </span>
      </p>
    </div>
  );
}

const EvalsSection = () => (
  <section id="evals" className="mt-16">
    <div className="mb-2 flex items-center gap-3">
      <Gauge className="h-6 w-6 text-cyan-200" />
      <h2 className="text-2xl font-bold">Evals — Measuring Trust, Not Vibes</h2>
    </div>
    <p className="mb-6 max-w-3xl leading-7 text-white/72">
      Once the reviewed batch became a benchmark, every claim got measured against it. No headline number is
      asserted — each one below is computed against the human-verified set (rounded, public-safe). The point of the
      harness wasn't to look good; it was to find where the system — and I — should <strong className="text-white">stop</strong>.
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

    {/* the denoising lesson — why the first accuracy number was a lie */}
    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
      <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <Eraser className="h-5 w-5 text-cyan-200" /> Why the first accuracy number was a lie
      </h3>
      <p className="mb-4 max-w-3xl text-sm leading-6 text-white/55">
        Naively scoring "model correct = reviewer marked it correct" put{" "}
        <span className="font-mono text-white/80">invoice_number</span> accuracy at{" "}
        <strong className="text-rose-200">~43%</strong>. That was wrong. About half the reviewer "fixes" were no-op
        rewrites — the model wrote <span className="font-mono text-white/80">INV31061</span>, the reviewer retyped{" "}
        <span className="font-mono text-white/80">INV031061</span> (a leading zero a tolerant comparator treats as
        identical). Counting every keystroke as a model error turned data-entry behavior into fake model failures.
      </p>
      <div className="grid items-center gap-5 sm:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-white/60">scored by reviewer <em>status</em></span>
              <span className="font-mono text-rose-200">~43%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/30">
              <div className="h-full rounded-full bg-rose-400/70" style={{ width: "43%" }} />
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-white/60">truth resolved by <em>value</em></span>
              <span className="font-mono text-emerald-300">~97%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/30">
              <div className="h-full rounded-full bg-emerald-400/70" style={{ width: "97%" }} />
            </div>
          </div>
          <p className="text-xs leading-5 text-white/45">
            Overall accuracy moved <strong className="text-white/70">~78% → ~91%</strong> the same way — by fixing the{" "}
            <em>scorer</em>, not the model.
          </p>
        </div>
        <div className="rounded-md border border-cyan-300/20 bg-cyan-300/[0.06] p-3 text-sm leading-6 text-white/75">
          The bug wasn't the model — it was the ground-truth resolution conflating human behavior with model error.
          Cleaning that <em>is</em> most of what eval engineering is.
        </div>
      </div>
    </div>

    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {/* per-field: model vs sheet */}
      <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-1 text-lg font-semibold">Per-field: model vs the legacy sheet</h3>
        <p className="mb-4 text-sm leading-6 text-white/55">
          On the money fields that drive the downstream math (★ priority), the hand-typed sheet — the thing everyone
          trusted — was the least reliable input.
        </p>
        <div className="space-y-3">
          {perField.map((f) => (
            <div key={f.field}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-mono text-white/80">{f.field}{f.priority ? " ★" : ""}</span>
                <span className="text-white/45">
                  <span className="text-cyan-200">{f.model}%</span> · <span className="text-amber-200">{f.sheet}%</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Bar pct={f.model} color="bg-cyan-300" />
                <Bar pct={f.sheet} color="bg-amber-300" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-4 text-xs text-white/50">
          <span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-cyan-300" />model</span>
          <span><span className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-amber-300" />legacy sheet</span>
        </div>
      </div>

      {/* calibration */}
      <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
          <Scale className="h-5 w-5 text-cyan-200" /> Confidence calibration
        </h3>
        <p className="mb-3 text-sm leading-6 text-white/55">
          A confidence score is only useful if it's calibrated. ECE ≈ 0.05. The curve skews slightly <em>under</em>-confident —
          partly by design: the fan-out cap deliberately deflates confidence on multi-item receipts to force a review.
        </p>
        <div className="flex justify-center">
          <CalibrationCurve />
        </div>
        <p className="mt-2 text-center text-xs text-white/45">
          measured reliability — that's what lets a threshold safely auto-accept
        </p>
      </div>
    </div>

    {/* interactive: the triage tradeoff the calibration curve informs */}
    <TriageSlider />

    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {/* plateau */}
      <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
          <TrendingDown className="h-5 w-5 text-cyan-200" /> The prompt plateau, proven
        </h3>
        <p className="mb-3 text-sm leading-6 text-white/55">
          Three prompt versions scored on the <em>same</em> receipts. Net change across the iterations:
          <strong className="text-white"> −0.7 pts</strong>, and the last edit <strong className="text-white">fixed 4 fields, broke 5</strong>.
          Empirical proof that more prompt rules had stopped buying accuracy — the signal to change levers, not write rule #12.
        </p>
        <div className="flex justify-center">
          <PlateauSpark />
        </div>
      </div>

      {/* judge insight */}
      <div className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
          <GitCompare className="h-5 w-5 text-cyan-200" /> LLM-as-judge — measured before believed
        </h3>
        <p className="mb-3 text-sm leading-6 text-white/55">
          Before trusting a second-model judge, I measured the bar it had to clear. On resolvable disagreements,
          <strong className="text-white"> "just trust the model" is right ~99%</strong> of the time — the sheet loses even where they
          disagree. So an arbiter-judge adds almost nothing here.
        </p>
        <div className="rounded-md border border-cyan-300/20 bg-cyan-300/[0.06] p-3 text-sm leading-6 text-white/75">
          The judge's only real value is the hard residual — receipts where <em>both</em> sources fail. There, a stronger
          independent model re-reading the image recovered only <strong className="text-cyan-100">~8%</strong>. The honest call:
          route those to a human, don't spend tokens on a fancier model.
        </div>
      </div>
    </div>

    {/* synthetic disagreement examples */}
    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
      <h3 className="mb-3 text-lg font-semibold">What the disagreements look like <span className="text-sm font-normal text-white/45">(synthetic, representative)</span></h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-white/40">
              <th className="py-2 pr-4 font-semibold">Outcome</th>
              <th className="py-2 pr-4 font-semibold">Field</th>
              <th className="py-2 pr-4 font-semibold">Model</th>
              <th className="py-2 pr-4 font-semibold">Legacy sheet</th>
              <th className="py-2 font-semibold">Verified truth</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[13px]">
            {syntheticCatches.map((c, i) => (
              <tr key={i} className="border-t border-white/8">
                <td className={`py-2 pr-4 font-sans text-xs ${catchMeta[c.tone].cls}`}>{catchMeta[c.tone].label}</td>
                <td className="py-2 pr-4 text-white/70">{c.field}</td>
                <td className="py-2 pr-4 text-white/70">{c.model}</td>
                <td className="py-2 pr-4 text-white/70">{c.sheet}</td>
                <td className="py-2 text-emerald-300/90">{c.truth}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* the closing insight */}
    <div className="mt-4 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.05] p-6">
      <div className="flex items-start gap-3">
        <ScrollText className="mt-0.5 h-5 w-5 flex-shrink-0 text-cyan-200" />
        <div>
          <p className="font-semibold text-white">The most valuable thing the eval did was tell me where to stop.</p>
          <ul className="mt-2 space-y-1.5 text-sm leading-6 text-white/70">
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-emerald-300" />Stop tuning the prompt — the plateau is real and measured.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-emerald-300" />Stop trusting status-based accuracy — reviewer keystrokes faked a 50-point error.</li>
            <li className="flex gap-2"><CheckCircle2 className="mt-1 h-4 w-4 flex-shrink-0 text-emerald-300" />Stop spending tokens on illegible receipts — route them to a human instead.</li>
          </ul>
          <p className="mt-3 flex items-center gap-2 text-sm text-white/55">
            <AlertTriangle className="h-4 w-4 text-amber-300" />
            A measurement system that only ever says “do more” isn't calibrated. This one says “do less, here.”
          </p>
        </div>
      </div>
    </div>
  </section>
);

export default EvalsSection;
