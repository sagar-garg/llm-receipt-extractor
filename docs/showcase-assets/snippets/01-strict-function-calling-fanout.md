# Strict function-calling + multi-item fan-out

**The idea:** don't ask the model for "JSON" and parse a string. Declare one
schema-enforced tool and let the model call it **once per line item**. A
four-product receipt returns four tool calls in a single response.

Two design choices do the heavy lifting:

- `strict: true` — the API enforces the schema server-side. A shorthand "ditto"
  call that omits required fields is rejected *before it reaches my code*.
- Every field is an object (`value`, `raw_value`, `confidence`, `reasoning`) —
  this is what makes calibrated triage possible later.

```python
def _field_schema(description: str) -> dict:
    return {
        "type": "object",
        "properties": {
            "value":       {"type": ["string", "null"],
                            "description": f"{description} Normalized. Null if unreadable."},
            "raw_value":   {"type": ["string", "null"],
                            "description": "What the receipt literally shows. Null if absent."},
            "confidence":  {"type": "number", "minimum": 0.0, "maximum": 1.0,
                            "description": "Self-reported. Drop below 0.4 for blurry/guessed."},
            "reasoning":   {"type": "string",
                            "description": "One or two sentences citing what was seen."},
        },
        "required": ["value", "raw_value", "confidence", "reasoning"],
        "additionalProperties": False,
    }

RECORD_LINE_ITEM_TOOL = {
    "type": "function",
    "function": {
        "name": "record_line_item",
        "description": (
            "Record ONE line item. For a receipt with multiple products, call "
            "this tool once per line item. Do NOT combine items into one call."
        ),
        "strict": True,  # API enforces the schema; malformed calls rejected server-side
        "parameters": {
            "type": "object",
            "properties": {
                "invoice_number": _field_schema("Invoice/receipt number ..."),
                "delivery_date":  _field_schema("Date in ISO YYYY-MM-DD. Don't guess a blurry year — drop confidence instead."),
                "buyer":          _field_schema("Customer/buyer name."),
                "seller":         _field_schema("Seller name."),
                "final_product":  _field_schema("The product sold, not the raw input material."),
                "quantity":       _field_schema("Numeric quantity only."),
                "units":          _field_schema("Unit of measure as a short phrase."),
                "total_price":    _field_schema("Total amount, numeric only."),
                "currency":       _field_schema("Currency as a short phrase."),
            },
            "required": ["invoice_number", "delivery_date", "buyer", "seller",
                         "final_product", "quantity", "units", "total_price", "currency"],
            "additionalProperties": False,
        },
    },
}
```

And the call that lets the model fan out instead of collapsing multi-item
receipts:

```python
resp = client.chat.completions.create(
    model=deployment,
    messages=messages,
    tools=[RECORD_LINE_ITEM_TOOL],
    tool_choice="required",      # force *a* tool call, but allow several
    parallel_tool_calls=True,    # N line items -> N tool calls in one response
    temperature=0,
    max_tokens=2000,
)
```

> **Why not pin to the named function?** Setting
> `tool_choice={"type": "function", "function": {"name": ...}}` tended to cap the
> model at a *single* tool call, which collapses multi-line receipts into one
> row. `"required"` keeps fan-out alive.
