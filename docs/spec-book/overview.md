# Markdown 審閱工具（claudecode-md-reviewer）概要

## 系統概要

### 摘要

claudecode-md-reviewer（指令名稱 md-reviewer）是一個在自己電腦上執行的 Markdown 審閱工具。AI 或任何人產出一份 Markdown 文件後，審閱者在瀏覽器裡選字加註，註解存在文件旁邊的審閱紀錄檔，作者再讀回去續做。

它以 npm 套件公開發布（MIT 授權），沒有帳號與資料庫。註解有八種分類，改版後會顯示新舊差異，可標記審閱完成；遠端操作的電腦可改在 Artifact 上審閱。

### 為什麼做

這個工具是為「Claude 產出文件、使用者加註、Claude 讀回意見續做」這種人機協作的工作方式打造的，但任何需要人來審閱 Markdown 的情況都適用。它原本是作者另一個專案 ClaudeCodeManager 裡的內嵌工具，只能在 Windows 上用批次檔啟動，全域文件清單也寫死了作者自己的路徑。2026 年 6 月把它抽成獨立的公開 repo 與跨平台的 npm 套件，第一版 0.1.0 在 2026-06-21 發布；從此這個 repo 是唯一的開發來源，作者自己的環境也改成安裝發布出去的套件。

之後的版本陸續補上幾件事。0.6.0（2026-10-08）加上「審閱完成紀錄」與文件改版後的新舊差異，並修正審閱紀錄檔可能被覆蓋的問題。0.7.0（2026-10-08）用八種有明確處理方式的分類取代原本沒有定義意思的四種螢光顏色，因為作者（多半是 Claude）讀到註解時不知道顏色代表什麼。0.8.0（2026-10-14）加上文章下方的「其它意見」欄，並讓引用的文字跨格式、跨段落也能直接上色。0.9.0（2026-12）加上 Artifact 模式：用遠端控制操作另一台電腦時，審閱器的瀏覽器會開在使用者看不到的那台，所以改由 AI 把文件上傳到使用者自己的 claude.ai Artifact，審閱完再由 AI 抄回審閱紀錄檔。

### 範圍

規格書的功能章節涵蓋下面六個模組、十八個功能。

| 模組 | 功能 | 涵蓋內容 |
|---|---|---|
| 安裝與啟動 | 用 npm 安裝與發布（`packaging-distribution`） | npx 或全域安裝、套件內容、Node.js 版本、版本號與版本紀錄 |
| 安裝與啟動 | 啟動指令（`cross-platform-cli`） | 確保本機伺服器在跑、把文件送進「本次待審」、依作業系統開瀏覽器 |
| 安裝與啟動 | 全域文件與個人資料的存放（`user-configuration`） | 全域文件清單、內建範例、個人資料放在使用者目錄 |
| 開啟與閱讀文件 | 內建檔案瀏覽器（`native-file-open`） | 在審閱器裡逐層瀏覽資料夾、挑選 Markdown 文件 |
| 開啟與閱讀文件 | Mermaid 流程圖（`mermaid-rendering`） | 本機離線畫圖、Artifact 審閱頁從固定網址載入、畫不出來時顯示原始碼 |
| 開啟與閱讀文件 | 回到頂端按鈕（`back-to-top`） | 長文件捲動後一鍵回到開頭 |
| 選字加註 | 選取工具列（`selection-actions`） | 選字後的「複製」「加註」工具列、鍵盤操作、加註框的位置 |
| 選字加註 | 註解分類（`annotation-kinds`） | 八種分類、處理方式說明、色弱也分得出、「複製給 Claude」的內容 |
| 選字加註 | 引用文字上色（`quote-highlighting`） | 引用的文字本身上色、分類色章、找不到時整段畫線 |
| 選字加註 | 其它意見（`general-comment`） | 對整份文件的意見欄、存檔方式、給 AI 的讀回說明 |
| 文件改版與審閱狀態 | 文件改版後的註解比對（`annotation-revision-diff`） | 原段落快照、開檔時重新定位、卡片上的新舊差異 |
| 文件改版與審閱狀態 | 審閱完成紀錄（`review-status`） | 標記審閱完成、指紋比對、需重審的判斷 |
| 文件改版與審閱狀態 | 審閱紀錄檔的保護（`sidecar-integrity`） | 讀不懂不寫、過期分頁不能寫、保留看不懂的內容、寫到一半中斷不留殘缺檔案 |
| 在遠端 session 審閱 | 在 Artifact 上審閱（`artifact-review`） | 每台電腦的審閱位置設定、推送包、Artifact 審閱頁、只存修改、讀回與匯入、移除文件 |
| 介面與個人設定 | 收藏（`favorites`） | 星號收藏、存在這台電腦 |
| 介面與個人設定 | 左側清單分區摺疊（`collapsible-sidebar-sections`） | 三個分區的摺疊與預設狀態 |
| 介面與個人設定 | 右側註解欄收合（`collapsible-right-sidebar`） | 註解欄收起、展開與記住狀態 |
| 介面與個人設定 | 介面語言（`ui-i18n`） | 內建英文與繁體中文、自訂語言檔、缺字退回英文 |

