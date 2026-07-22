# A schema-resilient response cache

**The idea:** the LLM call is the expensive, slow, non-deterministic part.
Validation and export logic change constantly. So cache the **raw tool calls**
keyed by what actually determines the model's output — not the parsed object.

```python
def _cache_key(image_sha: str, prompt_version: str, deployment: str) -> str:
    h = hashlib.sha256()
    h.update(f"{image_sha}|{prompt_version}|{deployment}".encode())
    return h.hexdigest()
```

The key has exactly three inputs, each chosen deliberately:

| Component | Why it's in the key |
|---|---|
| `image_sha` | the sha256 of the **preprocessed** JPEG bytes — so a preprocessing change correctly busts the cache |
| `prompt_version` | bump it to invalidate every entry after a prompt change |
| `deployment` | different model = different output; must not collide |

And — the part that makes it *resilient* — what gets stored is the **raw tool
call arguments**, not the parsed Pydantic `LineItem`:

```python
def _save_cache(self, image_sha, tool_calls, usage, estimated_cost):
    p = self._cache_path(image_sha)
    p.write_text(json.dumps({
        "image_sha": image_sha,
        "prompt_version": PROMPT_VERSION,
        "deployment": self.deployment,
        "tool_calls": tool_calls,   # raw args, NOT the parsed model
        "usage": usage,
        "estimated_cost": estimated_cost,
    }))
```

> **Why store raw, not parsed?** Because I edit the data models constantly during
> development. If I cached the parsed `LineItem`, every model edit would
> invalidate the cache and force a full re-run. Caching the raw API response
> means I can change the Pydantic schema, re-parse from cache, and rebuild the
> entire deliverable for **zero API cost** — while a genuine change to the
> prompt or model still busts the key correctly.

This, combined with dedupe-by-image, is why the whole thing runs inside a fixed
credit budget.
