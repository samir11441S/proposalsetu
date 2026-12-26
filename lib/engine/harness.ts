import { createHash, randomUUID } from "node:crypto";
import type { z } from "zod";
import { KNOWLEDGE } from "@/data/org";
import { zAnalysis, zBudgetResult, zDocCheck, zDraftSection, zPlan, zScore, type Analysis, type AuditEvent, type DraftSection } from "@/lib/types";
import { draftProblems } from "./drafter";

export const hashInput = (x: unknown) => createHash("sha256").update(typeof x === "string" ? x : JSON.stringify(x)).digest("hex").slice(0, 16);
export type AgentResult<T> = { ok: true; data: T; event: AuditEvent } | { ok: false; message: "Needs human review"; event: AuditEvent };
const LIMIT_MS = 5000;

export function runAgent<T>(o: {
  agent: string; action: string; role: string; input: unknown; schema: z.ZodType<T>; run: () => T;
  problem?: (data: T) => string | null; describe: (data: T) => { result: string; ruleIds: string[]; confidence: string };
}): AgentResult<T> {
  const event: AuditEvent = { id: randomUUID().slice(0, 8), time: new Date().toISOString(), role: o.role, agent: o.agent, action: o.action, ruleIds: [], inputHash: hashInput(o.input), result: "", confidence: "" };
  try {
    const start = performance.now();
    const parsed = o.schema.safeParse(o.run());
    const problem = !parsed.success ? "output did not match its schema" : performance.now() - start > LIMIT_MS ? "took longer than 5 seconds" : o.problem?.(parsed.data) ?? null;
    if (problem || !parsed.success) return { ok: false, message: "Needs human review", event: { ...event, result: `Output discarded: ${problem}`, confidence: "NONE" } };
    return { ok: true, data: parsed.data, event: { ...event, ...o.describe(parsed.data) } };
  } catch {
    return { ok: false, message: "Needs human review", event: { ...event, result: "Output discarded: the agent failed", confidence: "NONE" } };
  }
}
/** Every requirement must point at a line that exists and is not blank. */
export function lineProblem(text: string) {
  const lines = text.split(/\r?\n/);
  return (a: Analysis) => {
    const bad = a.requirements.find((r) => r.sourceLines.some((n) => !lines[n - 1]?.trim()));
    return bad ? `${bad.id} has no valid source line` : null;
  };
}
export const draftCheck = (d: DraftSection[]) => draftProblems(d, KNOWLEDGE);
export const schemas = { analysis: zAnalysis, docs: zDocCheck.array(), budget: zBudgetResult, draft: zDraftSection.array(), score: zScore, plan: zPlan };