畫面上還有幾項功能目前沒有對應的規格，只寫在說明文件與版本紀錄裡：流程圖的放大檢視（可縮放與平移，0.5.0 起）、「⬇ 匯出」審閱紀錄檔、卡片上的「↦ 定位」與「顯示已解決」、左側清單依專案標籤篩選，以及安裝自動推送設定的 `--hook` 選項。

這個工具不做的事：

- 它本身不是線上服務，沒有帳號與登入，也沒有自己的資料庫；正式的資料都是使用者電腦上的檔案。Artifact 模式下，推送的文件副本與還沒匯入的修改暫存在使用者自己的 claude.ai Artifact 裡，那是 claude.ai 提供的空間，不是這個工具經營的服務。
- Artifact 審閱頁不開放分享、不支援多人審閱，也不會在審閱完時自動通知 AI，仍由使用者說「依審閱續做」。
- 兩份內容分歧的審閱紀錄檔不會自動合併，衝突要人工合併。
- 分類固定是八種，不開放使用者自訂分類或顏色；舊註解的顏色也不換算成分類。
- 內建的 Markdown 顯示是輕量的自製版本，不支援沒有前導直線的表格、表格內跳脫的直線、底線式標題、自訂起始號碼的有序清單與內嵌 HTML。這些只影響呈現，不影響加註的定位。

### 角色與利害關係人

| 角色 | 是誰 | 做什麼 |
|---|---|---|
| 審閱者 | 使用這個工具的人 | 在瀏覽器裡選字加註、寫其它意見、標記註解已解決、標記審閱完成。只有審閱者會寫審閱完成紀錄。 |
| 作者 | 多半是 AI（例如 Claude Code），也可以是人 | 產出文件並把它送進「本次待審」，之後讀審閱紀錄檔，依每則註解的分類處理。作者不改審閱紀錄檔，也不寫審閱完成紀錄。 |
| 維護者 | 套件作者 | 開發、打版本標籤、由 GitHub Actions 發布到 npm。 |
| 其他讀審閱紀錄檔的工具 | 例如 dev-dash | 直接讀同一份審閱紀錄檔，用同一套指紋算法判斷審閱狀態。 |

來源：`README.md`、`README.zh-Hant.md`、`STATUS.md`、`GLOSSARY.md`、`CHANGELOG.md`、`docs/adr/0001-zero-dependency-npm-cli-with-local-server.md`、`docs/adr/0002-review-data-lives-next-to-the-document.md`、`docs/adr/0004-eight-annotation-kinds.md`、`docs/adr/0005-remote-review-through-claude-artifact.md`、`openspec/specs/` 十七份規格、`openspec/changes/artifact-review/`、`openspec/changes/archive/2026-06-27-extract-md-reviewer-standalone/design.md`

## 系統全貌

### 摘要

使用者執行 md-reviewer 指令時，指令在背景啟動一支只聽本機的 Node.js 伺服器，再開瀏覽器載入審閱畫面。伺服器負責讀寫文件與審閱紀錄檔，閒置 30 分鐘自動結束。

註解存在文件旁邊，跟著文件經 git 或同步資料夾移動；待審、收藏、過往紀錄等個人資料留在各台電腦的使用者目錄。遠端操作的電腦改由 AI 把文件上傳到 claude.ai 的 Artifact 審閱。

### 系統組成

```mermaid
flowchart TB
    subgraph PC["使用者的電腦"]
        CLI["md-reviewer 指令<br/>確保伺服器在跑、送文件、開瀏覽器"]
        HOOK["自動推送處理程式<br/>Claude Code 寫檔後觸發"]
        SRV["本機伺服器<br/>只聽 127.0.0.1，閒置 30 分鐘結束"]
        WEB["瀏覽器裡的審閱畫面<br/>每 4 秒更新左側清單"]
        INFO[("暫存資料夾裡的連線資訊檔<br/>埠號與這次的通行碼")]
        subgraph DOCS["文件所在的資料夾"]
            MD[("Markdown 文件")]
            SIDE[("審閱紀錄檔<br/>檔名.review.json")]
        end
        subgraph HOME["使用者目錄的 .md-reviewer 資料夾"]
            PREF[("過往紀錄、收藏、<br/>全域文件、自訂語言檔")]
        end
    end

    CLI -->|"沒在跑就背景啟動"| SRV
    SRV -->|"啟動時寫入"| INFO
    CLI -->|"讀通行碼"| INFO
    HOOK -->|"讀通行碼"| INFO
    CLI -->|"送進本次待審"| SRV
    HOOK -->|"伺服器在跑時才送"| SRV
    WEB <-->|"帶通行碼呼叫"| SRV
    SRV -->|"讀"| MD
    SRV <-->|"有防護地讀寫"| SIDE
    SRV <-->|"讀寫"| PREF
```

