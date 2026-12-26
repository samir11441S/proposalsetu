import type { Metadata } from "next";
import { DemoStart } from "@/components/small";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Try as the proposal officer" };
export default function Page() {
  return (
    <>
      <PageHead title="Try it as the proposal officer" sample>You work at Nodi Alo Foundation, a made-up NGO in Dhaka. A new grant call has arrived. This short tour takes you through it in four steps.</PageHead>
      <ol className="prose-w list-decimal space-y-1 pl-6"><li>Analyse the call and see each requirement with its line number.</li><li>Check documents and find the expired audit report.</li><li>Score the bid and see why a tender is a no-go.</li><li>Build a draft from approved text, then request approval.</li></ol>
      <DemoStart role="Officer" />
    </>
  );
}
