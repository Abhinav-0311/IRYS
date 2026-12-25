import assert from "node:assert/strict";
import test from "node:test";
import { evaluate } from "../src/evaluate.ts";
import type { Check, Run } from "../src/evaluate.ts";
import { markdownReport } from "../src/report.ts";

test("exports the ordered evidence for both verdicts and keeps imported text literal", () => {
  const check: Check = {
    schemaVersion: 1, checkId: "checkpoint-exit", checkRevision: 1,
    title: "Exit <after> restore", steps: ["Restore [checkpoint]\nnow."],
    requiredEvents: ["checkpoint_restored"], passEvent: "exit_opened", failEvent: "exit_blocked",
  };
  const baseline: Run = {
    schemaVersion: 1, checkId: check.checkId, checkRevision: 1, runId: "1".repeat(32),
    buildId: "baseline", platform: "WebGLPlayer",
    events: ["other", "checkpoint_restored", "exit_blocked"],
  };
  const candidate = { ...baseline, runId: "2".repeat(32), buildId: "candidate", events: [] };
  const output = markdownReport(check, { run: baseline, result: evaluate(check, baseline) },
    { run: candidate, result: evaluate(check, candidate) });
  assert.match(output, /# Exit &lt;after&gt; restore/);
  assert.ok(output.includes("Restore \\[checkpoint\\] now."));
  assert.match(output, /Fail → Inconclusive/);
  assert.match(output, /Event 3 · `exit_blocked` · Outcome/);
  assert.match(output, /No supporting events found/);
});
