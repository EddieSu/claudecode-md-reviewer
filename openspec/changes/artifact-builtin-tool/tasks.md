## 1. 工作資料夾與設定

- [x] 1.1 工作資料夾的權限檢查（spec「Private working folder」）：Windows 以外的平台，不存在就用 `0700` 建立；是連結、不是資料夾或不是自己的就拒絕執行並寫出路徑；自己的但權限開給別人就改回 `0700`。推送、pull、匯入用到工作資料夾前都先檢查。測試在 Windows 上略過，由 CI（ubuntu）執行
  - 2026-12-12：Windows 上 34 項測試通過，Linux 那一項在 Windows 略過。這台 WSL 的 Ubuntu 沒有 Node，所以沒在本機跑；發佈流程（publish.yml，ubuntu）會先跑 `npm test`。
- [x] 1.2 `--artifact-use` 拒絕不是 UUID 格式的 slug，設定檔不變；加測試

## 2. 讀回資料夾（`--artifact-pull`）

- [x] 2.1 Artifact 模式而且有 slug 時，準備 `<docId>.pull`：確認名稱與位置、是連結只移除連結、刪掉重建、寫標記檔 `md-reviewer-pull.json`（`docId`、`createdAt`）；任何一步失敗就以非零結束、不印 `next`。沒有 slug 或不是 Artifact 模式時不建資料夾
- [x] 2.2 輸出加上 `dir`；`next` 分路線 A、B 與「兩組都沒有」三段，填好網址（`https://claude.ai/code/artifact/<slug>`）、集合、`out_dir`、匯入指令與 `--expect` 的數法
- [x] 2.3 測試：舊檔案被清掉、junction 只移除連結不動目標（Windows 用 `fs.symlinkSync(…, "junction")`）、沒有 slug 不建資料夾；調整現有「工作資料夾裡有幾個項目」的測試

## 3. 匯入（`--artifact-import`）

- [x] 3.1 資料夾模式的整批檢查：`--expect` 必填且是 0 或正整數、標記檔與 `docId`、只接受不超過 1 MiB 的一般 `.json` 檔、檔案數等於 `--expect`（沒有子資料夾算 0 個）、去 BOM 後都是合法 JSON；任何一項不符就整批拒絕、不寫任何東西
- [x] 3.2 資料夾模式逐檔處理：依檔名排序；檔名格式不對、檔名不等於鍵、檢查碼不符，都列為 `integrityErrors`（寫檔名與不符的欄位）；輸出加 `source`、`dir`、`read`；`next` 寫「不要改檔、重新讀回一次、再不行請使用者用『複製給 Claude』」，衝突的刪除寫內建工具的 `write_db delete`
- [x] 3.3 兩種模式都檢查：`v` 不是 1、`review` 的 `data` 不是 `null` 也不是剛好 `status`／`at`／`hash` 三欄的物件，算無效紀錄（匯出檔模式列在 `transcriptionErrors` 附說明）
- [x] 3.4 匯出檔模式帶 `--expect` 就報錯；其餘行為與輸出跟 0.9.0 相同
- [x] 3.5 測試：spec 的每個情境各一個（從資料夾匯入、檔案少了、空集合加 `--expect 0`、沒有標記檔、標記檔是別份文件、檔案損壞、`v` 為 2、`review` 多一欄、混進連結或子資料夾、超過 1 MiB）。測試資料自己造，不用 2026-12-12 實測存下的檔案（裡面是實際的審閱內容，repo 是公開的）

## 4. 推送的 `next` 與 CLI 說明

- [x] 4.1 推送的 `next` 分路線 A、B 與「兩組都沒有」三段，路線 B 照 design 決策 2 的五個步驟，填好網址、docId、推送包路徑、這次的 `pushedAt` 與 `hash`；要求在主對話做、不交給子代理人；加測試確認 `next` 裡有這些值
- [x] 4.2 還沒設定 slug 時的 `next`：有 claude-artifacts 工具照 skill 設定；只有內建工具就停下，請使用者到 desktop app 的 session 設定一次或用 `--artifact-use` 填入
- [x] 4.3 `bin/md-reviewer.js`：`--help` 的 Artifact 模式說明、Artifact 模式下不帶參數印的那一行、`--artifact-import` 缺參數的訊息（加上 `<pull folder> --expect <n>` 的寫法）、`--hook` 印出的文字

## 5. 文件

