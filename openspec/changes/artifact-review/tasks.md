## 1. 先驗證平台行為（不成立就回頭改 design）

- [x] 1.1 在實測 Artifact 宣告 `assets`，用 `upload_asset` 上傳一個 JSON 推送包，頁面用 `fetch("/_blob/"+id)` 讀得到完整內容
- [ ] 1.2 從 Remote Control 的遠端 session，用遠端電腦的路徑 `upload_asset` 上傳成功；另測系統暫存資料夾（工作資料夾以外）的檔案能不能上傳
  - 2026-12-11：本機 desktop app session 從工作資料夾與系統暫存資料夾上傳都成功；經 Remote Control 的部分跟 6.2 一起測。
- [x] 1.3 多檔 Artifact：`index.html` 用相對路徑載入 `reviewer.css`、`reviewer.js`、`reviewer-diff.js`、`reviewer-artifact.js`、`locales/*.json` 都成功
- [x] 1.4 頁面從 CDN 載入固定版本、附 integrity 的流程圖套件成功；被擋時頁面其餘部分照常運作
- [x] 1.5 用 `publish_files` 對同一個 Artifact 改版發佈後，能力宣告與資料庫內容都還在
- [x] 1.6 資料庫往返：頁面寫入 `null`、空字串、巢狀物件、中文、emoji、不換行空白、換行，AI 用 `db_get`／`db_list` 讀回的值不變、沒有多出平台附加的欄位，兩邊用 `canonicalJSON` 算出的檢查碼相同
- [x] 1.7 內嵌框架：在 desktop app 的 Artifact 窗格與一般瀏覽器各測一次 `confirm`、`alert`、`prompt`、`navigator.clipboard.writeText`、下載、`localStorage`、`crypto.subtle`
  - 2026-12-12：窗格與一般瀏覽器都測過，結果在 design 的 Risks。
- [x] 1.8 把 1.1～1.7 的結果寫進 design 的 Risks；有不成立的項目，先照 Risks 的退路改 design 與 specs 再往下做
  - 2026-12-11：1.1～1.6 與 1.7 的窗格結果已寫入。新發現 AI 抄寫會把特殊空白變成一般空白，使用者選擇「頁面寫入修改前先換成一般空白」：spec 與頁面已改（`foldSpaces`），並重新發佈。2026-12-12 補上一般瀏覽器的 1.7 結果。

## 2. 先鎖住伺服器行為，再搬共用模組

- [x] 2.1 寫 `server.cjs` 的行為測試（在暫存資料夾起伺服器）：`/api/file`、`/api/save`（正常、`base` 不符回 409 `conflict`、審閱紀錄檔壞掉回 409 `corrupt`、有無 `generalComment` 鍵）、`/api/review`（標記、取消、`stale`）、`/api/sidebar`
- [x] 2.2 新增 `sidecar.cjs`：從 `server.cjs` 搬出 `sidecarOf`、`readSidecar`、`writeSidecar`、`hashOf`，`server.cjs` 改為引用；2.1 的測試不改一行仍全數通過
- [x] 2.3 審閱紀錄檔的寫入改成「先寫同資料夾的暫存檔再改名」，失敗時刪掉暫存檔；`review` 沒有要改時不傳 `undefined`；加測試
- [x] 2.4 `reviewer-diff.js` 新增並匯出 `canonicalJSON`；測試鍵排序（含大小寫與非 ASCII 鍵）、巢狀物件、陣列順序不變、`null`、中文、emoji、不換行空白、換行
- [x] 2.5 檢查碼（版本檢查碼、`sum`、`fieldSums`）的 Node 版放進 CLI 用的模組；準備一組測試資料，Node 版與瀏覽器版（4.5 的無頭瀏覽器裡跑）算出的值相同
- [x] 2.6 `.github/workflows/publish.yml` 在 `npm publish` 前先跑 `npm test`

## 3. 指令

