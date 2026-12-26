import type { Metadata } from "next";
import Link from "next/link";
import { Board } from "@/components/app/board";
import { PageHead, Section } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";
export const metadata: Metadata = { title: "Workspace" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="What needs doing next" bn="এরপর কী করতে হবে" />} sample><T en="Open tasks for Nodi Alo Foundation across the sample calls, with the next deadline first." bn="নমুনা আহ্বানগুলোর বাকি কাজ, সবচেয়ে কাছের শেষ সময় আগে।" /></PageHead>
      <Board calls={callList()} />
      <Section title="The steps for one call">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[["/app/analyze", "1. Analyse", "List each requirement with its line and rule."], ["/app/documents", "2. Documents", "Find what is missing or expires before the deadline."], ["/app/score", "3. Score", "Decide go or no-go, and see each point lost."], ["/app/budget", "4. Budget", "Check totals and the indirect cost limit."], ["/app/draft", "5. Draft", "Build five sections from approved text."], ["/app/timeline", "6. Timeline", "Plan back from the deadline in Dhaka time."]].map(([h, t, d]) => <li key={h} className="card"><h3><Link className="link" href={h}>{t}</Link></h3><p>{d}</p></li>)}
        </ol>
      </Section>
    </>
  );
}
