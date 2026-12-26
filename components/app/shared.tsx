"use client";
import { useCallback, useState } from "react";
import type { CallItem } from "@/lib/call-list";
import type { Analysis, AuditEvent, BudgetInput, BudgetResult, DocCheck, DraftSection, Plan, Score, SignedItem } from "@/lib/types";
import { Notice } from "../ui";
import { engineBody, useWorkspace } from "../workspace";
import Link from "next/link";

export interface Out { analysis: Analysis; asOf: string; events: AuditEvent[]; docs: DocCheck[]; budget: BudgetResult | null; budgetInput: BudgetInput | null; draft: DraftSection[]; score: Score; plan: Plan; ics: string | null; fd6: { note: string; ruleId: string; status: string } | null }

export function CallPicker({ calls, value, onChange, own }: { calls: CallItem[]; value: string; onChange: (id: string) => void; own?: boolean }) {
  const { ws } = useWorkspace();
  const all = [...calls, ...(own || ws.ownText ? [{ id: "own", title: "Your own text", about: "Paste a call or choose a .txt file", language: "" }] : [])];
  return (
    <fieldset className="mb-4">
      <legend className="mb-2 font-semibold">Choose a call</legend>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {all.map((c) => (
          <label key={c.id} className={`flex cursor-pointer gap-3 rounded-lg border bg-white p-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-warm ${value === c.id ? "border-green ring-1 ring-green" : "border-line hover:border-green"}`}>
            <input type="radio" name="call" className="mt-1.5 accent-[#17644c]" checked={value === c.id} onChange={() => onChange(c.id)} />
            <span><span className="font-semibold">{c.title}</span><br /><span className="text-[0.9375rem] text-soft">{c.about}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
/** Calls one engine step and keeps loading and error state. */
export function useEngine(action: string) {
  const { api, ws } = useWorkspace();
  const [out, setOut] = useState<Out | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (callId: string, extra: Record<string, unknown> = {}) => {
    setBusy(true); setError(null);
    const r = await api<Out>(action, { ...engineBody(ws, callId), ...extra });
    setBusy(false);
    if (r.ok) setOut(r.data); else { setOut(null); setError(r.error); }
    return r.ok ? r.data : null;
  }, [api, ws, action]);
  return { out, busy, error, run, clear: () => { setOut(null); setError(null); } };
}
export function RequestApproval({ kind, callId, label, extra }: { kind: string; callId: string; label: string; extra?: Record<string, unknown> }) {
  const { api, ws, update, role } = useWorkspace();
  const [state, setState] = useState<{ ok?: string; error?: string; busy?: boolean }>({});
  return (
    <div>
      <button type="button" className="btn btn-warm" disabled={state.busy} onClick={async () => {
        setState({ busy: true });
        const r = await api<SignedItem>("approvals", { ...engineBody(ws, callId), kind, ...extra });
        if (r.ok) { update((w) => ({ pending: [r.data, ...w.pending] })); setState({ ok: r.data.item.title }); } else setState({ error: r.error });
      }}>{label}</button>
      {state.ok && <div className="mt-3"><Notice tone="good">Sent for approval: {state.ok}. A different person must decide. <Link className="link" href="/admin/approvals">Open approvals</Link></Notice></div>}
      {state.error && <div className="mt-3"><Notice tone="bad">{state.error}{role === "Approver" && <> <Link className="link" href="/demo-user">Switch to the officer</Link></>}</Notice></div>}
    </div>
  );
}
export const typeTone = (t: string) => (t === "MANDATORY" ? "good" : t === "PROHIBITION" ? "bad" : "plain") as "good" | "bad" | "plain";
export const nice = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase();
export const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
