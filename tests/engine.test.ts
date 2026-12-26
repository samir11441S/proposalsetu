import { describe, expect, test } from "vitest";
import { CALLS, callText, getCall } from "@/data/calls";
import { DOCUMENTS, KNOWLEDGE } from "@/data/org";
import { checkBudget, fd6Note } from "@/lib/engine/budget";
import { checkDocuments } from "@/lib/engine/checker";
import { computeScore, decide } from "@/lib/engine/coordinator";
import { findDeadline, planMilestones, toWorkingDay, weekday, zonedToUtc } from "@/lib/engine/dates";
import { buildDraft, draftProblems } from "@/lib/engine/drafter";
import { runAgent } from "@/lib/engine/harness";
import { classify, normalise, readCall } from "@/lib/engine/reader";
import { projection } from "@/lib/projection";
import { DEFAULT_WEIGHTS, NO_CONTENT, zAnalysis, zWeights } from "@/lib/types";

const read = (id: string, o = {}) => readCall(callText(getCall(id)!), { callId: id, prefix: getCall(id)!.prefix, ...o });

describe("reading rules", () => {
  test("EX-01 mandatory, English and Bangla", () => {
    for (const s of ["You must apply.", "It shall be signed.", "A plan is required.", "This is mandatory.", "Late bids will be rejected.", "আবেদন করতে হবে।", "সনদ আবশ্যক।", "নিবন্ধন বাধ্যতামূলক।"])
      expect(classify(s), s).toMatchObject({ type: "MANDATORY", ruleId: "EX-01" });
  });
  test("EX-02 desirable", () => { for (const s of ["You should call.", "Maps are preferred.", "Partners are encouraged.", "নারীরা অগ্রাধিকার পাবে।"]) expect(classify(s)).toMatchObject({ type: "DESIRABLE", ruleId: "EX-02" }); });
  test("EX-03 prohibition comes before EX-01", () => { for (const s of ["You must not charge a fee.", "It shall not be sold.", "Firms are not eligible.", "ফি নেওয়া যাবে না।"]) expect(classify(s)).toMatchObject({ type: "PROHIBITION", ruleId: "EX-03" }); });
  test("not required is not a requirement", () => expect(classify("Cost share is not required.")).toBeNull());
  test("EX-04 eligibility and mandatory is a knock-out", () => { const r = readCall("Applicants must be legally registered non-profit organisations.").requirements[0]; expect(r.knockout).toBe(true); expect(r.ruleIds).toContain("EX-04"); });
  test("EX-05 no clear category goes to a person", () => { const r = readCall("Colour coding as shown is mandatory.").requirements[0]; expect(r).toMatchObject({ confidence: "LOW", status: "Needs human review" }); expect(r.ruleIds).toContain("EX-05"); });
  test("headings with the word requirements are skipped", () => { const a = readCall("GENERAL REQUIREMENTS\n\n2. ELIGIBILITY REQUIREMENTS\n\n7. REQUIRED DOCUMENTS\n\nApplicants must sign the form."); expect(a.requirements).toHaveLength(1); expect(a.requirements[0].sourceLines).toEqual([7]); });
  test("a repeated requirement is merged and keeps both lines", () => { const r = read("messy").requirements.filter((x) => /signed budget/i.test(x.text)); expect(r).toHaveLength(1); expect(r[0].sourceLines).toHaveLength(2); });
  test("a wrapped line is joined", () => expect(readCall("Applicants must keep receipts and\nshare them on request.").requirements[0].sourceLines).toEqual([1, 2]));
  test("a missing page limit is reported", () => { expect(read("messy").pageLimit.pages).toBeNull(); expect(read("coastal").pageLimit.pages).toBe(15); expect(read("women").pageLimit.pages).toBe(10); });
  test("a correction is remembered", () => { const t = "Applicants must sign the form."; expect(readCall(t, { corrections: { [normalise(t)]: "DESIRABLE" } }).requirements[0]).toMatchObject({ type: "DESIRABLE", remembered: true }); });
  test("switching off a rule changes the result", () => expect(read("coastal", { rulesOff: ["EX-02"] }).requirements.some((r) => r.type === "DESIRABLE")).toBe(false));
  test("every line number exists in the source", () => { for (const c of CALLS) { const a = read(c.id); zAnalysis.parse(a); for (const r of a.requirements) for (const n of r.sourceLines) expect(c.rows[n - 1][1].trim()).not.toBe(""); } });
  test("F1 and F2 counts", () => { expect(read("coastal").requirements.length).toBeGreaterThanOrEqual(12); const w = read("women"); expect(w.requirements.length).toBeGreaterThanOrEqual(6); expect(w.summaryBn).toContain("১৫ মার্চ ২০২৭"); });
});

