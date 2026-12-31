import { z } from "zod";
import { finalise } from "@/lib/analyze";
import { askGemini } from "@/lib/gemini";
import { redact } from "@/lib/redact";

const Body = z.object({ request: z.string().trim().min(3).max(4000), reply: z.string().max(2000).default("") });

// Simple per-visitor limit. It resets when the server restarts.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 10;
}

export async function POST(req: Request) {
  if (limited(req.headers.get("x-forwarded-for") ?? "local"))
    return Response.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success)
    return Response.json({ error: "Paste a request of 3 to 4000 characters (reply up to 2000)." }, { status: 400 });

  const request = redact(body.data.request);
  const reply = redact(body.data.reply.trim());
  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      const points = await askGemini(request, reply, key, process.env.GEMINI_MODEL || "gemini-3.5-flash-lite");
      return Response.json(finalise(points, request, reply));
    } catch (error) {
      console.error(error);
    }
  }
  return Response.json(finalise(null, request, reply));
}
