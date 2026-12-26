"use client";
import { useState } from "react";
import type { CallItem } from "@/lib/call-list";
import { ErrorNote } from "../small";
import { Notice, Table, Tag } from "../ui";
import { useWorkspace } from "../workspace";
import { CallPicker, longDate, useEngine } from "./shared";

const tone = (s: string) => (s === "Valid" ? "good" : s === "Expires soon after deadline" || s === "Needs human review" ? "warn" : "bad") as "good" | "warn" | "bad";
export function Documents({ calls }: { calls: CallItem[] }) {
  const { ready } = useWorkspace();
  const { out, busy, error, run, clear } = useEngine("documents");
  const [id, setId] = useState("coastal");
  const [taka, setTaka] = useState("4000000");
  const amount = Number(taka.replace(/,/g, ""));
  const valid = taka.trim() !== "" && Number.isFinite(amount) && amount >= 0;
  return (
    <>
      <CallPicker calls={calls} value={id} onChange={(v) => { setId(v); clear(); }} />
      <button type="button" className="btn" disabled={busy || !ready} onClick={() => run(id, valid ? { foreignDonationTaka: amount } : {})}>{busy ? "Checking" : "Check documents"}</button>
      <ErrorNote error={error} />
      {!out && !error && <p className="mt-4 text-soft">Ten documents are in the register of Nodi Alo Foundation. Click to compare them with the deadline.</p>}
      {out && (
        <div className="mt-6" aria-live="polite">
          <p className="mb-3"><strong>Deadline used:</strong> {out.analysis.deadline.dhaka ?? "not found"}. {out.docs.filter((d) => d.status !== "Valid").length} of {out.docs.length} documents need attention.</p>
          {out.analysis.deadline.conflict && <div className="mb-3"><Notice tone="warn">This call has two deadlines. The earlier one is used here (DL-03).</Notice></div>}
          <Table label="Document check" head={["Document", "Expires", "Result", "Reason", "Asked for by", "Rule"]} rows={[...out.docs].sort((a, b) => Number(a.status === "Valid") - Number(b.status === "Valid")).map((d) => [<strong key="n">{d.name}</strong>, <span key="e" className="num whitespace-nowrap">{d.expiresOn ? longDate(d.expiresOn) : "No date"}</span>, <Tag key="t" tone={tone(d.status)}>{d.status}</Tag>, d.reason, d.askedBy.join(", ") || "Not named in this call", d.ruleIds.join(", ")])} />
        </div>
      )}
      <section className="card mt-8">
        <h2>Foreign donations: is approval needed first?</h2>
        <p className="prose-w mt-1">Foreign-funded NGO projects go through the NGO Affairs Bureau on form FD-6. Enter the total foreign donations expected in one year.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3"><label>Amount in Taka<input className="field num" inputMode="numeric" value={taka} onChange={(e) => setTaka(e.target.value)} aria-invalid={!valid} /></label><button type="button" className="btn btn-2" disabled={!valid || busy || !ready} onClick={() => run(id, { foreignDonationTaka: amount })}>Check amount</button></div>
        {!valid && <p className="mt-2 text-red">Enter a number, for example 4000000.</p>}
        {out?.fd6 && <div className="mt-3"><Notice tone="warn">{out.fd6.note} <strong>Rule {out.fd6.ruleId}, status {out.fd6.status}.</strong> Please confirm with the Bureau or a lawyer.</Notice></div>}
      </section>
    </>
  );
}
