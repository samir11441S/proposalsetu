import type { BudgetInput, BudgetResult } from "@/lib/types";

const n = (x: number) => x.toLocaleString("en-US", { maximumFractionDigits: 2 });
const SUBAWARD_LIMIT = 50000;
const RATE = 0.15;

export function checkBudget(b: BudgetInput, cap: { pct: number; line: number } | null = null, rulesOff: string[] = []): BudgetResult {
  const on = (id: string) => !rulesOff.includes(id);
  const m = (x: number) => `${b.currency}${n(x)}`;
  const direct = b.lines.reduce((s, l) => s + l.amount, 0);
  const total = direct + b.claimedIndirect;
  const checks: BudgetResult["checks"] = [];
  const steps = [`Direct total = ${b.lines.map((l) => n(l.amount)).join(" + ")} = ${m(direct)}`];
  let mtdc: number | null = null, allowed: number | null = null;

  if (on("BR-01")) {
    const diff = b.statedTotal - total;
    steps.push(`Lines plus indirect = ${n(direct)} + ${n(b.claimedIndirect)} = ${m(total)}. Stated total = ${m(b.statedTotal)}`);
    checks.push(Math.abs(diff) < 0.01
      ? { ruleId: "BR-01", result: "pass", text: "Budget lines add up to the stated total." }
      : { ruleId: "BR-01", result: "fail", text: `Lines add up to ${m(total)} but the stated total is ${m(b.statedTotal)}. Difference: ${m(Math.abs(diff))}.` });
  }
  if (cap && on("BR-03")) {
    allowed = direct * cap.pct / 100;
    steps.push(`The call states its own cap on line ${cap.line}: ${cap.pct}% of direct costs = ${n(direct)} x ${cap.pct}% = ${m(allowed)}`);
    checks.push(verdict("BR-03", allowed, b.claimedIndirect, m));
  } else if (b.style === "us-federal" && on("BR-02")) {
    const parts = b.lines.filter((l) => l.category !== "equipment" && l.category !== "participant")
      .map((l) => (l.category === "subaward" ? Math.min(l.amount, SUBAWARD_LIMIT) : l.amount));
    mtdc = parts.reduce((s, x) => s + x, 0);
    allowed = Math.round(mtdc * RATE * 100) / 100;
    for (const l of b.lines) {
      if (l.category === "equipment" || l.category === "participant") steps.push(`Leave out ${l.label}: ${m(l.amount)}`);
      if (l.category === "subaward") steps.push(l.amount > SUBAWARD_LIMIT ? `${l.label}: count only the first ${m(SUBAWARD_LIMIT)} of ${m(l.amount)}` : `${l.label}: count all of ${m(l.amount)}`);
    }
    steps.push(`MTDC = ${parts.map(n).join(" + ")} = ${m(mtdc)}`, `Maximum indirect = 15% of ${n(mtdc)} = ${m(allowed)}`);
    checks.push(verdict("BR-02", allowed, b.claimedIndirect, m));
    if (b.claimedIndirect > allowed && Math.abs(b.claimedIndirect - direct * RATE) < 1)
      steps.push(`The claimed figure equals 15% of all direct cost (${n(direct)} x 15%). That is a common mistake: the base must be MTDC.`);
  }
  if (b.style === "bd-foreign" && on("BR-04")) {
    const pct = total ? (b.claimedIndirect / total) * 100 : 0;
    steps.push(`Administration share = ${n(b.claimedIndirect)} / ${n(total)} = ${pct.toFixed(1)}%`);
    checks.push(pct > 20
      ? { ruleId: "BR-04", result: "warn", text: `Administration is ${pct.toFixed(1)}% of the budget, above 20%. This rule has status Verify, so check it with a professional.` }
      : { ruleId: "BR-04", result: "pass", text: `Administration is ${pct.toFixed(1)}% of the budget, not above 20%.` });
  }
  return { direct, mtdc, allowedIndirect: allowed, claimedIndirect: b.claimedIndirect, overBy: allowed === null ? null : Math.max(0, b.claimedIndirect - allowed), currency: b.currency, checks, steps };
}
function verdict(ruleId: string, allowed: number, claimed: number, m: (x: number) => string): BudgetResult["checks"][number] {
  return claimed > allowed + 0.01
    ? { ruleId, result: "fail", text: `Indirect cost is over the limit by ${m(claimed - allowed)}. Allowed ${m(allowed)}, claimed ${m(claimed)}.` }
    : { ruleId, result: "pass", text: `Indirect cost ${m(claimed)} is within the limit of ${m(allowed)}.` };
}
/** BD-01 note for foreign-funded projects. Status of the rule is Verify. */
export const fd6Note = (yearlyTaka: number) => yearlyTaka <= 5000000
  ? "Prior approval may not be needed since the 2025-26 amendment, verify."
  : "Plan for NGO Affairs Bureau approval on form FD-6 before the project starts.";