| 組成 | 用途 |
|---|---|
| md-reviewer 指令 | 跨平台的進入點。先確認本機伺服器有沒有在跑，沒有就在背景啟動；把指定的文件送進「本次待審」；只有剛啟動伺服器或沒指定文件時才開新的瀏覽器分頁，開不了就印出網址。Windows 另有可以雙擊的 `review.cmd`、`review.ps1`、`open-reviewer.cmd`，都只是呼叫這個指令。 |
| 本機伺服器 | 需要時才啟動的 Node.js 伺服器，只聽 `127.0.0.1`，預設埠號 8771（可用環境變數 `MDR_PORT` 改）。負責讀文件、讀寫審閱紀錄檔、維護待審清單與個人資料。30 分鐘沒有任何請求就自己結束。 |
| 審閱畫面 | 不需要建置的網頁（`reviewer.html`、`reviewer.css`、`reviewer.js`）。中間是文件，左側是待審、收藏、過往紀錄、全域文件四區清單，右側是註解卡片。 |
| 共用比對模組 | `reviewer-diff.js`，放分類清單、註解的建立與存檔規則、段落比對與新舊差異、引用文字定位等純函式，瀏覽器與伺服器共用，`npm test` 檢查它。 |
| 共用審閱紀錄檔模組 | `sidecar.cjs`，讀寫審閱紀錄檔並計算文件指紋，伺服器與匯入指令共用；先寫同資料夾的暫存檔再改名，寫到一半中斷也不會留下殘缺的檔案。 |
| Mermaid 程式庫 | 隨套件附帶的 mermaid 10.9.6（`vendor/mermaid.min.js`），由本機伺服器提供，不連網路；文件裡有 Mermaid 區塊時才載入。Artifact 審閱頁帶不了這個檔，改從 jsDelivr CDN 載入同一版本並用雜湊值檢查。 |
| 自動推送處理程式 | `scripts/hook-open.mjs`，裝在 Claude Code 的寫檔後事件上。只在審閱器已經開著時把剛寫好的 Markdown 送進待審，從不啟動伺服器、也不開瀏覽器。 |
| 審閱紀錄檔 | 每份文件旁邊一個同名的 `.review.json`，存註解、其它意見與審閱完成紀錄。格式見「資料」一章。 |
| 使用者目錄的設定資料夾 | `~/.md-reviewer/`，放過往紀錄（最多 50 筆）、收藏、個人的全域文件清單、自訂語言檔與審閱位置設定（`config.json`）。以絕對路徑當鍵，不跨電腦。 |
| Artifact 審閱頁 | 只在設定成在 Artifact 審閱的電腦用到。由 `md-reviewer --artifact-page` 從審閱畫面產生、發佈在使用者自己 claude.ai 帳號下的頁面，所有電腦共用一個；多出的 `reviewer-artifact.js` 從 Artifact 的資料庫與附件回應審閱畫面的請求。指令與 Artifact 之間的上傳與讀回由 AI 用 claude-artifacts 工具做，見流程五。 |

### 往來的外部系統

```mermaid
flowchart LR
    NPM["npm 套件庫"]
    GH["GitHub<br/>原始碼與 Actions"]
    CC["Claude Code<br/>或其他 AI 代理"]
    MDR["md-reviewer<br/>（使用者的電腦）"]
    BR["瀏覽器"]
    SYNC["git 或雲端同步資料夾"]
    DD["dev-dash 等工具"]
    ART["claude.ai Artifact<br/>（使用者自己的）"]

    GH -->|"打版本標籤後自動發布"| NPM
    NPM -->|"npx 或全域安裝"| MDR
    CC -->|"執行指令或寫檔後推送"| MDR
    MDR -->|"開啟審閱畫面"| BR
    CC -->|"讀審閱紀錄檔"| MDR
    MDR -->|"審閱紀錄檔跟著文件"| SYNC
    DD -->|"讀審閱紀錄檔"| SYNC
    CC <-->|"Artifact 模式：上傳推送包、讀回修改"| ART
    BR -->|"Artifact 模式：在審閱頁加註"| ART
```

| 外部系統 | 方向 | 交換什麼 | 頻率 |
|---|---|---|---|
| npm 套件庫 | 下載 | 使用者用 npx 或 `npm install -g` 取得套件 | 安裝或更新時 |
| GitHub Actions | 寫 | 推送版本標籤後，用 npm 的 Trusted Publishing（OIDC 短期憑證）發布，不存放任何 npm 權杖，並自動附上來源證明 | 每次發版 |
| Claude Code 或其他 AI 代理 | 雙向 | AI 執行指令或經自動推送把文件送進待審；之後讀審閱紀錄檔，依分類處理註解 | 每份要審的文件 |
| 瀏覽器 | 雙向 | 審閱畫面經本機伺服器讀寫資料，只用一般的網頁請求 | 審閱期間持續，每 4 秒更新清單 |
| git 或雲端同步資料夾 | 間接 | 審閱紀錄檔跟著文件被提交或同步到別台電腦；同步資料夾不會合併內容 | 使用者自己決定 |
| dev-dash 等工具 | 被讀 | 直接讀審閱紀錄檔，用同一套指紋算法判斷審閱狀態 | 由那個工具決定 |
| claude.ai Artifact | 雙向 | 只在設定成在 Artifact 審閱的電腦：AI 用 claude-artifacts 工具上傳推送包、寫文件紀錄、讀回修改；審閱者在自己的電腦上開審閱頁加註。資料庫只有本人能讀寫 | 每份要審的文件 |