describe("deadline rules", () => {
  test("DL-01 New York to Dhaka", () => expect(read("coastal").deadline).toMatchObject({ local: "26 Feb 2027 5:00 PM New York", dhaka: "27 Feb 2027 4:00 AM Dhaka", conflict: false }));
  test("DL-01 daylight saving", () => { expect(zonedToUtc(2027, 1, 15, 17, 0, "America/New_York").toISOString()).toBe("2027-01-15T22:00:00.000Z"); expect(zonedToUtc(2027, 7, 15, 17, 0, "America/New_York").toISOString()).toBe("2027-07-15T21:00:00.000Z"); });
  test("DL-02 no Friday or Saturday", () => {
    expect(toWorkingDay("2027-02-26")).toBe("2027-02-25"); expect(toWorkingDay("2027-02-27")).toBe("2027-02-25"); expect(toWorkingDay("2027-02-28")).toBe("2027-02-28");
    for (const c of CALLS) { const m = planMilestones(read(c.id).deadline.utc, "2026-12-26"); expect(m).toHaveLength(4); for (const x of m) expect(["Friday", "Saturday"]).not.toContain(weekday(x.date)); }
  });
  test("DL-03 two deadlines", () => { const d = read("messy").deadline; expect(d.conflict).toBe(true); expect(d.local).toContain("5 Mar 2027"); expect(d.others[0].local).toContain("12 Mar 2027"); });
  test("no deadline is never guessed", () => { const d = findDeadline("Applicants must submit a form."); expect(d.utc).toBeNull(); expect(d.notes[0]).toContain("Ask a person"); });
  test("a date with two readings goes to a person", () => expect(findDeadline("Deadline: 03/04/2027").utc).toBeNull());
});

describe("document rules", () => {
  const docs = checkDocuments(DOCUMENTS, read("coastal"));
  const by = (t: string) => docs.find((d) => d.type === t)!;
  test("DC-01 expires before the deadline", () => expect(by("audit")).toMatchObject({ status: "Expired before deadline", ruleIds: ["DC-01"] }));
  test("DC-02 expires within 30 days", () => expect(by("bank")).toMatchObject({ status: "Expires soon after deadline", ruleIds: ["DC-02"] }));
  test("exactly one is missing", () => expect(docs.filter((d) => d.status === "Missing").map((d) => d.type)).toEqual(["egp"]));
});

describe("budget rules", () => {
  const b = getCall("coastal")!.budget;
  test("BR-02 worked example", () => { const r = checkBudget(b); expect(r).toMatchObject({ direct: 380000, mtdc: 310000, allowedIndirect: 46500, claimedIndirect: 57000, overBy: 10500 }); expect(r.checks.find((c) => c.ruleId === "BR-02")?.result).toBe("fail"); });
  test("BR-01 total", () => { expect(checkBudget(b).checks[0]).toMatchObject({ ruleId: "BR-01", result: "pass" }); expect(checkBudget({ ...b, statedTotal: 1 }).checks[0].result).toBe("fail"); });
  test("BR-03 the call's own cap wins", () => { const r = checkBudget(b, { pct: 10, line: 3 }); expect(r.allowedIndirect).toBe(38000); expect(r.checks.some((c) => c.ruleId === "BR-02")).toBe(false); });
  test("BR-04 warns above 20%", () => expect(checkBudget(getCall("women")!.budget).checks.find((c) => c.ruleId === "BR-04")?.result).toBe("warn"));
  test("BD-01 note", () => { expect(fd6Note(5000000)).toContain("verify"); expect(fd6Note(5000001)).toContain("FD-6"); });
});

