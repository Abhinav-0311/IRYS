import { useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { createRoot } from "react-dom/client";
import checkpoint from "../../checks/checkpoint-exit.json";
import pickup from "../../checks/health-pickup.json";
import { checkMismatch, evaluate, pairMismatch } from "./evaluate";
import type { Check, Result, Run } from "./evaluate";
import { checkData, readJson, runData } from "./import";
import { sampleRuns } from "./samples";
import type { SampleId } from "./samples";
import { downloadMarkdown, markdownReport } from "./report";
import "./styles.css";

type SlotKey = "check" | "baseline" | "candidate";
type Values = { check: Check; baseline: Run; candidate: Run };
type ImportState<T> = { value?: T; name?: string; pending?: string; error?: string };
type Imports = { [K in SlotKey]: ImportState<Values[K]> };

const empty: Imports = { check: {}, baseline: {}, candidate: {} };
const builtInChecks = [checkpoint, pickup].map(checkData);

function ImportSlot({
  id, label, state, onFile, children,
}: {
  id: SlotKey;
  label: string;
  state: ImportState<Check | Run>;
  onFile: (file: File) => void;
  children?: ReactNode;
}) {
  function select(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) onFile(file);
  }

  return (
    <div className="import-slot" aria-busy={Boolean(state.pending)}>
      <label className="slot-title" htmlFor={id}>{label}</label>
      <div className="import-actions">
        <label className="file-button">
          <input
            id={id}
            aria-label={`Import ${label.toLowerCase()} JSON`}
            aria-describedby={`${id}-file`}
            aria-invalid={Boolean(state.error)}
            accept=".json,application/json"
            type="file"
            onChange={select}
          />
          <span>{state.name ? "Replace JSON" : "Choose JSON"}</span>
        </label>
        {children}
      </div>
      <p className="filename" id={`${id}-file`} aria-live="polite">
        {state.pending ? `Reading ${state.pending}…` : state.name || "No file selected"}
      </p>
      {state.error && <p className="import-error" role="alert">{state.error}</p>}
    </div>
  );
}

function RunResult({ label, run, result, issue }: {
  label: string;
  run?: Run;
  result?: Result;
  issue?: string | null;
}) {
  const headingId = `${label.toLowerCase()}-heading`;
  return (
    <section className="run-result" aria-labelledby={headingId}>
      <div className="run-header">
        <h3 id={headingId}>{label}</h3>
        {result && <span className={`verdict ${result.verdict.toLowerCase()}`}>{result.verdict}</span>}
      </div>
      <p className="build-info">
        {run ? <><code>{run.buildId}</code><span>{run.platform}</span></> : "Import a run to see its evidence."}
      </p>
      {issue && <p className="import-error">{issue}</p>}
      {result && <>
        <p className="reason">{result.reason}</p>
        {result.evidence.length > 0 ? (
          <ol className="evidence" aria-label={`${label} supporting events`}>
            {result.evidence.map(event => (
              <li key={event.position} className={event.kind === "Outcome" ? "decisive-event" : undefined}>
                <span className="position" aria-label={`Event ${event.position}`}>#{event.position}</span>
                <code>{event.name}</code>
                <span className="event-kind">{event.kind}</span>
              </li>
            ))}
          </ol>
        ) : <p className="no-events">No supporting events found.</p>}
      </>}
    </section>
  );
}

