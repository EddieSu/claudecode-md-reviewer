# ADR-0006: 終端機 session 經內建的 Artifact 工具推送與讀回

ADR-0005 設計 Artifact 模式時，以為只有 Claude 桌面 App 的 session 有工具能操作 Artifact（claude-artifacts 工具），終端機啟動的 Claude Code 用不了。2026-12-12 驗證時發現，終端機 session 有一個內建的 `Artifact` 工具：它用 `action` 參數切換操作，能上傳附件（`upload_asset`）、讀寫 Artifact 的資料庫（`read_db`、`write_db`），只是名稱與參數跟 claude-artifacts 工具不同。所以 0.9.0 改成兩條路線：CLI 印給 AI 的 `next` 同時寫兩種做法，AI 看自己 session 的工具清單選，有 claude-artifacts 工具走原本的路（路線 A），只有內建工具走新的路（路線 B），兩組都沒有才停下、不開瀏覽器。路線 B 的讀回不經抄寫：內建工具讀資料庫時可以加 `out_dir`，把每筆修改原樣存成檔案，存在 `--artifact-pull` 準備好的讀回資料夾裡，`--artifact-import` 直接讀這個資料夾。少了抄寫，就少了「AI 親眼看到讀出幾筆」這一層，所以讀回資料夾放一個標記檔，匯入時必須帶 `--expect <檔案數>`，檔案數對不上或資料夾不是 pull 為這份文件建的就整批拒絕，不會把「沒讀到」當成「沒有修改」；檢查碼對不上時，代表存著的資料本身壞了，回報成完整性錯誤，AI 不改檔、重新讀回。內建工具的寫入沒有版本條件（沒有 `ifVersion`），所以路線 B 寫文件紀錄前先比推送時間，寫完再讀一次，確認紀錄指向自己剛上傳的推送包，不符就請使用者重推；寫入失敗時，只有錯誤寫明找不到紀錄才重建紀錄，而且保留舊推送包的清單。內建工具確認不了 Artifact 是否只有本人能讀寫，所以初次設定仍只在桌面 App 的 session 做。代價是：路線 B 仍有很小的空窗，兩次推送剛好交錯時可能留下頁面刪不掉的推送包；內建工具跟著 Claude Code 改版，名稱或參數變了就要改 `next` 與 skill；終端機 session 每次寫入可能都要使用者核准。

**推翻的決定**：ADR-0005 的「終端機啟動的 session 沒有這組工具，用不了」與「讀回要經過模型抄寫」兩處。

**否決的做法**：
- 只寫一種做法，讓 AI 自己對應到另一組工具。兩組的名稱與參數差很多（`db_write` 對 `write_db`、`slug` 對 `url`、`ifVersion` 沒有對應），讓 AI 猜容易出錯。
- CLI 加參數，讓 AI 說明自己有哪組工具。多一個要記的參數；AI 看工具清單就知道。
- 先試著呼叫 claude-artifacts，失敗再換。失敗不一定是沒有工具，會誤走另一條路。
- 讀回時讓 AI 用工具預設的位置（它自己的 scratchpad）。同一個 session 讀兩次時，前一次的檔案還在，已清掉的修改會混進來。
- 讀回資料夾的子資料夾不存在就當成沒有修改。讀回沒讀到會被當成「沒有審閱意見」，這一輪就被跳過了。
- 檢查碼對不上時讓 AI 修正檔案。檔案是工具原樣存的，讓 AI 改等於把來路不明的資料改成合格。
- 寫入失敗一律改用 `set` 重建紀錄。網路錯誤或使用者拒絕也會失敗，舊推送包的清單會被清空，那些推送包之後刪不掉。
- 讓終端機 session 用內建工具自己做初次設定。內建工具讀不到宣告，確認不了只有本人能讀寫，也可能挑到別人分享的同名 Artifact。

**來源**：`openspec/changes/artifact-builtin-tool/design.md` 決策 1～9 與 Risks；README「Reviewing documents from a remote session (Artifact mode)」

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-12
