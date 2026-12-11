## ADDED Requirements

### Requirement: Artifact import uses the same guarded write
`md-reviewer --artifact-import` SHALL write the sidecar through the same guarded write
as `/api/save` and `/api/review`, from a shared module `sidecar.cjs` that both
`server.cjs` and the CLI use. It SHALL refuse to write a sidecar that exists but
cannot be parsed, SHALL keep every top-level field it does not manage, SHALL write
each annotation as `annToSave` returns it so that annotation fields it does not know
are kept, SHALL write `file` and `schema` as `/api/save` does, and SHALL set a new
`updatedAt`. When the import keeps the existing `review`, the write SHALL leave that
field untouched rather than pass an undefined value for it. Moving these functions
into `sidecar.cjs` SHALL NOT change any response of the server.

```mermaid
flowchart LR
  S["server.cjs<br>/api/save, /api/review"] --> M["sidecar.cjs<br>readSidecar, writeSidecar, hashOf"]
  C["bin/md-reviewer.js<br>--artifact-import"] --> M
  M --> T["write temp file in the same folder"]
  T --> R["rename over document.review.json"]
```

#### Scenario: Import keeps a field from a newer version
- **WHEN** the sidecar has a top-level field this version does not know and an import succeeds
- **THEN** that field is still present with the same value

#### Scenario: Import keeps the review record it does not change
- **WHEN** the sidecar has a `review` field and an import that has no review change succeeds
- **THEN** the sidecar still has the same `review` field

#### Scenario: Import refuses a damaged sidecar
- **WHEN** the sidecar contains git conflict markers and an import is run, with or without `--take`
- **THEN** the sidecar is not modified and the command exits non-zero

#### Scenario: Server unchanged after the move
- **WHEN** the existing save, review and conflict requests are sent to the server after the functions move to `sidecar.cjs`
- **THEN** each response and each resulting sidecar is the same as before the move

### Requirement: Sidecar writes are atomic
Every sidecar write, from the server or the CLI, SHALL write the new content to a
temporary file in the same folder and then rename it over the sidecar, so that a
process stopped during the write leaves either the old or the new sidecar and never a
truncated one. The temporary file SHALL be removed when the write fails.

#### Scenario: Write interrupted
- **WHEN** the process is stopped after the temporary file is written and before the rename
- **THEN** the sidecar still holds its previous content and can be parsed

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
