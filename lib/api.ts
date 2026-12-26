import { randomUUID } from "node:crypto";
import { z } from "zod";
import { callText, DEFAULT_SPECIAL, getCall, SAMPLE_TODAY } from "@/data/calls";
import { DOCUMENTS, KNOWLEDGE, RULES } from "@/data/org";
import { fd6Note } from "./engine/budget";
import { buildIcs } from "./engine/dates";
import { draftCheck, hashInput, lineProblem, runAgent, schemas, type AgentResult } from "./engine/harness";
import { provider } from "./engine/provider";
import { readSession, roleCookie, sign, verify } from "./session";
import {
  DEFAULT_CONFIG, DOC_TYPES, MAX_BYTES, ROLES, zApprovalItem, zBudgetInput, zDocType, zReqType, zWeights,
  type Analysis, type ApprovalItem, type AuditEvent, type BudgetInput, type BudgetResult, type DocCheck, type DraftSection, type EngineConfig, type Plan, type Role, type Score, type Session,
} from "./types";

class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

// Best effort only: each serverless instance keeps its own counter.
const hits = new Map<string, { n: number; reset: number }>();
const PER_MINUTE = 120;
function rateLimit(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now(), h = hits.get(ip);
  if (!h || h.reset < now) { if (hits.size > 5000) hits.clear(); hits.set(ip, { n: 1, reset: now + 60000 }); return; }
  if (++h.n > PER_MINUTE) throw new ApiError(429, "Too many requests. Wait a minute and try again.");
}
async function body<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  const tooBig = "This text is larger than 200 KB. Please paste only the sections with instructions, or split the call into parts.";
  // A little room for the JSON around the text. The text itself is checked again below.
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES * 1.5) throw new ApiError(413, tooBig);
  const raw = await req.text();
  if (Buffer.byteLength(raw) > MAX_BYTES * 1.5) throw new ApiError(413, tooBig);
  let data: unknown;
  try { data = JSON.parse(raw || "{}"); } catch { throw new ApiError(400, "The request is not valid JSON."); }
  const t = (data as { text?: unknown } | null)?.text;
  if (typeof t === "string" && Buffer.byteLength(t) > MAX_BYTES) throw new ApiError(413, tooBig);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]?.message ?? "The request is not valid.");
  return parsed.data;
}
function need(s: Session, roles: Role[], what: string) {
  if (!roles.includes(s.role)) throw new ApiError(403, `${s.role} cannot ${what}. This needs the role ${roles.join(" or ")}.`);
}

const zSigned = z.object({ config: z.object({ rulesOff: z.array(z.string().max(8)).max(RULES.length), weights: zWeights }), sig: z.string().max(100) });
const zReceipt = z.object({ item: zApprovalItem, receiptId: z.string(), decision: z.enum(["approved", "rejected"]), approvedBy: z.string(), at: z.string(), sig: z.string() });
const zCall = z.object({
  callId: z.enum(["coastal", "ict", "women", "messy", "own"]), text: z.string().optional(),
  signedConfig: zSigned.nullish(), corrections: z.record(z.string().max(2000), zReqType).optional(),
  addedDocs: z.array(zDocType).max(DOC_TYPES.length).optional(), receipts: z.array(zReceipt).max(50).optional(),
  budget: zBudgetInput.nullish(), foreignDonationTaka: z.number().min(0).max(1e12).optional(),
});
type CallInput = z.infer<typeof zCall>;
const receiptData = (r: { item: ApprovalItem; receiptId: string; decision: string; approvedBy: string; at: string }) => JSON.stringify([r.receiptId, r.decision, r.approvedBy, r.at, zApprovalItem.parse(r.item)]);

