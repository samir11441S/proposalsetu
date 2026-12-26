import type { Metadata } from "next";
import { Documents } from "@/components/app/documents";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";

export const metadata: Metadata = { title: "Check your documents" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="Check your documents" bn="কাগজপত্র যাচাই করুন" />} sample><T en="Each document in the register is compared with the submission deadline of the call." bn="প্রতিটি কাগজের মেয়াদ আহ্বানের শেষ সময়ের সঙ্গে মিলিয়ে দেখা হয়।" /></PageHead>
      <Documents calls={callList()}  />
    </>
  );
}
