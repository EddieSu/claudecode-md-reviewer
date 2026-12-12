# ADR-0005: 遠端 session 的審閱改在 claude.ai 的 Artifact 頁面上做
Status: partly superseded by ADR-0006（只有「終端機啟動的 session 沒有這組工具，用不了」與「讀回要經過模型抄寫」兩處；其餘仍有效）

使用者用 Claude 桌面 App 的遠端控制操作另一台電腦時，那台電腦上的 AI 推出文件，審閱器的瀏覽器會開在遠端那台，使用者看不到。0.9.0（2026-12）加上「Artifact 模式」：每台電腦在 `~/.md-reviewer/config.json` 寫 `"reviewIn": "artifact"` 明確開啟，之後 `md-reviewer "<路徑>"` 不啟動伺服器、不開瀏覽器，改成產生一份推送包（文件全文加上推送當下的審閱紀錄檔內容），印一行 JSON，用 `next` 告訴 AI 用 claude-artifacts 工具把推送包上傳到使用者自己的一個 Artifact、寫入文件紀錄。使用者在自己的電腦上開這個 Artifact 頁面審閱；頁面跟本機審閱器是同一套 `reviewer.html` 與 `reviewer.js`，只把最底層的「送請求」換成 `reviewer-artifact.js`，由它從 Artifact 的資料庫與附件回應同樣的請求。頁面只把「在 Artifact 上做的修改」一筆一筆記進資料庫，畫面是推送包疊上這些修改。使用者說「依審閱續做」時，AI 先執行 `--artifact-pull`，照它的指示讀出修改、寫成匯出檔，再由 `--artifact-import` 跟現在的審閱紀錄檔逐筆三方比對後寫回；每筆修改帶檢查碼，抓得到 AI 抄錯字或抄錯文件。這是 md-reviewer 第一次把文件內容與審閱意見送出使用者的電腦，所以只在使用者自己開啟的電腦上發生，Artifact 只有本人能讀寫。跟 ADR-0001 的關係：本機模式完全不變，ADR-0001 仍然成立；Artifact 模式仍然零執行期依賴，但多了對 claude.ai 與桌面 App 工具的依賴，終端機啟動的 session 沒有這組工具，用不了。跟 ADR-0002 的關係：審閱紀錄檔仍是唯一的正式紀錄，跟著文件走；Artifact 只暫存審閱期間的修改，匯入後就回到審閱紀錄檔，頁面看到下一次推送時會刪掉已經匯入的修改。代價是：附件沒有權限規則，只靠代號不公開來保護；兩個視窗同一刻存檔時，後存的會蓋掉先存的；讀回要經過模型抄寫，註解多時有一定的 token 成本；使用者名下任何一個 AI session 都能寫這個資料庫，檢查碼不防偽造，所以 AI 匯入後只能依註解改被審閱的文件，其他要求一律先問使用者。

**否決的做法**：
- 做成桌面 App 的外掛窗格。實測窗格裡的文字元件都不能用滑鼠選字，做不了審閱器。
- 用 SSH 轉接埠，在主力電腦開遠端的本機伺服器。遠端電腦不一定開 SSH 伺服器，而且桌面 App 的 SSH session 沒有內建瀏覽器。
- 另寫一個精簡的獨立頁面。功能會跟本機審閱器分岔，兩邊都得各自維護；改成由 `reviewer.html` 產生頁面、只換送請求的那一層。
- 用 `db_write` 把文件全文寫進資料庫。全文要經過模型，耗 token、也可能被改到字；改成推送包當附件上傳，內容不經過模型。
- 把整份審閱紀錄檔帶進資料庫，再用同步點防止覆蓋。審查時發現這會把「資料庫裡沒有」當成「使用者刪掉了」而丟資料；改成只記修改、匯入時逐筆比對。

**來源**：`openspec/changes/artifact-review/design.md` 決策 1～12 與 Risks；README「Reviewing documents from a remote session (Artifact mode)」

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-12
