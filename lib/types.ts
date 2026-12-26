import { z } from "zod";

export const MAX_BYTES = 200 * 1024;
export const DOC_TYPES = ["registration", "audit", "tax", "vat", "trade", "bank", "safeguarding", "egp", "cv", "experience"] as const;
export const OWNERS = ["Officer", "Finance", "Program lead"] as const;

export const zReqType = z.enum(["MANDATORY", "DESIRABLE", "PROHIBITION"]);
export const zCategory = z.enum(["eligibility", "documents", "budget", "submission", "technical", "reporting", "safeguarding", "staffing", "unclear"]);
export const zOwner = z.enum(OWNERS);
export const zConfidence = z.enum(["HIGH", "MEDIUM", "LOW"]);
export const zDocType = z.enum(DOC_TYPES);

export const zRequirement = z.object({
  id: z.string(), callId: z.string(), text: z.string().min(1), type: zReqType, category: zCategory,
  sourceLines: z.array(z.number().int().positive()).min(1), ruleId: z.string(), ruleIds: z.array(z.string()).min(1),
  trigger: z.string(), knockout: z.boolean(), confidence: zConfidence,
  status: z.enum(["Open", "Needs human review"]), owner: zOwner, remembered: z.boolean(),
});
export type Requirement = z.infer<typeof zRequirement>;

export const zDeadline = z.object({
  utc: z.string().nullable(), zone: z.string().nullable(), local: z.string().nullable(), dhaka: z.string().nullable(),
  sourceLines: z.array(z.number()), conflict: z.boolean(),
  others: z.array(z.object({ local: z.string(), dhaka: z.string(), line: z.number() })),
  notes: z.array(z.string()), ruleIds: z.array(z.string()),
});
export type Deadline = z.infer<typeof zDeadline>;

export const zAnalysis = z.object({
  callId: z.string(), lineCount: z.number(), language: z.enum(["English", "Bangla", "Mixed"]),
  requirements: z.array(zRequirement), deadline: zDeadline,
  pageLimit: z.object({ pages: z.number().nullable(), note: z.string() }),
  indirectCap: z.object({ pct: z.number(), line: z.number() }).nullable(),
  summary: z.string(), summaryBn: z.string().nullable(),
});
export type Analysis = z.infer<typeof zAnalysis>;

export interface Doc { id: string; type: (typeof DOC_TYPES)[number]; name: string; issuedOn: string | null; expiresOn: string | null; present: boolean }
export const zDocCheck = z.object({
  id: z.string(), type: zDocType, name: z.string(), issuedOn: z.string().nullable(), expiresOn: z.string().nullable(),
  status: z.enum(["Valid", "Expired before deadline", "Expires soon after deadline", "Missing", "Needs human review"]),
  reason: z.string().refine((s) => s.split(/\s+/).length < 30, "Reason must be under 30 words"),
  ruleIds: z.array(z.string()), askedBy: z.array(z.string()),
});
export type DocCheck = z.infer<typeof zDocCheck>;

export const zBudgetInput = z.object({
  style: z.enum(["us-federal", "e-gp", "bd-foreign", "other"]), currency: z.string().max(5),
  lines: z.array(z.object({
    label: z.string().min(1).max(80),
    category: z.enum(["personnel", "travel", "equipment", "participant", "subaward", "other"]),
    amount: z.number().min(0).max(1e12),
  })).min(1).max(60),
  claimedIndirect: z.number().min(0).max(1e12), statedTotal: z.number().min(0).max(1e13),
});
export type BudgetInput = z.infer<typeof zBudgetInput>;

export const zBudgetResult = z.object({
  direct: z.number(), mtdc: z.number().nullable(), allowedIndirect: z.number().nullable(), claimedIndirect: z.number(),
  overBy: z.number().nullable(), currency: z.string(),
  checks: z.array(z.object({ ruleId: z.string(), result: z.enum(["pass", "fail", "warn"]), text: z.string() })),
  steps: z.array(z.string()),
});
export type BudgetResult = z.infer<typeof zBudgetResult>;

export interface KnowledgeBlock { id: string; title: string; text: string; tags: string[]; owner: (typeof OWNERS)[number]; lastReviewed: string }
export const NO_CONTENT = "No approved content found, a person must write this";
export const zDraftSection = z.object({
  id: z.string(), title: z.string(), requirementIds: z.array(z.string()), knowledgeIds: z.array(z.string()),
  text: z.string().min(1), approvedContent: z.boolean(),
  matches: z.array(z.object({ id: z.string(), score: z.number() })),
});
export type DraftSection = z.infer<typeof zDraftSection>;

export const zWeights = z.object({
  eligibility: z.number().int().min(0).max(100), documents: z.number().int().min(0).max(100), budget: z.number().int().min(0).max(100),
  time: z.number().int().min(0).max(100), draft: z.number().int().min(0).max(100),
}).refine((w) => w.eligibility + w.documents + w.budget + w.time + w.draft === 100, "Weights must total 100");
export type Weights = z.infer<typeof zWeights>;
export const DEFAULT_WEIGHTS: Weights = { eligibility: 30, documents: 25, budget: 20, time: 15, draft: 10 };

export const zScore = z.object({
  decision: z.enum(["GO", "CONDITIONAL", "NO-GO"]), score: z.number().min(0).max(100),
  parts: z.array(z.object({ key: z.string(), label: z.string(), points: z.number(), max: z.number(), lost: z.number(), why: z.string() })),
  knockouts: z.array(z.object({ requirementId: z.string(), text: z.string(), reason: z.string(), ruleIds: z.array(z.string()) })),
  cap: z.object({ ruleId: z.string(), reasons: z.array(z.object({ text: z.string(), ruleIds: z.array(z.string()) })).min(1) }).nullable(),
  fixes: z.array(z.string()), asOf: z.string(),
});
export type Score = z.infer<typeof zScore>;

export const zPlan = z.object({
  milestones: z.array(z.object({ key: z.string(), name: z.string(), date: z.string(), weekday: z.string(), movedFrom: z.string().nullable(), owner: zOwner, past: z.boolean() })),
  tasks: z.array(z.object({ title: z.string(), owner: zOwner, due: z.string().nullable(), requirementId: z.string().nullable() })),
});
export type Plan = z.infer<typeof zPlan>;

export interface Rule { id: string; text: string; source: string; jurisdiction: string; lastChecked: string; status: "Confirmed" | "Verify" }

export const ROLES = ["Officer", "Finance", "Approver"] as const;
export type Role = (typeof ROLES)[number];
export interface Session { role: Role; actor: string }

export interface AuditEvent {
  id: string; time: string; role: string; agent: string; action: string; ruleIds: string[];
  inputHash: string; result: string; confidence: string;
}

export const zApprovalItem = z.object({
  id: z.string(), kind: z.enum(["go-no-go", "not-applicable", "deadline-conflict", "ready-to-submit"]),
  callId: z.string(), title: z.string().max(300), detail: z.string().max(1200), ruleIds: z.array(z.string()),
  preparedBy: z.string(), preparedAt: z.string(), subject: z.string().max(600),
});
export type ApprovalItem = z.infer<typeof zApprovalItem>;
export interface SignedItem { item: ApprovalItem; sig: string }
export interface Receipt { receiptId: string; decision: "approved" | "rejected"; item: ApprovalItem; approvedBy: string; at: string; sig: string }

export interface EngineConfig { rulesOff: string[]; weights: Weights }
export const DEFAULT_CONFIG: EngineConfig = { rulesOff: [], weights: DEFAULT_WEIGHTS };
