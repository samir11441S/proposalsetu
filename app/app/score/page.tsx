import type { Metadata } from "next";
import { ScorePage } from "@/components/app/score";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";

export const metadata: Metadata = { title: "Decide: go or no-go" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="Decide: go or no-go" bn="সিদ্ধান্ত: এগোবেন কি না" />} sample><T en="The score adds up to 100 points. One failed knock-out makes it a no-go, whatever the score." bn="মোট ১০০ পয়েন্ট। একটি আবশ্যক যোগ্যতা না থাকলে স্কোর যা-ই হোক, উত্তর না।" /></PageHead>
      <ScorePage calls={callList()}  />
    </>
  );
}
