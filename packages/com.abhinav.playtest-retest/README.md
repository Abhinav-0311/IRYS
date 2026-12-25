# Playtest Retest Capture

Requires Unity 6.2 and Git on your PATH. In Unity Package Manager, choose **Install package from git URL** and paste the pinned URL.

```text
https://github.com/Abhinav-0311/IRYS.git?path=/packages/com.abhinav.playtest-retest#v0.1.0
```

For a local checkout, choose **Install package from disk** and select this folder's `package.json`.

Use the API from Unity's main thread. If your gameplay scripts use assembly definitions, reference `PlaytestRetest.Runtime`.

```csharp
using PlaytestRetest;

// When the tester starts a new run.
Playtest.BeginRun("checkpoint-exit", 1, "baseline-001");

// In the corresponding gameplay callbacks.
Playtest.Log("checkpoint_restored");
Playtest.Log("exit_attempted");
Playtest.Log("exit_blocked");

// In the tester's export button handler.
string destination = Playtest.ExportRun();
```

Supply a distinct build ID for each build you want to compare. Each run gets its own generated ID and captures events in call order. A new run replaces the in-memory buffer. Save any previous run before starting another.

The WebGL player requests a browser download. On desktop and in the Editor, the package writes the snapshot under `Application.persistentDataPath` and returns its path. `ExportJson()` returns the same snapshot for callers with their own export UI. WebGL export should be called from a tester action.

An event name starts with a lowercase letter and uses up to 64 lowercase letters, digits, and underscores. A run supports 2,048 events. Attempting to exceed that limit makes the run ineligible for export so a truncated capture cannot be mistaken for a complete one.
