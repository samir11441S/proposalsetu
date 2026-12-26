import type { Metadata } from "next";
import { Approvals } from "@/components/approvals";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Approvals" };
export default function Page() { return <><PageHead title="Approve or reject" sample>A person decides here. Whoever prepared an item cannot approve it, and the server checks that.</PageHead><Approvals /></>; }
