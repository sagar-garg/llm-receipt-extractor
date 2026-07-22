# Prompt: merge showcase assets into this site

Paste the following into a Claude Code session in this repo
(`llm-receipt-extractor`), then delete this file once merged.

---

`docs/showcase-assets/` contains 24 portfolio source assets (case study,
engineering decisions, FAQ, tech stack, metrics, 5 Mermaid diagrams, 7 code
snippets, 2 worked examples) written for this exact project — the vision-LLM
receipt pipeline with the consensus QA layer. They were authored in the private
work repo and are already fully anonymized (no client/company/region names, no
real receipt data, synthetic examples only). Merge them into this site:

1. Read `docs/showcase-assets/README.md` first — it defines each asset's
   intended role and a suggested two-audience page layout (recruiter hook →
   story → architecture → engineer depth-toggle → proof example → FAQ → stack).
2. Reconcile before rendering: this repo's `src/fixtures.ts`, `README.md`, and
   `docs/EVAL_FINDINGS.md` / `docs/AGENT_FINDINGS.md` are NEWER than these
   assets and include eval-harness and V10-agent results the assets predate.
   Where numbers or claims conflict, the findings docs win; update
   `showcase-assets/metrics.json` to match rather than shipping two versions of
   the truth. Flag any conflict you can't resolve instead of guessing.
3. Keep the assets' honesty rules: no final accuracy % (no trusted ground truth
   on pass 1) and no dollar cost (cost-ledger logging bug) — both are explained,
   not faked. Don't "improve" them into concrete claims.
4. Integrate into the existing React/Tailwind app (`src/App.tsx`,
   `src/components/`): metrics.json → stat cards; case-study.md → main
   narrative; diagrams (Mermaid source) → rendered architecture section;
   engineering-decisions + snippets → collapsible "for engineers" depth
   section; faq.md → accordion; examples/consensus-catch.md → the proof
   section near the top. Match the site's existing tone and styling — these
   assets are deliberately unstyled building blocks.
5. Nothing here should name TAKACHAR, Safi, regions, or commodities; if you
   spot a stray identifying detail while merging, strip it and note it.

Plan first and show me the integration plan before editing.
