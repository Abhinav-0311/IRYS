import baselineCheckpoint from "../../UnitySample/Runs/baseline-checkpoint-exit.json";
import candidateCheckpoint from "../../UnitySample/Runs/candidate-checkpoint-exit.json";
import baselineHealth from "../../UnitySample/Runs/baseline-health-pickup.json";
import candidateHealth from "../../UnitySample/Runs/candidate-health-pickup.json";
import { checkMismatch, pairMismatch } from "./evaluate";
import type { Check } from "./evaluate";
import { runData } from "./import";

const captures = {
  "checkpoint-exit": [baselineCheckpoint, candidateCheckpoint],
  "health-pickup": [baselineHealth, candidateHealth],
};

export type SampleId = keyof typeof captures;

export function sampleRuns(id: SampleId, check: Check) {
  const [baseline, candidate] = captures[id].map(runData);
  const issue = checkMismatch(check, baseline) || checkMismatch(check, candidate) || pairMismatch(baseline, candidate);
  if (issue) throw new Error(issue);
  return { baseline, candidate };
}
