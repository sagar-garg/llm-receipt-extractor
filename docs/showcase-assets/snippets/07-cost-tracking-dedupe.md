# Cost as a design constraint: dedupe + a real cost ledger

The pipeline had to run inside a fixed credit budget, so cost shaped the
architecture rather than being measured after the fact.

### Dedupe by image *before* any model call

Many ledger rows point to the same physical receipt. The cheapest call is the one
you never make — so the orchestrator collapses the manifest to one entry per
unique `(host, id)` before spending anything, and resumes by skipping anything
already extracted.

```python
def _dedupe_manifest(rows: list[dict]) -> list[dict]:
    """One row per (host, id) — the first ledger row that referenced it."""
    seen: dict[tuple[str, str], dict] = {}
    for r in rows:
        key = (r["host"], r["id"])
        if key not in seen:
            seen[key] = r
    return list(seen.values())

# resume: skip (host, id) keys already present in the output JSONL
pending = [r for r in unique if (r["host"], r["id"]) not in already_extracted]
```

### A token-accurate cost ledger (overridable rates)

Token usage is taken from the API response; rates are estimates unless they match
the exact billing tier, so every rate is environment-overridable. Crucially,
**cached input tokens are priced separately** — they're a fraction of fresh input
tokens, and the response cache makes them common.

```python
def estimate_cost_usd(deployment, usage):
    rates = pricing_for_deployment(deployment)          # env-overridable per model
    prompt_tokens     = usage.get("prompt_tokens", 0)
    cached_tokens     = usage.get("cached_prompt_tokens", 0)
    completion_tokens = usage.get("completion_tokens", 0)
    uncached = max(prompt_tokens - cached_tokens, 0)     # only pay full rate on uncached

    input_cost  = uncached          * rates["input_usd_per_1m"]        / 1_000_000
    cached_cost = cached_tokens     * rates["cached_input_usd_per_1m"] / 1_000_000
    output_cost = completion_tokens * rates["output_usd_per_1m"]       / 1_000_000
    return {"total_cost_usd": input_cost + cached_cost + output_cost, ...}
```

### The honest footnote

The cost ledger had a key-mismatch bug that logged `$0` for a stretch of the run,
so the *exact dollar spend* isn't reliable — which is why this project reports
**exact call counts** instead of a dollar figure. Stacked together, the levers
(dedupe-by-image, the schema-resilient cache, running the second model via a
subscription agent, and dropping the arithmetic-voter re-extraction once it
stopped paying for itself) brought the entire consensus build in under **~30
metered API calls**.

> Reporting "I don't have a trustworthy dollar number, here's the exact call
> count instead" is more credible than a confident-but-wrong figure. The same
> instinct runs through the whole project: surface uncertainty, don't paper over
> it.
