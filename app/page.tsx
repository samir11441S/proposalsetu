import Link from "next/link";
import { CopyButton } from "@/components/small";
import { Section, Table, Tag } from "@/components/ui";
import { callText, getCall } from "@/data/calls";
import { CHANNELS, FAQ, FIRST_100, POST_BN, POST_EN } from "@/data/content";
import { readCall } from "@/lib/engine/reader";
import { LAUNCH } from "@/lib/projection";

export default function Home() {
  const c = getCall("coastal")!;
  const a = readCall(callText(c), { prefix: c.prefix, callId: c.id });
  const picks = [a.requirements.find((r) => r.knockout)!, a.requirements.find((r) => r.type === "PROHIBITION")!, a.requirements.find((r) => r.type === "DESIRABLE")!, a.requirements.find((r) => /audit/i.test(r.text))!];
  return (
    <>
      <div className="-mx-4 -mt-8 bg-deep px-4 py-12 text-white sm:-mx-6 sm:px-6 lg:mx-[calc(50%-50vw)] lg:px-[calc(50vw-50%)]">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 className="!text-[clamp(2.1rem,1.4rem+3vw,3.4rem)]">Read every call. Miss nothing. Submit on time.</h1>
            <p className="mt-4 max-w-[52ch] text-[1.125rem] text-[#d5e5dc]">ProposalSetu reads grant calls and tenders in English and Bangla, lists each requirement it finds with its line number, and helps a small NGO answer all of them.</p>
            <div className="mt-6 flex flex-wrap gap-3"><Link className="btn btn-warm" href="/demo-user">Try the demo</Link><Link className="btn btn-2" href="/features">See what works</Link></div>
            <p className="mt-4 text-[#d5e5dc]">No sign-up. Early version, no customers yet.</p>
          </div>
          <figure className="rounded-xl bg-white p-4 text-ink sm:p-5">
            <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2"><strong>{c.title}</strong><span className="text-soft">{a.requirements.length} requirements in {a.lineCount} lines</span></figcaption>
            <ol className="space-y-2">
              {picks.map((r) => (
                <li key={r.id} className="grid grid-cols-[3rem_1fr] gap-3 border-t border-line pt-2">
                  <span className="num text-right text-soft">line {r.sourceLines[0]}</span>
                  <span>{r.text}<span className="mt-1 flex flex-wrap gap-1.5"><Tag tone={r.type === "PROHIBITION" ? "bad" : r.type === "DESIRABLE" ? "plain" : "good"}>{r.type[0] + r.type.slice(1).toLowerCase()}</Tag>{r.knockout && <Tag tone="warn">Knock-out</Tag>}<Tag>{r.ruleId}</Tag></span></span>
                </li>
              ))}
            </ol>
          </figure>
        </div>
      </div>
      <Section title="One missed line can end a bid">
        <p className="prose-w">In a small NGO, one person often reads the whole call, chases the documents, writes the draft and submits it. The rules are spread over 20 to 80 pages. An expired certificate, a missed &ldquo;must&rdquo; or a wrong indirect cost figure can get the bid rejected before anyone reads the idea.</p>
        <p className="prose-w mt-3 text-soft">Our starting assumption is that one checklist takes 16 working hours by hand. We have not proved that yet and plan to test it in 20 interviews.</p>
      </Section>
      <Section title="How it works">
        <ol className="grid gap-4 md:grid-cols-3">
          {[["1. Read", "Paste a call or choose a sample. The reader goes through every line and labels what is mandatory, desirable or forbidden.", "/app/analyze"], ["2. Check", "Documents, budget and deadline are checked against the call. Each result names the rule it used.", "/app/score"], ["3. Prepare", "Build a draft from approved text, follow the plan back from the deadline, and ask a second person to approve.", "/app/draft"]].map(([t, d, h]) => (
            <li key={t} className="card"><h3>{t}</h3><p className="mt-1">{d}</p><Link className="link mt-2 inline-block" href={h}>Open this step</Link></li>
          ))}
        </ol>
      </Section>
      <Section title="Price">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card"><h3>Free</h3><p className="mt-1 text-2xl font-semibold">Tk 0</p><p>One call a month, for one person.</p></div>
          <div className="card !border-green"><h3>NGO plan</h3><p className="mt-1 text-2xl font-semibold">Tk {LAUNCH.taka.toLocaleString("en-US")} a month</p><p>For the whole organisation. About US${LAUNCH.usd} at an assumed Tk {LAUNCH.rate} to the dollar.</p></div>
        </div>
        <p className="mt-3 text-soft">These are planned launch prices. Nothing is on sale yet, and the demo is free.</p>
      </Section>
      <Section title="Questions and answers">
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">{FAQ.map(([q, a2]) => <div key={q}><h3>{q}</h3><p className="mt-1">{a2}</p></div>)}</div>
      </Section>
      <Section title="Launch post">
        <div className="grid gap-4 md:grid-cols-2">
          {[["English", POST_EN, "en"], ["বাংলা", POST_BN, "bn"]].map(([l, p, lang]) => <article key={l} className="card" lang={lang}><div className="mb-2 flex items-center justify-between gap-2"><h3>{l}</h3><CopyButton text={p} label={lang === "bn" ? "কপি করুন" : "Copy"} /></div><p className="whitespace-pre-line">{p}</p></article>)}
        </div>
      </Section>
      <Section title="How we plan to reach the first 100 customers">
        <p className="mb-3 text-soft">This is a plan. None of it has happened yet.</p>
        <Table label="Channel plan" head={["Channel", "Owner", "Weekly action", "Target"]} rows={CHANNELS} />
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{FIRST_100.map(([w, d]) => <li key={w} className="card"><strong>{w}</strong><p>{d}</p></li>)}</ol>
      </Section>
    </>
  );
}
