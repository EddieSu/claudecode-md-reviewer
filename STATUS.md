# claudecode-md-reviewer 現況

可用：已發布成 npm 套件，在瀏覽器裡替 Markdown 選字加註，再讓 Claude 讀回註解續做；用 Remote Control 操作的電腦也可以改在 claude.ai 的 Artifact 頁面審閱。最新版 v0.9.0。

更新：2026-12-12

## 線上
- 版本：v0.9.0（2026-12-12）。
- 這不是線上服務，是本機 CLI：`npm install -g claudecode-md-reviewer` 後執行 `md-reviewer <檔案.md>`，或不安裝直接 `npx claudecode-md-reviewer <檔案.md>`。它會在 127.0.0.1 起一個本機伺服器，閒置 30 分鐘自動結束；需要 Node.js 18 以上。
- Artifact 模式要在那台電腦的 `~/.md-reviewer/config.json` 寫 `"reviewIn": "artifact"` 才會開啟。開啟後不起伺服器，改由 Claude Code 把文件推送到使用者自己的「MD Reviewer」Artifact，桌面 App 的 session 和終端機啟動的 session 都能推送與讀回。

## 進行中
兩個 OpenSpec change 已經實作完、跟著 v0.9.0 發佈，還沒歸檔：
- `artifact-review`：Artifact 模式本身。tasks 的 1.2、6.2 要第二台電腦驗證，還沒做。
- `artifact-builtin-tool`：終端機 session 經內建 Artifact 工具推送與讀回。要等 `artifact-review` 先歸檔才能歸檔，因為它修改的需求在 `artifact-review` 的規格裡。

這是個人開發的工具，不在 OpenProject 開工單。

## 已知問題
GitHub 上沒有未結案的錯誤回報（2026-12-10 查）。

## 下一步
- 用第二台電腦補驗 `artifact-review` 的 1.2、6.2，之後依序歸檔兩個 change，並把 `artifact-review` 加進規格書。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-12
