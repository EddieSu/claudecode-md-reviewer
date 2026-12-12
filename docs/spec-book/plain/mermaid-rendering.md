---
capability: mermaid-rendering
code: MMD
title: Mermaid 流程圖
layer: user
summary: 文件裡的 Mermaid 區塊畫成圖，離線也能顯示，畫不出來就顯示原始碼。
---

### MMD-01｜Render mermaid code blocks as diagrams
title: Mermaid 區塊畫成圖

文件裡標記為 Mermaid 的程式碼區塊，在審閱器裡會畫成圖，而不是顯示原始的文字。

### MMD-02｜Mermaid library is vendored and offline
title: 本機審閱器畫圖不連網路

本機審閱器畫圖用的程式庫隨套件附在本機，由本機伺服器提供，不向網路上的任何地方下載，所以離線時也能畫圖。Artifact 審閱頁帶不了這個檔，改從一個固定的網址下載同一個版本，並用雜湊值確認內容沒被改過；下載不了時，每個 Mermaid 區塊都改顯示原始碼，文件的其他部分照常顯示。兩種情況下，文件裡沒有任何 Mermaid 區塊時，畫圖的程式庫都不會被啟用。

### MMD-03｜Invalid diagrams fall back to code
title: 圖畫不出來時顯示原始碼

某個 Mermaid 區塊的語法有錯、畫不出來時，那個區塊改成顯示原始碼，文件的其他部分照常顯示，整頁不會因此壞掉。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-11
