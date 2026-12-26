"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/types";
import { Notice } from "./ui";
import { download, useWorkspace } from "./workspace";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [msg, setMsg] = useState("");
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" className="btn btn-2 btn-sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setMsg("Copied"); } catch { setMsg("Could not copy. Select the text and copy it."); } }}>{label}</button>
      <span role="status" className="text-sm text-soft">{msg}</span>
    </span>
  );
}
export function UseRole({ role, label }: { role: Role; label: string }) {
  const { setRole, role: now, ready } = useWorkspace();
  const [failed, setFailed] = useState(false);
  if (ready && now === role) return <p className="tag !bg-mint !text-deep">You are using the {role} role</p>;
  return <span><button type="button" className="btn btn-warm" onClick={async () => setFailed(!(await setRole(role)))}>{label}</button>{failed && <span className="ml-2 text-red">Could not switch role. Try again.</span>}</span>;
}
export function DemoStart({ role }: { role: "Officer" | "Approver" }) {
  const { setRole, update, ready } = useWorkspace();
  const [state, setState] = useState<"wait" | "ok" | "fail">("wait");
  const started = useRef(false);
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    setRole(role).then((ok) => setState(ok ? "ok" : "fail"));
    if (role === "Officer") update(() => ({ tour: 0 }));
  }, [ready, role, setRole, update]);
  const go = role === "Officer" ? ["/app/analyze", "Start step 1: Analyse"] : ["/admin", "Open admin"];
  return (
    <div className="card mt-6">
      <p role="status" className="mb-3">{state === "wait" ? "Setting your demo role." : state === "ok" ? <>You are now <strong>{role === "Officer" ? "the proposal officer" : "the approver and admin"}</strong>.</> : "The role could not be set. You can still look around, and try again from this page."}</p>
      <Link className="btn btn-warm" href={go[0]}>{go[1]}</Link>
      {role === "Approver" && <Link className="btn btn-2 ml-2" href="/admin/approvals">See waiting approvals</Link>}
    </div>
  );
}
export function DataButtons() {
  const { ws, reset, ready } = useWorkspace();
  const [msg, setMsg] = useState("");
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" disabled={!ready} onClick={() => { download("proposalsetu-my-data.json", JSON.stringify(ws, null, 2), "application/json"); setMsg("Your data file is downloading."); }}>Export my data</button>
        <button type="button" className="btn btn-2" disabled={!ready} onClick={() => { if (confirm("Delete your workspace from this browser? This cannot be undone.")) { reset(); setMsg("Your workspace was deleted from this browser."); } }}>Delete my data</button>
      </div>
      <p role="status" className="mt-3">{msg}</p>
      <p className="text-soft">Right now this browser holds {ws.events.length} log entries, {ws.receipts.length} receipts and {Object.keys(ws.corrections).length} remembered corrections.</p>
    </div>
  );
}
export function Deck({ slides, name }: { slides: { title: string; body: React.ReactNode }[]; name: string }) {
  const [i, setI] = useState(0);
  const go = (n: number) => setI((x) => Math.max(0, Math.min(slides.length - 1, x + n)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select,[role=region]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
      if (e.key === "Home") setI(0);
      if (e.key === "End") setI(slides.length - 1);
    };
    addEventListener("keydown", onKey); return () => removeEventListener("keydown", onKey);
  });
  return (
    <div aria-roledescription="slides" aria-label={name}>
      {slides.map((s, n) => (
        <section key={s.title} hidden={n !== i} aria-label={`Slide ${n + 1} of ${slides.length}`} className="min-h-[60vh] rounded-xl bg-deep p-6 text-white sm:p-12">
          <h2 className="!text-[clamp(1.6rem,1.2rem+2vw,2.6rem)]">{s.title}</h2>
          <div className="mt-6 max-w-4xl space-y-4 text-[1.125rem] sm:text-[1.25rem]">{s.body}</div>
        </section>
      ))}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className="btn btn-2" onClick={() => go(-1)} disabled={i === 0}>Previous</button>
        <button type="button" className="btn" onClick={() => go(1)} disabled={i === slides.length - 1}>Next</button>
        <p className="num" aria-live="polite">Slide {i + 1} of {slides.length}</p>
        <p className="ml-auto hidden text-soft sm:block">Use the left and right arrow keys</p>
      </div>
    </div>
  );
}
export function ErrorNote({ error }: { error: string | null }) { return error ? <div className="my-4"><Notice tone="bad">{error}</Notice></div> : null; }
