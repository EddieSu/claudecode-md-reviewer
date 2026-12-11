## MODIFIED Requirements

### Requirement: CLI ensures the local server is running
When the machine is not set to review in the Artifact (as defined by `artifact-review`: `~/.md-reviewer/config.json` absent, or its `reviewIn` not `"artifact"`), the CLI SHALL detect whether the reviewer server is already running on `127.0.0.1:8771` and, if not, start it as a detached background process and wait until it responds before proceeding. When the machine is set to review in the Artifact, the CLI SHALL NOT start or contact the server and SHALL NOT open a browser; given a `.md` path it SHALL write a push bundle instead, as defined by `artifact-review`.

```mermaid
flowchart TD
  C["md-reviewer [file.md]"] --> R{"~/.md-reviewer/config.json"}
  R -->|"unreadable JSON"| E["Exit non-zero with the file path and parse error"]
  R -->|"absent, or reviewIn is not artifact"| S["Ensure server, enqueue, open browser when needed<br>(unchanged)"]
  R -->|"reviewIn is artifact, with a file"| P["Write push bundle<br>print one JSON line<br>no server, no browser"]
  R -->|"reviewIn is artifact, no file"| U["Print the Artifact's URL<br>no server, no browser"]
```

#### Scenario: Server not yet running
- **WHEN** the CLI is invoked on a machine not set to review in the Artifact and no server responds to `GET /api/ping`
- **THEN** the CLI spawns `server.cjs` in the background and polls until `/api/ping` returns 200 (or fails with a clear timeout error)

#### Scenario: Server already running
- **WHEN** the CLI is invoked on a machine not set to review in the Artifact and `/api/ping` already returns 200
- **THEN** the CLI reuses the running server without spawning a new one

#### Scenario: Machine set to review in the Artifact
- **WHEN** `~/.md-reviewer/config.json` has `"reviewIn": "artifact"` and the CLI is invoked with an existing `.md` path
- **THEN** no server process is started, no request is sent to `127.0.0.1:8771`, no browser is opened, and a push bundle is written

#### Scenario: Unreadable configuration
- **WHEN** `~/.md-reviewer/config.json` exists but is not valid JSON and the CLI is invoked
- **THEN** the CLI exits non-zero with a message naming the file and the parse error, and neither starts the server nor writes a push bundle

### Requirement: CLI enqueues the target file
When invoked with a `.md` path on a machine not set to review in the Artifact, the CLI SHALL read the server token from the temp info file and push the absolute path into the review queue via `POST /api/enqueue`. On a machine set to review in the Artifact, the CLI SHALL validate the path the same way but SHALL NOT enqueue it.

#### Scenario: Valid markdown path
- **WHEN** the CLI is invoked with an existing `.md` file path on a machine not set to review in the Artifact
- **THEN** the file's absolute path is enqueued and appears in the reviewer's "本次待審" list

#### Scenario: Missing or non-markdown path
- **WHEN** the CLI is invoked with a path that does not exist or is not a `.md`, in either mode
- **THEN** the CLI exits non-zero with a clear error, does not enqueue, and does not write a push bundle

### Requirement: Push semantics preserve a single review tab
On a machine not set to review in the Artifact, the CLI SHALL avoid spawning a new browser tab when the server was already running; it SHALL open a tab only when it just started the server this invocation, or when explicitly asked to open the reviewer with no file. On a machine set to review in the Artifact, the CLI SHALL NOT open a browser tab in any case; invoked with no file, it SHALL print the Artifact's URL from the configuration (or say that the Artifact is not set up yet) and exit zero.

#### Scenario: Push to an already-open reviewer
- **WHEN** the server was already running and the CLI enqueues a file
- **THEN** no new browser tab is opened; the existing tab surfaces the file via its polling

#### Scenario: First launch opens a tab
- **WHEN** the CLI starts the server this invocation (or is invoked with no file to open the reviewer) on a machine not set to review in the Artifact
- **THEN** a browser tab is opened

#### Scenario: No file on a machine set to the Artifact
- **WHEN** `md-reviewer` is run with no arguments on a machine set to review in the Artifact
- **THEN** it prints the Artifact's URL, opens no browser, and starts no server

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
