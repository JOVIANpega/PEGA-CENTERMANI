# Centimani Studio V2.4 — AI Agent Development & Regression Verification Rules

任何 AI 代理（Antigravity / Claude / Cursor / Copilot）在未來修改或擴充本專案時，**必須嚴格遵守以下 6 條開發鐵則**：

1. **強制執行一鍵全功能自動驗收 (`verify_all_features.py`)**：
   - 每次修改完任何後端 (`.py`) 或前端 (`.html` / `.js`) 程式碼後，**必須執行**：
     ```powershell
     python centimani_studio\tests\test_studio_core.py
     python centimani_studio\tests\verify_all_features.py
     ```
   - 該驗收腳本除了測試所有核心 API、Excel 淡藍/亮黃底色、預設開啟 Sheet、INI 獨立存檔外，還會自動呼叫 `node --check` 掃描所有前端 `.js` 與 `index.html` 內嵌腳本的 JavaScript 語法錯誤、檢查前後端 Build 版本號一致性，以及檢查 `.bat` 批次檔是否維持標準 Windows `CRLF (\r\n)` 格式。

2. **新增功能必須同步擴充 `verify_all_features.py`**：
   - 未來每當新增一個 API 或前端功能，**必須同步在 `centimani_studio/tests/verify_all_features.py` 中新增對應的 `check(...)` 驗收斷言**，讓自動驗收項目隨著專案功能同步成長，杜絕「改好新功能卻弄壞舊功能」的迴歸錯誤。

3. **每次完成修改必須進一版本號 (`Build vX.Y.Z`) 並 Commit 至 Git**：
   - 必須同步更新以下四處的版本號與快取參數：
     - `centimani_studio/web/index.html` 頂部 `#appVersionBadge` (`Build vX.Y.Z`)
     - `centimani_studio/web/index.html` 內所有 `<script src="/js/...?v=X.Y.Z">`
     - `centimani_studio/app_server.py` 啟動訊息 (`Build vX.Y.Z`)
     - `啟動_Centimani腳本工具.bat` 與 `一鍵全功能自動驗收.bat` 的 `title`

4. **Windows `.bat` 批次檔必須維持 `CRLF (\r\n)` 換行格式**：
   - 切勿將 `.bat` 檔存為 `LF (\n)`，否則 Windows `cmd.exe` 在執行 `chcp 65001` 後會發生位元組位移錯誤（例如將 `title` 截斷為 `'tle' 不是內部或外部命令`）。

5. **切勿由 AI 背景沙盒 (`run_command`) 殘留 `app_server.py` 或背景 `EXCEL.EXE`**：
   - AI 工具的 `run_command` 執行於隱藏的虛擬桌面 (`exebox`)，若在其中啟動 `app_server.py` 或留下無視窗的 `EXCEL.EXE`，會搶佔 Port 8765 與 Excel DDE 通道，導致使用者桌面上看不到彈出的 Excel 視窗。請務必讓使用者從檔案總管雙擊 `啟動_Centimani腳本工具.bat` 啟動服務。

6. **AI 產出檔案一律放進根目錄 `OUTPUT\`（例如 `.docx` 文件、分析報告、產出之 `System` 測試包）**：
   - 凡 AI 代理主動生成的各類報告、Word 說明文件 (`.docx`)、或協助建立的測試程式 `System` 資料夾與範例 Excel，**必須統一輸出至 `D:\PYTHON\自動化編寫EXCEL\OUTPUT\`**（禁止散落於根目錄或混入 `centimani_studio` 程式碼目錄），保持專案根目錄整潔。

7. **步驟式 Q&A 設定頁 (`STEP 1 / 2 / 3 / 4`) 框線、奇偶底色與間距規範**：
   - 凡網頁中採 `STEP 1 / STEP 2 / STEP 3 / STEP 4` 呈現之設定頁或積木逐塊設定卡，**必須套用「明確框線 ＋ 奇偶單一柔和底色交替 ＋ 上下充足間距」**：
     - **明確大框框**：每一個步驟使用 `.bb-chk-step-card`（`2px solid #94A3B8` 粗框線、圓角 `10px`）搭配頂部標題橫列 `.bb-chk-step-hdr`（金色膠囊 `.bb-chk-step-num` `STEP n` 徽章＋標題）。
     - **1 / 3 白底 vs. 2 / 4 柔和底色（嚴禁五顏六色雜亂底色）**：`STEP 1` 與 `STEP 3` 維持純白底 `#FFFFFF`；`STEP 2` 與 `STEP 4` 統一套用單一柔和冷霧藍底 `.is-tinted` (`#F4F7FC`)，內部可按元件維持純白底 `#FFFFFF`。
     - **上下拉開間距不可緊靠**：外層容器 `.bb-step-stack` 垂直間距一律設定 `gap: 38px`，全程式各頁面（含嚮導、範本、編修區、彈窗等）步驟框與卡片垂直間距亦維持至少 `24px~38px`，確保各步驟框框之間保留寬裕呼吸空間。
     - **底部進度條流程箭頭**：`_renderProgressStrip` 各積木膠囊之間必須顯示 `➔` 流程箭頭，維持與右欄拖曳區一致的方向引導。

8. **查詢實戰 Excel Script 範例一律優先以 Peter (`SCRIPTS\perter_SCRIPT_11102026\`) 為主**：
   - 當使用者要求查詢或參考實戰 Centimani Excel Script 寫法（例如治具、SFIS、通訊、儀器、跳轉等）時，**必須優先檢索 `D:\PYTHON\自動化編寫EXCEL\SCRIPTS\perter_SCRIPT_11102026\`（Peter 範例）**，若在其中找不到對應範例才改查其他專案資料夾。

9. **互動提示氣泡一律採用「智慧左右靠邊 A3 2.5D 漫畫泡泡 ＋ SVG 動態虛線引線」規範**：
   - 全專案凡需要於滑鼠懸停時出現說明提示之按鈕、功能頁籤或卡片（包含彈窗內部、以及三個大手風琴功能內頁 `03 LOG` / `04 CODE` / `05 VERIFY` 等），**一律採用 A3 2.5D 漫畫說明泡泡**（`#FFFBEB` 底色、`2px solid #78350F` 邊框、`0 4px 0 #D97706` 陰影、黃色 `#FDE047` `★` 膠囊徽章＋彈跳入框動畫）搭配 `#appComicHookSvg` 橘色流動虛線引線箭頭與目標虛線框環。
   - **版面 0 佔高＆閃避鄰居**：氣泡以 `fit-content`（`max-width` 精簡包覆文字，禁止空泛拉滿全寬）自動選擇無鄰近按鈕之左／右側空白處（留 `36px` 間距，雙側皆窄時退為上下 `32px`），嚴禁跟隨游標在滑鼠正下方跳出黑框遮擋相鄰控制項，且嚴禁複讀按鈕字面（如「點擊執行『XX』」）；密集排卡區（如積木編排序列）則於序列下方保留精簡大小之固定 `#bbInspectorHelpBar` 以同款虛線連結。
