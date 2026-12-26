"use client";
import { useState } from "react";
import type { CallItem } from "@/lib/call-list";
import type { BudgetInput } from "@/lib/types";
import { ErrorNote, UseRole } from "../small";
import { Notice, Tag } from "../ui";
import { useWorkspace } from "../workspace";
import { CallPicker, useEngine } from "./shared";

const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export function BudgetPage({ calls, budgets }: { calls: CallItem[]; budgets: Record<string, BudgetInput> }) {
  const { ready, role } = useWorkspace();
  const { out, busy, error, run, clear } = useEngine("budget");
  const [id, setId] = useState("coastal");
  const [form, setForm] = useState<BudgetInput>(budgets.coastal);
  const canEdit = role !== "Officer";
  const b = out?.budget;
  const pick = (v: string) => { setId(v); setForm(budgets[v] ?? { ...budgets.messy, statedTotal: 0, claimedIndirect: 0, lines: [{ label: "Staff", category: "personnel", amount: 0 }] }); clear(); };
  const money = (v: string) => Math.max(0, Number(v.replace(/[^\d.]/g, "")) || 0);
  const line = (i: number, amount: number) => setForm((f) => ({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, amount } : l)) }));
  return (
    <>
      <CallPicker calls={calls} value={id} onChange={pick} />
      {id !== "own" && <button type="button" className="btn" disabled={busy || !ready} onClick={() => { setForm(budgets[id]); run(id); }}>{busy ? "Checking" : "Check sample budget"}</button>}
      <ErrorNote error={error} />
      {b && (
        <div className="mt-6" aria-live="polite">
          {b.allowedIndirect !== null && <dl className="grid gap-3 sm:grid-cols-3">{[["Allowed indirect", b.allowedIndirect, ""], ["Claimed", b.claimedIndirect, ""], ["Over by", b.overBy ?? 0, b.overBy ? "!bg-red-soft !border-[#e5b5b0]" : ""]].map(([l, v, c]) => <div key={l as string} className={`card ${c}`}><dt className="text-soft">{l}</dt><dd className="num text-2xl font-semibold">{b.currency}{num(v as number)}</dd></div>)}</dl>}
          <ul className="mt-4 space-y-2">{b.checks.map((c) => <li key={c.ruleId}><Notice tone={c.result === "pass" ? "good" : c.result === "warn" ? "warn" : "bad"}><strong>{c.ruleId} {c.result === "pass" ? "passed" : c.result === "warn" ? "warning" : "failed"}.</strong> {c.text}</Notice></li>)}</ul>
          <h2 className="mt-6">The steps</h2>
          <ol className="num mt-2 list-decimal space-y-1 rounded-lg border border-line bg-white p-4 pl-10">{b.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      )}
      <section className="card mt-8">
        <h2>Budget lines <Tag>{form.currency.trim()}</Tag></h2>
        <p className="prose-w mt-1 text-soft">{canEdit ? "Change any figure, then check it. The rules never edit your numbers." : "Changing figures is a finance task. Switch role to try your own numbers."}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {form.lines.map((l, i) => <label key={`${id}-${l.label}`} className="text-[0.9375rem]">{l.label}<input className="field num" inputMode="decimal" disabled={!canEdit} value={num(l.amount)} onChange={(e) => line(i, money(e.target.value))} /></label>)}
          <label className="text-[0.9375rem]">Claimed indirect cost<input className="field num" inputMode="decimal" disabled={!canEdit} value={num(form.claimedIndirect)} onChange={(e) => setForm((f) => ({ ...f, claimedIndirect: money(e.target.value) }))} /></label>
          <label className="text-[0.9375rem]">Stated total<input className="field num" inputMode="decimal" disabled={!canEdit} value={num(form.statedTotal)} onChange={(e) => setForm((f) => ({ ...f, statedTotal: money(e.target.value) }))} /></label>
        </div>
        <div className="mt-4">{canEdit ? <button type="button" className="btn btn-2" disabled={busy || !ready} onClick={() => run(id, { budget: form })}>Check my figures</button> : <UseRole role="Finance" label="Use demo finance" />}</div>
      </section>
    </>
  );
}
