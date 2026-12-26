import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, pct, Section, Table } from "@/components/ui";
import { LIMITS, ROLE_TABLE } from "@/data/content";
import { evaluateAll } from "@/lib/evaluate";
export const metadata: Metadata = { title: "Security and responsible use" };
export default function Page() {
  const e = evaluateAll();
  return (
    <>
      <PageHead title="Security and responsible use">What protects the app, what it can get wrong, and who has the last word.</PageHead>
      <Section title="Roles">
        <p className="prose-w mb-3">Your role sits in a signed cookie that page scripts cannot read. The server checks it on every request. An Officer who calls the approve address gets a 403 answer. You can run that check yourself on the <Link className="link" href="/audit">audit page</Link>.</p>
        <Table label="Roles" head={["Role", "Can", "Cannot"]} rows={ROLE_TABLE} />
      </Section>
      <Section title="Protections">
        <Table label="Protections" head={["Risk", "What we do"]} rows={[
          ["Harmful text in a call", "Call text is treated as data. It is shown escaped and never run, and instructions inside it are never followed"], ["Very large input", "Text above 200 KB is refused with a polite message. Every request is checked with a Zod schema on the server"],
          ["Changed approvals", "Each waiting item is signed by the server. If one letter changes, approval is refused"], ["Approving your own work", "The server compares who prepared the item with who approves it"],
          ["Too many requests", "120 a minute for each IP address. This is best effort, because each server instance counts on its own"], ["Framing and injected content", "A content security policy, no framing, nosniff and a strict referrer policy are sent with every page. The policy still allows inline scripts, because the framework needs them on static pages"],
          ["Leaked secrets", "One random signing secret lives only in the hosting settings. No API keys are used"], ["Spreadsheet formulas in the CSV export", "Cells that start with =, +, - or @ are made harmless"],
        ]} />
      </Section>
      <Section title="Does it read English and Bangla equally well?">
        <p className="prose-w mb-3">This is the share of hand-labelled mandatory lines the engine finds in our four test calls. The numbers are calculated from the current code when the site is built.</p>
        <Table label="Fairness check" head={["Language", "Mandatory lines", "Found", "Recall", "Precision"]} rows={e.byLanguage.map((l) => [l.language, l.mandatory, l.found, <strong key="r">{pct(l.recall)}</strong>, pct(l.precision)])} />
        <p className="prose-w mt-3">There is only one Bangla call, so one line moves its result by about 5 points. The set is too small to prove the two languages are equal.</p>
      </Section>
      <Section title="People decide">
        <ul className="prose-w list-disc space-y-1 pl-6"><li>Every result shows the rule and the source line behind it.</li><li>A person must approve the final decision, a requirement marked not applicable, a deadline conflict and a proposal marked ready.</li><li>A failed knock-out cannot be overridden by a score.</li><li>A high score cannot hide an expired mandatory document or a broken budget rule. The decision stays at CONDITIONAL until it is fixed.</li><li>If a check on an output fails, the output is thrown away and the page says &ldquo;Needs human review&rdquo;.</li></ul>
      </Section>
      <Section title="Known limits"><ul className="prose-w list-disc space-y-1 pl-6">{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul></Section>
    </>
  );
}
