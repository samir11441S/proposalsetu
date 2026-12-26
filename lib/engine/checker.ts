import type { Analysis, Doc, DocCheck, Requirement } from "@/lib/types";
import { DAY, DHAKA, zonedToUtc } from "./dates";

type DocType = Doc["type"];
const NEED: [DocType, RegExp][] = [
  ["egp", /\be-?gp\b/i],
  ["vat", /vat registration/i],
  ["registration", /registration|registered|নিবন্ধ/i],
  ["audit", /audit|নিরীক্ষা/i],
  ["tax", /tax clearance/i],
  ["trade", /trade licen[cs]e/i],
  ["bank", /bank (?:account|solvency)|ব্যাংক হিসাব/i],
  ["safeguarding", /safeguarding policy|সুরক্ষা নীতি/i],
  ["cv", /\bCVs?\b/],
  ["experience", /completion certificate|similar (?:training )?contracts|experience|অভিজ্ঞতা/i],
];
export function docsNeeded(r: Pick<Requirement, "text" | "type">): DocType[] {
  if (r.type !== "MANDATORY") return [];
  const text = r.text.normalize("NFC").replace(/\s+/g, " ");
  const hits = NEED.filter(([, re]) => new RegExp(re.source.normalize("NFC"), re.flags).test(text)).map(([t]) => t);
  // "registered on e-GP" and "VAT registration" are not the NGO registration certificate.
  return hits.includes("registration") && (hits.includes("egp") || (hits.includes("vat") && !/registration certificate|registered/i.test(text))) ? hits.filter((t) => t !== "registration") : hits;
}

export function checkDocuments(docs: Doc[], a: Pick<Analysis, "deadline" | "requirements">, rulesOff: string[] = []): DocCheck[] {
  const deadline = a.deadline.utc ? Date.parse(a.deadline.utc) : null;
  return docs.map((d) => {
    const askedBy = a.requirements.filter((r) => docsNeeded(r).includes(d.type)).map((r) => r.id);
    const base = { id: d.id, type: d.type, name: d.name, issuedOn: d.issuedOn, expiresOn: d.expiresOn, askedBy };
    const egp = d.type === "egp" && !rulesOff.includes("BD-02") ? ["BD-02"] : [];
    if (!d.present) return { ...base, status: "Missing" as const, reason: "Not in the document register. Get it before you submit.", ruleIds: ["DC-01", ...egp] };
    if (!d.expiresOn) return { ...base, status: "Valid" as const, reason: "No expiry date applies.", ruleIds: ["DC-01", ...egp] };
    if (deadline === null) return { ...base, status: "Needs human review" as const, reason: "The call has no clear deadline, so expiry cannot be checked.", ruleIds: ["DC-01"] };
    const [y, m, day] = d.expiresOn.split("-").map(Number);
    // Valid until the end of the expiry day, Dhaka time.
    const ends = zonedToUtc(y, m, day, 23, 59, DHAKA).getTime();
    const gap = Math.floor((ends - deadline) / DAY);
    if (ends < deadline && !rulesOff.includes("DC-01")) return { ...base, status: "Expired before deadline" as const, reason: `Expires ${d.expiresOn}, before the submission deadline. It counts as missing.`, ruleIds: ["DC-01"] };
    if (gap <= 30 && ends >= deadline && !rulesOff.includes("DC-02")) return { ...base, status: "Expires soon after deadline" as const, reason: `Expires ${d.expiresOn}, only ${gap} days after the deadline. Renew it now.`, ruleIds: ["DC-02"] };
    return { ...base, status: "Valid" as const, reason: `Valid until ${d.expiresOn}, after the deadline.`, ruleIds: ["DC-01", ...egp] };
  });
}
export type Evidence = { status: "met" | "missing" | "review"; reason: string; ruleIds: string[] };
export function evidenceFor(r: Requirement, checks: DocCheck[]): Evidence {
  const need = docsNeeded(r);
  if (!need.length) return { status: "review", reason: "No document proves this. A person must confirm it.", ruleIds: r.ruleIds };
  const bad = checks.find((c) => need.includes(c.type) && (c.status === "Missing" || c.status === "Expired before deadline"));
  if (bad) return { status: "missing", reason: `${bad.name}: ${bad.status.toLowerCase()}.`, ruleIds: bad.ruleIds };
  if (checks.some((c) => need.includes(c.type) && c.status === "Needs human review")) return { status: "review", reason: "Document dates need a person to check.", ruleIds: ["DC-01"] };
  return { status: "met", reason: `Proved by ${checks.filter((c) => need.includes(c.type)).map((c) => c.id).join(", ")}.`, ruleIds: ["DC-01"] };
}
