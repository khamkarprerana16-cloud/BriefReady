import { quoteExists } from "./quotes";
import type { Conflict, Point } from "./types";

export const VAGUE: Record<string, string> = {
  modern: "Which two or three websites or designs look right to you?",
  simple: "Which features must be included, and which can be left out?",
  nice: "Can you share an example of a design you like?",
  attractive: "Can you share colours or examples you like?",
  professional: "What should it feel like? Please share an example.",
  quickly: "What exact date do you need it by?",
  quick: "What exact date do you need it by?",
  fast: "Do you mean quick delivery or a fast-loading site? By what date?",
  soon: "What exact date do you need it by?",
  asap: "What exact date do you need it by?",
  urgent: "What exact date do you need it by?",
  "user friendly": "Who will use it, and what must they be able to do easily?",
  "user-friendly": "Who will use it, and what must they be able to do easily?",
  cheap: "What is your budget?",
  affordable: "What is your budget?",
  "some": "How many exactly?",
  "etc": "Can you list everything you need?",
  "jaldi": "What exact date do you need it by?",
  "accha": "Can you share an example of what you like?",
};

/** Important decisions every request should settle, with the words that hint it was mentioned. */
export const DECISIONS = [
  { key: "deadline", hint: /\b(deadline|due date|delivery date|timeline)\b/i, category: "date", label: "Deadline", pattern: /\b(deadline|by \d|by (mon|tues|wednes|thurs|fri|satur|sun)day|before \d|\d{1,2}(st|nd|rd|th)? (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|within \d+|in \d+ (day|week|month)s?)/i, question: "What exact date do you need it by?" },
  { key: "pages", hint: /\b(pages?|posts?)\b/i, category: "deliverable", label: "Pages or items needed", pattern: /\b(\d+\s+(pages?|posts?|screens?|videos?)|home ?page|about page|contact page|landing page)\b/i, question: "Which pages or items do you need, and how many?" },
  { key: "content", hint: /\b(content|photos?|images?|logo)\b/i, category: "responsibility", label: "Who provides text and images", pattern: /\b(content|text|photos?|pictures?|images?|logo)\b.*\b(provide|send|give|share|write)|\b(provide|send|give|share|write)\w*\b.*\b(content|text|photos?|pictures?|images?|logo)\b/i, question: "Who will provide the text, photos and logo, and by when?" },
  { key: "budget", hint: /\b(budget|price|cost)\b/i, category: "constraint", label: "Budget", pattern: /(₹|\$|\brs\.?\s?\d|\binr\b|\bbudget\b|\brupees\b)/i, question: "What is your budget?" },
  { key: "done", hint: /\b(definition of done|approval|sign[- ]?off|revisions?)\b/i, category: "constraint", label: "Definition of done", pattern: /\b(approval|approve|sign[- ]?off|revisions?|done when|final delivery)\b/i, question: "How will we agree the work is finished, and how many rounds of changes are included?" },
] as const;

export function findVague(text: string): { word: string; question: string }[] {
  return Object.entries(VAGUE)
    .filter(([word]) => quoteExists(word, text))
    .map(([word, question]) => ({ word, question }));
}

/** Adds vague-word and missing-decision points that the AI did not already cover. */
export function applyRules(points: Point[], source: string): Point[] {
  const out = [...points];
  for (const { word, question } of findVague(source)) {
    const covered = out.some((p) => p.status === "unclear" && quoteExists(word, p.quote));
    if (!covered) out.push({ id: `vague-${word}`, category: "constraint", text: `"${word}" is vague`, status: "unclear", quote: word, question });
  }
  for (const d of DECISIONS) {
    const mentioned = d.pattern.test(source);
    const already = out.some((p) => d.hint.test(p.text));
    if (!mentioned && !already) out.push({ id: `missing-${d.key}`, category: d.category, text: d.label, status: "missing", quote: "", question: d.question });
  }
  return out;
}

const DATE = /\b(\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)|tomorrow|next week|next month|(in|within)\s+\d+\s+(days?|weeks?|months?))\b/gi;
const PAGES = /\b(\d+|one|single|two|three|four|five|six|seven|eight|nine|ten)[\s-]+pages?\b/gi;
const NUMBERS: Record<string, string> = { one: "1", single: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10" };

/** Simple, explainable checks for statements that clash. */
export function findConflicts(source: string): Conflict[] {
  const conflicts: Conflict[] = [];
  const dates = [...new Set((source.match(DATE) ?? []).map((d) => d.toLowerCase()))];
  if (dates.length > 1) conflicts.push({ message: "More than one date or time limit is mentioned. Which one is the deadline?", quotes: dates });

  const pages = [...source.matchAll(PAGES)];
  if (new Set(pages.map((m) => NUMBERS[m[1].toLowerCase()] ?? m[1])).size > 1)
    conflicts.push({ message: "Different page counts are mentioned. How many pages are needed?", quotes: pages.map((m) => m[0]) });

  const extras = Object.entries({
    "payment": /\b(pay|payments?)\b/i, "ordering": /\b(order(ing)?|cart)\b/i, "chat": /\bchat\b/i,
    "login": /\blog ?in\b/i, "booking": /\bbooking\b/i, "admin panel": /\b(admin|dashboard)\b/i,
    "search": /\bsearch\b/i, "blog": /\bblog\b/i,
  }).filter(([, pattern]) => pattern.test(source)).map(([name]) => name);
  if (quoteExists("simple", source) && extras.length >= 3)
    conflicts.push({ message: `Scope risk: the request says "simple" but also mentions ${extras.join(", ")}.`, quotes: ["simple", ...extras] });

  if (/\b(free|no budget|low budget|cheap)\b/i.test(source) && /\b(payment gateway|mobile app|e-?commerce)\b/i.test(source))
    conflicts.push({ message: "Scope risk: a very low budget with a large feature. Please confirm the budget.", quotes: [] });
  return conflicts;
}
