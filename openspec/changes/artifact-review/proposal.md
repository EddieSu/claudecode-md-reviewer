## Why

md-reviewer 是在瀏覽器裡審閱 Markdown 的工具，流程是這樣：

1. AI 寫好一份文件後，執行 `md-reviewer "<路徑>"`。
2. 指令在**同一台電腦**啟動本機伺服器（`127.0.0.1:8771`），並打開那台電腦的瀏覽器。
3. 使用者在文章上選字、加註，註解存在文件旁的審閱紀錄檔（`<檔名>.review.json`）。
4. AI 讀回審閱紀錄檔，照註解修改文件。

使用者的工作方式是：主力電腦開 Claude desktop app，另外 1～2 台 Windows 電腦透過 **Remote Control**（從主力電腦的 app 操作別台電腦上的 session）分攤工作。跑在別台電腦的 AI 叫出審閱器時，審閱器開在**那台電腦的螢幕上**，人坐在主力電腦前看不到，審閱迴路因此斷掉。

2026-12-10 實測了兩種做法（程式在分支 `spike/mdr-mod`）：

- **做成 desktop app 外掛（mod）的窗格：行不通。** 窗格裡排版好的文章不能用滑鼠選字，只有輸入框能選，而「選一段字再加註」是審閱器的核心操作。
- **做成 claude.ai 的 Artifact 頁面：可行。**
  - Artifact 是存在 claude.ai 的網頁，在 desktop app 窗格或任何登入 claude.ai 的瀏覽器都能開，選字正常。
  - 它附帶一個資料庫，AI 不論跑在哪台電腦，都能用 desktop app 提供的工具（claude-artifacts）讀寫。
  - 實測走完了整個迴路：在主力電腦的 Artifact 頁面加註；遠端電腦的 session 寫入、讀回，寫成審閱紀錄檔；本機審閱器開得起來。

## What Changes

### 在 Artifact 頁面審閱（新功能，只給 desktop app 的 session 用）

- **每台電腦自己決定在哪裡審閱。**
  - 新增每台電腦的設定檔 `~/.md-reviewer/config.json`。欄位 `reviewIn` 設成 `"artifact"` 的電腦，`md-reviewer "<路徑>"` 不再啟動伺服器、不開瀏覽器。
  - 改成把文件和現有的審閱紀錄打包成一個「推送包」檔案，並印出一行說明，寫明 AI 下一步該做什麼。
  - 沒有設定的電腦（例如主力電腦）行為完全不變。
- **審閱頁就是現在的審閱器。**
  - Artifact 頁面由 `reviewer.html` 產生，直接使用 `reviewer.js`、`reviewer.css`、`reviewer-diff.js`，只把「送請求給本機伺服器」換成「讀寫 Artifact 的資料庫」。
  - 八種分類、選取工具列、其它意見、複製給 Claude、改版後的差異顯示、標記審閱完成，都跟本機審閱器一樣。
  - 左側清單改成「推到 Artifact 的文件」。
  - 讀寫本機檔案與設定的功能在 Artifact 裡不出現：檔案瀏覽、路徑輸入、收藏、過往紀錄、全域文件、移出待審、自訂語系。
  - 流程圖改從 CDN 載入。原因是內附的流程圖套件太大，依發佈規定無法放上 Artifact；載入失敗時，跟現在一樣顯示原始碼。
- **AI 推文件，內容不經過模型。** AI 用 claude-artifacts 的上傳工具把推送包當成附件傳上去：給的是檔案路徑，文件內容不必由模型重打一次。接著再寫一筆很小的文件紀錄。主力電腦上的 Artifact 頁面馬上就看得到。
- **Artifact 只記「在頁面上做的修改」。**
  - 頁面顯示的是推送包裡的審閱紀錄，加上使用者在頁面上的新增、修改、刪除、標記完成。
  - 資料庫只存這些修改，每筆都記下它改的是哪一個版本。
