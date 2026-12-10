---
capability: annotation-revision-diff
code: DIFF
title: 文件改版後的註解比對
layer: user
summary: 文件改過之後，註解跟著段落走，卡片顯示原文改了什麼。
---

### DIFF-01｜Accurate block source ranges
title: 每個段落記下正確的原始行號
layer: pro

文件畫面上的每個段落都記下它在原始檔案裡從第幾行到第幾行；清單項目只算它自己和接續的行，不含底下的子項目。同一行在網頁註解語法後面還接著文字時，也不會讓後面段落的行號跟著偏移。

### DIFF-02｜Annotation stores its block context
title: 註解記下當時的原段落快照

建立註解時，系統會記下選取處那一段的 Markdown 原文，以及前一段與後一段的第一行，這就是原段落快照；在文件開頭或結尾時，沒有的那一邊留空。原文是空的不記，快照建立之後也不再更新。

### DIFF-03｜Annotations are matched to the current document on open
title: 開檔時替每則註解找出現在對應的段落

開啟文件時，系統會用原段落快照替每則註解判斷：段落沒變、內容改過，或已經不見了。沒變或改過的註解，行號會移到現在對應的那一段，所以段落往下搬了也照樣找得到；只差空白或清單重新編號都算沒變。原本夾在前後兩段中間的段落，如果前後兩段現在緊鄰，就判定已刪除；太短的段落不會憑相似度對到文件裡無關的地方。

### DIFF-04｜Older annotations are handled conservatively
title: 沒有原段落快照的舊註解保守處理

0.6.0 以前建立的註解沒有原段落快照，系統改用引用的文字找它所在的段落，優先找它記下的那一行，再找最近的。哪裡都找不到引用的文字時，卡片會標「原文可能已修改（舊版註解無法比對）」，「定位」仍然可以用。只有引用文字夠長、而且只出現在一個段落時，系統才替它補上快照。

### DIFF-05｜Opening a document never writes the sidecar
title: 只開檔不會改寫審閱紀錄檔
layer: pro

開檔時的比對不會寫入審閱紀錄檔，打開再關掉、沒改任何註解時，審閱紀錄檔一個位元組都不會變。修正後的行號與補上的快照，要等使用者下一次修改註解時才一起存進去。

### DIFF-06｜Old/new difference in the annotation card
title: 卡片顯示原文改了什麼

內容改過的註解，卡片上會標「✎ 原文已修改」，並以字為單位列出新舊差異：刪掉的字劃線、新增的字上底色，只差空白的地方不算。中文以每一個字為單位比對。已解決的註解把差異收在「顯示差異」裡；引用的文字仍在新段落裡時，卡片也會註明。

### DIFF-07｜Gone annotations are shown honestly
title: 段落已刪除的註解照實顯示

段落已經刪除或改到認不出來的註解，文章裡不再標螢光，卡片隱藏「定位」，行號顯示成「原 L」加原本的行號，並列出舊的段落文字，標明「原段落已刪除或大幅改寫」。

### DIFF-08｜Copy for Claude carries the match state
title: 「複製給 Claude」註明比對狀態

「複製給 Claude」的文字用每則註解目前的行號。原文已修改、原段落已移除，以及舊版註解無法確認的，各在那一則後面加上對應的註明。

### DIFF-09｜Notice when the open document changes on disk
title: 文件在磁碟上被改了會提示

文件開著時，如果磁碟上的文件或它的審閱紀錄檔被別的程式改了（例如 AI 剛改寫完），頁面會在下一次清單更新時（幾秒內）顯示提示與重新載入按鈕，但不會自己重新載入。頁面自己的存檔不會觸發這個提示。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
