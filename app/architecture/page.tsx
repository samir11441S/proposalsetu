import type { Metadata } from "next";
import { PageHead, Section, Table } from "@/components/ui";
import { LIMITS } from "@/data/content";
export const metadata: Metadata = { title: "Architecture" };
const Box = ({ x, y, w, h, t, s, dark }: { x: number; y: number; w: number; h: number; t: string; s?: string[]; dark?: boolean }) => (
  <g><rect x={x} y={y} width={w} height={h} rx="8" fill={dark ? "#0c3a2c" : "#fff"} stroke="#17644c" strokeWidth="1.5" /><text x={x + 12} y={y + 23} fontSize="15" fontWeight="600" fill={dark ? "#fff" : "#0c3a2c"}>{t}</text>{s?.map((l, i) => <text key={l} x={x + 12} y={y + 43 + i * 18} fontSize="13" fill={dark ? "#d5e5dc" : "#4c6157"}>{l}</text>)}</g>
);
export default function Page() {
  return (
    <>
      <PageHead title="How ProposalSetu is built">A small web app with typed rules on the server. There is no database and no paid AI model in this version.</PageHead>
      <div className="tbl-wrap p-3" tabIndex={0} role="region" aria-label="Architecture diagram">
        <svg viewBox="0 0 900 430" className="w-full min-w-[760px]" role="img" aria-label="The browser sends text to API routes. API routes check role, size and shape, then run five agents through one provider interface. Output checks either pass results back or send them to human review. An approver decides, and every step is written to the audit log in the browser.">
          <defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#17644c" /></marker></defs>
          <g stroke="#17644c" strokeWidth="2" fill="none" markerEnd="url(#a)"><path d="M190 75H238" /><path d="M430 75H478" /><path d="M690 130V188" /><path d="M590 245H432" /><path d="M335 188V152" /><path d="M690 302V338" /><path d="M590 375H432" /><path d="M238 375H214" /><path d="M100 318V152" /></g>
          <Box x={10} y={20} w={180} h={130} t="Browser" s={["Pages in English, Bangla", "Workspace for 30 days", "Role cookie, signed"]} />
          <Box x={240} y={20} w={190} h={130} t="API routes" s={["Role check", "Size and Zod checks", "Rate limit", "Runs in Singapore"]} />
          <Box x={480} y={20} w={410} h={110} t="ReasoningProvider: five rule-based agents" s={["Reader, Checker, Budget, Drafter, Coordinator", "RuleProvider is active", "ModelProvider is an empty slot, inactive"]} dark />
          <Box x={590} y={190} w={200} h={110} t="Output checks" s={["Schema is right", "Source line exists", "Every number has a source"]} />
          <Box x={240} y={190} w={190} h={110} t="Result" s={["Shown with rule IDs,", "lines and confidence"]} />
          <Box x={590} y={340} w={200} h={70} t="Needs human review" s={["Output is discarded"]} />
          <Box x={240} y={340} w={190} h={70} t="Human approval" s={["Signed item and receipt"]} dark />
          <Box x={10} y={320} w={200} h={90} t="Audit log" s={["Time, role, agent, rules,", "input hash, result"]} />
          <text x="700" y="325" fontSize="13" fill="#4c6157">if a check fails</text><text x="470" y="235" fontSize="13" fill="#4c6157">if all pass</text>
        </svg>
      </div>
      <Section title="The five agents">
        <Table label="Agents" head={["Agent", "May do", "May not do", "Limit"]} rows={[
          ["Reader", "Read the call with the EX and DL rules", "Change documents", "200 KB, 5 seconds"], ["Checker", "Mark documents valid, missing or expired", "Mark anything not applicable", "Reasons under 30 words"], ["Budget", "Calculate and flag", "Edit figures", "60 lines"], ["Drafter", "Assemble approved text", "Invent facts or approve", "250 words a section"], ["Coordinator", "Score, plan milestones, assign tasks", "Submit to a portal or override a knock-out", "Shows every point lost"],
        ]} />
      </Section>
      <Section title="Design decisions">
        <Table label="Design decisions" head={["Decision", "Why", "What it costs"]} rows={[
          ["Fixed rules, no language model", "The same call gives the same answer, each answer has a reason, and there is no fee for each call", "Unusual wording is missed"], ["Workspace in the browser", "No accounts and no stored client text", "No shared workspace between two people yet"], ["Stateless signed approvals", "Approvals can be trusted without a database", "A receipt lives only in the browser that made it"], ["Every page runs its own chain", "Any page works on a first visit", "Some work is repeated, about a few milliseconds"], ["Earlier of two deadlines", "Being early is safe, being late is not", "The plan may be tighter than needed"], ["Samples scored as of 26 December 2026", "The demo gives the same result every time", "Sample time left does not count down"],
        ]} />
      </Section>
      <Section title="What changes at scale"><p className="prose-w">A Postgres database in each region, a job queue for long documents, single sign-on for large organisations, and one rule pack for each country with its own language and currency.</p></Section>
      <Section title="Known limits"><ul className="prose-w list-disc space-y-1 pl-6">{LIMITS.map((l) => <li key={l}>{l}</li>)}</ul></Section>
    </>
  );
}
