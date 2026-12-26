import type { Analysis, BudgetInput, BudgetResult, Doc, DocCheck, DraftSection, KnowledgeBlock, Plan, Score } from "@/lib/types";
import { checkBudget } from "./budget";
import { checkDocuments } from "./checker";
import { assignTasks, computeScore, type ScoreInput } from "./coordinator";
import { planMilestones } from "./dates";
import { buildDraft } from "./drafter";
import { readCall, type ReadOptions } from "./reader";

type Special = { title: string; tags: string[]; match: string };
/** One interface for all five agents. Whatever provider is used, lib/engine/harness.ts checks its output the same way. */
export interface ReasoningProvider {
  readonly name: string;
  readonly active: boolean;
  read(text: string, opts: ReadOptions): Analysis;
  check(docs: Doc[], a: Analysis, rulesOff: string[]): DocCheck[];
  budget(b: BudgetInput, cap: Analysis["indirectCap"], rulesOff: string[]): BudgetResult;
  draft(a: Analysis, kb: KnowledgeBlock[], special: Special): DraftSection[];
  score(input: ScoreInput): Score;
  plan(a: Analysis, docs: DocCheck[], b: BudgetResult | null, d: DraftSection[], asOf: string, rulesOff: string[]): Plan;
}
export const RuleProvider: ReasoningProvider = {
  name: "Rule-based mode", active: true,
  read: readCall, check: checkDocuments, budget: checkBudget, draft: buildDraft, score: computeScore,
  plan: (a, docs, b, d, asOf, rulesOff) => { const milestones = planMilestones(a.deadline.utc, asOf, rulesOff); return { milestones, tasks: assignTasks(a, docs, b, d, milestones) }; },
};
const off = (): never => { throw new Error("ModelProvider is a documented slot and is not active in this version."); };
/**
 * Slot for a language model, inactive. To use one later: implement these methods with a model that returns the same
 * typed objects, then set `active`. Zod schemas, line-number checks, source checks and human approval stay in place.
 */
export const ModelProvider: ReasoningProvider = { name: "Model mode (inactive)", active: false, read: off, check: off, budget: off, draft: off, score: off, plan: off };
export const provider: ReasoningProvider = RuleProvider;