function configOf(i: CallInput): EngineConfig {
  const s = i.signedConfig;
  if (!s) return DEFAULT_CONFIG;
  if (!verify(JSON.stringify(s.config), s.sig)) throw new ApiError(400, "These rule settings were not saved by an approver. Use Reset demo and try again.");
  return s.config;
}
function unwrap<T>(r: AgentResult<T>, events: AuditEvent[]): T {
  events.unshift(r.event);
  if (!r.ok) throw Object.assign(new ApiError(422, r.message), { events });
  return r.data;
}
const scoreRules = (s: Score) => [...new Set([...s.knockouts.flatMap((k) => k.ruleIds), ...(s.cap ? [s.cap.ruleId, ...s.cap.reasons.flatMap((r) => r.ruleIds)] : [])])];
interface Pipeline { analysis: Analysis; asOf: string; config: EngineConfig; events: AuditEvent[]; docs?: DocCheck[]; budget?: BudgetResult | null; budgetInput?: BudgetInput | null; draft?: DraftSection[]; score?: Score; plan?: Plan; ics?: string | null }
/** Runs the agents in order. Each page asks for the last step it needs, so every page works on a first visit. */
function pipeline(i: CallInput, role: string, upTo: "read" | "check" | "budget" | "draft" | "score" | "plan"): Pipeline {
  const events: AuditEvent[] = [];
  const cfg = configOf(i), off = cfg.rulesOff;
  const sample = getCall(i.callId);
  const text = sample ? callText(sample) : i.text ?? "";
  if (!text.trim()) throw new ApiError(400, "There is no text to read. Paste the call or choose a sample.");
  const asOf = sample ? SAMPLE_TODAY : new Date().toISOString();
  const analysis = unwrap(runAgent({
    agent: "Reader", action: `Read ${sample?.title ?? "own text"}`, role, input: text, schema: schemas.analysis, problem: lineProblem(text),
    run: () => provider.read(text, { rulesOff: off, corrections: i.corrections, prefix: sample?.prefix, callId: i.callId }),
    describe: (a) => ({ result: a.summary, ruleIds: [...new Set([...a.requirements.flatMap((r) => r.ruleIds), ...a.deadline.ruleIds])].sort(), confidence: a.requirements.some((r) => r.confidence === "LOW") ? "MIXED" : "HIGH" }),
  }), events);
  const out = { analysis, asOf, config: cfg, events };
  if (upTo === "read") return out;

  const added = new Set(i.addedDocs ?? []);
  const register = DOCUMENTS.map((d) => (!d.present && added.has(d.type) ? { ...d, present: true, issuedOn: "2026-12-26", expiresOn: "2027-12-25" } : d));
  const docs = unwrap(runAgent({
    agent: "Checker", action: "Check documents", role, input: [register, analysis.deadline.utc], schema: schemas.docs, run: () => provider.check(register, analysis, off),
    describe: (d) => ({ result: d.filter((x) => x.status !== "Valid").map((x) => `${x.name}: ${x.status}`).join("; ") || "All documents valid", ruleIds: [...new Set(d.flatMap((x) => x.ruleIds))].sort(), confidence: analysis.deadline.conflict ? "MEDIUM" : "HIGH" }),
  }), events);
  if (upTo === "check") return { ...out, docs };

  const input = i.budget ?? sample?.budget ?? null;
  const budget = input && unwrap(runAgent({
    agent: "Budget", action: "Check budget", role, input, schema: schemas.budget, run: () => provider.budget(input, analysis.indirectCap, off),
    describe: (b) => ({ result: b.checks.map((c) => `${c.ruleId} ${c.result}`).join("; "), ruleIds: b.checks.map((c) => c.ruleId), confidence: "HIGH" }),
  }), events);
  if (upTo === "budget") return { ...out, docs, budget, budgetInput: input };

  const draft = unwrap(runAgent({
    agent: "Drafter", action: "Build draft", role, input: analysis.requirements.map((r) => r.id), schema: schemas.draft, problem: draftCheck,
    run: () => provider.draft(analysis, KNOWLEDGE, sample?.special ?? DEFAULT_SPECIAL),
    describe: (d) => ({ result: `${d.filter((s) => s.approvedContent).length} of ${d.length} sections built from ${[...new Set(d.flatMap((s) => s.knowledgeIds))].join(", ")}`, ruleIds: [], confidence: d.every((s) => s.approvedContent) ? "HIGH" : "MIXED" }),
  }), events);
  if (upTo === "draft") return { ...out, docs, budget, draft };

  const excluded = (i.receipts ?? []).filter((r) => r.item.kind === "not-applicable" && r.item.callId === i.callId && r.decision === "approved" && verify(receiptData(r), r.sig)).map((r) => r.item.subject);
  const scoreInput = { analysis, docs, budget, draft, weights: cfg.weights, asOf, excluded, rulesOff: off };
  const score = unwrap(runAgent({
    agent: "Coordinator", action: "Score readiness", role, input: [analysis.callId, docs, cfg.weights], schema: schemas.score, run: () => provider.score(scoreInput),
    describe: (s) => ({ result: `${s.decision}, ${s.score} points${s.knockouts.length ? `, knock-out ${s.knockouts.map((k) => k.requirementId).join(", ")}` : ""}${s.cap ? `, held at CONDITIONAL: ${s.cap.reasons.map((r) => r.text).join(" ")}` : ""}`, ruleIds: scoreRules(s), confidence: s.parts[0].why.includes("person") ? "MEDIUM" : "HIGH" }),
  }), events);
  if (upTo === "score") return { ...out, docs, budget, draft, score };

  const plan = unwrap(runAgent({
    agent: "Coordinator", action: "Plan milestones and tasks", role, input: analysis.deadline, schema: schemas.plan, run: () => provider.plan(analysis, docs, budget, draft, asOf, off),
    describe: (p) => ({ result: `${p.milestones.length} milestones, ${p.tasks.length} tasks`, ruleIds: ["DL-01", "DL-02", ...(analysis.deadline.conflict ? ["DL-03"] : [])], confidence: "HIGH" }),
  }), events);
  const ics = analysis.deadline.utc ? buildIcs(sample?.title ?? "Your call", analysis.deadline.utc, plan.milestones) : null;
  return { ...out, docs, budget, draft, score, plan, ics };
}