function App() {
  const [imports, setImports] = useState<Imports>(empty);
  const [sampleId, setSampleId] = useState<SampleId>();
  const [sampleError, setSampleError] = useState("");
  const comparisonHeading = useRef<HTMLHeadingElement>(null);
  const revisions = useRef({ check: 0, baseline: 0, candidate: 0 });
  const check = imports.check.value;
  const baseline = imports.baseline.value;
  const candidate = imports.candidate.value;
  const baseIssue = check && baseline ? checkMismatch(check, baseline) : null;
  const candidateIssue = check && candidate ? checkMismatch(check, candidate) : null;
  const pairIssue = baseline && candidate ? pairMismatch(baseline, candidate) : null;
  const baseResult = check && baseline && !baseIssue ? evaluate(check, baseline) : undefined;
  const candidateResult = check && candidate && !candidateIssue ? evaluate(check, candidate) : undefined;
  const anySelection = Object.values(imports).some(slot => slot.value || slot.error || slot.pending);
  const readingFiles = Object.values(imports).some(slot => slot.pending);
  const canExport = Boolean(baseResult && candidateResult && !pairIssue && !readingFiles);

  async function load<K extends SlotKey>(
    slot: K, file: File, parse: (value: unknown) => Values[K],
  ) {
    const revision = ++revisions.current[slot];
    setImports(previous => ({
      ...previous, [slot]: { ...previous[slot], error: undefined, pending: file.name },
    }));
    try {
      const value = parse(await readJson(file));
      if (revisions.current[slot] === revision) {
        setImports(previous => ({ ...previous, [slot]: { name: file.name, value } }));
        setSampleId(undefined);
      }
    } catch (error) {
      if (revisions.current[slot] === revision) {
        const message = error instanceof Error ? error.message : "The file could not be read.";
        setImports(previous => ({
          ...previous, [slot]: { ...previous[slot], pending: undefined, error: message },
        }));
      }
    }
  }

  function chooseBuiltIn(event: ChangeEvent<HTMLSelectElement>) {
    const selected = builtInChecks.find(item => item.checkId === event.currentTarget.value);
    if (!selected) return;
    revisions.current.check++;
    setImports(previous => ({
      ...previous, check: { value: selected, name: `${selected.checkId}.json` },
    }));
    setSampleId(undefined);
    event.currentTarget.value = "";
  }

  function invalidateImports() {
    revisions.current.check++;
    revisions.current.baseline++;
    revisions.current.candidate++;
  }

  function loadSample(id: SampleId) {
    const selected = builtInChecks.find(item => item.checkId === id);
    if (!selected) return;
    try {
      const { baseline, candidate } = sampleRuns(id, selected);
      invalidateImports();
      setImports({
        check: { value: selected, name: `${id}.json` },
        baseline: { value: baseline, name: `baseline-${id}.json` },
        candidate: { value: candidate, name: `candidate-${id}.json` },
      });
      setSampleId(id);
      setSampleError("");
      requestAnimationFrame(() => comparisonHeading.current?.focus());
    } catch {
      setSampleError("The sample could not be loaded. Try again or choose your own JSON files.");
    }
  }

  function exportReport() {
    if (!canExport || !check || !baseline || !candidate || !baseResult || !candidateResult) return;
    downloadMarkdown(`playtest-${check.checkId}-r${check.checkRevision}.md`, markdownReport(
      check, { run: baseline, result: baseResult }, { run: candidate, result: candidateResult },
    ));
  }

  function reset() {
    invalidateImports();
    setImports(empty);
    setSampleId(undefined);
    setSampleError("");
    document.getElementById("check")?.focus();
  }

  let summary = "Choose a check and import a baseline and candidate run.";
  if (pairIssue) summary = pairIssue;
  else if (baseIssue || candidateIssue) summary = "Choose runs that match the selected check.";
  else if (baseResult && candidateResult) summary = `${baseResult.verdict} → ${candidateResult.verdict}`;
  else if (check) summary = "Import both runs to compare build results.";

  return (
    <main className="page">
      <header className="masthead">
        <div className="masthead-inner">
          <div className="demo-intro">
            <h1>Playtest Retest</h1>
            <p>Compare recorded gameplay across two builds.</p>
            <button type="button" className="primary-action" onClick={() => loadSample("checkpoint-exit")}>
              Try sample comparison
            </button>
          </div>
          <nav className="build-links" aria-label="Playable WebGL builds">
            <h2>WebGL builds</h2>
            <a className="secondary-action" href="./baseline/index.html" target="_blank" rel="noopener" aria-label="Play baseline (opens in new tab)">Play baseline <span aria-hidden="true">↗</span></a>
            <a className="secondary-action" href="./candidate/index.html" target="_blank" rel="noopener" aria-label="Play candidate (opens in new tab)">Play candidate <span aria-hidden="true">↗</span></a>
            <p className="play-note">Play with a keyboard, then export a run from each build.</p>
          </nav>
          {sampleError && <p className="import-error" role="alert">{sampleError}</p>}
        </div>
      </header>

      <div className="workspace">
        <section className="imports" aria-labelledby="inputs-heading">
          <div className="section-line">
            <h2 id="inputs-heading">Inputs</h2>
            {anySelection && <button type="button" className="reset" onClick={reset}>Clear inputs</button>}
          </div>
          <div className="input-grid">
            <ImportSlot id="check" label="Check" state={imports.check} onFile={file => load("check", file, checkData)}>
              <select className="check-select" aria-label="Choose a built-in check" defaultValue="" onChange={chooseBuiltIn}>
                <option value="" disabled>Choose a built-in check</option>
                {builtInChecks.map(item => <option key={item.checkId} value={item.checkId}>{item.title}</option>)}
              </select>
            </ImportSlot>
            <ImportSlot id="baseline" label="Baseline run" state={imports.baseline} onFile={file => load("baseline", file, runData)} />
            <ImportSlot id="candidate" label="Candidate run" state={imports.candidate} onFile={file => load("candidate", file, runData)} />
          </div>
        </section>

        <section className="comparison" aria-labelledby="comparison-heading">
          <div className="comparison-heading">
            <h2 id="comparison-heading" ref={comparisonHeading} tabIndex={-1}>{check ? check.title : "Build comparison"}</h2>
            <button className="secondary-action" type="button" onClick={exportReport} disabled={!canExport}>Download Markdown</button>
          </div>
          {check && <>
            <p className="check-meta">
              <code>{check.checkId}</code><span>Revision {check.checkRevision}</span>
              {sampleId && <span>Sample captures from the WebGL builds</span>}
            </p>
            <ol className="steps" aria-label="Playtest steps">{check.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          </>}
          <div className="comparison-summary">
            <p className={`comparison-status${pairIssue || baseIssue || candidateIssue ? " incompatible" : baseResult && candidateResult ? " complete" : ""}`} role="status">
              {summary}
            </p>
            {sampleId && (
              <button type="button" className="reset sample-switch" onClick={() => loadSample(sampleId === "checkpoint-exit" ? "health-pickup" : "checkpoint-exit")}>
                {sampleId === "checkpoint-exit" ? "Try health pickup sample" : "Try checkpoint sample"}
              </button>
            )}
          </div>
          <div className="result-grid">
            <RunResult label="Baseline" run={baseline} result={baseResult} issue={baseIssue} />
            <RunResult label="Candidate" run={candidate} result={candidateResult} issue={candidateIssue} />
          </div>
          {(baseResult || candidateResult) && <p className="scope-note">Verdicts reflect the events recorded by the game during each run.</p>}
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
