# claudecode-md-reviewer 詞彙表

這份詞彙表記 md-reviewer（npm 套件 `claudecode-md-reviewer`）自己的術語。畫面上的中文用詞取自 `locales/zh-Hant.json`，欄位與函式名稱取自 `README.md` 的「Annotation file format」與程式。括號裡是程式或檔案格式裡對應的識別字。

## 審閱紀錄檔與註解

**審閱紀錄檔**（`.review.json`）：
存在文件旁邊、跟文件同名的 JSON 檔，例如 `design.md` 對應 `design.review.json`，裡面有註解、其它意見與審閱完成紀錄。它跟著文件走，經 git 或同步資料夾到別台電腦也還在。dev-dash 讀的就是這份檔，用詞相同。畫面的錯誤訊息裡有時寫作「註解檔」。
_Avoid_: sidecar、審閱檔

**註解**（`annotations`）：
審閱者選取文章裡的一段文字後加上的一則意見，帶行號（`line`）、引用的原文（`quote`）、意見文字（`comment`）、分類（`kind`）與狀態（`status`）。
_Avoid_: 批註、評論

**分類**（`kind`）：
每則註解告訴作者該怎麼處理的種類，共八種：見說明（`see-comment`，預設）、同意（`agree`）、請展開解釋（`explain-more`）、提出不同的方式供選擇（`offer-alternatives`）、刪除這些字（`delete-text`）、第一性原理重新評估（`rethink-first-principles`）、不反向列舉（`state-positively`）、此功能取消（`drop-feature`）。0.7.0 以前的註解沒有分類，一律當成「見說明」。各類的處理方式只在 `locales/` 的 `kind.*.how` 寫一份。跟 po-followup、Thunderbird 的「分類」只是碰巧同名。

**同意**（`agree`）：
審閱者認同這段、作者不必處理的分類。它不算待辦：不計入未解決的數字、標記審閱完成時不提醒，加上它也不會取消審閱完成紀錄。

**未解決**（`open`）、**已解決**（`resolved`）：
註解的兩種狀態。作者處理完後，由使用者在卡片上標記解決，或重開。

**其它意見**（`generalComment`）：
文章下方的一個文字框，寫給整份文件、不對應特定段落的意見，0.8.0 起有。它沒有解決狀態，處理完就清空；在已標記完成的文件寫入其它意見，會取消審閱完成紀錄。

**原段落快照**（`context`）：
註解建立時記下的那一段 Markdown 原文，加上前後兩段的第一行，0.6.0 起有。之後文件改了，就拿它跟現在的段落比，在卡片上顯示「原文已修改」或「原段落已刪除或大幅改寫」。建立後不再更新。

**重新定位**（`reanchor`）：
文件改過之後，替每則註解找出它現在對應哪一段的比對程序，寫在 `reviewer-diff.js`，瀏覽器與伺服器共用，`npm test` 檢查它。

## 審閱狀態

**審閱完成紀錄**（`review`）：
使用者按「標記審閱完成」時寫進審閱紀錄檔的紀錄，含時間與當時文件內容的指紋。顯示的狀態不另外存，每次算：沒有紀錄是未審閱，指紋相同是審閱完成，不同是完成後已修改（清單上標「需重審」）。只有使用者能寫這個欄位，作者與 AI 都不寫。

**指紋**（`hashOf`）：
文件內容正規化後的 SHA-256。正規化（`normText`）會去掉開頭的 BOM、把換行統一成 LF、去掉每行行尾的空白，所以 Windows 與 macOS 取出的同一份文件指紋相同。dev-dash 用同一套算法。

## 使用介面

**本次待審**（`queue`）：
這次伺服器啟動以來，由指令或 AI 推來要審閱的文件清單。伺服器重啟就清空。
_Avoid_: 佇列、待辦清單

**收藏**（`favorites`）：
在任何一列點星號加入的書籤，存在這台電腦的 `~/.md-reviewer/favorites.json`，不跨電腦。

**過往紀錄**（`history`）：
開過的文件，新的在前，最多 50 筆，存在 `~/.md-reviewer/history.json`。

**全域文件**（`pins`）：
使用者在 `~/.md-reviewer/pins.json` 設定、一直要一鍵打開的文件或資料夾。沒有這個檔時用套件內附、內容是空的 `pins.example.json`。
_Avoid_: 釘選清單

