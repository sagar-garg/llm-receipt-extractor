import type { LucideIcon } from "lucide-react";

export type Source = { label: string; icon: LucideIcon; value: string; agree: boolean };
export type Field = { field: string; value: string; confidence: number };
export type ReceiptLine = { desc: string; qty: string; amount: string };

export type Outcome = "auto-accept" | "caught-human" | "caught-model" | "forced-review";

export type Scenario = {
  id: string;
  title: string;
  blurb: string;
  style: "printed" | "handwritten";
  receipt: { vendor: string; meta: string[]; lines: ReceiptLine[]; total: string };
  fields: Field[];
  focusField: string;
  sources: Source[];
  outcome: Outcome;
  singleModelShips?: string;
  consensusResult: string;
};
