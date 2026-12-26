import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Tag } from "@/components/ui";
import { FEATURES } from "@/data/content";

export const metadata: Metadata = { title: "Features" };
export default function Page() {
  return (
    <>
      <PageHead title="Eight things you can check yourself" sample>Each one works on a first visit with sample data already loaded. Open the page, do the action and compare what you see.</PageHead>
      <ol className="space-y-4">
        {FEATURES.map((f) => (
          <li key={f.id} id={f.id} className="card grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <h2 className="flex flex-wrap items-center gap-2"><span>{f.id}. {f.name}</span><Tag tone={f.status === "Working" ? "good" : "bad"}>{f.status}</Tag></h2>
              <dl className="mt-2 grid gap-x-3 gap-y-1 sm:grid-cols-[4rem_1fr]"><dt className="font-semibold">Where</dt><dd><Link className="link" href={f.href}>{f.href}</Link></dd><dt className="font-semibold">Do</dt><dd>{f.do}</dd><dt className="font-semibold">See</dt><dd>{f.see}</dd></dl>
            </div>
            <Link className="btn" href={f.href}>Open {f.id}</Link>
          </li>
        ))}
      </ol>
      <p className="mt-6">The test results behind these badges, with times and methods, are on the <Link className="link" href="/audit">audit page</Link>.</p>
    </>
  );
}
