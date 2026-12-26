import type { Metadata } from "next";
import Link from "next/link";
import { Deck } from "@/components/small";
import { PageHead, pct } from "@/components/ui";
import { evaluateAll } from "@/lib/evaluate";
export const metadata: Metadata = { title: "Presentation" };
export default function Page() {
  const e = evaluateAll(), b = evaluateAll(false);
  const lang = (l: string) => e.byLanguage.find((x) => x.language === l)!.recall;
  return (
    <>
      <PageHead title="ProposalSetu in eight slides" />
      <Deck name="ProposalSetu presentation" slides={[
        { title: "One missed line can lose the grant", body: <><p>Calls run to 20 to 80 pages. The rules that get a bid rejected are spread all through them.</p><p>An expired certificate, a missed &ldquo;must&rdquo; or a wrong indirect cost figure is enough.</p></> },
        { title: "The user: one proposal officer in Dhaka", body: <><p>Works at an NGO with 10 to 60 staff and no bid team. Reads calls in English and Bangla, often on a weak connection.</p><p>We assume one checklist takes 16 hours by hand. Twenty interviews will test that.</p></> },
        { title: "The demo, in five clicks", body: <ol className="list-decimal space-y-2 pl-6"><li>Analyse the Coastal Resilience Grant</li><li>Check documents: the audit report expires too soon</li><li>Score the ICT tender: NO-GO, no e-GP registration</li><li>Build a draft from approved text</li><li>Approve as a second person and get a receipt</li></ol> },
        { title: "How it works", body: <><p>Five small agents run in order: Reader, Checker, Budget, Drafter and Coordinator. Each follows written rules and names the rule it used.</p><p>No language model is used. The same call always gives the same answer.</p></> },
        { title: "Safe by design", body: <ul className="list-disc space-y-2 pl-6"><li>No output without a source line or a knowledge ID</li><li>If a check fails, the output is discarded and a person looks</li><li>The person who prepares an item cannot approve it</li><li>The app never submits to a portal</li></ul> },
        { title: `It finds ${pct(e.overall.recall)} of mandatory lines in our test calls`, body: <><p>{e.overall.found} of {e.overall.mandatory} hand-labelled mandatory lines, up from {pct(b.overall.recall)} with the basic trigger words alone. English {pct(lang("English"))}, Bangla {pct(lang("Bangla"))}, mixed {pct(lang("Mixed"))}.</p><p>We wrote both the calls and the answer keys, so expect less on real calls. That is the next thing to measure.</p></> },
        { title: "Rollout: Dhaka, then Bangladesh, then three countries", body: <ul className="list-disc space-y-2 pl-6"><li>Dhaka: 50 pilot NGOs, Bangla first</li><li>All 8 divisions: district partners, bKash, Nagad and card payments</li><li>India, Kenya and the United States: a rule pack, language, currency and region for each</li></ul> },
        { title: "What we ask for", body: <><p>Introductions to 20 proposal officers for interviews, and 10 NGOs willing to test with calls that have already closed.</p><p><Link className="underline" href="/features">Open the feature list and try it now</Link></p></> },
      ]} />
    </>
  );
}
