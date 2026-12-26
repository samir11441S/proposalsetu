"use client";
import Link from "next/link";
import { useState } from "react";
import { DEFAULT_CONFIG, DEFAULT_WEIGHTS, type EngineConfig, type Rule, type Weights } from "@/lib/types";
import { ErrorNote, UseRole } from "./small";
import { Notice, Tag } from "./ui";
import { useWorkspace, type Workspace } from "./workspace";

const LABELS: Record<keyof Weights, string> = { eligibility: "Eligibility", documents: "Documents", budget: "Budget", time: "Time left", draft: "Draft completeness" };
export function AdminPanel({ rules }: { rules: Rule[] }) {
  const { ready, ws } = useWorkspace();
  if (!ready) return <p className="text-soft">Loading settings.</p>;
  return <Settings key={ws.signedConfig?.sig ?? "default"} rules={rules} start={ws.signedConfig?.config ?? DEFAULT_CONFIG} />;
}
function Settings({ rules, start }: { rules: Rule[]; start: EngineConfig }) {
  const { api, update, role, reset, ws } = useWorkspace();
  const [off, setOff] = useState(start.rulesOff);
  const [weights, setWeights] = useState<Weights>(start.weights);
  const [error, setError] = useState<string | null>(null);
  const can = role === "Approver";
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  const saved = JSON.stringify([start.rulesOff, start.weights]) === JSON.stringify([off, weights]);
  const save = async () => { const r = await api<{ signedConfig: Workspace["signedConfig"] }>("config", { rulesOff: off, weights }); if (r.ok) { setError(null); update(() => ({ signedConfig: r.data.signedConfig })); } else setError(r.error); };
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">{can ? <Tag tone="good">You can edit</Tag> : <><Notice>Read-only view. Switch to the admin role to change settings.</Notice><UseRole role="Approver" label="Use demo admin" /></>}</div>
      <section className="card"><h2>Score weights</h2><p className="text-soft">The five weights must total 100.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-5">{(Object.keys(LABELS) as (keyof Weights)[]).map((k) => <label key={k} className="text-[0.9375rem]">{LABELS[k]}<input type="number" min={0} max={100} className="field num" disabled={!can} value={weights[k]} onChange={(e) => setWeights({ ...weights, [k]: Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0))) })} /></label>)}</div>
        <p className={`num mt-3 font-semibold ${total === 100 ? "" : "text-red"}`} role="status">Total {total}{total === 100 ? "" : `. ${total > 100 ? `Take away ${total - 100}` : `Add ${100 - total}`} to save.`}</p></section>
      <section className="mt-6"><h2>Rules</h2><p className="mb-3 text-soft">Untick a rule and save. The next analysis runs without it. Rules marked Verify need a professional to confirm them.</p>
        <ul className="grid gap-2 md:grid-cols-2">{rules.map((r) => <li key={r.id}><label className={`flex h-full gap-3 rounded-lg border border-line bg-white p-3 ${can ? "cursor-pointer" : ""}`}><input type="checkbox" className="mt-1.5 h-5 w-5 shrink-0 accent-[#17644c]" disabled={!can} checked={!off.includes(r.id)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== r.id) : [...off, r.id])} /><span><strong>{r.id}</strong> {r.status === "Verify" && <Tag tone="warn">Verify</Tag>} {off.includes(r.id) && <Tag tone="bad">Off</Tag>}<br />{r.text}<span className="block text-[0.9063rem] text-soft">{r.source}. {r.jurisdiction}. Checked {r.lastChecked}.</span></span></label></li>)}</ul></section>
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-3 border-t border-line bg-paper py-3">
        <button type="button" className="btn" disabled={!can || total !== 100 || saved} onClick={save}>Save rules and weights</button>
        <button type="button" className="btn btn-2" disabled={!can} onClick={() => { setOff([]); setWeights(DEFAULT_WEIGHTS); }}>Back to defaults</button>
        <span role="status">{saved ? (ws.signedConfig ? <>Saved. <Link className="link" href="/app/analyze">Run an analysis</Link></> : "Default settings are in use.") : "Not saved yet."}</span>
      </div>
      <ErrorNote error={error} />
      <section className="card mt-8"><h2>Reset demo</h2><p className="prose-w my-2">Removes rule changes, corrections, approvals, comments and the log from this browser. The sample data stays.</p><button type="button" className="btn btn-2" onClick={() => { if (confirm("Reset the demo in this browser? This cannot be undone.")) reset(); }}>Reset demo</button></section>
    </>
  );
}
