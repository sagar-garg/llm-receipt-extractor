import {
  Bot,
  FileStack,
  FlaskConical,
  Layers,
  Ruler,
  Settings2,
  Users,
} from "lucide-react";

// Chapter 2: turning the research pipeline into a tool a team runs.
// Figures are real and ROUNDED per this repo's public-safe policy. Config and
// correction examples are SYNTHETIC (invented site, invented values).
const headline: { value: string; label: string; tone: string }[] = [
  { value: "3 → 1", label: "near-copy pipelines (~80% shared code) merged into one core — a new site is config, not code", tone: "text-cyan-100" },
  { value: "44 → 1", label: "one-off scripts replaced by one command surface of fixed, tested stages", tone: "text-emerald-200" },
  { value: "100%", label: "of ~960 stored model readings reproduced offline after the refactor — checked, not trusted", tone: "text-amber-200" },
  { value: "0", label: "unexplained differences when a full past batch was re-merged through the new code", tone: "text-rose-200" },
];

const decisions: {
  icon: typeof Layers;
  title: string;
  did: string;
  tradeoff: string;
  lesson: string;
}[] = [
  {
    icon: Settings2,
    title: "Config, not code",
    did: "A document type (a sales receipt, a purchase slip) owns the prompt template, field list and schema. A site only fills named text slots — its invoice hints, a worked example, its known quirks. Templates hold no logic: if one site needs an if, it is a new document type, not a branch. A test fails if any template names a site.",
    tradeoff: "The prompt you read is a template, not the text sent. A golden fingerprint of every exact request (prompt, schema, parameters) per type × site × version makes any change to sent text loud.",
    lesson: "When one layout's rule contradicts another's, that is two document types — not two branches in one prompt.",
  },
  {
    icon: Users,
    title: "Onboarding reads how receipts are written; it asks what is true",
    did: "Every answer in a new site's starter file is a placeholder tagged with how it is got. read: drafted by Claude from a few sample receipts, confirmed by a person. ask: facts of the place (rates, standard weights) — asked, never inferred. expires: bounds true for one batch only, like the plausible year range. The loader refuses to run with any placeholder left.",
    tradeoff: "Two kinds of question to explain. Inferring everything would be faster — and five receipts that all say \"25 kg\" would quietly become a site rule.",
    lesson: "Separate what a document shows from what is true about the world. A model can read the first; only a person can vouch for the second.",
  },
  {
    icon: Bot,
    title: "Claude Code is the team's interface",
    did: "Teammates are domain experts, not engineers. They ask in plain words — \"set up a new site\", \"process the new receipts\" — and Claude Code asks what it needs and runs fixed stages: fetch, extract, compare, resolve, review, final, export. The independent second reader became a Claude Code skill: a subagent that re-reads only the contested receipts, never an API call from code.",
    tradeoff: "The stage set is designed up front. The rule that makes it safe: Claude never improvises a stage, because the replay tests guard only fixed code. If the stages can't do a job, that is a missing stage for the maintainer to add.",
    lesson: "When an agent is the operator, the commands are its tools — design them like an API, and forbid one-off scripts.",
  },
  {
    icon: Layers,
    title: "People's answers are data, never edits",
    did: "The model layer records only what is on the receipt (\"bags\"). Human context — standard weights, dropped rows, value fixes — is a separate layer of rules, lookup tables and labelled corrections. The two never share a cell. Each correction says what kind it is (set, confirm, or add a missed line), when, and why. The final export is always generated and refuses to overwrite a hand-edited file, listing each drifted cell instead.",
    tradeoff: "Every fix goes through the tool, not the spreadsheet. A confirm whose underlying reading later changes ships the reviewer's value — reviewers know the context — but is flagged, because it may now point at a different line.",
    lesson: "A guard that turns a silent failure loud is what makes it safe to defer the real fix.",
  },
  {
    icon: FileStack,
    title: "Multi-page PDFs are read as one document",
    did: "Earlier versions read only page 1 of a PDF — which, on one receipt, was the photographed copy while the clean typed invoice sat on page 2. Now up to four pages go in one request, in order, with blank pages dropped by an ink threshold measured on real pages. A PDF that bundles many receipts (one per page) goes to a person.",
    tradeoff: "Tokens grow with pages. Rejected: stitching pages into one image (the resolution cap leaves each page unreadable) and picking one page by a rule (a wrong pick is silent).",
    lesson: "Prefer the option whose failure you would see.",
  },
];

