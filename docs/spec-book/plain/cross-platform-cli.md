---
capability: cross-platform-cli
code: CLI
title: 啟動指令
layer: user
summary: 同一個指令在各作業系統都能啟動伺服器、送出文件並開瀏覽器。
---

### CLI-01｜CLI ensures the local server is running
title: 指令會確保本機伺服器在執行

沒有設定成在 Artifact 審閱的電腦執行指令時，系統先確認本機伺服器是否已經在執行：已經在執行就直接沿用，不另外再啟動一個；還沒有就在背景啟動一個，等它能回應之後才繼續，等太久會清楚地顯示逾時錯誤。設定成在 Artifact 審閱的電腦，不啟動也不連線本機伺服器、不開瀏覽器，帶文件路徑時改成產生推送包（見「在 Artifact 上審閱」）。設定檔存在卻讀不懂時，指令會指出是哪個檔、錯在哪裡並以失敗結束，不啟動伺服器，也不產生推送包。

### CLI-02｜CLI enqueues the target file
title: 指令把文件送進「本次待審」

指令後面帶一份 Markdown 文件的路徑時，系統會把這份文件的完整路徑放進審閱器的「本次待審」清單；設定成在 Artifact 審閱的電腦只檢查路徑，不送進清單。路徑不存在，或不是 Markdown 檔，不論哪種設定，指令都會顯示清楚的錯誤並以失敗結束，不會送出任何文件，也不產生推送包。

### CLI-03｜Cross-platform browser launch with fallback
title: 依作業系統開啟瀏覽器，開不了就印出網址

系統依作業系統用對應的方式開啟預設瀏覽器，網址裡帶著這次啟動的通行碼。在沒有瀏覽器可開的環境（例如沒有畫面的主機、遠端連線或 WSL），系統改把完整網址印出來讓使用者自己開，指令仍算成功結束。

### CLI-04｜Push semantics preserve a single review tab
title: 已開著審閱器時不再多開分頁

伺服器原本就在執行時，指令只把文件送進「本次待審」，不會再開新的瀏覽器分頁，已經開著的分頁會在定時更新時自動出現這份文件。只有這次指令剛啟動伺服器，或沒有指定文件、只想打開審閱器時，才會開一個新分頁。設定成在 Artifact 審閱的電腦一律不開瀏覽器；不帶文件執行時，只印出 Artifact 的網址（還沒設定好時說明尚未設定）後成功結束。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-11
