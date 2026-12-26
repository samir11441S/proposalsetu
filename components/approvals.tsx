"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Receipt, SignedItem } from "@/lib/types";
import { ErrorNote, UseRole } from "./small";
import { Notice, Tag } from "./ui";
import { useWorkspace } from "./workspace";

const when = (s: string) => new Date(s).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
export function Approvals() {
  const { ws, ready, api, update, role } = useWorkspace();
  const [error, setError] = useState<string | null>(null);
  const [latest, setLatest] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false);
  const loadSample = useCallback(async () => { const r = await api<SignedItem>("approvals"); if (r.ok) update((w) => (w.seeded && w.pending.length ? {} : { pending: [r.data, ...w.pending], seeded: true })); else setError(r.error); }, [api, update]);
  useEffect(() => { if (ready && !ws.seeded) loadSample(); }, [ready, ws.seeded, loadSample]);
  const decide = async (s: SignedItem, decision: "approved" | "rejected") => {
    setBusy(true); setError(null);
    const r = await api<{ receipt: Receipt }>("approve", { ...s, decision });
    setBusy(false);
    if (r.ok) { setLatest(r.data.receipt); update((w) => ({ pending: w.pending.filter((p) => p.item.id !== s.item.id), receipts: [r.data.receipt, ...w.receipts] })); } else setError(r.error);
  };
  return (
    <>
      <div className="mb-5"><UseRole role="Approver" label="Use demo admin" />{ready && role !== "Approver" && <p className="mt-2 text-soft">You are using the {role} role, which cannot approve. The server refuses it with a 403 answer.</p>}</div>
      <ErrorNote error={error} />
      {latest && <div className="mb-5" role="status"><Notice tone="good"><strong>{latest.decision === "approved" ? "Approved" : "Rejected"}. Receipt {latest.receiptId}</strong><br />{latest.item.title}. The same entry is now at the top of the <Link className="link" href="/audit">audit log</Link>.</Notice></div>}
      <h2>Waiting for a decision</h2>
      <ul className="mt-3 space-y-3">
        {ws.pending.map((s) => (
          <li key={s.item.id} className="card">
            <h3>{s.item.title}</h3><p className="prose-w mt-1">{s.item.detail}</p>
            <p className="mt-1 text-[0.9375rem] text-soft">{s.item.id}. Prepared by {s.item.preparedBy}, {when(s.item.preparedAt)}. {s.item.ruleIds.length > 0 && `Rule ${s.item.ruleIds.join(", ")}.`}</p>
            <div className="mt-3 flex gap-3"><button type="button" className="btn" disabled={busy || role !== "Approver"} onClick={() => decide(s, "approved")}>Approve</button><button type="button" className="btn btn-2" disabled={busy || role !== "Approver"} onClick={() => decide(s, "rejected")}>Reject</button></div>
          </li>
        ))}
      </ul>
      {ready && ws.seeded && !ws.pending.length && <div className="card"><p>Nothing is waiting. Request an approval from the <Link className="link" href="/app/score">Score</Link> or <Link className="link" href="/app/draft">Draft</Link> page, or bring back the sample item.</p><button type="button" className="btn btn-2 mt-3" onClick={loadSample}>Load the sample item again</button></div>}
      <h2 className="mt-8">Receipts</h2>
      {!ws.receipts.length ? <p className="mt-2 text-soft">No decisions yet.</p> : <ul className="mt-3 space-y-2">{ws.receipts.map((r) => <li key={r.receiptId} className="flex flex-wrap items-center gap-2 border-b border-line pb-2"><strong className="num">{r.receiptId}</strong><Tag tone={r.decision === "approved" ? "good" : "bad"}>{r.decision}</Tag><span className="flex-1 basis-60">{r.item.title}</span><span className="text-soft">{r.approvedBy}, {when(r.at)}</span></li>)}</ul>}
    </>
  );
}
