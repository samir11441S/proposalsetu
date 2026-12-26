import type { Metadata } from "next";
import { DemoStart } from "@/components/small";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Try as the approver and admin" };
export default function Page() {
  return (
    <>
      <PageHead title="Try it as the approver and admin" sample>You sign off what the officer prepared, and you decide which rules and score weights the team uses.</PageHead>
      <ul className="prose-w list-disc space-y-1 pl-6"><li>Switch a rule off and see the next analysis change.</li><li>Change score weights. They must total 100.</li><li>Approve the waiting item and get a receipt.</li><li>Filter the audit log and export it as a CSV file.</li></ul>
      <DemoStart role="Approver" />
    </>
  );
}
