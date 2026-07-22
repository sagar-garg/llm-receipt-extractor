# Portfolio showcase assets

Source assets for the project page
**"Vision-LLM Document Extraction with a Consensus QA Layer"**
(site slug: `azure-openai-document-processing`).

These are **portable, re-styleable building blocks** — markdown, JSON, and
Mermaid — meant to be dropped into a website build and themed there. No styling,
no framework assumptions. Pick what you use.

## What's here

| Asset | File | Use it for |
|---|---|---|
| **Case study** | `case-study.md` | The main page body. Front-matter block at top (title/summary/stack/role) is ready for a CMS. |
| **Engineering decisions** | `engineering-decisions.md` | A deeper "how I think" section; 10 decision records. Strong for technical readers / interviews. |
| **Tech stack** | `tech-stack.md` | A stack section with one-line rationale per choice. |
| **FAQ** | `faq.md` | An expandable Q&A block; pre-empts the sharp interviewer questions. |
| **Metrics (data)** | `metrics.json` | Render stat cards / number callouts programmatically. |
| **Metrics (readable)** | `metrics.md` | The same numbers as tables, if you'd rather hand-place them. |
| **Diagrams** | `diagrams/*.mmd` | 5 Mermaid architecture diagrams (source only — theme/render on build). |
| **Code snippets** | `snippets/*.md` | 7 annotated excerpts of the interesting techniques. |
| **Examples** | `examples/*.md` | Two concrete, synthetic illustrations: a consensus catch and a provenance-workbook row. |

## Suggested page layout

A two-audience structure that works for both recruiters and developers:

1. **Hook + stat cards** — first lines of `case-study.md` + `metrics.json`.
2. **The story** — Problem → Why it's hard → Approach → Results
   (`case-study.md`).
3. **Architecture** — embed `diagrams/01-pipeline.mmd` and
   `diagrams/04-consensus-qa.mmd`.
4. **Depth toggle** ("for engineers") — `engineering-decisions.md` +
   `snippets/` + the remaining diagrams.
5. **Proof** — `examples/consensus-catch.md` (the most persuasive single asset for
   a non-technical reader).
6. **FAQ** — `faq.md` as an accordion.
7. **Stack footer** — `tech-stack.md`.

## Ground rules these assets follow

- **Fully anonymized.** No client/company/region/commodity names; identifying
  constants stripped from code. Example values are synthetic and labeled.
- **No receipt data.** Nothing here references real images, file paths, or PII.
- **Honest numbers.** Every figure traces to the project's design docs. No final
  accuracy % is claimed (there was no trusted ground truth on pass 1) and no
  dollar cost is published (the cost ledger had a logging bug) — both are
  explained rather than faked, which reads as *more* credible to a technical
  reviewer. See `faq.md`.

## Lightly editable knobs

- The case-study front-matter (`title`, `summary`, `stack`, `role`, `status`) is
  the obvious place to tweak tone/length for your site.
- `metrics.json` is the single source for any number you render as a card; change
  it once and re-derive.
- Diagrams carry `%%` intent comments and theme class-defs you can strip — see
  `diagrams/README.md`.