- [x] 3.1 `bin/md-reviewer.js` 讀 `~/.md-reviewer/config.json`：讀不懂時列出路徑與錯誤並以非零結束；沒有這個檔案、或 `reviewIn` 不是 `"artifact"` 時，行為與輸出跟現在完全一樣
- [x] 3.2 `--artifact-use <slug> <url>`：只改 `artifact` 欄位，其他欄位原樣保留；檔案不存在時建立
- [x] 3.3 Artifact 模式的推送：`docId`（真實路徑、Windows 轉小寫）、推送包欄位、寫到系統暫存資料夾的 `md-reviewer-artifact/`、審閱紀錄檔讀不懂就拒絕、印一行 JSON（含 `record` 與 `next`）；沒給檔案時印 Artifact 網址
- [x] 3.4 `--artifact-pull`：不讀不寫 Artifact，印一行 JSON（`docId`、集合、`limit`、匯出檔路徑與範本、`next`）；不是 Artifact 模式時回 `"mode": "browser"`
- [x] 3.5 `--artifact-import`：文件代號不符或審閱紀錄檔讀不懂就整批拒絕；檢查碼不符的項目跳過並列出不符的欄位；逐筆三方比對（套用、已套用、衝突），重複的註解 id 算衝突；`--take` 指定的項目強制套用
- [x] 3.6 匯入的寫入：改過的原位取代、新增的依 `createdAt` 附在後面、刪除的移除，每則經 `annToSave`；`generalComment` 空白時移除；`review` 照修改寫入或移除；沒有可套用的項目時不碰檔案；印一行 JSON，全部套用或已套用時結束碼 0，有跳過時 2
- [x] 3.7 `--artifact-page <資料夾>`：由 `reviewer.html` 產生 `index.html`（在 `reviewer.js` 前插入 `reviewer-artifact.js`、`<body>` 加 `mdr-artifact`，不刪任何元素），複製其餘頁面檔與 `locales/`，產生 `locales/_index.json`，把套件版本寫進 `reviewer-artifact.js`；不含 `vendor/`
- [x] 3.8 `usage()` 說明新選項；`--hook` 印出的文字加上 Artifact 模式的說明
- [x] 3.9 測試：
  - 推送包：沒有審閱紀錄檔、有既有註解、壞檔、大小寫不同的路徑得到相同 `docId`、推送包的指紋跟伺服器算的相同
  - 匯入：一般情況、沒有修改時不碰檔案、匯入兩次、抄錯一個字、文件代號不符、推送後別處改過（衝突）、`--take`、壞檔（含 `--take`）、未知欄位保留、`review` 保留、`review` 標記與取消、其它意見清空、重複 id
  - `--artifact-pull` 與 `--artifact-use` 的輸出與檔案內容

## 4. 審閱器的資料來源介面（reviewer.js）

- [x] 4.1 把 `reviewer.js` 的 8 處 `fetch` 收進 `api.get(path, params)`／`api.post(path, body)`；HTTP 版送出的請求、處理的回應與現在完全一樣；有 `window.MDRApi` 時改用它
- [x] 4.2 流程圖套件網址與第一份要開的文件改由 `api` 提供（取代直接寫死的 `"/vendor/mermaid.min.js"` 與讀 `?file=`）
- [x] 4.3 加靜態檢查進 `npm test`：HTTP 版 `api` 以外的程式碼不得出現 `fetch(` 與 `"/api/`
- [x] 4.4 `reviewer.css` 加 `.mdr-artifact` 的隱藏規則：檔案瀏覽按鈕、路徑列、收藏、過往紀錄、全域文件、移出待審按鈕
- [x] 4.5 本機模式回歸（無頭瀏覽器）：開檔、加註、改分類、解決、其它意見、標記完成（含有待辦時的確認）、409 衝突提示、磁碟已改提示、語系切換、流程圖

## 5. Artifact 頁面（reviewer-artifact.js）

- [x] 5.1 取得資料庫與附件；資料庫還沒好或不能用時，顯示 Artifact 專用的提示；訂閱 `docs` 底下的文件清單
- [x] 5.2 模擬 `/api/file`：讀推送包（`format` 不是 1 時請使用者更新推送端，不顯示文件）、快照疊上修改、回傳合成版本；沒選文件時開最近推送的那份
- [x] 5.3 模擬 `/api/sidebar`（待審＝推送的文件、第二行主機、提示顯示真實路徑、`current` 帶最新指紋與合成版本）、`/api/locale`／`/api/locales`（讀檔、換掉待審的標題），`/api/favorite`、`/api/dequeue`、`/api/browse` 回 `{ok:true}`
- [x] 5.4 模擬 `/api/save`：跟自己的基準比對，寫新增、刪除、改過的註解（不算 `line`、`context`）與其它意見；每筆算 `from`、`sum`、`fieldSums`，同一項再改時 `from` 保留第一次的值；`base` 不符回 409 `conflict`
- [x] 5.5 模擬 `/api/review`：推送包指紋跟文件紀錄最新指紋不同時回 409 `stale`；標記與取消都寫成 `review` 修改
- [x] 5.6 外部變更：記住自己寫過的 `sum`，訂閱到別處的修改時合成版本加一；文件紀錄的指紋變了時，`/api/sidebar` 回新的指紋
- [x] 5.7 顯示尚未匯入的修改數；拿到新推送包的確定資料（不是快取）後，刪掉已經包含在快照裡的修改
- [x] 5.8 移除文件：確認時說明尚未匯入的數量，確認後刪修改、附件（`asset` 與 `oldAssets`）、文件紀錄
- [x] 5.9 版本提示：推送包的 `cliVersion` 依語意化版本比頁面新時，顯示請 AI 更新頁面的提示
- [x] 5.10 流程圖從固定版本、附 integrity 的 CDN 網址載入，載不到時顯示原始碼
- [x] 5.11 依 1.7 的結果處理被擋的功能（例如 `confirm` 被擋就換成頁面內的確認元件，兩種模式共用）
- [x] 5.12 新字串加進 `locales/en.json` 與 `locales/zh-Hant.json`，兩份的鍵一致

