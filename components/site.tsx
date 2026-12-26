"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useWorkspace } from "./workspace";

const MAIN: [string, string, string][] = [["/app", "Workspace", "কাজের জায়গা"], ["/features", "Features", "সুবিধা"], ["/admin", "Admin", "অ্যাডমিন"], ["/audit", "Audit", "নিরীক্ষা লগ"], ["/docs", "Docs", "নির্দেশিকা"]];
const MORE: [string, string, string][] = [["/data", "Data", "তথ্য"], ["/security", "Security", "নিরাপত্তা"], ["/architecture", "Architecture", "কাঠামো"], ["/presentation", "Presentation", "উপস্থাপনা"], ["/pitchdeck", "Pitch deck", "পিচ ডেক"]];
const STEPS: [string, string, string][] = [["/app", "Board", "বোর্ড"], ["/app/analyze", "Analyse", "বিশ্লেষণ"], ["/app/documents", "Documents", "কাগজপত্র"], ["/app/score", "Score", "স্কোর"], ["/app/budget", "Budget", "বাজেট"], ["/app/draft", "Draft", "খসড়া"], ["/app/timeline", "Timeline", "সময়সূচি"]];

export const Logo = () => (
  <svg viewBox="0 0 40 24" width="40" height="24" aria-hidden="true" fill="none" strokeWidth="2.4" strokeLinecap="round">
    <path d="M2 18h36" stroke="#f3b57a" /><path d="M4 18C10 4 30 4 36 18" stroke="#fff" /><path d="M12 10.5V18M20 7.5V18M28 10.5V18" stroke="#fff" />
  </svg>
);
function RoleAndLang() {
  const { role, ws, update } = useWorkspace();
  return (
    <div className="flex items-center gap-2">
      <span className="hidden sm:inline rounded-md bg-white/10 px-2 py-1 text-sm" title="Your demo role">{role}</span>
      <button type="button" className="min-h-10 rounded-md border border-white/40 px-3 text-sm font-semibold hover:bg-white/10" lang={ws.lang === "en" ? "bn" : "en"}
        onClick={() => update((w) => ({ lang: w.lang === "en" ? "bn" : "en" }))}>{ws.lang === "en" ? "বাংলা" : "English"}</button>
    </div>
  );
}
export function SiteHeader() {
  const path = usePathname();
  const { t, saveFailed } = useWorkspace();
  const menus = useRef<HTMLDivElement>(null);
  useEffect(() => { menus.current?.querySelectorAll("details").forEach((d) => { d.open = false; }); }, [path]);
  const here = (h: string) => (path === h || (h !== "/app" ? path.startsWith(`${h}/`) : path.startsWith("/app/")));
  const cls = (h: string) => `block rounded-md px-3 py-2 ${here(h) ? "bg-white text-deep font-semibold" : "hover:bg-white/10"}`;
  const item = ([h, en, bn]: [string, string, string]) => <Link key={h} href={h} className={cls(h)} aria-current={here(h) ? "page" : undefined}>{t(en, bn)}</Link>;
  return (
    <header className="sticky top-0 z-40 bg-deep text-white">
      <div ref={menus} className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:px-6">
        <Link href="/" className="mr-auto flex items-center gap-2 text-lg font-semibold"><Logo />ProposalSetu</Link>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-1">
          {MAIN.map(item)}
          <details className="relative"><summary className="cursor-pointer list-none rounded-md px-3 py-2 hover:bg-white/10">{t("More", "আরও")} ▾</summary>
            <div className="absolute right-0 mt-1 w-48 rounded-lg border border-white/20 bg-deep p-2">{MORE.map(item)}</div></details>
        </nav>
        <RoleAndLang />
        <details className="lg:hidden"><summary className="flex min-h-10 cursor-pointer list-none items-center rounded-md border border-white/40 px-3 text-sm font-semibold">{t("Menu", "মেনু")}</summary>
          <nav aria-label="Menu" className="absolute inset-x-0 top-full grid grid-cols-2 gap-1 border-t border-white/20 bg-deep p-3">{[...MAIN, ...MORE].map(item)}</nav></details>
      </div>
      {saveFailed && <p className="bg-warm px-4 py-1 text-center text-sm">Your browser is not saving this workspace. Your work will be lost when you close the page.</p>}
    </header>
  );
}
export function AppNav() {
  const path = usePathname();
  const { t, ws, update } = useWorkspace();
  const tour = [["/app/analyze", "Analyse", "Choose a call and click Analyse. Every line shows its rule."], ["/app/documents", "Documents", "Click Check documents. Look for the expired audit report."], ["/app/score", "Score", "Click Calculate, then add the e-GP registration."], ["/app/draft", "Draft", "Click Build draft, then request approval."]] as const;
  const step = ws.tour === null ? null : tour[Math.min(ws.tour, 3)];
  return (
    <>
      <nav aria-label="Workspace steps" className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1 border-b border-line">
          {STEPS.map(([h, en, bn]) => <li key={h}><Link href={h} aria-current={path === h ? "page" : undefined} className={`block border-b-[3px] px-3 py-2 ${path === h ? "border-warm font-semibold" : "border-transparent text-soft hover:text-ink"}`}>{t(en, bn)}</Link></li>)}
        </ul>
      </nav>
      {step && ws.tour !== null && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-[#efc9a3] bg-warm-soft px-4 py-3" role="status">
          <p className="flex-1 basis-60"><strong>Guided tour, step {ws.tour + 1} of 4: {step[1]}.</strong> {step[2]}</p>
          {path !== step[0] && <Link className="btn btn-warm btn-sm" href={step[0]}>Go to {step[1]}</Link>}
          {ws.tour < 3 ? <Link className="btn btn-sm" href={tour[ws.tour + 1][0]} onClick={() => update((w) => ({ tour: (w.tour ?? 0) + 1 }))}>Next: {tour[ws.tour + 1][1]}</Link> : <Link className="btn btn-sm" href="/admin/approvals" onClick={() => update(() => ({ tour: null }))}>Finish: approvals</Link>}
          <button type="button" className="link text-sm" onClick={() => update(() => ({ tour: null }))}>End tour</button>
        </div>
      )}
    </>
  );
}
export function SiteFooter() {
  const { t } = useWorkspace();
  return (
    <footer className="mt-12 border-t border-line bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 text-[0.9688rem] sm:px-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">{[["/demo-user", "Try as officer", "অফিসার হিসেবে দেখুন"], ["/demo-admin", "Try as admin", "অ্যাডমিন হিসেবে দেখুন"], ...MAIN, ...MORE].map(([h, en, bn]) => <li key={h}><Link className="link" href={h}>{t(en, bn)}</Link></li>)}</ul>
        <p className="prose-w mt-4 text-soft">ProposalSetu is an early version with no customers yet. Every organisation, funder and call shown is made up. It is not legal advice, and it never submits to a portal for you.</p>
      </div>
    </footer>
  );
}
