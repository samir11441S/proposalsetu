import type { Metadata } from "next";
import { DataButtons } from "@/components/small";
import { PageHead, Section, Table } from "@/components/ui";
export const metadata: Metadata = { title: "Data" };
const BOX: [string, string[], number, number][] = [
  ["Organisation", ["name", "city", "staff"], 10, 10], ["Call", ["id", "title", "text", "deadline"], 260, 10], ["Rule", ["id", "text", "source", "status"], 510, 10],
  ["Document", ["type", "issuedOn", "expiresOn", "status"], 10, 170], ["Requirement", ["text, type, category", "sourceLines", "ruleId", "status, owner"], 260, 170], ["KnowledgeBlock", ["title", "text", "tags", "lastReviewed"], 510, 170],
  ["BudgetLine", ["label", "category", "amount"], 10, 330], ["DraftSection", ["requirementIds", "knowledgeIds", "text"], 260, 330], ["Approval, AuditEvent", ["role, time", "ruleIds", "inputHash", "result"], 510, 330],
];
const LINKS = ["M190 60H260", "M350 122V170", "M510 90L440 180", "M190 220H260", "M350 282V330", "M560 282L440 345", "M190 350L275 122", "M440 375H510"];
export default function Page() {
  return (
    <>
      <PageHead title="What data exists and where it lives">The demo keeps your workspace in your own browser. Server functions run in Singapore (sin1), read what you send, reply and keep nothing.</PageHead>
      <DataButtons />
      <Section title="Data model">
        <div className="tbl-wrap p-3" tabIndex={0} role="region" aria-label="Data model diagram">
          <svg viewBox="0 0 700 450" className="w-full min-w-[620px]" role="img" aria-label="An organisation answers calls. A call has requirements, each made by a rule. Requirements are matched with documents and draft sections. Draft sections use knowledge blocks. Approvals and audit events record decisions.">
            {LINKS.map((d) => <path key={d} d={d} stroke="#17644c" strokeWidth="2" fill="none" />)}
            {BOX.map(([n, f, x, y]) => <g key={n}><rect x={x} y={y} width="180" height="112" rx="8" fill="#fff" stroke="#17644c" strokeWidth="1.5" /><path d={`M${x} ${y + 28}h180`} stroke="#d3ded6" /><text x={x + 10} y={y + 20} fontSize="15" fontWeight="600" fill="#0c3a2c">{n}</text>{f.map((t, i) => <text key={t} x={x + 10} y={y + 47 + i * 18} fontSize="13" fill="#4c6157">{t}</text>)}</g>)}
          </svg>
        </div>
      </Section>
      <Section title="Where each field comes from">
        <Table label="Lineage" head={["Field", "Comes from", "Changed by"]} rows={[
          ["Requirement text and line", "The call you chose or pasted", "Nobody. It is copied from the source line"], ["Requirement type", "Rules EX-01 to EX-03", "Your correction, which is remembered in this browser"], ["Category and confidence", "Keyword match with the line and its heading", "Rules EX-04 and EX-05"],
          ["Deadline", "A date in the call, turned into Dhaka time", "An approver, when two dates conflict"], ["Document status", "Expiry date compared with the deadline", "Rules DC-01 and DC-02"], ["Budget result", "Calculated from the budget lines", "Rules BR-01 to BR-04"],
          ["Draft text", "Approved knowledge blocks KB-01 to KB-12", "A person, outside the app"], ["Score", "Weights and the results above", "An approver can change the weights"], ["Receipt", "Signed by the server when an approver decides", "Nobody"],
        ]} />
      </Section>
      <Section title="How long it is kept">
        <Table label="Retention" head={["Data", "Where", "Kept for"]} rows={[
          ["Your own pasted text", "Your browser, and server memory while it is read", "30 days after your last change in the browser. Not kept on the server"], ["Corrections, owners, comments, receipts, log", "Your browser", "30 days after your last change, or until you delete it"], ["Demo role cookie", "Your browser", "12 hours"], ["Your IP address", "Server memory, for the rate limit", "Until the server instance stops. Not written to a file by the app"], ["Request logs", "Vercel, the hosting company", "Set by the hosting plan. The app does not write call text to logs"],
        ]} />
      </Section>
      <Section title="Sample data"><p className="prose-w">Nodi Alo Foundation, the four calls, their funders, the ten documents and the twelve knowledge blocks are all made up. No real personal data is used. Please do not paste personal data into the demo.</p></Section>
    </>
  );
}
