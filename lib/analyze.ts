import { verifyPoints } from "./quotes";
import { applyRules, findConflicts } from "./rules";
import type { Analysis, Point } from "./types";

/** Every result, from AI or not, goes through the same checks. */
export function finalise(aiPoints: Point[] | null, request: string, reply = ""): Analysis {
  const source = reply ? `${request}\n${reply}` : request;
  const verified = verifyPoints(aiPoints ?? [], source);
  return { points: applyRules(verified, source), conflicts: findConflicts(source), source: aiPoints ? "ai" : "rules" };
}