來源：`README.md`、`README.zh-Hant.md`、`GLOSSARY.md`、`package.json`、`server.cjs`、`bin/md-reviewer.js`、`scripts/hook-open.mjs`、`reviewer.js`、`RELEASING.md`、`.github/workflows/publish.yml`、`docs/adr/0001-zero-dependency-npm-cli-with-local-server.md`、`docs/adr/0002-review-data-lives-next-to-the-document.md`、`docs/adr/0005-remote-review-through-claude-artifact.md`、`bin/artifact.cjs`、`reviewer-artifact.js`、`CHANGELOG.md` 的 0.3.0 與 0.9.0

## 作業流程

### 摘要

作者產出文件後執行 md-reviewer，文件出現在審閱者瀏覽器的「本次待審」。審閱者選字加註、選分類、寫意見，註解即時存進文件旁的審閱紀錄檔。

作者讀回註解依分類修改文件；審閱者重新載入後在卡片上看新舊差異、標記已解決，滿意了就標記審閱完成。維護者打版本標籤後，新版自動發布到 npm。遠端操作的電腦改在 claude.ai 的 Artifact 上審閱（流程五）。

### 流程一：審閱者開檔與加註

```mermaid
flowchart TD
    A["文件出現在本次待審<br/>或自己貼路徑、用檔案瀏覽器挑"] --> B["點開文件"]
    B --> C["在文章裡選取文字"]
    C --> D["選取旁出現工具列"]
    D -->|"複製"| E["選取的文字以純文字進剪貼簿"]
    E --> D
    D -->|"加註"| F["加註框：選分類、寫意見"]
    F -->|"儲存"| G["文字上色、加上分類色章<br/>自動存進審閱紀錄檔"]
    F -->|"取消或 Esc"| C
    G --> H["需要時在文章下方寫其它意見"]
    H --> I["按複製給 Claude<br/>或直接請 AI 讀審閱紀錄檔"]
```

| 步驟 | 誰做 | 做什麼 | 系統怎麼反應 |
|---|---|---|---|
| 1 | 審閱者 | 從左側清單點開文件，或在路徑框貼完整路徑，或按「…」用內建檔案瀏覽器挑 | 中間顯示文件，Mermaid 區塊畫成圖，右側列出既有的註解卡片 |
| 2 | 審閱者 | 在文章裡選取一段文字 | 選取旁出現「複製」「加註」工具列，焦點不移動；按 Tab 可以進入工具列 |
| 3 | 審閱者 | 按「複製」 | 只把選取的文字以純文字放進剪貼簿，工具列留著 |
| 4 | 審閱者 | 按「加註」，選分類（預設「見說明」）、寫意見，按「儲存」或 Ctrl+Enter | 「見說明」沒寫意見不能存；其他分類可以留空。引用的文字上色，開頭有分類色章 |
| 5 | 系統 | 自動存檔 | 寫進文件旁的審閱紀錄檔，右上角顯示「已自動儲存」 |
| 6 | 審閱者 | 對整份文件的意見寫在文章下方的「其它意見」 | 約 0.5 秒後自動存檔 |
| 7 | 審閱者 | 按「📋 複製給 Claude」貼回 AI 對話，或直接請 AI 讀審閱紀錄檔 | 複製的文字依分類列出待辦註解與處理方式，「同意」另列 |

### 流程二：作者（AI）推送文件與讀回註解

```mermaid
flowchart TD
    A["AI 產出一份有份量的 Markdown"] --> B{"怎麼送進待審？"}
    B -->|"依指示執行指令"| C["md-reviewer 文件路徑"]
    B -->|"裝了自動推送"| D["寫檔後的處理程式"]
    C --> E{"伺服器在跑？"}
    E -->|"沒有"| F["背景啟動伺服器並開瀏覽器"]
    E -->|"有"| G["只送進本次待審"]
    D --> H{"伺服器在跑？"}
    H -->|"有"| G
    H -->|"沒有"| X["什麼都不做"]
    F --> I["審閱者加註"]
    G --> I
    I --> J["使用者說依審閱續做"]
    J --> K["AI 讀審閱紀錄檔<br/>依分類處理未解決的註解與其它意見"]
    K --> L["回報處理了哪幾則<br/>不改審閱紀錄檔"]
```

| 步驟 | 誰做 | 做什麼 | 系統怎麼反應 |
|---|---|---|---|
| 1 | 作者 | 產出文件後依 `CLAUDE.md` 裡的指示執行 `md-reviewer <文件>`（或 npx） | 伺服器沒在跑就背景啟動並開瀏覽器；已經在跑就只送進待審，不多開分頁 |
| 2 | 作者 | 另一種方式：用 `md-reviewer --hook` 裝好 Claude Code 的寫檔後處理程式 | 每次寫出 Markdown 後，審閱器開著時才送進待審，平常寫程式時完全安靜 |
| 3 | 系統 | 審閱畫面每 4 秒更新左側清單 | 新推來的文件自動出現在「本次待審」 |
| 4 | 作者 | 讀同目錄的審閱紀錄檔，依分類處理每一則未解決的註解；沒有分類的當「見說明」，「同意」不必處理 | 用行號與引用文字定位；找不到引用文字時改用原段落快照找最相近的段落 |
| 5 | 作者 | 處理其它意見 | 即使沒有未解決的註解也要處理；它可能是上一輪留下的，先確認文件是否已經符合 |
| 6 | 作者 | 回報處理了哪幾則 | 作者不改審閱紀錄檔、不寫審閱完成紀錄，由審閱者自己標記已解決 |

