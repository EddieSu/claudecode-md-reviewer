## MODIFIED Requirements

### Requirement: User data lives in the user home directory
History (`history.json`), user pins (`pins.json`) and the per-machine configuration (`config.json`, defined by `artifact-review`) SHALL be stored under `~/.md-reviewer/`, never inside the install/package directory. The CLI SHALL write `config.json` only through `md-reviewer --artifact-use`, which SHALL change only the `artifact` field and keep every other field as it is.

#### Scenario: History persists across sessions
- **WHEN** a user opens documents and later restarts the server
- **THEN** previously opened documents are read back from `~/.md-reviewer/history.json`

#### Scenario: Recording the Artifact keeps the review location
- **WHEN** `~/.md-reviewer/config.json` has `"reviewIn": "artifact"` and `md-reviewer --artifact-use <slug> <url>` is run
- **THEN** the file has the new `artifact.slug` and `artifact.url` and still has `"reviewIn": "artifact"`

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
