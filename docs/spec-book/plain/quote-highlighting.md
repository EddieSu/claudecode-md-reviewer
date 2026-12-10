---
capability: quote-highlighting
code: HL
title: 引用文字上色
layer: user
summary: 加註的文字直接在文章裡上色，跨格式、跨段落也一樣。
---

### HL-01｜Quote is highlighted as text across formatting and blocks
title: 引用的文字本身上色，跨格式與跨段落也一樣

文章裡加過註解的地方，是把引用的那段文字本身上色，就算它跨過粗體、斜體、程式碼、連結，或跨好幾個段落、清單項目、表格格子也一樣。比對時忽略所有空白，而且引用文字一定要從註解記下的那一段開始才算找到。段落與段落之間的空隙不上色，所以段落的間距、清單符號與表格框線都維持原樣；流程圖裡的文字不參與比對。

### HL-02｜Kind badge in every block of a highlight
title: 每一段上色文字的開頭都有分類色章

同一則註解的螢光跨好幾段時，每一段上色文字的開頭各有一個分類色章，所以捲到只看得見第三段時，也看得出它屬於哪一類。同一段裡就算被粗體或程式碼切成好幾塊，也只顯示一個色章。

### HL-03｜Whole-block mark only when the quote is not found
title: 只有找不到引用文字時才整段畫線

只有在那一段裡找不到引用的文字時（例如那幾個字後來被刪掉了），系統才改成在那一段的左側畫一條線。加在流程圖上的註解一律用左側畫線表示，不論螢光什麼時候重畫。

### HL-04｜Clicking a highlight focuses its own card
title: 點螢光跳到它自己的卡片

點文章裡的螢光，右側註解欄會捲到這則螢光所屬的卡片並閃一下。一句話自己有註解、又落在另一則整段註解裡面時，點那句話會跳到那句話自己的卡片，不會跳到外層那一則。

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
