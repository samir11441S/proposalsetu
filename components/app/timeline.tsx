"use client";
import { useEffect, useRef, useState } from "react";
import type { CallItem } from "@/lib/call-list";
import { ErrorNote } from "../small";
import { Notice, Tag } from "../ui";
import { download, useWorkspace } from "../workspace";
import { CallPicker, longDate, RequestApproval, useEngine } from "./shared";

export function Timeline({ calls }: { calls: CallItem[] }) {
  const { ready, ws } = useWorkspace();
  const { out, busy, error, run } = useEngine("timeline");
  const [id, setId] = useState("coastal");
  const first = useRef(false);
  useEffect(() => { if (ready && !first.current) { first.current = true; run("coastal"); } }, [ready, run]);
  const d = out?.analysis.deadline, ms = out?.plan.milestones ?? [];
  const confirmed = ws.receipts.find((r) => r.item.kind === "deadline-conflict" && r.item.callId === id && r.item.subject === d?.utc);
  return (
    <>
      <CallPicker calls={calls} value={id} onChange={(v) => { setId(v); run(v); }} />
      <ErrorNote error={error} />
      {busy && !out && <p className="text-soft">Working out the dates.</p>}
      {out && d && (
        <div aria-live="polite">
          <div className="rounded-xl bg-deep p-5 text-white">
            {d.local ? <><p>Submit before</p><p className="num text-2xl font-semibold sm:text-3xl">{d.dhaka}</p><p className="num mt-1 text-[1.125rem]">{d.local} (funder&rsquo;s time)</p><p className="mt-2 text-[#d5e5dc]">From line {d.sourceLines.join(", ")}. Rules {d.ruleIds.join(", ")}.</p></> : <p className="text-xl font-semibold">No deadline found. Ask a person to read the call.</p>}
          </div>
          {d.notes.length > 0 && <div className="mt-4 space-y-3"><Notice tone={d.conflict && !confirmed ? "bad" : "warn"}>{d.notes.join(" ")}{d.others.map((o) => <span key={o.line} className="block">Also stated on line {o.line}: {o.local}.</span>)}{confirmed && <span className="block font-semibold">{confirmed.decision === "approved" ? "Confirmed" : "Rejected"} by an approver, receipt {confirmed.receiptId}.</span>}</Notice>{d.conflict && !confirmed && <RequestApproval key={id} kind="deadline-conflict" callId={id} label="Ask an approver to confirm" />}</div>}
          {ms.length > 0 && <>
            <h2 className="mt-8">Milestones</h2>
            <ol className="mt-3 border-l-[3px] border-green pl-5">
              {ms.map((m) => <li key={m.key} className="relative pb-5 before:absolute before:-left-[1.85rem] before:top-1.5 before:h-3.5 before:w-3.5 before:rounded-full before:border-[3px] before:border-paper before:bg-warm"><p className="num font-semibold">{m.weekday}, {longDate(m.date)}</p><p>{m.name} <Tag>{m.owner}</Tag> {m.past && <Tag tone="bad">Date has passed</Tag>}</p>{m.movedFrom && <p className="text-[0.9375rem] text-soft">Moved earlier from {m.movedFrom.split(" ")[0]} {longDate(m.movedFrom.split(" ")[1])} (rule DL-02)</p>}</li>)}
            </ol>
            {out.ics && <button type="button" className="btn" onClick={() => download(`proposalsetu-${id}.ics`, out.ics!, "text/calendar;charset=utf-8")}>Download calendar file</button>}
          </>}
          <h2 className="mt-8">Tasks from this call</h2>
          <ul className="mt-3 space-y-2">{out.plan.tasks.map((t) => <li key={t.title} className="flex flex-wrap items-center gap-2 border-b border-line pb-2"><span className="flex-1 basis-60">{t.title}</span><Tag>{t.owner}</Tag><span className="num text-soft">{t.due ? `by ${longDate(t.due)}` : "no date"}</span></li>)}</ul>
          {!out.plan.tasks.length && <p className="text-soft">No open tasks.</p>}
        </div>
      )}
    </>
  );
}