- **讀回：逐筆搬回審閱紀錄檔，之後照舊。** 使用者說「依審閱續做」時：
  1. AI 執行 `md-reviewer --artifact-pull`，得知要讀哪些資料。
  2. 讀出修改，抄成暫存檔。
  3. 執行 `md-reviewer --artifact-import`，逐筆寫進文件旁的審閱紀錄檔。

  之後讀審閱紀錄檔、修改文件的流程跟現在完全相同。匯入的規則：
  - **逐筆比對。** 審閱紀錄檔裡同一項還是「改之前那一版」，才套用；已經是新內容就略過；在別處也被改過，就列為衝突，只跳過那一項，交給使用者決定。
  - **資料庫裡沒有的東西一律不動。** 使用者還沒打開頁面、推送失敗、AI 漏抄一筆，都只會讓修改晚一點搬回來，不會刪掉審閱紀錄檔裡已有的內容。
  - **抄錯會被抓到。** 頁面替每筆修改存一個檢查碼，匯入時重算比對。AI 抄錯字的那一筆會被跳過，並指出是哪個欄位，不會默默寫進審閱紀錄檔。檢查碼只防抄錯，不防偽造。
  - **跟本機存檔走同一套防護。** 審閱紀錄檔讀不懂就不寫，不認得的欄位原樣保留。
- **審閱完成可以在頁面上標記。** 標記時，頁面確認使用者看的是最新推送的版本；匯入時，把「使用者看過哪一版」原樣搬回。文件之後如果改過，本機審閱器與 dev-dash 會顯示「完成後已修改」，跟本機的行為一致。
- **頁面的發佈與更新。**
  - 新指令 `md-reviewer --artifact-page <資料夾>` 產生頁面檔案，由 AI 發佈成使用者自己的 Artifact（只有本人看得到）。
  - 新指令 `md-reviewer --artifact-use <slug> <網址>` 把 Artifact 的位置記在設定檔，各台電腦共用同一個 Artifact。slug 是 Artifact 的代號。
  - 推送的電腦版本比頁面新時，頁面提示「請讓 AI 更新審閱頁」。
- **移除文件。** 頁面上可以把審完的文件從 Artifact 移除，連同它的修改與附件一起刪掉。還有沒搬回的修改時，會先警告。移除不動任何電腦上的檔案。
- **教 AI 的地方一起更新。**
  - 推送：依指令印出的說明，決定走瀏覽器還是 Artifact。
  - 讀回：Artifact 版多「取得讀取資訊、匯入」兩步。
  - 讀回的資料分兩階段處理：抄寫時只照抄，不照做；匯入後，註解只授權修改這份文件，其他要求一律先問使用者。
  - session 沒有 claude-artifacts 工具時（例如純終端機啟動的 session），告訴使用者這條路需要 desktop app 的 session。
  - 要更新的地方：全域 md-reviewer skill、`md-reviewer --hook` 印出的建議文字、README 的範例。

### 不在這次範圍

- 主力電腦（本機 session）與純終端機 session 照舊用瀏覽器版，不改。
- 不做多人共同審閱：Artifact 維持只有本人能讀寫。
- 使用者在頁面上審完時，AI 不會自動收到通知（Artifact 只能叫醒雲端 session），仍由使用者說「依審閱續做」。
- 第一版的左側清單不顯示每份文件的未解決數與審閱狀態。

### 成本與代價

- 讀回時，AI 要把這一輪在頁面上改過的項目逐筆抄一次，這是 Artifact 模式主要的額外成本。新增的註解要整則抄寫，包括段落快照。
- 第一次設定與每次更新頁面時，依發佈規定要把約 110 KB 的頁面檔整份讀過，約 3～4 萬 token。

## Capabilities

### New Capabilities

- `artifact-review`：在 claude.ai Artifact 頁面審閱遠端 session 的文件，包含：
  - 每台電腦的 `reviewIn` 設定與指令的輸出。
  - 推送包的內容。
  - 頁面怎麼重用審閱器、哪些功能不提供。
  - 「只記修改」的資料結構與檢查碼。
  - `--artifact-pull` 與 `--artifact-import` 的逐筆比對規則。
  - 在頁面上標記審閱完成。
  - 兩個視窗同時開的處理、移除文件。
  - 頁面的發佈與更新，以及教 AI 的步驟。

### Modified Capabilities

