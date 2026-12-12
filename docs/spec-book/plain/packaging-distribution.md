---
capability: packaging-distribution
code: PKG
title: 用 npm 安裝與發布
layer: user
summary: 用 npm 安裝或免安裝直接執行，套件只帶必要的檔案、不依賴其他套件。
---

### PKG-01｜Installable as an npm package
title: 用 npm 安裝或直接執行

這個工具以 npm 套件的形式發布，不必手動複製任何檔案。可以不安裝、用 npx 直接執行一次，也可以全域安裝後用 md-reviewer 指令執行，兩種方式的行為完全相同。執行時會在需要時啟動本機伺服器，並開啟瀏覽器載入指定的文件；設定成在 Artifact 審閱的電腦例外，見「在 Artifact 上審閱」。

### PKG-02｜Package ships only necessary files
title: 套件只帶必要的檔案
layer: pro

發布出去的套件只包含伺服器、讀寫審閱紀錄檔的共用模組、網頁畫面、Artifact 審閱頁的資料存取部分、指令、內建的全域文件範例、說明文件與授權檔。使用者自己的設定、紀錄、個人的全域文件清單與實驗用的程式不會被包進套件。

### PKG-03｜Declared runtime contract
title: 需要 Node.js 18 以上，不依賴其他套件

這個工具需要 Node.js 18 以上的版本；在較舊的 Node.js 上安裝時，npm 會發出版本不符的警告。執行時只用 Node.js 內建的功能，不需要再安裝任何第三方套件。

### PKG-04｜Versioning and changelog
title: 版本號與版本紀錄
layer: pro

版本號依語意化版本規則編排，從 0.1.0 開始。每一版都要在版本紀錄寫一節，版本紀錄最上面那一版要跟套件宣告的版本號一致。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-11
