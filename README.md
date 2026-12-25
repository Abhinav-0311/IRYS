# Playtest Retest

Playtest Retest helps small Unity teams verify a gameplay fix across two builds. A tester plays the same scenario in both builds. The Unity capture package exports what each run recorded, and the browser evaluator applies a shared JSON check and shows the events behind each verdict.

**[Open the public demo](https://playtest-retest-demo.vercel.app)**

1. Choose **Try sample comparison** to see the checkpoint exit go **Fail → Pass** using captures exported by the real WebGL builds.
2. Choose **Try health pickup sample** to see **Pass → Pass** on a second mechanic with the same evaluator.
3. Play either WebGL build with a keyboard, export your own runs, and import them on the demo page. Select **Download Markdown** to save the verdicts and supporting events for a GitHub issue.

## Install the Unity capture package

Requires Unity 6.2 and Git on your PATH. Open Unity’s **Package Manager**, select **+ → Install package from git URL**, and paste the pinned URL.

```text
https://github.com/Abhinav-0311/IRYS.git?path=/packages/com.abhinav.playtest-retest#v0.1.0
```

Start a capture when the tester begins a run, log events from the corresponding gameplay callbacks, then export it from the tester's button handler.

```csharp
using PlaytestRetest;

Playtest.BeginRun("checkpoint-exit", 1, "candidate-001");
Playtest.Log("checkpoint_restored");
Playtest.Log("exit_attempted");
Playtest.Log("exit_opened");
Playtest.ExportRun();
```

Use a different build ID for each build and the same check ID and revision for the runs you want to compare. See the [package guide](packages/com.abhinav.playtest-retest/README.md) and [check and run formats](checks/README.md) to write a check for your own mechanic.

## What the verdict means

**Pass** means the run contains the required gameplay events in order, followed by the configured pass event. **Fail** means it contains the configured fail event after those prerequisites. Incomplete or ambiguous evidence yields **Inconclusive**. Each verdict reflects the events emitted by the game during that run. The comparison runs locally in the browser.

## Run from source

1. Open [UnitySample](UnitySample/README.md) in Unity 6000.2.7f2 with Web Build Support. Select **Playtest Retest → Build both WebGL variants** to generate the two playable builds.
2. From the repository root, run the following with Node.js 22.18+ or Node.js 24.

   ```sh
   cd evaluator
   npm ci
   npm test
   npm run dev
   ```

3. Open the URL Vite prints. Run `npm run build` to bundle the static site and both generated Unity players in `evaluator/dist`.

The [four sample captures](UnitySample/Runs) are included. The browser app, Unity project, package, and rule definitions are under [evaluator](evaluator), [UnitySample](UnitySample), [packages](packages), and [checks](checks).

## License

[MIT](LICENSE)
