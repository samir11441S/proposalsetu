import type { Metadata } from "next";
import { Analyze } from "@/components/app/analyze";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";
import { CALLS, callText } from "@/data/calls";
export const metadata: Metadata = { title: "Find every requirement" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="Find every requirement" bn="সব শর্ত খুঁজুন" />} sample><T en="Choose a call and click Analyse. Each result shows its source line and the rule that found it." bn="একটি আহ্বান বেছে নিয়ে Analyse চাপুন। প্রতিটি ফলের সঙ্গে লাইন নম্বর ও নিয়ম দেখা যাবে।" /></PageHead>
      <Analyze calls={callList()} texts={Object.fromEntries(CALLS.map((c) => [c.id, callText(c)]))} />
    </>
  );
}
