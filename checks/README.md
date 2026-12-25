# Check and run format

A check is authored separately from the Unity package. `check.schema.json` describes the check file and `run.schema.json` describes the file exported by Unity. IDs and event names are case-sensitive. Give each authored check a stable ID and increment its revision when the rule or tester instructions change.

## Evaluation contract

- Find the complete `requiredEvents` sequence as an ordered subsequence. Unrelated events may occur between required events. Repeated required names require separate observations.
- Earlier outcome events do not decide the check. After the last required event, exactly one occurrence of either outcome event is required. The configured pass event means **Pass**. The configured fail event means **Fail**. Missing prerequisites, a missing outcome, and multiple outcomes produce **Inconclusive**.
- Check authors must use distinct pass and fail events and exclude both outcome names from the prerequisite list. These cross-field constraints are checked in addition to the JSON Schema.
- Compare captures only when both match the selected check ID and revision, both report the same platform, and their build IDs and run IDs differ.
- **Pass** means the run contains the required gameplay events in order followed by the configured pass event. The result depends on where the game emits those events and describes the recorded run.

The Unity package captures one run at a time. Start a new run for each attempt. Export can snapshot a run even if there is too little evidence for a verdict.
