import type { Check, Result, Run } from "./evaluate";

interface EvaluatedRun {
  run: Run;
  result: Result;
}

function plainText(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/[\\`*_\[\]#|~]/g, "\\$&");
}

export function markdownReport(
  check: Check, baseline: EvaluatedRun, candidate: EvaluatedRun,
): string {
  const lines = [
    `# ${plainText(check.title)}`, "",
    `**Comparison:** ${baseline.result.verdict} → ${candidate.result.verdict}`,
    `**Check:** \`${check.checkId}\` · revision ${check.checkRevision}`,
    `**Platform:** \`${baseline.run.platform}\``, "",
    "## Playtest steps", "",
    ...check.steps.map((step, index) => `${index + 1}. ${plainText(step)}`),
    "",
  ];

  for (const [label, { run, result }] of [
    ["Baseline", baseline], ["Candidate", candidate],
  ] as const) {
    lines.push(
      `## ${label} · ${result.verdict}`, "",
      `**Build:** \`${run.buildId}\` · **Run:** \`${run.runId}\``, "",
      plainText(result.reason), "",
    );
    if (result.evidence.length === 0) lines.push("No supporting events found.");
    for (const event of result.evidence) {
      lines.push(`- Event ${event.position} · \`${event.name}\` · ${event.kind}`);
    }
    lines.push("");
  }

  lines.push("Verdicts reflect the events recorded by the game during each run.", "");
  return lines.join("\n");
}

export function downloadMarkdown(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
