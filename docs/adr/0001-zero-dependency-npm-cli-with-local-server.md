# ADR-0001: 做成零執行期依賴的 npm 套件，由本機的 Node 伺服器讀寫檔案

md-reviewer 原本是 ClaudeCodeManager 裡的內嵌工具（`tools/md-reviewer`），只能在 Windows 上用 `review.cmd`、`review.ps1` 啟動，`pins.json` 還寫死作者私人的路徑。2026 年 6 月決定抽成獨立的公開 repo 與跨平台 npm 套件（MIT），第一版 0.1.0 在 2026-06-21 發布；這個 repo 成為唯一的開發來源，作者自己的環境反過來安裝發布出去的套件。做法是：保留一支需要時才在背景啟動的本機 Node HTTP 伺服器（`server.cjs`，只聽 `127.0.0.1:8771`，API 要帶每次啟動時產生的權杖，閒置 30 分鐘自動結束），前端是不需要建置的 `reviewer.html`、`reviewer.css`、`reviewer.js`；新增單一的跨平台指令 `bin/md-reviewer.js`，負責確保伺服器在跑、把文件推進待審、依平台開瀏覽器，開不了就印出網址。用本機伺服器、不做成純網頁檢視器，是因為伺服器能直接讀寫檔案，打開文件不必點任何權限確認、任何路徑都開得了，註解也能直接寫成文件旁的檔案讓 AI 讀回。套件維持零執行期依賴、不用打包或轉譯，HTTP 用 Node 18 起內建的 `fetch`，所以 `engines.node` 標 `>=18`；個人設定與紀錄放在使用者目錄 `~/.md-reviewer/`，全域安裝的套件目錄保持唯讀。代價是使用者電腦上一定要有 Node；作者只有 Windows，Mac 與 Linux 的路徑是推理出來的，沒有實測。

**否決的做法**：
- 用 `pkg` 或 `nexe` 打包成單一執行檔。每個平台各要一份二進位檔、體積大，也跟「本來就需要 Node」的前提矛盾。
- 改用 Deno 或 Bun。Node 的安裝基數大，現有的程式本來就是 Node。
- 繼續用各平台各自的 shell script 當進入點。邏輯分散在好幾個檔，難維護；`.cmd`、`.ps1` 改成只呼叫 `bin/md-reviewer.js` 的雙擊入口。
- 把 pins 設定留在套件安裝目錄。全域安裝的目錄是唯讀的，而且會再次寫進個人路徑。

**來源**：`openspec/changes/archive/2026-06-27-extract-md-reviewer-standalone/design.md` 的 Context、D1～D4、D6 與 Risks；README「Why it's not just a viewer」「Architecture & security」

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
