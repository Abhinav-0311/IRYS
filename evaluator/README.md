# Browser evaluator

Run `npm ci` then `npm run dev` from this directory. Open the URL Vite prints. For the evaluator tests, use Node.js 22.18+ or Node.js 24 and run `npm test`. Run `npm run build` to produce the static site in `dist` and `npm run preview` to serve that output.

Choose one of the built-in checks or import a check JSON. Import its baseline and candidate Unity run files. Each result shows the verdict and the supporting events with their original positions in the capture. An incompatible pair shows why it cannot be compared. A failed import keeps the previous selection active.

**Try sample comparison** loads the real checkpoint captures. The result also offers the health pickup sample. **Play baseline** and **Play candidate** open the WebGL players in new tabs. After comparing a compatible pair, use **Download Markdown** to save the verdicts and evidence, including reasons for inconclusive runs.

The site bundles the sample JSON from `../UnitySample/Runs` and serves both generated players from `../UnitySample/Builds/WebGL`. Build those players from the Unity sample before bundling the public site.

The versioned check and run schemas live in the sibling `checks` directory. Files are read and evaluated in the browser.
