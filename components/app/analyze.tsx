"use client";
import { useState } from "react";
import type { CallItem } from "@/lib/call-list";
import { normalise } from "@/lib/engine/reader";
import { MAX_BYTES, OWNERS, type Requirement } from "@/lib/types";
import { ErrorNote } from "../small";
import { Notice, Tag } from "../ui";
import { engineBody, useWorkspace } from "../workspace";
import { CallPicker, nice, RequestApproval, typeTone, useEngine } from "./shared";

export function Analyze({ calls, texts }: { calls: CallItem[]; texts: Record<string, string> }) {
  const { ws, update, ready } = useWorkspace();
  const { out, busy, error, run, clear } = useEngine("analyze");
  const [id, setId] = useState("coastal");
  const [shown, setShown] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [line, setLine] = useState<number | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const text = id === "own" ? ws.ownText : texts[id];
  const a = out?.analysis;
  const list = a?.requirements.filter((r) => filter === "ALL" || (filter === "REVIEW" ? r.confidence === "LOW" : r.type === filter)) ?? [];
  const go = async () => { if (await run(id)) { setShown(text); setFilter("ALL"); setLine(null); } };
  const jump = (n: number) => { setLine(n); requestAnimationFrame(() => document.getElementById(`src-${n}`)?.scrollIntoView({ block: "center" })); };

  async function readFile(f: File | undefined) {
    if (!f) return;
    if (!/\.txt$/i.test(f.name)) { setFileError("Only .txt files can be read for now. Copy the text out of a PDF or Word file and paste it here."); return; }
    if (f.size > MAX_BYTES) { setFileError("This file is larger than 200 KB. Please split it, or paste only the sections with instructions."); return; }
    setFileError(null); const t = await f.text(); update(() => ({ ownText: t }));
  }
  return (
    <>
      <CallPicker calls={calls} value={id} own onChange={(v) => { setId(v); clear(); }} />
      {id === "own" && (
        <div className="card mb-4 space-y-3">
          <label className="flex gap-3"><input type="checkbox" className="mt-1.5 h-5 w-5 shrink-0 accent-[#17644c]" checked={ws.consent} onChange={(e) => update(() => ({ consent: e.target.checked }))} />
            <span>I agree that this text is sent to a server in Singapore to be read. It is not kept there. <strong>I will not paste personal data</strong> such as names, phone numbers or ID numbers.</span></label>
          <label className="block"><span className="font-semibold">Text of the call</span><textarea className="field mt-1 min-h-48" disabled={!ws.consent} value={ws.ownText} onChange={(e) => update(() => ({ ownText: e.target.value }))} placeholder={ws.consent ? "Paste the call here" : "Tick the box above first"} /></label>
          <label className="block"><span className="font-semibold">Or choose a .txt file, up to 200 KB</span><input type="file" accept=".txt,text/plain" disabled={!ws.consent} className="mt-1 block w-full" onChange={(e) => readFile(e.target.files?.[0])} /></label>
          <ErrorNote error={fileError} />
        </div>
      )}
      <button type="button" className="btn" disabled={busy || !ready || (id === "own" && (!ws.consent || !ws.ownText.trim()))} onClick={go}>{busy ? "Analysing" : "Analyse"}</button>
      <ErrorNote error={error} />
      {!a && !error && <p className="mt-4 text-soft">Results appear here. Nothing is analysed until you click.</p>}
      {a && (
        <div className="mt-8" aria-live="polite">
          <h2>{a.requirements.length} requirements found</h2>
          <p className="prose-w mt-1">{a.summary}</p>
          {a.summaryBn && <div className="prose-w mt-3" lang="bn"><Notice tone="good">{a.summaryBn}</Notice></div>}
          <ul className="mt-3 space-y-1"><li><strong>Deadline:</strong> {a.deadline.local ? <>{a.deadline.local}, which is {a.deadline.dhaka} (line {a.deadline.sourceLines.join(", ")}, rule DL-01)</> : "Not found"}</li><li><strong>Page limit:</strong> {a.pageLimit.note}</li>{a.indirectCap && <li><strong>Indirect cost cap in the call:</strong> {a.indirectCap.pct}% (line {a.indirectCap.line}, rule BR-03)</li>}</ul>
          {a.deadline.notes.length > 0 && <div className="mt-3"><Notice tone="warn">{a.deadline.notes.join(" ")}</Notice></div>}
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
            <div>
              <label className="mb-3 flex items-center gap-2"><span className="font-semibold">Show</span><select className="field field-sm !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="ALL">All</option><option value="MANDATORY">Mandatory</option><option value="DESIRABLE">Desirable</option><option value="PROHIBITION">Prohibition</option><option value="REVIEW">Needs human review</option></select></label>
              {!list.length && <p className="text-soft">Nothing matches this filter.</p>}
              <ul className="space-y-3">{list.map((r) => <Row key={r.id} r={r} callId={id} onLine={jump} rerun={(c) => run(id, { corrections: c })} />)}</ul>
            </div>
            <div className="lg:sticky lg:top-20 lg:self-start">
              <h3 className="mb-2">Source text</h3>
              <ol className="max-h-[70vh] overflow-auto rounded-lg border border-line bg-white py-2 text-[0.9375rem]" tabIndex={0} aria-label="Source text with line numbers">
                {shown.split(/\r?\n/).map((l, i) => <li key={i} id={`src-${i + 1}`} className={`grid grid-cols-[2.75rem_1fr] gap-2 px-2 ${line === i + 1 ? "bg-warm-soft font-semibold" : ""}`}><span className="num select-none text-right text-soft">{i + 1}</span><span className="break-words">{l || "\u00a0"}</span></li>)}
              </ol>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
function Row({ r, callId, onLine, rerun }: { r: Requirement; callId: string; onLine: (n: number) => void; rerun: (c: Record<string, Requirement["type"]>) => void }) {
  const { ws, update } = useWorkspace();
  const key = `${callId}:${normalise(r.text)}`, note = ws.notes[key] ?? {};
  const set = (p: object) => update((w) => ({ notes: { ...w.notes, [key]: { ...w.notes[key], ...p } } }));
  const na = ws.receipts.some((x) => x.item.kind === "not-applicable" && x.item.callId === callId && x.item.subject === r.text.slice(0, 600) && x.decision === "approved");
  const relabel = (type: Requirement["type"]) => { const c = { ...ws.corrections, [normalise(r.text)]: type }; update(() => ({ corrections: c })); rerun(c); };
  return (
    <li className="card" data-requirement={r.id}>
      <p className="flex flex-wrap items-center gap-1.5"><strong className="num mr-1">{r.id}</strong><Tag tone={typeTone(r.type)}>{nice(r.type)}</Tag>{r.knockout && <Tag tone="warn">Knock-out</Tag>}{r.status === "Needs human review" && <Tag tone="warn">Needs human review</Tag>}{r.remembered && <Tag tone="warn">Remembered correction</Tag>}{na && <Tag tone="warn">Not applicable, approved</Tag>}</p>
      <p className="mt-2 break-words">{r.text}</p>
      <p className="mt-1 text-[0.9375rem] text-soft">{r.sourceLines.map((n) => <button key={n} type="button" className="link mr-2" onClick={() => onLine(n)}>Line {n}</button>)}Rule {r.ruleIds.join(", ")}. Found by &ldquo;{r.trigger.replace(/"/g, "")}&rdquo;. {nice(r.category)}. {nice(r.confidence)} confidence.</p>
      <details className="mt-2"><summary className="link cursor-pointer text-[0.9375rem]">Assign, comment or correct{note.comment || note.owner || note.status ? " (edited)" : ""}</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-[0.9375rem]">Owner<select className="field field-sm" value={note.owner ?? r.owner} onChange={(e) => set({ owner: e.target.value })}>{OWNERS.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="text-[0.9375rem]">Status<select className="field field-sm" value={note.status ?? "Open"} onChange={(e) => set({ status: e.target.value })}>{["Open", "In progress", "Done"].map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="text-[0.9375rem]">Label<select className="field field-sm" value={r.type} onChange={(e) => relabel(e.target.value as Requirement["type"])}>{["MANDATORY", "DESIRABLE", "PROHIBITION"].map((o) => <option key={o} value={o}>{nice(o)}</option>)}</select></label>
          <label className="text-[0.9375rem] sm:col-span-3">Comment<input className="field field-sm" maxLength={300} value={note.comment ?? ""} onChange={(e) => set({ comment: e.target.value })} /></label>
        </div>
        {r.type === "MANDATORY" && !na && <div className="mt-3"><RequestApproval kind="not-applicable" callId={callId} label="Ask to mark not applicable" extra={{ requirementId: r.id, reason: note.comment?.slice(0, 300), corrections: engineBody(ws, callId).corrections }} /></div>}
      </details>
    </li>
  );
}