### 流程三：改版後重審與標記審閱完成

```mermaid
flowchart TD
    A["AI 改寫了開著的文件"] --> B["幾秒內出現提示與重新載入按鈕"]
    B --> C["審閱者按重新載入"]
    C --> D["每則註解重新定位<br/>沒變、已修改、已刪除"]
    D --> E["卡片顯示新舊差異"]
    E --> F["審閱者標記已解決或加新註解"]
    F --> G{"還有待辦？"}
    G -->|"有"| H["標記完成前先確認"]
    G -->|"沒有"| I["寫入審閱完成紀錄<br/>移出本次待審"]
    H -->|"確認"| I
    I --> J{"之後文件又被改？"}
    J -->|"是"| K["顯示完成後已修改<br/>清單標需重審"]
    K --> C
```

| 步驟 | 誰做 | 做什麼 | 系統怎麼反應 |
|---|---|---|---|
| 1 | 作者 | 改寫磁碟上的文件 | 審閱畫面在下一次清單更新時提示文件已在磁碟上更新，不自動重新載入 |
| 2 | 審閱者 | 按重新載入 | 用原段落快照替每則註解找現在對應的段落；只開檔不會改寫審閱紀錄檔 |
| 3 | 審閱者 | 看卡片上的新舊差異 | 已修改的顯示刪掉與新增的字；已刪除的顯示舊文與「原 L」行號，不再標螢光 |
| 4 | 審閱者 | 標記已解決，或再加新的註解 | 在已完成的文件加「同意」以外的註解，會取消審閱完成紀錄並提醒一次 |
| 5 | 審閱者 | 按「☐ 標記審閱完成」 | 還有待辦時先確認；磁碟上的檔案比畫面新時拒絕標記，請先重新載入 |
| 6 | 系統 | 寫入審閱完成紀錄 | 文件移出「本次待審」，清單標「已審」；之後文件又被改，按鈕與清單改顯示需重審 |

### 流程四：維護者發布新版本

```mermaid
flowchart LR
    A["改程式與規格"] --> B["更新版本號與 CHANGELOG"]
    B --> C["在分支提交，合併進 main"]
    C --> D["打版本標籤並推上 GitHub"]
    D --> E["GitHub Actions 發布到 npm"]
    E --> F["使用者更新套件<br/>並重新啟動伺服器"]
```

| 步驟 | 誰做 | 做什麼 | 系統怎麼反應 |
|---|---|---|---|
| 1 | 維護者 | 改 `package.json` 的版本號，在 `CHANGELOG.md` 寫一節 | 無 |
| 2 | 維護者 | 在分支提交、合併進 main，打 `vX.Y.Z` 標籤並推上 GitHub | 推送版本標籤觸發發布流程；也可以在 Actions 頁面手動觸發 |
| 3 | 系統 | 用 npm 的 Trusted Publishing 發布 | 不需要 npm 權杖，npm 自動附上來源證明 |
| 4 | 使用者 | 更新套件後，停掉正在執行的舊伺服器（或重開機） | 下次執行指令時啟動新版伺服器；改到審閱紀錄檔格式的版本，每台編輯同一份檔的電腦都要升級 |

### 流程五：遠端 session 經 Artifact 審閱

```mermaid
flowchart TD
    A["遠端電腦上的 AI 產出文件"] --> B["md-reviewer 文件路徑<br/>產生推送包，印出下一步"]
    B --> C{"載入得到 Artifact 工具？"}
    C -->|"不行"| X["告訴使用者需要桌面 App 的 session<br/>不開瀏覽器"]
    C -->|"可以"| D["上傳推送包、寫文件紀錄<br/>告訴使用者到哪裡審閱"]
    D --> E["審閱者在自己的電腦開審閱頁加註"]
    E --> F["使用者說依審閱續做"]
    F --> G["讀回的準備指令<br/>告訴 AI 要讀什麼"]
    G --> H["AI 讀出修改、寫匯出檔"]
    H --> I["匯入指令逐筆比對<br/>寫回審閱紀錄檔"]
    I --> J{"有跳過的項目？"}
    J -->|"抄寫錯誤"| H
    J -->|"衝突"| K["讓使用者選邊"]
    J -->|"沒有"| L["照流程二修改文件、再推送"]
    K --> L
```

