## MODIFIED Requirements

### Requirement: Installable as an npm package
The package SHALL be installable and runnable through npm without manual file copying, supporting both one-off (`npx`) and global (`npm i -g`) usage. The published package name SHALL be `claudecode-md-reviewer`.

#### Scenario: Run via npx without prior install
- **WHEN** a user runs `npx claudecode-md-reviewer <path-to.md>` in a Node 18+ environment on a machine not set to review in the Artifact (as defined by `artifact-review`)
- **THEN** the reviewer server starts (if not already running) and the default browser opens loaded with that file

#### Scenario: Global install exposes a command
- **WHEN** a user runs `npm install -g claudecode-md-reviewer` and then `md-reviewer <path-to.md>`
- **THEN** the command resolves from PATH and behaves identically to the npx invocation

### Requirement: Package ships only necessary files
The package SHALL declare an explicit `files` whitelist so that the published tarball contains the server, the shared sidecar module, front-end assets, the Artifact backend, CLI, and `pins.example.json`, but excludes user data (`*.review.json` demos optional), local config, and history.

#### Scenario: Published tarball contents
- **WHEN** the package is packed (`npm pack`)
- **THEN** the tarball includes `server.cjs`, `sidecar.cjs`, `reviewer.html`, `reviewer.css`, `reviewer.js`, `reviewer-diff.js`, `reviewer-artifact.js`, `bin/`, `scripts/`, `locales/`, `vendor/`, `pins.example.json`, `README*`, and `LICENSE`
- **AND** it excludes `~/.md-reviewer/` data, any personal `pins.json` or `config.json`, and the `spike/` folder

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
