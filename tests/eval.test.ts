import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { evaluateAll } from "@/lib/evaluate";

test("engine recall on the four labelled calls", () => {
  const before = evaluateAll(false), after = evaluateAll(true);
  mkdirSync("data/results", { recursive: true });
  writeFileSync("data/results/evaluation.json", JSON.stringify({ measuredAt: new Date().toISOString(), firstRunRuleWordsOnly: { overall: before.overall, byLanguage: before.byLanguage }, current: { overall: after.overall, byLanguage: after.byLanguage } }, null, 2) + "\n");
  for (const [n, e] of [["rule words only", before], ["with variants", after]] as const) {
    console.log(n, "mandatory recall", e.overall.recall.toFixed(3), "precision", e.overall.precision.toFixed(3), e.byLanguage.map((l) => `${l.language} ${l.recall.toFixed(2)}`).join(" "));
    if (e === after) for (const c of e.calls) console.log(c.id, `${c.mandatoryFound}/${c.mandatory}`, "missed", c.missed.map((m) => `${m.line}:${m.text}`), "extra", c.extra);
  }
  expect(after.overall.recall).toBeGreaterThanOrEqual(0.9);
});
