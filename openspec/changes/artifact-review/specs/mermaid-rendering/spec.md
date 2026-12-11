## MODIFIED Requirements

### Requirement: Mermaid library is vendored and offline
In the local reviewer, the mermaid library SHALL be served from a vendored local asset (no external/CDN request), so rendering works offline and makes no outbound network call. On the Artifact page (as defined by `artifact-review`), which cannot carry the vendored file, the library SHALL be loaded from a fixed CDN URL of the same version with a subresource integrity hash; when it cannot be loaded, every mermaid block SHALL show its source as in "Invalid diagrams fall back to code". In both, the library SHALL be loaded only when the document contains a mermaid block.

```mermaid
flowchart TD
  D["Document has a mermaid block"] --> W{"Where is the page?"}
  W -->|"local reviewer"| L["Load /vendor/mermaid.min.js<br>from the local server"]
  W -->|"Artifact page"| C["Load the pinned CDN URL<br>with integrity hash"]
  C -->|"blocked or failed"| S["Show each block's source"]
  L --> R["Render diagrams"]
  C --> R
```

#### Scenario: No external request
- **WHEN** mermaid renders a diagram in the local reviewer
- **THEN** the library is loaded from the local server, not from the internet

#### Scenario: Loaded only when needed
- **WHEN** a document contains no mermaid block
- **THEN** the mermaid library is not initialized for that document

#### Scenario: Artifact page cannot load the library
- **WHEN** a document with a mermaid block is opened on the Artifact page and the CDN URL cannot be loaded
- **THEN** the block shows its source and the rest of the document renders

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