| 步驟 | 誰做 | 做什麼 | 系統怎麼反應 |
|---|---|---|---|
| 1 | 使用者 | 在遠端電腦的 `~/.md-reviewer/config.json` 寫 `"reviewIn": "artifact"` | 這台電腦之後推送文件時不啟動伺服器、不開瀏覽器；沒寫的電腦完全不受影響 |
| 2 | 作者 | 執行 `md-reviewer <文件>` | 產生推送包，印出一行說明與下一步；這台電腦還沒記下 Artifact 時，AI 先找到或發佈「MD Reviewer」審閱頁 |
| 3 | 作者 | 用 claude-artifacts 工具上傳推送包、寫文件紀錄，告訴使用者到哪裡審閱 | 審閱頁的推送清單出現這份文件；載入不到工具時，AI 說明需要桌面 App 的 session |
| 4 | 審閱者 | 在自己的電腦上開審閱頁加註、寫其它意見、標記完成 | 每項修改存成一筆修改紀錄，標題列顯示待匯入的筆數 |
| 5 | 作者 | 使用者說依審閱續做後，執行 `--artifact-pull`，照它的下一步讀出修改、寫匯出檔、執行 `--artifact-import` | 逐筆比對後寫回審閱紀錄檔；抄錯的指出欄位，最多重試兩次，之後請使用者用「複製給 Claude」；衝突的讓使用者選邊 |
| 6 | 作者 | 照流程二讀審閱紀錄檔、修改文件，再推送一次 | 審閱頁打開新版時，刪掉已經匯入的修改 |

來源：`README.md`、`README.zh-Hant.md`、`bin/md-reviewer.js`、`scripts/hook-open.mjs`、`reviewer.js`、`RELEASING.md`、`.github/workflows/publish.yml`、`CHANGELOG.md` 的 0.6.0 到 0.8.0、`openspec/specs/selection-actions/spec.md`、`openspec/specs/annotation-kinds/spec.md`、`openspec/specs/annotation-revision-diff/spec.md`、`openspec/specs/review-status/spec.md`、`openspec/specs/general-comment/spec.md`、`openspec/specs/cross-platform-cli/spec.md`、`openspec/changes/artifact-review/specs/artifact-review/spec.md`、`docs/adr/0005-remote-review-through-claude-artifact.md`

## 資料

### 審閱紀錄檔

這個系統自己沒有資料庫。主要資料是每份文件旁邊一個同名的 JSON 檔，例如 `design.md` 對應 `design.review.json`。檔案格式版本（`schema`）一直是 1；各版本新增的項目都是選填，舊檔不需要轉換。

| 項目 | 內容 | 從哪一版起 |
|---|---|---|
| `file`、`schema`、`updatedAt` | 文件檔名、格式版本、最後存檔時間。存檔時間也用來擋下過期分頁的寫入。 | 0.1.0 |
| `annotations` | 註解清單。每則有行號、引用的原文、意見（一律是文字，可以是空的）、狀態（未解決或已解決）、識別碼與建立時間。 | 0.1.0 |
| 註解的 `kind` | 八種分類之一。沒有這一項的舊註解一律當「見說明」。 | 0.7.0 |
| 註解的 `color` | 只出現在 0.7.0 以前的舊註解，已不影響顯示。 | 0.1.0 到 0.6.x |
| 註解的 `context` | 原段落快照：加註當下那一段的原文與前後兩段的第一行，建立後不再更新。 | 0.6.0 |
| `review` | 審閱完成紀錄：標記的時間與當時文件內容的指紋。只由審閱畫面寫入。 | 0.6.0 |
| `generalComment` | 其它意見，一律是文字；空白時不寫這一項。 | 0.8.0 |

### 影響資料的幾條規則

- 指紋是文件內容正規化之後的 SHA-256：去掉開頭的 BOM、換行統一成 LF、去掉每行行尾的空白，所以 Windows 與 macOS 取出的同一份文件結果相同。
- 存檔時保留自己看不懂的項目，較新版本加的內容不會被舊版刪掉；但已發布的 0.5.x 會丟掉審閱完成紀錄與其它意見，0.6.x 會丟掉分類，所以每台編輯同一份審閱紀錄檔的電腦都要用 0.7.0 以上。
- 只開檔不會改寫審閱紀錄檔；修正後的行號與補上的快照，等使用者下一次修改註解才一起存。

### 每台電腦各自的資料

本次待審只存在伺服器的記憶體裡，伺服器重啟就清空。過往紀錄（`history.json`，最多 50 筆）、收藏（`favorites.json`）、個人的全域文件清單（`pins.json`）、審閱位置設定（`config.json`）與自訂語言檔（`locales/`）存在使用者目錄的 `.md-reviewer` 資料夾，以絕對路徑當鍵，不跨電腦。介面語言與左右欄的收合狀態記在瀏覽器裡。

### Artifact 裡暫存的資料

只有設定成在 Artifact 審閱的電腦會用到。使用者自己的 Artifact 存下面三樣東西，資料庫的權限是只有擁有者本人能讀寫。

| 項目 | 內容 | 誰寫 |
|---|---|---|
| 推送包（附件） | 文件全文、指紋、推送當下審閱紀錄檔裡的註解、其它意見與審閱完成紀錄，以及推送的 md-reviewer 版本 | AI 上傳 |
| 文件紀錄（`docs/<文件代號>`） | 檔名、路徑、電腦名稱、指紋、推送時間、目前與先前的推送包代號 | 只由 AI 寫 |
| 修改紀錄（`docs/<文件代號>/changes/<鍵>`） | 每則註解、其它意見、審閱完成紀錄各一筆：修改後的內容、修改前那一項的檢查碼、整筆與各欄位的檢查碼 | 只由頁面寫 |

