# 規格書來源檔（docs/spec-book/）

這個資料夾放本系統規格書的來源檔，由 dev-knowledge 的產生器依版本編成規格書。寫法、檢查指令與發版前要做的事，一律照全域標準 `~/.claude/docs/spec-book-standard.md`，起草與檢查用 `spec-book` skill；這份只記本 repo 特有的事。

## 這是公開的 repo

任何人都看得到這個資料夾的內容：不寫內網位址、主機名稱、公司內部網域、內部檔案路徑與員工姓名。

## 白話規則

本 repo 的規格是英文，需求名稱也是英文：白話規則的小節標題照抄英文的需求名稱，每個小節都另外寫一個中文的白話標題（`title:`）。

## 概要檔

事實的來源除了規格、決策紀錄與 CHANGELOG，還有 `README.md` 與 `RELEASING.md`。

## 沒有資料庫

這個系統自己沒有資料庫：註解存在每份文件旁邊的審閱紀錄檔，個人資料存在使用者目錄的 `.md-reviewer` 資料夾，都是一般的檔案。0.9.0 起的 Artifact 模式會把推送的文件副本與還沒匯入的修改暫存在使用者自己的 claude.ai Artifact 裡；那是 claude.ai 提供的文件式資料庫，沒有可以用 tbls 讀的資料表，資料的樣子寫在 `overview.md` 的「資料」一章。所以 `book.yaml` 寫了 `database: none`。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-17
