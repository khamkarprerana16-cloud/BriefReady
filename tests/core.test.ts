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

describe("scope risk", () => {
  it("warns when a simple site asks for ordering, payment and chat", () => {
    const [c] = findConflicts("A simple site to order online, pay and chat with us");
    expect(c.message).toContain("Scope risk");
  });
});

describe("reply loop", () => {
  it("clears a date clash once the client settles it", () => {
    const request = "Need it within 2 weeks, actually before 10 January";
    expect(finalise(null, request).conflicts).toHaveLength(1);
    expect(finalise(null, request, "The deadline is 10 January").conflicts).toHaveLength(0);
  });
  it("still asks for a definition of done when only a completion date exists", () => {
    const done: Point = point({ text: "Completion before 10 January", category: "date", quote: "before 10 January" });
    expect(finalise([done], "Finish before 10 January").points.some((p) => p.id === "missing-done")).toBe(true);
  });
});

describe("privacy", () => {
  it("hides phone numbers and emails but keeps prices", () => {
    expect(redact("Call 98765 43210 or a.b@test.com, budget ₹80000")).toBe("Call [phone hidden] or [email hidden], budget ₹80000");
  });
});
