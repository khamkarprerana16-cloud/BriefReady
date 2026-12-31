"use client";

import { useEffect, useState } from "react";
import Highlighted from "@/components/Highlighted";
import { buildBrief, buildQuestions, describeChanges } from "@/lib/brief";
import { redact } from "@/lib/redact";
import type { Analysis, Status } from "@/lib/types";

const EXAMPLE = "Build a modern website quickly. We sell water purifiers and need a contact form. I will send the product photos.";
const LABEL: Record<Status, { text: string; style: string }> = {
  confirmed: { text: "✓ Confirmed", style: "bg-green-100 text-green-900" },
  unclear: { text: "? Unclear", style: "bg-amber-100 text-amber-900" },
  missing: { text: "✕ Missing", style: "bg-red-100 text-red-900" },
};
const STORE = "briefready-draft";

export default function Home() {
  const [request, setRequest] = useState("");
  const [sent, setSent] = useState("");
  const [reply, setReply] = useState("");
  const [usedReply, setUsedReply] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [brief, setBrief] = useState("");
  const [questions, setQuestions] = useState("");
  const [changes, setChanges] = useState<string[]>([]);
  const [quote, setQuote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(STORE) ?? "null");
      if (d?.result) {
        setRequest(d.request); setSent(d.sent); setResult(d.result); setBrief(d.brief);
        setQuestions(d.questions); setUsedReply(d.usedReply ?? "");
      }
    } catch { /* storage can be blocked */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      if (result) localStorage.setItem(STORE, JSON.stringify({ request, sent, result, brief, questions, usedReply }));
      else localStorage.removeItem(STORE);
    } catch { /* storage can be blocked */ }
  }, [loaded, request, sent, result, brief, questions, usedReply]);

  async function analyse(withReply: boolean) {
    const text = withReply ? sent : redact(request.trim());
    const answer = withReply ? [usedReply, redact(reply.trim())].filter(Boolean).join("\n") : "";
    if (withReply && brief !== buildBrief(result!) && !confirm("Updating will replace your edits to the brief. Continue?")) return;
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: text, reply: answer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setChanges(withReply && result ? describeChanges(result, data) : []);
      setResult(data); setSent(text); setUsedReply(answer); setReply(""); setQuote("");
      setBrief(buildBrief(data));
      setQuestions(buildQuestions(data).map((q, i) => `${i + 1}. ${q}`).join("\n"));
    } catch (e) {
      setMessage(e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string, name: string) {
    try { await navigator.clipboard.writeText(text); setMessage(`${name} copied.`); }
    catch { setMessage("Could not copy. Select the text and copy it manually."); }
  }

  function reset() {
    setRequest(""); setSent(""); setReply(""); setUsedReply(""); setResult(null);
    setBrief(""); setQuestions(""); setChanges([]); setQuote(""); setMessage("");
  }

  return (
    <>
    <div className="bg-gradient-to-br from-indigo-950 via-indigo-800 to-teal-700 text-white">
      <div className="mx-auto max-w-5xl px-4 pb-24 pt-6">
        <p className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-indigo-800" aria-hidden="true">✓</span>
          BriefReady
        </p>
        <h1 className="mt-10 max-w-2xl text-3xl font-bold leading-tight sm:text-5xl">Turn a messy client message into a clear brief.</h1>
        <p className="mt-3 max-w-xl text-indigo-100">See what is confirmed, what is unclear and what to ask, before you start building. No guessing.</p>
      </div>
    </div>
    <main className="relative mx-auto -mt-16 max-w-5xl space-y-5 px-4 pb-12">
      <section className="card space-y-2">
        <label htmlFor="request" className="font-semibold">Client&apos;s request</label>
        <textarea id="request" className="field" rows={5} maxLength={4000} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Paste the message here" />
        <p className="text-xs text-slate-600">Remove names and private details first. Emails and phone numbers are hidden automatically. The text may be sent to Google&apos;s Gemini API, whose free tier may use it to improve Google products.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={busy || request.trim().length < 3} onClick={() => analyse(false)}>{busy ? "Checking…" : "Make brief"}</button>
          <button className="btn-light" onClick={() => setRequest(EXAMPLE)}>Try an example</button>
          <button className="btn-light" onClick={reset}>Clear</button>
        </div>
      </section>

      <p role="status" className="text-sm font-medium">{message}</p>

      {!result && (
        <section aria-label="How it works" className="grid gap-4 sm:grid-cols-3">
          {[["1", "Paste", "Add the client's message exactly as they sent it."], ["2", "Review", "Each point is marked Confirmed, Unclear or Missing."], ["3", "Ask", "Copy the questions and update the brief with the reply."]].map(([n, title, text]) => (
            <div key={n} className="card">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-100 font-bold text-indigo-800">{n}</span>
              <h2 className="mt-3 font-semibold">{title}</h2>
              <p className="text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </section>
      )}

      {result && (
        <>
          <section aria-label="Summary" className="grid grid-cols-3 gap-3">
            {(Object.keys(LABEL) as Status[]).map((status) => (
              <div key={status} className={`rounded-2xl p-4 text-center ${LABEL[status].style}`}>
                <p className="text-3xl font-bold">{result.points.filter((p) => p.status === status).length}</p>
                <p className="text-sm font-semibold">{LABEL[status].text}</p>
              </div>
            ))}
          </section>
          {result.source === "rules" && (
            <p className="card border-amber-300 bg-amber-50 text-sm">The AI is not available, so only basic checks ran: vague words and missing decisions. Try again later for the full review.</p>
          )}
          {result.conflicts.length > 0 && (
            <section className="card border-red-300 bg-red-50">
              <h2 className="font-semibold">Possible conflicts and scope risks</h2>
              <ul className="list-disc pl-5 text-sm">{result.conflicts.map((c) => <li key={c.message}>{c.message}</li>)}</ul>
            </section>
          )}
          {changes.length > 0 && (
            <section className="card border-green-300 bg-green-50">
              <h2 className="font-semibold">What changed after the reply</h2>
              <ul className="list-disc pl-5 text-sm">{changes.map((c) => <li key={c}>{c}</li>)}</ul>
            </section>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <section className="card md:sticky md:top-4 md:self-start">
              <h2 className="font-semibold">Original wording</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm"><Highlighted text={sent} quote={quote} /></p>
              {usedReply && (<><h3 className="mt-3 text-sm font-semibold">Client&apos;s reply</h3><p className="whitespace-pre-wrap text-sm"><Highlighted text={usedReply} quote={quote} /></p></>)}
              <p className="mt-3 text-xs text-slate-500">Select a point to highlight the client&apos;s words.</p>
            </section>
            <section className="card">
              <h2 className="font-semibold">Review</h2>
              <ul className="mt-2 space-y-2">
                {result.points.map((p) => (
                  <li key={p.id}>
                    <button className="w-full rounded-lg border border-slate-200 p-2 text-left text-sm hover:bg-slate-50" onClick={() => setQuote(p.quote)}>
                      <span className={`mr-2 rounded px-1.5 py-0.5 text-xs font-semibold ${LABEL[p.status].style}`}>{LABEL[p.status].text}</span>
                      <span className="text-xs uppercase text-slate-500">{p.category}</span>
                      <span className="mt-1 block">{p.text}</span>
                      {p.quote && <span className="block text-slate-600">Client said: “{p.quote}”</span>}
                      {p.note && <span className="block text-amber-800">{p.note}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="card space-y-2">
            <label htmlFor="brief" className="font-semibold">Editable brief and checklist</label>
            <textarea id="brief" className="field font-mono" rows={18} value={brief} onChange={(e) => setBrief(e.target.value)} />
            <button className="btn-light" onClick={() => copy(brief, "Brief")}>Copy brief</button>
          </section>
          <section className="card space-y-2">
            <label htmlFor="questions" className="font-semibold">Questions for the client (most important first)</label>
            <textarea id="questions" className="field" rows={9} value={questions} onChange={(e) => setQuestions(e.target.value)} />
            <button className="btn-light" onClick={() => copy(questions, "Questions")}>Copy questions</button>
          </section>
          <section className="card space-y-2">
            <label htmlFor="reply" className="font-semibold">Got an answer? Paste the client&apos;s reply</label>
            <textarea id="reply" className="field" rows={3} maxLength={1000} value={reply} onChange={(e) => setReply(e.target.value)} />
            <button className="btn" disabled={busy || !reply.trim()} onClick={() => analyse(true)}>Update brief</button>
          </section>
        </>
      )}
    </main>
    <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
      BriefReady by Team CodeStorm · Always check the brief with your client.
    </footer>
    </>
  );
}
