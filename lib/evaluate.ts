import { CALLS, callText, type SampleCall } from "@/data/calls";
import type { Requirement } from "@/lib/types";
import { readCall } from "./engine/reader";

const TYPE = { M: "MANDATORY", D: "DESIRABLE", P: "PROHIBITION" } as const;
export interface CallEval { id: string; title: string; language: string; labelled: number; mandatory: number; mandatoryFound: number; mandatoryRecall: number; recall: number; precision: number; missed: { line: number; text: string; label: string }[]; extra: { line: number; text: string }[] }

export function evaluateCall(c: SampleCall, variants = true): CallEval {
  const reqs: Requirement[] = readCall(callText(c), { variants, prefix: c.prefix, callId: c.id }).requirements;
  const labelled = c.rows.map(([l, text], i) => ({ label: l, text, line: i + 1 })).filter((r) => r.label !== "") as { label: "M" | "D" | "P"; text: string; line: number }[];
  const found = (r: (typeof labelled)[number]) => reqs.some((q) => q.type === TYPE[r.label] && q.sourceLines.includes(r.line));
  const right = (q: Requirement) => labelled.some((r) => TYPE[r.label] === q.type && q.sourceLines.includes(r.line));
  const mand = labelled.filter((r) => r.label === "M"), mf = mand.filter(found).length;
  return {
    id: c.id, title: c.title, language: c.language, labelled: labelled.length, mandatory: mand.length, mandatoryFound: mf, mandatoryRecall: mf / mand.length,
    recall: labelled.filter(found).length / labelled.length, precision: reqs.length ? reqs.filter(right).length / reqs.length : 0,
    missed: labelled.filter((r) => !found(r)).map((r) => ({ line: r.line, text: r.text, label: TYPE[r.label] })),
    extra: reqs.filter((q) => !right(q)).map((q) => ({ line: q.sourceLines[0], text: q.text })),
  };
}
export function evaluateAll(variants = true) {
  const calls = CALLS.map((c) => evaluateCall(c, variants));
  const sum = (list: CallEval[]) => { const f = list.reduce((s, c) => s + c.mandatoryFound, 0), m = list.reduce((s, c) => s + c.mandatory, 0); return { found: f, mandatory: m, recall: f / m, precision: list.reduce((s, c) => s + c.precision, 0) / list.length }; };
  return { calls, overall: sum(calls), byLanguage: (["English", "Bangla", "Mixed"] as const).map((language) => ({ language, ...sum(calls.filter((c) => c.language === language)) })) };
}
