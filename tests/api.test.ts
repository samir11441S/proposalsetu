import { describe, expect, test } from "vitest";
import { handle } from "@/lib/api";
import { roleCookie } from "@/lib/session";
import type { Role } from "@/lib/types";

const call = async (action: string, body: unknown, role?: Role, headers: Record<string, string> = {}) => {
  const r = await handle(action, new Request(`http://localhost/api/${action}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { host: "localhost", ...(role ? { cookie: roleCookie(role).split(";")[0] } : {}), ...headers } }));
  return { status: r.status, data: await r.json() };
};
const seed = async () => (await handle("approvals", new Request("http://localhost/api/approvals"))).json();

describe("roles and approvals", () => {
  test("403 for the wrong role", async () => { const s = await seed(); for (const role of [undefined, "Officer", "Finance"] as const) expect((await call("approve", { ...s, decision: "approved" }, role)).status).toBe(403); });
  test("an approver gets a receipt", async () => { const r = await call("approve", { ...(await seed()), decision: "approved" }, "Approver"); expect(r.status).toBe(200); expect(r.data.receipt.receiptId).toMatch(/^RCPT-[0-9A-F]{8}$/); expect(r.data.events[0].result).toBe(r.data.receipt.receiptId); });
  test("the approver sees that a decision was held back", async () => { const { item } = (await call("approvals", { callId: "coastal", kind: "go-no-go" }, "Officer")).data; expect(item.title).toContain("CONDITIONAL"); expect(item.ruleIds).toContain("SC-01"); expect(item.detail).toContain("Held at CONDITIONAL"); });
  test("a changed item is refused", async () => { const s = await seed(); s.item.title = "Changed"; expect((await call("approve", { ...s, decision: "approved" }, "Approver")).status).toBe(400); });
  test("a changed cookie falls back to Officer", async () => { const c = roleCookie("Approver").split(";")[0]; expect((await call("approve", {}, undefined, { cookie: `${c}x` })).status).toBe(403); });
  test("an approver cannot prepare an item", async () => expect((await call("approvals", { callId: "coastal", kind: "go-no-go" }, "Approver")).status).toBe(403));
  test("a failed knock-out cannot be marked ready", async () => expect((await call("approvals", { callId: "ict", kind: "ready-to-submit" }, "Officer")).status).toBe(409));
  test("an approved exception removes that line from the score", async () => {
    const a = (await call("analyze", { callId: "ict" })).data.analysis; const r = a.requirements.find((x: { text: string }) => /e-GP portal before/.test(x.text));
    const item = (await call("approvals", { callId: "ict", kind: "not-applicable", requirementId: r.id }, "Officer")).data;
    const { receipt } = (await call("approve", { ...item, decision: "approved" }, "Approver")).data;
    expect((await call("score", { callId: "ict", receipts: [receipt] })).data.score.knockouts).toHaveLength(0);
    expect((await call("score", { callId: "ict", receipts: [{ ...receipt, sig: "x" }] })).data.score.knockouts.length).toBeGreaterThan(0);
  });
  test("only approvers change rules, and settings must be signed", async () => {
    const cfg = { rulesOff: ["EX-02"], weights: { eligibility: 30, documents: 25, budget: 20, time: 15, draft: 10 } };
    expect((await call("config", cfg, "Officer")).status).toBe(403);
    expect((await call("config", { ...cfg, weights: { ...cfg.weights, time: 20 } }, "Approver")).status).toBe(400);
    const { signedConfig } = (await call("config", cfg, "Approver")).data;
    expect((await call("analyze", { callId: "coastal", signedConfig })).data.analysis.requirements.some((r: { type: string }) => r.type === "DESIRABLE")).toBe(false);
    expect((await call("analyze", { callId: "coastal", signedConfig: { ...signedConfig, sig: "x" } })).status).toBe(400);
  });
  test("changed budget figures need finance", async () => { const budget = { style: "other", currency: "Tk ", lines: [{ label: "Staff", category: "personnel", amount: 10 }], claimedIndirect: 0, statedTotal: 10 }; expect((await call("budget", { callId: "coastal", budget })).status).toBe(403); expect((await call("budget", { callId: "coastal", budget }, "Finance")).status).toBe(200); });
});
describe("input limits", () => {
  test("empty text", async () => expect((await call("analyze", { callId: "own", text: "  " })).status).toBe(400));
  test("text over 200 KB", async () => { const r = await call("analyze", { callId: "own", text: "a".repeat(200 * 1024 + 1) }); expect(r.status).toBe(413); expect(r.data.error).toContain("200 KB"); });
  test("exactly 200 KB is read in time", async () => { const line = "Applicants must sign form number 12345 today.\n"; const text = line.repeat(Math.floor((200 * 1024) / line.length)); expect((await call("analyze", { callId: "own", text })).status).toBe(200); });
  test("many different lines stay under five seconds", async () => { const text = Array.from({ length: 3000 }, (_, i) => `Applicants must send item ${i} with paper copy number ${i * 7}.`).join("\n"); const r = await call("analyze", { callId: "own", text }); expect(r.status).toBe(200); });
  test("bad JSON and other sites", async () => { expect((await call("analyze", "{")).status).toBe(400); expect((await call("analyze", { callId: "ict" }, undefined, { origin: "https://evil.example" })).status).toBe(403); });
  test("CSV export is safe and needs an approver", async () => {
    const e = { id: "1", time: "t", role: "Officer", agent: "Reader", action: "=1+1", ruleIds: ["EX-01"], inputHash: "h", result: 'a "b"', confidence: "HIGH" };
    expect((await call("export", { events: [e] })).status).toBe(403);
    const r = await handle("export", new Request("http://localhost/api/export", { method: "POST", body: JSON.stringify({ events: [e] }), headers: { cookie: roleCookie("Approver").split(";")[0] } }));
    const csv = await r.text(); expect(csv).toContain(`"'=1+1"`); expect(csv).toContain('"a ""b"""');
  });
});