修改紀錄只是在等 AI 匯入；匯入後下一次推送時，頁面會刪掉已經進了審閱紀錄檔的修改。審閱紀錄檔仍是唯一的正式紀錄。

來源：`README.md` 的「Annotation file format」、`GLOSSARY.md`、`server.cjs`、`CHANGELOG.md`、`docs/adr/0002-review-data-lives-next-to-the-document.md`、`docs/adr/0003-guarded-sidecar-writes.md`、`docs/adr/0005-remote-review-through-claude-artifact.md`、`openspec/specs/sidecar-integrity/spec.md`、`openspec/specs/review-status/spec.md`、`openspec/changes/artifact-review/specs/artifact-review/spec.md`

## 介面

| 介面 | 用途 |
|---|---|
| `md-reviewer <文件.md>` | 確保伺服器在跑、把文件送進待審；剛啟動伺服器時才開瀏覽器。不安裝時用 `npx claudecode-md-reviewer <文件.md>`。 |
| `md-reviewer`（不帶參數） | 只打開審閱器，在路徑框貼路徑或用檔案瀏覽器挑文件。 |
| `md-reviewer --hook [設定檔路徑]` | 在 Claude Code 的設定檔加上寫檔後的自動推送設定（預設是目前資料夾的 `.claude/settings.json`，原檔先備份成 `.bak`），並印出建議放進 `CLAUDE.md` 的讀回指示。 |
| 環境變數 `MDR_PORT` | 改用 8771 以外的埠號，例如同時跑第二個實例。 |
| 本機伺服器的網頁請求 | 只給審閱畫面、指令與自動推送處理程式用：讀文件、存註解、寫審閱完成紀錄、左側清單、送進或移出待審、收藏、語言清單與語言檔、瀏覽資料夾、確認伺服器在跑。除了確認伺服器在跑與靜態檔案，一律要帶通行碼。 |
| 審閱紀錄檔 | 給 AI 讀回的介面。AI 只讀不寫；檔案格式見「資料」一章。 |
| `~/.md-reviewer/config.json` 的 `reviewIn` | 寫成 `"artifact"` 時，這台電腦改在 Artifact 上審閱：`md-reviewer <文件.md>` 產生推送包並印出一行 JSON，不帶參數時印出 Artifact 的網址。 |
| `md-reviewer --artifact-use <slug> <網址>` | 把所有電腦共用的 Artifact 記進設定檔，其他設定不動。 |
| `md-reviewer --artifact-pull <文件.md>` | 印出讀回要讀什麼、匯出檔寫到哪裡；不讀也不寫任何資料。 |
| `md-reviewer --artifact-import <文件.md> <匯出檔> [--take <鍵>]` | 把讀回的修改逐筆比對後寫進審閱紀錄檔；全部套用或已套用時結束碼是 0，有跳過的是 2。 |
| `md-reviewer --artifact-page <資料夾>` | 把 Artifact 審閱頁的檔案寫進資料夾，供發佈。 |

來源：`bin/md-reviewer.js`、`bin/artifact.cjs`、`server.cjs`、`scripts/hook-open.mjs`、`README.md` 的「Architecture & security」與「Best workflow: wire it into your AI」

## 非功能需求

### 登入與權限

沒有帳號與登入。本機伺服器只聽 `127.0.0.1`，別台電腦連不進來。每次啟動時產生一個隨機通行碼，只寫進系統暫存資料夾裡的連線資訊檔給指令讀取，網頁從網址取得；除了確認伺服器在跑與靜態檔案之外，所有請求都要帶這個通行碼，用來擋掉同一台電腦上其他網頁偽造的請求。伺服器另外只接受主機名稱是 `127.0.0.1` 或 `localhost` 加埠號的請求，防範 DNS rebinding 攻擊。Artifact 模式下，審閱頁的資料庫設成只有擁有者本人能讀寫，別人打開連結也看不到文件；推送包附件沒有權限規則，只靠代號不公開來保護。使用者名下任何一個 AI session 都能寫這個資料庫，所以 AI 匯入後只能依註解修改被審閱的文件，其他要求一律先問使用者。

### 稽核紀錄

這個工具不寫操作紀錄。可以追溯的只有審閱紀錄檔裡每則註解的建立時間、最後存檔時間與審閱完成的時間；審閱紀錄檔提交進 git 之後，修改歷史留在 git 裡。審閱意見提交進公開 repo 時，任何人都看得到。

### 備份與資料保護

工具本身不做備份，審閱紀錄檔跟著文件，由使用者的 git 或同步資料夾保存。為了不讓資料默默消失，寫入有三道防護：審閱紀錄檔讀不懂（例如留著合併衝突標記）就拒絕寫入並暫停自動存檔；頁面看到的存檔時間跟檔案不同就拒絕寫入、請使用者重新載入；存檔時保留看不懂的項目。`--hook` 改寫 Claude Code 設定檔之前，會先把原檔備份成 `.bak`。0.9.0 起，審閱紀錄檔一律先寫暫存檔再改名，寫到一半中斷也不會留下殘缺的檔案。Artifact 裡的修改在匯入前一直留著，匯入跳過或失敗都不會遺失。

