---
capability: ui-i18n
code: I18N
title: 介面語言
layer: user
summary: 介面內建英文與繁體中文，丟一個語言檔就能新增語言。
---

### I18N-01｜All user-facing strings are localized
title: 介面上的文字全部跟著語言切換

介面上所有給使用者看的文字，包括按鈕、輸入框的提示、標題、分區名稱與各種訊息，一律從語言檔取得，不寫死在程式裡，所以整個介面都會以目前選的語言顯示。

### I18N-02｜Ship Traditional Chinese and English
title: 內建繁體中文與英文

套件至少內建繁體中文與英文兩種語言，兩者的項目完全相同、都翻譯完整。還沒新增任何自訂語言時，語言選單就提供這兩種。

### I18N-03｜Language selector with persistence and auto-detect
title: 語言選單、記住選擇與自動判斷

工具列有語言選單。打開審閱器時，先用使用者上次選的語言；沒選過就挑最接近瀏覽器語言的那一種；都對不上就用英文。使用者手動選的語言會記住，下次打開不必再選。

### I18N-04｜Users can add a language by dropping in one file
title: 放一個語言檔就能新增語言

使用者把一個語言檔放進使用者目錄底下的語言資料夾，重新整理後語言選單就會自動列出它，不必改安裝的檔案。自訂語言檔跟內建語言同一個代碼時，以自訂的為準。語言代碼會先檢查格式，不能被拿來讀取資料夾以外的檔案。

### I18N-05｜Missing keys fall back safely
title: 翻譯不完整時退回英文

目前語言缺了某些文字時，那幾處改用英文顯示，英文也沒有就顯示原始的項目名稱，其餘照常用選的語言，不會出錯。所以翻譯一半的語言檔也能用。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
