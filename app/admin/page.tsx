import type { Metadata } from "next";
import Link from "next/link";
import { AdminPanel } from "@/components/admin";
import { PageHead, Section, Table } from "@/components/ui";
import { ROLE_TABLE } from "@/data/content";
import { RULES } from "@/data/org";
export const metadata: Metadata = { title: "Admin" };
export default function Page() {
  return (
    <>
      <PageHead title="Rules, weights and roles" sample>Anyone can look. Only the admin role can change settings, and changes apply to this browser only.</PageHead>
      <p className="mb-5 flex flex-wrap gap-4"><Link className="link" href="/admin/approvals">Waiting approvals</Link><Link className="link" href="/audit">Audit log</Link></p>
      <AdminPanel rules={RULES} />
      <Section title="Who can do what"><Table label="Roles" head={["Role", "Can", "Cannot"]} rows={ROLE_TABLE} /></Section>
    </>
  );
}