**複製給 Claude**：
標題列的按鈕，把未解決的註解、各分類的處理方式與其它意見複製成純文字，讓使用者貼回 AI 對話。

**本機伺服器**（`server.cjs`）：
指令需要時才在背景啟動的 Node HTTP 伺服器，只聽 `127.0.0.1:8771`，API 要帶每次啟動時產生的權杖，閒置 30 分鐘自動結束。它負責讀寫文件與審閱紀錄檔。

## Artifact 模式（0.9.0 起）

**Artifact 模式**（`reviewIn: "artifact"`）：
一台電腦在 `~/.md-reviewer/config.json` 寫了 `"reviewIn": "artifact"` 之後的審閱方式：推送文件時不開瀏覽器，改由 AI 把文件上傳到 claude.ai 的 Artifact 審閱頁。給透過 Claude 桌面 App 遠端控制操作的電腦用。沒有這個設定的電腦叫本機模式。
_Avoid_: 遠端模式、雲端模式

**Artifact 審閱頁**：
使用者自己名下、標題為「MD Reviewer」的 Artifact，由 `md-reviewer --artifact-page` 產生的檔案發佈而成。它跟本機審閱器是同一套頁面，只把送請求的那一層換成 `reviewer-artifact.js`。所有電腦共用同一個審閱頁。
_Avoid_: 線上審閱器

**推送包**（bundle）：
Artifact 模式推送文件時產生的一個 JSON 檔：文件全文、推送當下審閱紀錄檔的內容、文件指紋與 md-reviewer 版本。AI 用 `upload_asset` 把它當附件上傳，內容不經過模型。

**文件代號**（`docId`）：
一份文件在 Artifact 審閱頁裡的識別碼，由電腦名稱與文件的絕對路徑算出。同一台電腦的同一份文件，每次推送都用同一個代號。

**文件紀錄**（`docs/<docId>`）：
Artifact 資料庫裡記一份文件的那一筆資料：檔名、路徑、電腦名稱、指紋、推送時間與推送包的附件代號。只由 AI 寫入，頁面只讀。

**修改紀錄**（changes）：
使用者在 Artifact 審閱頁上做的修改，每則註解、其它意見與審閱完成紀錄各一筆，存在文件紀錄底下。它只是在等 AI 匯入；匯入後下一次推送時，頁面會刪掉已經進了審閱紀錄檔的修改。標題列顯示的「待匯入」就是它的筆數。
_Avoid_: 變更、同步資料

**檢查碼**（`sum`、`fieldSums`）、**起始檢查碼**（`from`）：
每筆修改紀錄帶的 SHA-256 值。`sum` 是整筆內容的檢查碼，`fieldSums` 是各欄位的檢查碼，匯入時用來指出 AI 抄錯了哪個欄位；檢查碼也包含文件代號，抄錯文件也抓得到。`from` 是頁面開始修改時那一項在推送包裡的檢查碼，匯入時拿它跟審閱紀錄檔比，判斷推送之後檔案裡的那一項有沒有被改過（有就是衝突）。檢查碼只防抄錯，不防偽造。匯出檔裡對不上叫**抄寫錯誤**；讀回資料夾裡對不上叫**完整性錯誤**，因為那些檔案沒經過抄寫，對不上代表存著的資料本身壞了，AI 不改檔、重新讀回。

**匯出檔**：
桌面 App 的 session 讀回時，AI 把讀到的修改紀錄照抄寫成的 JSON 檔，交給 `md-reviewer --artifact-import` 跟審閱紀錄檔比對後寫回。終端機 session 不用匯出檔，改用讀回資料夾。

**讀回資料夾**（pull folder）：
終端機 session 讀回時用的資料夾，是系統暫存資料夾下 `md-reviewer-artifact/<docId>.pull`。`md-reviewer --artifact-pull` 每次都清空重建它、放一個標記檔；內建的 `Artifact` 工具用 `out_dir` 把每筆修改紀錄原樣存進去，`md-reviewer --artifact-import` 帶著 `--expect <檔案數>` 直接讀，不經 AI 抄寫。
_Avoid_: 下載資料夾、暫存區

**合成版本號**（`artifact-<n>`）：
Artifact 審閱頁在本機伺服器的 `updatedAt` 位置填的版本號。審閱頁用它沿用本機審閱器「別處改過就請你重新載入」的流程；它不寫進審閱紀錄檔。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-12
