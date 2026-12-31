import type { Analysis, Category, Point } from "./types";

const HEADINGS: Record<Category, string> = {
  deliverable: "Deliverables", feature: "Features", constraint: "Constraints", date: "Dates", responsibility: "Responsibilities",
};
const PRIORITY: Record<Category, number> = { deliverable: 0, date: 1, feature: 2, responsibility: 3, constraint: 4 };

/** The brief states only confirmed details; everything else is "To be confirmed". */
export function buildBrief({ points }: Analysis): string {
  const lines = ["PROJECT BRIEF (draft)"];
  for (const [category, heading] of Object.entries(HEADINGS)) {
    const group = points.filter((p) => p.category === category);
    lines.push("", heading);
    if (!group.length) lines.push("- To be confirmed");
    for (const p of group) lines.push(p.status === "confirmed" ? `- ${p.text}` : `- To be confirmed: ${p.status === "missing" ? p.text : p.quote ? `meaning of "${p.quote}"` : "detail not found in the request"}`);
  }
  const todo = points.filter((p) => p.status === "confirmed" && (p.category === "deliverable" || p.category === "feature"));
  lines.push("", "Deliverables checklist", ...(todo.length ? todo.map((p) => `[ ] ${p.text}`) : ["[ ] To be confirmed"]));
  return lines.join("\n");
}

export function buildQuestions({ points, conflicts }: Analysis, limit = 8): string[] {
  const open = points
    .filter((p) => p.status !== "confirmed" && p.question)
    .sort((a: Point, b: Point) => PRIORITY[a.category] - PRIORITY[b.category]);
  return [...new Set([...conflicts.map((c) => c.message), ...open.map((p) => p.question)])].slice(0, limit);
}

/** What changed after the client's reply. */
export function describeChanges(before: Analysis, after: Analysis): string[] {
  const oldOpen = before.points.filter((p) => p.status !== "confirmed").length;
  const newOpen = after.points.filter((p) => p.status !== "confirmed").length;
  const known = new Set(before.points.filter((p) => p.status === "confirmed").map((p) => p.quote.toLowerCase()));
  const added = after.points.filter((p) => p.status === "confirmed" && !known.has(p.quote.toLowerCase()));
  return [`Open points: ${oldOpen} before, ${newOpen} now.`, ...added.map((p) => `Now confirmed: ${p.text} (client said "${p.quote}")`)];
}
