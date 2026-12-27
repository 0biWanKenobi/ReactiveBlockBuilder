- automated behavior tests run headless (see Tests below); use the embedded browser and the browser MCP on port 7345 only to look at the app by hand. Check if app already running on localhost:5173
- code changes must pass existing tests (see Tests below)
- use bun, not npm
- Breaking changes target the current design only. Do not maintain backward compatibility or add migrations, legacy fallbacks, or compatibility shims.
- When arguing that code guards against a risk, name the concrete trigger,
  either:
  - current: a user-action sequence or code path (file:line) that produces
    it today, or
  - future: a specific code change that would produce it (e.g. adding a node
    type to the schema in nodes.ts without adding it to allowedNodeTypes).
    In this scenario, also evaluate if the code change makes sense or would
    be a footgun.
    Label future triggers as such: they warrant a cautionary note, and the
    guard is a judgement call, not a requirement. Prefer catching them at
    compile time or in a test over a runtime check. If no trigger of either
    kind can be named, say so and treat the guard as removable. Never justify
    code with unspecified sources ("something", "external transactions",
    "async changes").
- After refactoring, remove temporary files created for the task before declaring the work complete.
- semantic commits: 50 chars for message, list of changes w/ every line max 72 chars

## Tests

Tests live in `scripts/`, not next to the source.

- Unit tests: `scripts/*.test.ts`, written with `bun:test`. Run `bun test scripts`.
- Browser scenarios: `scripts/test-*.mjs`. Each exports `test*(page)`. Run
  `bun run test:browser` (all) or `bun run test:browser <filter>`: headless
  Chromium at 1440x900, a fresh context per scenario, and its own Vite on
  port 5189. Set `BASE_URL` to use an app that is already running.
  Navigate with relative URLs (`page.goto('/')`), never a fixed host.
- While working, run `bun run test:changed`: all unit tests, plus the browser
  scenarios of the areas the uncommitted changes touch. Add `--changed=<ref>`
  to `scripts/browser.mjs` to compare with another commit. Run the full
  `bun run test:browser` before a release; CI always does.
- A new scenario needs an area in `scripts/browser-areas.mjs`. When a new source
  file clearly belongs to one area, add a rule; without one it runs everything.
- Never sleep in a scenario: wait for a state. Scenarios run with reduced motion,
  so nothing animates: new animations must respect `prefers-reduced-motion`, and a
  scenario that opens its own page must set `reducedMotion`. Fill code editors with `pasteOver(page, text)`, not
  `keyboard.insertText`, which takes seconds on large JSON.
- Vite often misses edits made in quick succession (several edits to one file,
  or edits by shell commands) and keeps serving a stale module. When done
  editing, `touch` every changed file before checking a running app or
  running browser scenarios. If the app still behaves as before the change,
  compare `curl -s localhost:5173/src/<file>` with the file on disk.
- Type and Svelte checks: `bun run check`. Formatting and lint: `bun run lint`.

## Agent skills

### Issue tracker

Use GitHub Issues. Read `docs/agents/issue-tracker.md` before ticket operations.

### Triage labels

Use the five default triage labels. Read `docs/agents/triage-labels.md` when triaging.

### Domain docs

Single-context layout. Read `docs/agents/domain.md` before exploring the codebase.
