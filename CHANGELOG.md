# Changelog

All notable changes to this project are documented here.
This project adheres to [Semantic Versioning](https://semver.org/).

## [0.9.0] - 2026-12-12

### Added
- **Review in a claude.ai Artifact (Artifact mode).** For a computer you drive
  through the Claude desktop app's Remote Control, where the reviewer's browser
  would open out of sight. With `"reviewIn": "artifact"` in that computer's
  `~/.md-reviewer/config.json`, `md-reviewer <file.md>` starts no server and
  opens no browser: it writes a push bundle and prints one JSON line telling the
  AI to upload it to your own "MD Reviewer" Artifact, which only you can open.
  You review there from your own computer with the same features as the local
  reviewer, except those that read or write local files. When you say "continue
  from my review", the AI copies your changes back with `--artifact-pull` and
  `--artifact-import`: they are applied to the `.review.json` one by one,
  changes made elsewhere since the push are reported as conflicts for you to
  decide, and copying mistakes are caught by checksums. Computers without the
  setting work exactly as before. See "Reviewing documents from a remote
  session" in the README.
- **Artifact mode from terminal sessions.** Besides a Claude desktop app
  session, a Claude Code session started in a terminal can push and read back
  with its built-in `Artifact` tool; the printed `next` gives both routes and
  the AI picks one from the tools its session lists. On this route the read-back
  is not copied by the AI: `--artifact-pull` prepares a pull folder, the tool
  saves each change into it as a file, and
  `--artifact-import <file.md> <pull folder> --expect <n>` imports the folder,
  refusing when it does not hold the `n` files the read listed. A checksum that
  does not match there is reported as an integrity error. Because the built-in
  tool's writes have no version check, the AI reads the document record again
  after writing it and asks you to push again if another session pushed at the
  same moment. Setting up the Artifact still happens in a desktop app session.

### Changed
- **Confirmations appear inside the page.** Marking a document complete with
  open to-dos, undoing it, and the text shown when copying fails now use a
  dialog inside the page instead of a browser pop-up, which the Artifact page
  cannot show.
- **`.review.json` is never left half-written.** It is written to a temporary
  file in the same folder and then renamed, so a write that is interrupted
  leaves either the old or the new file.
- The read-back instructions (README, `md-reviewer --hook` text) now cover the
  Artifact route.
- `--artifact-use` accepts only a slug in the UUID form the Artifact tools give.
- `--artifact-import` skips a change whose format version is not the one the
  page writes, and a review-complete record of an unexpected shape.
- Outside Windows, the `md-reviewer-artifact` working folder under the
  temporary folder is created readable by you only, and md-reviewer refuses to
  use it when it is a link or belongs to another account.

## [0.8.0] - 2026-10-14

### Added
- **Other comments box.** Below the article there is now an **Other comments**
  box for comments on the whole document that are not tied to a passage. It
  saves automatically, like annotations, into a new optional top-level
  `generalComment` field of the `.review.json` (a string; absent when blank).
  "Copy for Claude" puts it right after the summary line, which then ends with
  "plus other comments", and it is included in "Export". It has no resolved
  state and is not counted as a to-do, but writing into an empty box on a
  document marked complete removes the review-complete record, like adding a
  to-do annotation. The read-back instructions (README, `md-reviewer --hook`
  text) now tell the agent to read it.

### Fixed
- **Quotes are colored as text.** A quote that spans bold text, inline code,
  links or several paragraphs used to fall back to a line on the block's left;
  now the quoted text itself is colored, with the kind's badge at the start of
  each paragraph. The line on the left now only means the quote can no longer be
  found (or the annotation is on a diagram, which is always marked that way).
- **Selecting several paragraphs records the first one.** The annotation's line
  used to come from where the mouse was pressed, so selecting upwards recorded
  the last paragraph, and starting a drag in empty space (after a line, between
  paragraphs, on a horizontal rule) recorded a paragraph with no selected text.
  It now comes from the first paragraph whose text is actually selected.
- Clicking a highlight inside another highlight now goes to its own card.
- Typing and then switching documents straight away no longer loses the last
  characters.

### Changed
- Resolved highlights are only faded, without a line-through, so a long resolved
  highlight no longer strikes out whole paragraphs or the unresolved highlights
  inside it.

### Upgrading
- After `npm i -g claudecode-md-reviewer`, stop the md-reviewer server that is
  already running (or restart the machine); the next `md-reviewer` run starts the
  new one. Until then the page detects the old server and disables the Other
  comments box, because the old server would drop the text.
- `generalComment` is kept when 0.6.0 to 0.7.x save the file; 0.5.x and earlier
  drop it.

## [0.7.0] - 2026-10-08

### Added
- **Selection toolbar.** Selecting text in the article no longer opens the
  annotation box straight away. A small toolbar appears next to the selection
  with **Copy** and **Annotate**. **Copy** puts only the selected text, as plain
  text, on the clipboard (line breaks between paragraphs kept); if the browser
  refuses the clipboard it falls back to the built-in copy command, and if that
  fails too the button asks you to press Ctrl+C (⌘C on macOS). The toolbar stays
  after copying, so you can annotate next. It hides when you click elsewhere,
  press Esc, change the selection, open or reload a document, open a diagram's
  zoom view or resize the window; after adjusting a mouse selection with Shift +
  arrow keys it comes back when Shift is released. It never takes keyboard
  focus: Tab moves into it, arrow keys switch buttons, Enter presses one, and a
  screen reader announces whether copying worked.
- **Eight annotation kinds** replace the four highlight colors, which had no
  meaning: See comment (default), Agree, Explain more, Offer alternatives,
  Delete this text, Rethink from first principles, State it positively and Drop
  this feature. Each kind says how the author should handle the annotation (see
  "Annotation kinds" in the README). The annotation box offers them as eight
  options; only See comment needs a comment. Every highlight starts with a small
  badge showing the kind's symbol, and cards show the kind's name, so kinds can
  be told apart without relying on color, in light and dark mode. The kind can
  be changed later on the card. New annotations store a `kind` field and no
  longer a `color`; `comment` is always a string (`""` when empty).
- **"Copy for Claude" carries the kinds**: every item is labelled with its kind,
  the text starts with how to handle each kind used, Agree annotations are listed
  separately without a number, and an empty comment leaves out the "→" line.
- **Agree is not a to-do**: it is not counted in the unresolved badge, in the
  confirmation before marking a review complete or in the open count of "Copy
  for Claude", and adding it does not remove a review-complete record.

### Changed
- The annotation box's save button reads **Save** instead of **Annotate**, and a
  card's delete button reads **Delete annotation** instead of **Delete**, so it
  is not confused with the Delete this text kind.
- The annotation box is positioned from its real size when it opens and always
  stays inside the window; in a short window its content scrolls.
- Highlight tooltips follow a language switch.
- `md-reviewer --hook` now suggests handling open annotations according to
  their `kind`.

### Fixed
- Selecting other text while the annotation box was open replaced its quote and
  cleared the half-written comment. The box now keeps its quote, kind and
  comment, and the new selection is an ordinary browser selection.
- Opening or reloading a document while the annotation box was open left the box
  open, so saving it put the old quote on the new document. The box now closes
  first and the draft is discarded.
- Saving now keeps annotation fields this version does not know (for example
  fields added by a newer version) instead of dropping them.

### Notes
- Backward compatible: `.review.json` files load unchanged and `schema` stays
  `1`. Annotations created before 0.7.0 have no `kind`; they are shown and
  handled as See comment, with its color and symbol, whatever their `color` was,
  and are saved back without gaining a `kind`.
- **Use 0.7.0 or later on every device** that edits the same `.review.json`.
  0.6.0 and earlier drop every `kind` when they save, so an annotation with an
  empty comment (for example one marked only Delete this text) becomes an
  annotation with no content.
- Rolling back to 0.6.0: the annotations are all still there, but kinds are not
  shown and new annotations get the browser's default yellow highlight. The next
  save in 0.6.0 removes every `kind`; upgrading to 0.7.0 again then shows those
  annotations as See comment, and the ones with an empty comment stay empty.

## [0.6.0] - 2026-10-08

### Added
- **Review-complete record per document.** A header button marks the open
  document as review complete. The record (time + a SHA-256 fingerprint of the
  text that was on screen) is stored in the document's `.review.json` as a new
  `review` field, so it is persistent and travels with the document through git
  or a synced folder. If the text changes afterwards, the document shows as
  **changed since review** (header button and a **Changed** label in the left
  list; **Reviewed** when it still matches). Marking with unresolved annotations
  asks first, adding a new annotation removes the record, marking takes the
  document out of "To review", and marking is refused when the file on disk is
  newer than the page. Line endings, BOM and trailing spaces are ignored, so
  Windows and macOS checkouts agree. New endpoint `POST /api/review`.
- **Old/new difference in annotation cards.** New annotations remember the
  Markdown source of their paragraph and its neighbours (`context`). When the
  document is revised, each card shows whether the paragraph is unchanged (the
  highlight follows it if it moved), **changed** (word-level difference, removed
  text struck through and added text highlighted), or **removed** (old text shown,
  no highlight). The page notices when the open file changes on disk and offers a
  reload. "Copy for Claude" marks changed/removed annotations.
- **Back-to-top button** in the bottom-right of the reading pane, shown after
  scrolling down one screen.
- `npm test` runs `test/diff.test.cjs` (matching and difference checks).

### Fixed
- **Line numbers after an inline HTML comment.** Text following `<!-- ... -->` on
  the same line shifted every later block's line number by one, so highlights,
  "Go to" and the `line` written to `.review.json` were off. Fixed.
- **A `.review.json` that cannot be parsed is no longer overwritten.** It used to
  be treated as empty and replaced on the next save (for example after a git
  merge conflict). Now the page shows a notice and stops saving until it is fixed.
- **Saves from an out-of-date tab no longer overwrite newer annotations** made in
  another tab or on another device; the save is refused with a prompt to reload.
  Saving also keeps sidecar fields it does not manage.
- README no longer claims favorites follow you across machines; they live in
  `~/.md-reviewer/` on each machine.

### Notes
- Backward compatible: old `.review.json` files load unchanged (`schema` stays
  `1`). Annotations created before 0.6.0 have no `context`; they are located by
  their quote as before and are labelled "original may have changed" when the
  quote is gone, so the old/new difference is available only for annotations
  created with 0.6.0 or later.
- Use 0.6.0 or later on every device that edits the same `.review.json`: 0.5.x
  rewrites the file from its own fields and drops the `review` record.

## [0.5.1] - 2026-10-01

### Fixed
- **Broken mermaid diagrams no longer leave a "Syntax error" bomb at the bottom of
  the page.** mermaid 10.x keeps its error diagram in a temporary `#d<id>` node
  appended to `<body>` when parsing fails; the reviewer already fell back to
  showing the source as a code block, but never removed that node, so one bomb
  per broken diagram piled up below the document. The failed-render path now
  removes it. (#1)

## [0.5.0] - 2026-06-27

### Added
- **Mermaid diagram lightbox**: large flowcharts are no longer cramped inside the
  document column. Hovering a rendered diagram reveals a `⛶` button (double-click
  the diagram works too) that opens it in a near-fullscreen modal. The modal
  **auto-fits** the whole diagram on open, then supports **zoom** (mouse wheel,
  centered on the cursor, plus `＋ / −` buttons), **pan** (click-and-drag), a
  **fit-to-screen reset** (`⟲`), and close via `✕`, backdrop `Esc`. The backdrop is
  opaque and theme-aware (light/dark). New i18n keys `mermaid.*` (English +
  Traditional Chinese); missing keys fall back to English.

### Notes
- Additive and backward-compatible: no change to the annotation `*.review.json`
  format, the Markdown renderer, or the local-only security model. The lightbox is
  pure client-side (no new endpoints, no network calls) and reuses the vendored
  offline mermaid build.

## [0.4.0] - 2026-06-21

### Added
- **AI integration guide + setup script**. The README now documents the two-layer
  workflow: (1) a trigger instruction for your `CLAUDE.md` / agent prompt — the
  main mechanism — and (2) an optional deterministic Claude Code `PostToolUse`
  hook.
- `md-reviewer --hook [settings.json]` installs that hook (merges into
  `./.claude/settings.json` by default, with a backup), pointing at the new
  `scripts/hook-open.mjs` handler. The handler **only enqueues a written `.md`
  when the reviewer is already running** — it never starts a server or opens a
  browser, so it stays silent during normal coding.

## [0.3.0] - 2026-06-21

### Added
- **Collapsible sidebar sections**: the favorites / history / pinned section
  headers now collapse and expand, with per-section state persisted. History and
  pinned start collapsed by default.
- **File browser**: a `…` button next to the path input opens an in-app file
  browser (modal) to navigate folders and pick a `.md` by absolute path (new
  token-protected `GET /api/browse`). Cross-platform; on Windows the top level
  lists drives.
- **Mermaid diagrams**: ` ```mermaid ` blocks render as diagrams via a **vendored**
  mermaid build (`mermaid@10.9.6`) served locally — no external/CDN calls, works
  offline. The library is loaded only when a document contains a mermaid block;
  invalid diagrams fall back to a code block.

### Changed
- Package now bundles `vendor/mermaid.min.js`, increasing the published size to
  ~2.8 MB (the accepted trade-off for offline, no-CDN mermaid rendering).

### Notes
- Additive and backward-compatible: no change to the annotation `*.review.json`
  format or the local-only security model.

## [0.2.0] - 2026-06-21

### Added
- **Favorites**: click the ⭐ star on any sidebar row to bookmark a document.
  Favorites persist server-side in `~/.md-reviewer/favorites.json` (new
  token-protected `POST /api/favorite`; `/api/sidebar` gains a `favorites` field)
  and are independent of the read-only pinned docs.
- **Internationalization**: the whole UI is localized through a JSON locale
  layer. Ships English + Traditional Chinese with a header language selector
  (browser auto-detect on first run, choice remembered). **Add a language by
  dropping one JSON file into `~/.md-reviewer/locales/`** — it appears in the
  selector automatically (new `GET /api/locales` and `GET /api/locale`); missing
  keys fall back to English.
- **Collapsible right panel**: the annotations panel now collapses via 💬,
  mirroring the left list, with the state persisted (`mdr-side-collapsed`).

### Notes
- Additive and backward-compatible: no change to the annotation `*.review.json`
  format, the Markdown renderer, or the local-only security model.

## [0.1.0] - 2026-06-21

First standalone release, extracted from an embedded internal tool into a
public, cross-platform, npm-installable package.

### Added
- **Cross-platform CLI** `md-reviewer <file.md>`: ensures the local server is
  running, enqueues the file, and opens the default browser on Windows / macOS /
  Linux. Falls back to printing the URL when no browser launcher is available
  (headless / WSL / SSH).
- **npm packaging**: installable via `npx claudecode-md-reviewer <file>` or
  `npm i -g claudecode-md-reviewer`. Zero runtime dependencies; requires Node >= 18.
- **User-writable configuration**: pinned documents are read from
  `~/.md-reviewer/pins.json` when present, otherwise from the bundled
  `pins.example.json` (which ships empty — no preconfigured personal pins).
- MIT license; bilingual README (English + 繁體中文).

### Notes
- The core review engine, the `*.review.json` annotation format, and the
  local-only security model (binds `127.0.0.1`, token-protected `/api/*`, Host
  check against DNS rebinding, 30-minute idle shutdown) are carried over
  unchanged from the original tool.
