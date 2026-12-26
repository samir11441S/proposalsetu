"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CallItem } from "@/lib/call-list";
import { OWNERS } from "@/lib/types";
import { Notice, Tag } from "../ui";
import { engineBody, useWorkspace } from "../workspace";
import { longDate, type Out } from "./shared";

export function Board({ calls }: { calls: CallItem[] }) {
  const { ready, api, ws, update } = useWorkspace();
  const [data, setData] = useState<{ call: CallItem; out: Out }[] | null>(null);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    Promise.all(calls.map(async (call) => { const r = await api<Out>("timeline", engineBody(ws, call.id)); return r.ok ? { call, out: r.data } : null; })).then((r) => { const ok = r.filter((x) => x !== null); setData(ok); setFailed(ok.length < calls.length); });
  }, [ready, api, calls, ws]);
  if (!data) return <p className="text-soft">Loading the board.</p>;
  const sorted = data.filter((d) => d.out.analysis.deadline.utc).sort((a, b) => a.out.analysis.deadline.utc!.localeCompare(b.out.analysis.deadline.utc!));
  const next = sorted[0];
  const tasks = data.flatMap(({ call, out }) => out.plan.tasks.map((t) => ({ ...t, call, key: `task:${call.id}:${t.title}` })));
  const done = tasks.filter((t) => ws.notes[t.key]?.status === "Done").length;
  return (
    <>
      {failed && <div className="mb-4"><Notice tone="bad">Some calls could not be loaded. Reload the page to try again.</Notice></div>}
      {next && <div className="rounded-xl bg-deep p-5 text-white"><p>Next deadline</p><p className="text-xl font-semibold">{next.call.title}</p><p className="num text-2xl font-semibold sm:text-3xl">{next.out.analysis.deadline.dhaka}</p><p className="num text-[#d5e5dc]">{next.out.analysis.deadline.local}</p><Link className="btn btn-2 mt-3" href="/app/timeline">Open the timeline</Link></div>}
      <h2 className="mt-8">Calls</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">{sorted.map(({ call, out }) => <li key={call.id} className="card"><h3>{call.title}</h3><p className="mt-1 flex flex-wrap items-center gap-2"><Tag tone={out.score.decision === "GO" ? "good" : out.score.decision === "CONDITIONAL" ? "warn" : "bad"}>{out.score.decision}</Tag><span className="num">{out.score.score} of 100</span><span>{out.analysis.requirements.length} requirements</span></p><p className="num text-soft">{out.analysis.deadline.dhaka}</p></li>)}</ul>
      <h2 className="mt-8">Open tasks</h2>
      <p className="text-soft">{done} of {tasks.length} done. Tick a task when it is finished. To assign or comment on one requirement, open <Link className="link" href="/app/analyze">Analyse</Link>.</p>
      <div className="mt-3 grid gap-4 lg:grid-cols-3">
        {OWNERS.map((o) => (
          <section key={o} className="card"><h3>{o}</h3><ul className="mt-2 space-y-2">
            {tasks.filter((t) => t.owner === o).map((t) => { const isDone = ws.notes[t.key]?.status === "Done"; return <li key={t.key}><label className="flex cursor-pointer gap-2 border-t border-line pt-2"><input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-[#17644c]" checked={isDone} onChange={(e) => update((w) => ({ notes: { ...w.notes, [t.key]: { status: e.target.checked ? "Done" : "Open" } } }))} /><span className={isDone ? "text-soft line-through" : ""}>{t.title}<span className="num block text-[0.9063rem] text-soft">{t.call.title}{t.due && `, by ${longDate(t.due)}`}</span></span></label></li>; })}
            {!tasks.some((t) => t.owner === o) && <li className="text-soft">Nothing open.</li>}
          </ul></section>
        ))}
      </div>
    </>
  );
}
