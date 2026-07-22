# Diagrams

Five [Mermaid](https://mermaid.js.org/) source files. Source-only by request —
no rendered images — so you can theme them to match the site and regenerate on
build.

| File | Shows |
|---|---|
| `01-pipeline.mmd` | End-to-end: four checkpointed stages + human review loop + consensus pass |
| `02-extraction-call.mmd` | One image → N structured line items (preprocess, cache, fan-out, confidence cap) |
| `03-confidence-triage.mmd` | How a receipt is routed: auto-accept vs forced human review |
| `04-consensus-qa.mmd` | Four-source consensus; the keep-human-but-flag rule |
| `05-data-provenance.mmd` | How per-field provenance lands in the final workbook |

## Rendering

These are plain `flowchart` graphs and render in most Mermaid setups.

**In-page (recommended for a site):** load mermaid.js and drop the file contents
into a `<pre class="mermaid">…</pre>` block, or use your framework's Mermaid
component. Theme via Mermaid's `themeVariables` / CSS so they match your design.

**To static SVG/PNG (if you want files):**

```bash
# one-off, no install:
npx -y @mermaid-js/mermaid-cli -i 01-pipeline.mmd -o 01-pipeline.svg

# all of them:
for f in *.mmd; do npx -y @mermaid-js/mermaid-cli -i "$f" -o "${f%.mmd}.svg"; done
```

## Notes

- A few nodes carry inline `%%` comments explaining intent — strip them if your
  renderer is strict, though standard Mermaid ignores `%%` lines.
- The class definitions at the bottom of each file just tint
  warning/success/checkpoint nodes; override or remove them when you apply your
  own theme.
