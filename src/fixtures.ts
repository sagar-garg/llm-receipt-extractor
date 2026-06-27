import { Bot, Sparkles, UserRound } from "lucide-react";
import type { Scenario } from "./types";

// Synthetic, illustrative scenarios. No real receipts, no live inference — these
// replay the kinds of decisions the consensus QA layer made on the real batch.
export const scenarios: Scenario[] = [
  {
    id: "printed",
    title: "Printed receipt",
    blurb: "The easy path. Clean print, all sources agree at high confidence — no human needed.",
    style: "printed",
    receipt: {
      vendor: "GreenField Supplies Ltd.",
      meta: ["Invoice INV31061", "17 JAN 2026"],
      lines: [{ desc: "Liquid Fertiliser", qty: "23 L", amount: "22,586" }],
      total: "22,586",
    },
    fields: [
      { field: "invoice_number", value: "INV31061", confidence: 0.95 },
      { field: "delivery_date", value: "2026-01-17", confidence: 0.93 },
      { field: "quantity", value: "23", confidence: 0.91 },
      { field: "total_price", value: "22,586", confidence: 0.94 },
    ],
    focusField: "total_price",
    sources: [
      { label: "Model A — GPT", icon: Sparkles, value: "22,586", agree: true },
      { label: "Model B — Claude", icon: Bot, value: "22,586", agree: true },
      { label: "Human sheet", icon: UserRound, value: "22,586", agree: true },
    ],
    outcome: "auto-accept",
    consensusResult: "All three sources agree at high confidence. Auto-accepted — the human never has to look at it.",
  },
  {
    id: "handwritten-date",
    title: "Handwritten date",
    blurb: "A faded year. The model is right; the human who typed the sheet was wrong.",
    style: "handwritten",
    receipt: {
      vendor: "Field Agent — Route 7",
      meta: ["Invoice INV31929", "26 JUN 20⎯⎯ (faded)"],
      lines: [{ desc: "Liquid Fertiliser", qty: "3 L", amount: "4,120" }],
      total: "4,120",
    },
    fields: [
      { field: "invoice_number", value: "INV31929", confidence: 0.84 },
      { field: "delivery_date", value: "2024-06-26", confidence: 0.58 },
      { field: "final_product", value: "Liquid Fertiliser", confidence: 0.69 },
      { field: "quantity", value: "3", confidence: 0.76 },
    ],
    focusField: "delivery_date",
    sources: [
      { label: "Model A — GPT", icon: Sparkles, value: "2024-06-26", agree: true },
      { label: "Model B — Claude", icon: Bot, value: "2024-06-26", agree: true },
      { label: "Human sheet", icon: UserRound, value: "2018-06-26", agree: false },
    ],
    outcome: "caught-human",
    singleModelShips: "The legacy process trusted the typed sheet — so 2018-06-26 shipped silently into the accounting math.",
    consensusResult: "Both models independently agree on a plausible 2024; the typed year is outside the valid range. Kept the human value, flagged for re-check, corrected to 2024-06-26.",
  },
  {
    id: "fanout",
    title: "Multi-item fan-out",
    blurb: "Several products on one receipt. This is where extraction silently collapses rows.",
    style: "handwritten",
    receipt: {
      vendor: "Field Agent — Route 12",
      meta: ["Invoice INV44569", "06 FEB 2024"],
      lines: [
        { desc: "Slow-Release Granules", qty: "2500 kg", amount: "190,000" },
        { desc: "Packaging Materials", qty: "50 bags", amount: "24,000" },
        { desc: "Liquid Additive", qty: "200 L", amount: "18,000" },
      ],
      total: "232,000",
    },
    fields: [
      { field: "invoice_number", value: "INV44569", confidence: 0.5 },
      { field: "delivery_date", value: "2024-02-06", confidence: 0.5 },
      { field: "line_items", value: "3 rows", confidence: 0.5 },
      { field: "units", value: "kilograms", confidence: 0.5 },
    ],
    focusField: "line_items (row count)",
    sources: [
      { label: "Model A — GPT", icon: Sparkles, value: "read 4 rows", agree: false },
      { label: "Model B — Claude", icon: Bot, value: "read 6 rows", agree: false },
      { label: "Human sheet", icon: UserRound, value: "1 collapsed row", agree: false },
    ],
    outcome: "forced-review",
    singleModelShips: "A single pass collapsed this into one row — the line totals would silently undercount the batch.",
    consensusResult: "Fan-out detected, so every field's confidence is capped to 0.5; the models even disagree on the row count (4 vs 6). The whole receipt is routed to a human — no value auto-accepts.",
  },
  {
    id: "dropped-digit",
    title: "Dropped digit",
    blurb: "An order-of-magnitude error — and this time the machine is the one that's wrong.",
    style: "printed",
    receipt: {
      vendor: "AgriChem Distributors",
      meta: ["Invoice INV30277", "11 MAR 2025"],
      lines: [{ desc: "Bulk Urea (50 kg)", qty: "40 bags", amount: "113,500" }],
      total: "113,500",
    },
    fields: [
      { field: "invoice_number", value: "INV30277", confidence: 0.9 },
      { field: "delivery_date", value: "2025-03-11", confidence: 0.92 },
      { field: "quantity", value: "40", confidence: 0.88 },
      { field: "total_price", value: "13,500", confidence: 0.87 },
    ],
    focusField: "total_price",
    sources: [
      { label: "Model A — GPT", icon: Sparkles, value: "13,500", agree: false },
      { label: "Model B — Claude", icon: Bot, value: "113,500", agree: true },
      { label: "Human sheet", icon: UserRound, value: "113,500", agree: true },
    ],
    outcome: "caught-model",
    singleModelShips: "The original model dropped a leading digit and reported 13,500 with high confidence — off by 100,000.",
    consensusResult: "The second model and the human sheet corroborate 113,500. The lone disagreeing source loses; corrected to 113,500.",
  },
];