### 效能與容量

- 伺服器只在需要時啟動，30 分鐘沒有請求就自己結束。
- 審閱畫面每 4 秒更新一次左側清單，所以 AI 推來的文件與磁碟上的修改幾秒內就看得到。
- 過往紀錄最多保留 50 筆。
- 套件因為附帶離線的 Mermaid 程式庫，大小約 2.8 MB；文件裡沒有 Mermaid 區塊時不載入它。
- 待補：沒有找到大型文件或大量註解的效能目標與實測資料。

### 相容性與跨平台

需要 Node.js 18 以上，支援 Windows、macOS 與 Linux，瀏覽器用 Edge、Chrome、Firefox、Safari 等現代瀏覽器。開發者只有 Windows，macOS 與 Linux 的行為是推理出來的，沒有實測。比對文件內容時忽略換行符號、BOM 與行尾空白，所以同一份文件在不同作業系統上判斷一致。Artifact 模式需要遠端電腦上有 Claude 桌面 App 的 session（終端機啟動的 session 沒有 claude-artifacts 工具）；審閱者用桌面 App 或任何登入 claude.ai 的瀏覽器開審閱頁。

### 多語系與無障礙

介面內建英文與繁體中文，第一次開啟依瀏覽器語言自動選擇，之後記住使用者的選擇；使用者放一個語言檔就能新增語言，缺的文字退回英文。註解分類同時用顏色、符號與名稱區分，色弱的使用者也分得出任兩種分類；文字壓在螢光上的對比至少 4.5:1。選取工具列可以完全用鍵盤操作，螢幕閱讀器會唸出工具列名稱與複製結果。

來源：`README.md` 的「Architecture & security」「Cross-device」「Requirements」、`server.cjs`、`reviewer.js`、`bin/md-reviewer.js`、`CHANGELOG.md` 的 0.3.0、`docs/adr/0001-zero-dependency-npm-cli-with-local-server.md`、`docs/adr/0003-guarded-sidecar-writes.md`、`docs/adr/0005-remote-review-through-claude-artifact.md`、`openspec/specs/annotation-kinds/spec.md`、`openspec/specs/selection-actions/spec.md`、`openspec/specs/ui-i18n/spec.md`

## 環境與部署

### 執行環境

這個工具沒有伺服器主機，也沒有 DEV 或 PROD 環境：它安裝並執行在每位使用者自己的電腦上。需要 PATH 上有 Node.js 18 以上與一個現代瀏覽器。伺服器預設用 8771 埠；連線資訊檔放在系統暫存資料夾，個人資料放在使用者目錄的 `.md-reviewer` 資料夾，套件的安裝位置維持唯讀。

### 主要套件

執行時不依賴任何第三方 npm 套件，只用 Node.js 內建的模組，HTTP 請求用 Node.js 18 起內建的 fetch。唯一隨附的外部程式碼是 mermaid 10.9.6 的離線版本；Artifact 審閱頁帶不了它，改從 jsDelivr CDN 載入同一版本並用雜湊值檢查。發布的套件內容由 `package.json` 的檔案清單限定：指令、伺服器、網頁、共用比對模組、讀寫審閱紀錄檔的共用模組、Artifact 審閱頁的資料存取程式、語言檔、Mermaid 程式庫、自動推送處理程式、全域文件範例、兩份說明文件、CHANGELOG 與授權檔。

### 怎麼發布

套件發布到 npm，名稱是 `claudecode-md-reviewer`，授權 MIT。發布流程寫在 `RELEASING.md`：改版本號與 CHANGELOG、在分支提交並合併進 main、打 `vX.Y.Z` 標籤並推上 GitHub；`.github/workflows/publish.yml` 在版本標籤推上去時自動執行，用 npm 的 Trusted Publishing（OIDC）發布並附上來源證明，不存放任何 npm 權杖。最新版本是 v0.8.0（2026-10-14）。

自動測試用 `npm test` 依序執行五組：共用比對模組（`test/diff.test.cjs`）、審閱畫面的靜態檢查（`test/static.test.cjs`）、審閱紀錄檔模組（`test/sidecar.test.cjs`）、伺服器的回應（`test/server.test.cjs`）與 Artifact 模式的指令（`test/artifact.test.cjs`）。發布流程在 `npm publish` 之前先跑 `npm test`。

### 待補與尚未決定的事項

- 待補：還沒有排定的下一步（`STATUS.md`）。
- 待補：macOS 與 Linux 沒有實測過（`docs/adr/0001-zero-dependency-npm-cli-with-local-server.md`）。
- 待補：沒有找到大型文件的效能目標。

來源：`package.json`、`RELEASING.md`、`.github/workflows/publish.yml`、`STATUS.md`、`README.md`、`CHANGELOG.md`、`test/`、`docs/adr/0001-zero-dependency-npm-cli-with-local-server.md`

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-10