const makeItem = (o: Omit<ApprovalItem, "id" | "preparedAt">) => {
  const item = zApprovalItem.parse({ ...o, id: `AP-${randomUUID().slice(0, 6).toUpperCase()}`, preparedAt: new Date().toISOString() });
  return { item, sig: sign(JSON.stringify(item)) };
};
const zRequest = zCall.extend({ kind: zApprovalItem.shape.kind, requirementId: z.string().max(20).optional(), reason: z.string().max(300).optional() });

function requestApproval(i: z.infer<typeof zRequest>, s: Session) {
  need(s, ["Officer", "Finance"], "prepare an item, because an approver may not approve their own work");
  const title = getCall(i.callId)?.title ?? "Your own call";
  const base = { kind: i.kind, callId: i.callId, preparedBy: s.actor };
  if (i.kind === "not-applicable") {
    const r = pipeline(i, s.role, "read").analysis.requirements.find((x) => x.id === i.requirementId);
    if (!r) throw new ApiError(404, "That requirement was not found.");
    return makeItem({ ...base, title: `Mark ${r.id} as not applicable`, detail: `"${r.text.slice(0, 500)}" Reason given: ${i.reason || "none"}`, ruleIds: r.ruleIds, subject: r.text.slice(0, 600) });
  }
  const p = pipeline(i, s.role, "score");
  const score = p.score!;
  if (i.kind === "deadline-conflict") {
    if (!p.analysis.deadline.conflict) throw new ApiError(400, "This call has no deadline conflict.");
    return makeItem({ ...base, title: `Use ${p.analysis.deadline.local} as the deadline`, detail: `${title} states more than one deadline. The other is ${p.analysis.deadline.others.map((o) => `${o.local} on line ${o.line}`).join(", ")}. The earlier one is used until this is approved.`, ruleIds: ["DL-03"], subject: p.analysis.deadline.utc! });
  }
  if (i.kind === "ready-to-submit" && score.knockouts.length) throw new ApiError(409, `This proposal cannot be marked ready. A knock-out failed: ${score.knockouts[0].reason} No score or approval overrides that (EX-04).`);
  return makeItem({
    ...base, title: i.kind === "go-no-go" ? `Final decision: ${score.decision} for ${title}` : `Mark ${title} ready to submit`,
    detail: `Score ${score.score} of 100. ${score.cap ? `Held at CONDITIONAL by ${score.cap.ruleId}. ` : ""}${score.parts.filter((x) => x.lost > 0).map((x) => `${x.label} lost ${x.lost}: ${x.why}`).join(" ")}`.slice(0, 1200),
    ruleIds: scoreRules(score), subject: `${score.decision} ${score.score}`,
  });
}
/** The waiting item every new visitor sees at /admin/approvals. Built by the engine, not typed in. */
const seedItem = () => requestApproval({ kind: "deadline-conflict", callId: "messy" }, { role: "Officer", actor: "demo-officer" });

