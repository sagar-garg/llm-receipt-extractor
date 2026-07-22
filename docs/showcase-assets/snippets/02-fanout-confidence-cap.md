# The multi-item confidence cap

**The single most useful safety mechanism in the system.**

A receipt that fans out to more than one line item is exactly where the model is
structurally unsure (where do the rows begin and end? did it miss a freebie
line?). So when fan-out happens, **clamp every field's self-reported confidence
to ≤ 0.5** — which routes the whole receipt to human review instead of letting a
confident-but-wrong value auto-accept.

The production risk I'm guarding against isn't "the model is wrong." It's "the
model is *confidently* wrong."

```python
# When a single image fans out to >1 tool call the model is uncertain about
# receipt structure. Cap every field's confidence so these land in the
# manual-review bucket rather than auto-accepting wrong values.
FANOUT_CONFIDENCE_CAP = 0.5

def _cap_item_confidence(item: LineItem, cap: float) -> LineItem:
    """Return a copy of item with all field confidences clamped to <= cap."""
    updates = {}
    for field_name in item.model_fields:
        fe = getattr(item, field_name)
        if fe.confidence > cap:
            updates[field_name] = fe.model_copy(update={"confidence": cap})
    return item.model_copy(update=updates) if updates else item

# ... after validating the tool calls into LineItem objects:
if len(items) > 1:
    log.info("fan-out=%d — capping all field confidences to %.1f",
             len(items), FANOUT_CONFIDENCE_CAP)
    items = [_cap_item_confidence(it, FANOUT_CONFIDENCE_CAP) for it in items]
```

> **Why a blunt cap and not per-field calibration?** Because the uncertainty is
> about the *shape* of the receipt, not any one field. A blanket cap is the
> honest signal: "I'm not sure I parsed this receipt's structure, so don't trust
> anything on it." It trades some unnecessary review of correct extractions for
> near-zero silent multi-item errors — cheap insurance on data that feeds
> downstream accounting.
