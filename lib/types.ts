export const CATEGORIES = ["deliverable", "feature", "constraint", "date", "responsibility"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Status = "confirmed" | "unclear" | "missing";

export interface Point {
  id: string;
  category: Category;
  text: string;
  status: Status;
  quote: string;      // exact words from the client, "" when missing
  question: string;   // what to ask the client, "" when confirmed
  note?: string;      // why the app changed or flagged the point
}
export interface Conflict { message: string; quotes: string[] }
export interface Analysis { points: Point[]; conflicts: Conflict[]; source: "ai" | "rules" }