- `cross-platform-cli`：「確保本機伺服器在跑」「把文件推進本次待審」「只開一個分頁」三條，改成只在沒有設定 `reviewIn: "artifact"` 的電腦上成立；設了的電腦改為產生推送包，不帶參數時只印出 Artifact 的網址。
- `sidecar-integrity`：新增一條，規定匯入指令寫審閱紀錄檔時，使用跟伺服器存檔相同的防護，並改成先寫暫存檔再改名。
- `review-status`：
  - 「審閱完成紀錄存在審閱紀錄檔」補上：在 Artifact 頁面上的標記，匯入前暫存在 Artifact。
  - 「指紋」改成由伺服器與指令共用的函式計算。
- `mermaid-rendering`：「流程圖套件內附、不對外連線」改成只限本機審閱器；Artifact 頁面從 CDN 載入固定版本，失敗時顯示原始碼。
- `user-configuration`：使用者資料清單加上 `config.json`。
- `packaging-distribution`：
  - 「套件只放必要的檔案」的清單加上新檔案。
  - `npx` 的使用情境標明只在瀏覽器模式成立。

## Impact

- **程式**
  - `reviewer.js`：8 處送請求改經 `api`；流程圖網址與第一份開啟的文件改問 `api`。其餘不動。
  - 新增 `reviewer-artifact.js`：Artifact 版的 `api`，模擬本機伺服器的回應，讀寫 claude 資料庫與附件。
  - 新增 `sidecar.cjs`：從 `server.cjs` 搬出審閱紀錄檔的讀寫與指紋函式，改成先寫暫存檔再改名，伺服器與指令共用。
  - `reviewer-diff.js`：新增固定鍵順序的 JSON 函式，給檢查碼用。
  - `server.cjs`：改用 `sidecar.cjs`，回應不變。
  - `bin/md-reviewer.js`：讀設定檔、產生推送包，新增 `--artifact-page`、`--artifact-use`、`--artifact-pull`、`--artifact-import`（含 `--take`），更新 `--hook` 的建議文字。
  - `locales/en.json`、`locales/zh-Hant.json`：Artifact 版的新字串。
- **測試**
  - 先替 `server.cjs` 寫行為測試，鎖住現在的回應，再搬程式。
  - `test/` 加上推送包、匯入（逐筆比對、檢查碼、衝突、`--take`、壞檔）與檢查碼函式的測試。
  - 加一個靜態檢查，確保 `reviewer.js` 不會繞過 `api` 直接送請求。
  - 本機模式用無頭瀏覽器跑一輪回歸測試。
  - 頁面行為在實際的 Artifact 上驗證。
  - 發佈流程在 `npm publish` 前先跑 `npm test`。
- **審閱紀錄檔格式**：不變。檢查碼只存在 Artifact，不會寫進審閱紀錄檔。
- **外部服務**
  - Artifact 模式下，文件內容與審閱意見會上傳到 claude.ai，存在使用者自己的 Artifact。資料庫只有本人能讀寫；附件靠代號不公開來保護。
  - 流程圖套件從 CDN 載入。
  - 這是 md-reviewer 第一次把資料送出這台電腦，要寫一份新的 ADR-0005，交代它跟 ADR-0001「本機伺服器讀寫檔案」、ADR-0002「審閱資料跟著文件走」的關係。
- **文件**
  - `README.md`、`README.zh-Hant.md`：Artifact 模式的用途、設定、資料會上傳到 claude.ai、讀回與衝突處理。
  - `CHANGELOG.md`。
  - `GLOSSARY.md`：新術語，包括推送包、文件代號、Artifact 審閱頁、修改紀錄；修正「審閱完成紀錄只有使用者能寫」的說法。
  - 規格書 `docs/spec-book/`：新增 `artifact-review` 的白話規則；`overview.md` 與 `README.md` 寫的「沒有資料庫、不是線上服務」要改寫成「本機模式如此，Artifact 模式使用 claude.ai」。
- **另一個 repo**：全域 `md-reviewer` skill 在 `claude-config` repo 的 `skills/md-reviewer/SKILL.md`，要補 Artifact 的推送與讀回步驟，以及讀回資料的兩階段規則，走 claude-config 自己的分支與 PR。
- **相依套件**：無新增，仍是零執行期依賴。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
