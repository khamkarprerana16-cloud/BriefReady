import { verifyPoints } from "./quotes";
import { applyRules, findConflicts } from "./rules";
import type { Analysis, Conflict, Point } from "./types";

/** A clear answer in the reply settles an earlier date or page-count clash. */
function openConflicts(request: string, reply: string): Conflict[] {
  if (!reply) return findConflicts(request);
  const settled = [
    { topic: "date", answered: /\b(\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|deadline is)/i },
    { topic: "page counts", answered: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]+pages?\b/i },
  ].filter((s) => s.answered.test(reply)).map((s) => s.topic);
  const fromReply = findConflicts(reply);
  const rest = findConflicts(`${request}\n${reply}`).filter((c) => !settled.some((topic) => c.message.includes(topic)));
  return [...fromReply.filter((c) => !rest.some((r) => r.message === c.message)), ...rest];
}

/** Every result, from AI or not, goes through the same checks. */
export function finalise(aiPoints: Point[] | null, request: string, reply = ""): Analysis {
  const source = reply ? `${request}\n${reply}` : request;
  const verified = verifyPoints(aiPoints ?? [], source);
  return { points: applyRules(verified, source), conflicts: openConflicts(request, reply), source: aiPoints ? "ai" : "rules" };
}
