import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Section, Table } from "@/components/ui";
import { RULES } from "@/data/org";
export const metadata: Metadata = { title: "Docs" };
export default function Page() {
  return (
    <>
      <PageHead title="Guides">Start in one minute, then look up the part you need.</PageHead>
      <Section title="Quick start"><ol className="prose-w list-decimal space-y-1 pl-6"><li>Open <Link className="link" href="/demo-user">Try as officer</Link>.</li><li>Choose Coastal Resilience Grant and click Analyse.</li><li>Follow the tour bar to Documents, Score and Draft.</li><li>Click Request approval, then switch to <Link className="link" href="/demo-admin">the admin role</Link> to approve it.</li></ol></Section>
      <Section title="User guide">
        <div className="prose-w space-y-3">
          <p><strong>Read your own call.</strong> On Analyse, choose Your own text, tick the consent box, then paste the text or pick a .txt file of up to 200 KB. Your call then appears on every other step.</p>
          <p><strong>Fix a wrong label.</strong> Change the label next to a requirement. The app remembers it for the same text in this browser and shows &ldquo;Remembered correction&rdquo;.</p>
          <p><strong>Share the work.</strong> Give each requirement an owner, a status and a comment. The board shows open tasks and the next deadline.</p>
          <p><strong>Understand the score.</strong> 80 or more is GO, 60 to 79 is CONDITIONAL and below 60 is NO-GO. One failed knock-out makes it NO-GO whatever the score. A missing or expired mandatory document, or a failed budget rule, holds a GO at CONDITIONAL (rule SC-01).</p>
          <p><strong>Check your own budget.</strong> Changing figures needs the Finance role. Use the button on the budget page.</p>
        </div>
      </Section>
      <Section title="Admin guide">
        <div className="prose-w space-y-3"><p><strong>Rules.</strong> On <Link className="link" href="/admin">Admin</Link>, untick a rule and save. The next analysis runs without it.</p><p><strong>Weights.</strong> The five weights must total 100 or they will not save.</p><p><strong>Approvals.</strong> Open <Link className="link" href="/admin/approvals">Approvals</Link>. Approve or reject each item. You cannot approve what you prepared.</p><p><strong>Audit.</strong> Filter the <Link className="link" href="/audit">log</Link> and export it as CSV with the Approver role.</p></div>
      </Section>
      <Section title="API list">
        <p className="prose-w mb-3">All addresses start with /api. Send and receive JSON. A visitor without a cookie is an Officer.</p>
        <Table label="API list" head={["Address", "Method", "Send", "Role"]} rows={[
          ["/health, /session, /rules, /approvals", "GET", "Nothing", "Any"], ["/role", "POST", "role: Officer, Finance or Approver", "Any (demo)"], ["/analyze", "POST", "callId: coastal, ict, women, messy, or own with text", "Any"], ["/documents", "POST", "callId, foreignDonationTaka (optional)", "Any"], ["/budget", "POST", "callId, budget (optional)", "Any. Finance or Approver when budget is sent"],
          ["/draft", "POST", "callId", "Any"], ["/score", "POST", "callId, addedDocs (optional)", "Any"], ["/timeline", "POST", "callId", "Any"], ["/approvals", "POST", "callId, kind, requirementId, reason", "Officer or Finance"], ["/approve", "POST", "item, sig, decision", "Approver"], ["/config", "POST", "rulesOff, weights", "Approver"], ["/export", "POST", "events", "Approver"],
        ]} />
      </Section>
      <Section title="Rule list" id="rules"><Table label="Rules" head={["ID", "Rule", "Source", "Where", "Last checked", "Status"]} rows={RULES.map((r) => [<strong key="i" className="whitespace-nowrap">{r.id}</strong>, r.text, r.source, r.jurisdiction, <span key="d" className="num whitespace-nowrap">{r.lastChecked}</span>, r.status])} /></Section>
    </>
  );
}