const configSnippet = `# config/templates/sell.yaml — the starter for a new site (synthetic)
pipeline:
  document_type: sell
  version: sell-0.3
prompt:                      # named text slots; the template owns the rest
  site_context:  ASK(read)     # Claude drafts from 3-5 samples, a person confirms
  invoice_hints: ASK(read)
  worked_example: ASK(read)
batch:
  year_range:    ASK(expires)  # true for this batch only
export:
  bag_weight_kg: ASK           # a fact of the place: asked, never inferred

# The loader refuses to run while any ASK is left in place.`;

const correctionsSnippet = `# corrections.csv — people's answers, as data (synthetic)
item_id,  field,         action,  value,             date,       reason
r0412#1,  quantity,      set,     1500,              2026-11-14, zoomed image reads 1,500
r0412#1,  units,         confirm, bags,              2026-11-14, reading checked
r0587#3,  final_product, add,     Liquid Fertiliser, 2026-11-15, second reader saw a 3rd line`;

const ProductionSection = () => (
  <section id="production" className="mt-16">
    <div className="mb-2 flex items-center gap-3">
      <Settings2 className="h-6 w-6 text-cyan-200" />
      <h2 className="text-2xl font-bold">Chapter 2 — From Research Pipeline to a Tool a Team Runs</h2>
    </div>
    <p className="mb-6 max-w-3xl leading-7 text-white/72">
      The extraction worked. The next problem was handover. Three near-copy pipelines had grown up, one per receipt
      type, and every new site meant copying one. The people who would run it next are domain experts, not engineers.
      So the goal changed from <em>accurate</em> to <strong className="text-white">safe for someone else to run</strong>{" "}
      — without changing a single past answer along the way.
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

    {/* how the refactor was proven */}
    <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.055] p-6">
      <h3 className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <Ruler className="h-5 w-5 text-cyan-200" /> Proving the refactor changed nothing
      </h3>
      <p className="mb-4 max-w-3xl text-sm leading-6 text-white/55">
        A refactor of a pipeline that has already shipped answers is only safe if you can show every past answer still
        comes out the same. So the tests came first: each stage is replayed offline from cache and checked against its
        own stored output — readings, merges, exports — and every exact request sent to the model has a golden
        fingerprint. 260+ tests in all.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-cyan-300/20 bg-cyan-300/[0.06] p-4 text-sm leading-6 text-white/75">
          <strong className="text-white">Never change the ruler and the thing measured in one commit.</strong> Code
          moved into the new core first, behind thin wrappers, with the tests untouched. A separate commit then switched
          the tests to the new API — and nothing else. If a run goes red, you know which side broke.
        </div>
        <div className="rounded-md border border-white/10 bg-black/20 p-4 text-sm leading-6 text-white/65">
          <span className="mb-2 flex items-center gap-2 font-semibold text-white/85">
            <FlaskConical className="h-4 w-4 text-emerald-300" /> A switch was trusted only if all three held
          </span>
          <ul className="list-disc space-y-1 pl-5">
            <li>the test count was unchanged;</li>
            <li>every negative control still failed on its known-bad input;</li>
            <li>one deliberate break in the code turned the right test red.</li>
          </ul>
        </div>
      </div>
    </div>

    {/* decision cards */}
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      {decisions.map((d) => (
        <article key={d.title} className="rounded-lg border border-white/10 bg-white/[0.055] p-6">
          <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            <d.icon className="h-5 w-5 flex-shrink-0 text-cyan-200" /> {d.title}
          </h3>
          <p className="mb-3 text-sm leading-6 text-white/70">{d.did}</p>
          <p className="mb-3 text-sm leading-6 text-white/55">
            <span className="font-semibold text-amber-200">Trade-off accepted: </span>
            {d.tradeoff}
          </p>
          <p className="rounded-md border border-emerald-300/20 bg-emerald-300/[0.05] p-3 text-sm leading-6 text-white/75">
            {d.lesson}
          </p>
        </article>
      ))}
    </div>

    {/* synthetic examples */}
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-3 text-lg font-semibold">A new site starts as placeholders</h3>
        <pre className="overflow-x-auto rounded-md bg-black/40 p-4 text-xs leading-5 text-white/75">
          <code>{configSnippet}</code>
        </pre>
      </div>
      <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.055] p-6">
        <h3 className="mb-3 text-lg font-semibold">A person's answer is a dated, labelled row</h3>
        <pre className="overflow-x-auto rounded-md bg-black/40 p-4 text-xs leading-5 text-white/75">
          <code>{correctionsSnippet}</code>
        </pre>
      </div>
    </div>
  </section>
);

export default ProductionSection;
