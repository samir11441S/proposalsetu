"use client";
import { useState } from "react";
import type { CallItem } from "@/lib/call-list";
import { ErrorNote } from "../small";
import { Notice } from "../ui";
import { useWorkspace } from "../workspace";
import { CallPicker, RequestApproval, useEngine } from "./shared";

export function ScorePage({ calls }: { calls: CallItem[] }) {
  const { ready } = useWorkspace();
  const { out, busy, error, run, clear } = useEngine("score");
  const [id, setId] = useState("ict");
  const [added, setAdded] = useState<string[]>([]);
  const [before, setBefore] = useState<string | null>(null);
  const s = out?.score;
  const needsEgp = out?.docs.some((d) => d.type === "egp" && d.status === "Missing" && d.askedBy.length > 0);
  const calc = (docs: string[]) => { setBefore(s && docs.length !== added.length ? `${s.decision}, ${s.score} points` : null); setAdded(docs); return run(id, { addedDocs: docs }); };
  const color = s?.decision === "GO" ? "bg-green" : s?.decision === "CONDITIONAL" ? "bg-warm" : "bg-red";
  return (
    <>
      <CallPicker calls={calls} value={id} onChange={(v) => { setId(v); setAdded([]); setBefore(null); clear(); }} />
      <button type="button" className="btn" disabled={busy || !ready} onClick={() => calc(added)}>{busy ? "Calculating" : "Calculate"}</button>
      <ErrorNote error={error} />
      {!s && !error && <p className="mt-4 text-soft">The score appears here with the points lost and the reason for each.</p>}
      {s && out && (
        <div className="mt-6" aria-live="polite">
          <div className={`flex flex-wrap items-baseline gap-x-6 gap-y-1 rounded-xl p-5 text-white ${color}`}><p className="text-4xl font-semibold">{s.decision}</p><p className="num text-2xl">{s.score} of 100</p>{before && <p>Before: {before}</p>}</div>
          {s.knockouts.map((k) => <div key={k.requirementId} className="mt-4"><Notice tone="bad"><strong>Knock-out failed: {k.requirementId}.</strong> {k.text} {k.reason} Rules {k.ruleIds.join(", ")}. No score can override this.</Notice></div>)}
          {s.cap && <div className="mt-4"><Notice tone="warn"><strong>Held at CONDITIONAL.</strong> The score alone would be a GO, but these must be fixed first (rule {s.cap.ruleId}):<ul className="mt-1 list-disc pl-6">{s.cap.reasons.map((r) => <li key={r.text}>{r.text} Rule {r.ruleIds.join(", ")}.</li>)}</ul></Notice></div>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {needsEgp && <button type="button" className="btn btn-warm" disabled={busy} onClick={() => calc([...added, "egp"])}>Add e-GP registration</button>}
            {added.includes("egp") && <><Notice tone="good">e-GP registration added as a trial. Your document register is not changed.</Notice><button type="button" className="link" onClick={() => calc([])}>Take it out again</button></>}
          </div>
          <h2 className="mt-8">Where the points went</h2>
          <ul className="mt-3 space-y-3">
            {s.parts.map((p) => (
              <li key={p.key} className="card">
                <div className="flex flex-wrap justify-between gap-2"><h3>{p.label}</h3><p className="num"><strong>{p.points}</strong> of {p.max}{p.lost > 0 && <span className="text-red">, lost {p.lost}</span>}</p></div>
                <div className="my-2 h-2 rounded bg-mint" aria-hidden="true"><div className="h-2 rounded bg-green" style={{ width: `${p.max ? (p.points / p.max) * 100 : 0}%` }} /></div>
                <p>{p.why}</p>
              </li>
            ))}
          </ul>
          {s.fixes.length > 0 && <><h2 className="mt-8">Fix before you submit</h2><ul className="prose-w mt-2 list-disc space-y-1 pl-6">{s.fixes.map((f) => <li key={f}>{f}</li>)}</ul></>}
          <p className="mt-4 text-soft">Scored as of {s.asOf.slice(0, 10)}. 80 or more is GO, 60 to 79 is CONDITIONAL, below 60 is NO-GO. A missing or expired mandatory document, or a failed budget rule, holds a GO at CONDITIONAL. This is advice until an approver signs it.</p>
          <div className="mt-4"><RequestApproval key={`${id}-${s.decision}-${s.score}`} kind="go-no-go" callId={id} label="Request final decision" extra={{ addedDocs: added }} /></div>
        </div>
      )}
    </>
  );
}
