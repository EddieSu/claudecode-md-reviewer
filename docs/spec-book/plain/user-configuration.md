---
capability: user-configuration
code: CFG
title: 全域文件與個人資料的存放
layer: user
summary: 全域文件清單與過往紀錄放在使用者目錄，不寫進套件的安裝位置。
---

### CFG-01｜Pins resolved from user-writable config with bundled fallback
title: 全域文件先讀使用者自己的設定

左側「全域文件」的清單先讀使用者目錄裡的個人設定檔；這個檔不存在時，改用套件內建的範例檔，不會出錯。套件的安裝位置不需要能寫入。

### CFG-02｜Bundled example ships with no personal pins
title: 內建範例沒有任何預設文件

套件內建的範例檔只有說明文字，文件清單是空的。所以剛安裝、還沒設定時，「全域文件」這一區是空的，不會出現任何人的私人路徑。

### CFG-03｜Home-directory expansion in pin paths
title: 全域文件的路徑可以用 ~ 代表家目錄

全域文件清單裡的每一筆可以用 ~ 開頭，代表目前使用者的家目錄。每一筆可以是單一份 Markdown 文件，也可以是一個資料夾；資料夾只列出正下方那一層的 Markdown 文件，不往下層找。

### CFG-04｜User data lives in the user home directory
title: 個人資料存在使用者目錄

過往紀錄、個人的全域文件設定，以及這台電腦在哪裡審閱的設定，一律存在使用者目錄底下的專用資料夾，不存在套件的安裝位置。所以重新啟動伺服器之後，之前開過的文件仍會出現在「過往紀錄」。指令只在記下要用哪個 Artifact 時寫這個設定檔，而且只改這一項，其他設定原樣保留。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-11
