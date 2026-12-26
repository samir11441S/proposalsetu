// Logged-out check of a deployed address. Usage: node scripts/check-live.mjs https://proposalsetu.vercel.app
import { readFileSync, writeFileSync } from "node:fs";
const base = process.argv[2]?.replace(/\/$/, "");
if (!base) throw new Error("Give the address to check");
const checks = [];
const add = (test, pass, method, detail = "") => checks.push({ time: new Date().toISOString(), test, pass: Boolean(pass), method, detail });
const ROUTES = ["/", "/app", "/app/analyze", "/app/documents", "/app/score", "/app/budget", "/app/draft", "/app/timeline", "/features", "/demo-user", "/demo-admin", "/admin", "/admin/approvals", "/data", "/security", "/architecture", "/presentation", "/pitchdeck", "/audit", "/docs"];
const post = async (action, body, cookie) => { const r = await fetch(`${base}/api/${action}`, { method: "POST", headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json(), cookie: r.headers.get("set-cookie")?.split(";")[0], raw: r.headers.get("set-cookie") ?? "" }; };
await Promise.all(ROUTES.map(async (p) => {
  const r = await fetch(base + p, { redirect: "manual" }), html = await r.text();
  const words = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").split(/\s+/).length;
  add(`Route ${p}`, r.status === 200 && /<h1/.test(html) && words > 120, "Page request without cookies", `Status ${r.status}, ${words} words`);
}));
checks.sort((a, b) => ROUTES.indexOf(a.test.slice(6)) - ROUTES.indexOf(b.test.slice(6)));
const api = "Live API without cookies";
{ const a = (await post("analyze", { callId: "coastal" })).data.analysis; add("F1 Requirement finder", a.requirements.length >= 12 && a.requirements.every((r) => r.id && r.type && r.ruleId && r.sourceLines.length), api, `${a.requirements.length} requirements, each with label, line and rule`); }
{ const a = (await post("analyze", { callId: "women" })).data.analysis; add("F2 Bangla call reader", a.requirements.length >= 6 && a.summaryBn.includes("১৫ মার্চ ২০২৭"), api, `${a.requirements.length} requirements, Bangla summary has the deadline`); }
{ const d = (await post("documents", { callId: "coastal" })).data.docs; const audit = d.find((x) => x.type === "audit"), miss = d.filter((x) => x.status === "Missing"); add("F3 Missing and expired documents", audit.status === "Expired before deadline" && miss.length === 1 && d.every((x) => x.reason), api, `Audit report: ${audit.status}. Missing: ${miss.map((x) => x.name)}`); }
{ const a = (await post("score", { callId: "ict" })).data.score, b = (await post("score", { callId: "ict", addedDocs: ["egp"] })).data.score; add("F4 Go/no-go score", a.decision === "NO-GO" && a.knockouts.length && b.decision !== a.decision && b.score > a.score, api, `${a.decision} ${a.score}, then ${b.decision} ${b.score}`); }
{ const s = (await post("score", { callId: "coastal" })).data.score; add("A GO is held at CONDITIONAL by a broken rule", s.score >= 80 && s.decision === "CONDITIONAL" && s.cap?.ruleId === "SC-01", api, `${s.decision} at ${s.score}: ${s.cap?.reasons.map((r) => r.ruleIds[0]).join(", ")}`); }
{ const b = (await post("budget", { callId: "coastal" })).data.budget; add("F5 Budget rule check", b.allowedIndirect === 46500 && b.claimedIndirect === 57000 && b.overBy === 10500 && b.checks.some((c) => c.ruleId === "BR-02"), api, `Allowed ${b.allowedIndirect}, claimed ${b.claimedIndirect}, over by ${b.overBy}`); }
{ const d = (await post("draft", { callId: "coastal" })).data.draft; const none = d.filter((s) => s.text === "No approved content found, a person must write this").length; add("F6 Draft builder with sources", d.length === 5 && none === 1 && d.some((s) => s.knowledgeIds.includes("KB-04")), api, `${d.length} sections, ${none} without approved content`); }
{ const t = (await post("timeline", { callId: "coastal" })).data; const day = (s) => new Date(`${s}T00:00:00Z`).getUTCDay(); add("F7 Deadline planner", t.analysis.deadline.local.startsWith("26 Feb 2027 5:00 PM") && t.analysis.deadline.dhaka.startsWith("27 Feb 2027 4:00 AM") && t.plan.milestones.length === 4 && t.plan.milestones.every((m) => ![5, 6].includes(day(m.date))) && t.ics.startsWith("BEGIN:VCALENDAR"), api, `${t.analysis.deadline.dhaka}, ${t.plan.milestones.length} milestones, calendar file ready`); }
{ const item = await (await fetch(`${base}/api/approvals`)).json();
  const no = await post("approve", { ...item, decision: "approved" }); add("Officer calls approve and gets 403", no.status === 403, api, `Status ${no.status}: ${no.data.error}`);
  const role = await post("role", { role: "Approver" }); add("Role cookie is httpOnly, secure and sameSite", /HttpOnly/i.test(role.raw) && /Secure/i.test(role.raw) && /SameSite=Strict/i.test(role.raw), "Response header");
  const yes = await post("approve", { ...item, decision: "approved" }, role.cookie); add("F8 Human approval and audit trail", yes.status === 200 && yes.data.events[0].result === yes.data.receipt.receiptId, "Live API with the demo admin cookie", `Receipt and log entry ${yes.data.receipt?.receiptId}`); }
{ const r = await post("analyze", { callId: "own", text: "a".repeat(205000) }); add("Text over 200 KB is refused", r.status === 413, api, r.data.error); }
{ const h = (await fetch(base)).headers; add("Security headers", h.get("content-security-policy")?.includes("frame-ancestors 'none'") && h.get("x-content-type-options") === "nosniff" && h.get("x-frame-options") === "DENY", "Response header"); }
{ const h = await (await fetch(`${base}/api/health`)).json(); add("Server runs in Singapore", h.region === "sin1", api, `Region ${h.region}`); }
const saved = JSON.parse(readFileSync("data/results/evaluation.json", "utf8")).current;
add("Mandatory recall is at least 90%", saved.overall.recall >= 0.9, "Unit test run on four labelled calls", `${saved.overall.found} of ${saved.overall.mandatory}`);
for (const c of checks) console.log(c.pass ? "PASS" : "FAIL", c.test, "|", c.detail);
if (process.argv.includes("--save")) {
  let kept = []; try { kept = JSON.parse(readFileSync("data/results/live-checks.json", "utf8")).checks.filter((c) => c.method.startsWith("Browser")); } catch { /* first run */ }
  writeFileSync("data/results/live-checks.json", JSON.stringify({ savedAt: new Date().toISOString(), target: base, checks: [...checks, ...kept] }, null, 2) + "\n");
}
if (checks.some((c) => !c.pass)) process.exitCode = 1;
