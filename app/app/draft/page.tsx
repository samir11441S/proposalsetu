import type { Metadata } from "next";
import { DraftPage } from "@/components/app/draft";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";
import { KNOWLEDGE } from "@/data/org";
export const metadata: Metadata = { title: "Build a first draft" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="Build a first draft" bn="প্রথম খসড়া তৈরি করুন" />} sample><T en="The draft uses only text your team has approved. Each part shows the knowledge block it came from." bn="খসড়ায় শুধু অনুমোদিত লেখা ব্যবহার হয়। প্রতিটি অংশের উৎস দেখানো হয়।" /></PageHead>
      <DraftPage calls={callList()} kb={KNOWLEDGE.map(({ id, title, owner, lastReviewed }) => ({ id, title, owner, lastReviewed }))} />
    </>
  );
}
