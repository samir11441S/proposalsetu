import type { Metadata } from "next";
import { Approvals } from "@/components/approvals";
import { PageHead, Section } from "@/components/ui";
export const metadata: Metadata = { title: "Approvals" };
export default function Page() { return <><PageHead title="Approve or reject" sample>A person decides here. Whoever prepared an item cannot approve it, and the server checks that.</PageHead><Approvals />
  <Section title="What always needs a second person"><ul className="prose-w list-disc space-y-1 pl-6"><li>The final go or no-go decision on a call.</li><li>Marking a mandatory requirement as not applicable.</li><li>Choosing between two deadlines in the same call.</li><li>Marking a proposal ready to submit. This is refused if a knock-out has failed.</li></ul><p className="prose-w mt-3">Each item is signed by the server when it is prepared. If anything in it changes before the decision, the server refuses it. A receipt records who decided and when.</p></Section></>; }
