import type { Analysis, BudgetResult, DocCheck, DraftSection, Plan, Requirement, Score, Weights } from "@/lib/types";
import { evidenceFor } from "./checker";
import { DAY } from "./dates";

const r1 = (x: number) => Math.round(x * 10) / 10;
export interface ScoreInput { analysis: Analysis; docs: DocCheck[]; budget: BudgetResult | null; draft: DraftSection[]; weights: Weights; asOf: string; excluded?: string[] }

export function decide(score: number, knockouts: number): Score["decision"] {
  if (knockouts > 0) return "NO-GO"; // EX-04: no score can override a failed knock-out.
  return score >= 80 ? "GO" : score >= 60 ? "CONDITIONAL" : "NO-GO";
}
export function computeScore({ analysis, docs, budget, draft, weights, asOf, excluded = [] }: ScoreInput): Score {
  const active = analysis.requirements.filter((r) => !excluded.includes(r.text));
  const elig = active.filter((r) => r.type === "MANDATORY" && r.category === "eligibility");
  const ev = elig.map((r) => ({ r, e: evidenceFor(r, docs) }));
  const value = { met: 1, review: 0.5, missing: 0 };
  const eligRatio = ev.length ? ev.reduce((s, x) => s + value[x.e.status], 0) / ev.length : 0.5;
  const failed = ev.filter((x) => x.r.knockout && x.e.status === "missing");
  const review = ev.filter((x) => x.e.status === "review").length;

  const asked = docs.filter((d) => d.askedBy.some((id) => active.some((r) => r.id === id)));
  const dv = { Valid: 1, "Expires soon after deadline": 0.8, "Needs human review": 0.5, "Expired before deadline": 0, Missing: 0 };
  const docRatio = asked.length ? asked.reduce((s, d) => s + dv[d.status], 0) / asked.length : 0.5;
  const badDocs = asked.filter((d) => d.status !== "Valid");

  const fails = budget?.checks.filter((c) => c.result === "fail") ?? [], warns = budget?.checks.filter((c) => c.result === "warn") ?? [];
  const budRatio = budget ? Math.max(0, 1 - fails.length * 0.6 - warns.length * 0.2) : 0;

  const days = analysis.deadline.utc ? Math.floor((Date.parse(analysis.deadline.utc) - Date.parse(asOf)) / DAY) : null;
  const timeRatio = days === null || days < 0 ? 0 : days >= 30 ? 1 : days >= 14 ? 0.67 : days >= 7 ? 0.33 : 0.1;
  const ready = draft.filter((s) => s.approvedContent).length;
  const draftRatio = draft.length ? ready / draft.length : 0;

  const part = (key: keyof Weights, label: string, ratio: number, why: string) => {
    const max = weights[key], points = r1(max * ratio);
    return { key, label, points, max, lost: r1(max - points), why };
  };
  const parts = [
    part("eligibility", "Eligibility", eligRatio, !ev.length ? "No eligibility line found, a person must check." : failed.length ? failed.map((f) => `${f.r.id}: ${f.e.reason}`).join(" ") : review ? `${review} of ${ev.length} eligibility lines need a person to confirm.` : `All ${ev.length} eligibility lines are proved.`),
    part("documents", "Documents", docRatio, !asked.length ? "No document request was recognised, a person must check." : badDocs.length ? badDocs.map((d) => `${d.name}: ${d.status.toLowerCase()}.`).join(" ") : `All ${asked.length} requested documents are valid.`),
    part("budget", "Budget", budRatio, !budget ? "No budget entered for this call yet." : [...fails, ...warns].map((c) => `${c.ruleId}: ${c.text}`).join(" ") || "All budget checks pass."),
    part("time", "Time left", timeRatio, days === null ? "No deadline found, a person must read the call." : days < 0 ? "The deadline has passed." : `${days} days left before the deadline.`),
    part("draft", "Draft completeness", draftRatio, `${ready} of ${draft.length} sections have approved content.`),
  ];
  const score = r1(parts.reduce((s, p) => s + p.points, 0));
  const knockouts = failed.map((f) => ({ requirementId: f.r.id, text: f.r.text, reason: f.e.reason, ruleIds: [...new Set(["EX-04", ...f.e.ruleIds])] }));
  const fixes = [
    ...failed.map((f) => `Fix the knock-out ${f.r.id} first: ${f.e.reason}`),
    ...badDocs.map((d) => `${d.name}: ${d.reason}`), ...fails.map((c) => c.text),
    ...draft.filter((s) => !s.approvedContent).map((s) => `Write the section "${s.title}".`),
    ...(analysis.deadline.conflict ? ["Ask an approver to confirm which deadline is right (DL-03)."] : []),
  ];
  return { decision: decide(score, knockouts.length), score, parts, knockouts, fixes: [...new Set(fixes)], asOf };
}
export function assignTasks(a: Analysis, docs: DocCheck[], budget: BudgetResult | null, draft: DraftSection[], milestones: Plan["milestones"]): Plan["tasks"] {
  const due = (key: string) => milestones.find((m) => m.key === key)?.date ?? null;
  const owner = (r: Requirement) => r.owner;
  return [
    ...docs.filter((d) => d.askedBy.length && d.status !== "Valid" ).map((d) => ({ title: `${d.status === "Missing" ? "Get" : "Renew"}: ${d.name}`, owner: "Officer" as const, due: due("documents"), requirementId: d.askedBy[0] })),
    ...(budget?.checks.filter((c) => c.result !== "pass").map((c) => ({ title: `Correct the budget (${c.ruleId})`, owner: "Finance" as const, due: due("budget"), requirementId: null })) ?? []),
    ...draft.filter((s) => !s.approvedContent).map((s) => ({ title: `Write section: ${s.title}`, owner: "Program lead" as const, due: due("review"), requirementId: s.requirementIds[0] ?? null })),
    ...a.requirements.filter((r) => r.confidence === "LOW").map((r) => ({ title: `Review unclear line: ${r.text.slice(0, 70)}`, owner: owner(r), due: due("documents"), requirementId: r.id })),
    ...(a.deadline.conflict ? [{ title: "Confirm which deadline is right", owner: "Officer" as const, due: due("documents"), requirementId: null }] : []),
  ];
}
