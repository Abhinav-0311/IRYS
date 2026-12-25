# Unity sample

Open this folder in Unity 6000.2.7f2 with Web Build Support installed. The project resolves the capture package from the sibling `packages` directory.

Serve the two generated builds over HTTP. From this folder, run `python -m http.server 8080 --bind 127.0.0.1 --directory Builds/WebGL` and open [baseline](http://127.0.0.1:8080/baseline/) or [candidate](http://127.0.0.1:8080/candidate/) in a desktop browser. Click the game canvas before using the keyboard.

- **Checkpoint exit.** Press **1** to start. Move right twice to unlock the exit and save the checkpoint. Press **R** to restore, then move right twice to try the exit. Export the run.
- **Health pickup.** Press **2** to start. Move right once to take damage and twice more to collect the pickup. Export the run.
- **N** restarts the current scenario and begins a fresh capture. Export a run before switching checks or restarting.

Open the sibling evaluator and import the check JSON from `../checks` and the two corresponding runs. The checkpoint pair should read **Fail → Pass**. The health pickup pair should read **Pass → Pass**.

The files below were downloaded from the two WebGL players after driving each check with keyboard controls in desktop Edge, then imported into the evaluator.

| Check | Baseline run | Candidate run | Evaluator result |
|---|---|---|---|
| Checkpoint exit | [JSON](Runs/baseline-checkpoint-exit.json) | [JSON](Runs/candidate-checkpoint-exit.json) | Fail → Pass |
| Health pickup | [JSON](Runs/baseline-health-pickup.json) | [JSON](Runs/candidate-health-pickup.json) | Pass → Pass |

Rebuild from Unity using **Playtest Retest → Build both WebGL variants**. The menu uses the same scene for both builds. The baseline restore path discards the saved unlocked state and the candidate restores it.
