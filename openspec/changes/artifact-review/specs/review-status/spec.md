## MODIFIED Requirements

### Requirement: Review-complete record stored in the sidecar
The system SHALL store a document's review-complete record in that document's
sidecar (`<base>.review.json`), as a top-level `review` object
`{ "status": "done", "at": <ISO time>, "hash": <64-char hex fingerprint> }`. The
field SHALL be absent when the document is not marked complete. No copy of the
record SHALL be kept in `~/.md-reviewer/`, so the record moves with the document
wherever the sidecar is synced or committed. When the document is reviewed on the
Artifact page (as defined by `artifact-review`), marking or unmarking it there SHALL
be kept as a pending change in the Artifact until `md-reviewer --artifact-import`
moves it into the sidecar; the sidecar remains the only permanent home of the record.
Only a new to-do annotation (any kind except "Agree", as defined by
`annotation-kinds`) or "Other comments" text going from blank to not blank (as defined
by `general-comment`) changes a complete or changed document back to not reviewed; a
new "Agree" annotation and edits to "Other comments" text that was already not blank
leave the state as it is.

```mermaid
stateDiagram-v2
  [*] --> NotReviewed
  NotReviewed --> Complete: mark
  Complete --> NotReviewed: undo, new to-do annotation, or other comments written
  Complete --> Complete: new Agree annotation
  Complete --> ChangedSinceReview: document text changes
  ChangedSinceReview --> Complete: mark again
  ChangedSinceReview --> NotReviewed: new to-do annotation or other comments written
  ChangedSinceReview --> ChangedSinceReview: new Agree annotation
```

#### Scenario: Marking writes the record
- **WHEN** the user marks the open document review complete in the local reviewer
- **THEN** its sidecar contains `review.status` `"done"`, the current time in `review.at`, and the fingerprint of the version on screen in `review.hash`

#### Scenario: Marking on the Artifact page
- **WHEN** the user marks a document complete on the Artifact page and the agent then imports the document's changes
- **THEN** the sidecar contains the same `review` object, whose `hash` is the fingerprint of the pushed version the user saw

#### Scenario: Record travels with the document
- **WHEN** a document and its sidecar are copied to another machine (for example through git) and opened there
- **THEN** the document shows as review complete on that machine without any other configuration

#### Scenario: Agree on a changed document
- **WHEN** a document shows as changed since review and the user adds an "Agree" annotation
- **THEN** it still shows as changed since review and its `review` field is unchanged

### Requirement: Fingerprint ignores platform text differences
The system SHALL compute the document fingerprint with one shared function in
`sidecar.cjs`, used by the server and by the CLI when it writes a push bundle, as
SHA-256 of the document text after removing a leading BOM, converting CRLF and CR
line endings to LF, and removing trailing spaces and tabs from each line.

#### Scenario: Same document with different line endings
- **WHEN** a document marked complete on Windows (CRLF) is opened on macOS with LF line endings and otherwise identical text
- **THEN** it shows as review complete, not as changed since review

#### Scenario: Push bundle and server agree
- **WHEN** the same file's fingerprint is computed by the server for `/api/file` and by the CLI for a push bundle
- **THEN** the two fingerprints are equal

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
