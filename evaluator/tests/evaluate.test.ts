import assert from "node:assert/strict";
import test from "node:test";
import { checkMismatch, evaluate, pairMismatch } from "../src/evaluate.ts";
import type { Check, Run } from "../src/evaluate.ts";

const check: Check = {
  schemaVersion: 1, checkId: "health-pickup", checkRevision: 1,
  title: "Restore health with a pickup", steps: ["Collect a pickup."],
  requiredEvents: ["player_damaged", "health_pickup_collected"],
  passEvent: "health_increased", failEvent: "health_unchanged",
};
const baseline: Run = {
  schemaVersion: 1, checkId: check.checkId, checkRevision: check.checkRevision,
  runId: "0".repeat(32), buildId: "baseline", platform: "WebGLPlayer",
  events: [],
};

const events = ["player_damaged", "health_pickup_collected"];

test("evaluates custom events and preserves original event positions", () => {
  const result = evaluate(check, {
    ...baseline, events: ["health_unchanged", events[0], "unrelated", events[1], "health_increased"],
  });
  assert.equal(result.verdict, "Pass");
  assert.deepEqual(result.evidence.map(item => item.position), [2, 4, 5]);
});

test("uses a recorded failure after the prerequisites", () => {
  assert.equal(evaluate(check, { ...baseline, events: [...events, "health_unchanged"] }).verdict, "Fail");
});

test("is inconclusive for missing or out-of-order evidence", () => {
  assert.equal(evaluate(check, baseline).verdict, "Inconclusive");
  const result = evaluate(check, {
    ...baseline, events: [events[1], events[0], "health_increased"],
  });
  assert.equal(result.verdict, "Inconclusive");
  assert.match(result.reason, /health_pickup_collected/);
  assert.equal(evaluate(check, { ...baseline, events }).verdict, "Inconclusive");
});

test("requires separate observations for repeated prerequisites", () => {
  const twoHits = { ...check, requiredEvents: [events[0], events[0], events[1]] };
  const result = evaluate(twoHits, { ...baseline, events: [...events, "health_increased"] });
  assert.equal(result.verdict, "Inconclusive");
  assert.equal(result.evidence.length, 1);
  const complete = evaluate(twoHits, {
    ...baseline, events: [events[0], ...events, "health_increased"],
  });
  assert.equal(complete.verdict, "Pass");
});

test("reports both duplicate and conflicting outcomes as inconclusive", () => {
  for (const second of [check.passEvent, check.failEvent]) {
    const result = evaluate(check, { ...baseline, events: [...events, check.passEvent, second] });
    assert.equal(result.verdict, "Inconclusive");
    assert.equal(result.evidence.length, 4);
  }
});

test("requires the same check revision and platform, and distinct run and build IDs", () => {
  const candidate = { ...baseline, buildId: "candidate", runId: "1".repeat(32) };
  assert.equal(checkMismatch(check, baseline), null);
  assert.equal(pairMismatch(baseline, candidate), null);
  assert.match(checkMismatch(check, { ...baseline, checkId: "other" })!, /other/);
  assert.match(checkMismatch(check, { ...baseline, checkRevision: 2 })!, /revision 2/);
  assert.match(pairMismatch(baseline, { ...candidate, runId: baseline.runId })!, /different runs/);
  assert.match(pairMismatch(baseline, { ...candidate, buildId: baseline.buildId })!, /different builds/);
  assert.match(pairMismatch(baseline, { ...candidate, platform: "WindowsPlayer" })!, /same platform/);
});
