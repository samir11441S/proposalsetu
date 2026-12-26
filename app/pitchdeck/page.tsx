import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/components/small";
import { PageHead, pct, Table, Tag } from "@/components/ui";
import { CHANNELS, COUNTRIES, FIRST_100, POST_BN, POST_EN } from "@/data/content";
import { evaluateAll } from "@/lib/evaluate";
import { grossMargin, LAUNCH, projection } from "@/lib/projection";
export const metadata: Metadata = { title: "Pitch deck" };
const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const short = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })}M` : `$${n / 1000}K`);
const Slide = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <section aria-label={`Slide ${n} of 10`} className="card !p-5 sm:!p-9"><p className="num text-soft">{n} of 10</p><h2 className="mb-4 !text-[clamp(1.4rem,1.1rem+1.5vw,2rem)]">{title}</h2><div className="space-y-4">{children}</div></section>
);
export default function Page() {
  const rows = projection(), max = Math.max(...rows.map((r) => r.revenue)), e = evaluateAll();
  return (
    <>
      <PageHead title="Pitch deck">Ten slides. Every money figure here is a projection built on the assumptions shown. There are no customers and no revenue yet.</PageHead>
      <div className="space-y-6">
        <Slide n={1} title="Good projects lose on paperwork"><p className="prose-w">Small NGOs and firms are turned down because of a missed line, an expired document or a wrong cost figure. One tired person is asked to catch all of it in 20 to 80 pages.</p></Slide>
        <Slide n={2} title="Read every call. Miss nothing. Submit on time."><p className="prose-w">ProposalSetu lists every requirement it finds with its line number and rule, checks documents and budget, builds a draft from approved text, and plans the work in Dhaka time. A second person signs off.</p></Slide>
        <Slide n={3} title="Why now"><ul className="prose-w list-disc space-y-1 pl-6"><li>Public tenders in Bangladesh run through e-GP under the 2025 procurement rules, so the paperwork is online and strict.</li><li>Foreign donation rules changed in 2025-26, and teams need help keeping up. We mark this rule Verify until a professional confirms it.</li><li>Free AI writing tools make more text. They do not prove that a bid follows the rules.</li></ul></Slide>
        <Slide n={4} title="The product works today with sample calls"><p className="prose-w">Eight features can be tried without signing up. In our four test calls the engine finds {e.overall.found} of {e.overall.mandatory} mandatory lines ({pct(e.overall.recall)}). We wrote those calls ourselves, so real calls are the next test.</p><Link className="btn" href="/features">Try the eight features</Link></Slide>
        <Slide n={5} title="Market route: Dhaka, Bangladesh, then three countries">
          <ul className="prose-w list-disc space-y-1 pl-6"><li><strong>Dhaka:</strong> 50 pilot NGOs, Bangla first, light pages, e-GP and NGO Affairs Bureau rules.</li><li><strong>All 8 divisions:</strong> bKash, Nagad and card payments through a local gateway, district partners, training in Bangla, and local hosting where the law requires it. Counsel must confirm current data protection law.</li><li><strong>First three countries:</strong> each is a rule pack with its own language, currency and region.</li></ul>
          <Table label="First three countries" head={["Country", "Language", "Currency", "Rules to add", "Data location"]} rows={COUNTRIES} />
        </Slide>
        <Slide n={6} title={`Pricing: Tk ${LAUNCH.taka.toLocaleString("en-US")} a month for an NGO`}><p><Tag tone="warn">Projection</Tag></p><p className="prose-w">That is about US${LAUNCH.usd} at an assumed Tk {LAUNCH.rate} to the dollar. A free plan covers one call a month. We assume it costs US${LAUNCH.costUsd} a month to serve a small customer, hosting and support included, which leaves a gross margin of about {pct(grossMargin())}.</p><p className="prose-w">NGOs and nonprofits pay first, then small firms that bid for tenders, then universities, consultancies and large companies with many bids.</p></Slide>
        <Slide n={7} title="Five-year revenue projection">
          <p><Tag tone="warn">Projection</Tag></p>
          <div role="img" aria-label={`Projected revenue: ${rows.map((r) => `year ${r.year} ${short(r.revenue)}`).join(", ")}`} className="space-y-2">
            {rows.map((r) => <div key={r.year} className="grid grid-cols-[3.6rem_1fr] items-center gap-2" title={`Year ${r.year}: ${usd(r.revenue)}`}><span className="text-soft">Year {r.year}</span><span className="flex items-center gap-2"><span className="h-6 rounded-r bg-green" style={{ width: `max(3px, ${(r.revenue / max) * 78}%)` }} /><span className="num whitespace-nowrap">{short(r.revenue)}</span></span></div>)}
          </div>
          <Table label="Projection by year" head={["Year", "NGOs x price", "Bidding firms x price", "Enterprise x price", "Revenue"]} rows={rows.map((r) => [r.year, ...[r.ngo, r.firm, r.ent].map((p) => (p[0] ? `${p[0].toLocaleString("en-US")} x ${usd(p[1])}` : "0")), <strong key="t" className="num">{usd(r.revenue)}</strong>])} />
          <p className="prose-w text-soft">Assumptions: prices are yearly averages. They rise as sales move to higher-income countries and team plans. Customer numbers are targets, not forecasts from data. The table is calculated in code as customers times price.</p>
        </Slide>
        <Slide n={8} title="Competition">
          <Table label="Competition" head={["Option", "Good at", "Where ProposalSetu differs"]} rows={[["Spreadsheet and a careful reader", "Free and flexible", "Reads every line and cites it"], ["General AI chat tools", "Fluent writing", "Gives the same answer each time, with a rule and a line number"], ["Large proposal suites", "Big teams with many bids", "Bangla, e-GP and NGO rules at a small NGO's price"], ["Bid consultants", "Judgement and contacts", "Cheaper for the checking work. Consultants can use it too"]]} />
        </Slide>
        <Slide n={9} title="Launch plan">
          <Table label="Channel plan" head={["Channel", "Owner", "Weekly action", "Target"]} rows={CHANNELS} />
          <ul className="list-disc pl-6">{FIRST_100.map(([w, d]) => <li key={w}><strong>{w}:</strong> {d}</li>)}</ul>
          <div className="grid gap-4 md:grid-cols-2">{[["English launch post", POST_EN, "en"], ["Bangla launch post", POST_BN, "bn"]].map(([l, p, lang]) => <details key={l} className="rounded-lg border border-line p-3"><summary className="cursor-pointer font-semibold">{l}</summary><p className="my-3 whitespace-pre-line" lang={lang}>{p}</p><CopyButton text={p} /></details>)}</div>
        </Slide>
        <Slide n={10} title="Risks and ask">
          <ul className="prose-w list-disc space-y-1 pl-6"><li><strong>Sales abroad may be slower.</strong> Years 3 to 5 depend on it, so Bangladesh must pay its own way first.</li><li><strong>Free AI tools may be good enough for some.</strong> We compete on proof and rules, not on writing.</li><li><strong>Keeping rules current costs money.</strong> Each country needs a named person and a review date on every rule.</li></ul>
          <p className="prose-w"><strong>We ask for</strong> introductions to 20 proposal officers and 10 pilot NGOs, and advice from a lawyer on the rules marked Verify.</p>
        </Slide>
      </div>
    </>
  );
}