describe("score, draft and projection", () => {
  const scoreOf = (id: string, extra: string[] = [], o: { rulesOff?: string[]; fixed?: boolean } = {}) => {
    const c = getCall(id)!, analysis = read(id), register = DOCUMENTS.map((d) => (extra.includes(d.type) || o.fixed ? { ...d, present: true, expiresOn: "2027-12-25" } : d));
    return computeScore({ analysis, docs: checkDocuments(register, analysis), budget: checkBudget(o.fixed ? { ...c.budget, claimedIndirect: 46500, statedTotal: 426500 } : c.budget, analysis.indirectCap), draft: buildDraft(analysis, KNOWLEDGE, c.special), weights: DEFAULT_WEIGHTS, asOf: "2026-12-26T00:00:00Z", rulesOff: o.rulesOff });
  };
  test("weights total 100", () => { expect(Object.values(DEFAULT_WEIGHTS).reduce((a, x) => a + x, 0)).toBe(100); expect(zWeights.safeParse({ ...DEFAULT_WEIGHTS, time: 16 }).success).toBe(false); });
  test("a knock-out overrides the score", () => { expect(decide(100, 1)).toBe("NO-GO"); expect([decide(80, 0), decide(79.9, 0), decide(60, 0), decide(59.9, 0)]).toEqual(["GO", "CONDITIONAL", "CONDITIONAL", "NO-GO"]); });
  test("F4 e-GP registration changes the decision", () => { const a = scoreOf("ict"), b = scoreOf("ict", ["egp"]); console.log("ict", a.decision, a.score, "->", b.decision, b.score, "| coastal", scoreOf("coastal").decision, scoreOf("coastal").score, "| women", scoreOf("women").decision, scoreOf("women").score, "| messy", scoreOf("messy").decision, scoreOf("messy").score); expect(a.decision).toBe("NO-GO"); expect(a.knockouts[0].ruleIds).toContain("BD-02"); expect(a.knockouts.every((k) => /e-GP/.test(k.text))).toBe(true); expect(b.decision).not.toBe("NO-GO"); expect(b.score).toBeGreaterThan(a.score); });
  test("SC-01 a broken document or budget rule holds a GO at CONDITIONAL", () => {
    expect([decide(95, 0, 1), decide(95, 0, 0), decide(70, 0, 1), decide(50, 0, 1), decide(95, 1, 1)]).toEqual(["CONDITIONAL", "GO", "CONDITIONAL", "NO-GO", "NO-GO"]);
    const s = scoreOf("coastal"); expect(s.score).toBeGreaterThanOrEqual(80); expect(s.decision).toBe("CONDITIONAL");
    expect(s.cap?.ruleId).toBe("SC-01"); expect(s.cap?.reasons.flatMap((r) => r.ruleIds)).toEqual(["DC-01", "BR-02"]);
    expect(scoreOf("ict", ["egp"])).toMatchObject({ decision: "CONDITIONAL", cap: { reasons: [{ ruleIds: ["DC-01"] }] } });
  });
  test("SC-01 lets a GO through once everything is fixed, or when it is switched off", () => {
    expect(scoreOf("coastal", [], { fixed: true })).toMatchObject({ decision: "GO", cap: null });
    expect(scoreOf("coastal", [], { rulesOff: ["SC-01"] })).toMatchObject({ decision: "GO", cap: null });
    expect(scoreOf("messy").cap).toBeNull(); // Already below 80, so nothing was held back.
  });
  test("points and points lost add up", () => { for (const c of CALLS) { const s = scoreOf(c.id); for (const p of s.parts) expect(p.points + p.lost).toBeCloseTo(p.max); } });
  test("F6 five sections, one with no approved content", () => { for (const c of CALLS) { const d = buildDraft(read(c.id), KNOWLEDGE, c.special); expect(d).toHaveLength(5); expect(d.filter((s) => s.text === NO_CONTENT)).toHaveLength(1); expect(draftProblems(d, KNOWLEDGE)).toBeNull(); } });
  test("a draft with an invented number is refused", () => { const d = buildDraft(read("coastal"), KNOWLEDGE, getCall("coastal")!.special); d[0].text += " We won 99 awards."; expect(draftProblems(d, KNOWLEDGE)).toContain("no source"); });
  test("a failed check discards the output", () => expect(runAgent({ agent: "Reader", action: "x", role: "Officer", input: "x", schema: zAnalysis, run: () => ({}) as never, describe: () => ({ result: "", ruleIds: [], confidence: "" }) })).toMatchObject({ ok: false, message: "Needs human review" }));
  test("projection totals match", () => { for (const y of projection()) expect(y.revenue).toBe(y.stated); });
});
