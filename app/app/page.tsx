import type { Metadata } from "next";
import { Board } from "@/components/app/board";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";
export const metadata: Metadata = { title: "Workspace" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="What needs doing next" bn="এরপর কী করতে হবে" />} sample><T en="Open tasks for Nodi Alo Foundation across the sample calls, with the next deadline first." bn="নমুনা আহ্বানগুলোর বাকি কাজ, সবচেয়ে কাছের শেষ সময় আগে।" /></PageHead>
      <Board calls={callList()} />
    </>
  );
}
