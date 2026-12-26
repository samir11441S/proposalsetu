import { NO_CONTENT, type Analysis, type DraftSection, type KnowledgeBlock, type Requirement } from "@/lib/types";

export const MIN_SCORE = 4;
export const MAX_WORDS = 250;
export interface SectionPlan { id: string; title: string; tags: string[]; match: string }
export const sectionPlan = (special: { title: string; tags: string[]; match: string }): SectionPlan[] => [
  { id: "S1", title: "Organisation and track record", tags: ["mission", "organisation", "experience"], match: "registered|experience|similar training contracts|নিবন্ধিত|অভিজ্ঞতা|legal" },
  { id: "S2", title: "Approach and activities", tags: ["consultation", "activities", "training"], match: "work plan|consulted|participants|curriculum|activities|women|প্রশিক্ষণ" },
  { id: "S3", title: "Monitoring, evaluation and reporting", tags: ["monitoring", "evaluation", "reporting"], match: "report|indicator|evaluation|attendance|প্রতিবেদন" },
  { id: "S4", title: "Team and safeguarding", tags: ["staffing", "safeguarding"], match: "project manager|safeguarding|team|staff|সমন্বয়কারী|সুরক্ষা" },
  { id: "S5", ...special },
];
const STOP = new Set("the and for with that this must shall should each every from their they are our have has will been before after into its who all any one not proposal applicants applicant include".split(" "));
const words = (s: string) => new Set((s.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}]{4,}/gu) ?? []).filter((w) => !STOP.has(w)));

/** 3 points per shared tag plus up to 3 for shared words, so words alone never pass the minimum. */
export function scoreBlock(tags: string[], reqText: string, k: KnowledgeBlock): number {
  const tagHits = k.tags.filter((t) => tags.includes(t)).length;
  const kw = words(`${k.title} ${k.text}`);
  const shared = [...words(reqText)].filter((w) => kw.has(w)).length;
  return tagHits * 3 + Math.min(3, shared);
}
export function buildDraft(a: Analysis, kb: KnowledgeBlock[], special: { title: string; tags: string[]; match: string }): DraftSection[] {
  const used = new Set<string>();
  return sectionPlan(special).map((s) => {
    const re = new RegExp(s.match.normalize("NFC"), "i");
    const reqs: Requirement[] = a.requirements.filter((r) => r.type !== "PROHIBITION" && re.test(r.text) && !used.has(r.id)).slice(0, 6);
    if (s.id !== "S5") for (const r of reqs) if (!new RegExp(special.match.normalize("NFC"), "i").test(r.text)) used.add(r.id);
    const own = reqs.filter((r) => s.id === "S5" || !new RegExp(special.match.normalize("NFC"), "i").test(r.text));
    const matches = kb.map((k) => ({ id: k.id, score: scoreBlock(s.tags, `${s.title} ${own.map((r) => r.text).join(" ")}`, k) }))
      .filter((m) => m.score >= MIN_SCORE).sort((x, y) => y.score - x.score || x.id.localeCompare(y.id)).slice(0, 2);
    const blocks = matches.map((m) => kb.find((k) => k.id === m.id)!);
    return {
      id: s.id, title: s.title, requirementIds: own.map((r) => r.id), knowledgeIds: blocks.map((b) => b.id), matches,
      text: blocks.length ? blocks.map((b) => `${b.text} [${b.id}]`).join("\n\n") : NO_CONTENT, approvedContent: blocks.length > 0,
    };
  });
}
/** Checks that run on every section before anyone sees it. */
export function draftProblems(sections: DraftSection[], kb: KnowledgeBlock[]): string | null {
  for (const s of sections) {
    if (!s.knowledgeIds.length && s.text !== NO_CONTENT) return `${s.id} has text but no source`;
    if (s.text.split(/\s+/).length > MAX_WORDS) return `${s.id} is longer than ${MAX_WORDS} words`;
    const source = s.knowledgeIds.map((id) => kb.find((k) => k.id === id)?.text ?? "").join(" ");
    const numbers = s.text.replace(/\[KB-\d+\]/g, "").match(/\d[\d,]*/g) ?? [];
    if (numbers.some((x) => !source.includes(x))) return `${s.id} has a number with no source`;
  }
  return null;
}