function approve(req: { item: ApprovalItem; sig: string; decision: "approved" | "rejected" }, s: Session) {
  need(s, ["Approver"], "approve or reject");
  if (!verify(JSON.stringify(req.item), req.sig)) throw new ApiError(400, "This item was changed after it was prepared, so it cannot be approved.");
  if (req.item.preparedBy === s.actor) throw new ApiError(403, "The person who prepared an item cannot approve it.");
  const r = { item: req.item, decision: req.decision, approvedBy: s.actor, at: new Date().toISOString(), receiptId: `RCPT-${hashInput([req.item.id, req.decision, randomUUID()]).slice(0, 8).toUpperCase()}` };
  const receipt = { ...r, sig: sign(receiptData(r)) };
  const event: AuditEvent = { id: randomUUID().slice(0, 8), time: r.at, role: s.role, agent: "Human approval", action: `${req.decision === "approved" ? "Approved" : "Rejected"}: ${req.item.title}`, ruleIds: req.item.ruleIds, inputHash: hashInput(req.item), result: r.receiptId, confidence: "HUMAN" };
  return { receipt, events: [event] };
}
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
const zEvent = z.object({ id: z.string().max(40), time: z.string().max(40), role: z.string().max(40), agent: z.string().max(60), action: z.string().max(400), ruleIds: z.array(z.string().max(10)).max(40), inputHash: z.string().max(64), result: z.string().max(1000), confidence: z.string().max(20) });

export async function handle(action: string, req: Request): Promise<Response> {
  try {
    rateLimit(req);
    const s = readSession(req);
    if (req.method === "GET") {
      if (action === "health") return json({ ok: true, mode: provider.name, region: process.env.VERCEL_REGION ?? "local" });
      if (action === "session") return json(s);
      if (action === "rules") return json({ rules: RULES });
      if (action === "approvals") return json(seedItem());
      throw new ApiError(404, "Unknown address.");
    }
    const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (origin && host && new URL(origin).host !== host) throw new ApiError(403, "Requests from other sites are not accepted.");
    switch (action) {
      case "role": { const { role } = await body(req, z.object({ role: z.enum(ROLES) })); return json({ role }, 200, { "set-cookie": roleCookie(role) }); }
      case "analyze": return json(pipeline(await body(req, zCall), s.role, "read"));
      case "documents": { const i = await body(req, zCall); return json({ ...pipeline(i, s.role, "check"), fd6: i.foreignDonationTaka === undefined ? null : { note: fd6Note(i.foreignDonationTaka), ruleId: "BD-01", status: "Verify" } }); }
      case "budget": {
        const i = await body(req, zCall);
        if (i.budget) need(s, ["Finance", "Approver"], "check changed budget figures");
        return json(pipeline(i, s.role, "budget"));
      }
      case "draft": return json(pipeline(await body(req, zCall), s.role, "draft"));
      case "score": return json(pipeline(await body(req, zCall), s.role, "score"));
      case "timeline": return json(pipeline(await body(req, zCall), s.role, "plan"));
      case "approvals": return json(requestApproval(await body(req, zRequest), s));
      case "approve": {
        need(s, ["Approver"], "approve or reject");
        return json(approve(await body(req, z.object({ item: zApprovalItem, sig: z.string().max(100), decision: z.enum(["approved", "rejected"]) })), s));
      }
      case "config": {
        need(s, ["Approver"], "change rules or weights");
        const config = await body(req, zSigned.shape.config);
        if (config.rulesOff.some((id) => !RULES.some((r) => r.id === id))) throw new ApiError(400, "Unknown rule.");
        const event: AuditEvent = { id: randomUUID().slice(0, 8), time: new Date().toISOString(), role: s.role, agent: "Admin", action: "Changed rules or weights", ruleIds: config.rulesOff, inputHash: hashInput(config), result: `Rules off: ${config.rulesOff.join(", ") || "none"}. Weights: ${Object.values(config.weights).join(", ")}`, confidence: "HUMAN" };
        return json({ signedConfig: { config, sig: sign(JSON.stringify(config)) }, events: [event] });
      }
      case "export": {
        need(s, ["Approver"], "export the audit log");
        const { events } = await body(req, z.object({ events: z.array(zEvent).max(500) }));
        const head = ["time", "role", "agent", "action", "rules", "input_hash", "result", "confidence"];
        const csv = [head.join(","), ...events.map((e) => [e.time, e.role, e.agent, e.action, e.ruleIds.join(" "), e.inputHash, e.result, e.confidence].map(cell).join(","))].join("\r\n");
        return new Response(`\uFEFF${csv}\r\n`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="proposalsetu-audit.csv"', "cache-control": "no-store" } });
      }
      default: throw new ApiError(404, "Unknown address.");
    }
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message, events: (e as { events?: AuditEvent[] }).events }, e.status);
    return json({ error: "Something went wrong on the server. Try again." }, 500);
  }
}
