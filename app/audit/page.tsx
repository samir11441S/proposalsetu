import type { Metadata } from "next";
import { AuditLog, RoleCheck } from "@/components/audit-log";
import { PageHead, pct, Section, Table, Tag } from "@/components/ui";
import live from "@/data/results/live-checks.json";
import { evaluateAll } from "@/lib/evaluate";
export const metadata: Metadata = { title: "Audit" };
const checks = live.checks as { time: string; test: string; pass: boolean; method: string; detail?: string }[];
export default function Page() {
  const e = evaluateAll(), b = evaluateAll(false);
  return (
    <>
      <PageHead title="Every decision, and how well the engine does">The log lists each decision made in this browser, newest first. Below it are the measured recall and the saved test results.</PageHead>
      <h2 className="mb-3">Decision log</h2>
      <AuditLog />
      <Section title="Measured recall">
        <p className="prose-w mb-3">The engine finds <strong>{e.overall.found} of {e.overall.mandatory}</strong> hand-labelled mandatory lines, a recall of <strong>{pct(e.overall.recall)}</strong>. The target is 90%. With the basic trigger words alone it found {pct(b.overall.recall)}, so we added general variants such as &ldquo;have to&rdquo;. The calls and answer keys are our own, so expect lower recall on real calls.</p>
        <Table label="Recall by call" head={["Call", "Language", "Mandatory lines found", "Mandatory recall", "Recall, all labels", "Precision", "Lines missed"]} rows={e.calls.map((c) => [c.title, c.language, `${c.mandatoryFound} of ${c.mandatory}`, <strong key="r">{pct(c.mandatoryRecall)}</strong>, pct(c.recall), pct(c.precision), c.missed.length ? c.missed.map((m) => <span key={m.line} className="block">{m.line}: {m.text}</span>) : "None"])} />
        <div className="mt-4"><Table label="Recall by language" head={["Language", "Mandatory recall", "Precision"]} rows={e.byLanguage.map((l) => [l.language, pct(l.recall), pct(l.precision)])} /></div>
      </Section>
      <Section title="Role check"><p className="prose-w mb-3">An Officer must not be able to approve. Run the check yourself. The expected answer is 403.</p><RoleCheck /></Section>
      <Section title="Saved test results">
        {!checks.length ? <p className="text-soft">No results have been saved for this version yet.</p> : <>
          <p className="mb-3">{checks.filter((c) => c.pass).length} of {checks.length} checks passed. Saved {live.savedAt} against {live.target}.</p>
          <Table label="Saved test results" head={["Test", "Result", "Method", "Detail", "Time (UTC)"]} rows={checks.map((c) => [c.test, <Tag key="p" tone={c.pass ? "good" : "bad"}>{c.pass ? "Pass" : "Fail"}</Tag>, c.method, c.detail ?? "", <span key="t" className="num whitespace-nowrap">{c.time.slice(0, 19).replace("T", " ")}</span>])} /></>}
      </Section>
    </>
  );
}
