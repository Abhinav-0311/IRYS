export interface Check {
  schemaVersion: 1;
  checkId: string;
  checkRevision: number;
  title: string;
  steps: string[];
  requiredEvents: string[];
  passEvent: string;
  failEvent: string;
}

export interface Run {
  schemaVersion: 1;
  checkId: string;
  checkRevision: number;
  runId: string;
  buildId: string;
  platform: string;
  events: string[];
}

interface Evidence {
  position: number;
  name: string;
  kind: "Required" | "Outcome";
}

export interface Result {
  verdict: "Pass" | "Fail" | "Inconclusive";
  reason: string;
  evidence: Evidence[];
}

export function checkMismatch(check: Check, run: Run): string | null {
  if (check.checkId !== run.checkId) {
    return `This run belongs to ${run.checkId}. Choose a ${check.checkId} run.`;
  }
  if (check.checkRevision !== run.checkRevision) {
    return `This run uses revision ${run.checkRevision}. Choose a revision ${check.checkRevision} run.`;
  }
  return null;
}

export function pairMismatch(baseline: Run, candidate: Run): string | null {
  if (baseline.runId === candidate.runId) return "Import two different runs.";
  if (baseline.buildId === candidate.buildId) return "Import runs from two different builds.";
  if (baseline.platform !== candidate.platform) {
    return `Use runs captured on the same platform. These are ${baseline.platform} and ${candidate.platform}.`;
  }
  return null;
}

export function evaluate(check: Check, run: Run): Result {
  const evidence: Evidence[] = [];
  let nextRequired = 0;
  let outcomes = 0;

  for (const [index, name] of run.events.entries()) {
    if (nextRequired < check.requiredEvents.length) {
      if (name === check.requiredEvents[nextRequired]) {
        evidence.push({ position: index + 1, name, kind: "Required" });
        nextRequired++;
      }
    } else if (name === check.passEvent || name === check.failEvent) {
      outcomes++;
      if (outcomes <= 2) evidence.push({ position: index + 1, name, kind: "Outcome" });
    }
  }

  if (nextRequired < check.requiredEvents.length) {
    const missing = check.requiredEvents[nextRequired];
    return {
      verdict: "Inconclusive",
      reason: `The required sequence stops before ${missing}.`,
      evidence,
    };
  }

  if (outcomes === 0) {
    return {
      verdict: "Inconclusive",
      reason: `Expected ${check.passEvent} or ${check.failEvent} after the required events.`,
      evidence,
    };
  }

  if (outcomes > 1) {
    return {
      verdict: "Inconclusive",
      reason: `${outcomes} outcome events followed the required sequence. Exactly one is needed. Showing the first two.`,
      evidence,
    };
  }

  const outcome = evidence[evidence.length - 1];
  return {
    verdict: outcome.name === check.passEvent ? "Pass" : "Fail",
    reason: `${outcome.name} followed the required sequence.`,
    evidence,
  };
}
