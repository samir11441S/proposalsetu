"use client";
import { useState } from "react";
import type { CallItem } from "@/lib/call-list";
import { CopyButton, ErrorNote } from "../small";
import { Notice, Tag } from "../ui";
import { download, useWorkspace } from "../workspace";
import { CallPicker, RequestApproval, useEngine } from "./shared";

export function DraftPage({ calls, kb }: { calls: CallItem[]; kb: { id: string; title: string; owner: string; lastReviewed: string }[] }) {
  const { ready } = useWorkspace();
  const { out, busy, error, run, clear } = useEngine("draft");
  const [id, setId] = useState("coastal");
  const d = out?.draft;
  const plain = d?.map((s) => `${s.title}\n\n${s.text}\n\nAnswers: ${s.requirementIds.join(", ") || "none"}`).join("\n\n\n") ?? "";
  return (
    <>
      <CallPicker calls={calls} value={id} onChange={(v) => { setId(v); clear(); }} />
      <button type="button" className="btn" disabled={busy || !ready} onClick={() => run(id)}>{busy ? "Building" : "Build draft"}</button>
      <ErrorNote error={error} />
      {!d && !error && <p className="mt-4 text-soft">Twelve approved knowledge blocks are loaded, KB-01 to KB-12.</p>}
      {d && out && (
        <div className="mt-6" aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center gap-3"><p>{d.filter((s) => s.approvedContent).length} of {d.length} sections have approved content.</p><CopyButton text={plain} label="Copy draft" /><button type="button" className="btn btn-2 btn-sm" onClick={() => download(`draft-${id}.txt`, plain)}>Download .txt</button></div>
          <ol className="space-y-4">
            {d.map((s, i) => (
              <li key={s.id} className="card">
                <h2 className="flex flex-wrap items-center gap-2">{i + 1}. {s.title} {s.knowledgeIds.map((k) => <Tag key={k} tone="good">{k}</Tag>)}</h2>
                {s.approvedContent ? s.text.split("\n\n").map((p) => <p key={p} className="prose-w mt-2">{p}</p>) : <div className="mt-2"><Notice tone="warn"><strong>{s.text}</strong></Notice></div>}
                <details className="mt-3"><summary className="link cursor-pointer text-[0.9375rem]">Why this text? {s.requirementIds.length} requirements answered here</summary>
                  <ul className="mt-2 space-y-1 text-[0.9375rem]">{s.matches.map((m) => { const k = kb.find((x) => x.id === m.id)!; return <li key={m.id}><strong>{m.id} {k.title}</strong>: match score {m.score}, owner {k.owner}, last reviewed {k.lastReviewed}</li>; })}{!s.matches.length && <li>No knowledge block reached the minimum match score of 4.</li>}
                    {out.analysis.requirements.filter((r) => s.requirementIds.includes(r.id)).map((r) => <li key={r.id}>{r.id}, line {r.sourceLines.join(", ")}: {r.text}</li>)}</ul></details>
              </li>
            ))}
          </ol>
          <div className="mt-6"><RequestApproval key={id} kind="ready-to-submit" callId={id} label="Request approval" /></div>
          <p className="mt-2 text-soft">An approver marks the proposal ready to submit. You then upload it to the funder&rsquo;s portal yourself.</p>
        </div>
      )}
    </>
  );
}
