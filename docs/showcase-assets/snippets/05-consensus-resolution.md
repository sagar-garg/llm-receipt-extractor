# Field-specific consensus resolution

The consensus layer reconciles four sources per field — original model, an
independent second model, the human-entered sheet, and the prior human review.
Two ideas make it usable rather than noisy:

1. **Agreement is fuzzy and field-specific.** Spelling variants, unit aliases,
   and currency synonyms are *not* conflicts.
2. **Resolution rules differ by field.** Dates anchor on the human sheet; numeric
   LCA fields prefer model-agreement; names use fuzzy matching.

### Fuzzy, field-aware agreement

```python
def agree(field, va, vb, lookup) -> bool:
    a, b = _clean(va), _clean(vb)
    if field in ("quantity", "total_price", "unit_price"):
        return norm_num(a) == norm_num(b)            # "1,200" == "1200"
    if field == "delivery_date":
        return norm_date(a) == norm_date(b)          # many input formats -> ISO
    if field == "units":
        if is_bag(a) and is_bag(b):                  # "bags" vs "50 kg bags": not a conflict
            return True
        return canon_unit(a) == canon_unit(b)
    if field == "buyer":
        return name_same(a, b)                        # token-subset + edit distance
    if field == "final_product":
        return product_same(a, b)                     # share a distinctive token, or ratio >= 0.8
    if field == "currency":
        return norm_currency(a) == norm_currency(b)   # currency name -> canonical ISO code
    if field == "invoice_number":
        return norm_invoice(a) == norm_invoice(b)     # strip prefixes + leading zeros
    return a.lower() == b.lower()
```

`name_same` is the kind of detail that kills false flags — a token-subset check
catches "J. Smith" vs "John Smith Farm", and an edit-distance floor catches OCR
wobble:

```python
def name_same(a, b, name_map=None) -> bool:
    """Fuzzy party match (buyer/seller). name_map canonicalizes known aliases first."""
    ca = (name_map or {}).get(a.lower(), a.lower())
    cb = (name_map or {}).get(b.lower(), b.lower())
    if ca == cb:
        return True
    ta, tb = _tokens(ca) - _NAME_STOP, _tokens(cb) - _NAME_STOP   # drop "ltd", "farm", ...
    if ta and tb and (ta <= _tokens(cb) or tb <= _tokens(ca)):
        return True
    return SequenceMatcher(None, ca, cb).ratio() >= 0.85
```

### Per-field resolution — the keep-human-but-flag rule

```python
def resolve_single(row, model_a, model_b, sheet, prior_human, lookup):
    fields = {}
    for f in ALL_FIELDS:
        g, s, c = clean(model_a, f), clean(model_b, f), clean(sheet, f)
        human = prior_human.get((row, f))

        # 1) a human reviewed this field -> the human value is the default final
        if human and human["status"] in ("correct", "fixed"):
            final = clean(human["final"])
            if s and not agree(f, s, final, lookup):
                # second model disagrees with the human: KEEP human, FLAG for re-check
                fields[f] = {"verdict": "sonnet_vs_human", "final": final}
            else:
                fields[f] = {"verdict": "human_confirmed", "final": final}
            continue

        # 2) no human verdict -> field-specific voting
        fields[f] = resolve_field(f, g, s, c, lookup)
    return fields
```

And the field-specific voting differs by what each field's reliable anchor is:

```python
def resolve_field(f, g, s, c, lookup):
    if f == "delivery_date":                 # the human sheet is the date anchor
        if c and (agree(f, g, c) or agree(f, s, c)):
            return {"verdict": "resolved_csv", "final": c}
        if g and s and agree(f, g, s):       # both models vs sheet -> ambiguous year -> human
            return {"verdict": "human", "final": g}
        return {"verdict": "resolved_csv", "final": c} if c else {"verdict": "human", "final": g or s}

    if f in ("quantity", "total_price"):     # numeric LCA fields: models first, then sheet
        if g and s and agree(f, g, s):
            return {"verdict": "resolved_models", "final": g}
        if c and (agree(f, s, c) or agree(f, g, c)):
            return {"verdict": "resolved_csv", "final": c}
        return {"verdict": "human", "final": s or g or c}
    ...
```

> **Why this matters:** the deliverable is an *audit*. A system that silently
> overrules the human who entered the data is worse than no system — reviewers
> stop trusting it. "Keep the human value, flag the disagreement" is what let the
> layer catch real human errors (an impossible year, a transposed total) while
> keeping the false-flag rate low enough that every flag is worth a look.
