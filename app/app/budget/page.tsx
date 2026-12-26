import type { Metadata } from "next";
import { BudgetPage } from "@/components/app/budget";
import { PageHead } from "@/components/ui";
import { T } from "@/components/workspace";
import { callList } from "@/lib/call-list";
import { CALLS } from "@/data/calls";
export const metadata: Metadata = { title: "Check the budget" };
export default function Page() {
  return (
    <>
      <PageHead title={<T en="Check the budget" bn="বাজেট যাচাই করুন" />} sample><T en="The app adds up the lines and applies the indirect cost rule that fits the call. It never changes your figures." bn="অ্যাপটি খাতগুলো যোগ করে এবং পরোক্ষ ব্যয়ের নিয়ম মেলায়। আপনার সংখ্যা কখনো বদলায় না।" /></PageHead>
      <BudgetPage calls={callList()} budgets={Object.fromEntries(CALLS.map((c) => [c.id, c.budget]))} />
    </>
  );
}
