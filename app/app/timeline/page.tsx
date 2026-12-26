import type { Metadata } from "next";
import { Timeline } from "@/components/app/timeline";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";

export const metadata: Metadata = { title: "Plan back from the deadline" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="Plan back from the deadline" bn="শেষ সময় থেকে পরিকল্পনা" />} sample><T en="Deadlines are shown in the funder's time and in Dhaka time. Milestones never fall on a Friday or Saturday." bn="শেষ সময় দাতার সময় ও ঢাকা সময় দুইভাবেই দেখানো হয়। শুক্র বা শনিবারে কোনো কাজ রাখা হয় না।" /></PageHead>
      <Timeline calls={callList()}  />
    </>
  );
}