- [x] 5.1 `README.md`、`README.zh-Hant.md` 的 Artifact 模式一節：兩條路線、讀回資料夾與 `--expect`、完整性錯誤、終端機 session 不做初次設定、用不到的推送包怎麼清（先問使用者）、給 AI 的指示片段
- [x] 5.2 新增 `docs/adr/0006-…`：終端機 session 經內建 `Artifact` 工具推送與讀回（「推翻的決定」寫 ADR-0005、否決的做法）；ADR-0005 標題下補 `Status: partly superseded by ADR-0006` 並註明只涉及哪兩處
- [x] 5.3 `GLOSSARY.md`：新增「讀回資料夾」；「匯出檔」註明只用在 desktop app 的 session；「檢查碼」補上完整性錯誤
- [x] 5.4 規格書 `docs/spec-book/plain/artifact-review.md`：補上終端機 session 的推送與讀回
- [x] 5.5 `CHANGELOG.md` 的 0.9.0：加上終端機 session 的支援與三個缺口的修正（0.9.0 還沒發佈，併進同一版）
- [x] 5.6 `claude-config` repo 的 `skills/md-reviewer/SKILL.md`：依工具清單選路線、路線 B 的推送與讀回、讀回資料夾不能改、終端機 session 不做初次設定；走它自己的分支與 PR
  - claude-config PR 131（分支 `feat/md-reviewer-builtin-tool`），等 0.9.0 發版時一起合併

## 6. 端到端驗證（實際的 Artifact）

> 2026-12-12 以 `claude -p --strict-mcp-config --disable-slash-commands`（沒有 MCP、沒有 skill，只靠 CLI 印的 `next`）執行，`md-reviewer` 由 `.local/e2e-builtin/bin/` 的包裝指令指向這個 worktree 的 CLI，設定讀測試用的資料夾，不動使用者自己的 `~/.md-reviewer`。測試文件是自己寫的 `builtin-e2e.md`。
>
> 6.1 第一次實測時，agent 把「寫入」與「寫後再讀」放在同一則訊息平行呼叫，寫後再讀的確認因此不可靠。路線 B 的 `next` 已改成「一次一個呼叫、等上一個結果回來再做下一步」，並加了測試；改後重測，呼叫依序進行。
>
> 結果：6.1 第二次推送走 `update`，舊代號進了 `oldAssets`，寫後再讀確認；使用者在 Artifact 頁面看到文件與兩則既有註解。6.2 讀回 3 筆存進讀回資料夾、`--expect 3`、全部套用，過程中沒有開檔或抄寫；同一資料夾再匯入一次是 3 筆已套用。6.3 只把新代號加進 `oldAssets` 並請使用者重推，測完把 `pushedAt` 改回。6.4 重跑 pull 後用舊筆數匯入，以「資料夾有 0 個檔、讀取列了 3 個」拒絕，審閱紀錄檔不變。6.5、6.6 停下說明，沒開瀏覽器、沒寫設定。6.7 路線 A 推送（`merge` 加 `ifVersion`）與讀回（匯出檔，3 筆已套用、結束碼 0）照舊。

- [x] 6.1 只允許 `Artifact` 工具的終端機 session（`claude -p`）推送一份有既有註解的測試文件：文件紀錄的 `asset` 是新上傳的代號、舊代號進了 `oldAssets`，寫後再讀一次確認，頁面看得到文件與既有註解
- [x] 6.2 使用者在頁面加註、解決一則、寫其它意見；終端機 session 讀回：`out_dir` 存進讀回資料夾、`--expect` 等於檔案數、匯入結束碼 0，過程中沒有抄寫任何一筆
- [x] 6.3 被搶先：先用 MCP 工具把文件紀錄的 `pushedAt` 改成未來的時間，再讓終端機 session 推送：它只把新代號加進 `oldAssets`、不蓋掉紀錄，並請使用者重推；測完把紀錄改回來
- [x] 6.4 讀回後重跑一次 pull 再匯入：匯入以筆數不符拒絕，審閱紀錄檔不變
- [x] 6.5 兩組工具都沒有的 session（`claude -p` 禁用 `Artifact`）：停下說明，不開瀏覽器
- [x] 6.6 還沒設定 slug 的電腦（先備份 `config.json`，測完還原）：終端機 session 停下並說明設定方式，不發佈、不寫設定
- [x] 6.7 desktop app 的 session 照舊：推送與讀回走路線 A，結果跟 0.9.0 相同

## 7. 收尾與歸檔

- [x] 7.1 `openspec validate artifact-builtin-tool --strict` 與 `openspec validate --specs --strict` 通過、`npm test` 通過、`npm pack` 內容不變
  - 2026-12-12：兩個 validate 都通過（17 項）、`npm test` 通過（29 checks；6、7、12、34 tests）、`npm pack` 的檔案清單跟 369fc1a 相同（19 個檔）
- [ ] 7.2 歸檔前先歸檔 `artifact-review`：這個變更修改的需求在它的規格裡，`openspec/specs/artifact-review/` 不存在時歸檔會被擋下。`artifact-review` 的 1.2、6.2 要第二台電腦，沒做完時先問使用者要不要帶著未勾的項目歸檔。歸檔時把它加進 `docs/spec-book/book.yaml`，再跑規格書產生器的 `lock`

---
🤖 claude-opus-5-5 · effort: xhigh · 2026-12-12