## 6. 端到端驗證（實際的 Artifact）

- [x] 6.1 照 skill 的步驟第一次設定：產生頁面、整份讀過、發佈成「MD Reviewer」、宣告能力、`--artifact-use`
- [ ] 6.2 第二台電腦設定時找到既有的 Artifact 並記錄，不另外發佈
- [x] 6.3 遠端電腦推一份有既有註解的文件：主力電腦看得到既有註解，資料庫裡沒有任何修改
- [x] 6.4 在頁面加註（含跨段選取與流程圖）、改分類、解決、寫其它意見、標記完成；遠端 `--artifact-pull` 加 `--artifact-import` 後結束碼 0，本機審閱器開得起來、內容一致
- [x] 6.5 修改文件後重推：重新定位不產生修改；已匯入的修改被清掉，尚未匯入數為 0
- [x] 6.6 衝突：推送後在遠端用本機審閱器改同一則註解，匯入回報衝突且不套用；使用者選 Artifact 版後 `--take` 套用成功
- [x] 6.7 兩個視窗：B 改、A 再存被拒並提示重新載入；AI 推新版時頁面提示文件已改
  - 2026-12-12：AI 推新版時兩個視窗都有提示。別處寫入的部分第一輪沒看到提示，重測時發現看的分頁是本機審閱器（`127.0.0.1`），它不讀 Artifact 的資料庫。改在 desktop app 的 Artifact 面板重測：從外面寫進一筆修改後幾秒內出現「註解已在別處更新」，接著按「標記解決」顯示「⚠ 未儲存」，資料庫裡沒有那筆修改。一般瀏覽器收到別處寫入時標成確認過的資料（`fromCache` 為 false），但會延遲幾秒才送到。
- [x] 6.8 移除文件後重推；在 desktop app 窗格與一般瀏覽器各走一次 6.4
  - 2026-12-12：按「🗑 移除」時確認框寫明 1 筆修改尚未匯入；確認後文件紀錄、修改與推送包都刪掉（附件 0 個）。重推後建立新紀錄，頁面看得到既有註解、沒有修改。在 Artifact 面板與一般瀏覽器各加一則註解，加註時審閱完成標記照審閱器原本的規則自動取消；讀回匯入結束碼 0，三筆都套用，本機審閱器打開後兩則註解都定位得到，其它意見還在。
- [x] 6.9 載不到 claude-artifacts 工具的終端機 session 收到 `"mode": "artifact"` 時，提示需要 desktop app session，不開瀏覽器
  - 2026-12-12：claude-config PR 130 合併、apply 後，用 `claude -p`（CLI 2.1.325）送審 e2e 文件。CLI 回 `"mode": "artifact"`，session 用一次 ToolSearch 找不到 claude-artifacts 工具，停在上傳之前：沒開瀏覽器、沒寫資料庫，向使用者說明停下的原因。它另外指出這個 session 有內建的 `Artifact` 工具，名稱與參數不同，skill 認不出來；使用者決定另開後續變更處理（design 的 Non-Goals）。

## 7. 文件與發佈

- [x] 7.1 新增 `docs/adr/0005-…`：遠端 session 的審閱經 claude.ai Artifact（跟 ADR-0001、0002 的關係、否決的做法）
- [x] 7.2 `GLOSSARY.md` 加術語：推送包、文件代號、修改紀錄、版本檢查碼、Artifact 審閱頁
- [x] 7.3 `README.md`、`README.zh-Hant.md`：Artifact 模式的用途、設定、資料會存到 claude.ai、讀回與衝突處理、給 AI 的指示片段
- [x] 7.4 規格書：新增 `docs/spec-book/plain/artifact-review.md`；修正 `overview.md` 與 `README.md` 裡「沒有資料庫」的說法
  - 歸檔這個變更時，把 `artifact-review` 加進 `docs/spec-book/book.yaml`（模組「在遠端 session 審閱」），再跑規格書產生器的 `lock`。產生器只讀 `openspec/specs/`，歸檔前列進去會被擋下。
- [x] 7.5 `package.json` 的 `files` 加 `sidecar.cjs`、`reviewer-artifact.js`；版本升到 0.9.0；`CHANGELOG.md`
- [x] 7.6 `claude-config` repo 的 `skills/md-reviewer/SKILL.md` 補推送、讀回與兩階段規則，走它自己的分支與 PR（EddieSu/claude-config PR 130，待合併）
- [x] 7.7 `openspec validate --strict` 通過、`npm test` 通過、`npm pack` 內容符合 `packaging-distribution`

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-12
