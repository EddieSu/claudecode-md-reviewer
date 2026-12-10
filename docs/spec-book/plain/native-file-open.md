---
capability: native-file-open
code: OPEN
title: 內建檔案瀏覽器
layer: user
summary: 在審閱器裡瀏覽資料夾、點選 Markdown 文件開啟，不必手打路徑。
---

### OPEN-01｜Open a markdown file via an in-app file browser
title: 用內建檔案瀏覽器挑選文件

路徑輸入框旁邊有一個「…」按鈕，按下去會開啟內建的檔案瀏覽視窗，可以逐層進入資料夾，點一份 Markdown 文件就會載入它。載入後完整路徑會出現在路徑輸入框、文件內容顯示出來，視窗自動關閉。按關閉、點視窗外面或按 Esc 關掉視窗時，不會載入任何文件。

### OPEN-02｜Cross-platform directory listing
title: 各作業系統都能瀏覽資料夾

檔案瀏覽視窗在任何作業系統上都列出目前資料夾正下方的子資料夾與 Markdown 文件。在 Windows 上往上走到最上層時，會列出可用的磁碟機。某個資料夾讀不到時，視窗會顯示錯誤訊息，不會沒有任何反應。

### OPEN-03｜Browse requires a valid token
title: 瀏覽資料夾要帶通行碼
layer: pro

列出資料夾內容的要求必須帶這次啟動伺服器時產生的通行碼，沒帶或帶錯一律拒絕，不回傳任何內容。這樣同一台電腦上的其他網頁無法偷看你的資料夾。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
