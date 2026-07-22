# Duplicate detection: union-find over three signals, flag-don't-delete

The same receipt can appear more than once. But duplicate-book **booklet invoices
legitimately reuse the same number** across different dates — so naïvely
deduplicating on invoice number would silently destroy real, distinct
transactions.

The approach: build duplicate groups with **union-find** over three independent
signals, then only *suggest* dropping a row when the match is **corroborated**.
Nothing is ever auto-deleted.

```python
def compute_duplicates(rows_data):
    """Deterministic, flag-only duplicate detection (no LLM).
    rows_data[row] = {sha, invoice, date, buyer, total_sum}."""
    parent = {r: r for r in rows_data}
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]   # path compression
        return x
    def union(a, b):
        parent[find(a)] = find(b)

    # three independent signals -> three indexes
    by_sha, by_invdate, by_content = {}, {}, {}
    for row, d in rows_data.items():
        if d["sha"]:
            by_sha.setdefault(d["sha"], []).append(row)                       # identical image bytes
        inv, dt = norm_invoice(d["invoice"]), norm_date(d["date"])
        if inv and dt:
            by_invdate.setdefault((inv, dt), []).append(row)                  # invoice # + date
        b, ts = (d["buyer"] or "").lower().strip(), d["total_sum"]
        if b and dt and ts:
            by_content.setdefault((b, dt, round(float(ts))), []).append(row)  # buyer + date + total

    # union every group that shares any signal; record which signals fired
    kind = {r: set() for r in rows_data}
    for label, groups in (("same_image", by_sha), ("invoice+date", by_invdate), ("content", by_content)):
        for g in groups.values():
            if len(g) > 1:
                for r in g[1:]:
                    union(g[0], r)
                for r in g:
                    kind[r].add(label)
    ...
```

The conservative part — deciding what to *suggest dropping*:

```python
    strong = any(k in ("same_image", "invoice+date") for k in all_kinds)

    def _confident_dup_of_rep(m) -> bool:
        """Only suggest dropping m when its link to the group rep is corroborated:
        same image bytes, OR a matching total. A bare invoice+date match
        (booklet numbers can collide on a date) is flagged but NOT dropped."""
        if rows_data[m]["sha"] and rows_data[m]["sha"] == rep_sha:
            return True
        a, b = rows_data[m]["total_sum"], rep_total
        return a and b and abs(float(a) - float(b)) / max(float(a), float(b)) <= 0.01

    for m in mem:
        corroborated = (m != rep) and strong and _confident_dup_of_rep(m)
        out[m] = {
            "is_potential_dup": True,
            "dup_kind": "+".join(all_kinds),
            "dup_confidence": "strong" if strong else "possible",
            "keep_for_lca": not corroborated,   # the only "drop" suggestion — still flag-only
        }
```

> **The principle:** for an irreversible operation on real financial records,
> default to *flag and suggest*, not *act*. The cost of a missed duplicate is a
> human review; the cost of a wrongly-deleted record is unrecoverable. Across the
> batch this surfaced 56 potential duplicates in 26 groups — every one left in
> place for a human to confirm.
