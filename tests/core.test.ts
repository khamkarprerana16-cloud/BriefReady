import { describe, expect, it } from "vitest";
import { finalise } from "../lib/analyze";
import { buildBrief, buildQuestions } from "../lib/brief";
import { quoteExists, verifyPoints } from "../lib/quotes";
import { redact } from "../lib/redact";
import { findConflicts } from "../lib/rules";
import type { Point } from "../lib/types";

const point = (over: Partial<Point>): Point => ({ id: "1", category: "feature", text: "Payment page", status: "confirmed", quote: "payment page", question: "", ...over });

describe("quote check", () => {
  it("rejects a made-up quote", () => {
    const [p] = verifyPoints([point({})], "Build a website");
    expect(p.status).toBe("unclear");
    expect(p.quote).toBe("");
  });
  it("accepts real words but not parts of words", () => {
    expect(quoteExists("Contact  Form", "add a contact form.")).toBe(true);
    expect(quoteExists("fast", "I want breakfast menu")).toBe(false);
  });
});

describe("brief", () => {
  it("never states unconfirmed details as facts", () => {
    const result = finalise([point({})], "Build a modern website quickly");
    const brief = buildBrief(result);
    expect(brief).not.toContain("Payment page");
    expect(brief).toContain("To be confirmed");
  });
  it("flags vague words and asks about the deadline", () => {
    const result = finalise(null, "Build a modern website quickly");
    expect(result.points.map((p) => p.quote)).toEqual(expect.arrayContaining(["modern", "quickly"]));
    expect(buildQuestions(result).join(" ")).toMatch(/date/i);
  });
});

describe("conflicts", () => {
  it("finds two deadlines and clashing page counts", () => {
    expect(findConflicts("Need it by 5 Jan. Actually within 2 days.")).toHaveLength(1);
    expect(findConflicts("A one page site with 5 pages")).toHaveLength(1);
    expect(findConflicts("A 5 page site, five pages only")).toHaveLength(0);
  });
});

describe("privacy", () => {
  it("hides phone numbers and emails but keeps prices", () => {
    expect(redact("Call 98765 43210 or a.b@test.com, budget ₹80000")).toBe("Call [phone hidden] or [email hidden], budget ₹80000");
  });
});
