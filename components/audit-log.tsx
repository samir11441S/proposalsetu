"use client";
import { useState } from "react";
import { ErrorNote, UseRole } from "./small";
import { Notice, Table } from "./ui";
import { download, useWorkspace } from "./workspace";

export function AuditLog() {
  const { ws, ready, role } = useWorkspace();
  const [q, setQ] = useState(""), [agent, setAgent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const agents = [...new Set(ws.events.map((e) => e.agent))];
  const rows = ws.events.filter((e) => (!agent || e.agent === agent) && JSON.stringify(e).toLowerCase().includes(q.toLowerCase()));
  const exportCsv = async () => {
    setError(null);
    try {
      const r = await fetch("/api/export", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ events: rows }) });
      if (r.ok) download("proposalsetu-audit.csv", await r.blob()); else setError((await r.json()).error);
    } catch { setError("No connection to the server. Try again."); }
  };
  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="flex-1 basis-52">Search<input className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rule, result or receipt" /></label>
        <label>Agent<select className="field" value={agent} onChange={(e) => setAgent(e.target.value)}><option value="">All</option>{agents.map((a) => <option key={a}>{a}</option>)}</select></label>
        {role === "Approver" ? <button type="button" className="btn" disabled={!rows.length} onClick={exportCsv}>Export CSV</button> : <UseRole role="Approver" label="Use demo admin to export" />}
      </div>
      <ErrorNote error={error} />
      {!ready ? <p className="text-soft">Loading the log.</p> : !ws.events.length ? <Notice>No decisions in this browser yet. Run an analysis or approve an item and it will show here.</Notice> : !rows.length ? <Notice>Nothing matches your filter.</Notice> :
        <Table label="Decision log" head={["Time", "Role", "Agent", "Action", "Rules", "Input hash", "Result", "Confidence"]} rows={rows.map((e) => [<span key="t" className="num whitespace-nowrap">{new Date(e.time).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "medium" })}</span>, e.role, e.agent, e.action, e.ruleIds.join(", "), <code key="h" className="text-sm">{e.inputHash}</code>, <span key="r" className="block min-w-56">{e.result}</span>, e.confidence])} />}
    </>
  );
}
export function RoleCheck() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = async () => {
    try {
      // No cookie is sent, so the server treats this request as an Officer.
      const r = await fetch("/api/approve", { method: "POST", credentials: "omit", headers: { "content-type": "application/json" }, body: "{}" });
      const d = await r.json();
      setMsg({ ok: r.status === 403, text: `The server answered ${r.status}: ${d.error}` });
    } catch { setMsg({ ok: false, text: "No connection to the server. Try again." }); }
  };
  return <div><button type="button" className="btn btn-2" onClick={run}>Call the approve address as an Officer</button>{msg && <div className="mt-3" role="status"><Notice tone={msg.ok ? "good" : "bad"}>{msg.text}</Notice></div>}</div>;
}
