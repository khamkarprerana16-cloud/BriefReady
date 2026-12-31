import type { Point } from "./types";

const normalise = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

/** True only if the quote appears in the source as whole words. */
export function quoteExists(quote: string, source: string): boolean {
  const q = normalise(quote);
  if (!q) return false;
  const s = normalise(source);
  const wordChar = /[\p{L}\p{N}]/u;
  for (let i = s.indexOf(q); i !== -1; i = s.indexOf(q, i + 1)) {
    const before = s[i - 1] ?? " ";
    const after = s[i + q.length] ?? " ";
    if (!(wordChar.test(before) && wordChar.test(q[0])) && !(wordChar.test(after) && wordChar.test(q[q.length - 1]))) return true;
  }
  return false;
}

/** A point cannot stay Confirmed unless its evidence is really in the request. */
export function verifyPoints(points: Point[], source: string): Point[] {
  return points.map((p) => {
    if (p.status === "missing") return { ...p, quote: "" };
    if (quoteExists(p.quote, source)) return p;
    return {
      ...p,
      status: "unclear",
      quote: "",
      question: p.question || `Can you confirm this: ${p.text}?`,
      note: "The quoted words were not found in the client's message, so this is not confirmed.",
    };
  });
}
