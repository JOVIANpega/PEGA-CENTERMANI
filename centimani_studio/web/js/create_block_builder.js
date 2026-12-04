// =========================================================================
// Centimani Studio - 0 -> 1 Visual Poker-Card Block Builder + Q&A Stepper
// =========================================================================
(function () {
  // 所有積木皆為極簡「圖示 + 2 字中文 + 2~4 碼簡短英文」（原本已是英文者維持原樣）
  const BUILDER_CATALOG = [
    {
      kind: 'group',
      icon: '📦',
      shortName: '群組',
      codeTag: 'GRP',
      name: '📦 群組',
      tier: 'common',
      exclusivePage: false,
      theme: '#FEF3C7',
      border: '#D97706',
      popTitle: '📦 機能群組方框（同一個 Phase 內混排多塊積木）',
      popDesc: '展開後可把 指令 / 等待 / 儀器 / 治具 / 比對 拖進同一個框內共用 1 個 Phase；收合時僅佔單一積木格。設定時自動依 #3.1、#3.2 逐頁一塊填寫。',
      popExample: '例：[ 📦 開機與電流檢查 ] ➔ (指令 + 等待 + PPH1503)'
    },
    {
      kind: 'comm_cmd',
      icon: '💬',
      shortName: '指令',
      codeTag: 'CMD',
      name: '💬 指令',
      tier: 'common',
      exclusivePage: false,
      theme: '#EFF6FF',
      border: '#3B82F6',
      popTitle: '通訊指令與擷取 (UART / ADB / SSH / CMD)',
      popDesc: '透過 UART / SSH / ADB / CMD / Telnet 下指令，可檢查關鍵字（如 PASS）或貼上 Console 輸出、自動生成 WithinString / SplitString 擷取數值比對。',
      popExample: '例：UART@cat /etc/version ➔ 擷取版本比對'
    },
    {
      kind: 'delay',
      icon: '⏳',
      shortName: '等待',
      codeTag: 'DLY',
      name: '⏳ 等待',
      tier: 'common',
      exclusivePage: false,
      theme: '#F0FDF4',
      border: '#22C55E',
      popTitle: '獨立等待時間 (:Delay)',
      popDesc: '單獨插入一段時間等待（輸入毫秒會自動換算等幾秒），適合開機緩衝、放電或治具穩定，可依需要插入多塊。',
      popExample: '例：2000 ms（自動解讀為等 2 秒）'
    },
    {
      kind: 'tbd_stub',
      icon: '🔖',
      shortName: '佔位',
      codeTag: 'TBD',
      name: '🔖 佔位',
      tier: 'common',
      exclusivePage: false,
      theme: '#FFFBEB',
      border: '#D97706',
      popTitle: '🔖 待補測項佔位 (TBD · 僅 1 列 · 預設 Phase = -1)',
      popDesc: '確定日後要加測某項儀器或工站、但暫時未知詳細步驟時，先放 1 列合法的 :Delay,"10" 並預設 Phase = -1（執行時自動略過、不報錯、不影響 CT）。',
      popExample: '例：TBD - RF Power Meter（僅 1 列安全佔位）'
    },
    {
      kind: 'inst',
      icon: '🎛️',
      shortName: '儀器',
      codeTag: 'DEV',
      name: '🎛️ 儀器',
      tier: 'common',
      exclusivePage: true,
      theme: '#FEF2F2',
      border: '#EF4444',
      popTitle: '🔴 專屬設定頁｜外接儀器量測與人機控制',
      popDesc: '整合全部 40+ 款實機儀器（NI-6008 DAQ、電源 PS2005/PPH1503、聲學 RST、色光 FeasaLED、電錶、DIO6509、IQxel RF 等），有專用人機介面者預設優先顯示。',
      popExample: '例：NI6008 圖解接線 / RST 聲學 / PS2005 供電 / FeasaLED'
    },
    {
      kind: 'multi_sku',
      icon: '🏷️',
      shortName: 'SKU',
      codeTag: 'SKU',
      name: '🏷️ SKU',
      tier: 'common',
      exclusivePage: true,
      theme: '#FEF2F2',
      border: '#EF4444',
      popTitle: '🔴 專屬設定頁｜多 SKU / 品種分流 (4:P,F)',
      popDesc: '直接同頁設定 SFIS 欄位、工單名單 (69MO.txt) 或國別碼自動分流機種，決定哪些測項跳過與個別 DL/UL。',
      popExample: '例：整機 / 無電池 / 無 WiFi 三分支分流'
    },
    {
      kind: 'var_check',
      icon: '🔍',
      shortName: '比對',
      codeTag: 'LIM',
      name: '🔍 比對',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#ECFEFF',
      border: '#06B6D4',
      popTitle: '變數交叉比對與門檻檢查 (:GetVal / :CheckLimit)',
      popDesc: '進階後置檢查：拿前幾步已抓到的 $變數 與 SFIS／INI 標準值交叉互比 (:GetVal)，或補做數值上下限閘門 (:CheckLimit)。一般單步指令請直接於「💬 指令」內判讀。',
      popExample: '例：:GetVal,"$gMAC" 比對 @*(sfMAC)，或 :CheckLimit,"*(VCC_3V3)","3.15","3.45","%f"'
    },
    {
      kind: 'prompt_box',
      icon: '🙋',
      shortName: '提示',
      codeTag: 'MSG',
      name: '🙋 提示',
      tier: 'common',
      exclusivePage: false,
      theme: '#FFFBEB',
      border: '#F59E0B',
      popTitle: '作業員對話框與 YES/NO 確認 (:ShowConfirmBox)',
      popDesc: '跳出視窗引導作業員動作（插線、按 Reset、看燈號）。支援「好(OK)」、YES / NO 雙按鈕（No 直接判 FAIL 或跳分支）與輸入框掃副條碼。',
      popExample: '例：:ShowConfirmBox,"請確認藍燈是否亮起?","Yes;No"'
    },
    {
      kind: 'fixture',
      icon: '🗜️',
      shortName: '治具',
      codeTag: 'FIX',
      name: '🗜️ 治具',
      tier: 'common',
      exclusivePage: false,
      theme: '#F8FAFC',
      border: '#64748B',
      popTitle: '氣動治具與電源上電控制',
      popDesc: '設定氣動治具 COM Port (UARTF) 下壓延遲或 iPower 電源上電；若本測試站沒有治具，在問答頁選「無治具」或不加即可。',
      popExample: '例：UARTF@G 壓下治具並等待 3000ms'
    },
    {
      kind: 'isn',
      icon: '📊',
      shortName: '條碼',
      codeTag: 'ISN',
      name: '📊 條碼',
      tier: 'common',
      exclusivePage: false,
      theme: '#EFF6FF',
      border: '#2563EB',
      popTitle: 'ISN 條碼掃描規格（幾 Byte / 規則）',
      popDesc: '設定掃碼位數（幾 Byte）與字元規則；若站別不需要掃條碼（例如由指令讀取序號）可關閉掃碼或移除此卡。',
      popExample: '例：{ISN,15,[0-9A-F]}'
    },
    {
      kind: 'sfis_rw',
      icon: '🔐',
      shortName: 'get_SFIS',
      codeTag: 'rSFS',
      name: '🔐 get_SFIS',
      tier: 'common',
      exclusivePage: false,
      theme: '#FDF2F8',
      border: '#EC4899',
      popTitle: 'SFIS 讀取資料 (:SfGetVersion / :SfGetiMAC)',
      popDesc: '從 SFIS 系統讀取 MAC1 / 69PN / SNA 等欄位或即時連通實測，並支援 Ref 字串分段擷取。',
      popExample: '例：:SfGetVersion,"*(ISN)","ISN_BASEINFO","2","MAC1",""'
    },
    {
      kind: 'sfis_upload',
      icon: '📤',
      shortName: 'write_SFIS',
      codeTag: 'wSFS',
      name: '📤 write_SFIS',
      tier: 'common',
      exclusivePage: false,
      theme: '#FDF2F8',
      border: '#DB2777',
      popTitle: '回寫測試結果至 SFIS (:SfSaveLinkData)',
      popDesc: '將前面積木抓到的 $變數（如 IMEI / MAC / FW 版本 / HW）打包上傳至 SFIS 資料庫，支援下拉直接選取前面抓到的變數。',
      popExample: '例：:SfSaveLinkData,"SN1","*(gIMEI)"'
    },
    {
      kind: 'set_val',
      icon: '📝',
      shortName: '設值',
      codeTag: 'SET',
      name: '📝 設值',
      tier: 'common',
      exclusivePage: false,
      theme: '#F8FAFC',
      border: '#64748B',
      popTitle: '組裝／指定全域變數 (:SetVal)',
      popDesc: '用 :SetVal 設定或組合 $變數 值（例：將 $(MAC1)_$(SKU) 組成報告標籤，或設定預設值）。',
      popExample: '例：:SetVal,"$gFullTag","*(MAC1)_*(SKU)"'
    },
    {
      kind: 'ext_file',
      icon: '📄',
      shortName: '讀檔',
      codeTag: 'INI',
      name: '📄 讀檔',
      tier: 'common',
      exclusivePage: false,
      theme: '#F8FAFC',
      border: '#64748B',
      popTitle: '讀取外部 INI / TXT (:Utility.Rini / Rtxt)',
      popDesc: '從外部設定檔或對照表讀取數值到變數中。',
      popExample: '例：:Utility.Rini,".\\System\\config.ini","Scripts","Key"'
    },
    {
      kind: 'dll_call',
      icon: '⚙️',
      shortName: 'DLL',
      codeTag: 'DLL',
      name: '⚙️ DLL',
      tier: 'common',
      exclusivePage: false,
      theme: '#F8FAFC',
      border: '#475569',
      popTitle: '外部 DLL 掛載 / Ver1.65 Utility 工具呼叫',
      popDesc: '可掛載 AutLabs / 相機 / 治具 DLL（支援 Validation %SELF），或直接產出 Utility.GenDT / GetCOM / CFile / fChkSum / IMEIAPI / sChkSum CRC16 / 2Float / GetDevID。',
      popExample: '例：:CamPEGA.SFR / :autLabs.Upload / :Utility.IMEIAPI'
    },
    {
      kind: 'teardown',
      icon: '🧹',
      shortName: '清理',
      codeTag: 'P97',
      name: '🧹 清理',
      tier: 'common',
      exclusivePage: false,
      theme: '#FFF1F2',
      border: '#E11D48',
      popTitle: 'Phase 97/98/99 安全斷電與連線清理',
      popDesc: '無論前方 PASS 或 FAIL 都必跑的安全保護區 (ExecMode=3)：斷電、治具復位、關所有 COM Port，支援加開 98/99 分支。',
      popExample: '例：Phase 97 強制斷電 ＋ :Disconnect'
    },
    {
      kind: 'python',
      icon: '🐍',
      shortName: '腳本',
      codeTag: 'PY',
      name: '🐍 腳本',
      tier: 'common',
      exclusivePage: false,
      theme: '#F0FDF4',
      border: '#16A34A',
      popTitle: '呼叫外部 Python / Code 腳本 (.py)',
      popDesc: '透過 Windows CmdConsole 執行外部 python.exe（免做 DLL），並自動擷取終端機 print() 印出的數值比對。',
      popExample: '例：python.exe my_test.py "*(ISN)" ➔ 抓 RESULT='
    },
    {
      kind: 'ping',
      icon: '🌐',
      shortName: 'PING',
      codeTag: 'PING',
      name: '🌐 PING',
      tier: 'common',
      exclusivePage: false,
      theme: '#EFF6FF',
      border: '#0EA5E9',
      popTitle: '網路連通性 Ping 測試 (:Utility.Ping)',
      popDesc: '呼叫 :Utility.Ping 指定待測物 IP (DUTIP) 與電腦網卡 IP (PCIP) 驗證網路通暢。',
      popExample: '例：:Utility.Ping,"192.168.11.143","5000","192.168.11.3"'
    },
    // Advanced blocks (專用紫色視覺區分，與常用積木明確隔離)
    {
      kind: 'telnet_login',
      icon: '🔌',
      shortName: '登入',
      codeTag: 'TCP',
      name: '🔌 登入',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: 'Ziris TCP / Telnet 三步安全登入 (Port 23)',
      popDesc: '自動於 DUTs 建立 TCP ("TCP1") 連線，並依序生成 :Connect,"TCP1" ➔ :Delay,"500" ➔ 空行確認 @Ziris login: ➔ 送 root 確認 @#。',
      popExample: '例：無 SSH daemon 機台專屬 Telnet 登入序列'
    },
    {
      kind: 'usb_fw',
      icon: '🧷',
      shortName: '抓埠',
      codeTag: 'COM',
      name: '🧷 抓埠',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: 'USB 燒錄與動態抓 COM Port',
      popDesc: '使用 Utility.CMD 搭配 GetChainCOM 自動抓動態分配的 COM Port。',
      popExample: '例：Download 站 USB 燒錄自動偵測 Port'
    },
    {
      kind: 'subdev_finalgo',
      icon: '🔗',
      shortName: '同步',
      codeTag: 'SYNC',
      name: '🔗 同步',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: '多槽共用治具 FinalGo 同步',
      popDesc: '1 拖 4 站別使用 :ObtainSubDevice("DevUart") + FinalGo 同步四槽。',
      popExample: '例：四槽同步觸發共享治具繼電器'
    },
    {
      kind: 'sfis_bypass',
      icon: '🔀',
      shortName: '旁路',
      codeTag: 'BYP',
      name: '🔀 旁路',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: ':SfEnabled 雙路線自動旁路',
      popDesc: '產線連線跑 SFIS 取值，實驗室離線時自動改用預設值不擋測。',
      popExample: '例：:SfEnabled (Reply=1, EM=4:1,3)'
    },
    {
      kind: 'stream_flash',
      icon: '📡',
      shortName: '燒錄',
      codeTag: 'ROM',
      name: '📡 燒錄',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: '長輸出串流燒錄 (Prompt="!")',
      popDesc: '針對會不斷吐出進度字元的長耗時燒錄指令，防止超時誤判。',
      popExample: '例：大檔韌體燒錄長輸出監控'
    },
    {
      kind: 'add_attr',
      icon: '🏷️',
      shortName: '屬性',
      codeTag: 'ATTR',
      name: '🏷️ 屬性',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: '動態綁定連線／裝置屬性 (:AddAttribute)',
      popDesc: '執行時期透過 :AddAttribute 修改連線（例如將偵測到的 COM Port 動態綁定給 UART）。',
      popExample: '例：:AddAttribute,"UART","COM","*(comPort)"'
    },
    {
      kind: 'math_opr',
      icon: '🧮',
      shortName: '運算',
      codeTag: 'MATH',
      name: '🧮 運算',
      tier: 'advanced',
      exclusivePage: false,
      theme: '#DDD6FE',
      border: '#7C3AED',
      popTitle: '進階變數運算與進制轉換 (:SetOprVal / :SetCdtiVal / :Utility.ConVersion)',
      popDesc: '支援 Hex/Dec/Asc 進制轉換 (ConVersion H2D)、公式運算 (SetOprVal A-B)、條件賦值 (SetCdtiVal) 與四則運算 (Utility.MATH)，並可直接掛載 Validation 門檻檢查。',
      popExample: '例：:Utility.ConVersion,"H2D","*(Hex)" ➔ :SetOprVal,"DIFF","*(P1)-*(P2)"'
    }
  ];

  const META_BY_KIND = {
    start: {
      kind: 'start',
      icon: '🟢',
      shortName: '開始',
      codeTag: 'TOP',
      name: '🟢 開始',
      fixed: true,
      exclusivePage: false,
      theme: '#F1F5F9',
      border: '#64748B',
      popTitle: '🟢 測試開始（灰階固定起點，無法拖曳/刪除）',
      popDesc: '設定此測試包的專案名稱 (Project)、測試站別 (Station)、並行槽位數 (1/2/4 槽) 與全域 Debug/SFIS 基礎環境。',
    },
    end: {
      kind: 'end',
      icon: '🏁',
      shortName: '結束',
      codeTag: 'OUT',
      name: '🏁 結束',
      fixed: true,
      exclusivePage: false,
      theme: '#F1F5F9',
      border: '#64748B',
      popTitle: '🏁 測試結束（灰階固定終點，無法拖曳/刪除）',
      popDesc: '標記整個測試流程的終止護欄，設定啟動站別模式 (StationName) 與無硬體試跑 (Phase = -1) 並確認產出。',
    },
    sfis_route: {
      kind: 'sfis_route',
      icon: '🛡️',
      shortName: 'chkRoute',
      codeTag: 'ROUT',
      name: '🛡️ chkRoute',
      fixed: true,
      exclusivePage: false,
      theme: '#FDF2F8',
      border: '#DB2777',
      popTitle: '🛡️ 開局條碼顯示與 SFIS CheckRoute（右欄固定積木）',
      popDesc: '預設固定於測試流程開頭：顯示掃入的 ISN、清空殘留 COM Port 並設定 SFIS 廠區/離線模式與 :SfCheckRoute 路由驗證。',
      popExample: '例：:ShowISN,"*(ISN)" ➔ :SfCheckRoute'
    }
  };
  BUILDER_CATALOG.forEach((b) => { META_BY_KIND[b.kind] = b; });
  // Backward compatibility metadata when loading legacy/imported sequences (already merged into 'inst' in palette)
  const _LEGACY_INST_META = {
    acoustic_rst: { kind: 'acoustic_rst', icon: '🔊', shortName: '聲學', codeTag: 'RST', name: '🔊 聲學', tier: 'common', exclusivePage: false, theme: '#F0FDFA', border: '#0D9488', popTitle: 'Acoustic TrustSystem 聲學分析 (RST.dll)', popDesc: '透過 RST.dll 驅動 TrustSystem 13.0，支援於「儀器」分頁直接挑選 RST 設定。' },
    psu_ps2005: { kind: 'psu_ps2005', icon: '⚡', shortName: '供電', codeTag: 'PSU', name: '⚡ 供電', tier: 'common', exclusivePage: false, theme: '#FFFBEB', border: '#D97706', popTitle: 'PSU 程控電源上電與電流量測 (PS2005)', popDesc: '透過 PSS2005.dll 供電與量測電流，支援於「儀器」分頁直接挑選 PS2005 設定。' },
    feasa_led: { kind: 'feasa_led', icon: '💡', shortName: '色光', codeTag: 'LED', name: '💡 色光', tier: 'advanced', exclusivePage: false, theme: '#DDD6FE', border: '#7C3AED', popTitle: 'Feasa LED 光學檢測 (FeasaLED)', popDesc: '支援於「儀器」分頁直接挑選 FeasaLED 設定。' }
  };
  Object.keys(_LEGACY_INST_META).forEach((k) => { if (!META_BY_KIND[k]) META_BY_KIND[k] = _LEGACY_INST_META[k]; });

  function _bbBlockIconHtml(meta, sizePx, isInline) {
    const k = String((meta && meta.kind) || '');
    const sz = Number(sizePx) || 28;
    const hPx = Math.round(sz * 0.78);
    const va = isInline ? 'vertical-align:-3px;' : 'vertical-align:middle;';
    const wrap = (inner) => `<svg viewBox="0 0 36 28" width="${sz}" height="${hPx}" aria-hidden="true" style="display:inline-block;${va}flex-shrink:0;">${inner}</svg>`;
    if (k === 'isn') {
      return wrap('<rect x="1" y="1" width="34" height="26" rx="4" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.8"/><g fill="#0F172A"><rect x="4.5" y="5" width="2.2" height="17"/><rect x="8" y="5" width="1.2" height="17"/><rect x="10.5" y="5" width="3.2" height="17"/><rect x="15" y="5" width="1.3" height="17"/><rect x="17.8" y="5" width="2" height="17"/><rect x="21.2" y="5" width="3" height="17"/><rect x="25.8" y="5" width="1.2" height="17"/><rect x="28.3" y="5" width="2.6" height="17"/></g><line x1="2.8" y1="13.5" x2="33.2" y2="13.5" stroke="#EF4444" stroke-width="1.8" stroke-linecap="round"/>');
    }
    if (k === 'inst') {
      return wrap('<rect x="1.5" y="2" width="33" height="24" rx="4" fill="#334155" stroke="#0F172A" stroke-width="1.6"/><rect x="4" y="4.8" width="19" height="14" rx="2" fill="#042F2E" stroke="#14B8A6" stroke-width="1.2"/><polyline points="5.5,12 9,12 11,7 14,17 16.5,9 18.5,12 21.5,12" fill="none" stroke="#2DD4BF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="28.5" cy="9" r="3" fill="#CBD5E1" stroke="#0F172A" stroke-width="1.1"/><line x1="28.5" y1="9" x2="30.2" y2="7.3" stroke="#0F172A" stroke-width="1.2" stroke-linecap="round"/><circle cx="26.5" cy="17" r="2" fill="#EF4444"/><circle cx="31" cy="17" r="2" fill="#0F172A" stroke="#94A3B8" stroke-width="0.9"/><rect x="5" y="21" width="6" height="2.2" rx="1" fill="#38BDF8"/><rect x="13" y="21" width="6" height="2.2" rx="1" fill="#FBBF24"/>');
    }
    if (k === 'multi_sku') {
      return wrap('<rect x="2.5" y="3" width="15" height="9.5" rx="2.5" fill="#DBEAFE" stroke="#2563EB" stroke-width="1.5"/><text x="10" y="10" text-anchor="middle" font-size="6.4" font-weight="900" font-family="Consolas,monospace" fill="#1E3A8A">SKU</text><path d="M17.5 8 H22.5 V6 H26 M22.5 8 V20 H26" fill="none" stroke="#64748B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="24.5" y="2.5" width="9.5" height="7" rx="2" fill="#DCFCE7" stroke="#16A34A" stroke-width="1.4"/><circle cx="29.2" cy="6" r="1.5" fill="#16A34A"/><rect x="24.5" y="16.5" width="9.5" height="7" rx="2" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.4"/><rect x="26.8" y="19" width="4.8" height="2" rx="0.8" fill="#DC2626"/><rect x="2.5" y="16" width="15" height="9" rx="2.5" fill="#FEF3C7" stroke="#D97706" stroke-width="1.4"/><line x1="5.5" y1="20.5" x2="14.5" y2="20.5" stroke="#B45309" stroke-width="1.6" stroke-linecap="round"/>');
    }
    if (k === 'fixture') {
      return wrap('<rect x="13" y="2" width="10" height="5" rx="1.5" fill="#64748B" stroke="#334155" stroke-width="1.3"/><rect x="16.5" y="7" width="3" height="5" fill="#94A3B8"/><rect x="7" y="12" width="22" height="3.5" rx="1.2" fill="#475569"/><line x1="9" y1="7.5" x2="9" y2="20" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/><line x1="27" y1="7.5" x2="27" y2="20" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/><rect x="11" y="17.2" width="14" height="3" rx="1" fill="#22C55E" stroke="#15803D" stroke-width="1"/><rect x="4" y="20.5" width="28" height="5.5" rx="2" fill="#334155" stroke="#0F172A" stroke-width="1.3"/>');
    }
    if (k === 'dll_call') {
      return wrap('<rect x="2.5" y="5" width="21" height="19" rx="3.5" fill="#1E293B" stroke="#334155" stroke-width="1.5"/><text x="13" y="17.2" text-anchor="middle" font-size="8.2" font-weight="900" font-family="Consolas,monospace" fill="#38BDF8">DLL</text><circle cx="26.5" cy="10" r="6" fill="#F59E0B" stroke="#78350F" stroke-width="1.4"/><circle cx="26.5" cy="10" r="2.2" fill="#FFFBEB"/><path d="M26.5 2.5V4.5 M26.5 15.5V17.5 M19 10H21 M32 10H34 M21.2 4.7L22.6 6.1 M30.4 13.9L31.8 15.3 M31.8 4.7L30.4 6.1 M22.6 13.9L21.2 15.3" stroke="#78350F" stroke-width="1.7" stroke-linecap="round"/>');
    }
    return _esc((meta && meta.icon) || '🧩');
  }

  function _blockLabelText(meta) {
    if (!meta) return '';
    const sn = String(meta.shortName || '').trim();
    if (BB_STATE && BB_STATE.englishMode) {
      if (sn && /^[\x00-\x7F]+$/.test(sn)) return sn;
      return String(meta.codeTag || sn || meta.kind || '').trim();
    }
    return String(sn || meta.codeTag || meta.kind || '').trim();
  }

  function _esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function _formatMsReadable(rawMs) {
    const n = Number(rawMs);
    if (!Number.isFinite(n) || n <= 0) return '請輸入正數毫秒';
    if (n >= 60000) {
      const mins = Math.floor(n / 60000);
      const remSec = Number(((n % 60000) / 1000).toFixed(2));
      return remSec > 0 ? `等 ${mins} 分 ${remSec} 秒` : `等 ${mins} 分鐘`;
    }
    const sec = Number((n / 1000).toFixed(3));
    return `等 ${sec} 秒`;
  }
  window.bbFormatMsReadable = _formatMsReadable;

  let _uidSeq = 1;
  function _newUid() { return 'blk_' + (_uidSeq++); }

  function _defaultConfigForKind(kind) {
    const base = { post_delay_enabled: false, post_delay_sec: '0.5' };
    switch (kind) {
      case 'start':
        return { project: 'PEGA_NEW', station: 'MB', dut_count: 1, debug_mode: '1', sfis_enable: '0' };
      case 'isn':
        return { enable_scan: true, barcode_name: 'ISN', isn_len: '17', isn_pattern: '[0-9A-F]' };
      case 'sfis_route':
        return Object.assign({}, base, {
          sfis_mode: 'offline',
          use_phase0: true,
          require_uart: true,
          plant_id: 'TY3_PROD',
          tsp: 'PEGA,2',
          weblink: 'http://pxd-sftsp-n3.sfis.pegatroncorp.com/SFISWebService/SFISTSPWebService.asmx',
          login_id: '',
          date_isn: '111111111111111',
          enable_chkroute: true,
          chkroute_title: '0,CheckRoute',
          chkroute_exec_mode: '8',
          chkroute_waiting: '2000'
        });
      case 'comm_cmd':
        return Object.assign({}, base, {
          protocol: 'uart', title: 'Check UART & FW Version', port: 'COM4', ssh_user: 'root', ssh_pass: '', dut_ip: '192.168.11.143',
          app_alias: 'CmdConsole', app_conn: '', cmd_exe: '{0}\\SPT_repeater.exe', cmd_args: '-AckSWDL *(sfUUID),olympus', cmd_show: 'ON', cmd_extra: '5',
          conn_action: 'send', keep_open: false,
          command: 'cat /etc/version', end_prompt: '#', waiting: '5000', retry: '3',
          extract_mode: 'within', reply_keyword: 'PASS',
          sample_log: 'root@DUT:~# cat /etc/version\nFW version=1.0.0_release\nroot@DUT:~#',
          left_delim: 'version=', right_delim: '\\n', split_sep: ':', split_idx: '1', sub_start: '0', sub_len: '8',
          var_name: 'DUT_FW', val_type: '%s', expect_min: '1.0.0_release', expect_max: '', use_ini_var: false
        });
      case 'delay':
        return { ms: '2000', note: '等待開機與供電穩定' };
      case 'tbd_stub':
        return Object.assign({}, base, { phase_role: '-1', title: 'TBD - 待補測項', note: '待補測項佔位（尚未填入實機步驟）' });

      case 'prompt_box':
        return Object.assign({}, base, { prompt_mode: 'yes_no', title: 'Operator Confirm', message: '請確認待測物藍燈是否正常亮起？', ok_label: '好(OK)', yes_label: 'Yes', no_label: 'No', no_policy: 'fail', var_name: 'ScanSub', min_len: '1', max_len: '32', img_file: 'Loimage.gif', pair_close: false, delay_ms: '1500' });
      case 'var_check':
        return Object.assign({}, base, { title: 'Check Limit', check_preset: 'num_limit', var_name: 'VCC_3V3', check_mode: 'limit', val_type: '%f', dl: '3.15', ul: '3.45', expect_str: 'PASS', exact_match: false, use_ini_var: false });
      case 'inst':
        return Object.assign({}, base, {
          inst_mode: 'ni6009', inst_name: 'NI6008', title_name: 'Measure Voltage Test', dl_val: '3.15', ul_val: '3.45',
          mode: 'RSE', sample_ms: '1000', dev_id: 'Dev1',
          channels: [{ ch: 0, name: 'VCC_5V', dl: '4.75', ul: '5.25' }, { ch: 1, name: 'VCC_3V3', dl: '3.15', ul: '3.45' }],
          rf_engine: 'iqxel', include_tx_cal: true, include_tx_pl: false, tx_index: '21', xta_index: '1E', of_data: 'D5', use_slot_switch: true,
          settings_str: '192.168.100.254,1,2,1,60000,PathLoss.ini',
          tx_tests: [{ channel: '6', bw: '20', mcs: '7', antenna: '1', target_pwr: '15', pwr_min: '13', pwr_max: '17', evm_min: '-50', evm_max: '-28' }],
          rx_tests: [{ channel: '6', bw: '20', mcs: '7', antenna: '1', rx_level: '-59' }]
        });
      case 'set_val':
        return Object.assign({}, base, { title: 'Set Variable Value', var_name: 'gTag', value_expr: '*(ISN)' });
      case 'add_attr':
        return Object.assign({}, base, { title: 'Bind Dynamic Attribute', target: 'UART', attr_key: 'COM', attr_val: '*(comPort)' });
      case 'multi_sku':
        return { sku_wizard: null };
      case 'fixture':
        return Object.assign({}, base, {
          fixture_type: 'none',
          fx_preset: 'uartf_g',
          fx_alias: 'UARTF',
          ini_var: 'PCUART_fixture_1',
          com_port: 'COM8',
          baud_rate: '9600',
          char_mode: 'ascii',
          skip_connect: false,
          dynamic_com: false,
          fx_cmd: 'G\\r\\n',
          fx_reply: '',
          delay_ms: '3000',
          fx_cmds: [{ cmd: 'G\\r\\n', reply: '', fmt: 'ASCII', delay_ms: '3000' }],
          auto_release: true,
          auto_release_cmd: 'F\\r\\n',
          auto_release_reply: '',
          title: 'Fixture Down'
        });
      case 'acoustic_rst':
        return Object.assign({}, base, {
          title: 'Acoustic SPL Test',
          ts_phase: 'RECMIC',
          parse_tool: 'TrustSystem_Return_Tool.exe',
          ret_var: 'TS_SPL',
          dl: '50.0',
          ul: '105.0',
          test_id: 'IOSP126'
        });
      case 'psu_ps2005':
        return Object.assign({}, base, {
          title: 'PS2005 Power On',
          inst_name: 'PS2005-1',
          gpib_addr: 'GPIB0::4::INSTR',
          voltage: '5',
          current: '4',
          delay_ms: '1000',
          measure_curr: true,
          curr_var: 'bootCurr',
          curr_dl: '0.05',
          curr_ul: '2.5'
        });
      case 'telnet_login':
        return Object.assign({}, base, {
          title: 'Telnet Login',
          conn_name: 'TCP1',
          pc_ip: '192.168.11.3',
          dut_ip: '192.168.11.143',
          port: '23',
          delay_ms: '500',
          login_prompt: '@Ziris login:',
          login_user: 'root',
          shell_prompt: '@#'
        });
      case 'feasa_led':
        return Object.assign({}, base, {
          title: 'Feasa LED Color',
          driver_mode: 'devuart',
          inst_name: 'DevUart',
          channel: '01',
          capture_level: '2',
          wait_ms: '1500',
          wave_var: 'LED_Wave',
          wave_dl: '515',
          wave_ul: '545',
          int_var: 'LED_Int',
          int_dl: '500',
          int_ul: '99999'
        });
      case 'sfis_rw':
        return Object.assign({}, base, {
          rw_mode: 'get_version', title: 'SFIS Get MAC', table_name: 'ISN_BASEINFO',
          field_name: 'MAC1', var_name: 'sfMAC', label_len: '12', save_value: '*(sfMAC)',
          sfis_scenario: 'raw_mac', ref_col_idx: '2', chk_data2: '',
          ref_slice_mode: 'raw', ref_split_sep: ',', ref_split_idx: '0',
          ref_sub_start: '0', ref_sub_len: '12', ref_left: '', ref_right: ';',
          sample_sfis_reply: '001122334455'
        });
      case 'sfis_upload':
        return Object.assign({}, base, { title: 'Update SFIS', items: [{ field: 'SN1', var_name: 'DUT_FW' }] });
      case 'dll_call':
        return Object.assign({}, base, {
          dll_mode: 'utility', title: 'Utility Step', util_action: 'gen_dt', dt_fmt: 'yyyyMMddhhmmss', var_name: 'sDATE1',
          dll_file: 'AutLabs.dll', dll_alias: 'autLabs', init_arg: '*$(AL_Alias),ON,ON', send_cmd: ':autLabs.Active,"*(ISN)","1","Step"',
          al_action: 'init', al_label: 'Step', upload_tag: 'Station Image', rb_action: 'init_query', cam_action: 'SFR', cam_fmt: 'h264',
          chk_proj: 'Olympus', chk_key: 'M8_Path', dl: '0', ul: '2',
          reply: '0', ref: '', validation: '', port_id: '*$(PortID)', com_idx: '1', target_alias: 'LinuxUART',
          src_path: '.\\capture\\shot.bmp', dst_path: '.\\Record\\shot.bmp', file_dir: '.\\API', file_name: 'sample.ini', expect_md5: '*$(sampleMD5)', img_file: 'Loimage.gif'
        });
      case 'python':
        return Object.assign({}, base, { python_path: 'D:\\PythonScript', script_name: 'my_test.py', result_prefix: 'RESULT=', min_val: '0.0', max_val: '100.0' });
      case 'ping':
        return Object.assign({}, base, { dut_ip: '192.168.11.143', pc_ip: '192.168.11.3', timeout_ms: '5000' });
      case 'ext_file':
        return Object.assign({}, base, { file_mode: 'rini', title: 'Read INI Config', file_path: '.\\System\\config.ini', section: 'Scripts', key: 'TargetKey', var_name: 'gExtVal', rini_batch: [] });
      case 'math_opr':
        return Object.assign({}, base, {
          opr_mode: 'set_opr_val', title: 'Calculate Variable', var_name: 'DUT_DIFF',
          expr: '*(P1)-*(P2)', conv_mode: 'H2D', src_expr: '*(rawHex)',
          var1: '*(P1)', op: '>', var2: '0', true_val: '1', reply: '0',
          validation_enabled: false, val_var: 'DUT_DIFF', val_type: '%f', dl: '-10', ul: '10', use_ini_var: false
        });
      case 'group':
        return {
          title: '自訂機能群組',
          collapsed: false,
          phase_role: 'normal',
          same_phase: false,
          title_run_mode: '0',
          retry: '0',
          children: [
            { uid: _newUid(), kind: 'comm_cmd', configured: false, config: _defaultConfigForKind('comm_cmd') },
            { uid: _newUid(), kind: 'delay', configured: true, config: _defaultConfigForKind('delay') }
          ]
        };
      case 'teardown':
        return { teardown_mode: '97_only', include_autlabs: false, include_robot: false, include_powerswitch_off: false, include_fixture_up: false, include_uart_disconnect: false };
      case 'end':
        return { confirmed: true };
      default:
        return Object.assign({}, base);
    }
  }

  const BB_STATE = {
    view: 'stack', // 'stack' | 'qa' | 'export'
    paletteTab: 'common', // 'common' | 'advanced'
    showAdvanced: false,
    englishMode: false,
    qaShowAdv: false,
    chkRouteTechOpen: false,
    commMoreProtoOpen: false,
    fxDetailOpen: false,
    varCheckTipOpen: false,
    livePreviewOpen: false,
    livePreviewShowAllRows: false,
    instSummaryOpen: true,
    instSummaryShowAll: false,
    iniPreviewOpen: false,
    stripExpandGroups: false,
    sfisProfilesLoaded: false,
    fullscreen: false,
    splitLeftPx: 320,
    userResizedSplit: false,
    qaIdx: 0,
    dragSrcType: null,
    dragKind: null,
    dragStackIdx: -1,
    dragGroupIdx: -1,
    dragChildIdx: -1,
    catalogInsts: null,
    instFilter: 'USABLE',
    rfIntentFilter: 'all',
    instSearch: '',
    instListCollapsed: false,
    stack: [
      { uid: _newUid(), kind: 'start', configured: true, config: _defaultConfigForKind('start') },
      { uid: _newUid(), kind: 'isn', configured: true, config: _defaultConfigForKind('isn') },
      { uid: _newUid(), kind: 'sfis_route', configured: false, config: _defaultConfigForKind('sfis_route') },
      { uid: _newUid(), kind: 'comm_cmd', configured: false, config: _defaultConfigForKind('comm_cmd') },
      { uid: _newUid(), kind: 'teardown', configured: false, config: _defaultConfigForKind('teardown') },
      { uid: _newUid(), kind: 'end', configured: true, config: _defaultConfigForKind('end') }
    ],
    exportOpts: {
      station_name_mode: 'fixed',
      no_hw_phase_pause: false,
      run_syntax_check: true
    }
  };
  window.BB_STATE = BB_STATE;

  function _summarizeBlock(item) {
    const c = item.config || {};
    const dNote = (c.post_delay_enabled && Number(c.post_delay_sec) > 0) ? ` · +${c.post_delay_sec}s` : '';
    switch (item.kind) {
      case 'start':
        return `${c.project || 'PEGA_NEW'}/${c.station || 'MB'} (${c.dut_count || 1}槽)`;
      case 'isn':
        return c.enable_scan === false ? '免掃條碼' : `${c.barcode_name || 'ISN'} ${c.isn_len || '不限'}碼`;
      case 'sfis_route':
        if (c.sfis_hmi_bundle && Array.isArray(c.sfis_hmi_bundle.items) && c.sfis_hmi_bundle.items.length) {
          return `SFIS堆疊(${c.sfis_hmi_bundle.items.length}步)${dNote}`;
        }
        return (c.sfis_mode === 'online' ? `線上(${c.tsp || 'PEGA,2'})` : '工程離線') + (c.use_phase0 === false ? '[P1+]' : '[P0]') + dNote;
      case 'comm_cmd':
        if (c.protocol === 'util_cmd') return `Utility.CMD:${(c.cmd_exe || '').slice(0, 12)}${dNote}`;
        if (c.protocol === 'cmd') return `${c.app_alias || 'CmdConsole'}@${(c.command || '').slice(0, 12)}${dNote}`;
        return `${String(c.protocol || 'uart').toUpperCase()}@${(c.command || '').slice(0, 14)}${dNote}`;
      case 'delay':
        return `${c.ms || 2000}ms (${_formatMsReadable(c.ms || 2000)})`;
      case 'tbd_stub':
        return `TBD:${String(c.title || '待補測項').replace(/^TBD\s*[-:]\s*/i, '').slice(0, 10)}${dNote}`;

      case 'prompt_box':
        return (c.prompt_mode === 'yes_no' ? 'YES/NO' : c.prompt_mode === 'input' ? '掃副條碼' : 'OK確認') + dNote;
      case 'var_check':
        return (c.check_mode === 'string' ? `$${c.var_name}` : `${c.dl}~${c.ul}`) + dNote;
      case 'inst':
        if (c.inst_mode === 'multi_queue' && Array.isArray(c.inst_queue) && c.inst_queue.length) {
          return `${c.inst_queue.map(q => q.inst_name).join('+')}${dNote}`;
        }
        if (c.inst_mode === 'ni6009') return `NI-6008 (${(c.channels || []).length}ch)${dNote}`;
        if (c.inst_mode === 'rf') return `${c.inst_name || 'IQxel'}${dNote}`;
        return `${c.inst_name || '未選'}${dNote}`;
      case 'multi_sku': {
        const sk = c.sku_wizard || (window.STATE && window.STATE.createSkuConfig);
        return (sk && sk.enabled) ? `${(sk.sku_branches || []).length}支SKU` : '待設定';
      }
      case 'fixture':
        return (c.fixture_type === 'none' ? '無治具' : `${c.delay_ms}ms`) + dNote;
      case 'acoustic_rst':
        return `${c.ts_phase || 'RECMIC'} (${c.dl || '50'}~${c.ul || '105'})${dNote}`;
      case 'psu_ps2005':
        return `${c.voltage || '5'}V/${c.current || '4'}A${c.measure_curr ? ` (${c.curr_var || 'bootCurr'})` : ''}${dNote}`;
      case 'telnet_login':
        return `${c.conn_name || 'TCP1'}:${c.port || '23'} (${c.login_user || 'root'})${dNote}`;
      case 'feasa_led':
        return `Ch${c.channel || '01'} (${c.wave_dl || '515'}~${c.wave_ul || '545'}nm)${dNote}`;
      case 'sfis_rw':
        if (c.sfis_hmi_bundle && Array.isArray(c.sfis_hmi_bundle.items) && c.sfis_hmi_bundle.items.length) {
          return `SFIS堆疊(${c.sfis_hmi_bundle.items.length}步)${dNote}`;
        }
        return `${c.field_name || 'MAC1'}${dNote}`;
      case 'sfis_upload':
        return `寫回 ${(c.items || []).length || 1} 欄${dNote}`;
      case 'python':
        return `${c.script_name || 'my_test.py'}${dNote}`;
      case 'ping':
        return `${c.dut_ip || '192.168.11.143'}${dNote}`;
      case 'ext_file':
        return `${c.key || c.file_path || ''}${dNote}`;
      case 'set_val':
        return `$${c.var_name || 'gTag'}=${(c.value_expr || '').slice(0, 12)}${dNote}`;
      case 'add_attr':
        return `${c.target || 'UART'}.${c.attr_key || 'COM'}${dNote}`;
      case 'group': {
        const chs = Array.isArray(c.children) ? c.children : [];
        return `${c.title || '機能群組'} (${chs.length}塊共用Phase)`;
      }
      case 'math_opr':
        return `$${c.var_name || 'DUT_DIFF'} (${c.opr_mode || 'set_opr_val'})${dNote}`;
      case 'dll_call':
        return (c.dll_mode === 'utility' ? `Utility.${c.util_action || 'gen_dt'}` : `${c.dll_alias || 'DLL'}.${c.title || ''}`) + dNote;
      case 'teardown':
        return c.teardown_mode === '97_98_99' ? '97 + 98/99' : 'Phase 97';
      case 'end':
        return BB_STATE.exportOpts.no_hw_phase_pause ? '無硬體試跑' : '標準匯出';
      default:
        return '標準模板';
    }
  }

  let _popListenersBound = false;
  function _ensureStylesAndPop() {
    if (!document.getElementById('bbStyles')) {
      const st = document.createElement('style');
      st.id = 'bbStyles';
      st.textContent = `
        .bb-fullscreen-shell { position:fixed !important; inset:10px !important; z-index:950 !important; background:#F8FAFC !important; border:2px solid #2563EB !important; border-radius:12px !important; padding:14px !important; overflow-y:auto !important; box-shadow:0 24px 64px rgba(15,23,42,0.45) !important; }
        .bb-split-container { display:flex; align-items:stretch; gap:0; min-height:460px; height:calc(100vh - 152px); }
        .bb-fullscreen-shell .bb-split-container { height:calc(100vh - 102px); }
        .bb-left-pane { flex:0 0 auto; background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:10px; padding:10px; box-sizing:border-box; height:100%; overflow-y:auto; }
        .bb-splitter { flex:0 0 10px; cursor:col-resize; display:flex; align-items:center; justify-content:center; user-select:none; transition:background 0.12s; border-radius:6px; margin:0 2px; }
        .bb-splitter:hover, .bb-splitter.dragging { background:#BAE6FD; }
        .bb-splitter-bar { width:3px; height:44px; border-radius:999px; background:#94A3B8; }
        .bb-right-pane { flex:1 1 0%; min-width:260px; background:#FAF5FF; border:1.5px dashed #C084FC; border-radius:10px; padding:12px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between; height:100%; overflow-y:auto; }
        /* 直立積木方格（左欄 3 列網格 & 右欄橫向串接共用完全相同尺寸，隨 --app-scale 等比縮放） */
        .bb-poker-grid { display:grid; grid-template-columns:repeat(3, minmax(calc(82px * var(--app-scale, 1)), 1fr)); gap:8px; justify-content:stretch; }
        .bb-poker-grid .bb-poker-card { width:100%; min-width:0; }
        .bb-poker-track { display:flex; flex-wrap:wrap; align-items:center; gap:5px; }
        .bb-poker-card { width:calc(88px * var(--app-scale, 1)); height:calc(108px * var(--app-scale, 1)); min-width:calc(88px * var(--app-scale, 1)); min-height:calc(108px * var(--app-scale, 1)); box-sizing:border-box; border-radius:9px; padding:5px 5px 5px 5px; border:1.5px solid #CBD5E1; border-top:4px solid #3B82F6; background:#FFFFFF; display:flex; flex-direction:column; align-items:center; justify-content:space-between; text-align:center; transition:all 0.14s ease; user-select:none; position:relative; }
        .bb-poker-card.palette-card { cursor:grab; }
        .bb-poker-card:hover { background:#E0F2FE; border-color:#38BDF8; transform:translateY(-2px); box-shadow:0 4px 10px rgba(14,165,233,0.18); }
        .bb-poker-card.is-red { background:#FEF2F2; border-color:#EF4444; border-top-color:#DC2626; }
        .bb-poker-card.is-red:hover { background:#FEE2E2; border-color:#DC2626; box-shadow:0 4px 12px rgba(220,38,38,0.22); }
        .bb-poker-card.is-adv { background:#DDD6FE; border-color:#7C3AED; border-top-color:#6D28D9; }
        .bb-poker-card.is-adv:hover { background:#C4B5FD; border-color:#5B21B6; box-shadow:0 4px 12px rgba(109,40,217,0.26); }
        .bb-poker-card.is-adv .bb-poker-plus { background:#FFFFFF; border-color:#8B5CF6; color:#4C1D95; }
        .bb-poker-card.is-adv .bb-poker-plus:hover { background:#6D28D9; border-color:#4C1D95; color:#FFFFFF; }
        .bb-adv-zone { margin-top:4px; padding:10px; border-radius:10px; border:2px solid #7C3AED; background:#EDE9FE; }
        .bb-adv-zone-hdr { display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:8px; }
        .bb-pal-tabs { display:flex; align-items:center; gap:5px; }
        .bb-pal-tab { cursor:pointer; padding:5px 10px; border-radius:8px; font-size:0.9rem; font-weight:900; border:1.5px solid #CBD5E1; background:#F8FAFC; color:#334155; transition:all 0.14s ease; white-space:nowrap; }
        .bb-pal-tab:hover { background:#E0F2FE; border-color:#38BDF8; color:#0369A1; }
        .bb-pal-tab.active { background:#EFF6FF; border-color:#2563EB; color:#1D4ED8; box-shadow:0 2px 6px rgba(37,99,235,0.16); }
        .bb-pal-tab.adv:hover { background:#EDE9FE; border-color:#A78BFA; color:#5B21B6; }
        .bb-pal-tab.adv.active { background:#DDD6FE; border-color:#7C3AED; color:#4C1D95; box-shadow:0 2px 6px rgba(109,40,217,0.2); }
        .bb-card-title-row { display:inline-flex; align-items:center; justify-content:center; max-width:100%; padding:0 2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .bb-adv-corner { position:absolute; top:3px; right:4px; font-family:Consolas, monospace; font-size:0.74rem; font-weight:900; color:#FFFFFF; background:#6D28D9; padding:0 4px; border-radius:4px; line-height:1.25; }
        .bb-poker-card.is-fixed { filter:grayscale(100%); background:#E2E8F0 !important; border:1.5px dashed #94A3B8 !important; border-top:4px solid #64748B !important; opacity:0.86; }
        .bb-poker-card.is-fixed:hover { filter:grayscale(25%); background:#F1F5F9 !important; opacity:1; }
        .bb-poker-card.drag-over-card { outline:2.5px dashed #2563EB; background:#DBEAFE !important; transform:scale(1.04); }
        .bb-poker-plus { width:100%; min-height:1.45em; padding:1px 0; border-radius:5px; border:1px solid #94A3B8; background:#F8FAFC; color:#0F172A; font-weight:900; font-size:0.95rem; line-height:1; cursor:pointer; transition:all 0.12s; }
        .bb-poker-plus:hover { background:#2563EB; border-color:#1D4ED8; color:#FFFFFF; }
        .bb-poker-card.is-red .bb-poker-plus { background:#FFFFFF; border-color:#FCA5A5; color:#991B1B; }
        .bb-poker-card.is-red .bb-poker-plus:hover { background:#DC2626; border-color:#991B1B; color:#FFFFFF; }
        .bb-drop-slot-v { width:20px; height:calc(96px * var(--app-scale, 1)); border-radius:6px; display:flex; align-items:center; justify-content:center; color:#7C3AED; font-weight:900; font-size:0.95rem; border:1.5px dashed transparent; transition:all 0.14s ease; flex-shrink:0; }
        .bb-drop-slot-v.drag-over { width:34px; background:#DBEAFE; border-color:#2563EB; color:#1D4ED8; }
        .bb-snake-wrap { display:flex; flex-direction:column; gap:2px; align-items:flex-start; }
        .bb-snake-grid-row { display:grid; align-items:center; gap:4px; }
        .bb-drop-slot-turn { width:calc(88px * var(--app-scale, 1)); height:24px; border-radius:6px; display:flex; align-items:center; justify-content:center; color:#7C3AED; font-weight:900; font-size:1rem; border:1.5px dashed transparent; transition:all 0.14s ease; }
        .bb-drop-slot-turn.drag-over { height:32px; background:#DBEAFE; border-color:#2563EB; color:#1D4ED8; }
        .bb-group-collapsed-card { box-shadow:3px 3px 0 #FDE68A, 5px 5px 0 #D97706 !important; background:#FFFBEB !important; border-color:#D97706 !important; }
        .bb-group-box { width:100%; box-sizing:border-box; border:2px dashed #D97706; background:rgba(254, 243, 199, 0.42); border-radius:11px; padding:9px 11px; margin:4px 0; transition:all 0.15s ease; }
        .bb-group-box.drag-over-card { background:#FEF3C7 !important; border-color:#2563EB !important; box-shadow:0 0 0 3px rgba(37,99,235,0.18); }
        .bb-group-inner-track { display:flex; flex-wrap:wrap; align-items:center; gap:5px; min-height:98px; padding:4px 0; }
        .bb-bottom-dock { margin-top:14px; padding-top:12px; border-top:1.5px solid #CBD5E1; display:flex; flex-direction:column; gap:10px; }
        .bb-progress-strip { display:flex; align-items:center; gap:5px; overflow-x:auto; padding:8px 10px; background:#F1F5F9; border:1.5px solid #CBD5E1; border-radius:10px; }
        .bb-progress-arrow { flex-shrink:0; font-size:0.98rem; font-weight:900; color:#64748B; user-select:none; padding:0 1px; line-height:1; }
        .bb-step-pill { min-width:86px; max-width:136px; flex:1 0 auto; border-radius:8px; padding:7px 9px; border:1.5px solid #94A3B8; background:#FFFFFF; cursor:pointer; transition:all 0.18s ease; text-align:left; filter:grayscale(100%); opacity:0.65; }
        .bb-step-pill:hover { opacity:0.92; filter:grayscale(35%); background:#E2E8F0; }
        .bb-step-pill.active { filter:none !important; opacity:1 !important; transform:translateY(-2px); border:2px solid #2563EB; background:#DBEAFE; box-shadow:0 4px 12px rgba(37,99,235,0.22); }
        .bb-step-pill.active.is-red { border-color:#DC2626; background:#FEE2E2; box-shadow:0 4px 12px rgba(220,38,38,0.22); }
        #bbPopWindow { display:none !important; }
        .bb-inspector-bar { width:fit-content; max-width:min(620px, 100%); background:#FFFBEB; border:2px solid #78350F; border-radius:12px; padding:7px 14px; margin-top:12px; min-height:46px; display:flex; flex-direction:column; justify-content:center; gap:4px; box-shadow:0 4px 0 #D97706, 0 8px 16px rgba(180,83,9,0.09); }
        .bb-inspector-bar.is-comic-pop { animation:appComicPop 0.24s cubic-bezier(0.34, 1.56, 0.64, 1); }
        /* 方案 B 儀器設定頁（全分類統一 3 欄大圖卡挑選牆 ＋ 選用後全寬專用人機介面） */
        .bb-inst-split { display:flex; gap:12px; align-items:stretch; min-height:420px; }
        .bb-inst-split.is-rf-gallery,
        .bb-inst-split.is-all-gallery { display:block; min-height:0; }
        .bb-inst-split.is-rf-gallery .bb-inst-list-col,
        .bb-inst-split.is-all-gallery .bb-inst-list-col { flex:none; width:100%; max-width:100%; }
        .bb-inst-split.is-rf-gallery .bb-inst-list-wrap,
        .bb-inst-split.is-all-gallery .bb-inst-list-wrap { max-height:none; overflow-y:visible; }
        .bb-inst-split.is-rf-gallery .bb-inst-hmi-col,
        .bb-inst-split.is-all-gallery .bb-inst-hmi-col { display:none; }
        .bb-rf-family-card.bb-inst-list-row { width:100%; border-left:1.5px solid #CBD5E1; border-radius:12px; padding:14px 15px; display:flex; flex-direction:column; justify-content:space-between; gap:10px; }
        .bb-rf-family-card.bb-inst-list-row:hover { transform:translateY(-6px) scale(1.015); border-color:#2563EB; background:#F8FBFF !important; }
        .bb-rf-family-card.bb-inst-list-row.selected { background:#FFFDFD; border:2.5px solid #DC2626; box-shadow:0 6px 18px rgba(220,38,38,0.18); }
        .bb-inst-pending-card { border:2.5px solid #DC2626 !important; background:#FFF5F5 !important; position:relative; }
        .bb-pending-x-stamp { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:5.2rem; font-weight:900; color:rgba(220,38,38,0.34); pointer-events:none; user-select:none; text-shadow:0 2px 10px rgba(220,38,38,0.18); line-height:1; }
        .bb-pending-fold-btn { width:100%; margin-top:24px; padding:12px 16px; border:2px dashed #DC2626; border-radius:10px; background:#FEF2F2; color:#991B1B; font-weight:900; font-size:0.98rem; cursor:pointer; display:flex; justify-content:space-between; align-items:center; transition:all 0.16s ease; }
        .bb-pending-fold-btn:hover { background:#FEE2E2; border-color:#B91C1C; }
        @keyframes bbSvgDashFlow { to { stroke-dashoffset: -28; } }
        .bb-svg-flow-line { stroke-dasharray: 8 6; animation: bbSvgDashFlow 1.05s linear infinite; }
        .bb-rf-cat-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); column-gap:18px; row-gap:36px; }
        @keyframes bbRfCardRise {
          from { opacity:0; transform:translateY(12px) scale(0.98); }
          to { opacity:1; transform:translateY(0) scale(1); }
        }
        .bb-rf-family-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); column-gap:18px; row-gap:36px; }
        @media (max-width: 1024px) { .bb-rf-family-grid, .bb-rf-cat-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 640px) { .bb-rf-family-grid, .bb-rf-cat-grid { grid-template-columns:1fr; } }
        .bb-rf-family-card { background:#FFFFFF; border:1.5px solid #93C5FD; border-radius:12px; padding:14px 15px; display:flex; flex-direction:column; justify-content:space-between; gap:10px; transition:transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, border-color 0.22s ease, background-color 0.22s ease; animation:bbRfCardRise 0.34s cubic-bezier(0.22, 1, 0.36, 1) both; will-change:transform, opacity; }
        .bb-rf-family-card:hover { transform:translateY(-6px) scale(1.015); border-color:#2563EB; box-shadow:0 12px 24px rgba(37,99,235,0.18); background-color:#F8FBFF !important; }
        .bb-rf-family-card img { transition:transform 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
        .bb-rf-family-card:hover img { transform:scale(1.06); }
        .bb-rf-family-card.is-sel { border:2.5px solid #DC2626; background:#FFFDFD; box-shadow:0 6px 18px rgba(220,38,38,0.18); }
        .bb-rf-tab-bar { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:4px; }
        .bb-rf-tab-btn { cursor:pointer; padding:10px 14px; border-radius:9px; border:2px solid #CBD5E1; background:#F8FAFC; color:#334155; font-size:0.98rem; font-weight:900; display:flex; align-items:center; justify-content:center; gap:8px; transition:all 0.15s ease; }
        .bb-rf-tab-btn:hover { background:#E0F2FE; border-color:#38BDF8; color:#0369A1; }
        .bb-rf-tab-btn.active { background:linear-gradient(135deg, #2563EB, #1D4ED8); border-color:#1E40AF; color:#FFFFFF; box-shadow:0 4px 12px rgba(37,99,235,0.22); }
        .bb-rf-port-hotspot { position:absolute; transform:translate(-50%,-50%); border-radius:999px; font-weight:900; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.14s ease; border:2px solid #FFFFFF; }
        .bb-rf-port-hotspot:hover { transform:translate(-50%,-50%) scale(1.16); }
        .bb-inst-list-col { flex:0 0 calc(300px * var(--app-scale, 1)); width:calc(300px * var(--app-scale, 1)); max-width:44%; display:flex; flex-direction:column; gap:8px; background:#FFFFFF; border:1.5px solid #FECACA; border-radius:10px; padding:10px; box-sizing:border-box; }
        .bb-inst-list-wrap { display:flex; flex-direction:column; gap:6px; max-height:430px; overflow-y:auto; padding-right:3px; }
        .bb-inst-list-row { width:100%; border:1.5px solid #CBD5E1; border-left:4px solid #EF4444; border-radius:8px; padding:8px 10px; background:#FFFFFF; cursor:pointer; display:flex; flex-direction:column; gap:4px; text-align:left; transition:all 0.14s ease; box-sizing:border-box; }
        .bb-inst-list-row:hover { background:#E0F2FE; border-color:#38BDF8; transform:translateX(2px); }
        .bb-inst-list-row.selected { background:#FFF1F2; border:2px solid #DC2626; border-left-width:5px; box-shadow:0 3px 10px rgba(220,38,38,0.16); }
        .bb-inst-list-row.missing-dll { background:#FFF8F8; border-color:#FCA5A5; }
        .bb-inst-hmi-col { flex:1 1 0%; min-width:0; background:#FFFFFF; border:1.5px solid #FCA5A5; border-radius:10px; padding:14px; box-sizing:border-box; display:flex; flex-direction:column; gap:10px; }
        .bb-inst-pill { cursor:pointer; padding:4px 9px; border-radius:999px; font-size:0.94rem; font-weight:800; border:1px solid #FCA5A5; background:#FFFFFF; color:#7F1D1D; transition:all 0.12s; white-space:nowrap; }
        .bb-inst-pill:hover { background:#E0F2FE; border-color:#38BDF8; color:#0369A1; }
        .bb-inst-pill.active { background:#DC2626; border-color:#991B1B; color:#FFFFFF; }
        .bb-hmi-lcd { background:#0F172A; color:#38BDF8; border:2px solid #334155; border-radius:9px; padding:10px 14px; font-family:Consolas, monospace; }
        .bb-hmi-btn { cursor:pointer; border-radius:8px; padding:7px 12px; font-size:0.98rem; font-weight:800; border:1.5px solid #CBD5E1; background:#F8FAFC; color:#0F172A; transition:all 0.12s ease; }
        .bb-hmi-btn:hover { background:#E0F2FE; border-color:#38BDF8; }
        .bb-hmi-btn.active { background:#2563EB; border-color:#1D4ED8; color:#FFFFFF; }
        .bb-step-stack { display:flex; flex-direction:column; gap:38px; /* v0.8.112 gap:26px -> v0.8.148 全站放大 STEP 框框垂直間距至 38px */ }
        .bb-chk-step-card { background:#FFFFFF; border:2px solid #94A3B8; border-radius:10px; overflow:hidden; box-shadow:0 2px 5px rgba(15,23,42,0.06); }
        .bb-chk-step-hdr { background:#F1F5F9; border-bottom:1.5px solid #CBD5E1; padding:8px 14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; }
        .bb-chk-step-body { padding:12px 14px; display:flex; flex-direction:column; gap:10px; background:#FFFFFF; }
        .bb-chk-step-card.is-tinted { background:#F4F7FC; border-color:#7E95B5; }
        .bb-chk-step-card.is-tinted .bb-chk-step-hdr { background:#E7EEF8; border-bottom-color:#B6C6DC; }
        .bb-chk-step-card.is-tinted .bb-chk-step-body { background:#F4F7FC; }
        .bb-chk-step-card.is-tinted .bb-plant-pill,
        .bb-chk-step-card.is-tinted .bb-opt-pill,
        .bb-chk-step-card.is-tinted input:not([type=checkbox]):not([type=radio]),
        .bb-chk-step-card.is-tinted select,
        .bb-chk-step-card.is-tinted textarea { background:#FFFFFF; }
        .bb-opt-pill { cursor:pointer; padding:6px 12px; border-radius:8px; border:1.5px solid #CBD5E1; background:#F8FAFC; color:#1E293B; font-size:0.98rem; font-weight:800; transition:all 0.13s ease; display:inline-flex; align-items:center; gap:6px; }
        .bb-opt-pill:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; color:#0369A1; }
        .bb-opt-pill.active { background:#EFF6FF !important; border:2px solid #2563EB !important; color:#1E3A8A; box-shadow:0 2px 5px rgba(37,99,235,0.12); }
        .bb-scen-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:9px; }
        .bb-scen-card { background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:9px; padding:9px 11px; cursor:pointer; text-align:left; transition:all 0.13s ease; display:flex; flex-direction:column; gap:3px; font-size:1rem; }
        .bb-scen-card:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; }
        .bb-scen-card.active { background:#EFF6FF !important; border:2px solid #2563EB !important; box-shadow:0 2px 6px rgba(37,99,235,0.14); }
        .bb-flow-3 { display:grid; grid-template-columns:minmax(230px, 1.15fr) auto minmax(220px, 1fr) auto minmax(200px, 0.95fr); gap:8px; align-items:stretch; }
        @media (max-width: 980px) { .bb-flow-3 { grid-template-columns:1fr; } .bb-flow-arrow { transform:rotate(90deg); padding:2px 0; } }
        .bb-flow-panel { background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:9px; padding:10px 12px; display:flex; flex-direction:column; gap:8px; min-width:0; font-size:1rem; }
        .bb-flow-num { display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:999px; background:#2563EB; color:#FFFFFF; font-family:Consolas, monospace; font-size:0.9rem; font-weight:900; flex-shrink:0; }
        .bb-flow-arrow { display:flex; align-items:center; justify-content:center; font-size:1.3rem; font-weight:900; color:#2563EB; user-select:none; }
        .bb-anatomy { display:flex; align-items:center; gap:5px; flex-wrap:wrap; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:7px; padding:7px 9px; }
        .bb-tok { padding:2px 7px; border-radius:5px; font-family:Consolas, monospace; font-size:0.94rem; font-weight:800; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .bb-chk-step-title { display:inline-flex; align-items:center; gap:9px; font-weight:900; font-size:1.05rem; color:#0F172A; }
        .bb-chk-step-num { display:inline-flex; align-items:center; justify-content:center; padding:3px 12px; border-radius:999px; background:linear-gradient(135deg, #FEF08A, #FACC15); color:#713F12; border:1.5px solid #D97706; font-family:Consolas, monospace; font-size:0.90rem; font-weight:900; flex-shrink:0; letter-spacing:0.4px; box-shadow:0 1px 2px rgba(180,83,9,0.16); }
        .bb-chk-step-num.s4 { background:linear-gradient(135deg, #FEF08A, #FDE047); color:#713F12; border-color:#D97706; }
        .bb-red-pill-btn { cursor:pointer; display:inline-flex; align-items:center; gap:5px; padding:4px 13px; border-radius:999px; font-weight:900; font-size:0.95rem; border:1.5px solid #DC2626; background:#FEE2E2; color:#991B1B; transition:all 0.13s ease; white-space:nowrap; }
        .bb-red-pill-btn:hover { background:#FCA5A5 !important; border-color:#B91C1C !important; color:#7F1D1D !important; }
        .bb-qa-title-bar { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:10px 14px; margin-bottom:14px; background:#EFF6FF; border:1.5px solid #BFDBFE; border-left:6px solid #2563EB; border-radius:9px; }
        .bb-qa-title-num { display:inline-flex; align-items:center; justify-content:center; min-width:42px; height:40px; padding:0 10px; border-radius:8px; background:#DBEAFE; border:1.5px solid #93C5FD; color:#1E40AF; font-family:Consolas, monospace; font-size:1.05rem; font-weight:900; flex-shrink:0; }
        /* 總覽確認與產出 Excel 頁排版元件 */
        .bb-exp-flow-wrap { display:flex; flex-wrap:wrap; align-items:stretch; gap:8px; }
        .bb-exp-card { width:calc(124px * var(--app-scale, 1)); min-width:calc(114px * var(--app-scale, 1)); background:#F8FAFC; border:1.5px solid #CBD5E1; border-top:4px solid #64748B; border-radius:8px; padding:9px 10px; display:flex; flex-direction:column; justify-content:space-between; gap:6px; cursor:pointer; transition:all 0.13s ease; box-sizing:border-box; }
        .bb-exp-card:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; transform:translateY(-2px); box-shadow:0 4px 10px rgba(14,165,233,0.18); }
        .bb-exp-card.is-pend { border-color:#F59E0B; border-top:4px solid #D97706; background:#FFFBEB; }
        .bb-exp-grp { background:#FFFDF7; border:1.5px solid #F59E0B; border-radius:9px; padding:8px 10px; display:flex; flex-direction:column; gap:7px; max-width:100%; }
        .bb-exp-subcard { min-width:calc(124px * var(--app-scale, 1)); max-width:calc(162px * var(--app-scale, 1)); background:#FFFFFF; border:1.5px solid #F472B6; border-left:4px solid #DB2777; border-radius:7px; padding:7px 9px; display:flex; flex-direction:column; gap:4px; cursor:pointer; transition:all 0.13s ease; box-sizing:border-box; }
        .bb-exp-subcard:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; transform:translateY(-1px); }
        .bb-exp-step2-grid { display:grid; grid-template-columns:1fr 1.25fr; gap:14px; }
        @media (max-width: 960px) { .bb-exp-step2-grid { grid-template-columns:1fr; } }
        .bb-exp-inner-panel { background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:12px 14px; display:flex; flex-direction:column; gap:10px; }
        .bb-exp-toggle-pill { display:flex; align-items:center; gap:7px; min-height:calc(38px * var(--app-scale, 1)); padding:6px 12px; border-radius:7px; border:1.5px solid #CBD5E1; background:#F8FAFC; color:#334155; font-size:0.94rem; font-weight:800; cursor:pointer; transition:all 0.13s ease; box-sizing:border-box; }
        .bb-exp-toggle-pill:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; }
        .bb-exp-toggle-pill.is-green { background:#F0FDF4; border-color:#4ADE80; color:#166534; }
        .bb-exp-toggle-pill.is-amber { background:#FFFBEB; border-color:#F59E0B; color:#92400E; }
        .bb-exp-action-bar { background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:10px; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; }
        .bb-exp-cta { min-height:calc(42px * var(--app-scale, 1)); padding:8px 22px; border-radius:8px; background:linear-gradient(135deg, #16A34A, #15803D); border:1.5px solid #166534; color:#FFFFFF; font-size:1rem; font-weight:900; cursor:pointer; white-space:nowrap; box-shadow:0 3px 10px rgba(22,163,74,0.24); transition:all 0.13s ease; display:inline-flex; align-items:center; gap:7px; }
        .bb-exp-cta:hover { background:linear-gradient(135deg, #15803D, #166534); transform:translateY(-1px); box-shadow:0 5px 14px rgba(22,163,74,0.32); }
        .bb-substep-bar { background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:8px; padding:8px 11px; margin-bottom:12px; display:flex; flex-direction:column; gap:7px; }
        .bb-substep-pill { cursor:pointer; display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:8px; border:1.5px solid #CBD5E1; background:#FFFFFF; color:#1E293B; font-size:0.94rem; font-weight:800; transition:all 0.12s ease; }
        .bb-substep-pill:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; color:#0369A1 !important; }
        .bb-substep-pill.active { background:#2563EB !important; border-color:#1D4ED8 !important; color:#FFFFFF !important; box-shadow:0 1px 4px rgba(37,99,235,0.22); }
        .bb-mode-pill { flex:1; min-width:220px; cursor:pointer; padding:10px 14px; border-radius:8px; border:1.5px solid #CBD5E1; background:#F8FAFC; font-weight:800; font-size:1rem; color:#1E293B; transition:all 0.14s ease; display:flex; align-items:center; gap:8px; }
        .bb-mode-pill:hover { background:#E0F2FE !important; border-color:#38BDF8 !important; }
        .bb-mode-pill.is-offline, .bb-mode-pill.is-online { background:#EFF6FF; border:2px solid #2563EB; color:#1E3A8A; }
        .bb-mode-pill.is-offline:hover, .bb-mode-pill.is-online:hover { background:#DBEAFE !important; border-color:#1D4ED8 !important; }
        .bb-plant-pill { cursor:pointer; padding:6px 11px; border-radius:8px; border:1.5px solid #CBD5E1; background:#F8FAFC; color:#1E293B; font-size:0.96rem; font-weight:800; transition:all 0.13s ease; text-align:left; }
        .bb-plant-pill:hover { background:#E0F2FE !important; border-color:#38BDF8; color:#0369A1; }
        .bb-plant-pill.active { background:#EFF6FF !important; border:2px solid #2563EB; color:#1E3A8A; box-shadow:0 2px 5px rgba(37,99,235,0.14); }
        .bb-sfis-btn { cursor:pointer; padding:7px 13px; border-radius:8px; font-weight:800; font-size:0.96rem; border:1.5px solid #94A3B8; background:#F8FAFC; color:#0F172A; transition:all 0.13s ease; white-space:nowrap; }
        .bb-sfis-btn.blue { background:#EFF6FF; border-color:#38BDF8; color:#0369A1; }
        .bb-sfis-btn.blue:hover { background:#BAE6FD; border-color:#0284C7; color:#0C4A6E; }
        .bb-sfis-btn.green { background:#F0FDF4; border-color:#4ADE80; color:#166534; }
        .bb-sfis-btn.green:hover { background:#BBF7D0; border-color:#16A34A; color:#14532D; }
        .bb-tech-details { background:#F4F7FC; border:2px solid #7E95B5; border-radius:10px; overflow:hidden; box-shadow:0 2px 5px rgba(15,23,42,0.06); }
        .bb-tech-details summary { cursor:pointer; font-weight:800; font-size:1rem; color:#0F172A; list-style:none; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:9px 14px; background:#E7EEF8; transition:background 0.14s ease; }
        .bb-tech-details[open] summary { border-bottom:1.5px solid #B6C6DC; }
        .bb-tech-details summary::-webkit-details-marker { display:none; }
        .bb-tech-details summary:hover { background:#DCE6F5; }
        .bb-tech-details .bb-chk-step-body { background:#F4F7FC; }
        .bb-tech-arrow { display:inline-block; font-size:0.92rem; padding:2px 9px; border-radius:6px; background:#FFFFFF; border:1.5px solid #94A3B8; color:#334155; font-weight:900; transition:all 0.14s; }
        .bb-tech-details summary:hover .bb-tech-arrow { background:#E0F2FE; border-color:#38BDF8; color:#0369A1; }
        .bb-tech-details[open] .bb-tech-arrow-closed { display:none; }
        .bb-tech-details:not([open]) .bb-tech-arrow-open { display:none; }
        .bb-acc-c { border:1.5px solid #CBD5E1; border-left:4px solid #64748B; border-radius:8px; background:#FFFFFF; overflow:hidden; transition:border-color 0.14s ease, box-shadow 0.14s ease; }
        .bb-acc-c.accent-blue { border-color:#93C5FD; border-left-color:#2563EB; }
        .bb-acc-c.accent-sky { border-color:#BAE6FD; border-left-color:#0EA5E9; background:#F8FAFC; }
        .bb-acc-c.accent-slate { border-color:#CBD5E1; border-left-color:#64748B; background:#F8FAFC; }
        .bb-acc-c-hdr { width:100%; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 12px; border:none; background:transparent; text-align:left; font-family:inherit; transition:background 0.13s ease; }
        .bb-acc-c-hdr:hover { background:#E0F2FE !important; }
        .bb-acc-c.is-open .bb-acc-c-hdr { border-bottom:1.5px solid #DBEAFE; background:#EFF6FF; }
        .bb-acc-c-chev { display:inline-flex; align-items:center; justify-content:center; min-width:36px; padding:2px 9px; border-radius:999px; font-family:Consolas, monospace; font-size:0.92rem; font-weight:900; border:1.5px solid #94A3B8; background:#FFFFFF; color:#1E293B; flex-shrink:0; transition:all 0.13s ease; }
        .bb-acc-c-hdr:hover .bb-acc-c-chev { background:#BAE6FD; border-color:#0284C7; color:#0C4A6E; }
        .bb-acc-c.is-open .bb-acc-c-chev { background:#2563EB; border-color:#1D4ED8; color:#FFFFFF; }
        .bb-acc-c-body { padding:10px 12px; background:#FFFFFF; }
        .bb-fx-cmd-row { display:grid; grid-template-columns:36px 1.25fr 1fr 88px 92px auto; gap:8px; align-items:center; background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:7px 9px; }
        @media (max-width: 900px) { .bb-fx-cmd-row { grid-template-columns:1fr 1fr; } }
        #createBlockBuilderRoot { font-size:var(--app-font-size, 15px); }
        #createBlockBuilderRoot label, #createBlockBuilderRoot input, #createBlockBuilderRoot select, #createBlockBuilderRoot textarea, #createBlockBuilderRoot .bb-chk-step-body, #createBlockBuilderRoot .bb-inst-split, #createBlockBuilderRoot .bb-rf-family-card { font-size:1rem; }
        #createBlockBuilderRoot code, #createBlockBuilderRoot .mono { font-size:0.98em; }
        #createBlockBuilderRoot .bb-chk-step-body button:not(.bb-step-pill):not(.bb-substep-pill) { font-size:0.98rem; }
      `;
      document.head.appendChild(st);
    }
    if (!document.getElementById('bbPopWindow')) {
      const pop = document.createElement('div');
      pop.id = 'bbPopWindow';
      document.body.appendChild(pop);
    }
    if (!_popListenersBound) {
      _popListenersBound = true;
      document.addEventListener('mousemove', (e) => {
        const pop = document.getElementById('bbPopWindow');
        if (!pop || pop.style.display === 'none') return;
        const targetCard = e.target && e.target.closest ? e.target.closest('[data-bb-pop]') : null;
        if (!targetCard) bbHidePop();
      });
      document.addEventListener('pointerdown', () => bbHidePop(), true);
      document.addEventListener('scroll', () => bbHidePop(), true);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') bbHidePop(); });
      window.addEventListener('blur', () => bbHidePop());
    }
  }

  window.bbStartSplitDrag = function (ev) {
    ev.preventDefault();
    bbHidePop();
    const splitter = ev.currentTarget;
    if (splitter) splitter.classList.add('dragging');
    const leftPane = document.getElementById('bbLeftPane');
    const container = document.getElementById('bbSplitContainer');
    const startX = ev.clientX;
    const startW = leftPane ? leftPane.getBoundingClientRect().width : BB_STATE.splitLeftPx;
    const maxW = container ? Math.max(260, container.getBoundingClientRect().width - 280) : 560;

    const onMove = (me) => {
      const nextW = Math.max(195, Math.min(maxW, Math.round(startW + (me.clientX - startX))));
      BB_STATE.splitLeftPx = nextW;
      BB_STATE.userResizedSplit = true;
      if (leftPane) leftPane.style.width = nextW + 'px';
    };
    const onUp = () => {
      if (splitter) splitter.classList.remove('dragging');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      if (BB_STATE.view === 'stack') bbRender();
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  function _bbDefaultInspectorHtml() {
    return `
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="app-comic-badge">★ 說明泡泡</span>
        <span style="font-weight:800; font-size:0.95rem; color:#78350F;">游標移到上方／左側卡片即顯示用途與範例（0 遮擋）</span>
      </div>
    `;
  }

  window.bbShowPop = function (evt, kind) {
    _ensureStylesAndPop();
    const pop = document.getElementById('bbPopWindow');
    if (pop) pop.style.display = 'none';
    const meta = META_BY_KIND[kind];
    const bar = document.getElementById('bbInspectorHelpBar');
    if (!meta || !bar) return;
    const cardEl = evt && evt.target && evt.target.closest ? evt.target.closest('.bb-poker-card') : null;
    if (cardEl && typeof window._drawComicHook === 'function') {
      window._drawComicHook(cardEl, bar);
    }
    if (bar.dataset.activeKind === String(kind)) return;
    bar.dataset.activeKind = String(kind);
    bar.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px;">
        <span style="display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="app-comic-badge">★ 說明泡泡</span>
          <span style="display:inline-flex; align-items:center; gap:6px; font-weight:900; font-size:0.98rem; color:${meta.exclusivePage ? '#991B1B' : '#78350F'};">${_bbBlockIconHtml(meta, 20, true)} ${_esc(meta.popTitle || meta.name)}</span>
        </span>
        <span style="font-size:0.88rem; font-weight:800; color:#92400E; background:#FEF3C7; border:1px solid #F59E0B; border-radius:999px; padding:1px 8px;">${meta.tier === 'advanced' ? '🔮 進階專用' : '🧱 常用積木'}</span>
      </div>
      <div style="font-size:0.94rem; color:#0F172A; font-weight:700; line-height:1.45;">${_esc(meta.popDesc || '')}</div>
      ${meta.popExample ? `<div class="mono" style="background:#FFFFFF; border:1.5px solid #F59E0B; color:#78350F; padding:4px 9px; border-radius:6px; font-size:0.92rem; font-weight:800;">${_esc(meta.popExample)}</div>` : ''}
    `;
    bar.classList.remove('is-comic-pop');
    void bar.offsetWidth;
    bar.classList.add('is-comic-pop');
  };

  window.bbHidePop = function () {
    const pop = document.getElementById('bbPopWindow');
    if (pop) pop.style.display = 'none';
    if (typeof window._clearComicHook === 'function') window._clearComicHook();
    const bar = document.getElementById('bbInspectorHelpBar');
    if (bar && bar.dataset.activeKind) {
      bar.dataset.activeKind = '';
      bar.classList.remove('is-comic-pop');
      bar.innerHTML = _bbDefaultInspectorHtml();
    }
  };

  async function _ensureCatalogLoaded() {
    if (typeof window._loadSfisProfilesOnce === 'function' && !BB_STATE.sfisProfilesLoaded) {
      BB_STATE.sfisProfilesLoaded = true;
      window._loadSfisProfilesOnce().then(() => {
        if (BB_STATE.view === 'qa') bbRender();
      }).catch(() => {});
    }
    if (BB_STATE.catalogInsts) return;
    try {
      const res = await fetch('/api/instrument_catalog');
      const d = await res.json();
      if (d && Array.isArray(d.instruments)) BB_STATE.catalogInsts = d.instruments;
      if (d && typeof d.ni_daqmx_installed === 'boolean') BB_STATE.niDaqmxInstalled = d.ni_daqmx_installed;
    } catch (_e) {
      BB_STATE.catalogInsts = [];
    }
  }

  function _syncCompatInputsFromIsnBlock() {
    const startBlk = BB_STATE.stack.find(b => b.kind === 'start');
    const isnBlk = BB_STATE.stack.find(b => b.kind === 'isn');
    const sc = (startBlk && startBlk.config) || {};
    const ic = (isnBlk && isnBlk.config) || {};
    const elProj = document.getElementById('genProj');
    const elSt = document.getElementById('genStation');
    const elDut = document.getElementById('genDutCount');
    const elLen = document.getElementById('genIsnLen');
    const elPat = document.getElementById('genIsnPattern');
    if (elProj) elProj.value = sc.project || ic.project || 'PEGA_NEW';
    if (elSt) elSt.value = sc.station || ic.station || 'MB';
    if (elDut) elDut.value = String(sc.dut_count || ic.dut_count || 1);
    if (elLen) elLen.value = (ic.isn_len !== undefined && ic.isn_len !== null) ? String(ic.isn_len) : '17';
    if (elPat) elPat.value = (ic.isn_pattern !== undefined && ic.isn_pattern !== null) ? ic.isn_pattern : '[0-9A-F]';
    if (typeof window.updateIsnRulePreview === 'function') window.updateIsnRulePreview();
  }

  function _insertBlockAt(kind, insertPos) {
    bbHidePop();
    const cfg = _defaultConfigForKind(kind);
    const newItem = { uid: _newUid(), kind, configured: false, config: cfg };
    // Stay strictly after `start` (idx 0) and before `end` (last idx)
    const minPos = (BB_STATE.stack[0] && BB_STATE.stack[0].kind === 'start') ? 1 : 0;
    const endIdx = (BB_STATE.stack.length && BB_STATE.stack[BB_STATE.stack.length - 1].kind === 'end')
      ? BB_STATE.stack.length - 1
      : BB_STATE.stack.length;
    const safePos = Math.max(minPos, Math.min(insertPos, endIdx));
    BB_STATE.stack.splice(safePos, 0, newItem);
    bbRender();
  }

  window.bbAddBlock = function (kind) {
    // Insert right before `teardown` + `end` if present so actions stay cleanly ahead of cleanup
    let targetPos = BB_STATE.stack.length - 1;
    if (kind !== 'teardown' && kind !== 'end') {
      const tdIdx = BB_STATE.stack.findIndex(b => b.kind === 'teardown');
      if (tdIdx >= 1) targetPos = tdIdx;
    }
    _insertBlockAt(kind, targetPos);
  };

  window.bbRemoveStackIdx = function (idx) {
    bbHidePop();
    const item = BB_STATE.stack[idx];
    if (!item) return;
    const meta = META_BY_KIND[item.kind];
    if (meta && meta.fixed) return;
    BB_STATE.stack.splice(idx, 1);
    const navLen = _getQaNavList().length;
    if (BB_STATE.qaIdx >= navLen) BB_STATE.qaIdx = Math.max(0, navLen - 1);
    bbRender();
  };

  window.bbMoveStackIdx = function (idx, delta) {
    bbHidePop();
    const target = idx + delta;
    if (target < 1 || target >= BB_STATE.stack.length - 1) return;
    const item = BB_STATE.stack[idx];
    if (!item || (META_BY_KIND[item.kind] && META_BY_KIND[item.kind].fixed)) return;
    BB_STATE.stack.splice(idx, 1);
    BB_STATE.stack.splice(target, 0, item);
    bbRender();
  };

  window.bbDragStartPalette = function (ev, kind) {
    bbHidePop();
    BB_STATE.dragSrcType = 'palette';
    BB_STATE.dragKind = kind;
    BB_STATE.dragStackIdx = -1;
    if (ev.dataTransfer) {
      ev.dataTransfer.effectAllowed = 'copy';
      ev.dataTransfer.setData('text/plain', kind);
    }
  };

  window.bbDragStartStack = function (ev, idx) {
    bbHidePop();
    const item = BB_STATE.stack[idx];
    if (!item || (META_BY_KIND[item.kind] && META_BY_KIND[item.kind].fixed)) {
      ev.preventDefault();
      return;
    }
    BB_STATE.dragSrcType = 'stack';
    BB_STATE.dragStackIdx = idx;
    BB_STATE.dragKind = item.kind;
    if (ev.dataTransfer) {
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/plain', String(idx));
    }
  };

  const _GROUP_FORBIDDEN = new Set(['start', 'end', 'isn', 'sfis_route', 'multi_sku', 'teardown', 'group']);

  function _getQaNavList() {
    const nav = [];
    BB_STATE.stack.forEach((it, sIdx) => {
      if (it.kind === 'group') {
        const chs = Array.isArray(it.config && it.config.children) ? it.config.children : [];
        if (chs.length > 0) {
          chs.forEach((ch, cIdx) => {
            nav.push({ stackIdx: sIdx, subIdx: cIdx, numLabel: `#${sIdx + 1}.${cIdx + 1}`, item: ch, parentGroup: it });
          });
        } else {
          nav.push({ stackIdx: sIdx, subIdx: -2, numLabel: `#${sIdx + 1}`, item: it, parentGroup: null });
        }
      } else {
        nav.push({ stackIdx: sIdx, subIdx: -1, numLabel: `#${sIdx + 1}`, item: it, parentGroup: null });
      }
    });
    return nav;
  }

  function _resolveNavEntry(navIdx) {
    const nav = _getQaNavList();
    if (!nav.length) return null;
    const clamped = Math.max(0, Math.min(Number(navIdx) || 0, nav.length - 1));
    return nav[clamped] || null;
  }

  window.bbGetBlockByNavIdx = function (navIdx) {
    const ent = _resolveNavEntry(navIdx);
    return ent ? ent.item : null;
  };

  window.bbToggleGroupCollapse = function (stackIdx) {
    const it = BB_STATE.stack[stackIdx];
    if (!it || it.kind !== 'group') return;
    it.config = it.config || {};
    it.config.collapsed = !it.config.collapsed;
    bbRender();
  };

  window.bbGroupSetField = function (stackIdx, key, val) {
    const it = BB_STATE.stack[stackIdx];
    if (!it || it.kind !== 'group') return;
    it.config = it.config || {};
    it.config[key] = val;
    it.configured = true;
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(BB_STATE.qaIdx);
  };

  window.bbGroupAddChild = function (groupIdx, kind) {
    if (!kind || _GROUP_FORBIDDEN.has(kind)) return;
    const grp = BB_STATE.stack[groupIdx];
    if (!grp || grp.kind !== 'group') return;
    grp.config = grp.config || {};
    grp.config.children = Array.isArray(grp.config.children) ? grp.config.children : [];
    grp.config.children.push({ uid: _newUid(), kind, configured: false, config: _defaultConfigForKind(kind) });
    grp.config.collapsed = false;
    grp.configured = true;
    bbRender();
  };

  window.bbGroupRemoveChild = function (groupIdx, childIdx) {
    const grp = BB_STATE.stack[groupIdx];
    if (!grp || grp.kind !== 'group' || !Array.isArray(grp.config && grp.config.children)) return;
    grp.config.children.splice(childIdx, 1);
    const navLen = _getQaNavList().length;
    if (BB_STATE.qaIdx >= navLen) BB_STATE.qaIdx = Math.max(0, navLen - 1);
    bbRender();
  };

  window.bbGroupMoveChild = function (groupIdx, childIdx, delta) {
    const grp = BB_STATE.stack[groupIdx];
    const chs = grp && grp.config && grp.config.children;
    if (!Array.isArray(chs)) return;
    const tgt = childIdx + delta;
    if (tgt < 0 || tgt >= chs.length) return;
    const item = chs.splice(childIdx, 1)[0];
    chs.splice(tgt, 0, item);
    bbRender();
  };

  window.bbDragStartGroupChild = function (ev, groupIdx, childIdx) {
    ev.stopPropagation();
    bbHidePop();
    const grp = BB_STATE.stack[groupIdx];
    const ch = grp && grp.config && grp.config.children && grp.config.children[childIdx];
    if (!ch) {
      ev.preventDefault();
      return;
    }
    BB_STATE.dragSrcType = 'group_child';
    BB_STATE.dragGroupIdx = groupIdx;
    BB_STATE.dragChildIdx = childIdx;
    BB_STATE.dragKind = ch.kind;
    if (ev.dataTransfer) {
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/plain', `${groupIdx}:${childIdx}`);
    }
  };

  window.bbDropInGroup = function (ev, groupIdx, childSlotIdx = -1) {
    ev.preventDefault();
    ev.stopPropagation();
    bbHidePop();
    document.querySelectorAll('.drag-over, .drag-over-card').forEach(el => { el.classList.remove('drag-over'); el.classList.remove('drag-over-card'); });
    const grp = BB_STATE.stack[groupIdx];
    if (!grp || grp.kind !== 'group') return;
    grp.config = grp.config || {};
    grp.config.children = Array.isArray(grp.config.children) ? grp.config.children : [];
    const chs = grp.config.children;

    if (BB_STATE.dragSrcType === 'palette' && BB_STATE.dragKind) {
      if (_GROUP_FORBIDDEN.has(BB_STATE.dragKind)) return;
      const newChild = { uid: _newUid(), kind: BB_STATE.dragKind, configured: false, config: _defaultConfigForKind(BB_STATE.dragKind) };
      const pos = (childSlotIdx >= 0 && childSlotIdx <= chs.length) ? childSlotIdx : chs.length;
      chs.splice(pos, 0, newChild);
      grp.config.collapsed = false;
      bbRender();
    } else if (BB_STATE.dragSrcType === 'stack' && BB_STATE.dragStackIdx >= 1) {
      const from = BB_STATE.dragStackIdx;
      if (from === groupIdx) return;
      const item = BB_STATE.stack[from];
      if (!item || (META_BY_KIND[item.kind] && META_BY_KIND[item.kind].fixed) || _GROUP_FORBIDDEN.has(item.kind)) return;
      BB_STATE.stack.splice(from, 1);
      const pos = (childSlotIdx >= 0 && childSlotIdx <= chs.length) ? childSlotIdx : chs.length;
      chs.splice(pos, 0, item);
      grp.config.collapsed = false;
      bbRender();
    } else if (BB_STATE.dragSrcType === 'group_child' && BB_STATE.dragGroupIdx >= 0 && BB_STATE.dragChildIdx >= 0) {
      const srcGrp = BB_STATE.stack[BB_STATE.dragGroupIdx];
      const srcChs = srcGrp && srcGrp.config && srcGrp.config.children;
      if (!Array.isArray(srcChs) || !srcChs[BB_STATE.dragChildIdx]) return;
      const moved = srcChs.splice(BB_STATE.dragChildIdx, 1)[0];
      let pos = (childSlotIdx >= 0 && childSlotIdx <= chs.length) ? childSlotIdx : chs.length;
      if (BB_STATE.dragGroupIdx === groupIdx && childSlotIdx > BB_STATE.dragChildIdx) pos = Math.max(0, pos - 1);
      chs.splice(pos, 0, moved);
      bbRender();
    }
    BB_STATE.dragSrcType = null;
    BB_STATE.dragKind = null;
    BB_STATE.dragStackIdx = -1;
    BB_STATE.dragGroupIdx = -1;
    BB_STATE.dragChildIdx = -1;
  };

  window.bbDropAtSlot = function (ev, slotIdx) {
    ev.preventDefault();
    ev.stopPropagation();
    bbHidePop();
    document.querySelectorAll('.drag-over, .drag-over-card').forEach(el => { el.classList.remove('drag-over'); el.classList.remove('drag-over-card'); });
    const minPos = (BB_STATE.stack[0] && BB_STATE.stack[0].kind === 'start') ? 1 : 0;
    if (BB_STATE.dragSrcType === 'palette' && BB_STATE.dragKind) {
      _insertBlockAt(BB_STATE.dragKind, slotIdx);
    } else if (BB_STATE.dragSrcType === 'stack' && BB_STATE.dragStackIdx >= minPos) {
      const from = BB_STATE.dragStackIdx;
      const item = BB_STATE.stack[from];
      if (!item || (META_BY_KIND[item.kind] && META_BY_KIND[item.kind].fixed)) return;
      BB_STATE.stack.splice(from, 1);
      const maxAfterRemove = (BB_STATE.stack.length && BB_STATE.stack[BB_STATE.stack.length - 1].kind === 'end')
        ? BB_STATE.stack.length - 1
        : BB_STATE.stack.length;
      let ins = slotIdx > from ? slotIdx - 1 : slotIdx;
      ins = Math.max(minPos, Math.min(ins, maxAfterRemove));
      BB_STATE.stack.splice(ins, 0, item);
      bbRender();
    } else if (BB_STATE.dragSrcType === 'group_child' && BB_STATE.dragGroupIdx >= 0 && BB_STATE.dragChildIdx >= 0) {
      const srcGrp = BB_STATE.stack[BB_STATE.dragGroupIdx];
      const srcChs = srcGrp && srcGrp.config && srcGrp.config.children;
      if (!Array.isArray(srcChs) || !srcChs[BB_STATE.dragChildIdx]) return;
      const moved = srcChs.splice(BB_STATE.dragChildIdx, 1)[0];
      const endIdx = (BB_STATE.stack.length && BB_STATE.stack[BB_STATE.stack.length - 1].kind === 'end') ? BB_STATE.stack.length - 1 : BB_STATE.stack.length;
      const ins = Math.max(minPos, Math.min(slotIdx, endIdx));
      BB_STATE.stack.splice(ins, 0, moved);
      bbRender();
    }
    BB_STATE.dragSrcType = null;
    BB_STATE.dragKind = null;
    BB_STATE.dragStackIdx = -1;
    BB_STATE.dragGroupIdx = -1;
    BB_STATE.dragChildIdx = -1;
  };

  window.bbCardDragOver = function (ev, targetIdx) {
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.currentTarget) ev.currentTarget.classList.add('drag-over-card');
  };

  window.bbCardDragLeave = function (ev) {
    if (ev.currentTarget) ev.currentTarget.classList.remove('drag-over-card');
  };

  window.bbDropOnCard = function (ev, targetIdx) {
    ev.preventDefault();
    ev.stopPropagation();
    bbHidePop();
    document.querySelectorAll('.drag-over, .drag-over-card').forEach(el => { el.classList.remove('drag-over'); el.classList.remove('drag-over-card'); });
    const targetItem = BB_STATE.stack[targetIdx];
    if (targetItem && targetItem.kind === 'group' && BB_STATE.dragSrcType !== 'stack') {
      return window.bbDropInGroup(ev, targetIdx, -1);
    }
    if (targetItem && targetItem.kind === 'group' && BB_STATE.dragSrcType === 'stack' && BB_STATE.dragStackIdx !== targetIdx) {
      const dragged = BB_STATE.stack[BB_STATE.dragStackIdx];
      if (dragged && !_GROUP_FORBIDDEN.has(dragged.kind) && !(META_BY_KIND[dragged.kind] && META_BY_KIND[dragged.kind].fixed)) {
        return window.bbDropInGroup(ev, targetIdx, -1);
      }
    }
    const minPos = (BB_STATE.stack[0] && BB_STATE.stack[0].kind === 'start') ? 1 : 0;
    const endIdx = (BB_STATE.stack.length && BB_STATE.stack[BB_STATE.stack.length - 1].kind === 'end')
      ? BB_STATE.stack.length - 1
      : BB_STATE.stack.length;
    if (BB_STATE.dragSrcType === 'palette' && BB_STATE.dragKind) {
      const safePos = Math.max(minPos, Math.min(targetIdx === 0 ? 1 : targetIdx, endIdx));
      _insertBlockAt(BB_STATE.dragKind, safePos);
    } else if (BB_STATE.dragSrcType === 'stack' && BB_STATE.dragStackIdx >= minPos) {
      const from = BB_STATE.dragStackIdx;
      if (from === targetIdx) {
        BB_STATE.dragSrcType = null;
        return;
      }
      const item = BB_STATE.stack[from];
      if (!item || (META_BY_KIND[item.kind] && META_BY_KIND[item.kind].fixed)) return;
      BB_STATE.stack.splice(from, 1);
      const maxAfterRemove = (BB_STATE.stack.length && BB_STATE.stack[BB_STATE.stack.length - 1].kind === 'end')
        ? BB_STATE.stack.length - 1
        : BB_STATE.stack.length;
      const dest = Math.max(minPos, Math.min(targetIdx, maxAfterRemove));
      BB_STATE.stack.splice(dest, 0, item);
      bbRender();
    } else if (BB_STATE.dragSrcType === 'group_child' && BB_STATE.dragGroupIdx >= 0 && BB_STATE.dragChildIdx >= 0) {
      const srcGrp = BB_STATE.stack[BB_STATE.dragGroupIdx];
      const srcChs = srcGrp && srcGrp.config && srcGrp.config.children;
      if (!Array.isArray(srcChs) || !srcChs[BB_STATE.dragChildIdx]) return;
      const moved = srcChs.splice(BB_STATE.dragChildIdx, 1)[0];
      const dest = Math.max(minPos, Math.min(targetIdx, endIdx));
      BB_STATE.stack.splice(dest, 0, moved);
      bbRender();
    }
    BB_STATE.dragSrcType = null;
    BB_STATE.dragKind = null;
    BB_STATE.dragStackIdx = -1;
    BB_STATE.dragGroupIdx = -1;
    BB_STATE.dragChildIdx = -1;
  };

  window.bbToggleFullscreen = function () {
    bbHidePop();
    BB_STATE.fullscreen = !BB_STATE.fullscreen;
    bbRender();
  };

  window.bbSetPaletteTab = function (tab) {
    bbHidePop();
    BB_STATE.paletteTab = (tab === 'advanced') ? 'advanced' : 'common';
    BB_STATE.showAdvanced = (BB_STATE.paletteTab === 'advanced');
    bbRender();
  };

  window.bbToggleAdvanced = function (checked) {
    window.bbSetPaletteTab(checked ? 'advanced' : 'common');
  };

  window.bbToggleEnglishMode = function (checked) {
    bbHidePop();
    BB_STATE.englishMode = !!checked;
    bbRender();
  };

  function _isRfCatalogInstName(nm) {
    return /IQ|XelM8|MT8870|U2004|E4418|RFSW|OSP|SAn|SFE|FC6000/i.test(String(nm || ''));
  }

  function _syncInstChooserFilterForItem(item) {
    if (!item || item.kind !== 'inst') return;
    const nm = (item.config && item.config.inst_name) || 'NI6008';
    const isRf = (item.config && item.config.inst_mode === 'rf') || _isRfCatalogInstName(nm);
    if (!isRf && BB_STATE.instFilter === 'RF') {
      BB_STATE.instFilter = 'USABLE';
    }
  }

  window.bbToggleInstListCollapse = function () {
    BB_STATE.instListCollapsed = !BB_STATE.instListCollapsed;
    if (!BB_STATE.instListCollapsed) {
      const cur = window.bbGetBlockByNavIdx(BB_STATE.qaIdx);
      _syncInstChooserFilterForItem(cur);
    }
    bbRender();
  };

  window.bbToggleInstTraditional = function (idx, useTrad) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.use_traditional = !!useTrad;
    bbRender();
  };

  window.bbStartQa = async function (startStackIdx = 0) {
    bbHidePop();
    await _ensureCatalogLoaded();
    const nav = _getQaNavList();
    let navIdx = nav.findIndex(e => e.stackIdx === startStackIdx);
    if (navIdx < 0) navIdx = 0;
    BB_STATE.view = 'qa';
    BB_STATE.qaIdx = navIdx;
    const it = window.bbGetBlockByNavIdx(navIdx);
    if (it) {
      it.configured = true;
      _syncInstChooserFilterForItem(it);
    }
    bbRender();
    if (startStackIdx > 0 && it && it.kind === 'inst' && it.config && (it.config.inst_mode === 'ni6009' || /ni6008/i.test(it.config.inst_name || '')) && BB_STATE.instListCollapsed && !it._niDiagramOpened) {
      it._niDiagramOpened = true;
      setTimeout(() => window.bbOpenNi6DiagramFromBuilder(navIdx), 0);
    }
  };

  window.bbGoView = function (viewName) {
    bbHidePop();
    BB_STATE.view = viewName;
    if (viewName !== 'export') {
      const alertBox = document.getElementById('genAlertBox');
      if (alertBox) alertBox.style.display = 'none';
    }
    const it = window.bbGetBlockByNavIdx(BB_STATE.qaIdx);
    if (viewName === 'qa' && it) {
      it.configured = true;
      _syncInstChooserFilterForItem(it);
    }
    bbRender();
  };

  window.bbQaStep = function (delta) {
    bbHidePop();
    const nav = _getQaNavList();
    const curIt = window.bbGetBlockByNavIdx(BB_STATE.qaIdx);
    if (curIt) curIt.configured = true;
    const nxt = BB_STATE.qaIdx + delta;
    if (nxt < 0) {
      BB_STATE.view = 'stack';
    } else if (nxt >= nav.length) {
      BB_STATE.view = 'export';
    } else {
      BB_STATE.qaIdx = nxt;
      if (nav[nxt] && nav[nxt].item) {
        nav[nxt].item.configured = true;
        _syncInstChooserFilterForItem(nav[nxt].item);
      }
    }
    bbRender();
  };

  window.bbJumpQa = async function (stackOrNavIdx, subIdx = -1, isNavIndex = false) {
    bbHidePop();
    await _ensureCatalogLoaded();
    const curIt = window.bbGetBlockByNavIdx(BB_STATE.qaIdx);
    if (curIt) curIt.configured = true;
    const nav = _getQaNavList();
    let targetNavIdx = 0;
    if (isNavIndex) {
      targetNavIdx = Math.max(0, Math.min(Number(stackOrNavIdx) || 0, Math.max(0, nav.length - 1)));
    } else {
      const hit = nav.findIndex(e => e.stackIdx === stackOrNavIdx && (subIdx < 0 || e.subIdx === subIdx));
      targetNavIdx = hit >= 0 ? hit : 0;
    }
    BB_STATE.view = 'qa';
    BB_STATE.qaIdx = targetNavIdx;
    if (nav[targetNavIdx] && nav[targetNavIdx].item) {
      nav[targetNavIdx].item.configured = true;
      _syncInstChooserFilterForItem(nav[targetNavIdx].item);
    }
    bbRender();
  };

  window.bbUpdateField = function (idx, key, val, rerender = false) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config[key] = val;
    it.configured = true;
    if (it.kind === 'isn' || it.kind === 'start') _syncCompatInputsFromIsnBlock();
    if (it.kind === 'delay' && key === 'ms') {
      const hint = document.getElementById('bbDelayReadableHint');
      if (hint) hint.textContent = _formatMsReadable(val);
    }
    if (key === 'post_delay_sec' || key === 'post_delay_enabled') {
      const pHint = document.getElementById('bbPostDelayPreview');
      if (pHint) {
        const secVal = Number(it.config.post_delay_sec || 0.5);
        const msOut = Math.max(1, Math.round((Number.isFinite(secVal) && secVal > 0 ? secVal : 0.5) * 1000));
        pHint.textContent = it.config.post_delay_enabled ? `➔ 下一列自動寫入 :Delay,"${msOut}"` : '（未勾選，不加延遲列）';
      }
    }
    if (!rerender) {
      const iniBox = document.getElementById('bbLinkedIniBadgeBox');
      if (iniBox) iniBox.innerHTML = _renderLinkedIniBadge(it, idx);
      if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
    }
    if (rerender) bbRender();
  };

  window.bbUpdateIsnLive = function (idx, key, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config[key] = val;
    it.configured = true;
    _syncCompatInputsFromIsnBlock();
    const nm = String(it.config.barcode_name != null ? it.config.barcode_name : 'ISN').trim() || 'ISN';
    const ln = it.config.isn_len == null ? '' : String(it.config.isn_len).trim();
    const pt = it.config.isn_pattern == null ? '' : String(it.config.isn_pattern).trim();
    const expr = (nm === 'QRISN' && !ln && !pt) ? '{QRISN,,}' : `{  ${nm},${ln},${pt}  }`;
    const prevEl = document.getElementById(`bbIsnRulePreview_${idx}`);
    if (prevEl) prevEl.textContent = expr;
    const hintEl = document.getElementById(`bbIsnRuleHint_${idx}`);
    if (hintEl) {
      hintEl.textContent = (!ln && !pt)
        ? `不限長度 QR / 複合條碼（常見於 11. LOCK，搭配下方 StringScan 依分隔符拆出多欄變數）`
        : `傳統固定碼數條碼：掃碼必須滿 ${ln || '不限'} 碼且符合 ${pt || '任意字元'} 才允許開始測試`;
    }
    const iniBox = document.getElementById('bbLinkedIniBadgeBox');
    if (iniBox) iniBox.innerHTML = _renderLinkedIniBadge(it, idx);
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
  };

  window.bbSetIsnPreset = function (idx, presetKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.enable_scan = true;
    it.config.string_scan_enabled = false;
    if (presetKey === '15_num') {
      Object.assign(it.config, { barcode_name: 'ISN', isn_len: '15', isn_pattern: '[0-9]' });
    } else if (presetKey === '12_alnum') {
      Object.assign(it.config, { barcode_name: 'ISN', isn_len: '12', isn_pattern: '[0-9A-Z]' });
    } else if (presetKey === '3_test') {
      Object.assign(it.config, { barcode_name: 'ISN', isn_len: '3', isn_pattern: '[0-9A-Z]' });
    } else {
      Object.assign(it.config, { barcode_name: 'ISN', isn_len: '17', isn_pattern: '[0-9A-F]' });
    }
    it.configured = true;
    _syncCompatInputsFromIsnBlock();
    bbRender();
  };

  window.bbUpdateListField = function (idx, listKey, rowIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config) return;
    const arr = it.config[listKey];
    if (!Array.isArray(arr) || !arr[rowIdx]) return;
    arr[rowIdx][field] = val;
    it.configured = true;
    const iniBox = document.getElementById('bbLinkedIniBadgeBox');
    if (iniBox) iniBox.innerHTML = _renderLinkedIniBadge(it, idx);
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
  };

  window.bbToggleItemAdv = function (navIdx, checked) {
    const entry = _getQaNavList()[navIdx];
    if (!entry || !entry.item) return;
    const nextVal = !!checked;
    entry.item._showAdv = nextVal;
    if (entry.parentGroup) {
      entry.parentGroup._showAdv = nextVal;
      const chs = entry.parentGroup.config && entry.parentGroup.config.children;
      if (Array.isArray(chs)) chs.forEach(ch => { if (ch) ch._showAdv = nextVal; });
    }
    bbRender();
  };

  window.bbToggleQaAdv = function (checked) {
    window.bbToggleItemAdv(BB_STATE.qaIdx, checked);
  };

  function _escCentimaniRefArg(val) {
    return String(val == null ? '' : val).replace(/(?<!\\)([":;])/g, '\\$1');
  }

  function _simulateExtract(cfg) {
    const raw = String(cfg.sample_log || '');
    const m = String(cfg.extract_mode || 'within').toLowerCase();
    if (m === 'reply_only') {
      const kw = String(cfg.reply_keyword || 'PASS');
      return { ok: raw.includes(kw), text: raw.includes(kw) ? `命中關鍵字 "${kw}" (PASS)` : `未發現關鍵字 "${kw}"`, expr: `Reply: @${kw}` };
    }
    if (m === 'split') {
      const sep = String(cfg.split_sep || ':');
      const idx = parseInt(cfg.split_idx || '1', 10) || 0;
      const parts = sep ? raw.split(sep) : [raw];
      const hit = (idx >= 0 && idx < parts.length) ? parts[idx].trim() : '(超出索引)';
      return { ok: idx >= 0 && idx < parts.length, text: hit, expr: `$${cfg.var_name || 'gOut'}:SplitString,"${_escCentimaniRefArg(sep)}","${idx}"` };
    }
    if (m === 'sub') {
      const s = parseInt(cfg.sub_start || '0', 10) || 0;
      const l = parseInt(cfg.sub_len || '8', 10) || 0;
      return { ok: true, text: raw.substr(s, l), expr: `$${cfg.var_name || 'gOut'}:SubString,"${s}","${l}"` };
    }
    const lRaw = String(cfg.left_delim ?? '').replace(/\\r/g, '\r').replace(/\\n/g, '\n');
    const rRaw = String(cfg.right_delim ?? '').replace(/\\r/g, '\r').replace(/\\n/g, '\n');
    let out = '(未找到左邊界)';
    let ok = false;
    const i1 = lRaw ? raw.indexOf(lRaw) : 0;
    if (i1 >= 0) {
      const start = i1 + lRaw.length;
      const i2 = rRaw ? raw.indexOf(rRaw, start) : raw.length;
      out = (i2 >= 0 ? raw.slice(start, i2) : raw.slice(start)).trim();
      ok = true;
    }
    return {
      ok,
      text: out,
      expr: `$${cfg.var_name || 'gOut'}:WithinString,"${_escCentimaniRefArg(cfg.left_delim || '')}","${_escCentimaniRefArg(cfg.right_delim || '\\n')}",""`
    };
  }

  function _buildExtractAnatomyHtml(c, sim) {
    const m = String(c.extract_mode || 'within').toLowerCase();
    if (m === 'split') {
      const spLbl = (c.split_sep === ' ') ? '空白' : (c.split_sep || ':');
      return `
        <span class="bb-tok" style="background:#DBEAFE; color:#1E40AF;">依「${_esc(spLbl)}」切</span>
        <span style="color:#64748B; font-weight:900;">➔</span>
        <span class="bb-tok" style="background:#E2E8F0; color:#334155;">取第 ${_esc(c.split_idx || '1')} 段</span>
        <span style="color:#64748B; font-weight:900;">➔</span>
        <span class="bb-tok" style="background:#FEF08A; color:#854D0E; border:1px solid #F59E0B;">${_esc(sim.text)}</span>
      `;
    }
    if (m === 'sub') {
      return `
        <span class="bb-tok" style="background:#DBEAFE; color:#1E40AF;">第 ${_esc(c.sub_start || '0')} 碼起</span>
        <span style="color:#64748B; font-weight:900;">➔</span>
        <span class="bb-tok" style="background:#E2E8F0; color:#334155;">取 ${_esc(c.sub_len || '8')} 碼</span>
        <span style="color:#64748B; font-weight:900;">➔</span>
        <span class="bb-tok" style="background:#FEF08A; color:#854D0E; border:1px solid #F59E0B;">${_esc(sim.text)}</span>
      `;
    }
    return `
      <span class="bb-tok" style="background:#DBEAFE; color:#1E40AF;">左：${_esc(c.left_delim || '(行首)')}</span>
      <span style="color:#64748B; font-weight:900;">➔</span>
      <span class="bb-tok" style="background:#FEF08A; color:#854D0E; border:1px solid #F59E0B;">${_esc(sim.text)}</span>
      <span style="color:#64748B; font-weight:900;">➔</span>
      <span class="bb-tok" style="background:#E2E8F0; color:#334155;">右：${_esc(c.right_delim || '\\n')}</span>
    `;
  }

  function _detectCommScenario(c) {
    if (c.extract_mode === 'reply_only') return 'reply_only';
    if (c.comm_scenario && ['prefix_str', 'numeric_lim', 'custom_auto'].includes(c.comm_scenario)) {
      return c.comm_scenario;
    }
    return (c.val_type === '%f' || c.val_type === '%d') ? 'numeric_lim' : 'prefix_str';
  }

  window.bbSelectCommScenario = function (idx, scenKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.comm_scenario = scenKey;
    const isDefaultVerLog = !c.sample_log || c.sample_log.includes('version=1.0.0_release');
    const isDefaultNumLog = c.sample_log && c.sample_log.includes('Temp=42.5');
    if (scenKey === 'reply_only') {
      c.extract_mode = 'reply_only';
      c.reply_keyword = c.reply_keyword || 'PASS';
    } else if (scenKey === 'prefix_str') {
      if (c.extract_mode === 'reply_only' || !c.extract_mode) c.extract_mode = 'within';
      c.val_type = '%s';
      if (isDefaultNumLog) {
        c.sample_log = 'root@DUT:~# cat /etc/version\nFW version=1.0.0_release\nroot@DUT:~#';
        c.left_delim = 'version=';
        c.right_delim = '\\n';
        c.var_name = 'DUT_FW';
        c.expect_min = '1.0.0_release';
        c.expect_max = '';
        it._lastTarget = '1.0.0_release';
      } else {
        const sim = _simulateExtract(c);
        if (sim.ok && sim.text && (!c.expect_min || isDefaultNumLog)) c.expect_min = sim.text;
        c.expect_max = '';
      }
    } else if (scenKey === 'numeric_lim') {
      if (c.extract_mode === 'reply_only' || !c.extract_mode) c.extract_mode = 'within';
      if (c.val_type !== '%d') c.val_type = '%f';
      if (isDefaultVerLog) {
        c.sample_log = 'root@DUT:~# cat /tmp/sensor\nTemp=42.5\nroot@DUT:~#';
        c.left_delim = 'Temp=';
        c.right_delim = '\\n';
        c.var_name = 'DUT_TEMP';
        c.expect_min = '20.0';
        c.expect_max = '65.0';
        it._lastTarget = '42.5';
      } else {
        const sim = _simulateExtract(c);
        const num = parseFloat(sim.text);
        if (sim.ok && !isNaN(num) && (!c.expect_max || isNaN(Number(c.expect_min)))) {
          c.expect_min = String(Number((num * 0.9).toFixed(2)));
          c.expect_max = String(Number((num * 1.1).toFixed(2)));
        }
      }
    } else {
      if (c.extract_mode === 'reply_only' || !c.extract_mode) c.extract_mode = 'within';
    }
    it.configured = true;
    bbRender();
    if (scenKey === 'custom_auto') {
      const ta = document.getElementById(`bbSampleLog_${idx}`);
      if (ta) ta.focus();
    }
  };

  window.bbOnLogMouseUp = function (idx) {
    const ta = document.getElementById(`bbSampleLog_${idx}`);
    const it = window.bbGetBlockByNavIdx(idx);
    if (!ta || !it || typeof ta.selectionStart !== 'number') return;
    if (ta.selectionEnd <= ta.selectionStart) return;
    const picked = ta.value.slice(ta.selectionStart, ta.selectionEnd).trim();
    if (!picked || picked === it._lastTarget) return;
    const tgtEl = document.getElementById(`bbTargetTxt_${idx}`);
    if (tgtEl) tgtEl.value = picked;
    window.bbAutoInferExtract(idx);
  };

  function _buildIniVarHint(c) {
    const vRaw = String(c.var_name || 'DUT_FW').replace(/^\$/, '').trim() || 'DUT_FW';
    if (c.val_type === '%s') {
      const ex = String(c.expect_min || '1.0.0_release');
      return `例：匯出為 <code>*$(${_esc(vRaw)}_SPEC)</code>，換版本只需改 Global.ini <code>${_esc(vRaw)}_SPEC=${_esc(ex)}</code>（免改 Excel）`;
    }
    const dl = String(c.expect_min || '20.0');
    const ul = String(c.expect_max || '65.0');
    return `例：匯出為 <code>*$(${_esc(vRaw)}_DL)~*$(${_esc(vRaw)}_UL)</code>，調上下限只需改 Global.ini（<code>${_esc(dl)}~${_esc(ul)}</code>，免改 Excel）`;
  }

  window.bbToggleCommMoreProto = function () {
    BB_STATE.commMoreProtoOpen = !BB_STATE.commMoreProtoOpen;
    bbRender();
  };

  function _cloneInheritedCommConfig(srcItem) {
    const sc = (srcItem && srcItem.config) || {};
    return Object.assign(_defaultConfigForKind('comm_cmd'), {
      protocol: sc.protocol || 'uart',
      title: 'Next Command',
      command: '',
      port: sc.port || 'COM4',
      alias: sc.alias || 'UART',
      baud_rate: sc.baud_rate || '115200',
      char_mode: sc.char_mode || '',
      app_alias: sc.app_alias || 'CmdConsole',
      app_conn: sc.app_conn || '',
      dut_ip: sc.dut_ip || '192.168.11.143',
      ssh_user: sc.ssh_user || 'root',
      end_prompt: sc.end_prompt ?? '#',
      waiting: sc.waiting || '5000',
      retry: sc.retry || '3',
      skip_connect: (sc.protocol !== 'util_cmd'),
      skip_prompt_check: !!sc.skip_prompt_check,
      close_after: !!sc.close_after,
      keep_open: !!sc.keep_open,
      comm_scenario: 'reply_only',
      extract_mode: 'reply_only',
      reply_keyword: 'PASS'
    });
  }

  function _cloneInheritedSfisConfig(srcItem) {
    const sc = (srcItem && srcItem.config) || {};
    return Object.assign(_defaultConfigForKind('sfis_rw'), {
      rw_mode: (sc.rw_mode && sc.rw_mode !== 'save_link') ? sc.rw_mode : 'get_version',
      table_name: sc.table_name || 'ISN_BASEINFO',
      ref_col_idx: sc.ref_col_idx || '2',
      chk_data2: '',
      title: 'Next SFIS Field',
      field_name: 'SNA',
      var_name: 'sfVal2',
      sfis_scenario: 'raw_mac',
      ref_slice_mode: 'raw',
      sample_sfis_reply: '41947326;60641373'
    });
  }

  function _getSubStepShortLabel(ch) {
    const cfg = (ch && ch.config) || {};
    const m = META_BY_KIND[ch && ch.kind] || {};
    let txt = '';
    if (ch.kind === 'comm_cmd') {
      txt = String(cfg.command || cfg.title || '指令').trim();
    } else if (ch.kind === 'sfis_rw') {
      txt = String(cfg.field_name || cfg.table_name || cfg.var_name || 'get_SFIS').trim();
    } else if (ch.kind === 'delay') {
      txt = `${cfg.ms || '2000'}ms`;
    } else if (ch.kind === 'inst') {
      txt = String(cfg.inst_name || cfg.title_name || '儀器').trim();
    } else {
      txt = String(cfg.title || _blockLabelText(m) || ch.kind).trim();
    }
    if (txt.length > 15) txt = txt.slice(0, 14) + '…';
    return `${m.icon || ''} ${txt}`.trim();
  }

  window.bbAddSamePhaseStep = function (navIdx, addKind) {
    const ent = _resolveNavEntry(navIdx);
    const k = addKind || 'comm_cmd';
    if (!ent || !ent.item || _GROUP_FORBIDDEN.has(k)) return;
    const src = ent.item;
    let sameKindRef = (src.kind === k) ? src : null;
    if (!sameKindRef && ent.parentGroup && Array.isArray(ent.parentGroup.config && ent.parentGroup.config.children)) {
      const prevs = ent.parentGroup.config.children.slice(0, ent.subIdx + 1).reverse();
      sameKindRef = prevs.find(x => x && x.kind === k) || null;
    }
    let newCfg = _defaultConfigForKind(k);
    if (k === 'comm_cmd' && sameKindRef) newCfg = _cloneInheritedCommConfig(sameKindRef);
    else if (k === 'sfis_rw' && sameKindRef) newCfg = _cloneInheritedSfisConfig(sameKindRef);
    const inheritAdv = !!(src._showAdv || (ent.parentGroup && ent.parentGroup._showAdv));
    const newChild = {
      uid: _newUid(),
      kind: k,
      configured: (k === 'comm_cmd' || k === 'sfis_rw'),
      _showAdv: inheritAdv,
      config: newCfg
    };
    if (ent.parentGroup && Array.isArray(ent.parentGroup.config && ent.parentGroup.config.children)) {
      ent.parentGroup.config.children.splice(ent.subIdx + 1, 0, newChild);
      bbJumpQa(ent.stackIdx, ent.subIdx + 1, false);
      return;
    }
    if (_GROUP_FORBIDDEN.has(src.kind)) return;
    const sc = src.config || {};
    const grpTitle = String(sc.title || sc.title_name || (META_BY_KIND[src.kind] && META_BY_KIND[src.kind].shortName) || '同 Phase 指令組').trim();
    const grpRole = (sc.phase_role === '0' || sc.phase_role === '-1') ? sc.phase_role : 'normal';
    const grpItem = {
      uid: _newUid(),
      kind: 'group',
      configured: true,
      _showAdv: inheritAdv,
      config: {
        title: grpTitle,
        collapsed: false,
        phase_role: grpRole,
        same_phase: false,
        title_run_mode: '0',
        retry: String(sc.retry || '0'),
        children: [src, newChild]
      }
    };
    BB_STATE.stack.splice(ent.stackIdx, 1, grpItem);
    bbJumpQa(ent.stackIdx, 1, false);
  };

  window.bbDuplicateNextCommBlock = function (idx) {
    window.bbAddSamePhaseStep(idx, 'comm_cmd');
  };

  function _simulateSfisExtract(cfg) {
    const raw = String(cfg.sample_sfis_reply ?? '');
    const outVar = String(cfg.var_name || 'sfMAC').replace(/^\$/, '').trim() || 'sfMAC';
    const mode = String(cfg.ref_slice_mode || 'raw').toLowerCase();
    if (mode === 'split') {
      const sepRaw = String(cfg.ref_split_sep != null ? cfg.ref_split_sep : ',').replace(/\\,/g, ',');
      const idx = parseInt(cfg.ref_split_idx || '0', 10) || 0;
      const parts = sepRaw ? raw.split(sepRaw) : [raw];
      const ok = (idx >= 0 && idx < parts.length);
      const hit = ok ? parts[idx] : '(超出索引)';
      return { ok, text: hit, expr: `$${outVar}:SplitString,"${_escCentimaniRefArg(sepRaw)}","${idx}";` };
    }
    if (mode === 'sub') {
      const s = parseInt(cfg.ref_sub_start || '0', 10) || 0;
      const l = parseInt(cfg.ref_sub_len || '12', 10) || 0;
      return { ok: true, text: raw.substr(s, l), expr: `$${outVar}:SubString,"${s}","${l}";` };
    }
    if (mode === 'within') {
      const lRaw = String(cfg.ref_left || '');
      const rRaw = String(cfg.ref_right != null ? cfg.ref_right : ';');
      const i1 = lRaw ? raw.indexOf(lRaw) : 0;
      if (i1 < 0) return { ok: false, text: '(未找到左界)', expr: `$${outVar}:WithinString,"${_escCentimaniRefArg(lRaw)}","${_escCentimaniRefArg(rRaw)}","";` };
      const st = i1 + lRaw.length;
      const i2 = rRaw ? raw.indexOf(rRaw, st) : -1;
      if (rRaw && i2 < 0) return { ok: false, text: '(未找到右界)', expr: `$${outVar}:WithinString,"${_escCentimaniRefArg(lRaw)}","${_escCentimaniRefArg(rRaw)}","";` };
      const hit = rRaw ? raw.slice(st, i2) : raw.slice(st);
      return { ok: true, text: hit, expr: `$${outVar}:WithinString,"${_escCentimaniRefArg(lRaw)}","${_escCentimaniRefArg(rRaw)}","";` };
    }
    return { ok: true, text: raw, expr: `$${outVar};` };
  }

  window.bbRefreshSfisExtractPreview = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    const res = _simulateSfisExtract(it.config || {});
    const box = document.getElementById('bbSfisExtractSimBox');
    if (box) {
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span>🔍 試算結果：<b class="mono" style="background:${res.ok ? '#FEF08A' : '#FEE2E2'}; color:${res.ok ? '#854D0E' : '#991B1B'}; padding:1px 8px; border-radius:4px;">${_esc(res.text)}</b></span>
          <span class="mono" style="font-size:0.90rem; color:#1E40AF; font-weight:800;">產生語法：${_esc(res.expr)}</span>
        </div>
      `;
    }
  };

  window.bbSelectSfisScenario = function (idx, scenId) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.sfis_scenario = scenId;
    if (scenId === 'raw_mac') {
      Object.assign(it.config, { rw_mode: 'get_version', table_name: 'ISN_BASEINFO', field_name: 'MAC1', var_name: 'sfMAC', ref_col_idx: '2', chk_data2: '', ref_slice_mode: 'raw', sample_sfis_reply: '001122334455' });
    } else if (scenId === 'imac_12') {
      Object.assign(it.config, { rw_mode: 'get_imac', field_name: 'iMAC', var_name: 'sfMAC', ref_slice_mode: 'sub', ref_sub_start: '0', ref_sub_len: '12', sample_sfis_reply: '001122334455,AABBCCDDEEFF' });
    } else if (scenId === 'multi_bt') {
      Object.assign(it.config, { rw_mode: 'get_version', table_name: 'ISN_BASEINFO', field_name: 'BT1,sn3', var_name: 'sfBT_ID', ref_col_idx: '2', chk_data2: '', ref_slice_mode: 'split', ref_split_sep: ';', ref_split_idx: '0', sample_sfis_reply: '41947326;60641373' });
    } else if (scenId === 'within_tag') {
      Object.assign(it.config, { rw_mode: 'get_version', table_name: 'ASSIGN_SSN', field_name: '', var_name: 'sfSSN', ref_col_idx: '2', chk_data2: '', ref_slice_mode: 'split', ref_split_sep: ']', ref_split_idx: '1', sample_sfis_reply: '[ITEM2,CUSTITEMNM,1]001335U000004' });
    }
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  function _rfInputToCh(rawVal) {
    const s = String(rawVal || '').replace(/mhz/ig, '').trim();
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) return s || '6';
    if (n === 2484) return '14';
    if (n >= 2412 && n <= 2472) return String(Math.round((n - 2407) / 5));
    if (n >= 5160 && n <= 5900) return String(Math.round((n - 5000) / 5));
    return String(Math.round(n));
  }

  function _rfChToMhz(chRaw) {
    const n = Number(String(chRaw || '').trim());
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n === 14) return '2484 MHz';
    if (n >= 1 && n <= 13) return `${2407 + n * 5} MHz`;
    if (n >= 32 && n <= 177) return `${5000 + n * 5} MHz`;
    return '';
  }

  function _rfGetWifiAnts(c) {
    if (Array.isArray(c && c.wifi_antennas) && c.wifi_antennas.length) return c.wifi_antennas.map(String);
    return ['1'];
  }

  function _rfGetBtAnts(c) {
    if (Array.isArray(c && c.bt_antennas) && c.bt_antennas.length) return c.bt_antennas.map(String);
    return ['1'];
  }

  function _rfMakeDefaultRow(rfEng, isRx, ch, ant = '1') {
    const chNum = Number(ch) || 6;
    const is5G = chNum >= 32;
    const bw = is5G ? '40' : '20';
    if (rfEng === 'mt7682_xelm8') {
      return isRx
        ? { channel: String(ch), rate: '11ag_54', tag: `CH${ch}_OFDM-54`, rx_level: '-75', rx_min_ok: '900' }
        : { channel: String(ch), rate: '11ag_54', tag: `CH${ch}_OFDM-54`, target_pwr: '19', pwr_min: '17', pwr_max: '21', evm_max: '-25' };
    }
    return isRx
      ? { channel: String(ch), bw, mcs: '7', antenna: String(ant || '1'), rx_level: '-59' }
      : { channel: String(ch), bw, mcs: '7', antenna: String(ant || '1'), target_pwr: is5G ? '14' : '15', pwr_min: is5G ? '12' : '13', pwr_max: is5G ? '16' : '17', evm_min: '-50', evm_max: '-28' };
  }

  function _getRfEngine(c) {
    return (c && c.rf_engine === 'mt7682_xelm8') ? 'mt7682_xelm8' : 'iqxel';
  }

  function _rfNormalizeRows(c) {
    const rfEng = _getRfEngine(c);
    const dedupeSort = (arr, isRx) => {
      const seen = new Set();
      const out = [];
      (Array.isArray(arr) ? arr : []).forEach(r => {
        const ch = _rfInputToCh(r && r.channel != null ? r.channel : '6');
        const ant = String((r && r.antenna) || '1');
        const k = (rfEng === 'mt7682_xelm8') ? ch : `${ch}__ant${ant}`;
        if (seen.has(k)) return;
        seen.add(k);
        const def = _rfMakeDefaultRow(rfEng, isRx, ch, ant);
        out.push(Object.assign({}, def, r, { channel: ch, antenna: ant }));
      });
      out.sort((a, b) => ((Number(a.channel) || 0) - (Number(b.channel) || 0)) || ((Number(a.antenna) || 1) - (Number(b.antenna) || 1)));
      return out;
    };
    c.tx_tests = dedupeSort(c.tx_tests, false);
    c.rx_tests = dedupeSort(c.rx_tests, true);
  }

  function _rfSyncWifiRowsToAnts(c, rfEng) {
    const ants = _rfGetWifiAnts(c);
    const syncList = (arr, isRx) => {
      const byCh = new Map();
      (Array.isArray(arr) ? arr : []).forEach(r => {
        const ch = _rfInputToCh(r && r.channel != null ? r.channel : '6');
        if (!byCh.has(ch)) byCh.set(ch, r);
      });
      const out = [];
      byCh.forEach((tmpl, ch) => {
        ants.forEach(ant => {
          const def = _rfMakeDefaultRow(rfEng, isRx, ch, ant);
          out.push(Object.assign({}, def, tmpl, { channel: ch, antenna: ant }));
        });
      });
      return out;
    };
    c.tx_tests = syncList(c.tx_tests, false);
    c.rx_tests = syncList(c.rx_tests, true);
    _rfNormalizeRows(c);
  }

  window.bbRfSetWifiAntCount = function (idx, count) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const n = Math.max(1, Math.min(16, parseInt(count, 10) || 1));
    c.wifi_antennas = Array.from({ length: n }, (_, k) => String(k + 1));
    if (n > 1) c.rf_engine = 'iqxel';
    const rfEng = _getRfEngine(c);
    _rfSyncWifiRowsToAnts(c, rfEng);
    it.configured = true;
    bbRender();
  };

  window.bbRfResetWizard = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.rf_wiz_wifi24 = true;
    c.rf_wiz_wifi5 = false;
    c.rf_wiz_bt = false;
    c.rf_wiz_lte = false;
    c.rf_wiz_dir = 'both';
    c.rf_wiz_wifi_scope = 'std';
    c.wifi_antennas = ['1'];
    c.bt_ant_mode = 'ant1';
    c.bt_antennas = ['1'];
    c.rf_quick_mode = 'tx';
    c.tx_tests = [];
    c.rx_tests = [];
    c.bt_tx_tests = [];
    c.bt_rx_tests = [];
    c.lte_tests = [];
    c.rf_adv_tune_open = false;
    it.configured = false;
    bbRender();
  };

  window.bbRfWizardUpdate = function (idx, key, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config[key] = val;
    window.bbRfGenerateComboWizard(idx);
  };

  window.bbRfWizardSetWifiAnt = function (idx, count) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const n = Math.max(1, Math.min(16, parseInt(count, 10) || 1));
    c.wifi_antennas = Array.from({ length: n }, (_, k) => String(k + 1));
    if (n > 1) c.rf_engine = 'iqxel';
    window.bbRfGenerateComboWizard(idx);
  };

  window.bbRfWizardSetBtAnt = function (idx, modeKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.bt_ant_mode = modeKey || 'ant1';
    c.bt_antennas = (modeKey === 'dual') ? ['1', '2'] : (modeKey === 'ant2' ? ['2'] : ['1']);
    window.bbRfGenerateComboWizard(idx);
  };

  window.bbRfGenerateComboWizard = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const instName = String(c.inst_name || 'InstIQApiA');
    const isIqFlex = /iqflex/i.test(instName);
    const isMt8870 = /mt8870/i.test(instName);
    const rfEng = _getRfEngine(c);

    const want24 = (c.rf_wiz_wifi24 !== false);
    const want5 = !isIqFlex && (rfEng !== 'mt7682_xelm8') && (c.rf_wiz_wifi5 !== false);
    const wantBt = (c.rf_wiz_bt !== false);
    const wantLte = isMt8870 && Boolean(c.rf_wiz_lte);
    const dir = String(c.rf_wiz_dir || 'both');
    const scope = (c.rf_wiz_wifi_scope === 'all') ? 'all' : 'std';

    const wifiAnts = (rfEng === 'mt7682_xelm8') ? ['1'] : _rfGetWifiAnts(c);
    if ((want24 || want5) && (wifiAnts.length > 1 || wifiAnts[0] !== '1')) c.rf_engine = 'iqxel';
    const activeEng = _getRfEngine(c);

    const chs24Tx = (scope === 'all')
      ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
      : (activeEng === 'mt7682_xelm8' ? ['1', '7', '13'] : ['1', '6', '11']);
    const chs24Rx = (scope === 'all')
      ? ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
      : (activeEng === 'mt7682_xelm8' ? ['1', '6', '11'] : ['1', '6', '11']);
    const chs5All = ['36', '40', '44', '48', '52', '56', '60', '64', '100', '104', '108', '112', '116', '120', '124', '128', '132', '136', '140', '144', '149', '153', '157', '161', '165'];
    const chs5Std = ['36', '48', '64', '100', '149', '165'];
    const chs5 = (scope === 'all') ? chs5All : chs5Std;

    const txChs = [...(want24 ? chs24Tx : []), ...(want5 ? chs5 : [])];
    const rxChs = [...(want24 ? chs24Rx : []), ...(want5 ? chs5 : [])];
    const wantTx = (dir === 'both' || dir === 'tx');
    const wantRx = (dir === 'both' || dir === 'rx');

    c.tx_tests = [];
    c.rx_tests = [];
    if (wantTx) txChs.forEach(ch => wifiAnts.forEach(ant => c.tx_tests.push(_rfMakeDefaultRow(activeEng, false, ch, ant))));
    if (wantRx) rxChs.forEach(ch => wifiAnts.forEach(ant => c.rx_tests.push(_rfMakeDefaultRow(activeEng, true, ch, ant))));
    _rfNormalizeRows(c);

    c.bt_tx_tests = [];
    c.bt_rx_tests = [];
    if (wantBt) {
      const btAnts = _rfGetBtAnts(c);
      const defTxPwr = String(c.bt_def_tx_pwr || '4');
      const pmin = String((Number(defTxPwr) || 4) - 6);
      const pmax = String((Number(defTxPwr) || 4) + 6);
      const defRxLvl = String(c.bt_def_rx_lvl || '-75');
      const pkt = String(c.bt_pkt_type || '1LE');
      const btMode = pkt === '1LE' ? 'BLE' : pkt;
      const btTxFreqs = ['2402', '2440', '2480'];
      const btRxFreqs = (scope === 'all') ? ['2402', '2440', '2480'] : ['2440'];
      if (wantTx) btTxFreqs.forEach(f => btAnts.forEach(ant => c.bt_tx_tests.push({ freq_mhz: f, antenna: ant, mode: btMode, target_pwr: defTxPwr, pwr_min: pmin, pwr_max: pmax })));
      if (wantRx) btRxFreqs.forEach(f => btAnts.forEach(ant => c.bt_rx_tests.push({ freq_mhz: f, antenna: ant, pkt_type: pkt, rx_level: defRxLvl })));
    }

    c.lte_tests = [];
    if (wantLte) {
      const bw = String(c.lte_def_bw || '10');
      const tp = String(c.lte_def_tx_pwr || '23');
      c.lte_tests = [
        { band: 'B1', freq_mhz: '1950', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' },
        { band: 'B3', freq_mhz: '1747.5', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' },
        { band: 'B7', freq_mhz: '2535', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' },
        { band: 'B41', freq_mhz: '2595', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' },
      ];
    }

    c.rf_quick_mode = dir;
    it.configured = true;
    bbRender();
  };

  window.bbRfToggleWifiAnt = function (idx, antStr) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const cur = new Set(_rfGetWifiAnts(c));
    const a = String(antStr || '1');
    if (cur.has(a)) {
      if (cur.size > 1) cur.delete(a);
    } else {
      cur.add(a);
    }
    c.wifi_antennas = Array.from(cur).sort((x, y) => Number(x) - Number(y));
    if (c.wifi_antennas.length > 1 || c.wifi_antennas[0] !== '1') c.rf_engine = 'iqxel';
    const rfEng = _getRfEngine(c);
    _rfSyncWifiRowsToAnts(c, rfEng);
    it.configured = true;
    bbRender();
  };

  window.bbRfSetBtAntMode = function (idx, modeKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.bt_ant_mode = modeKey || 'ant1';
    c.bt_antennas = (modeKey === 'dual') ? ['1', '2'] : (modeKey === 'ant2' ? ['2'] : ['1']);
    const ants = _rfGetBtAnts(c);
    const syncBt = (arr, isRx) => {
      const byF = new Map();
      (Array.isArray(arr) ? arr : []).forEach(r => {
        const f = String(r.freq_mhz || '2402');
        if (!byF.has(f)) byF.set(f, r);
      });
      const out = [];
      byF.forEach((tmpl, f) => {
        ants.forEach(ant => out.push(Object.assign({}, tmpl, { freq_mhz: f, antenna: ant })));
      });
      return out;
    };
    c.bt_tx_tests = syncBt(c.bt_tx_tests, false);
    c.bt_rx_tests = syncBt(c.bt_rx_tests, true);
    it.configured = true;
    bbRender();
  };

  window.bbRfSwitchEngine = function (idx, newEng) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.rf_engine = (newEng === 'mt7682_xelm8') ? 'mt7682_xelm8' : 'iqxel';
    if (c.rf_engine === 'iqxel' && (!c.settings_str || /XelM8_PathLoss\.ini/i.test(c.settings_str))) {
      c.settings_str = '192.168.100.254,1,2,1,60000,PathLoss.ini';
    }
    if (c.rf_engine === 'mt7682_xelm8') {
      c.tx_tests = (c.tx_tests || []).map(r => Object.assign(_rfMakeDefaultRow('mt7682_xelm8', false, r.channel || '7'), { channel: r.channel || '7' }));
      c.rx_tests = (c.rx_tests || []).map(r => Object.assign(_rfMakeDefaultRow('mt7682_xelm8', true, r.channel || '6'), { channel: r.channel || '6' }));
    } else {
      c.tx_tests = (c.tx_tests || []).map(r => Object.assign(_rfMakeDefaultRow('iqxel', false, r.channel || '6', r.antenna || '1'), { channel: r.channel || '6', antenna: r.antenna || '1' }));
      c.rx_tests = (c.rx_tests || []).map(r => Object.assign(_rfMakeDefaultRow('iqxel', true, r.channel || '6', r.antenna || '1'), { channel: r.channel || '6', antenna: r.antenna || '1' }));
    }
    it.configured = true;
    bbRender();
  };

  window.bbRfApplyMentorCombo = function (idx, comboKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const rfEng = _getRfEngine(c);
    const ants = (rfEng === 'mt7682_xelm8') ? ['1'] : _rfGetWifiAnts(c);
    const makeRows = (chs, isRx) => {
      const rows = [];
      chs.forEach(ch => ants.forEach(ant => rows.push(_rfMakeDefaultRow(rfEng, isRx, ch, ant))));
      return rows;
    };
    if (comboKey === 'smoke_1ch') {
      c.tx_tests = makeRows([rfEng === 'mt7682_xelm8' ? '7' : '6'], false);
      c.rx_tests = [];
    } else if (comboKey === 'starter_24g') {
      const chs = (rfEng === 'mt7682_xelm8') ? ['1', '7', '13'] : ['1', '6', '11'];
      c.tx_tests = makeRows(chs, false);
      c.rx_tests = makeRows(['6'], true);
    } else if (comboKey === 'dual_band') {
      c.tx_tests = makeRows(['1', '6', '11', '36', '100', '149'], false);
      c.rx_tests = makeRows(['6', '36'], true);
    }
    it.configured = true;
    bbRender();
  };

  window.bbRfToggleFreq = function (idx, freqRaw, modeArg) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.tx_tests = Array.isArray(c.tx_tests) ? c.tx_tests : [];
    c.rx_tests = Array.isArray(c.rx_tests) ? c.rx_tests : [];
    const rfEng = _getRfEngine(c);
    const ants = (rfEng === 'mt7682_xelm8') ? ['1'] : _rfGetWifiAnts(c);
    const mode = String(modeArg || c.rf_quick_mode || 'tx').toLowerCase();
    const ch = _rfInputToCh(freqRaw);
    const toggleOne = (listKey, isRx) => {
      const hasAny = c[listKey].some(r => _rfInputToCh(r.channel) === ch);
      if (hasAny) {
        c[listKey] = c[listKey].filter(r => _rfInputToCh(r.channel) !== ch);
      } else {
        ants.forEach(ant => c[listKey].push(_rfMakeDefaultRow(rfEng, isRx, ch, ant)));
      }
    };
    if (mode === 'both' || mode === 'tx_rx') {
      const hasBoth = c.tx_tests.some(r => _rfInputToCh(r.channel) === ch) && c.rx_tests.some(r => _rfInputToCh(r.channel) === ch);
      if (hasBoth) {
        c.tx_tests = c.tx_tests.filter(r => _rfInputToCh(r.channel) !== ch);
        c.rx_tests = c.rx_tests.filter(r => _rfInputToCh(r.channel) !== ch);
      } else {
        if (!c.tx_tests.some(r => _rfInputToCh(r.channel) === ch)) ants.forEach(ant => c.tx_tests.push(_rfMakeDefaultRow(rfEng, false, ch, ant)));
        if (!c.rx_tests.some(r => _rfInputToCh(r.channel) === ch)) ants.forEach(ant => c.rx_tests.push(_rfMakeDefaultRow(rfEng, true, ch, ant)));
      }
    } else if (mode === 'rx') {
      toggleOne('rx_tests', true);
    } else {
      toggleOne('tx_tests', false);
    }
    _rfNormalizeRows(c);
    it.configured = true;
    bbRender();
  };

  window.bbRfAddPreset = function (idx, presetKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.tx_tests = Array.isArray(c.tx_tests) ? c.tx_tests : [];
    c.rx_tests = Array.isArray(c.rx_tests) ? c.rx_tests : [];
    const rfEng = _getRfEngine(c);
    const pushUnique = (listKey, isRx, ch) => {
      if (!c[listKey].some(r => _rfInputToCh(r.channel) === String(ch))) {
        c[listKey].push(_rfMakeDefaultRow(rfEng, isRx, ch));
      }
    };
    if (presetKey === '24g_combo') {
      ['1', '6', '11'].forEach(ch => pushUnique('tx_tests', false, ch));
      pushUnique('rx_tests', true, '6');
    } else if (presetKey === '24g_tx') {
      (rfEng === 'mt7682_xelm8' ? ['1', '7', '13'] : ['1', '6', '11']).forEach(ch => pushUnique('tx_tests', false, ch));
    } else if (presetKey === '5g_tx') {
      ['36', '100', '149'].forEach(ch => pushUnique('tx_tests', false, ch));
    } else if (presetKey === 'add_tx') {
      c.tx_tests.push(_rfMakeDefaultRow(rfEng, false, rfEng === 'mt7682_xelm8' ? '7' : '6'));
    } else if (presetKey === '24g_rx') {
      (rfEng === 'mt7682_xelm8' ? ['1', '6', '11'] : ['6']).forEach(ch => pushUnique('rx_tests', true, ch));
    } else if (presetKey === '5g_rx') {
      pushUnique('rx_tests', true, '36');
    } else if (presetKey === 'add_rx') {
      c.rx_tests.push(_rfMakeDefaultRow(rfEng, true, '6'));
    }
    _rfNormalizeRows(c);
    it.configured = true;
    bbRender();
  };

  window.bbRfQuickAddFreq = function (idx, freqRaw, modeArg) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.tx_tests = Array.isArray(c.tx_tests) ? c.tx_tests : [];
    c.rx_tests = Array.isArray(c.rx_tests) ? c.rx_tests : [];
    const rfEng = _getRfEngine(c);
    const mode = String(modeArg || c.rf_quick_mode || 'tx').toLowerCase();
    const rawStr = String(freqRaw != null ? freqRaw : (document.getElementById(`bbRfFreqInput_${idx}`)?.value || '2412')).trim();
    const ch = _rfInputToCh(rawStr);
    const ants = (rfEng === 'mt7682_xelm8') ? ['1'] : _rfGetWifiAnts(c);
    const pushUnique = (listKey, isRx) => {
      if (!c[listKey].some(r => _rfInputToCh(r.channel) === ch)) {
        ants.forEach(ant => c[listKey].push(_rfMakeDefaultRow(rfEng, isRx, ch, ant)));
      }
    };
    if (mode === 'both' || mode === 'tx_rx') {
      pushUnique('tx_tests', false);
      pushUnique('rx_tests', true);
    } else if (mode === 'rx') {
      pushUnique('rx_tests', true);
    } else {
      pushUnique('tx_tests', false);
    }
    _rfNormalizeRows(c);
    it.configured = true;
    bbRender();
  };

  window.bbRfClearList = function (idx, listKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config) return;
    if (listKey === 'all') {
      it.config.tx_tests = [];
      it.config.rx_tests = [];
      it.config.bt_tx_tests = [];
      it.config.bt_rx_tests = [];
      it.config.lte_tests = [];
    } else {
      it.config[listKey] = [];
    }
    bbRender();
  };

  window.bbRfSetTech = function (idx, techKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rf_tech = techKey || 'wifi24';
    it.config.rf_ui_tab = 'test';
    bbRender();
  };

  window.bbRfSetTab = function (idx, tabKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rf_ui_tab = (tabKey === 'wiring') ? 'wiring' : 'test';
    if (tabKey === 'wiring') BB_STATE.instListCollapsed = true;
    bbRender();
  };

  window.bbRfSelectPort = function (idx, portLabel, antNum) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.rf_port = portLabel;
    const ant = String(antNum || (/[234]/.test(portLabel) ? (portLabel.match(/\d/) || ['1'])[0] : '1'));
    (c.tx_tests || []).forEach(r => { r.antenna = ant; });
    (c.rx_tests || []).forEach(r => { r.antenna = ant; });
    (c.bt_tx_tests || []).forEach(r => { r.antenna = ant; });
    (c.bt_rx_tests || []).forEach(r => { r.antenna = ant; });
    it.configured = true;
    bbRender();
  };

  window.bbRfUpdateSettingsPart = function (idx, partIdx, val, defStr) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const cur = String(c.settings_str || defStr || '192.168.100.254,1,2,1,60000,PathLoss.ini').split(',');
    while (cur.length <= partIdx) cur.push('');
    cur[partIdx] = String(val || '').trim();
    c.settings_str = cur.join(',');
    it.configured = true;
    const lcdEl = document.getElementById(`bbRfLcdPreview_${idx}`);
    if (lcdEl) lcdEl.textContent = c.settings_str;
    const rawEl = document.getElementById(`bbRfRawSettings_${idx}`);
    if (rawEl) rawEl.value = c.settings_str;
  };

  window.bbRfToggleBtFreq = function (idx, freqMhz, modeArg) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.bt_tx_tests = Array.isArray(c.bt_tx_tests) ? c.bt_tx_tests : [];
    c.bt_rx_tests = Array.isArray(c.bt_rx_tests) ? c.bt_rx_tests : [];
    const mode = String(modeArg || c.rf_quick_mode || 'tx').toLowerCase();
    const f = String(freqMhz || '2402').trim();
    const ants = _rfGetBtAnts(c);
    const defTxPwr = String(c.bt_def_tx_pwr || '4');
    const defRxLvl = String(c.bt_def_rx_lvl || '-75');
    const pkt = String(c.bt_pkt_type || '1LE');
    const toggleBt = (listKey, isRx) => {
      const hasAny = c[listKey].some(r => String(r.freq_mhz) === f);
      if (hasAny) {
        c[listKey] = c[listKey].filter(r => String(r.freq_mhz) !== f);
      } else {
        ants.forEach(ant => c[listKey].push(isRx
          ? { freq_mhz: f, antenna: ant, pkt_type: pkt, rx_level: defRxLvl }
          : { freq_mhz: f, antenna: ant, mode: pkt === '1LE' ? 'BLE' : pkt, target_pwr: defTxPwr, pwr_min: String((Number(defTxPwr) || 4) - 6), pwr_max: String((Number(defTxPwr) || 4) + 6) }));
      }
    };
    if (mode === 'both' || mode === 'tx_rx') {
      const hasBoth = c.bt_tx_tests.some(r => String(r.freq_mhz) === f) && c.bt_rx_tests.some(r => String(r.freq_mhz) === f);
      if (hasBoth) {
        c.bt_tx_tests = c.bt_tx_tests.filter(r => String(r.freq_mhz) !== f);
        c.bt_rx_tests = c.bt_rx_tests.filter(r => String(r.freq_mhz) !== f);
      } else {
        if (!c.bt_tx_tests.some(r => String(r.freq_mhz) === f)) toggleBt('bt_tx_tests', false);
        if (!c.bt_rx_tests.some(r => String(r.freq_mhz) === f)) toggleBt('bt_rx_tests', true);
      }
    } else if (mode === 'rx') {
      toggleBt('bt_rx_tests', true);
    } else {
      toggleBt('bt_tx_tests', false);
    }
    it.configured = true;
    bbRender();
  };

  window.bbRfApplyBtCombo = function (idx, comboKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const ants = _rfGetBtAnts(c);
    const defTxPwr = String(c.bt_def_tx_pwr || '4');
    const pmin = String((Number(defTxPwr) || 4) - 6);
    const pmax = String((Number(defTxPwr) || 4) + 6);
    const defRxLvl = String(c.bt_def_rx_lvl || '-75');
    const pkt = String(c.bt_pkt_type || '1LE');
    const btMode = pkt === '1LE' ? 'BLE' : pkt;
    if (comboKey === 'ble_1ch') {
      c.bt_tx_tests = ants.map(ant => ({ freq_mhz: '2402', antenna: ant, mode: btMode, target_pwr: defTxPwr, pwr_min: pmin, pwr_max: pmax }));
      c.bt_rx_tests = [];
    } else {
      c.bt_tx_tests = [];
      ['2402', '2440', '2480'].forEach(f => ants.forEach(ant => c.bt_tx_tests.push({ freq_mhz: f, antenna: ant, mode: btMode, target_pwr: defTxPwr, pwr_min: pmin, pwr_max: pmax })));
      c.bt_rx_tests = ants.map(ant => ({ freq_mhz: '2440', antenna: ant, pkt_type: pkt, rx_level: defRxLvl }));
    }
    it.configured = true;
    bbRender();
  };

  window.bbRfToggleLteBand = function (idx, band, freqMhz) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    c.lte_tests = Array.isArray(c.lte_tests) ? c.lte_tests : [];
    const pos = c.lte_tests.findIndex(r => String(r.band) === String(band));
    if (pos >= 0) c.lte_tests.splice(pos, 1);
    else c.lte_tests.push({ band: String(band), freq_mhz: String(freqMhz), bw: String(c.lte_def_bw || '10'), target_pwr: String(c.lte_def_tx_pwr || '23'), pwr_min: '20', pwr_max: '25' });
    it.configured = true;
    bbRender();
  };

  window.bbRfApplyLteCombo = function (idx, comboKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    const bw = String(c.lte_def_bw || '10');
    const tp = String(c.lte_def_tx_pwr || '23');
    c.lte_tests = (comboKey === 'high')
      ? [{ band: 'B7', freq_mhz: '2535', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' }, { band: 'B41', freq_mhz: '2595', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' }]
      : [{ band: 'B1', freq_mhz: '1950', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' }, { band: 'B3', freq_mhz: '1747.5', bw, target_pwr: tp, pwr_min: '20', pwr_max: '25' }];
    it.configured = true;
    bbRender();
  };

  window.bbRfApplySimpleDefaults = function (idx, techKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const c = it.config;
    if (techKey === 'bt') {
      const tp = String(c.bt_def_tx_pwr || '4');
      const rl = String(c.bt_def_rx_lvl || '-75');
      (c.bt_tx_tests || []).forEach(r => { r.target_pwr = tp; r.pwr_min = String((Number(tp) || 4) - 6); r.pwr_max = String((Number(tp) || 4) + 6); });
      (c.bt_rx_tests || []).forEach(r => { r.rx_level = rl; });
    } else {
      const tp = String(c.wifi_def_tx_pwr || '15');
      const rl = String(c.wifi_def_rx_lvl || '-59');
      (c.tx_tests || []).forEach(r => { r.target_pwr = tp; r.pwr_min = String((Number(tp) || 15) - 2); r.pwr_max = String((Number(tp) || 15) + 2); });
      (c.rx_tests || []).forEach(r => { r.rx_level = rl; });
    }
    it.configured = true;
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
  };

  window.bbRfSetRowField = function (idx, listKey, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config[listKey]) || !it.config[listKey][rIdx]) return;
    it.config[listKey][rIdx][field] = (field === 'channel') ? _rfInputToCh(val) : val;
    it.configured = true;
    if (field === 'channel') {
      const mhzEl = document.getElementById(`bbRfMhz_${idx}_${listKey}_${rIdx}`);
      if (mhzEl) mhzEl.textContent = _rfChToMhz(it.config[listKey][rIdx].channel) || '自訂';
    }
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
  };

  window.bbRfDelRow = function (idx, listKey, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config[listKey])) return;
    it.config[listKey].splice(rIdx, 1);
    bbRender();
  };

  window.bbRefreshExtractPreview = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    const c = it.config || {};
    const res = _simulateExtract(c);
    const anat = document.getElementById(`bbExtractAnatomy_${idx}`);
    if (anat) anat.innerHTML = _buildExtractAnatomyHtml(c, res);
    const iniHint = document.getElementById(`bbIniVarHint_${idx}`);
    if (iniHint) iniHint.innerHTML = _buildIniVarHint(c);
    const box = document.getElementById('bbExtractSimBox');
    if (box) {
      const passDesc = c.extract_mode === 'reply_only'
        ? `回傳含 "${_esc(c.reply_keyword || 'PASS')}" 即 PASS`
        : (c.val_type === '%s'
            ? `$${_esc(c.var_name || 'DUT_FW')} = "${_esc(c.expect_min || '')}"`
            : `$${_esc(c.var_name || 'DUT_FW')} 介於 ${_esc(c.expect_min || '0')} ~ ${_esc(c.expect_max || '0')}`);
      box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span>🔍 試算結果：<b class="mono" style="background:#FEF08A; color:#854D0E; padding:1px 7px; border-radius:4px;">${_esc(res.text)}</b> <span style="color:#475569; margin-left:6px;">(PASS 條件：<b>${passDesc}</b>)</span></span>
          <span class="mono" style="font-size:0.90rem; color:#1E40AF; font-weight:800;">產生語法：${_esc(res.expr)}</span>
        </div>
      `;
    }
    const iniBox = document.getElementById('bbLinkedIniBadgeBox');
    if (iniBox) iniBox.innerHTML = _renderLinkedIniBadge(it, idx);
  };

  window.bbSetInstFilter = function (filterKey) {
    BB_STATE.instFilter = filterKey || 'ALL';
    if (BB_STATE.instFilter === 'RF') BB_STATE.instListCollapsed = false;
    bbRender();
  };

  window.bbSelectBuilderInst = function (idx, instName) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const nm = String(instName || 'NI6008').trim();
    const base = nm.replace(/-\d+$/, '');
    it.config.inst_name = nm;
    BB_STATE.instFilter = _isRfCatalogInstName(nm) ? 'RF' : 'USABLE';
    let autoOpenNi6Diagram = false;
    if (/ni6008/i.test(base)) {
      BB_STATE.instListCollapsed = true;
      it.config.inst_mode = 'ni6009';
      it.config.title_name = 'Measure Voltage Test';
      if (!Array.isArray(it.config.channels) || !it.config.channels.length) {
        it.config.channels = [
          { ch: 0, name: 'VCC_5V', dl: '4.75', ul: '5.25' },
          { ch: 1, name: 'VCC_3V3', dl: '3.15', ul: '3.45' },
        ];
      }
      it._niDiagramOpened = true;
      autoOpenNi6Diagram = true;
    } else if (/iqapi|iqflex|xelm8|mt8870/i.test(base)) {
      it.config.inst_mode = 'rf';
      BB_STATE.instListCollapsed = true;
      it.config.rf_ui_tab = it.config.rf_ui_tab || 'test';
      it.config.rf_engine = (it.config.rf_engine === 'mt7682_xelm8') ? 'mt7682_xelm8' : 'iqxel';
      if (it.config.rf_engine !== 'mt7682_xelm8') it.config.title_name = 'WIFI RF Test';
      if (/mt8870/i.test(base)) {
        it.config.settings_str = 'Ethernet,192.168.2.1,1,1,1,1,Device\\MT8870A_PathLoss.ini';
        it.config.rf_port = 'TRX1 Port1';
      } else if (/iqflex/i.test(base)) {
        it.config.settings_str = '*$(IQ_IP),0,0,3,60000,PathLoss.ini';
        it.config.rf_port = 'RF1';
        if (it.config.rf_tech === 'wifi5' || it.config.rf_tech === 'lte') it.config.rf_tech = 'wifi24';
        it.config.tx_tests = (it.config.tx_tests || []).filter(r => (Number(r.channel) || 0) < 32);
        it.config.rx_tests = (it.config.rx_tests || []).filter(r => (Number(r.channel) || 0) < 32);
      } else if (/xelm8-b/i.test(base)) {
        it.config.settings_str = '*$(IQ_IP),1,2,*$(IQapt),60000,XelM8_PathLoss-B.ini';
        it.config.rf_port = 'RF2A';
      } else if (/xelm8/i.test(base)) {
        it.config.settings_str = '*$(IQ_IP),4,2,*$(IQapt),20000,XelM8_PathLoss.ini';
        it.config.rf_port = 'RF1A';
      } else {
        it.config.settings_str = '192.168.100.254,1,2,1,60000,PathLoss.ini';
        it.config.rf_port = 'RF1A';
      }
    } else {
      BB_STATE.instListCollapsed = true;
      it.config.inst_mode = 'catalog';
      it.config.title_name = `${nm} Test`;
      if (/feasa/i.test(base)) {
        it.config.title_name = 'Feasa LED Color Check';
        it.config.driver_mode = it.config.driver_mode || 'analyser';
        it.config.led_ch = it.config.led_ch || '01';
        it.config.dl_val = '515';
        it.config.ul_val = '535';
        it.config.led_int_min = it.config.led_int_min || '1000';
        it.config.led_int_max = it.config.led_int_max || '99999';
      } else if (/^rst$/i.test(base)) {
        it.config.title_name = 'Acoustic SPL Test';
        it.config.rst_driver_mode = it.config.rst_driver_mode || 'main';
        it.config.ts_phase = it.config.ts_phase || (it.config.rst_driver_mode === 'main' ? 'SPK' : 'RECMIC');
        it.config.return_item = it.config.return_item || 'Freqresp -SPK-in1,0';
        it.config.parse_tool = it.config.parse_tool || 'TrustSystem_Return_Tool.exe';
        it.config.ret_var = it.config.ret_var || 'TS_SPL';
        it.config.dl_val = '50.0';
        it.config.ul_val = '105.0';
      } else if (/fc6000/i.test(base)) {
        it.config.title_name = 'Sub-G_Cal';
        it.config.fc_mode = it.config.fc_mode || 'fcrg';
        it.config.dl_val = '433.4200';
        it.config.ul_val = '434.4200';
        it.config.pwr_dl = it.config.pwr_dl || '-20';
        it.config.pwr_ul = it.config.pwr_ul || '20';
      } else if (/u2004|e4418/i.test(base)) {
        it.config.title_name = `${nm} RF Power Test`;
        it.config.pm_freq = it.config.pm_freq || '2437';
        it.config.pm_loss = it.config.pm_loss || '0.5';
        it.config.dl_val = '12.0';
        it.config.ul_val = '18.0';
      } else if (/san9000/i.test(base)) {
        it.config.title_name = 'Spectrum Analyzer Test';
        it.config.sa_mode = it.config.sa_mode || 'RFPWR';
        it.config.sa_freq = it.config.sa_freq || '2437';
        it.config.sa_span = it.config.sa_span || '20';
        it.config.dl_val = '-10';
        it.config.ul_val = '25';
      } else if (/osp120/i.test(base)) {
        it.config.title_name = 'RF Switch Routing';
        it.config.rf_sw_port = it.config.rf_sw_port || '1';
      } else if (/scptds/i.test(base)) {
        it.config.title_name = 'Scope Measure Test';
        it.config.scope_ch = it.config.scope_ch || 'CH1';
        it.config.scope_func = it.config.scope_func || 'PK2PK';
        it.config.dl_val = '3.0';
        it.config.ul_val = '3.6';
      } else if (/chroma6310|keithley2380/i.test(base)) {
        it.config.title_name = `${nm} E-Load Test`;
        it.config.eload_mode = it.config.eload_mode || 'CC';
        it.config.eload_val = it.config.eload_val || '1.0';
        it.config.dl_val = '0.9';
        it.config.ul_val = '1.1';
      } else if (/ni4461|hxtaudio|sau3751/i.test(base)) {
        it.config.title_name = `${nm} Audio Analysis`;
        it.config.audio_freq = it.config.audio_freq || '1000';
        it.config.dl_val = '60.0';
        it.config.ul_val = '100.0';
      } else if (/dio6509/i.test(base)) {
        it.config.title_name = 'DIO6509 Pin Control';
        it.config.dio_pin = it.config.dio_pin || 'P0.0';
        it.config.dio_action = it.config.dio_action || 'high';
        it.config.dl_val = '1';
        it.config.ul_val = '1';
      } else if (/pph1503|pss1503|ps2005|ipower|ipro|keithley2302|chroma615/i.test(base)) {
        it.config.title_name = `${nm} Power Control`;
        it.config.pwr_action = it.config.pwr_action || 'mcurr';
        it.config.pwr_ch = it.config.pwr_ch || '1';
        it.config.pwr_volt = it.config.pwr_volt || '12';
        it.config.pwr_curr = it.config.pwr_curr || (/ps2005/i.test(base) ? '4' : '2');
        it.config.pwr_wait_ms = it.config.pwr_wait_ms || '500';
        it.config.dl_val = '50';
        it.config.ul_val = '800';
      } else if (/agilent34401|keithley2700|mda2700|daq970a|gdm/i.test(base)) {
        it.config.title_name = `${nm} Multi-Measure Check`;
        it.config.dmm_verified = /agilent34401|mda2700|keithley2700/i.test(base);
        const defFn = /agilent34401/i.test(base) ? 'MSVOLT' : 'DCV';
        const defCh = /2700/i.test(base) ? '101' : '1';
        it.config.dmm_func = defFn;
        it.config.dmm_ch = defCh;
        it.config.dl_val = '3.15';
        it.config.ul_val = '3.45';
        it.config.dmm_items = [{ func: defFn, ch: defCh, name: /2700/i.test(base) ? 'VCC_CH101' : 'gDmmVolt', dl: '3.15', ul: '3.45' }];
      } else if (/devuart|scpicontroller|transmitter|vnxrfsw/i.test(base)) {
        it.config.title_name = `${nm} SubDevice Control`;
        it.config.subdev_cmd = /devuart/i.test(base)
          ? ':sDev.Announce,"SAT{1},start"'
          : (/transmitter/i.test(base) ? ':sDev.TCP_Transfer,"PING"' : (/vnxrfsw/i.test(base) ? ':sDev.setSwitch,"1","1"' : ':Dev.Query,"READ?"'));
      }
    }
    it.configured = true;
    bbRender();
    if (autoOpenNi6Diagram) {
      setTimeout(() => { window.bbOpenNi6DiagramFromBuilder(idx); }, 0);
    }
  };

  window.bbSetQrIsnPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.enable_scan = true;
    it.config.barcode_name = 'QRISN';
    it.config.isn_len = '';
    it.config.isn_pattern = '';
    it.config.string_scan_enabled = true;
    it.config.string_scan_fmt = '-%en-%en-%en-%en-%en-%en';
    it.config.string_scan_ref = '$gL1;$gL2;$gL3;$gL4;$gL5;$gL6;';
    it.configured = true;
    _syncCompatInputsFromIsnBlock();
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbSetLedPreset = function (idx, preset) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    const map = {
      green: { dl: '515', ul: '535', title: 'Feasa Green LED Check' },
      red: { dl: '620', ul: '645', title: 'Feasa Red LED Check' },
      blue: { dl: '455', ul: '480', title: 'Feasa Blue LED Check' },
      amber: { dl: '580', ul: '600', title: 'Feasa Amber LED Check' },
      white: { dl: '440', ul: '650', title: 'Feasa White LED Check' },
    };
    const p = map[preset] || map.green;
    it.config.dl_val = p.dl;
    it.config.ul_val = p.ul;
    it.config.title_name = p.title;
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  function _getBlockSortRank(item) {
    const k = item.kind;
    const c = item.config || {};
    if (k === 'start') return -10;
    if (k === 'isn') return 0;
    if (k === 'sfis_route') return 10;
    if (k === 'sfis_rw') {
      return (c.rw_mode === 'save_link') ? 90 : 20;
    }
    if (k === 'multi_sku') return 30;
    if (k === 'fixture') return 40;
    if (['ext_file', 'set_val', 'add_attr', 'sfis_bypass', 'subdev_finalgo', 'usb_fw', 'stream_flash'].includes(k)) return 45;
    if (k === 'psu_ps2005') return 48;
    if (k === 'inst') {
      const nm = String(c.inst_name || '').toLowerCase();
      // 電源與量測電壓/電錶先於開機與通訊 (確認供電無異常)；RF/FeasaLED 放開機指令之後
      if (/rf|iq|xelm8|mt8870|feasa|led|ni4461|audio/i.test(nm) || c.inst_mode === 'rf') return 85;
      return 50;
    }
    if (k === 'delay') return 55;
    if (k === 'telnet_login') return 58;
    if (k === 'tbd_stub') return 62;
    if (k === 'ping') return 60;
    if (k === 'comm_cmd') return 70;
    if (k === 'group') return 68;
    if (k === 'var_check') return 75;
    if (k === 'python') return 80;
    if (k === 'acoustic_rst') return 82;
    if (k === 'feasa_led') return 84;
    if (k === 'prompt_box') return 88;
    if (k === 'sfis_upload') return 92;
    if (k === 'teardown') return 950;
    if (k === 'end') return 999;
    return 65;
  }

  window.bbAutoSortStack = function () {
    const decorated = BB_STATE.stack.map((it, origIdx) => ({ it, origIdx, rank: _getBlockSortRank(it) }));
    decorated.sort((a, b) => (a.rank - b.rank) || (a.origIdx - b.origIdx));
    BB_STATE.stack = decorated.map(x => x.it);
    BB_STATE.autoSortMsg = '✅ 已依標準 ATE 開機測試順序重排：開始 ➔ 條碼 ➔ 路由 ➔ SFIS讀值 ➔ SKU ➔ 治具/量測 ➔ PING/指令 ➔ 上傳SFIS ➔ 清理(Phase 97) ➔ 結束。';
    bbRender();
  };

  window.bbResetAllState = function (silent = true) {
    BB_STATE.view = 'stack';
    BB_STATE.fullscreen = false;
    BB_STATE.paletteTab = 'common';
    BB_STATE.showAdvanced = false;
    BB_STATE.qaShowAdv = false;
    BB_STATE.instFilter = 'USABLE';
    BB_STATE.rfIntentFilter = 'all';
    BB_STATE.instSearch = '';
    BB_STATE.instListCollapsed = false;
    BB_STATE.showPendingInsts = false;
    BB_STATE.showPendingRfInsts = false;
    BB_STATE.instSummaryOpen = true;
    BB_STATE.instSummaryShowAll = false;
    BB_STATE.livePreviewOpen = false;
    BB_STATE.livePreviewShowAllRows = false;
    BB_STATE.qaIdx = 0;
    BB_STATE.exportOpts = {
      station_name_mode: 'fixed',
      no_hw_phase_pause: false,
      run_syntax_check: true
    };
    BB_STATE.stack = [
      { uid: _newUid(), kind: 'start', configured: true, config: _defaultConfigForKind('start') },
      { uid: _newUid(), kind: 'isn', configured: true, config: _defaultConfigForKind('isn') },
      { uid: _newUid(), kind: 'sfis_route', configured: false, config: _defaultConfigForKind('sfis_route') },
      { uid: _newUid(), kind: 'comm_cmd', configured: false, config: _defaultConfigForKind('comm_cmd') },
      { uid: _newUid(), kind: 'teardown', configured: false, config: _defaultConfigForKind('teardown') },
      { uid: _newUid(), kind: 'end', configured: true, config: _defaultConfigForKind('end') }
    ];
    BB_STATE.autoSortMsg = silent ? '' : '🔄 已恢復預設完整流程（開始 ➔ 條碼 ➔ chkRoute ➔ 指令 ➔ 清理 ➔ 結束）。';
    const alertBox = document.getElementById('genAlertBox');
    if (alertBox) alertBox.style.display = 'none';
    if (typeof window.bbRender === 'function') window.bbRender();
  };

  window.bbResetDefaultStack = function () {
    window.bbResetAllState(false);
  };

  window.bbLoadSingleInstPreset = function () {
    const startCfg = _defaultConfigForKind('start');
    startCfg.debug_mode = '1';
    startCfg.sfis_enable = '0';
    const isnCfg = _defaultConfigForKind('isn');
    isnCfg.enable_scan = false;
    BB_STATE.stack = [
      { uid: _newUid(), kind: 'start', configured: true, config: startCfg },
      { uid: _newUid(), kind: 'isn', configured: true, config: isnCfg },
      { uid: _newUid(), kind: 'inst', configured: false, config: _defaultConfigForKind('inst') },
      { uid: _newUid(), kind: 'teardown', configured: true, config: _defaultConfigForKind('teardown') },
      { uid: _newUid(), kind: 'end', configured: true, config: _defaultConfigForKind('end') }
    ];
    BB_STATE.qaIdx = 0;
    BB_STATE.autoSortMsg = '⚡ 已切換為「純儀器單測骨架」（開始 ➔ 免掃條碼 ➔ 儀器挑選 ➔ 清理 ➔ 結束），點選儀器卡即可挑機器直出測檔！';
    const alertBox = document.getElementById('genAlertBox');
    if (alertBox) alertBox.style.display = 'none';
    bbRender();
  };

  function _collectPrecedingVars(beforeNavIdx) {
    const vars = [];
    const seen = new Set();
    const addV = (vn, src) => {
      const clean = String(vn || '').replace(/^\$|\*\(|\)$/g, '').trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      vars.push({ name: clean, source: src });
    };
    addV('ISN', '條碼掃描');
    const nav = _getQaNavList();
    const limit = Math.min(Number(beforeNavIdx) || 0, nav.length);
    for (let i = 0; i < limit; i++) {
      const b = nav[i] && nav[i].item;
      if (!b) continue;
      const bc = (b && b.config) || {};
      const numL = nav[i].numLabel || `#${i + 1}`;
      const lbl = (META_BY_KIND[b.kind] && META_BY_KIND[b.kind].shortName) || b.kind;
      if (b.kind === 'comm_cmd' && bc.extract_mode !== 'reply_only') {
        addV(bc.var_name || 'gCmdOut', `${numL} ${lbl}`);
        if (Array.isArray(bc.multi_refs)) bc.multi_refs.forEach(mr => addV(mr && mr.var_name, `${numL} ${lbl}(多變數)`));
      }
      if (b.kind === 'dll_call') {
        if (bc.var_name) addV(bc.var_name, `${numL} DLL/Util`);
        if (bc.ref && String(bc.ref).startsWith('$')) addV(bc.ref, `${numL} DLL/Util`);
      }
      if (b.kind === 'sfis_rw' && bc.rw_mode !== 'save_link') addV(bc.var_name || 'sfMAC', `${numL} ${lbl}`);
      if (b.kind === 'prompt_box' && bc.prompt_mode === 'input') addV(bc.var_name || 'ScanSub', `${numL} ${lbl}`);
      if (b.kind === 'set_val' || b.kind === 'ext_file' || b.kind === 'math_opr') addV(bc.var_name, `${numL} ${lbl}`);
      if (b.kind === 'inst') {
        if (Array.isArray(bc.channels)) bc.channels.forEach(ch => addV(ch.name, `${numL} NI6008`));
        if (/feasa/i.test(bc.inst_name || '')) { addV('LED_Wave', `${numL} FeasaLED`); addV('LED_Int', `${numL} FeasaLED`); }
        if (/pph1503|ps2005|ipower/i.test(bc.inst_name || '') && bc.pwr_action === 'mcurr') addV('gCurr', `${numL} ${bc.inst_name}`);
        if (/34401|2700|mda2700|u2004a/i.test(bc.inst_name || '')) addV('gDmmVal', `${numL} ${bc.inst_name}`);
      }
    }
    return vars;
  }

  function _computeLinkedIniItems(item) {
    const c = (item && item.config) || {};
    const out = [];
    switch (item.kind) {
      case 'start': {
        const dc = Math.max(1, Math.min(4, Number(c.dut_count || 1)));
        out.push(`System.ini: StationList=${c.station || 'MB'}, StationName=${c.station || 'MB'}`);
        out.push(`System.ini: DebugMode=${c.debug_mode ?? '1'}, SFIS_Enable=${c.sfis_enable ?? '0'}`);
        out.push(`Global.ini [Settings]: LOAD_1=true` + (dc > 1 ? ` ~ LOAD_${dc}=true` : ' (單槽)'));
        break;
      }
      case 'isn':
        out.push(c.enable_scan === false
          ? 'DUTs Sheet: ScanBarcode 留空（本工站免掃條碼）'
          : `DUTs Sheet: ScanBarcode={${c.barcode_name || 'ISN'},${c.isn_len ?? 3},${c.isn_pattern ?? '[0-9A-Z]'}}`);
        break;
      case 'sfis_route':
        out.push(`System.ini [System]: SFIS_Enable=${c.sfis_mode === 'online' ? '1' : '0'}`);
        out.push(`Phase 位置: ${c.use_phase0 === false ? 'NormalTest (Phase 1+ 計入 CT)' : 'PrepareTest (Phase 0 Pretest 不計 CT/失敗重掃)'}`);
        if (c.enable_chkroute !== false) {
          out.push(`Station Sheet: ${c.chkroute_title || '0,CheckRoute'} ➔ :SfCheckRoute (ExecMode=${c.chkroute_exec_mode || '8'}, Waiting=${c.chkroute_waiting || '2000'})`);
        } else {
          out.push('Station Sheet: 已關閉 :SfCheckRoute（僅顯示條碼）');
        }
        if (c.sfis_mode === 'online') {
          out.push(`System.ini [SFIS]: SFIS_TSP=${c.tsp || 'PEGA,2'}, SFIS_WebLink=${(c.weblink || '').slice(0, 56)}`);
          if (c.login_id) out.push(`System.ini [SFIS]: SFIS_LoginID=${c.login_id}, SFIS_AutoLogin=1`);
        }
        if (c.require_uart !== false) out.push('DUTs Sheet: 確保存在 UART 連線與 *$(DUT_UR1)');
        break;
      case 'comm_cmd': {
        const p = String(c.protocol || 'uart').toLowerCase();
        if (p === 'uart') {
          out.push(`Global.ini [Settings]: DUT_UR1=${c.port || 'COM4'}`);
          out.push(`DUTs Sheet: "Uart","${c.alias || 'UART'}","*$(DUT_UR1),${c.baud_rate || '115200'}..."`);
        } else if (p === 'ssh' || p === 'telnet') {
          out.push(`Global.ini [Settings]: DUTIP_1=${c.dut_ip || '192.168.11.143'}, PCIP_1=192.168.11.3`);
          out.push(`DUTs Sheet: "${p.toUpperCase()}","${p === 'ssh' ? 'SSH1' : 'TELNET1'}","*$(PCIP_1),*$(DUTIP_1)..."`);
        } else if (p === 'util_cmd' || p === 'utility_cmd') {
          out.push('免建 DUTs 連線（Centimani 內建 :Utility.CMD 直接執行外部工具）');
        } else {
          const apA = c.app_alias || 'CmdConsole';
          const apC = c.app_conn || 'C:\\Windows\\System32\\cmd.exe,0,5000,';
          out.push(`DUTs Sheet: "APP","${apA}","${apC}"`);
        }
        if (c.use_ini_var && c.extract_mode !== 'reply_only') {
          const vn = c.var_name || 'DUT_FW';
          out.push(c.val_type === '%s'
            ? `Global.ini [Scripts]: ${vn}_SPEC=${c.expect_min || ''}`
            : `Global.ini [Scripts]: ${vn}_DL=${c.expect_min || '0'}, ${vn}_UL=${c.expect_max || '0'}`);
        }
        break;
      }
      case 'var_check':
        if (c.use_ini_var) {
          const vn = c.var_name || 'gVal';
          out.push(c.check_mode === 'string'
            ? `Global.ini [Scripts]: ${vn}_EXPECT=${c.expect_str || 'PASS'}`
            : `Global.ini [Scripts]: ${vn}_DL=${c.dl || '0'}, ${vn}_UL=${c.ul || '100'}`);
        } else {
          out.push('Station Sheet 直接比對（未抽出到 Global.ini）');
        }
        break;
      case 'inst': {
        const nm = c.inst_name || 'NI6008';
        if (/ni6008/i.test(nm)) {
          out.push(`Instrument Sheet: 掛載 NI6008 (${c.dev_id || 'Dev1'})`);
          out.push(`Global.ini [Settings]: DAQ_1=${c.dev_id || 'Dev1'}`);
        } else if (/^rst$/i.test(nm)) {
          out.push('Instrument Sheet: 掛載 RST (Sub=1, RST.dll)');
          out.push(`Global.ini [Scripts]: TS_Phase=${c.ts_phase || 'RECMIC'}`);
        } else if (/ps2005|pph1503|pss1503/i.test(nm)) {
          out.push(`Instrument Sheet: 掛載 ${nm}`);
          out.push(`Global.ini [Settings]: ${c.pwr_volt ? `Voltage=${c.pwr_volt}V` : 'GPIB 位址設定'}`);
        } else if (/feasa/i.test(nm)) {
          out.push(`Instrument Sheet: 掛載 ${nm} (${c.driver_mode === 'devuart' ? 'DevUart.dll' : 'LED_analyser.dll'})`);
          out.push('Global.ini [Settings]: FEASA_COM / LED_AZ1');
        } else {
          out.push(`Instrument Sheet: 掛載 ${nm}`);
          out.push('Global.ini [Settings]: 依儀器設定寫入對應 GPIB / COM / IP');
        }
        break;
      }
      case 'fixture':
        if (c.fixture_type === 'pneumatic') {
          const fxAl = c.fx_alias || 'UARTF';
          const fxBr = c.baud_rate || '9600';
          const iv = c.ini_var || 'PCUART_fixture_1';
          const cm = String(c.char_mode || 'ascii').toLowerCase();
          out.push(`Global.ini [Settings]: ${iv}=${c.com_port || 'COM8'}`);
          out.push(`DUTs Sheet: "Uart","${fxAl}","*$(${iv}),${fxBr},8,One..."`);
          if (cm === 'hex' || cm === 'mix') out.push(`Station Sheet: :AddAttribute,"${fxAl}","CharMode","${cm === 'hex' ? 'Hex' : 'Mix'}"`);
          if (c.dynamic_com) out.push(`Station Sheet: :AddAttribute,"${fxAl}","COM","*(comport)" + :Parameter`);
          if (c.auto_release) out.push(`Phase 97 收尾: ${fxAl}@${c.auto_release_cmd || 'F\\r\\n'} ＋ :Disconnect,"${fxAl}"`);
        } else if (c.fixture_type === 'ipower') {
          out.push('Instrument / Switch: 掛載 IPOWER2401');
        } else {
          out.push('無治具：不修改 INI 與 DUTs');
        }
        break;
      case 'ping':
        out.push(`Global.ini [Settings]: DUTIP_1=${c.dut_ip || '192.168.11.143'}, PCIP_1=${c.pc_ip || '192.168.11.3'}`);
        break;
      case 'sfis_upload': {
        const cnt = (c.items || []).length || 1;
        out.push(`寫入 ${cnt} 筆 :SfSaveLinkData 至 SFIS（無須修改 Global.ini）`);
        break;
      }
      case 'end':
        out.push(`System.ini [System]: StationName=${BB_STATE.exportOpts.station_name_mode === 'ask' ? '(留空，開程式跳出站別選單)' : '寫入目前站名（開程式直接進本站）'}`);
        out.push(`System.ini [Checksum]: 匯出時由 LoadScript.dll 自動寫入 64 碼簽章`);
        break;
      case 'group':
        out.push('此群組內之所有子積木共用單一 Phase；INI 連動依各自子積木預覽顯示');
        break;
      case 'dll_call': {
        const dm = String(c.dll_mode || 'utility').toLowerCase();
        const ua = String(c.util_action || 'gen_dt').toLowerCase();
        if (dm === 'utility') {
          if (ua === 'get_com') {
            const portId = String(c.port_id || '*$(PortID)').trim() || '*$(PortID)';
            const tgtAl = String(c.target_alias || 'LinuxUART').trim() || 'UART';
            out.push(`Global.ini [Scripts]: ${portId} (USB PortID)`);
            if (tgtAl !== 'UART') out.push(`DUTs Sheet: 掛載 "${tgtAl}" 連線列並動態綁定 COM Port`);
          } else {
            out.push('Global.ini / DUTs Sheet: 免改動（直接呼叫內建 UtilityLibrary.dll 指令）');
          }
        } else if (dm === 'autlabs') {
          out.push('DUTs Sheet Connection: "DLL:AutLabs.dll","autLabs","*$(AL_Alias),ON,ON"（放於主程式 API\\）');
          out.push('Global.ini [Scripts]/[Settings]: AULAB=1、PCT=60000、AL_Alias=Tester1');
        } else if (dm === 'robot') {
          out.push('DUTs Sheet Connection: "DLL:RobotClient.dll","Robot","*$(RobotIP_1),192.168.127.100,20000,*$(SLOTNO_1),10000,0,0"（放於 API\\）');
          out.push('Global.ini [Scripts]/[Settings]: RobotIP_1=192.168.127.106、FStatusTimeOut=60000');
        } else if (dm === 'campega') {
          if (c.cam_action === 'smcc_cap') {
            out.push('DUTs Sheet Connection: "DLL:SMRCameraCapture.dll","SMCC","TEST"（放於主程式 API\\）');
          } else {
            out.push('DUTs Sheet Connection: "DLL:dllCam.dll","CamPEGA",".\\API\\sample.ini"（放於主程式 API\\）');
          }
        } else {
          const df = String(c.dll_file || 'AutLabs.dll').trim() || 'AutLabs.dll';
          const da = String(c.dll_alias || 'autLabs').trim() || 'autLabs';
          const ia = String(c.init_arg || '').trim();
          out.push(`DUTs Sheet Connection: "DLL:${df}","${da}","${ia}"（請確認檔案放於主程式 API\\）`);
        }
        break;
      }
      default:
        out.push('無須額外修改 INI（跟隨流程動態編譯寫入 Station Sheet）');
    }
    return out;
  }

  function _bbRenderStyleCAccordion(stateKey, titleHtml, summaryHtml, bodyHtml, opts) {
    const o = opts || {};
    const isOpen = !!BB_STATE[stateKey];
    const cls = o.accentClass || 'accent-slate';
    const chev = isOpen ? '&lt;&lt;' : '&gt;&gt;';
    const tip = isOpen ? '點擊收合內容' : '點擊展開檢視明細';
    return `
      <div class="bb-acc-c ${cls} ${isOpen ? 'is-open' : ''}" style="${o.style || ''}">
        <button type="button" class="bb-acc-c-hdr" onclick="bbToggleAcc('${stateKey}')" title="${tip}">
          <span style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0; flex:1;">
            ${titleHtml}
            ${(!isOpen && summaryHtml) ? `<span class="mono" style="font-size:0.86rem; color:#475569; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${summaryHtml}</span>` : ''}
          </span>
          <span class="bb-acc-c-chev" aria-label="${isOpen ? '收合' : '展開'}">${chev}</span>
        </button>
        ${isOpen ? `<div class="bb-acc-c-body">${bodyHtml}</div>` : ''}
      </div>
    `;
  }

  window.bbToggleAcc = function (stateKey) {
    if (!stateKey) return;
    BB_STATE[stateKey] = !BB_STATE[stateKey];
    bbRender();
  };

  function _bbEnsureFxCmds(c) {
    if (Array.isArray(c.fx_cmds) && c.fx_cmds.length > 0) return c.fx_cmds;
    const cmd0 = (c.fx_cmd != null && String(c.fx_cmd) !== '') ? String(c.fx_cmd) : 'G\\r\\n';
    const rep0 = String(c.fx_reply != null ? c.fx_reply : '');
    const fmt0 = String(c.char_mode || 'ascii').toLowerCase() === 'hex' ? 'Hex' : 'ASCII';
    const del0 = String(c.delay_ms != null && c.delay_ms !== '' ? c.delay_ms : '3000');
    c.fx_cmds = [{ cmd: cmd0, reply: rep0, fmt: fmt0, delay_ms: del0 }];
    return c.fx_cmds;
  }

  function _renderLinkedIniBadge(item) {
    const lines = _computeLinkedIniItems(item);
    if (!lines.length) return '';
    const titleHtml = `<span style="font-size:0.95rem; font-weight:900; color:#0369A1;">🔗 此積木連動的 INI / 工作表預覽（共 ${lines.length} 項）</span>`;
    const summaryHtml = _esc(lines[0].slice(0, 62)) + (lines[0].length > 62 || lines.length > 1 ? ' …' : '');
    const bodyHtml = `
      <div style="display:flex; flex-direction:column; gap:4px;">
        ${lines.map(ln => `<div class="mono" style="font-size:0.94rem; color:#334155;">• ${_esc(ln)}</div>`).join('')}
      </div>
    `;
    return _bbRenderStyleCAccordion('iniPreviewOpen', titleHtml, summaryHtml, bodyHtml, {
      accentClass: 'accent-sky',
      style: 'margin-top:12px;'
    });
  }

  function _buildPreviewTitleStr(baseTitle, runMode, retry) {
    const nm = String(baseTitle || '').trim() || 'Step';
    const rm = (runMode == null || runMode === '') ? '0' : String(runMode).trim();
    const rt = (retry == null || retry === '' || String(retry).trim() === '0') ? '' : String(retry).trim();
    if (rm === 'none') return rt ? `${nm},${rt}` : nm;
    return rt ? `${rm},${nm},${rt}` : `${rm},${nm}`;
  }

  function _compilePreviewRowsForItem(it) {
    const c = (it && it.config) || {};
    const out = [];
    if (it.kind === 'sfis_rw') {
      const rwMode = String(c.rw_mode || 'get_version').toLowerCase();
      const tbl = String(c.table_name || 'ISN_BASEINFO').trim() || 'ISN_BASEINFO';
      let fn = c.field_name == null ? 'MAC1' : String(c.field_name).trim();
      if (!fn && tbl !== 'ASSIGN_SSN') fn = 'MAC1';
      const outVar = String(c.var_name || `sf_${fn || tbl}` || 'sfMAC').replace(/^\$/, '').trim() || 'sfMAC';
      const titleNm = String(c.title || `SFIS ${fn || tbl}`).trim();
      const sfSim = _simulateSfisExtract(c);
      if (rwMode === 'save_link') {
        out.push({ titleBase: titleNm, defRm: '0', defRt: '', send: `:SfSaveLinkData,"${fn}","${String(c.save_value || `*(${outVar})`).trim()}"`, reply: '0', ref: '', val: '', em: c.exec_mode || '8', tid: c.test_id || 'OTFX085' });
      } else if (rwMode === 'get_imac') {
        out.push({ titleBase: titleNm, defRm: '0', defRt: '', send: ':SfGetiMAC,"*(ISN)","1","1","2"', reply: '', ref: sfSim.expr, val: `(${outVar},%len,12,12);`, em: c.exec_mode || '8', tid: c.test_id || 'OTFX085' });
      } else if (rwMode === 'scan_label') {
        const ll = String(c.label_len || '12').trim() || '12';
        out.push({ titleBase: titleNm, defRm: '0', defRt: '3', send: ':Delay,"10"', reply: '0', ref: sfSim.expr, val: `(${outVar},%len,${ll},${ll});`, em: c.exec_mode || '1', tid: c.test_id || 'CACK180' });
      } else {
        const colIdx = String(c.ref_col_idx || '2').trim() || '2';
        const chkD2 = String(c.chk_data2 || '').trim();
        out.push({ titleBase: titleNm, defRm: '0', defRt: '', send: `:SfGetVersion,"*(ISN)","${tbl}","${colIdx}","${fn}","${chkD2}"`, reply: '', ref: sfSim.expr, val: `(${outVar},%len,1,64);`, em: c.exec_mode || '8', tid: c.test_id || 'OTFX085' });
      }
    } else if (it.kind === 'sfis_upload') {
      const titleNm = String(c.title || 'Update SFIS').trim() || 'Update SFIS';
      const rows = (Array.isArray(c.items) && c.items.length) ? c.items : [{ field: c.field_name || 'SN1', var_name: c.var_name || 'gCmdOut' }];
      rows.forEach((rw, ri) => {
        const fNm = String((rw && rw.field) || 'SN1').trim() || 'SN1';
        const rVar = String((rw && rw.var_name) || 'gCmdOut').trim();
        const uExpr = (rVar.startsWith('*(') || rVar.startsWith('*$(')) ? rVar : `*(${rVar.replace(/^\$/, '') || 'gCmdOut'})`;
        out.push({ titleBase: ri === 0 ? titleNm : '', hideTitle: ri > 0, defRm: '0', defRt: '', send: `:SfSaveLinkData,"${fNm}","${uExpr}"`, reply: '0', ref: '', val: '', em: c.exec_mode || '8', tid: c.test_id || 'OTFX063' });
      });
    } else if (it.kind === 'comm_cmd') {
      const p = String(c.protocol || 'uart').toLowerCase();
      const alias = p === 'uart' ? (c.alias || 'UART') : (p === 'ssh' ? 'SSH1' : (p === 'telnet' ? 'TELNET1' : (c.app_alias || 'CmdConsole')));
      const cmdTxt = String(c.command || '').trim();
      const sendTxt = p === 'util_cmd' ? `:Utility.CMD,"${cmdTxt}"` : `${alias}@${cmdTxt}`;
      const rSim = _simulateExtract(c);
      out.push({ titleBase: String(c.title || 'Command').trim(), defRm: '0', defRt: c.retry || '3', send: sendTxt, reply: (c.extract_mode === 'reply_only') ? `@${c.reply_keyword || 'PASS'}` : '', ref: (c.extract_mode === 'reply_only') ? '' : rSim.expr, val: '', em: c.exec_mode || '1', tid: c.test_id || 'BRME027' });
    } else if (it.kind === 'fixture') {
      const ft = String(c.fixture_type || 'none').toLowerCase();
      const dMs = String(c.delay_ms || '3000').trim() || '3000';
      if (ft === 'ipower') {
        out.push({ titleBase: 'Power Cold Reset', defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '0', tid: '' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.SwitchOFF,"1"', reply: '0', ref: '', val: '', em: '0', tid: 'BRME027' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${dMs}"`, reply: '0', ref: '', val: '', em: '0', tid: '' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.SwitchON,"1"', reply: '0', ref: '', val: '', em: '0', tid: 'BRME027' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'BRME027' });
      } else if (ft === 'pneumatic') {
        const fxAl = String(c.fx_alias || 'UARTF').trim() || 'UARTF';
        const fxTtl = String(c.title || 'Fixture Down').trim() || 'Fixture Down';
        const cmRaw = String(c.char_mode || 'ascii').toLowerCase();
        const cmds = _bbEnsureFxCmds(c);
        const startEm = c.exec_mode || '1';
        let firstAssigned = false;
        const pushFxRow = (rowObj) => {
          if (!firstAssigned) {
            firstAssigned = true;
            out.push(Object.assign({ titleBase: fxTtl, defRm: '0', defRt: '3', ref: '', val: '' }, rowObj));
          } else {
            out.push(Object.assign({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', ref: '', val: '' }, rowObj));
          }
        };
        if (c.dynamic_com) {
          pushFxRow({ send: `:AddAttribute,"${fxAl}","COM","*(comport)"`, reply: '0', em: startEm, tid: 'OTFX082' });
          pushFxRow({ send: `:Parameter,"${fxAl}"`, reply: '*(comport)', em: startEm, tid: 'OTFX082' });
        }
        if (!c.skip_connect) {
          pushFxRow({ send: `:Connect,"${fxAl}"`, reply: '0', em: startEm, tid: c.test_id || 'OTFX082' });
        }
        let curFmt = (cmRaw === 'hex') ? 'Hex' : ((cmRaw === 'mix') ? 'Mix' : 'ASCII');
        if (cmRaw === 'hex' || cmRaw === 'mix') {
          pushFxRow({ send: `:AddAttribute,"${fxAl}","CharMode","${curFmt}"`, reply: '0', em: startEm, tid: 'OTFX082' });
        }
        cmds.forEach((row) => {
          const rCmd = String(row && row.cmd != null ? row.cmd : '').trim() || (cmds.length === 1 ? 'G\\r\\n' : '');
          if (!rCmd) return;
          const rFmt = String(row && row.fmt || 'ASCII').toUpperCase() === 'HEX' ? 'Hex' : 'ASCII';
          if (rFmt === 'Hex' && curFmt === 'ASCII') {
            curFmt = 'Hex';
            pushFxRow({ send: `:AddAttribute,"${fxAl}","CharMode","Hex"`, reply: '0', em: startEm, tid: 'OTFX082' });
          } else if (rFmt === 'ASCII' && curFmt === 'Hex' && cmRaw !== 'hex') {
            curFmt = 'ASCII';
            pushFxRow({ send: `:AddAttribute,"${fxAl}","CharMode","ASCII"`, reply: '0', em: startEm, tid: 'OTFX082' });
          }
          const sendCmd = rCmd.includes('@') ? rCmd : `${fxAl}@${rCmd}`;
          const rRep = String(row && row.reply != null ? row.reply : '').trim();
          pushFxRow({ send: sendCmd, reply: rRep, em: startEm, tid: c.test_id || 'OTFX157' });
          const rDelN = Number(row && row.delay_ms != null ? row.delay_ms : 0);
          if (Number.isFinite(rDelN) && rDelN > 0) {
            pushFxRow({ send: `:Delay,"${Math.round(rDelN)}"`, reply: '0', em: startEm, tid: '' });
          }
        });
        if (c.auto_release) {
          const relRaw = String(c.auto_release_cmd || 'F\\r\\n').trim() || 'F\\r\\n';
          const relSend = relRaw.includes('@') ? relRaw : `${fxAl}@${relRaw}`;
          out.push({ titleBase: '', hideTitle: true, overridePhase: '97 (清理)', defRm: '0', defRt: '', send: relSend, reply: String(c.auto_release_reply || '').trim(), ref: '', val: '', em: '3', tid: 'OTFX157' });
          out.push({ titleBase: '', hideTitle: true, overridePhase: '97', defRm: '0', defRt: '', send: `:Disconnect,"${fxAl}"`, reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
        }
      }
    } else if (it.kind === 'var_check') {
      const vn = String(c.var_name || 'VCC_3V3').replace(/^\$/, '').trim() || 'VCC_3V3';
      const ttl = String(c.title || 'Check Limit').trim() || 'Check Limit';
      const cm = String(c.check_mode || 'limit').toLowerCase();
      const useIni = !!c.use_ini_var;
      if (cm === 'string') {
        const exp = String(c.expect_str != null ? c.expect_str : 'PASS').trim();
        const tok = useIni ? `*$(${vn}_EXPECT)` : exp;
        const rep = (c.exact_match || tok.startsWith('@')) ? tok : `@${tok}`;
        const sExpr = String(c.send_expr || `$${vn}`).trim();
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:GetVal,"${sExpr}"`, reply: rep, ref: '', val: '', em: c.exec_mode || '0', tid: c.test_id || 'CACK182' });
      } else if (cm === 'validation') {
        const vt = (c.val_type === '%d' || c.val_type === '%s') ? c.val_type : '%f';
        const dl = String(c.dl != null ? c.dl : '3.15').trim();
        const ul = String(c.ul != null ? c.ul : '3.45').trim();
        const valStr = vt === '%s'
          ? `(${vn},%s,${String(c.expect_str || dl || '1').trim()},${String(c.expect_str || dl || '1').trim()});`
          : `(${vn},${vt},${useIni ? `*$(${vn}_DL)` : dl},${useIni ? `*$(${vn}_UL)` : ul});`;
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: String(c.send || ':Delay,"0"'), reply: String(c.reply != null ? c.reply : '0'), ref: String(c.ref_expr || ''), val: valStr, em: c.exec_mode || '0', tid: c.test_id || 'CACK182' });
      } else {
        const vt = c.val_type === '%d' ? '%d' : '%f';
        const dl = useIni ? `*$(${vn}_DL)` : String(c.dl != null ? c.dl : '3.15').trim();
        const ul = useIni ? `*$(${vn}_UL)` : String(c.ul != null ? c.ul : '3.45').trim();
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:CheckLimit,"*(${vn})","${dl}","${ul}","${vt}"`, reply: '0', ref: '', val: '', em: c.exec_mode || '0', tid: c.test_id || 'CACK182' });
      }
    } else if (it.kind === 'delay') {
      out.push({ titleBase: 'Delay', defRm: '0', defRt: '', send: `:Delay,"${c.ms || '2000'}"`, reply: '0', ref: '', val: '', em: c.exec_mode || '0', tid: c.test_id || 'B7PL025' });
    } else if (it.kind === 'inst' && (c.inst_mode === 'rf' || /InstIQApi|IQFlex|XelM8|MT8870A/i.test(c.inst_name || ''))) {
      const rfEng = _getRfEngine(c);
      const txL = Array.isArray(c.tx_tests) ? c.tx_tests : [];
      const rxL = Array.isArray(c.rx_tests) ? c.rx_tests : [];
      const hasTx = (rfEng === 'mt7682_xelm8') ? (txL.length > 0 || c.include_tx_cal !== false) : (txL.length > 0);
      if (rfEng === 'mt7682_xelm8') {
        if (hasTx) {
          out.push({ titleBase: 'Set TX Index', defRm: '0', defRt: '', send: `:SetVal,"$txIndex","${c.tx_index || '21'}"`, reply: 'Marco: TX-Cal/TX', ref: 'WIFI 2.4G', val: '', em: '0', tid: 'B7PL025' });
          txL.forEach((t) => {
            const ch = String(t.channel || '7').trim();
            const rt = String(t.rate || '11ag_54').trim();
            const tag = (t.tag && t.tag !== 'Mid_OFDM-54') ? t.tag : `CH${ch}_${rt}`;
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '3', send: `${tag},${rt},${ch},*(txIndex),${t.target_pwr || '19'},${t.pwr_min || '17'},${t.pwr_max || '21'},${t.evm_max || '-25'},500`, reply: 'Marco: TX', ref: _rfChToMhz(ch), val: '', em: '1', tid: 'WFOT036' });
          });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':MT7682.StopTx', reply: '0 (TX 收尾)', ref: '', val: '', em: '3', tid: 'B7PL025' });
        }
        rxL.forEach((r, ri) => {
          const ch = String(r.channel || '6').trim();
          const rt = String(r.rate || '11ag_54').trim();
          const tag = (r.tag && r.tag !== 'CH1_OFDM-54') ? r.tag : `CH${ch}_${rt}`;
          out.push({
            titleBase: ri === 0 ? `${tag} Rx Test` : '', hideTitle: ri > 0,
            overridePhase: (ri === 0 && hasTx) ? '下一個 Phase (獨立 RX)' : '',
            defRm: '0', defRt: '3', send: `${tag},${rt},${ch},${r.rx_level || '-75'},${r.rx_min_ok || '900'},1000`,
            reply: 'Marco: RX', ref: _rfChToMhz(ch), val: '', em: '1', tid: 'WFOT036'
          });
        });
      } else {
        txL.forEach((t, ti) => {
          const ch = String(t.channel || '6').trim();
          const bw = String(t.bw || '20').trim();
          const mcs = String(t.mcs || '7').trim();
          const ant = String(t.antenna || '1').trim();
          const lbl = `WIFI TX${ant}_CH${ch} MCS${mcs}_BW${bw}`;
          out.push({ titleBase: lbl, defRm: '0', defRt: '', send: `${ch},${bw},${mcs},${ant},${t.target_pwr || '15'},${t.pwr_min || '13'},${t.pwr_max || '17'},${t.evm_min || '-50'},${t.evm_max || '-28'},${lbl}`, reply: 'Marco: WIFI Tx MCS', ref: _rfChToMhz(ch), val: `MeasWIFI Ant${ant} (${t.pwr_min || '13'}~${t.pwr_max || '17'} dBm)`, em: '1', tid: 'WFOT036' });
        });
        rxL.forEach((r, ri) => {
          const ch = String(r.channel || '6').trim();
          const bw = String(r.bw || '20').trim();
          const mcs = String(r.mcs || '7').trim();
          const ant = String(r.antenna || '1').trim();
          const lbl = `WIFI RX${ant}_CH${ch} MCS${mcs}_BW${bw}`;
          out.push({
            titleBase: lbl,
            overridePhase: (ri === 0 && txL.length > 0) ? '下一個 Phase (獨立 RX)' : '',
            defRm: '0', defRt: '', send: `${ch},${bw},${mcs},${ant},${r.rx_level || '-59'},${lbl}`,
            reply: 'Marco: WIFI Rx MCS', ref: _rfChToMhz(ch), val: `GenWIFI Ant${ant} (${r.rx_level || '-59'} dBm)`, em: '1', tid: 'WFOT036'
          });
        });
      }
      const btTxL = Array.isArray(c.bt_tx_tests) ? c.bt_tx_tests : [];
      const btRxL = Array.isArray(c.bt_rx_tests) ? c.bt_rx_tests : [];
      const lteL = Array.isArray(c.lte_tests) ? c.lte_tests : [];
      btTxL.forEach((bt, bi) => {
        const f = String(bt.freq_mhz || '2402');
        const ant = String(bt.antenna || '1');
        const lbl = `BT TX${ant}_${f}MHz_${bt.mode || 'BLE'}`;
        out.push({
          titleBase: lbl,
          overridePhase: (bi === 0 && (txL.length > 0 || rxL.length > 0)) ? '下一個 Phase (獨立 BT TX)' : '',
          defRm: '0', defRt: '', send: `${ant},${f},${bt.target_pwr || '4'},${bt.pwr_min || '-2'},${bt.pwr_max || '10'},${lbl}`,
          reply: 'Marco: BT Tx LE', ref: `${f} MHz`, val: `MeasBT Ant${ant} (${bt.pwr_min || '-2'}~${bt.pwr_max || '10'} dBm)`, em: '1', tid: 'WFOT036'
        });
      });
      btRxL.forEach((br, bi) => {
        const f = String(br.freq_mhz || '2440');
        const ant = String(br.antenna || '1');
        const lbl = `BT RX${ant}_${f}MHz_${br.pkt_type || '1LE'}`;
        out.push({
          titleBase: lbl,
          overridePhase: (bi === 0 && (txL.length > 0 || rxL.length > 0 || btTxL.length > 0)) ? '下一個 Phase (獨立 BT RX)' : '',
          defRm: '0', defRt: '', send: `${ant},${f},${br.pkt_type || '1LE'},${br.rx_level || '-75'},${lbl}`,
          reply: 'Marco: BT Rx LE', ref: `${f} MHz`, val: `GenBT Ant${ant} (${br.rx_level || '-75'} dBm)`, em: '1', tid: 'WFOT036'
        });
      });
      lteL.forEach((lr, li) => {
        const lbl = `LTE_${lr.band || 'B1'}_${lr.freq_mhz || '1950'}MHz_BW${lr.bw || '10'}`;
        out.push({
          titleBase: lbl,
          overridePhase: (li === 0 && (txL.length > 0 || rxL.length > 0 || btTxL.length > 0 || btRxL.length > 0)) ? '下一個 Phase (獨立 LTE)' : '',
          defRm: '0', defRt: '', send: `:Dev.MeasLTE,"${lr.band || 'B1'}","${lr.freq_mhz || '1950'}","${lr.bw || '10'}","${lr.target_pwr || '23'}"`,
          reply: '0', ref: 'Power', val: `(Power,%f,${lr.pwr_min || '20'},${lr.pwr_max || '25'})`, em: '1', tid: 'WFOT036'
        });
      });
      if (!out.length) {
        out.push({ titleBase: '(尚未新增 TX / RX 測項)', defRm: '0', defRt: '', send: '請於 STEP 1 點擊頻率按鈕加入測項', reply: '', ref: '', val: '', em: '-', tid: '-' });
      }
    } else if (it.kind === 'inst') {
      const nm = String(c.inst_name || 'NI6008').trim();
      const ttl = String(c.title_name || `${nm} Test`).trim();
      if (c.inst_mode === 'ni6009' || /ni6008/i.test(nm)) {
        const chs = Array.isArray(c.channels) && c.channels.length ? c.channels : [{ ch: 0, name: 'VCC_5V', dl: '4.75', ul: '5.25' }];
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Delay,"1500"', reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.VOLTAGE,"${c.mode || 'RSE'},${c.sample_ms || '1000'},${chs.map(x => x.ch).join(',')}"`, reply: '0', ref: chs.map(x => '$' + String(x.name || 'V').trim().replace(/\s+/g, '_')).join(';\n'), val: '', em: '0', tid: 'BRPW033' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'BRME027' });
        chs.forEach(x => {
          const snm = String(x.name || 'V').trim().replace(/\s+/g, '_');
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:CheckLimit,"*(${snm})","${x.dl}","${x.ul}","%f"`, reply: '0', ref: '', val: '', em: '2:0', tid: 'BRPW024' });
        });
      } else if (/agilent34401|keithley2700|mda2700|daq970a|gdm/i.test(nm)) {
        const dList = _ensureDmmItems(c, nm);
        const is344 = /agilent34401/i.test(nm);
        const isMda = /mda2700|keithley2700/i.test(nm);
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        dList.forEach((dm, di) => {
          const fn = String(dm.func || (is344 ? 'MSVOLT' : 'DCV')).toUpperCase();
          const vnm = String(dm.name || (dList.length === 1 ? 'gDmmVal' : `gDmm_${fn}_${di + 1}`)).replace(/\s+/g, '_');
          let cmd = `:Dev.Measure,"${dm.ch || '1'}"`;
          if (isMda) cmd = (fn === 'ACV' || fn === 'AC') ? `:Dev.AC,"${dm.ch || '103-135-150'},2000,1"` : `:Dev.DC,"${dm.ch || '101'}-150,0,1"`;
          else if (is344) cmd = (fn === 'MSCURR' || fn === 'DCI') ? ':Dev.MSCurr,"DC"' : (fn === 'MSRES' || fn === 'RES' ? ':Dev.MSRes' : (fn === 'MSFREQ' || fn === 'FREQ' ? ':Dev.MSFreq' : (fn === 'ACV' ? ':Dev.MSVolt,"AC"' : ':Dev.MSVolt,"DC"')));
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: cmd, reply: '0', ref: `$${vnm}`, val: `(${vnm},%f,${dm.dl},${dm.ul})`, em: '2:0', tid: 'BRPW024' });
        });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/feasa/i.test(nm)) {
        const leds = _ensureLedItems(c);
        const isDu = (c.driver_mode === 'devuart');
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: isDu ? `:ObtainSubDevice,"${nm}"` : ':ObtainDevice', reply: '0', ref: '', val: '', em: '0', tid: 'BRME027' });
        if (isDu) {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':sDev.Send,"capture2,1"', reply: '0', ref: '', val: '', em: '1', tid: 'IOLE015' });
        }
        leds.forEach((ld, li) => {
          const sfx = leds.length > 1 ? `_${li + 1}` : '';
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: isDu ? `:sDev.Send,"getwavelength${ld.ch},1"` : `:Dev.CaptureAndRead,"${ld.ch}"`, reply: '0', ref: `$LED_Wave${sfx};\n$LED_Int${sfx}`, val: `(LED_Wave${sfx},%f,${ld.wave_dl},${ld.wave_ul})`, em: '2:0', tid: 'IOLE015' });
        });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: isDu ? ':ReleaseSubDevice' : ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'BRME027' });
      } else if (/u2004|e4418/i.test(nm)) {
        const pms = _ensurePmItems(c);
        const pfn = /u2004/i.test(nm) ? 'txPWR' : 'RFPWR';
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        pms.forEach((pm, pi) => {
          const vn = pms.length === 1 ? 'gRfPwr' : `gRfPwr_${pi + 1}`;
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.${pfn},"${pm.freq}","${pm.loss}"`, reply: '0', ref: `$${vn}`, val: `(${vn},%f,${pm.dl},${pm.ul})`, em: '2:0', tid: 'WFOT036' });
        });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/pph1503|pss1503|ps2005|ipower|ipro|chroma615/i.test(nm)) {
        const lowN = nm.toLowerCase();
        const isPph = lowN.includes('pph1503');
        const isPss = lowN.includes('pss1503');
        const isPs2005 = lowN.includes('ps2005');
        const pAct = String(c.pwr_action || 'mscurr').toLowerCase();
        const pCh = String(c.pwr_ch || '1').trim() || '1';
        const pVolt = String(c.pwr_volt || '12').trim() || '12';
        const pCurr = String(c.pwr_curr || (isPs2005 ? '4' : '2')).trim() || (isPs2005 ? '4' : '2');
        const pWait = String(c.pwr_wait_ms || '500').trim() || '500';
        const sCnt = String(c.pwr_sample_cnt || '').trim();
        const offCmd = isPph ? ':Dev.OUTONOFF,"OFF"' : ((isPss || isPs2005) ? ':Dev.OutOnOff,"OFF"' : `:Dev.SwitchOFF,"${pCh}"`);
        const onTog = isPph ? ':Dev.OUTONOFF,"ON"' : ((isPss || isPs2005) ? ':Dev.OutOnOff,"ON"' : `:Dev.SwitchON,"${pCh}"`);
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        if (Array.isArray(c.psu_items) && c.psu_items.length && (pAct === 'multi' || c.psu_multi_enabled)) {
          let vc = 0; let ic = 0;
          c.psu_items.forEach((pi) => {
            const pcmd = String((pi && pi.cmd) || 'mscurr').toLowerCase();
            if (pcmd === 'seton') {
              const pv = String(pi.volt || pVolt || '12').trim();
              const pc = String(pi.curr || pCurr || '4').trim();
              const pw = String(pi.wait_ms != null ? pi.wait_ms : pWait).trim();
              out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: (isPph || isPss || isPs2005) ? `:Dev.SetON,"${pv}","${pc}"` : `:Dev.SwitchON,"${pCh}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
              if (pw && pw !== '0') out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${pw}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
            } else if (pcmd === 'delay') {
              out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${pi.wait_ms || '500'}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
            } else if (pcmd === 'off') {
              out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: offCmd, reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
            } else if (pcmd === 'msvolt' || pcmd === 'mvolt') {
              vc++;
              const vn = String(pi.name || (vc === 1 ? 'gVolt' : `gVolt_${vc}`)).replace(/\s+/g, '_');
              out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: (isPph && pcmd === 'mvolt') ? ':Dev.MVolt' : ':Dev.MSVolt', reply: '0', ref: `$${vn}`, val: `(${vn},%f,${pi.dl || '11.4'},${pi.ul || '12.6'});`, em: '2:0', tid: 'B7PL025' });
            } else {
              ic++;
              const cn = String(pi.name || (ic === 1 ? 'gCurr' : `gCurr_${ic}`)).replace(/\s+/g, '_');
              const mb = (isPs2005 || isPss) ? ':Dev.MSCurr' : (isPph ? ':Dev.MSCurr' : `:Dev.Measure,"${pCh}"`);
              const mc = (pi.cnt && mb === ':Dev.MSCurr') ? `${mb},${pi.cnt}` : mb;
              out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: mc, reply: '0', ref: `$${cn}`, val: `(${cn},%f,${pi.dl || c.dl_val || '0.15'},${pi.ul || c.ul_val || '2.0'});`, em: '2:0', tid: 'B7PL025' });
            }
          });
        } else if (pAct === 'cycle') {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: offCmd, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${pWait}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: onTog, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        } else if (pAct === 'off') {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: offCmd, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        } else if (pAct === 'msvolt') {
          const vDl = c.dl_val || '11.4';
          const vUl = c.ul_val || '12.6';
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: (isPph || isPss || isPs2005) ? `:Dev.SetON,"${pVolt}","${pCurr}"` : `:Dev.SwitchON,"${pCh}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${pWait}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.MSVolt', reply: '0', ref: '$gVolt', val: `(gVolt,%f,${vDl},${vUl});`, em: '2:0', tid: 'B7PL025' });
          if (c.pwr_auto_off) out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: offCmd, reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
        } else if (pAct === 'mcurr' || pAct === 'mscurr') {
          const mDl = c.dl_val || '0.15';
          const mUl = c.ul_val || '2.0';
          const mb = (pAct === 'mscurr' || isPs2005 || isPss) ? ':Dev.MSCurr' : (isPph ? ':Dev.MCurr' : `:Dev.Measure,"${pCh}"`);
          const mc = (sCnt && mb === ':Dev.MSCurr') ? `${mb},${sCnt}` : mb;
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: (isPph || isPss || isPs2005) ? `:Dev.SetON,"${pVolt}","${pCurr}"` : `:Dev.SwitchON,"${pCh}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${pWait}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: mc, reply: '0', ref: '$gCurr', val: `(gCurr,%f,${mDl},${mUl});`, em: '2:0', tid: 'B7PL025' });
          if (c.pwr_auto_off) out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: offCmd, reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
        } else {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: (isPph || isPss || isPs2005) ? `:Dev.SetON,"${pVolt}","${pCurr}"` : `:Dev.SwitchON,"${pCh}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        }
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/keithley2302/i.test(nm)) {
        const pAct = String(c.pwr_action || 'mcurr').toLowerCase();
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        if (pAct === 'off') {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.Send,"*RST"', reply: '0', ref: '', val: '', em: '1', tid: 'BRME027' });
        } else {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.Send,":VOLT ${c.pwr_volt || '2.85'};:CURR ${c.pwr_curr || '3'};:OUTP ON;"`, reply: '0', ref: '', val: '', em: '1', tid: 'BRME027' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.MSCURR,"DC"', reply: '0', ref: '$gCurr', val: `(gCurr,%f,${c.dl_val || '0.05'},${c.ul_val || '0.80'});`, em: '2:0', tid: 'BRME027' });
        }
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/^rst/i.test(nm)) {
        const rsts = _ensureRstItems(c);
        const rstDrv = c.rst_driver_mode || 'main';
        if (rstDrv === 'main') {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.SN_Number,"*(ISN)"', reply: '1', ref: '', val: '', em: '0', tid: 'ADOT009' });
          rsts.forEach((rm) => {
            const gArg = rsts.length === 1 ? '*$(TS_Phase),2000' : `${rm.ts_phase},2000`;
            const rv = rm.ret_var || 'TS_SPL';
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.Goto,"${gArg}"`, reply: '1', ref: '', val: '', em: '0', tid: 'ADOT009' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.TSCommand,"Start,5000"', reply: '1', ref: '', val: '', em: '0', tid: 'ADOT009' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Func.ChkFileExit,"*$(exePath)\\ReturnData.txt","10000"', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.TSEnd,"10000"', reply: '1', ref: '', val: '', em: '0', tid: 'ADOT009' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.ReturnData,"${rm.return_item || 'Freqresp -SPK-in1,0'}"`, reply: '1', ref: `$${rv}`, val: (rm.dl || rm.ul) ? `(${rv},%f,${rm.dl},${rm.ul});` : '', em: '1', tid: 'IOSP126' });
          });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
        } else {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainSubDevice,"RST"', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
          rsts.forEach((rm) => {
            const gArg = rsts.length === 1 ? '*$(TS_Phase),2000' : `${rm.ts_phase},2000`;
            const rv = rm.ret_var || 'TS_SPL';
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Utility.DFile,"ReturnData.txt"', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:sDev.Goto,"${gArg}"`, reply: '0', ref: '', val: '', em: '1', tid: 'ADOT009' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':sDev.TSCommand,"Start,5000"', reply: '0', ref: '', val: '', em: '2:0', tid: 'ADOT009' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':sDev.TSEnd,"10000"', reply: '0', ref: '', val: '', em: '2:0', tid: 'ADOT009' });
            out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Utility.CMD,"${c.parse_tool || 'TrustSystem_Return_Tool.exe'}","ReturnData.txt","on"`, reply: '0', ref: `$${rv}`, val: `(${rv},%f,${rm.dl || '50.0'},${rm.ul || '105.0'})`, em: '2:0', tid: 'IOSP126' });
          });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseSubDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
        }
      } else if (/fc6000/i.test(nm)) {
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        if ((c.fc_mode || 'fcrg') === 'rst') {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.Rst', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        } else {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.GSN', reply: '0', ref: '$fcSN', val: '', em: '1', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.CHECK,"FCPM-6000RC,1,500"', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':Dev.rFRPW', reply: '0', ref: '$sg_Freq;\n$sg_PWR;', val: `(sg_Freq,%f,${c.dl_val || '433.4200'},${c.ul_val || '434.4200'});\n(sg_PWR,%f,${c.pwr_dl || '-20'},${c.pwr_ul || '20'});`, em: '2:1', tid: 'WFOT036' });
        }
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/scptds/i.test(nm)) {
        const scs = _ensureScopeItems(c);
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        scs.forEach((sc, si) => {
          const vn = scs.length === 1 ? 'gScopeVal' : `gScopeVal_${si + 1}`;
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.${sc.func || 'PK2PK'},"${sc.ch || 'CH1'}"`, reply: '0', ref: `$${vn}`, val: `(${vn},%f,${sc.dl},${sc.ul})`, em: '2:0', tid: 'IOMD100' });
        });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/dio6509/i.test(nm)) {
        const dp = c.dio_pin || 'P0.0';
        const da = (c.dio_action || 'high').toLowerCase();
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        if (da === 'read') {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.DI_Read,"${dp}"`, reply: '0', ref: '$gDioState', val: `(gDioState,%d,${c.dl_val || '1'},${c.ul_val || '1'})`, em: '2:0', tid: 'B7PL025' });
        } else {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.DO_Write,"${dp}","${da === 'high' ? '1' : '0'}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        }
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/san9000/i.test(nm)) {
        const sm = String(c.sa_mode || 'RFPWR').toUpperCase();
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.${sm},"${c.sa_freq || '2437'}","${c.sa_span || '20'}"`, reply: '0', ref: '$gSaVal', val: `(gSaVal,%f,${c.dl_val || '-10'},${c.ul_val || '25'})`, em: '2:0', tid: 'WFOT036' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/osp120/i.test(nm)) {
        const sp = String(c.rf_sw_port || '1');
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.Power,"${sp}","${c.osp_freq || '2441'}"`, reply: '0', ref: '$gNftPwr', val: `(gNftPwr,%f,${c.dl_val || '-60'},${c.ul_val || '25'})`, em: '2:0', tid: 'WFOT036' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/vnxrfsw/i.test(nm)) {
        const sp = String(c.rf_sw_port || '1');
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:ObtainSubDevice,"${nm}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        if (!c.subdev_cmd) {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':sDev.gInfo', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:sDev.setSwitch,"1","${sp}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        } else {
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: c.subdev_cmd, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        }
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseSubDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/chroma6310|keithley2380/i.test(nm)) {
        const elFn = /chroma6310/i.test(nm) ? 'DCLoad' : 'E-Load';
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.${elFn},"${c.eload_mode || 'CC'}","${c.eload_val || '1.0'}"`, reply: '0', ref: '$gLoadVal', val: `(gLoadVal,%f,${c.dl_val || '0.9'},${c.ul_val || '1.1'})`, em: '2:0', tid: 'BRME027' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/ni4461|hxtaudio|sau3751/i.test(nm)) {
        const auFn = (/ni4461|hxtaudio/i.test(nm)) ? 'Audio' : 'RFPWR';
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.${auFn},"${c.audio_freq || '1000'}"`, reply: '0', ref: '$gAudioVal', val: `(gAudioVal,%f,${c.dl_val || '60.0'},${c.ul_val || '100.0'})`, em: '2:0', tid: 'ADOT009' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else if (/devuart|scpicontroller|transmitter/i.test(nm)) {
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:ObtainSubDevice,"${nm}"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: c.subdev_cmd || (/devuart/i.test(nm) ? ':sDev.Announce,"SAT{1},start"' : ':sDev.OnOff,"ON"'), reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseSubDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else {
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':ObtainDevice', reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Dev.${nm}`, reply: '0', ref: '', val: (c.dl_val || c.ul_val) ? `(${c.dl_val || ''}~${c.ul_val || ''})` : '', em: c.exec_mode || '1', tid: c.test_id || 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      }
    } else if (it.kind === 'isn') {
      const bName = String(c.barcode_name != null ? c.barcode_name : 'ISN').trim() || 'ISN';
      const bLen = c.isn_len == null ? '' : String(c.isn_len).trim();
      const bPat = c.isn_pattern == null ? '' : String(c.isn_pattern).trim();
      const scanExpr = (c.enable_scan === false) ? '(免掃條碼 — 留空)' : ((bName === 'QRISN' && !bLen && !bPat) ? '{QRISN,,}' : `{  ${bName},${bLen},${bPat}  }`);
      out.push({ titleBase: '[DUTs] ScanBarcode', overridePhase: 'DUTs 分頁', defRm: '0', defRt: '', send: `ScanBarcode = ${scanExpr}`, reply: '', ref: '', val: '', em: '-', tid: '-' });
      if (c.string_scan_enabled) {
        out.push({ titleBase: '0,GetQRLabel', overridePhase: '0', defRm: 'none', defRt: '', send: `:Utility.StringScan,"*(${bName})","${c.string_scan_fmt || '-%en-%en-%en'}"`, reply: '0', ref: c.string_scan_ref || '$gL1;$gL2;$gL3;', val: '', em: '1', tid: 'B7PL025' });
      }
    } else if (it.kind === 'dll_call') {
      const safeV = (v, dflt) => String(v || dflt).trim().replace(/[^A-Za-z0-9_]/g, '') || dflt;
      const dm = String(c.dll_mode || 'custom_dll').trim().toLowerCase();
      const ttl = String(c.title || 'DLL / Utility Step').trim() || 'DLL / Utility Step';
      if (dm === 'utility') {
        const ua = String(c.util_action || 'gen_dt').trim().toLowerCase();
        if (ua === 'get_com') {
          const portId = String(c.port_id || '*$(PortID)').trim() || '*$(PortID)';
          const comIdx = String(c.com_idx || '1').trim() || '1';
          const tgtAl = safeV(c.target_alias || 'UART', 'UART');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.GetCOM,"${portId}","${comIdx}"`, reply: '0', ref: '$comPort', val: '', em: '2:0', tid: 'NBOT043' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:AddAttribute,"${tgtAl}","COM","*(comPort)"`, reply: '0', ref: '', val: '', em: '0', tid: 'NBOT043' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Parameter,"${tgtAl}"`, reply: '*(comPort)', ref: '', val: '', em: '0', tid: 'NBOT043' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Connect,"${tgtAl}"`, reply: '0', ref: '', val: '', em: '2:1', tid: 'OTFX117' });
        } else if (ua === 'get_chain_com') {
          const portId = String(c.port_id || '*$(PortID)').trim() || '*$(PortID)';
          const comIdx = String(c.com_idx || '1').trim() || '1';
          const outV = safeV(c.var_name || 'comPort', 'comPort');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.GetChainCOM,"${portId}","${comIdx}"`, reply: '0', ref: `$${outV}`, val: '', em: '0', tid: 'NBOT043' });
        } else if (ua === 'cfile') {
          const srcP = String(c.src_path || '.\\capture\\shot.bmp').trim();
          const dstP = String(c.dst_path || '.\\Record\\shot.bmp').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.CFile,"${srcP}","${dstP}"`, reply: '0', ref: '', val: '', em: '1', tid: 'IOCD041' });
        } else if (ua === 'fchksum') {
          const fdir = String(c.file_dir || '.\\API').trim();
          const fname = String(c.file_name || 'sample.ini').trim();
          const expMd5 = String(c.expect_md5 || '*$(sampleMD5)').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.fChkSum,"MD5","${fdir}","${fname}"`, reply: '0', ref: '$fMD5', val: `(fMD5,%s,${expMd5},)`, em: '1', tid: 'OTFX076' });
        } else if (ua === 'show_img') {
          const imgF = String(c.img_file || 'Loimage.gif').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:ShowImageMessage,"${imgF}","0"`, reply: '0', ref: '', val: '', em: '1', tid: 'B7PL025' });
        } else if (ua === 'close_msg') {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':CloseMessage', reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
        } else if (ua === 'chk_len') {
          const srcVar = String(c.src_expr || '*(rawData)').trim() || '*(rawData)';
          const expLen = String(c.expect_len != null ? c.expect_len : '70').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.ChkLEN,"${srcVar}","${expLen}"`, reply: '0', ref: '', val: '', em: '0', tid: 'OTKS001' });
        } else if (ua === 'sf_enabled') {
          const outV = safeV(c.var_name || 'gSFIS', 'gSFIS');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':SfEnabled', reply: '@', ref: outV, val: '', em: '0', tid: 'B7PL025' });
        } else if (ua === 'cmd') {
          const exeP = String(c.cmd_exe || '{0}\\SPT_repeater.exe').trim();
          const exeArgs = String(c.cmd_args || '').trim();
          const showF = String(c.cmd_show != null ? c.cmd_show : 'ON').trim();
          const waitMs = String(c.waiting || '10000').trim() || '10000';
          const extraF = String(c.cmd_extra != null ? c.cmd_extra : '5').trim();
          const sendU = (showF || extraF)
            ? `:Utility.CMD,"${exeP}","${exeArgs}","${showF || 'ON'}","${waitMs}","${extraF || '0'}"`
            : `:Utility.CMD,"${exeP}","${exeArgs}"`;
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: sendU, reply: String(c.reply != null ? c.reply : '0').trim(), ref: String(c.ref || '').trim(), val: '', em: '1', tid: 'OTFX054' });
        } else if (ua === 'kill_pro') {
          const procNm = String(c.proc_name || 'adb.exe').trim() || 'adb.exe';
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.KillPro,"${procNm}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
        } else if (ua === 'chk_dt') {
          const projC = String(c.chk_proj || 'Olympus').trim() || 'Olympus';
          const keyC = String(c.chk_key || 'M8_Path').trim() || 'M8_Path';
          const dlD = String(c.dl != null ? c.dl : '0').trim() || '0';
          const ulD = String(c.ul != null ? c.ul : '2').trim() || '2';
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.ChkDT,"${projC}","${keyC}"`, reply: '0', ref: 'DiffDay; Date;', val: `(DiffDay,%f,${dlD},${ulD});`, em: '1', tid: 'B7PL025' });
        } else if (ua === 'ex_file') {
          const fP = String(c.src_path || '.\\System\\fw.hex').trim() || '.\\System\\fw.hex';
          const outV = safeV(c.var_name || 'rMSG', 'rMSG');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.ExFile,"${fP}"`, reply: '0', ref: outV, val: '', em: '1', tid: 'IPPR005' });
        } else if (ua === 'get_yr') {
          const outV = safeV(c.var_name || 'currYR', 'currYR');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':GetYR', reply: '@', ref: `$${outV}`, val: '', em: '0', tid: 'B7PL025' });
        } else if (ua === 'imei_chk') {
          const mImei = String(c.imei_mode || 'veyIMEI').trim() || 'veyIMEI';
          const srcE = String(c.src_expr || '*(gIMEI)').trim() || '*(gIMEI)';
          const outV = safeV(c.var_name || 'gImeiOut', 'gImeiOut');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.IMEIAPI,"${mImei}","${srcE}"`, reply: '0', ref: mImei === 'gIMEI' ? `$${outV}` : '', val: '', em: '1', tid: 'OTFX054' });
        } else if (ua === 'crc16') {
          const chkT = String(c.chk_type || 'CRC16MBHL').trim() || 'CRC16MBHL';
          const srcE = String(c.src_expr || '*(rawData)').trim() || '*(rawData)';
          const outV = safeV(c.var_name || 'gCRC', 'gCRC');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.sChkSum,"${chkT}","${srcE}"`, reply: '0', ref: `$${outV}`, val: '', em: '0', tid: 'B7PL025' });
        } else if (ua === 'two_float') {
          const srcE = String(c.src_expr || '*(rawVal)').trim() || '*(rawVal)';
          const decN = String(c.decimals || '2').trim() || '2';
          const divN = String(c.divisor || '1').trim() || '1';
          const outV = safeV(c.var_name || 'gFloat', 'gFloat');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.2Float,"${srcE}","${decN}","${divN}"`, reply: '0', ref: `$${outV}`, val: '', em: '0', tid: 'B7PL025' });
        } else if (ua === 'get_devid') {
          const portC = String(c.port_id || '[1-1-4]').trim() || '[1-1-4]';
          const kwC = String(c.child_kw || 'USB').trim() || 'USB';
          const outV = safeV(c.var_name || 'gDevID', 'gDevID');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.GetDevID,"${portC}","${kwC}"`, reply: '0', ref: `$${outV}`, val: '', em: '0', tid: 'B7PL025' });
        } else {
          const dtFmt = String(c.dt_fmt || 'yyyyMMddhhmmss').trim() || 'yyyyMMddhhmmss';
          const outV = safeV(c.var_name || 'sDATE1', 'sDATE1');
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:Utility.GenDT,"${dtFmt}"`, reply: '0', ref: `$${outV}`, val: '', em: '0', tid: 'NBOT001' });
        }
      } else if (dm === 'autlabs') {
        const alAct = String(c.al_action || 'active').trim().toLowerCase();
        if (alAct === 'init') {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':SfEnabled', reply: '@', ref: 'gSFIS', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':GetYR', reply: '@', ref: 'currYR', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':autLabs.Load,"*(gSFIS)","*(currYR)","0.9"', reply: '0', ref: 'sRet', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':autLabs.UnitIn,"*(ISN)","1","*$(PCT)"', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
        } else if (alAct === 'upload') {
          const upTag = String(c.upload_tag || 'Station Image').trim() || 'Station Image';
          const upPath = String(c.src_path || '.\\Record\\*(ISN).bmp').trim() || '.\\Record\\*(ISN).bmp';
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:autLabs.Upload,"*(ISN)","1","${upTag}","${upPath}"`, reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
        } else if (alAct === 'teardown') {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':autLabs.Metric2,"*(ISN)","1","*(#cfName#)","*$(stringUpload)"', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':autLabs.Idle', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':autLabs.Log,"*(ISN)","1","","info","PASS"', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':autLabs.UnitOut,"*(ISN)","1","PASS"', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: ':autLabs.UnLoad,"*(#sfResult#)"', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
        } else {
          const alLbl = String(c.al_label || ttl || 'Step').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:autLabs.Active,"*(ISN)","1","${alLbl}"`, reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
        }
      } else if (dm === 'robot') {
        const rbAct = String(c.rb_action || 'init_query').trim().toLowerCase();
        if (rbAct === 'unload_pass' || rbAct === 'unload_fail') {
          const isP = (rbAct === 'unload_pass');
          out.push({ titleBase: ttl, defRm: '1', defRt: '', send: isP ? ':Robot.TestPass' : ':Robot.TestFail', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '1', defRt: '', send: ':Robot.FOpenQuery,"*$(FStatusTimeOut)"', reply: '0', ref: 'return', val: '', em: '3', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '1', defRt: '', send: ':Robot.FOpenOK,"1"', reply: '0', ref: 'return', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '1', defRt: '', send: ':Robot.FStatusQuery,"*$(FStatusTimeOut)"', reply: '0', ref: 'return', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '1', defRt: '', send: ':Robot.FStatus,"1"', reply: '0', ref: 'return', val: '', em: '0', tid: 'B7PL025' });
          out.push({ titleBase: '', hideTitle: true, defRm: '1', defRt: '', send: ':Robot.Disconnect,"10000"', reply: '0', ref: 'return', val: '', em: '3', tid: 'B7PL025' });
        } else {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':Robot.FStatusQuery,"*$(FStatusTimeOut)"', reply: '0', ref: '$FStatusreturn', val: '', em: '0', tid: 'B7PL025' });
        }
      } else if (dm === 'campega') {
        const camAct = String(c.cam_action || 'SFR').trim();
        if (camAct === 'smcc_cap') {
          const capFmt = String(c.cam_fmt || 'h264').trim() || 'h264';
          const capName = String(c.src_path || '*(ISN)_H264-*(sDATE1)').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:SMCC.SMRCAMCAP,"iCatch V37","${capName}","${capFmt}"`, reply: '@', ref: '$h264Result', val: '', em: '1', tid: 'IPIO01C' });
        } else if (camAct === 'VERSION') {
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: ':CamPEGA.VERSION,"","null"', reply: '0', ref: 'DLLVersion1', val: '(DLLVersion1,%s,*$(DLLVersion),)', em: '1', tid: 'B7PL025' });
        } else {
          const imgArg = String(c.src_path || '*(ISN),1,1,.\\Record\\*(ISN).bmp').trim();
          out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:CamPEGA.${camAct},"${imgArg}"`, reply: '0', ref: 'items', val: camAct !== 'Detect' ? '(items,%SELF,,)' : '', em: '1', tid: 'IPIO01C' });
        }
      } else {
        const dllAlias = safeV(c.dll_alias || 'autLabs', 'autLabs');
        const sendCmd = String(c.send_cmd || `:${dllAlias}.Active,"*(ISN)","1","Step"`).trim();
        const replyS = String(c.reply != null ? c.reply : '0').trim();
        const refS = String(c.ref || '').trim();
        const valS = String(c.validation || '').trim();
        out.push({ titleBase: ttl, defRm: '0', defRt: '', send: sendCmd, reply: replyS, ref: refS, val: valS, em: String(c.exec_mode || '1'), tid: String(c.test_id || (valS.includes('%SELF') ? 'IPIO01C' : 'B7PL025')) });
      }
    } else if (it.kind === 'set_val') {
      const vn = String(c.var_name || 'gTag').trim().replace(/[^A-Za-z0-9_]/g, '') || 'gTag';
      const ve = String(c.value_expr != null && c.value_expr !== '' ? c.value_expr : '*(ISN)').trim();
      const ttl = String(c.title || `Set ${vn}`).trim();
      out.push({ titleBase: ttl, defRm: '0', defRt: '', send: `:SetVal,"$${vn}","${ve}"`, reply: '0', ref: '', val: '', em: String(c.exec_mode || '0'), tid: String(c.test_id || 'OTFX054') });
    } else if (it.kind === 'teardown') {
      const flat = (typeof BB_STATE !== 'undefined' && Array.isArray(BB_STATE.stack)) ? _flattenNavList(BB_STATE.stack).map(e => e.item) : [];
      const hasPwr = !!c.include_powerswitch_off || flat.some(b => {
        const bc = b.config || {};
        return (b.kind === 'fixture' && bc.fixture_type === 'ipower') || (b.kind === 'inst' && /ipower|ipro800|powerswitch/i.test(String(bc.inst_name || '')));
      });
      const hasFx = !!c.include_fixture_up || flat.some(b => {
        const bc = b.config || {};
        return (b.kind === 'fixture' && bc.fixture_type && bc.fixture_type !== 'none' && bc.fixture_type !== 'ipower' && String(bc.fx_alias || 'UARTF').toUpperCase() === 'UARTF');
      });
      const hasUart = !!c.include_uart_disconnect || flat.some(b => {
        const bc = b.config || {};
        return (b.kind === 'comm_cmd' && String(bc.protocol || 'uart').toLowerCase() === 'uart')
          || (b.kind === 'sfis_route' && !!bc.use_uart_init)
          || (b.kind === 'add_attr' && String(bc.target || '').toUpperCase() === 'UART');
      });
      if (!hasPwr && !hasFx && !hasUart) {
        out.push({ titleBase: '1,End Test Safe Teardown,1', overridePhase: '97', defRm: 'none', defRt: '', send: ':CloseMessage', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
      } else {
        let first = true;
        if (hasPwr) {
          out.push({ titleBase: '1,End Test Safe Teardown,1', overridePhase: '97', defRm: 'none', defRt: '', send: '[POWERSWITCH] :ObtainDevice', reply: '0', ref: '', val: '', em: '0', tid: 'BRME027' });
          out.push({ titleBase: '', hideTitle: true, defRm: 'none', defRt: '', send: ':Dev.SwitchOFF,"1"', reply: '0', ref: '', val: '', em: '0', tid: 'BRME027' });
          out.push({ titleBase: '', hideTitle: true, defRm: 'none', defRt: '', send: ':ReleaseDevice', reply: '0', ref: '', val: '', em: '3', tid: 'BRME027' });
          first = false;
        }
        if (hasFx) {
          out.push({ titleBase: first ? '1,End Test Safe Teardown,1' : '', hideTitle: !first, overridePhase: first ? '97' : '', defRm: 'none', defRt: '', send: 'UARTF@F\\r\\n', reply: '', ref: '', val: '', em: '3', tid: 'OTFX157' });
          out.push({ titleBase: '', hideTitle: true, defRm: 'none', defRt: '', send: ':Disconnect,"UARTF"', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
          first = false;
        }
        if (hasUart) {
          out.push({ titleBase: first ? '1,End Test Safe Teardown,1' : '', hideTitle: !first, overridePhase: first ? '97' : '', defRm: 'none', defRt: '', send: ':Disconnect,"UART"', reply: '0', ref: '', val: '', em: '3', tid: 'B7PL025' });
        }
      }
      if (c.include_autlabs) {
        out.push({ titleBase: '', hideTitle: true, defRm: 'none', defRt: '', send: ':autLabs.Metric2,"*(ISN)","1","*(#cfName#)","*$(stringUpload)"', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
        out.push({ titleBase: '', hideTitle: true, defRm: 'none', defRt: '', send: ':autLabs.Idle', reply: '0', ref: '', val: '', em: '*$(AULAB)', tid: 'B7PL025' });
      }
    } else {
      const m = META_BY_KIND[it.kind] || {};
      out.push({ titleBase: String(c.title || c.title_name || m.shortName || it.kind), defRm: '0', defRt: '', send: `:${it.kind}`, reply: '', ref: '', val: '', em: c.exec_mode || '', tid: c.test_id || '' });
    }
    if (c.post_delay_enabled) {
      const secNum = Number(c.post_delay_sec !== undefined && c.post_delay_sec !== '' ? c.post_delay_sec : 0.5);
      const msOut = Math.max(1, Math.round((Number.isFinite(secNum) && secNum > 0 ? secNum : 0.5) * 1000));
      out.push({ titleBase: '', hideTitle: true, defRm: '0', defRt: '', send: `:Delay,"${msOut}"`, reply: '0', ref: '', val: '', em: '0', tid: 'B7PL025' });
    }
    return out;
  }

  function _renderLiveScriptPreviewHtml(entry, navIdx) {
    if (!entry || !entry.item) return '';
    const item = entry.item;
    const parentGrp = entry.parentGroup;
    const showPreview = (item.kind === 'isn' || item.kind === 'sfis_rw' || item.kind === 'sfis_upload' || item.kind === 'var_check' || item.kind === 'set_val' || item.kind === 'inst' || item.kind === 'dll_call' || item.kind === 'teardown' || (item.kind === 'fixture' && item.config && item.config.fixture_type !== 'none') || !!parentGrp);
    if (!showPreview) return '';

    const rows = [];
    if (parentGrp && Array.isArray(parentGrp.config && parentGrp.config.children)) {
      const gc = parentGrp.config || {};
      const chList = gc.children || [];
      const grpPhase = gc.same_phase
        ? '"" (沿用前 Phase)'
        : (gc.phase_role === '0' ? '0' : (gc.phase_role === '-1' ? '-1' : ((gc.phase_role && gc.phase_role !== 'normal') ? gc.phase_role : '1+ (自動)')));
      const grpTitle = _buildPreviewTitleStr(gc.title || 'Custom Group', gc.title_run_mode || '0', gc.retry || '0');
      chList.forEach((ch, ci) => {
        const subRows = _compilePreviewRowsForItem(ch);
        subRows.forEach(sr => {
          const isFirstOverall = (rows.length === 0);
          rows.push(Object.assign({}, sr, {
            phaseCell: sr.overridePhase || (isFirstOverall ? grpPhase : '""'),
            titleCell: isFirstOverall ? grpTitle : '""',
            isCurrentSub: (ci === entry.subIdx)
          }));
        });
      });
    } else {
      const c = item.config || {};
      const phRole = String(c.phase_role || 'normal');
      const phDisp = phRole === 'same' ? '"" (沿用前 Phase)' : (phRole === '0' ? '0' : (phRole === '-1' ? '-1' : '1+ (自動)'));
      const subRows = _compilePreviewRowsForItem(item);
      subRows.forEach((sr, si) => {
        const rm = (c.title_run_mode != null && c.title_run_mode !== '') ? c.title_run_mode : sr.defRm;
        const rt = (c.title_retry != null && c.title_retry !== '') ? c.title_retry : sr.defRt;
        rows.push(Object.assign({}, sr, {
          phaseCell: sr.overridePhase || (si === 0 ? phDisp : '""'),
          titleCell: (si === 0 && !sr.hideTitle) ? _buildPreviewTitleStr(sr.titleBase, rm, rt) : '""',
          isCurrentSub: true
        }));
      });
    }

    const foldLimit = 5;
    const isMany = rows.length > foldLimit;
    const showAllRows = !!BB_STATE.livePreviewShowAllRows;
    const visibleRows = (isMany && !showAllRows) ? rows.slice(0, foldLimit) : rows;
    const firstSend = (rows[0] && rows[0].send) ? String(rows[0].send) : '';
    const titleHtml = `<span style="font-size:0.94rem; font-weight:900; color:#1E3A8A;">📄 即時 Excel 腳本列預覽（共 ${rows.length} 列${parentGrp ? ' · 藍底為目前編輯子步驟' : ''}）</span>`;
    const summaryHtml = firstSend ? `${_esc(firstSend)}${rows.length > 1 ? ` … 共 ${rows.length} 列（點右側 >> 展開）` : ''}` : `共 ${rows.length} 列`;
    let dllConnNoteHtml = '';
    if (item.kind === 'dll_call') {
      const dc = item.config || {};
      const dm = String(dc.dll_mode || 'utility').toLowerCase();
      let connStr = '';
      if (dm === 'custom_dll') {
        const df = String(dc.dll_file || 'AutLabs.dll').trim() || 'AutLabs.dll';
        const da = String(dc.dll_alias || 'autLabs').trim() || 'autLabs';
        const ia = String(dc.init_arg || '').trim();
        connStr = `"DLL:${df}","${da}","${ia}"`;
      } else if (dm === 'autlabs') {
        connStr = '"DLL:AutLabs.dll","autLabs","*$(AL_Alias),ON,ON"';
      } else if (dm === 'robot') {
        connStr = '"DLL:RobotClient.dll","Robot","*$(RobotIP_1),192.168.127.100,20000,*$(SLOTNO_1),10000,0,0"';
      } else if (dm === 'campega') {
        connStr = dc.cam_action === 'smcc_cap' ? '"DLL:SMRCameraCapture.dll","SMCC","TEST"' : '"DLL:dllCam.dll","CamPEGA",".\\API\\sample.ini"';
      }
      if (connStr) {
        dllConnNoteHtml = `<div class="mono" style="margin-bottom:8px; padding:6px 10px; border-radius:6px; background:#EFF6FF; border:1px solid #BFDBFE; color:#1E3A8A; font-size:0.85rem; font-weight:700;">📌 [DUTs 工作表] Connection 寫入列：<code>${_esc(connStr)}</code></div>`;
      }
    }
    const tableHtml = `
      ${dllConnNoteHtml}
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
        <span style="font-size:0.84rem; color:#475569; font-weight:700;">Station Sheet / DUTs 寫入格式（輸入文字與參數即時連動）</span>
        ${isMany ? `
          <button type="button" class="bb-hmi-btn" style="padding:3px 10px; font-size:0.82rem;" onclick="BB_STATE.livePreviewShowAllRows=!BB_STATE.livePreviewShowAllRows; bbRefreshLiveScriptPreview(${navIdx});">
            ${showAllRows ? `▲ 收合僅看前 ${foldLimit} 列` : `▼ 展開全部 ${rows.length} 列（目前已摺疊 ${rows.length - foldLimit} 列）`}
          </button>
        ` : ''}
      </div>
      <div style="overflow-x:auto;">
        <table class="mono" style="width:100%; border-collapse:collapse; font-size:0.86rem; background:#F8FAFC;">
          <thead>
            <tr style="background:#1E293B; color:#FFFFFF; text-align:left;">
              <th style="padding:5px 8px; border:1px solid #334155;">Phase</th>
              <th style="padding:5px 8px; border:1px solid #334155;">Title</th>
              <th style="padding:5px 8px; border:1px solid #334155;">Send</th>
              <th style="padding:5px 8px; border:1px solid #334155;">Reply</th>
              <th style="padding:5px 8px; border:1px solid #334155;">Ref</th>
              <th style="padding:5px 8px; border:1px solid #334155;">Validation</th>
              <th style="padding:5px 8px; border:1px solid #334155;">ExecMode</th>
              <th style="padding:5px 8px; border:1px solid #334155;">TestID</th>
            </tr>
          </thead>
          <tbody>
            ${visibleRows.map(r => `
              <tr style="background:${(parentGrp && r.isCurrentSub) ? '#EFF6FF' : (r.overridePhase ? '#FFFBEB' : '#FFFFFF')}; color:#0F172A;">
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; font-weight:800; color:#1D4ED8;">${_esc(r.phaseCell)}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; font-weight:700;">${_esc(r.titleCell)}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; color:#0F172A;">${_esc(r.send)}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; color:#475569;">${_esc(r.reply || '""')}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; color:#B45309; font-weight:700;">${_esc(r.ref || '""')}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; color:#0369A1;">${_esc(r.val || '""')}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; text-align:center;">${_esc(r.em)}</td>
                <td style="padding:4px 8px; border:1px solid #CBD5E1; white-space:nowrap; text-align:center;">${_esc(r.tid)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    return _bbRenderStyleCAccordion('livePreviewOpen', titleHtml, summaryHtml, tableHtml, {
      accentClass: 'accent-blue',
      style: 'margin-top:12px;'
    });
  }

  const DLL_UTILITY_GUIDE = {
    cmd: {
      title: 'Download FW via EXE',
      tip: '執行外掛 .exe 或 .bat 腳本',
      summary: '在測試電腦端直接呼叫外掛 .exe 燒錄器、CLI 工具或 .bat 批次檔（無需在 DUTs 宣告 DLL 連線）。',
      whenToUse: 'FWDL 站透過 SPT_repeater.exe 燒錄／產出韌體、或執行 adb / iperf3 / Python 外部程式並等待其結束。',
      example: ':Utility.CMD,"{2}_{1}\\SPT_repeater_{1}.exe","-GetFW MT7682,olympus,*(gUUID),{3}.hex,false","ON","5000","0"（Reply 可填 0 或 @no_error）',
      patch: { title: 'Download FW via EXE', cmd_exe: '{0}\\SPT_repeater.exe', cmd_args: '-GetFW MT7682,*(ISN)', waiting: '5000', reply: '@no_error' }
    },
    get_com: {
      title: 'Auto Bind USB COM',
      tip: '依 USB 插孔自動抓 COM 口',
      summary: '依 Global.ini 的 USB Hub PortID 自動搜尋目前 Windows 分配的 COM 口，並一次產出 GetCOM → AddAttribute → Parameter → Connect 4 列語法。',
      whenToUse: '待測物或治具透過 USB 轉串口連線，且每次重插拔或換台電腦 COM 編號會變動時，用實體 USB 孔位鎖定並自動連線。',
      example: ':Utility.GetCOM,"*$(PortID)","1" ＋ :AddAttribute,"LinuxUART","COM","*(comPort)" ＋ :Connect,"LinuxUART"',
      patch: { title: 'Auto Bind USB COM', port_id: '*$(PortID)', com_idx: '1', target_alias: 'LinuxUART' }
    },
    gen_dt: {
      title: 'Get System DateTime',
      tip: '產生目前日期時間字串',
      summary: '依指定格式（如 yyyyMMddhhmmss）讀取目前電腦系統時間，存成變數（如 $sDATE1 或 $cDATE）。',
      whenToUse: '組裝不重複的截圖／錄影／Log 檔名（例如 *(ISN)_*(sDATE1).bmp），或寫入系統時間給待測物校正 RTC。',
      example: ':Utility.GenDT,"yyyyMMddhhmmss"（Reply 0，Ref 填 $sDATE1 或 $cDATE）',
      patch: { title: 'Get System DateTime', dt_fmt: 'yyyyMMddhhmmss', var_name: 'sDATE1' }
    },
    ex_file: {
      title: 'Check File Exists',
      tip: '檢查韌體或設定檔是否存在',
      summary: '驗證硬碟指定路徑的檔案是否存在（:Utility.ExFile），若缺檔立即攔截並回報失敗。',
      whenToUse: '燒錄前確認 .hex / .bin 韌體已就定位，或呼叫外部工具結束後檢查目標輸出檔／INI 是否已成功建立。',
      example: ':Utility.ExFile,".\\System\\fw.hex"（Peter 實戰：{2}\\fw\\out\\{3}_*(gSSN).hex，Ref 填 rMSG）',
      patch: { title: 'Check File Exists', src_path: '.\\System\\fw.hex', var_name: 'rMSG' }
    },
    cfile: {
      title: 'Copy Capture / Log File',
      tip: '複製並歸檔圖片或 Log',
      summary: '將測試過程中產生的截圖、紀錄檔複製並可順便改名到指定資料夾（:Utility.CFile）。',
      whenToUse: '拍照／光學／音訊站測試後，將暫存區的 .\\capture\\shot.bmp 依 ISN ＋時間戳歸檔複製到 .\\Record\\...。',
      example: ':Utility.CFile,".\\capture\\*(ISN)_*(sDATE1).bmp",".\\Record\\*(cDATE)\\*(ISN)\\shot.bmp"',
      patch: { title: 'Copy Capture / Log File', src_path: '.\\capture\\*(ISN).bmp', dst_path: '.\\Record\\*(sDATE1)_*(ISN).bmp' }
    },
    kill_pro: {
      title: 'Kill Residual Process',
      tip: '強制關閉殘留背景程式',
      summary: '強制結束 Windows 背景中指定名稱的程式（:Utility.KillPro），避免通訊埠或檔案被舊程式咬死。',
      whenToUse: 'iperf.exe 測完網路速度、adb.exe 或燒錄器卡住時；或放在開局／收尾清理前確保環境乾淨。',
      example: ':Utility.KillPro,"iperf.exe" 或 :Utility.KillPro,"adb.exe"（Reply 填 0）',
      patch: { title: 'Kill Residual Process', proc_name: 'iperf.exe' }
    },
    chk_len: {
      title: 'Check String Length',
      tip: '驗證變數或字串字元長度',
      summary: '檢查變數內儲存的字串是否精確等於指定字元數（:Utility.ChkLEN），不符長度即判 FAIL。',
      whenToUse: '向待測物讀出金鑰、憑證、序號或 EEPROM 字串後，先檢查字串總長度是否完整（例剛好 70 字元）。',
      example: ':Utility.ChkLEN,"*(temp)","70"（Reply 填 0）',
      patch: { title: 'Check String Length', src_expr: '*(temp)', expect_len: '70' }
    },
    fchksum: {
      title: 'Verify File MD5',
      tip: '比對檔案 MD5 防竄改',
      summary: '計算指定本機檔案的 MD5 雜湊值存入 $fMD5，並與預期的 MD5 變數比對是否完全一致（:Utility.fChkSum）。',
      whenToUse: '開測前確認系統設定檔（如 .\\API\\sample.ini）或燒錄韌體檔未曾遭誤改或損毀。',
      example: ':Utility.fChkSum,"MD5",".\\API","sample.ini"（Ref $fMD5，Validation (fMD5,%s,*$(sampleMD5),)）',
      patch: { title: 'Verify File MD5', file_dir: '.\\API', file_name: 'sample.ini', expect_md5: '*$(sampleMD5)' }
    },
    chk_dt: {
      title: 'Check PathLoss Days',
      tip: '檢查 PathLoss / 校正天數',
      summary: '檢查指定專案的 PathLoss 或校正點檢檔最後更新日期距今天數（:Utility.ChkDT），過期即攔截提醒。',
      whenToUse: 'RF 無線站／需定期重測線損站別（常搭配 Phase = -1 開程式前點檢），驗證是否在容許天數（如 0~2 天）內。',
      example: ':Utility.ChkDT,"Olympus","M8_Path"（Ref DiffDay; Date;，Validation (DiffDay,%f,0,2);）',
      patch: { title: 'Check PathLoss Days', chk_proj: 'Olympus', chk_key: 'M8_Path', dl: '0', ul: '2' }
    },
    get_yr: {
      title: 'Get System Year',
      tip: '取得系統西元年',
      summary: '取得目前測試電腦的西元年數值並寫入變數（:GetYR）。',
      whenToUse: '主要搭配舊式 AutLabs Load 或自訂報表年份命名。',
      example: ':GetYR（Reply @，Ref $currYR）',
      patch: { title: 'Get System Year', var_name: 'currYR' }
    },
    imei_chk: {
      title: 'IMEI Check / Gen',
      tip: '產生或校驗 15 碼 IMEI',
      summary: '透過 :Utility.IMEIAPI 計算第 15 碼 Luhn 校驗碼（gIMEI）或驗證 15 碼 IMEI 格式（veyIMEI）。',
      whenToUse: '4G / 5G 行動通訊模組寫入與驗證 IMEI 站別使用。',
      example: ':Utility.IMEIAPI,"veyIMEI","*(gIMEI)"',
      patch: { title: 'IMEI Check / Gen', imei_mode: 'veyIMEI', src_expr: '*(gIMEI)', var_name: 'gImeiOut' }
    },
    crc16: {
      title: 'Calculate CRC16 / Hash',
      tip: '計算字串 CRC16 / MD5',
      summary: '針對變數內容計算 CRC16MBHL、MD5 或 SHA256 校驗碼（:Utility.sChkSum）。',
      whenToUse: 'Modbus RTU 或自訂 binary 通訊協定的封包尾碼校驗。',
      example: ':Utility.sChkSum,"CRC16MBHL","*(rawData)"（Ref $gCRC）',
      patch: { title: 'Calculate CRC16 / Hash', chk_type: 'CRC16MBHL', src_expr: '*(rawData)', var_name: 'gCRC' }
    },
    two_float: {
      title: 'Format Number to Float',
      tip: '除數換算並保留小數位',
      summary: '將原始數值除以除數並格式化為固定小數位數（:Utility.2Float）。',
      whenToUse: '將電錶或暫存器回傳的 mV/mA 整數除以 1000 轉成固定兩位小數的 V/A。',
      example: ':Utility.2Float,"*(rawVal)","2","1000"（Ref $gFloat）',
      patch: { title: 'Format Number to Float', src_expr: '*(rawVal)', decimals: '2', divisor: '1000', var_name: 'gFloat' }
    },
    get_devid: {
      title: 'Get USB Device ID',
      tip: '讀取 USB Parent Device ID',
      summary: '依 USB Port Chain 與關鍵字抓取系統裝置管理員中的 Device ID（:Utility.GetDevID）。',
      whenToUse: '多槽位同時枚舉同款 USB 晶片（需用硬體序號/父節點 ID 區分插槽）時使用。',
      example: ':Utility.GetDevID,"[1-1-4]","USB"（Ref $gDevID）',
      patch: { title: 'Get USB Device ID', port_id: '[1-1-4]', child_kw: 'USB', var_name: 'gDevID' }
    }
  };

  window.bbSelectDllMode = function (idx, dmode) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const prevTitle = String(it.config.title || '').trim();
    const genericTitles = new Set(['', 'Utility Step', 'DLL / Utility Step', 'Run Custom DLL', 'AutLabs Step', 'Robot Handshake']);
    Object.values(DLL_UTILITY_GUIDE).forEach(g => { if (g.title) genericTitles.add(g.title); });
    it.config.dll_mode = dmode;
    if (genericTitles.has(prevTitle)) {
      if (dmode === 'custom_dll') it.config.title = 'Run Custom DLL';
      else if (dmode === 'autlabs') it.config.title = 'AutLabs Step';
      else if (dmode === 'robot') it.config.title = 'Robot Handshake';
      else if (dmode === 'campega') it.config.title = `Optical ${it.config.cam_action || 'SFR'}`;
      else it.config.title = (DLL_UTILITY_GUIDE[it.config.util_action || 'gen_dt'] || {}).title || 'Utility Step';
    }
    it.configured = true;
    bbRender();
  };

  window.bbSelectDllUtilAction = function (idx, uact) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.dll_mode = 'utility';
    it.config.util_action = uact;

    const genericTitles = new Set(['', 'Utility Step', 'DLL / Utility Step', 'Run Custom DLL']);
    Object.values(DLL_UTILITY_GUIDE).forEach(g => { if (g.title) genericTitles.add(g.title); });
    const g = DLL_UTILITY_GUIDE[uact];
    if (g && genericTitles.has(String(it.config.title || '').trim())) {
      it.config.title = g.title;
    }

    const genericVars = new Set(['', 'sDATE1', 'rMSG', 'currYR', 'gImeiOut', 'gCRC', 'gFloat', 'gDevID', 'comPort']);
    const curVar = String(it.config.var_name || '').trim();
    const targetVarMap = { gen_dt: 'sDATE1', ex_file: 'rMSG', get_yr: 'currYR', imei_chk: 'gImeiOut', crc16: 'gCRC', two_float: 'gFloat', get_devid: 'gDevID' };
    if (targetVarMap[uact] && genericVars.has(curVar)) {
      it.config.var_name = targetVarMap[uact];
    }

    const genericPaths = new Set(['', '.\\capture\\shot.bmp', '.\\System\\fw.hex', '.\\Record\\*(ISN).bmp', '*(ISN),1,1,.\\Record\\*(ISN).bmp']);
    const curSrc = String(it.config.src_path || '').trim();
    const targetSrcMap = { ex_file: '.\\System\\fw.hex', cfile: '.\\capture\\shot.bmp' };
    if (targetSrcMap[uact] && genericPaths.has(curSrc)) {
      it.config.src_path = targetSrcMap[uact];
    }

    it.configured = true;
    bbRender();
  };

  window.bbApplyUtilityExample = function (idx, uact) {
    const it = window.bbGetBlockByNavIdx(idx);
    const g = DLL_UTILITY_GUIDE[uact];
    if (!it || !g) return;
    it.config = it.config || {};
    it.config.dll_mode = 'utility';
    it.config.util_action = uact;
    if (g.patch) Object.assign(it.config, g.patch);
    it.configured = true;
    BB_STATE.livePreviewOpen = true;
    bbRender();
  };

  window.bbApplySetValPreset = function (idx, presetKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    if (presetKey === 'concat_uuid') {
      Object.assign(it.config, { var_name: 'gUUID', value_expr: '*(subUID)*(gSSN)', title: 'Combine UUID & SSN' });
    } else if (presetKey === 'prefix_mac') {
      Object.assign(it.config, { var_name: 'gSSN', value_expr: 'f1*(subMAC)', title: 'Add Prefix to MAC' });
    } else if (presetKey === 'ini_load') {
      Object.assign(it.config, { var_name: 'Fixauto', value_expr: '*$(FixAuto)', title: 'Load INI Variable' });
    } else if (presetKey === 'flag_init') {
      Object.assign(it.config, { var_name: 'FixIn', value_expr: 'IN', title: 'Init Station Flag' });
    }
    it.configured = true;
    BB_STATE.livePreviewOpen = true;
    bbRender();
  };

  window.bbSetValLiveInput = function (idx, field, val) {
    bbUpdateField(idx, field, val, false);
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    const c = it.config || {};
    const vn = String(c.var_name || 'gTag').trim().replace(/[^A-Za-z0-9_]/g, '') || 'gTag';
    const ve = String(c.value_expr != null && c.value_expr !== '' ? c.value_expr : '*(ISN)').trim();
    const el = document.getElementById(`bbSetValLiveExpr_${idx}`);
    if (el) el.textContent = `:SetVal,"$${vn}","${ve}"`;
  };

  window.bbInsertSetValToken = function (idx, tokenStr) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const inp = document.getElementById(`bbSetValExpr_${idx}`);
    let nextVal = String(it.config.value_expr != null ? it.config.value_expr : '');
    if (inp && typeof inp.selectionStart === 'number') {
      const st = inp.selectionStart;
      const en = inp.selectionEnd != null ? inp.selectionEnd : st;
      nextVal = nextVal.slice(0, st) + tokenStr + nextVal.slice(en);
      inp.value = nextVal;
      inp.focus();
      try { inp.setSelectionRange(st + tokenStr.length, st + tokenStr.length); } catch (e) {}
    } else {
      nextVal = nextVal + tokenStr;
    }
    window.bbSetValLiveInput(idx, 'value_expr', nextVal);
  };

  window.bbDllApplyExample = function (idx, presetKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    if (presetKey === 'func_0712') {
      Object.assign(it.config, {
        dll_mode: 'custom_dll',
        title: 'Run Function0712 DLL',
        dll_file: 'Function0712.dll',
        dll_alias: 'Function0712',
        init_arg: 'COM1,115200',
        send_cmd: ':Function0712.Check,"*(ISN)"',
        reply: '0',
        ref: '$dllRet',
        validation: ''
      });
    } else if (presetKey === 'autlabs_active') {
      Object.assign(it.config, {
        dll_mode: 'custom_dll',
        title: 'AutLabs Step Status',
        dll_file: 'AutLabs.dll',
        dll_alias: 'autLabs',
        init_arg: '*$(AL_Alias),ON,ON',
        send_cmd: ':autLabs.Active,"*(ISN)","1","Step"',
        reply: '0',
        ref: '',
        validation: ''
      });
    } else if (presetKey === 'custom_csharp') {
      Object.assign(it.config, {
        dll_mode: 'custom_dll',
        title: 'Custom HQA DLL',
        dll_file: '.\\HQA1\\HQADLL-1.dll',
        dll_alias: 'HQA1',
        init_arg: '1',
        send_cmd: ':HQA1.RunTest,"*(ISN)"',
        reply: '0',
        ref: '$hqaOut',
        validation: '(hqaOut,%s,PASS,)'
      });
    }
    it.configured = true;
    BB_STATE.livePreviewOpen = true;
    bbRender();
  };

  window.bbSelectVarCheckPreset = function (idx, pid) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.check_preset = pid;
    if (pid === 'sfis_cross') {
      Object.assign(it.config, { check_mode: 'string', var_name: 'gMAC', expect_str: '*(sfMAC)', exact_match: false, use_ini_var: false, title: 'Check DUT vs SFIS MAC' });
    } else if (pid === 'ini_ver') {
      Object.assign(it.config, { check_mode: 'string', var_name: 'gMod', expect_str: 'OLYMPUS_EVT', exact_match: true, use_ini_var: true, title: 'Check FW Model' });
    } else if (pid === 'num_limit') {
      Object.assign(it.config, { check_mode: 'limit', var_name: 'VCC_3V3', val_type: '%f', dl: '3.15', ul: '3.45', use_ini_var: false, title: 'Check Limit' });
    }
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbSelectFixturePreset = function (idx, pid) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.fx_preset = pid;
    it.config.fixture_type = 'pneumatic';
    if (pid === 'uartf_g') {
      Object.assign(it.config, {
        fx_alias: 'UARTF', ini_var: 'PCUART_fixture_1', baud_rate: '9600', char_mode: 'ascii',
        skip_connect: false, dynamic_com: false,
        fx_cmd: 'G\\r\\n', fx_reply: '', delay_ms: '3000',
        fx_cmds: [{ cmd: 'G\\r\\n', reply: '', fmt: 'ASCII', delay_ms: '3000' }],
        auto_release: true, auto_release_cmd: 'F\\r\\n', auto_release_reply: '',
        title: 'Fixture Down'
      });
    } else if (pid === 'fixtureuart_2step') {
      Object.assign(it.config, {
        fx_alias: 'FixtureUART', ini_var: 'PCUART_fixture_1', baud_rate: '9600', char_mode: 'ascii',
        skip_connect: false, dynamic_com: false,
        fx_cmd: 'in\\r\\n', fx_reply: '@in pass', delay_ms: '500',
        fx_cmds: [
          { cmd: 'in\\r\\n', reply: '@in pass', fmt: 'ASCII', delay_ms: '500' },
          { cmd: 'A DN\\r\\n', reply: '@A DN', fmt: 'ASCII', delay_ms: '2000' }
        ],
        auto_release: true, auto_release_cmd: 'out\\r\\n', auto_release_reply: '@out pass',
        title: 'Fixture Clamp'
      });
    } else if (pid === 'fuart_in') {
      Object.assign(it.config, {
        fx_alias: 'FUART', ini_var: 'PCUART_fixture_1', baud_rate: '9600', char_mode: 'ascii',
        skip_connect: false, dynamic_com: false,
        fx_cmd: 'Fixture_in\\r\\n', fx_reply: '@Fixture_in_ok', delay_ms: '2000',
        fx_cmds: [{ cmd: 'Fixture_in\\r\\n', reply: '@Fixture_in_ok', fmt: 'ASCII', delay_ms: '2000' }],
        auto_release: true, auto_release_cmd: 'Fixture_out\\r\\n', auto_release_reply: '@Fixture_out_ok',
        title: 'Fixture Down'
      });
    } else if (pid === 'fuart_hex') {
      Object.assign(it.config, {
        fx_alias: 'FUART', ini_var: 'PCUART_fixture_1', baud_rate: '9600', char_mode: 'hex',
        skip_connect: false, dynamic_com: false,
        fx_cmd: '01 02 03', fx_reply: '', delay_ms: '1000',
        fx_cmds: [{ cmd: '01 02 03', reply: '', fmt: 'Hex', delay_ms: '1000' }],
        auto_release: true, auto_release_cmd: '01 02 00', auto_release_reply: '',
        title: 'Hex Fixture Cmd'
      });
    }
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbFxAddCmd = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const cmds = _bbEnsureFxCmds(it.config);
    const defFmt = String(it.config.char_mode || 'ascii').toLowerCase() === 'hex' ? 'Hex' : 'ASCII';
    cmds.push({ cmd: '', reply: '', fmt: defFmt, delay_ms: '500' });
    it.config.fx_preset = 'custom';
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbFxDelCmd = function (idx, ridx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config) return;
    const cmds = _bbEnsureFxCmds(it.config);
    if (cmds.length <= 1) return;
    cmds.splice(ridx, 1);
    const first = cmds[0];
    it.config.fx_cmd = first.cmd;
    it.config.fx_reply = first.reply;
    it.config.delay_ms = first.delay_ms;
    it.config.fx_preset = 'custom';
    bbRender();
  };

  window.bbFxUpdateCmd = function (idx, ridx, key, val, rerender) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const cmds = _bbEnsureFxCmds(it.config);
    if (!cmds[ridx]) return;
    cmds[ridx][key] = val;
    if (ridx === 0) {
      if (key === 'cmd') it.config.fx_cmd = val;
      if (key === 'reply') it.config.fx_reply = val;
      if (key === 'delay_ms') it.config.delay_ms = val;
    }
    if (key !== 'delay_ms') it.config.fx_preset = 'custom';
    it.configured = true;
    if (rerender) {
      bbRender();
    } else {
      window.bbRefreshLiveScriptPreview(idx);
    }
  };

  window.bbRefreshLiveScriptPreview = function (idx) {
    const ent = _resolveNavEntry(idx);
    if (!ent) return;
    const box = document.getElementById('bbLiveScriptPreviewBox');
    if (box) box.innerHTML = _renderLiveScriptPreviewHtml(ent, idx);
    const iniBox = document.getElementById('bbLinkedIniBadgeBox');
    if (iniBox && ent.item && ent.item.kind !== 'sfis_route') {
      iniBox.innerHTML = _renderLinkedIniBadge(ent.item, idx);
    }
  };

  window.bbAutoInferExtract = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const ta = document.getElementById(`bbSampleLog_${idx}`);
    const tgtInput = document.getElementById(`bbTargetTxt_${idx}`);
    const raw = String((ta && ta.value) || it.config.sample_log || '');
    it.config.sample_log = raw;

    let selStart = -1;
    let selEnd = -1;
    let target = '';
    if (ta && typeof ta.selectionStart === 'number' && ta.selectionEnd > ta.selectionStart) {
      selStart = ta.selectionStart;
      selEnd = ta.selectionEnd;
      target = raw.slice(selStart, selEnd);
      if (tgtInput) tgtInput.value = target;
    } else if (tgtInput && tgtInput.value.trim()) {
      target = tgtInput.value.trim();
      selStart = raw.indexOf(target);
      selEnd = selStart >= 0 ? selStart + target.length : -1;
    }
    if (!target || selStart < 0) {
      const box = document.getElementById('bbInferResultBox');
      if (box) {
        box.style.display = 'block';
        box.innerHTML = '<span style="color:#B45309; font-weight:800;">⚠️ 請先用滑鼠在上方 Log 框「反白選取」要抓取的那段字，或直接於目標輸入框貼上目標文字後再按一次！</span>';
      }
      return;
    }

    const candidates = [];
    // 1. WithinString: find shortest unique left prefix back to line break / colon / '=' / space
    const lineStart = Math.max(0, raw.lastIndexOf('\n', selStart - 1) + 1);
    let leftFull = raw.slice(lineStart, selStart);
    let leftChosen = leftFull;
    // Try compact prefixes from right boundary backwards if too long
    const sepCandidates = [':', '=', ' ', '\t'];
    for (let cut = leftFull.length - 1; cut >= 0; cut--) {
      const subL = leftFull.slice(cut);
      if (subL.length >= 2 && raw.indexOf(subL) === selStart - subL.length) {
        // Keep up to previous label word if ends with delimiter
        if (sepCandidates.includes(subL[subL.length - 1]) && /^[A-Za-z0-9_.\-:=\s]+$/.test(subL) && subL.length >= 3) {
          leftChosen = subL;
          if (subL.length >= 5) break;
        }
      }
    }
    if (!leftChosen && selStart > 0) leftChosen = raw.slice(Math.max(0, selStart - 8), selStart);
    const nextChar = raw.slice(selEnd, selEnd + 1);
    let rightChosen = '\\n';
    if (nextChar === '\r' || nextChar === '\n' || selEnd === raw.length) {
      rightChosen = '\\n';
    } else if (nextChar === ' ' || nextChar === ',' || nextChar === ';' || nextChar === ')' || nextChar === '"' || nextChar === "'") {
      rightChosen = nextChar;
    } else {
      const nextNl = raw.indexOf('\n', selEnd);
      const tailSlice = nextNl >= 0 ? raw.slice(selEnd, Math.min(selEnd + 6, nextNl)) : raw.slice(selEnd, selEnd + 6);
      rightChosen = tailSlice ? tailSlice.replace(/\r/g, '') : '\\n';
    }
    const leftEsc = leftChosen.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
    const rightEsc = rightChosen.replace(/\r/g, '\\r').replace(/\n/g, '\\n');
    candidates.push({
      label: '方案 1 (推薦) WithinString 前後夾取',
      mode: 'within',
      left_delim: leftEsc,
      right_delim: rightEsc,
      expr: `$VAR:WithinString,"${leftEsc}","${rightEsc}",""`
    });

    // 2. SplitString check across common separators
    const seps = ['=', ':', ',', '|', ' '];
    for (const sp of seps) {
      const parts = raw.split(sp);
      const hitIdx = parts.findIndex(p => p.trim() === target.trim());
      if (hitIdx >= 0 && parts.length > 1) {
        candidates.push({
          label: `方案 2 SplitString 依「${sp === ' ' ? '空白' : sp}」切第 ${hitIdx} 段`,
          mode: 'split',
          split_sep: sp,
          split_idx: String(hitIdx),
          expr: `$VAR:SplitString,"${sp}","${hitIdx}"`
        });
        break;
      }
    }

    // 3. SubString exact offset fallback
    candidates.push({
      label: `方案 ${candidates.length + 1} SubString 固定位移 (${selStart}, 長度 ${target.length})`,
      mode: 'sub',
      sub_start: String(selStart),
      sub_len: String(target.length),
      expr: `$VAR:SubString,"${selStart}","${target.length}"`
    });

    it._extractCandidates = candidates;
    it._lastTarget = target;
    window.bbApplyInferCandidate(idx, 0);
  };

  window.bbApplyInferCandidate = function (idx, candIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !Array.isArray(it._extractCandidates) || !it._extractCandidates[candIdx]) return;
    const cand = it._extractCandidates[candIdx];
    const c = it.config;
    c.extract_mode = cand.mode;
    if (cand.mode === 'within') {
      c.left_delim = cand.left_delim;
      c.right_delim = cand.right_delim;
    } else if (cand.mode === 'split') {
      c.split_sep = cand.split_sep;
      c.split_idx = cand.split_idx;
    } else if (cand.mode === 'sub') {
      c.sub_start = cand.sub_start;
      c.sub_len = cand.sub_len;
    }
    const tgt = String(it._lastTarget || '').trim();
    if (tgt) {
      if (/^-?\d+\.\d+$/.test(tgt)) {
        c.val_type = '%f';
        const v = Number(tgt);
        c.expect_min = String(Number((v * 0.9).toFixed(3)));
        c.expect_max = String(Number((v * 1.1).toFixed(3)));
      } else if (/^-?\d+$/.test(tgt)) {
        c.val_type = '%d';
        const v = parseInt(tgt, 10);
        c.expect_min = String(Math.min(v, v - Math.max(1, Math.round(Math.abs(v) * 0.1))));
        c.expect_max = String(Math.max(v, v + Math.max(1, Math.round(Math.abs(v) * 0.1))));
      } else {
        c.val_type = '%s';
        c.expect_min = tgt;
        c.expect_max = '';
      }
      // Smart variable name hint if still untouched default
      if (!c.var_name || c.var_name === 'DUT_FW' || c.var_name === 'gCmdOut') {
        const mLabel = String(cand.left_delim || '').match(/([A-Za-z][A-Za-z0-9_]{1,14})\s*[:=]?\s*$/);
        if (mLabel) c.var_name = `g${mLabel[1].replace(/[^A-Za-z0-9_]/g, '')}`;
      }
    }
    it._activeCandIdx = candIdx;
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbUploadAddRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.items = Array.isArray(it.config.items) ? it.config.items : [];
    const avail = _collectPrecedingVars(idx);
    const used = new Set(it.config.items.map(r => r.var_name));
    const nextVar = (avail.find(v => !used.has(v.name)) || avail[0] || { name: 'gCmdOut' }).name;
    it.config.items.push({ field: `SN${it.config.items.length + 1}`, var_name: nextVar });
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbUploadDelRow = function (idx, rowIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !Array.isArray(it.config && it.config.items)) return;
    if (it.config.items.length <= 1) return;
    it.config.items.splice(rowIdx, 1);
    bbRender();
  };

  window.bbUploadUpdateRow = function (idx, rowIdx, key, val, rerender = false) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !Array.isArray(it.config && it.config.items) || !it.config.items[rowIdx]) return;
    it.config.items[rowIdx][key] = val;
    it.configured = true;
    const iniBox = document.getElementById('bbLinkedIniBadgeBox');
    if (iniBox) iniBox.innerHTML = _renderLinkedIniBadge(it, idx);
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
    if (rerender) bbRender();
  };

  function _bbGetSfisUnsavedFlag(c) {
    if (!c || typeof SFIS_PLANT_PRESETS === 'undefined' || !Array.isArray(SFIS_PLANT_PRESETS)) return false;
    const url = String(c.weblink || '').trim();
    if (!url) return false;
    const pid = String(c.plant_id || '').trim();
    const matched = pid
      ? SFIS_PLANT_PRESETS.find(p => p.id === pid)
      : SFIS_PLANT_PRESETS.find(p => {
          const eff = (typeof _getEffectivePlantUrl === 'function') ? _getEffectivePlantUrl(p.id) : p.url;
          return String(eff || p.url || '').trim().toLowerCase() === url.toLowerCase();
        });
    if (!matched) return true;
    const savedUrl = String((typeof _getEffectivePlantUrl === 'function' ? _getEffectivePlantUrl(matched.id) : matched.url) || matched.url || '').trim();
    return savedUrl.toLowerCase() !== url.toLowerCase();
  }

  window.bbOnSfisWeblinkInput = function (idx, val) {
    bbUpdateField(idx, 'weblink', val, false);
    const it = window.bbGetBlockByNavIdx(idx);
    const hint = document.getElementById(`bbSfisUnsavedHint_${idx}`);
    if (hint && it) {
      const dirty = _bbGetSfisUnsavedFlag(it.config);
      hint.style.display = dirty ? 'inline-block' : 'none';
    }
  };

  window.bbApplySfisPlantPreset = function (idx, plantId) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || typeof SFIS_PLANT_PRESETS === 'undefined') return;
    const found = SFIS_PLANT_PRESETS.find(p => p.id === plantId);
    if (!found) return;
    const effUrl = (typeof _getEffectivePlantUrl === 'function') ? (_getEffectivePlantUrl(found.id) || found.url) : found.url;
    it.config.plant_id = found.id;
    it.config.weblink = effUrl;
    it.config.tsp = found.defaultTsp || 'ATLAS,2';
    it.config.sfis_mode = 'online';
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbSaveSfisPlantUrl = async function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const url = String(it.config.weblink || '').trim();
    const tsp = String(it.config.tsp || 'PEGA,2').trim() || 'PEGA,2';
    const box = document.getElementById(`bbSfisLinkResult_${idx}`);
    if (!url || !/^https?:\/\//i.test(url)) {
      if (box) {
        box.style.display = 'block';
        box.style.background = '#FEE2E2';
        box.style.borderColor = '#EF4444';
        box.style.color = '#991B1B';
        box.textContent = '⚠️ 請先輸入有效的 http:// 或 https:// WebLink 網址再儲存。';
      }
      return;
    }
    let targetLabel = '';
    if (typeof SFIS_PLANT_PRESETS !== 'undefined' && Array.isArray(SFIS_PLANT_PRESETS)) {
      const pid = String(it.config.plant_id || '').trim();
      let preset = pid ? SFIS_PLANT_PRESETS.find(p => p.id === pid) : null;
      if (!preset) {
        preset = SFIS_PLANT_PRESETS.find(p => String(p.url || '').trim().toLowerCase() === url.toLowerCase());
      }
      if (!preset) {
        let hostTag = '自訂廠區';
        try { hostTag = new URL(url).hostname || '自訂廠區'; } catch (_e) {}
        preset = SFIS_PLANT_PRESETS.find(p => p.id === 'CUSTOM_SAVED');
        if (preset) {
          preset.url = url;
          preset.defaultTsp = tsp;
          preset.label = `自訂儲存 (${hostTag})`;
        } else {
          preset = {
            id: 'CUSTOM_SAVED',
            label: `自訂儲存 (${hostTag})`,
            url,
            defaultDevice: '710001',
            defaultTsp: tsp
          };
          SFIS_PLANT_PRESETS.push(preset);
        }
      } else {
        preset.url = url;
        preset.defaultTsp = tsp;
      }
      it.config.plant_id = preset.id;
      it.configured = true;
      targetLabel = preset.label;
      if (typeof _saveCustomPlantUrl === 'function') {
        _saveCustomPlantUrl(preset.id, url);
      }
      if (typeof _saveSfisProfilesToBackend === 'function') {
        await _saveSfisProfilesToBackend({ plants: SFIS_PLANT_PRESETS });
      }
    }
    bbRender();
    const afterBox = document.getElementById(`bbSfisLinkResult_${idx}`);
    if (afterBox) {
      afterBox.style.display = 'block';
      afterBox.style.background = '#DCFCE7';
      afterBox.style.borderColor = '#4ADE80';
      afterBox.style.color = '#14532D';
      afterBox.textContent = `✓ 已儲存至「${targetLabel || '廠區設定'}」並寫入本機與設定檔`;
    }
  };

  window.bbTestSfisLink = async function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    const box = document.getElementById(`bbSfisLinkResult_${idx}`);
    if (box) {
      box.style.display = 'block';
      box.innerHTML = '⏳ 正在連線檢測 SFIS WebLink...';
    }
    try {
      const url = (it.config && it.config.weblink) || '';
      const res = await fetch('/api/check_sfis_weblink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const d = await res.json();
      if (box) {
        box.style.background = d.reachable ? '#DCFCE7' : '#FEF3C7';
        box.style.borderColor = d.reachable ? '#4ADE80' : '#F59E0B';
        box.style.color = d.reachable ? '#14532D' : '#92400E';
        box.innerHTML = `${d.reachable ? '🟢 連線正常：' : '⚠️ 未連通（非廠內網或網址有誤，可設離線或開模擬實測）：'}${_esc(d.message || '')}`;
      }
    } catch (err) {
      if (box) box.innerHTML = '⚠️ 檢測失敗：' + _esc(err);
    }
  };

  window.bbSetInstNiPreset = function (idx, count) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    const presets = [
      { ch: 0, name: 'VCC_5V', dl: '4.75', ul: '5.25' },
      { ch: 1, name: 'VCC_3V3', dl: '3.15', ul: '3.45' },
      { ch: 2, name: 'VCC_1V8', dl: '1.70', ul: '1.90' },
      { ch: 3, name: 'VCC_1V2', dl: '1.14', ul: '1.26' },
      { ch: 4, name: 'VCC_12V', dl: '11.40', ul: '12.60' },
      { ch: 5, name: 'VREF_A', dl: '2.40', ul: '2.60' },
      { ch: 6, name: 'VREF_B', dl: '0.90', ul: '1.10' },
      { ch: 7, name: 'V_VBAT', dl: '3.60', ul: '4.35' },
    ];
    const n = Math.max(1, Math.min(8, Number(count) || 1));
    it.config.channels = JSON.parse(JSON.stringify(presets.slice(0, n)));
    it.config.mode = (n > 4) ? 'RSE' : (it.config.mode || 'RSE');
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbOpenNi6DiagramFromBuilder = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    const instNm = (it && it.config && it.config.inst_name) || 'NI6008';
    if (typeof window.openNi6009Hmi === 'function') {
      window.openNi6009Hmi('builder', idx, instNm);
    } else if (typeof window.openInstIntroPage === 'function') {
      window.openInstIntroPage('gen', instNm, idx);
    }
  };

  window.bbOpenFullSfisWorkspace = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    const isnBlk = BB_STATE.stack.find(b => b.kind === 'isn');
    if (typeof window.openSfisWorkspaceForBuilder === 'function') {
      window.openSfisWorkspaceForBuilder(idx, isnBlk ? isnBlk.config : {}, it ? it.config : {});
    }
  };

  window.bbClearSfisBundle = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (it && it.config) {
      delete it.config.sfis_hmi_bundle;
      bbRender();
    }
  };

  let _bbTidTimer = null;
  window.bbSearchTestIdAdv = function (idx, q) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (it) {
      it._tidQuery = q;
    }
    clearTimeout(_bbTidTimer);
    _bbTidTimer = setTimeout(async () => {
      const box = document.getElementById(`bbTidAdvRes_${idx}`);
      if (!box) return;
      const kw = String(q || '').trim();
      if (!kw) {
        box.innerHTML = '<span style="color:#64748B;">輸入關鍵字（例如：電流、電壓、LED、UART、Ping）即列出推薦 7 碼 TestID</span>';
        return;
      }
      try {
        const res = await fetch('/api/search_test_id?limit=12&generic_only=0&q=' + encodeURIComponent(kw));
        const d = await res.json();
        const items = (d && d.items) || [];
        if (!items.length) {
          box.innerHTML = '<span style="color:#B45309;">無完全相符代碼，請改試英文關鍵字（如 Current, Volt, UART）。</span>';
          return;
        }
        box.innerHTML = items.map(x => `
          <button type="button" onclick="bbPickTestIdAdv(${idx}, '${_esc(x.test_id)}')" class="mono"
            style="cursor:pointer; padding:3px 8px; border-radius:6px; border:1px solid #A855F7; background:#FFFFFF; color:#581C87; font-size:0.93rem; font-weight:800; text-align:left;"
            title="${_esc((x.desc_en || '') + ' ' + (x.desc_cn || ''))}">
            <b>${_esc(x.test_id)}</b> · ${_esc((x.desc_cn || x.desc_en || '').slice(0, 18))}
          </button>
        `).join('');
      } catch (_e) {
        box.innerHTML = '<span style="color:#B91C1C;">查詢失敗</span>';
      }
    }, 180);
  };

  window.bbPickTestIdAdv = function (idx, tid) {
    window.bbUpdateField(idx, 'test_id', tid, true);
  };

  function _renderTestIdAdvPicker(item, idx, asSubSection = false, forceOpen = false) {
    if (!item._showAdv && !forceOpen) return '';
    if (['start', 'end', 'isn', 'multi_sku', 'group'].includes(item.kind)) return '';
    const c = item.config || {};
    const inner = `
      <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
        <div style="font-size:0.96rem; font-weight:900; color:#1E293B; margin-bottom:7px; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
          <span>🏷️ TestID 錯誤碼（7 碼即時搜尋套用）</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <input value="${_esc(c.test_id || '')}" placeholder="自動 (例 BRME027)" oninput="bbUpdateField(${idx},'test_id',this.value,false)" class="mono" style="min-width:175px; flex:0 1 210px; padding:6px 10px; border:1.5px solid #94A3B8; border-radius:6px; font-weight:800; color:#1E293B; background:#FFFFFF;">
          <input value="${_esc(item._tidQuery || '')}" placeholder="輸入關鍵字搜代碼，例：電流 / 電壓 / LED" oninput="bbSearchTestIdAdv(${idx}, this.value)" style="flex:1; min-width:220px; padding:6px 10px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; color:#0F172A;">
          ${c.test_id ? `<button type="button" class="btn" data-pop-tip="清除手動指定的 TestID，改回匯出時依測項類型自動帶入" style="padding:5px 10px; font-size:0.93rem;" onclick="bbUpdateField(${idx},'test_id','',true)">清除改自動</button>` : ''}
        </div>
        <div id="bbTidAdvRes_${idx}" style="margin-top:7px; display:flex; gap:6px; flex-wrap:wrap; font-size:0.92rem; color:#475569;">
          <span>輸入關鍵字即列出官方 TestID，點一下自動寫入本積木</span>
        </div>
      </div>
    `;
    return asSubSection ? inner : `<div class="bb-adv-box" style="margin-top:10px;">${inner}</div>`;
  }

  function _renderExecModeAdvPicker(item, idx, asSubSection = false, inGroup = false, forceOpen = false) {
    if (!item._showAdv && !forceOpen) return '';
    if (['start', 'end', 'isn', 'multi_sku', 'group', 'teardown'].includes(item.kind)) return '';
    const c = item.config || {};
    const curEm = String(c.exec_mode || '');
    const curTm = c.title_run_mode == null ? '' : String(c.title_run_mode);
    const curRetry = c.title_retry == null ? '' : String(c.title_retry);
    const curPhaseRole = String(c.phase_role || 'normal');
    const allowPhaseRole = (!inGroup && item.kind !== 'sfis_route');
    const presets = [
      ['', '預設自動', '交由系統依指令類型自動填入最適合的 ExecMode（如 UART 為 1、SFIS 為 8）'],
      ['0', '0 失敗即停', 'ExecMode=0：此步驟 Fail 時立刻停止整個測試站並報錯'],
      ['1', '1 失敗重試(依Retry)', 'ExecMode=1：Fail 時依所屬 Title 設定的 RetryCount 次數重跑整個 Title'],
      ['6', '6 失敗仍繼續', 'ExecMode=6：此步驟僅記錄或除錯用，Fail 不中斷後續測試流程'],
      ['2:0', '2:0 失敗跳列重跑', 'ExecMode=2:0：此步驟 Fail 時直接跳回本 Title 第 0 列重測（可自改數字目標）'],
      ['4:P,F', '4:P,F 分支跳轉', 'ExecMode=4:P,F：依結果跳到 PASS 指定步驟或 FAIL 指定步驟（P/F 請改為步驟序號）'],
      ['*$(DelayTimeExe)', '*$(INI開關)', '由 Global.ini [Scripts] DelayTimeExe 動態決定此步驟執行或略過'],
    ];
    const inner = `
      <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
        <div style="font-size:0.96rem; font-weight:900; color:#1E293B; margin-bottom:7px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <span>🔁 ExecMode 失敗處理控制</span>
          ${inGroup ? '<span style="font-size:0.86rem; font-weight:700; color:#92400E;">（Phase 角色與共用 Title 前綴統一於上方 📦 群組列設定）</span>' : ''}
        </div>
        <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center; ${allowPhaseRole ? 'margin-bottom:8px; padding-bottom:8px; border-bottom:1px dashed #E2E8F0;' : ''}">
          <input value="${_esc(curEm)}" placeholder="自動 (如 6 / 4:P,F)" oninput="bbUpdateField(${idx},'exec_mode',this.value,false)" class="mono" style="min-width:195px; flex:0 1 220px; padding:6px 10px; border:1.5px solid #94A3B8; border-radius:6px; font-weight:800; color:#1E293B; background:#FFFFFF;">
          ${presets.map(([v, lbl, tip]) => `
            <button type="button" data-pop-tip="${_esc(tip)}" onclick="bbUpdateField(${idx},'exec_mode','${_esc(v)}',true)" class="bb-opt-pill ${curEm === v ? 'active' : ''}" style="padding:5px 10px; font-size:0.93rem;">${lbl}</button>
          `).join('')}
        </div>
        ${allowPhaseRole ? `
          <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
            <label style="font-size:0.94rem; font-weight:800; color:#334155;" data-pop-tip="決定這顆積木歸屬的執行階段：Phase 0 會在開頭預檢先跑、Phase -1 暫停略過不跑">階段位置 (Phase)：
              <select onchange="bbUpdateField(${idx},'phase_role',this.value,true)" style="margin-left:4px; padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.94rem; font-weight:800; background:#FFFFFF; color:#0F172A;">
                <option value="normal" ${curPhaseRole === 'normal' || !curPhaseRole ? 'selected' : ''}>一般測項 (自動順編 Phase 1+)</option>
                <option value="0" ${curPhaseRole === '0' ? 'selected' : ''}>Phase 0 (Pretest 不計CT/Fail退重掃)</option>
                <option value="-1" ${curPhaseRole === '-1' ? 'selected' : ''}>Phase -1 (暫停略過不執行)</option>
                <option value="same" ${curPhaseRole === 'same' ? 'selected' : ''}>沿用前一塊 Phase (留空不換號)</option>
              </select>
            </label>
            <label style="font-size:0.94rem; font-weight:800; color:#334155;" data-pop-tip="控制此 Title 在前段失敗時是否還要執行（0=必跑、1=前Fail則略過、2=前Fail仍跑）">Title 前綴：
              <select onchange="bbUpdateField(${idx},'title_run_mode',this.value||null,true)" style="margin-left:4px; padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.94rem; font-weight:700; background:#FFFFFF; color:#0F172A;">
                <option value="" ${curTm === '' ? 'selected' : ''}>維持預設 (0,)</option>
                <option value="0" ${curTm === '0' ? 'selected' : ''}>0, (必跑不略過)</option>
                <option value="1" ${curTm === '1' ? 'selected' : ''}>1, (前 Fail 則略過)</option>
                <option value="2" ${curTm === '2' ? 'selected' : ''}>2, (前 Fail 仍跑)</option>
                <option value="*$(TitleStatus)" ${curTm === '*$(TitleStatus)' ? 'selected' : ''}>*$(TitleStatus), (INI開關)</option>
                <option value="none" ${curTm === 'none' ? 'selected' : ''}>無前綴 (僅 Title 名稱)</option>
              </select>
            </label>
            <label style="font-size:0.94rem; font-weight:800; color:#334155;" data-pop-tip="設定整個 Title 失敗時最多重試幾次（留空或 0 表示不額外重跑）">Title 重試次：
              <input value="${_esc(curRetry)}" placeholder="不改(留空)" oninput="bbUpdateField(${idx},'title_retry',this.value===''?null:this.value,false)" class="mono" style="width:105px; margin-left:4px; padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.94rem; background:#FFFFFF;">
            </label>
          </div>
        ` : ''}
      </div>
    `;
    return asSubSection ? inner : `<div class="bb-adv-box">${inner}</div>`;
  }

  function _getAdvStepMeta(item) {
    const k = item && item.kind;
    const c = (item && item.config) || {};
    if (k === 'comm_cmd') return { label: 'STEP 4', tinted: true };
    if (k === 'sfis_route') return { label: 'STEP 5', tinted: false };
    if (k === 'delay' || k === 'prompt_box' || k === 'var_check' || k === 'psu_ps2005' || k === 'sfis_upload' || k === 'math_opr' || k === 'dll_call' || k === 'sfis_rw') {
      return { label: 'STEP 3', tinted: false };
    }
    if (k === 'fixture' && c.fixture_type !== 'none') {
      return { label: 'STEP 3', tinted: false };
    }
    return { label: 'STEP 2', tinted: true };
  }

  function _renderUnifiedAdvCard(item, idx, inGroup = false, advActive = false) {
    if (!item || (!item._showAdv && !advActive)) return '';
    const c = item.config || {};
    const tidHtml = _renderTestIdAdvPicker(item, idx, true, advActive);
    const emHtml = _renderExecModeAdvPicker(item, idx, true, inGroup, advActive);
    const sfisExtraHtml = (item.kind === 'sfis_rw' && (!c.rw_mode || c.rw_mode === 'get_version')) ? `
      <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
        <div style="font-size:0.96rem; font-weight:900; color:#1E293B; margin-bottom:7px;">🗄️ :SfGetVersion 進階欄位參數 (P_CAVER/CBVER 與 ChkData2)</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
          <label style="font-size:0.93rem; font-weight:800; color:#334155;" data-pop-tip="對應 WebSFIS 協定回傳欄位序號：2=P_CAVER（預設）、3=P_CBVER、4=P_CCVER">回傳欄位序號 (idx)
            <select onchange="bbUpdateField(${idx},'ref_col_idx',this.value,true)" style="width:100%; margin-top:4px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.93rem; font-weight:800; background:#FFFFFF;">
              <option value="2" ${(!c.ref_col_idx || c.ref_col_idx === '2') ? 'selected' : ''}>2 — P_CAVER（預設）</option>
              <option value="3" ${c.ref_col_idx === '3' ? 'selected' : ''}>3 — P_CBVER</option>
              <option value="4" ${c.ref_col_idx === '4' ? 'selected' : ''}>4 — P_CCVER</option>
            </select>
          </label>
          <label style="font-size:0.93rem; font-weight:800; color:#334155;" data-pop-tip="對應 :SfGetVersion 第 6 參數 ChkData2（例如 SNMAC 或自訂篩選鍵值，一般留空即可）">比對參數 ChkData2（選填）
            <input value="${_esc(c.chk_data2 || '')}" placeholder="例：SNMAC（一般留空）" oninput="bbUpdateField(${idx},'chk_data2',this.value)" class="mono" style="width:100%; margin-top:4px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.93rem; box-sizing:border-box;">
          </label>
        </div>
      </div>
    ` : '';
    if (!tidHtml && !emHtml && !sfisExtraHtml) return '';
    const sm = _getAdvStepMeta(item);
    return `
      <div class="bb-step-stack" style="margin-top:38px;">
        ${_bbStepBox(sm.label, '<span class="bb-adv-badge">⚙️ 進階設定</span> 錯誤碼 TestID 與 ExecMode 失敗處理', `
          <div class="bb-adv-box" style="padding:10px 12px; gap:10px;">
            ${sfisExtraHtml}
            ${tidHtml}
            ${emHtml}
          </div>
        `, { tinted: sm.tinted })}
      </div>
    `;
  }

  window.bbCmdAddRefRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.multi_refs = Array.isArray(it.config.multi_refs) ? it.config.multi_refs : [];
    it.config.multi_refs.push({ var_name: 'gVar' + (it.config.multi_refs.length + 1), extract_mode: 'within', left_delim: 'Key:', right_delim: '\\n', trim: true, rm_mac: false, up_string: false, rp_space: false });
    it.configured = true;
    bbRender();
  };

  window.bbAddRiniBatchRow = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.rini_batch = Array.isArray(it.config.rini_batch) ? it.config.rini_batch : [];
    it.config.rini_batch.push({ section: it.config.section || 'Scripts', key: 'NewKey', var_name: 'gNewVal' });
    it.configured = true;
    bbRender();
  };

  window.bbRemoveRiniBatchRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch)) return;
    it.config.rini_batch.splice(rIdx, 1);
    bbRender();
  };

  window.bbUpdateRiniBatchRow = function (idx, rIdx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.rini_batch) || !it.config.rini_batch[rIdx]) return;
    it.config.rini_batch[rIdx][field] = val;
    it.configured = true;
  };

  window.bbApplyFConfigPreset = function (idx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.file_mode = 'rini';
    it.config.title = 'Read FConfig Fixture Commands';
    it.config.file_path = '.\\System\\FConfig.ini';
    it.config.rini_batch = [
      { section: 'FIXTURE_IN', key: 'DUT', var_name: 'FIXTURE_IN' },
      { section: 'FIXTURE_OUT', key: 'DUT', var_name: 'FIXTURE_OUT' },
      { section: 'FIXTURE_UP', key: 'DUT', var_name: 'FIXTURE_UP' },
      { section: 'FIXTURE_DOWN', key: 'DUT', var_name: 'FIXTURE_DOWN' },
      { section: 'DUT_POWER_ON', key: 'DUT{1}', var_name: 'DUT_POWER_ON' },
      { section: 'DUT_POWER_OFF', key: 'DUT{1}', var_name: 'DUT_POWER_OFF' },
    ];
    it.configured = true;
    bbRender();
  };

  window.bbCmdDelRefRow = function (idx, rIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.multi_refs)) return;
    it.config.multi_refs.splice(rIdx, 1);
    bbRender();
  };

  window.bbCmdUpdateRefRow = function (idx, rIdx, key, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it || !it.config || !Array.isArray(it.config.multi_refs) || !it.config.multi_refs[rIdx]) return;
    it.config.multi_refs[rIdx][key] = val;
    it.configured = true;
  };

  function _buildTopActionButtonsHtml() {
    const totalPages = _getQaNavList().length;
    return `
      <button type="button" class="btn" data-pop-tip="切換全螢幕與標準視窗大小，方便專心拖曳編排積木流程" style="padding:5px 12px; font-size:0.86rem; background:${BB_STATE.fullscreen ? '#1E293B' : '#F8FAFC'}; color:${BB_STATE.fullscreen ? '#FFFFFF' : '#0F172A'}; border:1.5px solid #94A3B8; font-weight:800;" onclick="bbToggleFullscreen()">
        ${BB_STATE.fullscreen ? '🗗 退出全螢幕' : '⛶ 全螢幕編排'}
      </button>
      <button type="button" class="btn btn-primary-blue" data-pop-tip="依目前排列好的積木順序，一頁一塊逐一填寫參數與設定值" style="padding:6px 15px; font-size:0.88rem; font-weight:900;" onclick="bbStartQa(0)">
        🚀 開始逐塊設定 (${totalPages} 頁) ▶
      </button>
    `;
  }

  function _getExportCardDetail(it) {
    const c = (it && it.config) || {};
    if (!it) return { sub: '', chip: '' };
    switch (it.kind) {
      case 'start': return { sub: `${c.dut_count || 1} DUT · ${c.station || 'MB'}`, chip: '' };
      case 'isn': return { sub: c.enable_scan === false ? '免掃碼' : `${(c.isn_len !== undefined && c.isn_len !== '') ? c.isn_len : '不限'}碼 ${c.isn_pattern || ''}`, chip: '' };
      case 'sfis_route': return { sub: c.sfis_mode === 'online' ? '連線 CheckRoute' : '離線 / CheckRoute', chip: '' };
      case 'sfis_rw': {
        const fn = String(c.field_name != null ? c.field_name : (c.table_name || 'MAC1')).trim() || String(c.table_name || 'ASSIGN_SSN');
        const vn = String(c.var_name || 'sfMAC').replace(/^\$/, '').trim() || 'sfMAC';
        return { sub: fn, chip: `➔ $${vn}` };
      }
      case 'sfis_upload': {
        const n = (c.items || []).length || 1;
        return { sub: `上傳 ${n} 欄`, chip: ':SfSaveLinkData' };
      }
      case 'comm_cmd': {
        const p = String(c.protocol || 'uart').toUpperCase();
        const cmd = String(c.command || '').trim();
        return { sub: cmd ? `${p}: ${cmd}` : `${p} (尚未填指令)`, chip: c.extract_mode && c.extract_mode !== 'reply_only' && c.var_name ? `➔ $${c.var_name}` : '' };
      }
      case 'inst': return { sub: String(c.inst_name || c.title_name || '儀器'), chip: c.ret_var ? `➔ $${c.ret_var}` : '' };
      case 'delay': return { sub: `${c.ms || '2000'} ms`, chip: '' };
      case 'teardown': return { sub: c.teardown_mode === '97_pwroff' ? 'Phase 97:PWROFF' : ':Disconnect', chip: '' };
      case 'end': return { sub: '輸出 & 簽章', chip: '' };
      default: return { sub: _summarizeBlock(it), chip: '' };
    }
  }

  function _renderExportCompactFlowHtml() {
    const pieces = [];
    BB_STATE.stack.forEach((item, idx) => {
      const meta = META_BY_KIND[item.kind] || {};
      const isGrp = item.kind === 'group';
      const ic = item.config || {};
      if (isGrp) {
        const chs = Array.isArray(ic.children) ? ic.children : [];
        if (idx > 0) {
          pieces.push('<div style="flex-basis:100%; height:0;"></div><div style="display:flex; align-items:center; color:#D97706; font-weight:900; font-size:1.05rem;">↳</div>');
        }
        const phTag = ic.phase_role === '0' ? 'Phase 0' : (ic.phase_role === '-1' ? 'Phase -1' : (['97', '97:PWROFF', '98', '99'].includes(ic.phase_role) ? `Phase ${ic.phase_role}` : '共用 Phase 1+'));
        pieces.push(`
          <div class="bb-exp-grp">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
              <div style="display:flex; align-items:center; gap:6px; font-size:0.90rem; font-weight:900; color:#92400E;">
                <span class="mono">#${idx + 1}</span>
                <span style="background:#D97706; color:#FFFFFF; padding:1px 8px; border-radius:999px; font-size:0.82rem;">📦 ${chs.length} 步 ${_esc(phTag)}</span>
                <span>${_esc(ic.title || '自訂機能群組')}</span>
              </div>
              <span style="font-size:0.82rem; color:#92400E; font-weight:700;">群組整併單一標題</span>
            </div>
            <div style="display:flex; align-items:stretch; gap:6px; flex-wrap:wrap;">
              ${chs.map((ch, ci) => {
                const cm = META_BY_KIND[ch.kind] || {};
                const det = _getExportCardDetail(ch);
                return `
                  ${ci > 0 ? '<div style="display:flex; align-items:center; color:#D97706; font-weight:900;">➔</div>' : ''}
                  <div class="bb-exp-subcard" style="border-left-color:${cm.border || '#DB2777'}; border-color:${ch.configured ? '#CBD5E1' : '#F59E0B'}; border-left-width:4px;" onclick="bbJumpQa(${idx}, ${ci})" title="${_esc(_summarizeBlock(ch) + '（點擊跳回編輯）')}">
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.80rem; font-weight:900; color:#9D174D;">
                      <span class="mono">#${idx + 1}.${ci + 1} ${_esc(_blockLabelText(cm) || ch.kind)}</span>
                      <span style="color:${ch.configured ? '#15803D' : '#B45309'};">${ch.configured ? '✓' : '待'}</span>
                    </div>
                    <div class="mono" style="font-size:0.88rem; font-weight:900; color:#0F172A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${_esc(det.sub || '—')}</div>
                    ${det.chip ? `<div><span class="mono" style="font-size:0.80rem; color:#1E40AF; font-weight:800; background:#EFF6FF; padding:1px 6px; border-radius:4px; display:inline-block;">${_esc(det.chip)}</span></div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `);
      } else {
        if (idx > 0 && BB_STATE.stack[idx - 1].kind !== 'group') {
          pieces.push('<div style="display:flex; align-items:center; color:#6366F1; font-weight:900; font-size:1.02rem;">➔</div>');
        } else if (idx > 0 && BB_STATE.stack[idx - 1].kind === 'group') {
          pieces.push('<div style="display:flex; align-items:center; color:#6366F1; font-weight:900; font-size:1.02rem;">➔</div>');
        }
        const isFixed = !!meta.fixed;
        const isRed = !!meta.exclusivePage;
        const det = _getExportCardDetail(item);
        const topColor = item.configured ? (isRed ? '#DC2626' : (meta.border || '#2563EB')) : '#D97706';
        const badgeRight = isFixed ? '<span style="background:#E2E8F0; color:#334155; padding:1px 6px; border-radius:4px; font-size:0.86rem;">固定</span>'
          : ((item.kind === 'sfis_route' && ic.use_phase0 !== false) || ic.phase_role === '0'
              ? '<span style="background:#E0E7FF; color:#3730A3; padding:1px 6px; border-radius:4px; font-size:0.86rem;">P0</span>'
              : (item.kind === 'teardown' ? '<span style="background:#FFE4E6; color:#9F1239; padding:1px 6px; border-radius:4px; font-size:0.86rem;">P97</span>'
                : (!item.configured ? '<span style="background:#FEF3C7; color:#B45309; padding:1px 6px; border-radius:4px; font-size:0.86rem;">待補</span>' : '')));
        pieces.push(`
          <div class="bb-exp-card ${!item.configured && !isFixed ? 'is-pend' : ''}" style="border-top-color:${topColor};" onclick="bbJumpQa(${idx})" title="${_esc(_summarizeBlock(item) + '（點擊跳回編輯）')}">
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.88rem; font-weight:800; color:#475569;">
              <span class="mono">#${idx + 1}</span>
              ${badgeRight}
            </div>
            <div style="text-align:center;">
              <div style="font-size:1.35rem; line-height:1.1; min-height:24px; display:flex; align-items:center; justify-content:center;">${_bbBlockIconHtml(meta, 28, false)}</div>
              <div style="font-size:0.96rem; font-weight:900; color:#0F172A; margin-top:2px;">${_esc(_blockLabelText(meta) || item.kind)}</div>
              <div class="mono" style="font-size:0.86rem; color:#475569; font-weight:700; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${_esc(det.sub)}</div>
            </div>
            <div style="text-align:center; font-size:0.88rem; font-weight:800; color:${item.configured || isFixed ? '#15803D' : '#B45309'}; border-top:1px dashed #E2E8F0; padding-top:4px;">
              ${item.configured ? '✓ 已設' : (isFixed ? '✓ 已設' : '⚠ 點擊補充')}
            </div>
          </div>
        `);
      }
    });
    return `<div class="bb-exp-flow-wrap">${pieces.join('')}</div>`;
  }

  function _renderSnakeCardsHtml(readonly = false) {
    if (readonly) return _renderExportCompactFlowHtml();
    const mkStackCard = (item, idx) => {
      const meta = META_BY_KIND[item.kind] || {};
      const isFixed = !!meta.fixed;
      const isRed = !!meta.exclusivePage;
      const isGrp = item.kind === 'group';
      const ic = item.config || {};
      const chs = isGrp && Array.isArray(ic.children) ? ic.children : [];
      const sn = _blockLabelText(meta) || item.kind;
      const fSize = sn.length >= 9 ? '0.78rem' : (sn.length >= 6 ? '0.88rem' : '1rem');
      const titleColor = isGrp ? '#92400E' : (isRed ? '#991B1B' : (meta.tier === 'advanced' ? '#3B0764' : '#0F172A'));
      const isP0 = (item.kind === 'sfis_route' && ic.use_phase0 !== false) || ic.phase_role === '0';
      const isPm1 = ic.phase_role === '-1';
      const isSameP = !isGrp && ic.phase_role === 'same';
      const badgeTag = isP0
        ? '<span class="mono" style="font-size:0.90rem; font-weight:900; padding:0 4px; border-radius:4px; background:#EDE9FE; color:#5B21B6; border:1px solid #C4B5FD;" title="Phase 0 開頭 Pretest">P0</span>'
        : (isPm1
            ? '<span class="mono" style="font-size:0.90rem; font-weight:900; padding:0 4px; border-radius:4px; background:#E2E8F0; color:#475569;" title="Phase -1 暫停略過">-1</span>'
            : (isSameP
                ? '<span class="mono" style="font-size:0.90rem; font-weight:900; padding:0 4px; border-radius:4px; background:#FEF3C7; color:#92400E;" title="沿用前一塊 Phase">同P</span>'
                : (ic.exec_mode ? `<span class="mono" style="font-size:0.90rem; font-weight:900; padding:0 3px; border-radius:4px; background:#E0E7FF; color:#3730A3;" title="自訂 ExecMode=${_esc(ic.exec_mode)}">EM</span>` : '')));
      const dragAttrs = readonly ? '' : `
        draggable="${isFixed ? 'false' : 'true'}"
        ondragstart="bbDragStartStack(event, ${idx})"
        ondragend="bbHidePop()"
        ondragover="bbCardDragOver(event, ${idx})"
        ondragleave="bbCardDragLeave(event)"
        ondrop="bbDropOnCard(event, ${idx})"
      `;
      const bottomRow = readonly
        ? (isGrp
            ? `<button type="button" style="border:1px solid #D97706; background:#FEF3C7; color:#92400E; border-radius:4px; padding:0 8px; font-size:0.86rem; font-weight:900; line-height:1.25; cursor:pointer;" title="展開群組檢視子積木" onclick="bbToggleGroupCollapse(${idx})">▼</button>`
            : `<span style="font-size:0.86rem; font-weight:900; color:${item.configured ? '#15803D' : '#B45309'};">${isFixed ? (item.configured ? '✓ 已設' : '點擊設') : (item.configured ? '✓ 已設' : '待設定')}</span>`)
        : (!isFixed ? `
            <button type="button" style="border:1px solid #CBD5E1; background:#F8FAFC; border-radius:3px; padding:0 5px; font-size:0.93rem; cursor:pointer;" title="往前" onclick="bbMoveStackIdx(${idx}, -1)">◀</button>
            ${isGrp
              ? `<button type="button" style="border:1px solid #D97706; background:#FEF3C7; color:#92400E; border-radius:4px; padding:0 6px; font-size:0.86rem; font-weight:900; line-height:1.25; cursor:pointer;" title="展開群組拖入積木" onclick="bbToggleGroupCollapse(${idx})">▼</button>`
              : `<span style="font-size:0.86rem; font-weight:900; color:${item.configured ? '#15803D' : '#B45309'};">${item.configured ? '✓' : '待'}</span>`}
            <button type="button" style="border:1px solid #CBD5E1; background:#F8FAFC; border-radius:3px; padding:0 5px; font-size:0.93rem; cursor:pointer;" title="往後" onclick="bbMoveStackIdx(${idx}, 1)">▶</button>
          ` : `<span style="font-size:0.86rem; font-weight:900; color:#475569;">${item.configured ? '✓ 已設' : '點擊設'}</span>`);

      return `
        <div class="bb-poker-card ${isRed ? 'is-red' : ''} ${meta.tier === 'advanced' ? 'is-adv' : ''} ${isFixed ? 'is-fixed' : ''} ${isGrp ? 'bb-group-collapsed-card' : ''}"
          style="cursor:pointer; border-top-color:${meta.border || '#3B82F6'};"
          data-bb-pop="${item.kind}"
          ${dragAttrs}
          onmousemove="bbShowPop(event, '${item.kind}')"
          onmouseleave="bbHidePop()"
          onclick="bbJumpQa(${idx})"
          title="${_esc(_summarizeBlock(item) + '（點擊設定）')}">
          <div style="width:100%; display:flex; justify-content:space-between; align-items:center;" onclick="event.stopPropagation();">
            <span style="display:inline-flex; align-items:center; gap:2px;"><span class="mono" style="font-weight:900; font-size:0.93rem; padding:1px 4px; border-radius:4px; background:${isGrp ? '#FDE68A' : (isRed ? '#FEE2E2' : (meta.tier === 'advanced' ? '#C4B5FD' : '#E2E8F0'))}; color:${isGrp ? '#92400E' : (isRed ? '#991B1B' : (meta.tier === 'advanced' ? '#4C1D95' : '#334155'))};">#${idx + 1}</span>${badgeTag}</span>
            ${!readonly && !isFixed
              ? `<button type="button" style="border:none; background:transparent; color:#DC2626; font-weight:900; font-size:0.88rem; cursor:pointer; padding:0 2px;" title="移除" onclick="bbRemoveStackIdx(${idx})">✕</button>`
              : `<span style="font-size:0.8rem; color:#475569; font-weight:800;">${isFixed ? '固定' : (item.configured ? '✓' : '待')}</span>`}
          </div>
          <div style="font-size:1.45rem; line-height:1.05; min-height:26px; display:flex; align-items:center; justify-content:center;">${_bbBlockIconHtml(meta, 30, false)}</div>
          <div class="bb-card-title-row">
            <span class="${BB_STATE.englishMode ? 'mono' : ''}" style="font-weight:900; font-size:${fSize}; color:${titleColor}; letter-spacing:${BB_STATE.englishMode ? '0.03em' : '0'};">${_esc(sn)}</span>
          </div>
          <div style="width:100%; display:flex; justify-content:center; align-items:center; gap:3px;" onclick="event.stopPropagation();">
            ${bottomRow}
          </div>
        </div>
      `;
    };

    const mkExpandedGroupBox = (grp, gIdx) => {
      const gc = grp.config || {};
      const chs = Array.isArray(gc.children) ? gc.children : [];
      const childOptions = BUILDER_CATALOG.filter(b => !_GROUP_FORBIDDEN.has(b.kind));
      const innerHtml = chs.map((ch, cIdx) => {
        const cm = META_BY_KIND[ch.kind] || {};
        const cRed = !!cm.exclusivePage;
        const cSn = _blockLabelText(cm) || ch.kind;
        const cfSize = cSn.length >= 6 ? '0.88rem' : '1rem';
        const cTitleColor = cRed ? '#991B1B' : (cm.tier === 'advanced' ? '#3B0764' : '#0F172A');
        const cDrag = readonly ? '' : `
          draggable="true"
          ondragstart="bbDragStartGroupChild(event, ${gIdx}, ${cIdx})"
          ondragend="bbHidePop()"
          ondragover="event.preventDefault(); event.stopPropagation(); this.classList.add('drag-over-card');"
          ondragleave="this.classList.remove('drag-over-card');"
          ondrop="bbDropInGroup(event, ${gIdx}, ${cIdx})"
        `;
        return `
          ${readonly
            ? (cIdx > 0 ? '<div class="bb-drop-slot-v" style="pointer-events:none;">➔</div>' : '')
            : `<div class="bb-drop-slot-v"
                ondragover="event.preventDefault(); event.stopPropagation(); this.classList.add('drag-over');"
                ondragleave="this.classList.remove('drag-over');"
                ondrop="bbDropInGroup(event, ${gIdx}, ${cIdx})">${cIdx === 0 ? '▸' : '➔'}</div>`}
          <div class="bb-poker-card ${cRed ? 'is-red' : ''} ${cm.tier === 'advanced' ? 'is-adv' : ''}"
            style="cursor:pointer; border-top-color:${cm.border || '#D97706'};"
            data-bb-pop="${ch.kind}"
            ${cDrag}
            onmousemove="bbShowPop(event, '${ch.kind}')"
            onmouseleave="bbHidePop()"
            onclick="bbJumpQa(${gIdx}, ${cIdx})"
            title="${_esc(_summarizeBlock(ch) + '（點擊設定）')}">
            <div style="width:100%; display:flex; justify-content:space-between; align-items:center;" onclick="event.stopPropagation();">
              <span class="mono" style="font-weight:900; font-size:0.8rem; padding:1px 4px; border-radius:4px; background:${cm.tier === 'advanced' ? '#C4B5FD' : '#FEF3C7'}; color:${cm.tier === 'advanced' ? '#4C1D95' : '#92400E'};">#${gIdx + 1}.${cIdx + 1}</span>
              ${!readonly
                ? `<button type="button" style="border:none; background:transparent; color:#DC2626; font-weight:900; font-size:0.88rem; cursor:pointer; padding:0 2px;" title="從群組移除" onclick="bbGroupRemoveChild(${gIdx}, ${cIdx})">✕</button>`
                : `<span style="font-size:0.93rem; font-weight:900; color:${ch.configured ? '#15803D' : '#B45309'};">${ch.configured ? '✓' : '待'}</span>`}
            </div>
            <div style="font-size:1.45rem; line-height:1.05; min-height:26px; display:flex; align-items:center; justify-content:center;">${_bbBlockIconHtml(cm, 28, false)}</div>
            <div class="bb-card-title-row">
              <span class="${BB_STATE.englishMode ? 'mono' : ''}" style="font-weight:900; font-size:${cfSize}; color:${cTitleColor}; letter-spacing:${BB_STATE.englishMode ? '0.03em' : '0'};">${_esc(cSn)}</span>
            </div>
            <div style="width:100%; display:flex; justify-content:center; align-items:center; gap:3px;" onclick="event.stopPropagation();">
              ${!readonly ? `
                <button type="button" style="border:1px solid #CBD5E1; background:#F8FAFC; border-radius:3px; padding:0 5px; font-size:0.93rem; cursor:pointer;" title="往前" onclick="bbGroupMoveChild(${gIdx}, ${cIdx}, -1)">◀</button>
                <span style="font-size:0.93rem; font-weight:900; color:${ch.configured ? '#15803D' : '#B45309'};">${ch.configured ? '✓' : '待'}</span>
                <button type="button" style="border:1px solid #CBD5E1; background:#F8FAFC; border-radius:3px; padding:0 5px; font-size:0.93rem; cursor:pointer;" title="往後" onclick="bbGroupMoveChild(${gIdx}, ${cIdx}, 1)">▶</button>
              ` : `<span style="font-size:0.93rem; font-weight:800; color:#475569;">${ch.configured ? '✓ 已設' : '點擊設'}</span>`}
            </div>
          </div>
        `;
      }).join('');

      const grpBoxDrag = readonly ? '' : `
        draggable="true"
        ondragstart="bbDragStartStack(event, ${gIdx})"
        ondragover="event.preventDefault(); event.stopPropagation(); this.classList.add('drag-over-card');"
        ondragleave="this.classList.remove('drag-over-card');"
        ondrop="bbDropInGroup(event, ${gIdx}, -1)"
      `;

      return `
        <div class="bb-group-box" ${grpBoxDrag}>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;" onclick="event.stopPropagation();">
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <span class="mono" style="background:#D97706; color:#FFFFFF; font-weight:900; font-size:0.93rem; padding:2px 7px; border-radius:999px;">#${gIdx + 1} 📦 群組 (${chs.length}塊共用 1 Phase)</span>
              ${gc.phase_role === '0' ? '<span class="mono" style="background:#EDE9FE; color:#5B21B6; border:1px solid #C4B5FD; font-weight:900; font-size:0.93rem; padding:1px 7px; border-radius:999px;">Phase 0</span>' : (gc.phase_role === '-1' ? '<span class="mono" style="background:#E2E8F0; color:#475569; font-weight:900; font-size:0.93rem; padding:1px 7px; border-radius:999px;">Phase -1 略過</span>' : (['97','97:PWROFF','98','99'].includes(gc.phase_role) ? `<span class="mono" style="background:#FFE4E6; color:#9F1239; font-weight:900; font-size:0.93rem; padding:1px 7px; border-radius:999px;">Phase ${_esc(gc.phase_role)}</span>` : ''))}
              ${readonly
                ? `<span style="font-size:0.93rem; font-weight:800; color:#78350F;">${_esc(gc.title || '自訂機能群組')}</span>`
                : `<input value="${_esc(gc.title || '自訂機能群組')}" placeholder="群組共同 Title" oninput="bbGroupSetField(${gIdx},'title',this.value)" style="padding:3px 8px; border:1px solid #F59E0B; border-radius:6px; font-size:0.8rem; font-weight:800; color:#78350F; background:#FFFFFF; width:170px;">`}
            </div>
            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
              ${!readonly ? `
                <select onchange="if(this.value){ bbGroupAddChild(${gIdx}, this.value); this.value=''; }" style="padding:3px 7px; border:1px solid #D97706; border-radius:5px; font-size:0.93rem; font-weight:800; background:#FFFFFF; color:#92400E; cursor:pointer;">
                  <option value="">＋ 加入子積木</option>
                  ${childOptions.map(b => `<option value="${b.kind}">${b.icon} ${_esc(b.shortName)}</option>`).join('')}
                </select>
              ` : ''}
              <button type="button" style="border:1px solid #D97706; background:#FEF3C7; color:#92400E; border-radius:5px; padding:2px 8px; font-size:0.93rem; font-weight:800; cursor:pointer;" onclick="bbToggleGroupCollapse(${gIdx})" title="收合群組">${readonly ? '▲' : '▲ 收合'}</button>
              ${!readonly ? `
                <button type="button" style="border:1px solid #CBD5E1; background:#FFFFFF; border-radius:4px; padding:2px 6px; font-size:0.93rem; cursor:pointer;" title="群組往前" onclick="bbMoveStackIdx(${gIdx}, -1)">◀</button>
                <button type="button" style="border:1px solid #CBD5E1; background:#FFFFFF; border-radius:4px; padding:2px 6px; font-size:0.93rem; cursor:pointer;" title="群組往後" onclick="bbMoveStackIdx(${gIdx}, 1)">▶</button>
                <button type="button" style="border:1px solid #FCA5A5; background:#FFFFFF; color:#DC2626; border-radius:4px; padding:2px 7px; font-size:0.93rem; font-weight:900; cursor:pointer;" title="移除群組" onclick="bbRemoveStackIdx(${gIdx})">✕</button>
              ` : ''}
            </div>
          </div>
          <div class="bb-group-inner-track">
            ${chs.length ? innerHtml : `<span style="font-size:0.8rem; font-weight:700; color:#92400E; padding:8px;">${readonly ? '此群組尚無子積木' : '將左側「指令 / 等待 / 儀器 / 治具 / 比對」拖進此黃框，或點右上角「＋ 加入子積木」'}</span>`}
            ${!readonly ? `
              <div class="bb-drop-slot-v" style="width:auto; min-width:58px; padding:0 8px; font-size:0.93rem; border-color:#F59E0B; background:rgba(255,255,255,0.6);"
                ondragover="event.preventDefault(); event.stopPropagation(); this.classList.add('drag-over');"
                ondragleave="this.classList.remove('drag-over');"
                ondrop="bbDropInGroup(event, ${gIdx}, ${chs.length})">➔ +拖入</div>
            ` : ''}
          </div>
        </div>
      `;
    };

    const paneEl = document.getElementById('bbRightPane');
    const hostEl = document.getElementById('createBlockBuilderRoot');
    const appScale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-scale')) || 1;
    const defaultLeftW = Math.round(268 * appScale) + 54;
    const activeLeftW = BB_STATE.userResizedSplit ? Number(BB_STATE.splitLeftPx || defaultLeftW) : defaultLeftW;
    let availW = 680;
    if (readonly) {
      availW = Math.max(460, (hostEl ? hostEl.clientWidth : (window.innerWidth || 1200) - 80) - 60);
    } else {
      availW = BB_STATE.fullscreen
        ? Math.max(420, (window.innerWidth || 1200) - activeLeftW - 95)
        : Math.max(420, (paneEl ? paneEl.clientWidth : ((window.innerWidth || 1200) - activeLeftW - 130)));
    }
    const slotStep = Math.round(112 * appScale);
    const cols = Math.max(2, Math.min(readonly ? 9 : 7, Math.floor((availW - 18) / slotStep)));
    const gridTemplate = Array.from({ length: cols * 2 - 1 }, (_, k) => (k % 2 === 0 ? 'calc(88px * var(--app-scale, 1))' : 'calc(20px * var(--app-scale, 1))')).join(' ');

    const segments = [];
    let curRun = [];
    BB_STATE.stack.forEach((it, idx) => {
      if (it.kind === 'group' && !(it.config && it.config.collapsed)) {
        if (curRun.length) {
          segments.push({ type: 'snake', entries: curRun });
          curRun = [];
        }
        segments.push({ type: 'expanded_group', item: it, absIdx: idx });
      } else {
        curRun.push({ item: it, absIdx: idx });
      }
    });
    if (curRun.length) segments.push({ type: 'snake', entries: curRun });

    const renderSnakeSegment = (entries, hasNextSeg, nextSegStartIdx) => {
      const rows = [];
      for (let i = 0; i < entries.length; i += cols) {
        rows.push({ items: entries.slice(i, i + cols) });
      }
      return rows.map((rowObj, rIdx) => {
        const isRtl = (rIdx % 2 === 1);
        const cells = [];
        rowObj.items.forEach((ent, k) => {
          const gridCol = isRtl ? ((cols - 1 - k) * 2 + 1) : (k * 2 + 1);
          cells.push(`<div style="grid-column:${gridCol}; grid-row:1;">${mkStackCard(ent.item, ent.absIdx)}</div>`);
          if (k < rowObj.items.length - 1) {
            const arrowCol = isRtl ? ((cols - 1 - k) * 2) : (k * 2 + 2);
            const nextIdx = ent.absIdx + 1;
            const slotDrop = readonly ? '' : `
              ondragover="event.preventDefault(); this.classList.add('drag-over');"
              ondragleave="this.classList.remove('drag-over');"
              ondrop="bbDropAtSlot(event, ${nextIdx})"
            `;
            cells.push(`<div class="bb-drop-slot-v" style="grid-column:${arrowCol}; grid-row:1;" ${slotDrop}>${isRtl ? '⬅' : '➔'}</div>`);
          }
        });
        const hasNextRow = (rIdx < rows.length - 1) || hasNextSeg;
        const turnCol = isRtl ? 1 : (cols * 2 - 1);
        const lastEnt = rowObj.items[rowObj.items.length - 1];
        const turnSlotIdx = (rIdx < rows.length - 1) ? (lastEnt.absIdx + 1) : nextSegStartIdx;
        const turnDrop = readonly ? '' : `
          ondragover="event.preventDefault(); this.classList.add('drag-over');"
          ondragleave="this.classList.remove('drag-over');"
          ondrop="bbDropAtSlot(event, ${turnSlotIdx})"
        `;
        return `
          <div class="bb-snake-grid-row" style="grid-template-columns:${gridTemplate};">${cells.join('')}</div>
          ${hasNextRow ? `
            <div class="bb-snake-grid-row" style="grid-template-columns:${gridTemplate};">
              <div class="bb-drop-slot-turn" style="grid-column:${turnCol};" ${turnDrop}>⬇</div>
            </div>
          ` : ''}
        `;
      }).join('');
    };

    return `
      <div class="bb-snake-wrap" style="width:100%;">
        ${segments.map((seg, sIdx) => {
          const hasNextSeg = (sIdx < segments.length - 1);
          const nextSegStartIdx = hasNextSeg
            ? (segments[sIdx + 1].type === 'snake' ? segments[sIdx + 1].entries[0].absIdx : segments[sIdx + 1].absIdx)
            : BB_STATE.stack.length;
          if (seg.type === 'snake') {
            return renderSnakeSegment(seg.entries, hasNextSeg, nextSegStartIdx);
          }
          const grpTurnDrop = readonly ? '' : `
            ondragover="event.preventDefault(); this.classList.add('drag-over');"
            ondragleave="this.classList.remove('drag-over');"
            ondrop="bbDropAtSlot(event, ${nextSegStartIdx})"
          `;
          return `
            ${mkExpandedGroupBox(seg.item, seg.absIdx)}
            ${hasNextSeg ? `<div class="bb-drop-slot-turn" style="margin:0 auto;" ${grpTurnDrop}>⬇</div>` : ''}
          `;
        }).join('')}
      </div>
    `;
  }

  function _renderStackView() {
    const commonCards = BUILDER_CATALOG.filter(b => b.tier === 'common');
    const advCards = BUILDER_CATALOG.filter(b => b.tier === 'advanced');

    // 單語系乾淨直立卡片：中央大 Icon ＋ 下方唯一標籤（依上方英文短碼切換顯示中文或 2~4 碼英文，完全與字體連動）
    const mkPaletteCard = (b) => {
      const sn = _blockLabelText(b) || String(b.shortName || b.kind);
      const fSize = sn.length >= 9 ? '0.78rem' : (sn.length >= 6 ? '0.88rem' : '1rem');
      const isAdv = (b.tier === 'advanced');
      const titleColor = b.exclusivePage ? '#991B1B' : (isAdv ? '#3B0764' : '#0F172A');
      return `
        <div class="bb-poker-card palette-card ${b.exclusivePage ? 'is-red' : ''} ${isAdv ? 'is-adv' : ''}"
          style="border-top-color:${b.border || '#3B82F6'};"
          data-bb-pop="${b.kind}"
          draggable="true"
          ondragstart="bbDragStartPalette(event, '${b.kind}')"
          ondragend="bbHidePop()"
          onmousemove="bbShowPop(event, '${b.kind}')"
          onmouseleave="bbHidePop()">
          ${isAdv ? '<span class="bb-adv-corner">ADV</span>' : ''}
          <div style="font-size:1.45rem; line-height:1.05; margin-top:${isAdv ? '6px' : '2px'}; min-height:26px; display:flex; align-items:center; justify-content:center;">${_bbBlockIconHtml(b, 30, false)}</div>
          <div class="bb-card-title-row">
            <span class="${BB_STATE.englishMode ? 'mono' : ''}" style="font-weight:900; font-size:${fSize}; color:${titleColor}; letter-spacing:${BB_STATE.englishMode ? '0.03em' : '0'};">${_esc(sn)}</span>
          </div>
          <button type="button" class="bb-poker-plus" title="加入 ${_esc(sn)}" onclick="event.stopPropagation(); bbAddBlock('${b.kind}');">+</button>
        </div>
      `;
    };

    const stackHtml = _renderSnakeCardsHtml(false);
    const appScaleCur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--app-scale')) || 1;
    const computedLeftW = BB_STATE.userResizedSplit ? Number(BB_STATE.splitLeftPx || 320) : (Math.round(268 * appScaleCur) + 54);
    const activeTab = (BB_STATE.paletteTab === 'advanced' || BB_STATE.showAdvanced) ? 'advanced' : 'common';

    return `
      ${BB_STATE.fullscreen ? `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; background:#FFFFFF; border:1px solid #CBD5E1; border-radius:9px; padding:8px 14px;">
          <div style="font-weight:900; font-size:1rem; color:#0F172A;">🌱 產生首次範本 🃏 積木拖曳編排</div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">${_buildTopActionButtonsHtml()}</div>
        </div>
      ` : ''}

      <div id="bbSplitContainer" class="bb-split-container">
        <!-- 左欄：可用積木庫（預設 3 欄寬 ＋ 書籤切換：常用 ｜ 進階） -->
        <div id="bbLeftPane" class="bb-left-pane" style="width:${computedLeftW}px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
            <div class="bb-pal-tabs">
              <button type="button" class="bb-pal-tab ${activeTab === 'common' ? 'active' : ''}" onclick="bbSetPaletteTab('common')">🧱 常用 (${commonCards.length})</button>
              <button type="button" class="bb-pal-tab adv ${activeTab === 'advanced' ? 'active' : ''}" onclick="bbSetPaletteTab('advanced')">🔮 進階 (${advCards.length})</button>
            </div>
            <label style="display:inline-flex; align-items:center; gap:4px; cursor:pointer; font-size:0.88rem; font-weight:800; color:${BB_STATE.englishMode ? '#1D4ED8' : '#334155'}; background:${BB_STATE.englishMode ? '#DBEAFE' : '#F1F5F9'}; border:1px solid ${BB_STATE.englishMode ? '#60A5FA' : '#CBD5E1'}; padding:3px 8px; border-radius:999px;" title="切換所有積木僅顯示 2~4 碼英文短碼或純中文">
              <input type="checkbox" ${BB_STATE.englishMode ? 'checked' : ''} onchange="bbToggleEnglishMode(this.checked)" style="cursor:pointer;">
              <span>🔤 英文短碼</span>
            </label>
          </div>
          ${activeTab === 'common' ? `
            <div class="bb-poker-grid">
              ${commonCards.map(mkPaletteCard).join('')}
            </div>
          ` : `
            <div class="bb-adv-zone">
              <div class="bb-adv-zone-hdr">
                <span style="font-size:0.92rem; font-weight:900; color:#5B21B6;">🔮 進階專用積木區</span>
                <span style="font-size:0.88rem; font-weight:800; background:#7C3AED; color:#FFFFFF; padding:1px 8px; border-radius:999px;">進階專用</span>
              </div>
              <div class="bb-poker-grid">
                ${advCards.map(mkPaletteCard).join('')}
              </div>
            </div>
          `}
        </div>

        <!-- 中間可左右拖曳調寬之分割桿 -->
        <div id="bbSplitter" class="bb-splitter" title="按住左右拖曳調整兩欄寬度" onmousedown="bbStartSplitDrag(event)">
          <div class="bb-splitter-bar"></div>
        </div>

        <!-- 右欄：等大直立積木流程序列 -->
        <div id="bbRightPane" class="bb-right-pane"
          ondragover="event.preventDefault();"
          ondrop="if(!event.target.classList.contains('bb-drop-slot-v') && !event.target.classList.contains('bb-drop-slot-turn')){ if(BB_STATE.dragSrcType==='palette' && BB_STATE.dragKind){ bbAddBlock(BB_STATE.dragKind); BB_STATE.dragSrcType=null; } else if(BB_STATE.dragSrcType==='group_child'){ const td=BB_STATE.stack.findIndex(b=>b.kind==='teardown'); bbDropAtSlot(event, td>=1?td:BB_STATE.stack.length-1); } }">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <span style="font-weight:900; font-size:0.98rem; color:#581C87;">🧱 已排定執行序列（共 ${BB_STATE.stack.length} 張）</span>
                <button type="button" class="btn" data-pop-tip="清空目前編排，恢復標準完整流程（開始 ➔ 條碼 ➔ chkRoute ➔ 指令 ➔ 清理 ➔ 結束）" style="padding:4px 12px; font-size:0.92rem; font-weight:800; background:#F8FAFC; border:1.5px solid #CBD5E1; color:#475569;" onclick="bbResetDefaultStack()">🔄 恢復預設</button>
              </div>
              <span style="font-size:0.9rem; color:#64748B;">直接拖卡片到任意積木上方或箭頭處即可調換順序</span>
            </div>
            ${BB_STATE.autoSortMsg ? `<div style="background:#EEF2FF; border:1px solid #A5B4FC; color:#1E1B4B; font-size:0.88rem; font-weight:700; padding:6px 10px; border-radius:7px; margin-bottom:8px;">${_esc(BB_STATE.autoSortMsg)}</div>` : ''}
            <div class="bb-poker-track">
              ${stackHtml}
            </div>
            <div id="bbInspectorHelpBar" class="bb-inspector-bar">${_bbDefaultInspectorHtml()}</div>
          </div>
          <div style="margin-top:14px; display:flex; justify-content:flex-end;">
            <button type="button" class="btn btn-primary-green" style="padding:9px 20px; font-size:0.98rem; font-weight:900;" onclick="bbStartQa(0)">
              🚀 排好了，開始逐塊設定 ▶
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function _renderPostDelayBar(item, idx) {
    if (['start', 'end', 'isn', 'delay', 'tbd_stub', 'multi_sku'].includes(item.kind)) return '';
    const c = item.config || {};
    const enabled = !!c.post_delay_enabled;
    const secStr = (c.post_delay_sec !== undefined && c.post_delay_sec !== '') ? String(c.post_delay_sec) : '0.5';
    const secNum = Number(secStr);
    const msOut = Math.max(1, Math.round((Number.isFinite(secNum) && secNum > 0 ? secNum : 0.5) * 1000));
    return `
      <div style="margin-top:12px; background:${enabled ? '#F0FDF4' : '#F8FAFC'}; border:1.5px solid ${enabled ? '#4ADE80' : '#CBD5E1'}; border-radius:8px; padding:9px 13px; display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <label style="display:inline-flex; align-items:center; gap:7px; cursor:pointer; font-weight:800; font-size:1rem; color:${enabled ? '#14532D' : '#334155'}; user-select:none;">
          <input type="checkbox" ${enabled ? 'checked' : ''} onchange="bbUpdateField(${idx},'post_delay_enabled',this.checked,true)" style="width:17px; height:17px; accent-color:#16A34A; cursor:pointer;">
          <span>⏳ 此積木運作完自動延遲等待</span>
        </label>
        <div style="display:inline-flex; align-items:center; gap:6px;">
          <input type="number" step="0.1" min="0.1" value="${_esc(secStr)}" ${enabled ? '' : 'disabled'} oninput="bbUpdateField(${idx},'post_delay_sec',this.value,false)" class="mono" style="width:82px; padding:4px 8px; border:1px solid #94A3B8; border-radius:5px; font-weight:800; background:${enabled ? '#FFFFFF' : '#E2E8F0'};">
          <span style="font-weight:700; font-size:1rem;">秒</span>
        </div>
        <span id="bbPostDelayPreview" class="mono" style="font-size:0.96rem; font-weight:700; color:${enabled ? '#15803D' : '#64748B'};">
          ${enabled ? `➔ 下一列自動寫入 :Delay,"${msOut}"` : '（未勾選，不加延遲列）'}
        </span>
      </div>
    `;
  }

  function _bbStepBox(stepLabel, titleHtml, bodyHtml, opts = {}) {
    const cls = opts.tinted ? 'bb-chk-step-card is-tinted' : 'bb-chk-step-card';
    const rightPart = opts.rightHtml
      ? opts.rightHtml
      : (opts.subtitle ? `<span style="font-size:0.88rem; color:#475569; font-weight:700;">${opts.subtitle}</span>` : '');
    return `
      <div class="${cls}">
        <div class="bb-chk-step-hdr">
          <span class="bb-chk-step-title">${stepLabel ? `<span class="bb-chk-step-num">${_esc(stepLabel)}</span>` : ''}<span>${titleHtml}</span></span>
          ${rightPart}
        </div>
        <div class="bb-chk-step-body">${bodyHtml}</div>
      </div>
    `;
  }

  function _buildRfModelHeroHtml(idx, c, selectedName) {
    const isMt8870 = /mt8870/i.test(selectedName);
    const isIqFlex = /iqflex/i.test(selectedName);
    const frontSrc = isMt8870 ? '/images/MT8870A.png' : (isIqFlex ? '/images/IQFlex-A.png' : '/images/InstIQApiA.png');
    const modelDisplay = isMt8870
      ? 'Anritsu MT8870A 無線綜合測試儀'
      : (isIqFlex ? 'LitePoint IQflex（2.4GHz Wi-Fi / BT 測試儀）' : `LitePoint IQxel-MW / XelM8 系列（${selectedName}）`);
    const capBadges = isMt8870
      ? ['✓ Wi-Fi 2.4G / 5G', '✓ 藍牙 BT / BLE', '✓ LTE Cellular']
      : (isIqFlex ? ['✓ Wi-Fi 2.4G', '✓ 藍牙 BT / BLE', '✕ 不測 5G / 11ah'] : ['✓ Wi-Fi 2.4G / 5G', '✓ 藍牙 BT / BLE', '✓ 11ah / Route A·B 雙槽']);
    const isIqFamily = !isMt8870 && !isIqFlex;
    return `
      <div style="background:linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%); border:1.5px solid #93C5FD; border-radius:10px; padding:10px 14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap; flex:1; min-width:260px;">
          <div style="background:#FFFFFF; border:1.5px solid #BFDBFE; border-radius:10px; padding:10px 14px; width:min(430px, 100%); flex-shrink:0; text-align:center;">
            <img src="${frontSrc}" alt="${_esc(selectedName)}" style="width:100%; height:205px; object-fit:contain; display:block;">
            <div style="font-size:0.86rem; font-weight:800; color:#475569; margin-top:6px;">目前使用接孔：<b style="color:#D97706;">${_esc(c.rf_port || (isIqFlex ? 'RF1' : (isMt8870 ? 'TRX1 Port1' : 'RF1A')))}</b></div>
          </div>
          <div style="display:flex; flex-direction:column; gap:5px;">
            <div style="font-weight:900; font-size:1.05rem; color:#0F172A;">${_esc(modelDisplay)}</div>
            <div style="display:flex; gap:5px; flex-wrap:wrap;">
              ${capBadges.map(b => `<span style="font-size:0.78rem; font-weight:800; padding:2px 8px; border-radius:999px; background:${b.startsWith('✕') ? '#F1F5F9' : '#DCFCE7'}; color:${b.startsWith('✕') ? '#64748B' : '#166534'}; border:1px solid ${b.startsWith('✕') ? '#CBD5E1' : '#86EFAC'};">${b}</span>`).join('')}
            </div>
            ${isIqFamily ? `
              <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap; margin-top:2px;">
                <span style="font-size:0.8rem; font-weight:800; color:#475569;">快速切槽/別名：</span>
                ${[['XelM8-A', 'Route A (XelM8-A)'], ['XelM8-B', 'Route B (XelM8-B)'], ['InstIQApiA', '通用預設 (InstIQApiA)']].map(([nm, lbl]) => `
                  <button type="button" class="bb-hmi-btn ${selectedName === nm ? 'active' : ''}" style="padding:2px 8px; font-size:0.76rem;" onclick="bbSelectBuilderInst(${idx},'${nm}')">${lbl}</button>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
        <button type="button" class="bb-hmi-btn" style="padding:7px 13px; background:#FFFFFF; border-color:#3B82F6; color:#1D4ED8; white-space:nowrap;" onclick="bbRfSetTab(${idx},'wiring')">🔌 查看實機大圖與接線設定 ▶</button>
      </div>
    `;
  }

  function _buildRfWiringStageHtml(idx, c, selectedName, rfEng, rfPortText, opts = {}) {
    const isMt8870 = /mt8870/i.test(selectedName);
    const isIqFlex = /iqflex/i.test(selectedName);
    const isTabMode = (opts.layoutMode === 'tab');
    const dir = (String(c.rf_wiring_dir || c.rf_quick_mode || 'tx').toLowerCase() === 'rx') ? 'rx' : 'tx';
    const isZoom = isTabMode || !!c.rf_wiring_zoom;
    const ctrlLineText = (rfEng === 'mt7682_xelm8') ? 'DutMT7682 COM 控板線' : 'LAN@wl / UART 控板線';
    const activePort = c.rf_port || (isMt8870 ? 'TRX1 Port1' : (isIqFlex ? 'RF1' : (/xelm8-b/i.test(selectedName) ? 'RF2A' : 'RF1A')));
    const sz = isZoom ? '28px' : '19px';
    const maxW = isTabMode ? '485px' : (isZoom ? '400px' : '265px');
    const hpBtn = (pNm, lbl, lx, ty, antN, tip) => {
      const on = (activePort === pNm || (pNm.includes('TRX') && activePort.includes(pNm.slice(0, 4))));
      return `<button type="button" class="bb-rf-port-hotspot" title="${_esc(tip)}" onclick="bbRfSelectPort(${idx},'${pNm}','${antN}')" style="left:${lx};top:${ty};width:${sz};height:${sz};background:${on ? '#D97706' : 'rgba(100,116,139,0.82)'};color:#FFFFFF;font-size:${isZoom ? '10px' : '9px'};box-shadow:0 0 0 2px ${on ? '#B45309' : '#475569'};">${lbl}</button>`;
    };
    const lanDot = (lx, ty, tip) => `<span title="${_esc(tip)}" style="position:absolute;left:${lx};top:${ty};transform:translate(-50%,-50%);width:${isZoom ? '25px' : '19px'};height:${isZoom ? '25px' : '19px'};border-radius:999px;background:rgba(37,99,235,0.92);color:#FFFFFF;font-size:${isZoom ? '11px' : '10px'};font-weight:900;display:flex;align-items:center;justify-content:center;border:2px solid #FFFFFF;box-shadow:0 0 0 2px #2563EB;cursor:help;">①</span>`;

    const frontSpec = isMt8870
      ? { hdr: '▶ MT8870A 前面板：點選 TRX1 / TRX2 接孔', src: '/images/MT8870A.png', pins: lanDot('7.5%', '68%', '① 左下角 Ethernet RJ45 孔') + hpBtn('TRX1 Port1', '②T1', '18%', '76%', '1', '點選 TRX1 Port1') + hpBtn('TRX2 Port1', 'T2', '39%', '76%', '2', '點選 TRX2 Port1'), backSrc: '', backLan: null }
      : isIqFlex
        ? { hdr: '▶ IQflex 前面板：點選 RF1 / RF2 接孔', src: '/images/IQFlex-A.png', pins: hpBtn('RF1', 'RF1', '16.2%', '65.5%', '1', 'RF1 (Chain 1)') + hpBtn('RF2', 'RF2', '27.0%', '65.5%', '2', 'RF2 (Chain 2)'), backSrc: '/images/IQFlex_Back.png', backLan: ['33.8%', '58%', '① 後面板 Ethernet LAN 孔'] }
        : { hdr: '▶ IQxel-MW 前面板：直接點擊 RF Port（連動 Chain）', src: '/images/InstIQApiA.png', pins: [['RF1A', '1A', '33.6%', '1'], ['RF2A', '2A', '46.2%', '2'], ['RF3A', '3A', '59.1%', '3'], ['RF4A', '4A', '72.0%', '4']].map(([p, lb, lx, a]) => hpBtn(p, lb, lx, '47.5%', a, `點選前面板 ${p} (Chain=${a})`)).join(''), backSrc: '/images/IQxelM_Back.png', backLan: ['42.2%', '53.5%', '① 後面板 Ethernet LAN 孔 (192.168.100.254)'] };

    // 方案 A：動態多天線 SVG 實機接線圖（依 1~8 根天線數即時繪製 SMA 同軸線與自動判斷 Switch 分路）
    const maxStepAnt = Math.max(1, ...[].concat(c.tx_tests || [], c.rx_tests || []).map(r => Number(r.antenna) || 1));
    const antCount = Math.min(8, Math.max(1, Number(c.rf_wiring_ants || c.rf_wiz_wifi_ants || maxStepAnt || 1)));
    const directPorts = (isMt8870 || isIqFlex) ? 2 : 4;
    const needSwitch = (antCount > directPorts);
    const cableCols = ['#EA580C', '#2563EB', '#059669', '#7C3AED', '#DC2626', '#0891B2', '#CA8A04', '#DB2777'];
    const portLabels = isMt8870 ? ['T1', 'T2'] : (isIqFlex ? ['RF1', 'RF2'] : ['1A', '2A', '3A', '4A']);
    const svgH = Math.max(255, 108 + antCount * 30);
    const swX = 485;
    const dutX = needSwitch ? 688 : 570;

    let svgPorts = '';
    let svgCables = '';
    let svgDutAnts = '';
    const shownPorts = Math.min(antCount, directPorts);
    for (let i = 0; i < directPorts; i++) {
      const py = 72 + i * 32;
      const on = (i < shownPorts);
      const col = on ? cableCols[i] : '#94A3B8';
      svgPorts += `
        <circle cx="424" cy="${py}" r="11.5" fill="${col}" stroke="#FFFFFF" stroke-width="2"/>
        <text x="424" y="${py + 4}" text-anchor="middle" fill="#FFFFFF" font-size="9.5" font-weight="900">${_esc(portLabels[i] || (i + 1))}</text>
      `;
    }
    for (let i = 0; i < antCount; i++) {
      const col = cableCols[i % cableCols.length];
      const startY = 72 + (i % directPorts) * 32;
      const antY = 58 + i * ((svgH - 96) / Math.max(antCount - 1, 1));
      const endX = dutX + 20;
      if (!needSwitch) {
        svgCables += `
          <path d="M 436 ${startY} C 495 ${startY}, 512 ${antY}, ${endX} ${antY}" fill="none" stroke="${col}" stroke-width="3.2"/>
          <path d="M 436 ${startY} C 495 ${startY}, 512 ${antY}, ${endX} ${antY}" fill="none" stroke="#FFFBEB" stroke-width="1.5" class="bb-svg-flow-line"/>
          <rect x="480" y="${(startY + antY) / 2 - 9}" width="46" height="16" rx="4" fill="#FFFFFF" stroke="${col}" stroke-width="1"/>
          <text x="503" y="${(startY + antY) / 2 + 3}" text-anchor="middle" fill="${col}" font-size="9.5" font-weight="900">SMA ${i + 1}</text>
        `;
      } else {
        const swOutY = 96 + i * ((Math.max(150, antCount * 24) - 56) / Math.max(antCount - 1, 1));
        if (i < directPorts) {
          svgCables += `<path d="M 436 ${startY} L ${swX} ${startY}" fill="none" stroke="${col}" stroke-width="2.6"/>`;
        }
        svgCables += `
          <path d="M ${swX + 125} ${swOutY} C ${swX + 158} ${swOutY}, ${dutX - 18} ${antY}, ${endX} ${antY}" fill="none" stroke="${col}" stroke-width="2.4"/>
          <path d="M ${swX + 125} ${swOutY} C ${swX + 158} ${swOutY}, ${dutX - 18} ${antY}, ${endX} ${antY}" fill="none" stroke="#FFFBEB" stroke-width="1.2" class="bb-svg-flow-line"/>
        `;
      }
      svgDutAnts += `
        <circle cx="${endX}" cy="${antY}" r="7" fill="${col}" stroke="#FFFFFF" stroke-width="1.5"/>
        <text x="${endX + 12}" y="${antY + 4}" fill="#065F46" font-size="11" font-weight="900">Ant ${i + 1} (${dir === 'tx' ? 'TX→' : '←RX'})</text>
      `;
    }
    const svgSwitchBox = needSwitch ? `
      <rect x="${swX}" y="46" width="125" height="${Math.max(155, antCount * 24 + 28)}" rx="10" fill="#EFF6FF" stroke="#3B82F6" stroke-width="2"/>
      <text x="${swX + 62}" y="68" text-anchor="middle" fill="#1E40AF" font-size="11" font-weight="900">RF Switch 分路箱</text>
      <text x="${swX + 62}" y="84" text-anchor="middle" fill="#475569" font-size="9.5" font-weight="800">(OSP120 擴充 1→${antCount})</text>
    ` : '';
    const instIp = isMt8870 ? '192.168.2.1' : '192.168.100.254';
    const dynamicWiringSvgHtml = `
      <div style="background:#FFFFFF; border:1.5px solid #BFDBFE; border-radius:9px; padding:10px; overflow-x:auto;">
        <svg viewBox="0 0 920 ${svgH + 46}" width="100%" style="min-width:680px; max-height:390px; display:block;">
          <rect x="14" y="55" width="122" height="115" rx="10" fill="#FFFFFF" stroke="#64748B" stroke-width="2"/>
          <image href="/images/PC.png" x="47" y="63" width="56" height="48" preserveAspectRatio="xMidYMid meet"/>
          <text x="75" y="130" text-anchor="middle" font-size="13" font-weight="900" fill="#0F172A">PC 控制電腦</text>
          <text x="75" y="148" text-anchor="middle" font-size="10.5" fill="#475569">Centimani 主控</text>

          <line x1="136" y1="112" x2="212" y2="112" stroke="#2563EB" stroke-width="3.5"/>
          <text x="174" y="102" text-anchor="middle" font-size="10.5" font-weight="900" fill="#1D4ED8">① LAN 控儀線</text>
          <text x="174" y="129" text-anchor="middle" font-size="9.5" fill="#475569">${_esc(instIp)}</text>

          <rect x="212" y="42" width="234" height="176" rx="10" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2.2"/>
          <text x="316" y="64" text-anchor="middle" font-size="11.5" font-weight="900" fill="#B45309">${_esc(selectedName)}（直出 ${directPorts} 孔）</text>
          <rect x="224" y="82" width="170" height="92" rx="6" fill="#FFFFFF" stroke="#FCD34D"/>
          <text x="309" y="118" text-anchor="middle" font-size="12" font-weight="900" fill="#0F172A">目前設定：${antCount} 根天線</text>
          <text x="309" y="138" text-anchor="middle" font-size="10" fill="#475569">${needSwitch ? '孔數不足 → 需加 RF Switch 分路' : '同軸線直連免經 Switch'} (${dir.toUpperCase()})</text>
          <text x="309" y="156" text-anchor="middle" font-size="9.5" font-weight="800" fill="#B45309">主用孔：${_esc(activePort)}</text>
          ${svgPorts}

          ${svgSwitchBox}
          ${svgCables}

          <rect x="${dutX}" y="30" width="215" height="${svgH - 15}" rx="12" fill="#ECFDF5" stroke="#10B981" stroke-width="2.2" stroke-dasharray="6 4"/>
          <text x="${dutX + 108}" y="48" text-anchor="middle" font-size="12" font-weight="900" fill="#065F46">📦 RF 屏蔽箱內 DUT (${antCount}T${antCount}R)</text>
          <rect x="${dutX + 20}" y="54" width="175" height="${svgH - 52}" rx="8" fill="#FFFFFF" stroke="#34D399" stroke-width="1.5"/>
          ${svgDutAnts}

          <path d="M 75 170 L 75 ${svgH + 22} L ${dutX + 108} ${svgH + 22} L ${dutX + 108} ${svgH + 14}" fill="none" stroke="#16A34A" stroke-width="2.5" stroke-dasharray="6 4"/>
          <rect x="255" y="${svgH + 8}" width="340" height="24" rx="12" fill="#F0FDF4" stroke="#16A34A" stroke-width="1.5"/>
          <text x="425" y="${svgH + 24}" text-anchor="middle" font-size="11" font-weight="900" fill="#166534">③ ${_esc(ctrlLineText)}：叫 DUT ${dir === 'tx' ? '輪流發射 Ant1~Ant' + antCount : '進入收包並讀取 RxOK'}</text>
        </svg>
      </div>
    `;

    const instFrontHtml = `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; width:100%; align-items:start;">
        <div>
          <div style="font-size:0.84rem; font-weight:900; color:#B45309; margin-bottom:4px; text-align:left;">${frontSpec.hdr}</div>
          <div style="position:relative; width:100%; max-width:${maxW}; background:#FFFFFF; border:1.5px solid #F59E0B; border-radius:8px; overflow:hidden;">
            <img src="${frontSpec.src}" alt="${_esc(selectedName)} 前面板" style="width:100%; display:block; object-fit:contain;">
            ${frontSpec.pins}
          </div>
        </div>
        ${frontSpec.backSrc ? `
          <div>
            <div style="font-size:0.84rem; font-weight:900; color:#1D4ED8; margin-bottom:4px; text-align:left;">▶ 後面板：Ethernet LAN 控制孔</div>
            <div style="position:relative; width:100%; max-width:${maxW}; background:#FFFFFF; border:1.5px solid #3B82F6; border-radius:8px; overflow:hidden;">
              <img src="${frontSpec.backSrc}" alt="${_esc(selectedName)} 後面板" style="width:100%; display:block; object-fit:contain;">
              ${lanDot(frontSpec.backLan[0], frontSpec.backLan[1], frontSpec.backLan[2])}
            </div>
          </div>
        ` : ''}
      </div>
      <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-top:6px;font-size:0.86rem;font-weight:800;">
        <span style="color:#1D4ED8;">① Ethernet LAN 控制孔 (${_esc(instIp)})</span>
        <span style="color:#B45309;">② 目前主接孔：${_esc(activePort)}</span>
      </div>
    `;

    const explainText = dir === 'tx'
      ? `<b>📤 TX 發射怎麼跑：</b>① PC 先走【綠線】叫 DUT 輪流透過 Ant1~Ant${antCount} 發射封包 ➔ ② 訊號經【橘線 SMA 同軸線】進儀器 <b>${_esc(activePort)}</b> ➔ ③ 量測 <code>Power (dBm)</code> 與 <code>EVM</code> 後走【藍線 LAN】回傳判 PASS/FAIL。`
      : `<b>📥 RX 接收怎麼跑：</b>① PC 先走【綠線】叫 DUT 歸零收包計數器 ➔ ② 儀器經【橘線 SMA】對 Ant1~Ant${antCount} 送出微弱封包（如 <code>-59 dBm</code>）➔ ③ PC 再走【綠線】問 DUT 收到幾包 (<code>RxOK</code>)。`;

    return `
      <div style="background:#F8FAFC; border:1.5px solid #93C5FD; border-radius:9px; padding:12px; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span style="font-weight:900; color:#1E3A8A; font-size:0.98rem;">🔌 方案 A 動態多天線實機接線圖（依天線數自動繪製 SMA 同軸線與 Switch 分路）</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <span style="font-size:0.86rem; font-weight:800; color:#1E3A8A;">📡 天線數：</span>
            ${[1, 2, 4, 6, 8].map(n => `
              <button type="button" class="bb-opt-pill ${antCount === n ? 'active' : ''}" data-pop-tip="切換接線圖模擬 ${n} 根天線（超過機台孔數會自動加畫 Switch 分路）" style="padding:3px 10px; font-size:0.84rem;" onclick="bbUpdateField(${idx},'rf_wiring_ants',${n},true)">${n} 根</button>
            `).join('')}
            <button type="button" class="bb-opt-pill ${dir === 'tx' ? 'active' : ''}" data-pop-tip="切換動畫箭頭顯示「TX 發射功率量測」訊號流向" style="padding:4px 11px; font-size:0.86rem;" onclick="bbUpdateField(${idx},'rf_wiring_dir','tx',true)">📤 看 TX 訊號流向</button>
            <button type="button" class="bb-opt-pill ${dir === 'rx' ? 'active' : ''}" data-pop-tip="切換動畫箭頭顯示「RX 接收靈敏度」訊號流向" style="padding:4px 11px; font-size:0.86rem;" onclick="bbUpdateField(${idx},'rf_wiring_dir','rx',true)">📥 看 RX 訊號流向</button>
            ${!isTabMode ? `<button type="button" class="bb-hmi-btn" style="padding:3px 10px; font-size:0.84rem;" onclick="bbUpdateField(${idx},'rf_wiring_zoom',${!isZoom},true)">${isZoom ? '🔽 收合接線圖' : '🔍 放大看實體接孔'}</button>` : ''}
          </div>
        </div>
        ${dynamicWiringSvgHtml}
        <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px;">
          <div style="font-size:0.88rem; font-weight:900; color:#0F172A; margin-bottom:6px;">🎛️ 實機前／後面板接孔點選對照（點圖片橘色圓孔可直接切換主用 Port：${_esc(rfPortText)}）</div>
          ${instFrontHtml}
        </div>
        <div style="border:1.5px dashed #16A34A; background:#F0FDF4; border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:0.85rem; color:#166534;">
          <span><b>③ 控板線 (${_esc(ctrlLineText)})</b>：PC ${dir === 'tx' ? '━━▶ 下指令叫 DUT 開始發射' : '◀━━▶ 設收包模式並問 DUT 收到幾包 (RxOK)'}</span>
          <span style="background:#FEF3C7; color:#92400E; padding:2px 8px; border-radius:999px; font-weight:800; font-size:0.78rem;">💡 記得依線材衰減設好 PathLoss.ini</span>
        </div>
        <div style="padding:7px 10px; background:#FFFFFF; border-left:4px solid ${dir === 'tx' ? '#2563EB' : '#059669'}; border-radius:4px; font-size:0.87rem; color:#334155; line-height:1.5;">${explainText}</div>
      </div>
    `;
  }

  function _buildRf4CategoryCardsHtml(idx, insts, selectedName) {
    const instMap = {};
    (insts || []).forEach(i => { if (i && i.Name) instMap[i.Name] = i; });
    const renderModelChip = (nm, roleHint, fallbackDesc) => {
      const metaObj = instMap[nm] || {};
      const isSel = (selectedName === nm);
      const verified = _isInstVerified(nm);
      const missDll = (metaObj.dll_exists === false);
      const tagText = isSel ? '✓已選' : (!verified ? '✖ 待補Script' : (missDll ? '實戰可產檔(缺本機DLL)' : '實機'));
      const tagColor = isSel ? '#FFFFFF' : (!verified ? '#DC2626' : (missDll ? '#B45309' : '#15803D'));
      return `
        <button type="button" class="bb-hmi-btn"
          data-pop-tip="${_esc(nm)}（${_esc(roleHint)}）— ${_esc(metaObj.Desc || fallbackDesc)}${!verified ? '｜【⚠ 待補充實戰 Script】本機無此 DLL 且 94 份產線腳本尚未出現實戰寫法，待補充後即可開啟' : (missDll ? '｜【已通過 94 份產線 SCRIPT 實戰驗證】可正常產檔至產線電腦執行' : '')}｜點擊切換為此儀器"
          style="padding:6px 12px; font-size:0.94rem; background:${isSel ? '#DC2626' : (!verified ? '#FFF5F5' : (missDll ? '#FFFBEB' : '#FFFFFF'))}; color:${isSel ? '#FFFFFF' : '#0F172A'}; border-color:${isSel ? '#991B1B' : (!verified ? '#DC2626' : (missDll ? '#F59E0B' : '#94A3B8'))}; display:inline-flex; align-items:center; gap:6px;"
          onclick="bbSelectBuilderInst(${idx},'${_esc(nm)}')">
          <span class="mono" style="font-weight:900;">${_esc(nm)}</span>
          <span style="font-size:0.84rem; color:${tagColor}; font-weight:800;">${tagText}</span>
        </button>
      `;
    };

    const intentKey = String(BB_STATE.rfIntentFilter || 'all');
    const intentTabs = [
      ['all', '🌐 顯示全部 (6 類機台)'],
      ['wifi_bt', '📶 Wi-Fi + BT 雙測 (TX/RX)'],
      ['wifi5_mimo', '🚀 Wi-Fi 5G / 4~8T 多天線'],
      ['pm', '⚡ 只量發射功率 dBm (Power Meter)'],
      ['subg', '📻 433MHz Sub-G / 頻譜儀'],
      ['switch', '🔀 多天線 / 多槽位 RF 切換開關'],
    ];

    const familyCards = [
      {
        title: 'LitePoint IQxel-MW 系列',
        catLabel: '① Wi-Fi / BT 無線綜合測試儀',
        badge: '⭐ 產線最推薦・8孔 RF1A~4B',
        badgeBg: '#DCFCE7', badgeColor: '#166534',
        cardBg: '#FFFFFF', border: '#93C5FD',
        imgs: [{ src: '/images/InstIQApiA.png', alt: 'LitePoint IQxel-MW' }],
        hintShort: '💡 游標移過查看功能說明與推薦原因（2.4G/5G・BT・1~8T）',
        tipText: '【最推薦｜Wi-Fi 2.4G/5G + BT 全能主力機】支援 1~8 根天線 TX 功率/EVM 與 RX 靈敏度全測，也可測 11ah；支援 A/B 雙槽共用同台不同 Route（XelM8-A / XelM8-B）。',
        intents: ['all', 'wifi_bt', 'wifi5_mimo'],
        models: [
          ['XelM8-A', 'LitePoint Route A / MT7682', 'LitePoint IQxel-MW Route A'],
          ['XelM8-B', 'LitePoint Route B 雙槽', 'LitePoint IQxel-MW Route B'],
          ['InstIQApiA', 'LitePoint A路預設', 'LitePoint IQxel 通用範本'],
        ],
      },
      {
        title: 'LitePoint IQflex',
        catLabel: '① Wi-Fi / BT 無線綜合測試儀',
        badge: '⭐ 2.4G輕巧推薦・2孔 RF1/RF2',
        badgeBg: '#DCFCE7', badgeColor: '#166534',
        cardBg: '#FFFFFF', border: '#93C5FD',
        imgs: [{ src: '/images/IQFlex-A.png', alt: 'LitePoint IQflex' }],
        hintShort: '💡 游標移過查看功能說明與推薦原因（2.4GHz + BT 雙測）',
        tipText: '【純 2.4G + BT 產品首選】前面板精簡 RF1/RF2 兩孔，同時測 Wi-Fi 2.4GHz 與 BT/BLE 的 TX/RX；點入自動隱藏 5GHz（若需測 5G 或 4~8 天線請選 IQxel-MW）。',
        intents: ['all', 'wifi_bt'],
        models: [
          ['IQFlex-A', 'LitePoint IQflex 2.4G/BT', 'LitePoint IQflex 實機'],
        ],
      },
      {
        title: 'Anritsu MT8870A',
        catLabel: '① Wi-Fi / BT 無線綜合測試儀',
        badge: '安立知・多模推薦',
        badgeBg: '#FEE2E2', badgeColor: '#991B1B',
        cardBg: '#FFFFFF', border: '#93C5FD',
        imgs: [{ src: '/images/MT8870A.png', alt: 'Anritsu MT8870A' }],
        hintShort: '💡 游標移過查看功能說明與推薦原因（Wi-Fi + BT + LTE）',
        tipText: '【含 LTE 蜂巢產品推薦】模組化 TRX 機箱，同時支援 Wi-Fi 2.4G/5G、BT 與 LTE Cellular 多模測試；本機缺 DLL 仍可正常產出正式腳本。',
        intents: ['all', 'wifi_bt', 'wifi5_mimo'],
        models: [
          ['MT8870A', 'Anritsu 安立知', 'Anritsu MT8870A RF Tester'],
        ],
      },
      {
        title: '② 純 RF 功率計 (Power Meter)',
        catLabel: 'Keysight / Agilent 功率計',
        badge: '單量 dBm',
        badgeBg: '#FEF3C7', badgeColor: '#92400E',
        cardBg: '#FFFBEB', border: '#F59E0B',
        imgs: [{ src: '/images/U2004A.png', alt: 'Keysight U2004A' }, { src: '/images/E4418B.png', alt: 'Agilent E4418B' }],
        hintShort: '💡 游標移過查看功能說明與推薦機型（U2004A / E4418B）',
        tipText: '只量測 RF 發射總功率 dBm（無 EVM 調變分析與 RX 收包功能）；U2004A 為 USB 感測頭（免 GPIB 卡推薦），E4418B 為 Agilent GPIB 單通道功率計。',
        intents: ['all', 'pm'],
        models: [
          ['U2004A', 'Keysight USB Power Sensor', 'Keysight USB 平均功率計'],
          ['E4418B', 'Agilent GPIB Power Meter', 'Agilent GPIB 單通道功率計'],
        ],
      },
      {
        title: '③ Sub-G 頻偏計 / 頻譜儀',
        catLabel: '433MHz / 雜散分析',
        badge: 'Sub-G / 雜散',
        badgeBg: '#EDE9FE', badgeColor: '#5B21B6',
        cardBg: '#F5F3FF', border: '#A78BFA',
        imgs: [{ src: '/images/FC6000-1.png', alt: 'Mini-Circuits FC6000' }, { src: '/images/SAn9000.png', alt: 'Keysight N9000' }],
        hintShort: '💡 游標移過查看功能說明與適用頻段（433MHz / 頻譜）',
        tipText: '測 433MHz Sub-G 頻偏飄移與功率首選 Mini-Circuits FCPM-6000RC (FC6000)；要做單音精度或頻譜 Mask／諧波雜散檢驗選 Keysight N9000A (SAn9000)。',
        intents: ['all', 'subg'],
        models: [
          ['FC6000', 'Mini-Circuits 433MHz', 'Mini-Circuits FCPM-6000RC 頻率/功率計'],
          ['SAn9000', 'Keysight N9000 頻譜', 'Keysight N9000 頻譜分析儀'],
        ],
      },
      {
        title: '④ RF 射頻切換開關 (Switch)',
        catLabel: '多天線 / 多槽分路',
        badge: '分路切換',
        badgeBg: '#E2E8F0', badgeColor: '#334155',
        cardBg: '#F8FAFC', border: '#94A3B8',
        imgs: [{ src: '/images/OSP120.png', alt: 'R&S OSP120' }, { src: '/images/OSP120_Module.png', alt: 'R&S OSP120 切換模組' }, { src: '/images/vnxRFSW.png', alt: 'Vaunix USB RF Switch' }],
        hintShort: '💡 游標移過查看功能說明與搭配用途（OSP120 / Vaunix）',
        tipText: '多天線或多槽位 RF 路徑切換矩陣（R&S OSP120 機架式 / Vaunix USB），用來幫雙孔或四孔儀器擴充成 4T~8T 分路量測；切換開關本身不量測數值。',
        intents: ['all', 'switch', 'wifi5_mimo'],
        models: [
          ['OSP120', 'R&S OSP120 切換盒', 'Rohde & Schwarz RF 切換開關箱'],
          ['vnxRFSW', 'Vaunix USB 切換器', 'Vaunix USB RF 切換開關'],
        ],
      },
    ];

    const visibleCards = familyCards.filter(fc => fc.intents.includes(intentKey));
    const verifiedRfCards = visibleCards.filter(fc => fc.models.some(([nm]) => _isInstVerified(nm)));
    const pendingRfCards = visibleCards.filter(fc => !fc.models.some(([nm]) => _isInstVerified(nm)));
    const showPendingRf = !!BB_STATE.showPendingRfInsts;
    const renderRfFamilyCard = (fc, ci, isPendingCard = false) => {
      const hasSel = fc.models.some(([nm]) => nm === selectedName);
      const isDualImg = fc.imgs.length > 1;
      return `
        <div class="bb-rf-family-card ${hasSel ? 'is-sel' : ''} ${isPendingCard ? 'bb-inst-pending-card' : ''}"
          data-pop-tip="${_esc(fc.tipText)}${isPendingCard ? '【⚠ 待補充實戰 Script：本機無此 DLL 且 94 份產線 SCRIPT 未出現】' : ''}"
          style="background:${isPendingCard ? '#FFF5F5' : (hasSel ? '#FFFDFD' : fc.cardBg)}; border-color:${isPendingCard ? '#DC2626' : (hasSel ? '#DC2626' : fc.border)}; animation-delay:${ci * 55}ms;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="min-width:0;">
              <div style="font-weight:900; color:${isPendingCard ? '#991B1B' : '#0F172A'}; font-size:1.06rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${fc.title}</div>
              <div style="font-size:0.86rem; color:#475569; font-weight:700; margin-top:2px;">${fc.catLabel}</div>
            </div>
            <span style="font-size:0.84rem; font-weight:900; padding:3px 10px; border-radius:999px; background:${isPendingCard ? '#DC2626' : fc.badgeBg}; color:${isPendingCard ? '#FFFFFF' : fc.badgeColor}; white-space:nowrap; flex-shrink:0;">${isPendingCard ? '✖ 待補 Script' : fc.badge}</span>
          </div>

          <div style="position:relative; background:#FFFFFF; border:1px solid ${isPendingCard ? '#FCA5A5' : '#CBD5E1'}; border-radius:10px; padding:4px; overflow:hidden; display:grid; grid-template-columns:repeat(${fc.imgs.length}, minmax(0, 1fr)); gap:6px; align-items:center;">
            ${fc.imgs.map(im => `<img src="${im.src}" alt="${_esc(im.alt)}" style="width:100%; height:185px; object-fit:contain; display:block;${isPendingCard ? ' opacity:0.65;' : ''}">`).join('')}
            ${isPendingCard ? `<div class="bb-pending-x-stamp">✖</div>` : ''}
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; padding-top:2px;">
            ${fc.models.map(([nm, roleHint, fbDesc]) => renderModelChip(nm, roleHint, fbDesc)).join('')}
          </div>
        </div>
      `;
    };

    return `
      <div style="display:flex; flex-direction:column; gap:18px;">
        <!-- 清爽版單列控制：左邊「我想測什麼」＋ 右邊「返回一般大圖卡 / 目前設定」 -->
        <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px; background:#FFFFFF; border:1.5px solid #BFDBFE; border-radius:10px; padding:10px 14px;">
          <span style="font-weight:900; font-size:1rem; color:#0F172A;">🔍 我想測什麼：</span>
          ${intentTabs.map(([ik, ilbl]) => `
            <button type="button" class="bb-opt-pill ${intentKey === ik ? 'active' : ''}"
              data-pop-tip="立即篩選出適合此測試項目的 RF 儀器大圖卡"
              style="padding:6px 13px; font-size:0.95rem;"
              onclick="bbSetRfIntentFilter('${ik}')">${ilbl}</button>
          `).join('')}
          ${intentKey !== 'all' ? `<button type="button" class="bb-hmi-btn" style="padding:5px 11px; font-size:0.9rem;" onclick="bbSetRfIntentFilter('all')">↺ 全部</button>` : ''}
          <div style="margin-left:auto; display:flex; gap:7px; flex-wrap:wrap; align-items:center;">
            <button type="button" class="bb-hmi-btn" data-pop-tip="切換為 DAQ / 電源 / 電錶 / 聲學 / 色光 3 欄大圖卡挑選牆" style="padding:5px 11px; font-size:0.88rem; background:#F8FAFC; border-color:#CBD5E1; color:#334155;" onclick="bbOpenInstChooser('USABLE')">◀ 一般儀器</button>
            <button type="button" class="bb-hmi-btn" data-pop-tip="收合挑選牆，回到目前選用儀器（${_esc(selectedName)}）設定畫面" style="padding:5px 11px; font-size:0.88rem; background:#EFF6FF; border-color:#60A5FA; color:#1D4ED8;" onclick="bbToggleInstListCollapse()">🔼 回目前設定（${_esc(selectedName)}）</button>
          </div>
        </div>

        <!-- 實證確定可用之 RF 機型置頂呈現 -->
        <div class="bb-rf-family-grid">
          ${verifiedRfCards.map((fc, ci) => renderRfFamilyCard(fc, ci, false)).join('')}
        </div>

        ${pendingRfCards.length ? `
          <div>
            <button type="button" class="bb-pending-fold-btn" onclick="BB_STATE.showPendingRfInsts=!BB_STATE.showPendingRfInsts; bbRender();">
              <span>📦 後續待補充實戰 Script 之 RF 機型（共 ${pendingRfCards.length} 類：MT8870A 等無本機 DLL 且未出現在產線測試流）</span>
              <span>${showPendingRf ? '🔼 點此收合' : '🔽 點此展開檢視'}</span>
            </button>
            ${showPendingRf ? `
              <div class="bb-rf-family-grid" style="margin-top:16px;">
                ${pendingRfCards.map((fc, ci) => renderRfFamilyCard(fc, ci, true)).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  const VERIFIED_INST_SET = new Set([
    'IPOWER2401', 'NI6008', 'Agilent34401A', 'FeasaLED', 'QRDecode',
    'InstIQApiA', 'XelM8-A', 'XelM8-B', 'IQFlex-A',
    'KEITHLEY2302', 'PPH1503', 'PSS1503', 'PS2005',
    'MDA2700', 'Keithley2700', 'U2004A', 'OSP120', 'vnxRFSW',
    'RST', 'FC6000', 'FM480', 'DevUart', 'DevQueue', 'ScpiController', 'Transmitter1'
  ]);
  function _isInstVerified(nm) {
    return VERIFIED_INST_SET.has(String(nm || '').trim());
  }

  function _buildGeneralInstGalleryHtml(idx, filtered, selectedName, catBadge) {
    const realPhotos = {
      ni6008: '/images/NI6008.png',
      ni6009: '/images/NI6009.png',
      agilent34401a: '/images/Agilent34401A.png',
      keithley2700: '/images/Keithley2700.png',
      mda2700: '/images/MDA2700.png',
      gdm906x: '/images/GDM906x.png',
      daq970a: '/images/DAQ970A.png',
      scptds3014b: '/images/ScpTDS3014B.png',
      pph1503: '/images/PPH1503.png',
      pss1503: '/images/PSS1503.png',
      ps2005: '/images/PS2005.png',
      vnxrfsw: '/images/vnxRFSW.png',
      chroma6150x: '/images/Chroma6150x.png',
      chroma6310a: '/images/Chroma6310A.png',
      redrat: '/images/Redrat.png',
      feasaled: '/images/FeasaLED.png',
      instiqapia: '/images/InstIQApiA.png',
      'xelm8-a': '/images/InstIQApiA.png',
      'xelm8-b': '/images/InstIQApiA.png',
      'iqflex-a': '/images/IQFlex-A.png',
      mt8870a: '/images/MT8870A.png',
      u2004a: '/images/U2004A.png',
      e4418b: '/images/E4418B.png',
      fc6000: '/images/FC6000-1.png',
      san9000: '/images/SAn9000.png',
      osp120: '/images/OSP120.png',
    };
    const blueprintMeta = (nm, desc) => {
      const k = String(nm || '').toLowerCase();
      if (/ni6008/.test(k)) return { icon: '⚡', title: 'USB 類比/數位 DAQ 卡', spec: 'AI0~AI7 電壓擷取｜USB 免接 GPIB', hint: '多點板端電源腳電壓同步量測（VCC5V / 3V3）' };
      if (/dio6509/.test(k)) return { icon: '🎛️', title: 'NI PCI-6509 數位 I/O', spec: 'Port 0~11 32-Pin TTL High/Low', hint: '控制治具 Relay、讀取按鍵或 LED IO 腳位電平' };
      if (/agilent34401/.test(k)) return { icon: '📟', title: 'Agilent 34401A 6½ 電錶', spec: 'GPIB / RS-232｜DCV / ACV / Ω / DCI', hint: '高精度數位萬用電錶量測電壓與靜態電流' };
      if (/keithley2700|mda2700/.test(k)) return { icon: '🔀', title: '20 通道多點掃描電錶', spec: 'CH101~CH120｜內建 Relay 切換卡', hint: '多點待測電壓輪流掃描量測' };
      if (/daq970/.test(k)) return { icon: '📊', title: 'Keysight DAQ970A 掃描機箱', spec: 'USB / LAN｜DC/AC 多通道掃描', hint: '新世代高速多通道電壓與頻率量測' };
      if (/gdm906/.test(k)) return { icon: '📏', title: '固緯 GDM-906x 數位電錶', spec: 'USB / LAN｜DCV / ACV / DCI / FREQ', hint: '6½ 位數數位電錶通用直流/交流量測' };
      if (/scptds/.test(k)) return { icon: '〰️', title: 'Tektronix TDS3014B 示波器', spec: 'CH1~CH4｜Vpp / RMS / Freq / Mean', hint: '量測 PWM 波形頻率、峰對峰振幅與均方根值' };
      if (/pph1503|pss1503|ps2005|keithley2302/.test(k)) return { icon: '🔋', title: '程控直流電源供應器', spec: 'GPIB｜SetON / 限流 / MSCurr 量電流', hint: '供電給待測板並量測開機／待機／峰值電流' };
      if (/ipower|ipro/.test(k)) return { icon: '🔌', title: '網路程控電源排插 (PDU)', spec: 'Outlet 1~4｜SwitchON / OFF / Cycle', hint: '遠端控制測試機台 AC 插座上電或冷重開' };
      if (/chroma6310|keithley2380/.test(k)) return { icon: '🪫', title: '程控電子負載 (E-Load)', spec: 'CC / CV 定電流定電壓抽載驗證', hint: '模擬電源供應器帶載並驗證輸出壓降表現' };
      if (/chroma615/.test(k)) return { icon: '⚡', title: 'Chroma AC 交流電源', spec: 'GPIB / LAN｜110V~220V / 50~60Hz', hint: '供應交流市電並檢查上電電源穩定度' };
      if (/^rst$/.test(k)) return { icon: '🔊', title: 'TrustSystem 13.0 聲學分析', spec: 'SPK / MIC / RECMIC｜SPL & 頻響', hint: '搭配 TrustSystem 軟體做喇叭響度、頻響與麥克風測試' };
      if (/ni4461|hxtaudio|sau3751/.test(k)) return { icon: '🎵', title: '聲學音訊DAQ／分析儀', spec: 'Audio 1000Hz / THD / Vrms 擷取', hint: '量測麥克風與喇叭音訊頻響振幅或失真度' };
      if (/vnxrfsw/.test(k)) return { icon: '🔀', title: 'Vaunix USB RF 切換器', spec: 'SubDevice｜:sDev.SetSwitch,"1~4"', hint: 'USB 供電輕巧型 1 分多 RF 同軸路徑切換器' };
      return { icon: '🧪', title: String(desc || nm || '專用測試儀器'), spec: '已建置專用互動控制面板', hint: String(desc || '點擊卡片即展開專屬人機設定參數') };
    };

    if (!filtered.length) {
      return '<div style="text-align:center; padding:24px; color:#64748B; background:#FFFFFF; border:1px dashed #CBD5E1; border-radius:10px;">找不到符合的儀器，請清除搜尋字或點「全部」</div>';
    }

    const verifiedList = filtered.filter(i => _isInstVerified(i.Name));
    const pendingList = filtered.filter(i => !_isInstVerified(i.Name));
    const showPending = !!BB_STATE.showPendingInsts;

    const renderGeneralCard = (inst, ci, isPendingCard = false) => {
      const nm = inst.Name || '';
      const isSel = (selectedName === nm);
      const missingDll = (inst.dll_exists === false);
      const missingDrv = !!inst.driver_missing;
      const photoSrc = realPhotos[nm.toLowerCase()] || '';
      const bp = blueprintMeta(nm, inst.Desc);
      const statusBg = isSel ? '#DC2626' : (isPendingCard ? '#DC2626' : (missingDll ? '#FEF3C7' : (missingDrv ? '#FEF3C7' : '#DCFCE7')));
      const statusFg = (isSel || isPendingCard) ? '#FFFFFF' : (missingDll ? '#92400E' : (missingDrv ? '#92400E' : '#166534'));
      const statusText = isSel ? '✓ 已選用' : (isPendingCard ? '✖ 待補 Script' : (missingDll ? '實戰已驗證(無本機DLL)' : (missingDrv ? '⚠️ 缺系統驅動' : '✅ 實機已驗證')));
      const funcsPreview = String(inst.Functions || '').split(',').filter(Boolean).slice(0, 4).join(' / ');

      return `
        <button type="button"
          class="bb-rf-family-card bb-inst-list-row ${isSel ? 'is-sel selected' : ''} ${isPendingCard ? 'bb-inst-pending-card' : ''} ${(missingDll || missingDrv) ? 'missing-dll' : ''}"
          data-pop-tip="${_esc(nm)} — ${isPendingCard ? '【待補充實戰 Script】本機無此 DLL 且 94 份產線腳本尚未出現過實戰寫法；待取得 SCRIPT 後即可補齊驗證指令' : _esc(inst.driver_note || bp.hint)}（點擊卡片進入人機）"
          style="text-align:left; animation-delay:${Math.min(ci, 12) * 35}ms;"
          onclick="bbSelectBuilderInst(${idx},'${_esc(nm)}')">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; width:100%;">
            <div style="min-width:0;">
              <div class="mono" style="font-weight:900; font-size:1.05rem; color:${isPendingCard ? '#991B1B' : '#0F172A'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${_esc(nm)}</div>
              <div style="font-size:0.84rem; font-weight:800; color:#475569; margin-top:2px;">${catBadge(nm)} · <span class="mono">${_esc(inst.ControlDLL || '')}</span></div>
            </div>
            <span style="font-size:0.82rem; font-weight:900; padding:3px 9px; border-radius:999px; background:${statusBg}; color:${statusFg}; white-space:nowrap; flex-shrink:0;">${statusText}</span>
          </div>

          <div style="position:relative; width:100%; height:148px; border-radius:9px; overflow:hidden;">
            ${photoSrc ? `
              <div style="width:100%; height:100%; background:#FFFFFF; border:1px solid ${isPendingCard ? '#FCA5A5' : '#CBD5E1'}; border-radius:9px; padding:6px; display:flex; align-items:center; justify-content:center; box-sizing:border-box;">
                <img src="${photoSrc}" alt="${_esc(nm)}" style="max-width:100%; max-height:134px; object-fit:contain; display:block;${isPendingCard ? ' opacity:0.6;' : ''}">
              </div>
            ` : `
              <div style="width:100%; height:100%; background:linear-gradient(135deg, ${isPendingCard ? '#FEF2F2' : '#F8FAFC'} 0%, ${isPendingCard ? '#FEE2E2' : '#EFF6FF'} 100%); border:1.5px dashed ${isPendingCard ? '#EF4444' : '#93C5FD'}; border-radius:9px; padding:8px 10px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; gap:4px; box-sizing:border-box; overflow:hidden;">
                <div style="font-size:1.55rem; line-height:1;">${bp.icon}</div>
                <div style="font-weight:900; font-size:0.93rem; line-height:1.2; color:${isPendingCard ? '#991B1B' : '#1E3A8A'};">${_esc(bp.title)}</div>
                <div class="mono" style="font-size:0.78rem; color:#334155; background:#FFFFFF; border:1px solid ${isPendingCard ? '#FCA5A5' : '#BFDBFE'}; padding:2px 8px; border-radius:999px; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${_esc(bp.spec)}</div>
                ${funcsPreview ? `<div style="font-size:0.74rem; color:#64748B; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;">指令：${_esc(funcsPreview)}</div>` : ''}
              </div>
            `}
            ${isPendingCard ? `<div class="bb-pending-x-stamp">✖</div>` : ''}
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; width:100%; padding-top:2px;">
            <span style="font-size:0.84rem; color:${isPendingCard ? '#991B1B' : '#334155'}; font-weight:${isPendingCard ? '800' : '500'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${isPendingCard ? '缺本機 DLL 且未出現在產線 SCRIPT' : _esc(inst.driver_note || bp.hint)}</span>
            <span style="font-size:0.8rem; font-weight:900; color:${isPendingCard ? '#991B1B' : '#1D4ED8'}; background:${isPendingCard ? '#FEE2E2' : '#EFF6FF'}; border:1px solid ${isPendingCard ? '#FCA5A5' : '#BFDBFE'}; padding:2px 8px; border-radius:6px; white-space:nowrap; flex-shrink:0;">${isPendingCard ? '待補 Script ▶' : '一鍵精靈 ▶'}</span>
          </div>
        </button>
      `;
    };

    return `
      <div>
        ${verifiedList.length ? `
          <div style="font-size:0.9rem; font-weight:900; color:#166534; margin-bottom:10px; display:flex; align-items:center; gap:8px;">
            <span>✅ 實證確定可用之儀器（本機實機 DLL ＋ 94 份產線 SCRIPT 驗證｜共 ${verifiedList.length} 款）</span>
          </div>
          <div class="bb-rf-family-grid">
            ${verifiedList.map((inst, ci) => renderGeneralCard(inst, ci, false)).join('')}
          </div>
        ` : ''}

        ${pendingList.length ? `
          <div>
            <button type="button" class="bb-pending-fold-btn" onclick="BB_STATE.showPendingInsts=!BB_STATE.showPendingInsts; bbRender();">
              <span>📦 後續待補充實戰 Script 之機型（共 ${pendingList.length} 款・本機無此 DLL 且 94 份產線 SCRIPT 未出現｜點擊展開檢視）</span>
              <span>${showPending ? '🔼 點此收合' : '🔽 點此展開'}</span>
            </button>
            ${showPending ? `
              <div class="bb-rf-family-grid" style="margin-top:16px;">
                ${pendingList.map((inst, ci) => renderGeneralCard(inst, ci, true)).join('')}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  function _getVerifiedWizardSpec(nm) {
    const k = String(nm || '').trim().toLowerCase();
    if (/pph1503|pss1503|ps2005/.test(k)) {
      const offCmd = /pph1503/.test(k) ? ':Dev.OUTONOFF,"OFF"' : ':Dev.OutOnOff,"OFF"';
      const defC = /ps2005/.test(k) ? '4' : '2';
      return {
        badge: '🟢 Peter 產線實戰已驗證',
        presets: [
          { lbl: '⚡ 上電並量開機電流 (SetON + MSCurr)', tag: '🟢 實戰主力', patch: { pwr_action: 'mscurr', psu_multi_enabled: false, pwr_auto_off: false, pwr_volt: '12', pwr_curr: defC, pwr_wait_ms: '500', pwr_sample_cnt: '', dl_val: '0.15', ul_val: '2.0', title_name: `${nm} Power On & Current` } },
          { lbl: '🔋⚡ 上電並同測：電流 ＋ 電壓 (SetON + MSCurr + MSVolt)', tag: '🟢 雙測組合', patch: { pwr_action: 'multi', psu_multi_enabled: true, pwr_volt: '12', pwr_curr: defC, pwr_wait_ms: '500', psu_items: [{ cmd: 'seton', volt: '12', curr: defC, wait_ms: '500' }, { cmd: 'mscurr', name: 'gCurr', dl: '0.15', ul: '2.0', cnt: '' }, { cmd: 'msvolt', name: 'gVolt', dl: '11.4', ul: '12.6', cnt: '' }], title_name: `${nm} Power On V+I Check` } },
          { lbl: '🔌 上電量電流 ＋ 測完自動關電 (一條龍)', tag: '🟢 全套組合', patch: { pwr_action: 'mscurr', psu_multi_enabled: false, pwr_auto_off: true, pwr_volt: '12', pwr_curr: defC, pwr_wait_ms: '500', pwr_sample_cnt: '5', dl_val: '0.15', ul_val: '2.0', title_name: `${nm} Power Cycle & Current` } },
          { lbl: '📊 採樣 5 次平均電流 (MSCurr,5)', tag: '🟢 Peter 推薦', patch: { pwr_action: 'mscurr', psu_multi_enabled: false, pwr_auto_off: false, pwr_volt: '12', pwr_curr: defC, pwr_wait_ms: '500', pwr_sample_cnt: '5', dl_val: '0.15', ul_val: '2.0', title_name: `${nm} Avg 5 Current` } },
          { lbl: '🔴 安全關閉供電 (OFF)', tag: '🟢 實戰必備', patch: { pwr_action: 'off', psu_multi_enabled: false, title_name: `${nm} Power OFF` } },
        ],
        verifiedCmds: [`:Dev.SetON,"12","${defC}" (🟢 產線實戰)`, `:Dev.MSCurr / :Dev.MSCurr,5 (🟢 產線實戰)`, `:Dev.MSVolt (🔵 ${/pph1503/.test(k) ? 'PPH1503.dll' : 'PSS2005.dll'})`, `${offCmd} (🟢 產線實戰)`],
      };
    }
    if (/ipower2401/.test(k)) {
      return {
        badge: '🟢 產線 482 次實戰＋本機實機 DLL',
        presets: [
          { lbl: '🟢 開啟插座供電 (SwitchON 1)', tag: '🟢 實戰主力', patch: { pwr_ch: '1', pwr_action: 'on', title_name: 'IPOWER2401 Outlet 1 ON' } },
          { lbl: '🔴 關閉插座供電 (SwitchOFF 1)', tag: '🟢 實戰必備', patch: { pwr_ch: '1', pwr_action: 'off', title_name: 'IPOWER2401 Outlet 1 OFF' } },
          { lbl: '🔄 斷電冷重開機 Cycle', tag: '🟢 實戰組合', patch: { pwr_ch: '1', pwr_action: 'cycle', pwr_wait_ms: '500', title_name: 'IPOWER2401 Cycle Reboot' } },
        ],
        verifiedCmds: [`:Dev.SwitchON,"1" (🟢 產線 482 筆實戰)`, `:Dev.SwitchOFF,"1" (🟢 產線 482 筆實戰)`],
      };
    }
    if (/keithley2302/.test(k)) {
      return {
        badge: '🟢 產線 73 筆 SCPI 實戰已驗證',
        presets: [
          { lbl: '⚡ SCPI 送電 2.85V＋量 DC 電流', tag: '🟢 實戰主力', patch: { pwr_action: 'mcurr', pwr_volt: '2.85', pwr_curr: '3', dl_val: '50', ul_val: '800', title_name: 'Keithley2302 Voltage & Current' } },
          { lbl: '🔄 SCPI 復位歸零 (*RST)', tag: '🟢 實戰重置', patch: { pwr_action: 'off', title_name: 'Keithley2302 Reset' } },
        ],
        verifiedCmds: [`:Dev.Send,":VOLT 2.85;:CURR 3;:OUTP ON;" (🟢 產線實戰)`, `:Dev.MSCURR,"DC" (🟢 產線實戰)`, `:Dev.Send,"*RST" (🟢 產線實戰)`],
      };
    }
    if (/ni6008/.test(k)) {
      return {
        badge: '🟢 產線 56 筆實戰＋本機 DaqUSBNi.dll',
        presets: [
          { lbl: '📌 常見 2 路 VCC_5V + VCC_3V3 量測', tag: '🟢 實戰主力', patch: { channels: [{ ch: 0, name: 'VCC_5V', dl: '4.75', ul: '5.25' }, { ch: 1, name: 'VCC_3V3', dl: '3.15', ul: '3.45' }], title_name: 'NI6008 Dual Power Check' } },
          { lbl: '⚡ 全開 AI0~AI3 四點電位巡檢', tag: '🟢 多腳位組合', patch: { channels: [{ ch: 0, name: 'VCC_5V', dl: '4.75', ul: '5.25' }, { ch: 1, name: 'VCC_3V3', dl: '3.15', ul: '3.45' }, { ch: 2, name: 'VCC_1V8', dl: '1.70', ul: '1.90' }, { ch: 3, name: 'VREF_1V2', dl: '1.14', ul: '1.26' }], title_name: 'NI6008 4-Ch Voltage Scan' } },
        ],
        verifiedCmds: [`:Dev.VOLTAGE,"RSE,1000,0,1,2,3" (🟢 產線實戰 + DLL)`, `:Dev.FREQ,"RSE,1000,4,5" (🟢 產線實戰 + DLL)`],
      };
    }
    if (/agilent34401/.test(k)) {
      return {
        badge: '🔵 本機 Agilent34401A.dll 實查通過',
        presets: [
          { lbl: '⚡ 一鍵全套：DC 電壓 + DC 電流 + 電阻', tag: '🔵 複數推薦', patch: { dmm_verified: true, dmm_func: 'MSVOLT', dmm_ch: '1', dl_val: '3.15', ul_val: '3.45', dmm_items: [{ func: 'MSVOLT', ch: '1', name: 'DMM_DCVolt', dl: '3.15', ul: '3.45' }, { func: 'MSCURR', ch: '1', name: 'DMM_DCCurr', dl: '0.05', ul: '0.80' }, { func: 'MSRES', ch: '1', name: 'DMM_Res', dl: '9500', ul: '10500' }], title_name: '34401A Full Check (V+I+R)' } },
          { lbl: '📏 僅量直流電壓 (MSVolt DC)', tag: '🔵 DLL 實查', patch: { dmm_verified: true, dmm_func: 'MSVOLT', dmm_ch: '1', dl_val: '3.15', ul_val: '3.45', dmm_items: [{ func: 'MSVOLT', ch: '1', name: 'DMM_DCVolt', dl: '3.15', ul: '3.45' }], title_name: '34401A DC Voltage' } },
          { lbl: '🔋 電壓 ＋ 電流雙測 (MSVolt + MSCurr)', tag: '🔵 雙測組合', patch: { dmm_verified: true, dmm_func: 'MSVOLT', dmm_ch: '1', dl_val: '3.15', ul_val: '3.45', dmm_items: [{ func: 'MSVOLT', ch: '1', name: 'DMM_DCVolt', dl: '3.15', ul: '3.45' }, { func: 'MSCURR', ch: '1', name: 'DMM_DCCurr', dl: '0.05', ul: '0.80' }], title_name: '34401A Voltage & Current' } },
        ],
        verifiedCmds: [`:Dev.MSVolt,"DC" / "AC" (🔵 DLL 實查)`, `:Dev.MSCurr,"DC" (🔵 DLL + Ver1.65)`, `:Dev.MSRes / :Dev.MSFreq (🔵 DLL + Ver1.65)`],
      };
    }
    if (/mda2700|keithley2700/.test(k)) {
      return {
        badge: '🟢 產線 36 筆實戰＋本機 MDA2700.dll',
        presets: [
          { lbl: '⚡ 三軌掃描：Ch101(5V) + Ch102(3V3) + Ch103(1V8)', tag: '🟢 複數掃描', patch: { dmm_func: 'DCV', dmm_ch: '101', dl_val: '4.75', ul_val: '5.25', dmm_items: [{ func: 'DCV', ch: '101', name: 'CH101_5V', dl: '4.75', ul: '5.25' }, { func: 'DCV', ch: '102', name: 'CH102_3V3', dl: '3.15', ul: '3.45' }, { func: 'DCV', ch: '103', name: 'CH103_1V8', dl: '1.70', ul: '1.90' }], title_name: `${nm} 3-Rail DC Scan` } },
          { lbl: '📏 單點直流電壓 (:Dev.DC Ch101)', tag: '🟢 產線主力', patch: { dmm_func: 'DCV', dmm_ch: '101', dl_val: '3.15', ul_val: '3.45', dmm_items: [{ func: 'DCV', ch: '101', name: 'CH101_DC', dl: '3.15', ul: '3.45' }], title_name: `${nm} DC Scan Ch101` } },
          { lbl: '〰️ DC 電壓 + AC 電平雙測', tag: '🟢 產線實戰', patch: { dmm_func: 'DCV', dmm_ch: '101', dl_val: '3.15', ul_val: '3.45', dmm_items: [{ func: 'DCV', ch: '101', name: 'CH101_DC', dl: '3.15', ul: '3.45' }, { func: 'ACV', ch: '103-135-150', name: 'CH103_AC', dl: '1.0', ul: '2.0' }], title_name: `${nm} DC & AC Scan` } },
        ],
        verifiedCmds: [`:Dev.DC,"101-150,0,1" (🟢 產線實戰 + MDA2700.dll)`, `:Dev.AC,"103-135-150,2000,1" (🟢 產線實戰 + Ver1.65)`],
      };
    }
    if (/u2004a/.test(k)) {
      return {
        badge: '🔵 本機 U2004A.dll 實查通過',
        presets: [
          { lbl: '⚡ 2.4G 三頻全測 (CH1 / CH6 / CH11)', tag: '🔵 複數頻點', patch: { pm_freq: '2437', pm_loss: '0.5', dl_val: '12.0', ul_val: '18.0', pm_items: [{ freq: '2412', loss: '0.5', dl: '12.0', ul: '18.0' }, { freq: '2437', loss: '0.5', dl: '12.0', ul: '18.0' }, { freq: '2462', loss: '0.5', dl: '12.0', ul: '18.0' }], title_name: 'U2004A 2.4G CH1/6/11 Power' } },
          { lbl: '🚀 2.4G + 5G 雙頻功率 (2437 + 5180MHz)', tag: '🔵 雙頻組合', patch: { pm_freq: '2437', pm_loss: '0.5', dl_val: '12.0', ul_val: '18.0', pm_items: [{ freq: '2437', loss: '0.5', dl: '12.0', ul: '18.0' }, { freq: '5180', loss: '0.8', dl: '10.0', ul: '17.0' }], title_name: 'U2004A Dual-Band Power' } },
        ],
        verifiedCmds: [`:Dev.txPWR,"2437","0.5" (🔵 U2004A.dll 實查)`],
      };
    }
    if (/fc6000/.test(k)) {
      return {
        badge: '🟢 Peter 72 筆實戰已驗證',
        presets: [
          { lbl: '📡 Sub-G 433MHz 頻偏＋功率 (rFRPW)', tag: '🟢 Peter 主力', patch: { fc_mode: 'fcrg', dl_val: '433.4200', ul_val: '434.4200', pwr_dl: '-20', pwr_ul: '20', title_name: 'Sub-G_Cal' } },
          { lbl: '🔄 FC6000 復位 Reset (:Dev.Rst)', tag: '🟢 Peter 實戰', patch: { fc_mode: 'rst', title_name: 'FC6000_Reset' } },
        ],
        verifiedCmds: [`:Dev.CHECK,"FCPM-6000RC,1,500" + :Dev.rFRPW (🟢 Peter 實戰)`, `:Dev.Rst (🟢 Peter 實戰)`],
      };
    }
    if (/osp120/.test(k)) {
      return {
        badge: '🟢 產線 16 筆 NFT 實戰已驗證',
        presets: [
          { lbl: '📶 NFT 2.4G CH1 功率 (:Dev.Power 2441)', tag: '🟢 產線實戰', patch: { rf_sw_port: '1', osp_freq: '2441', dl_val: '-60', ul_val: '25', title_name: 'OSP120 NFT 2.4G' } },
          { lbl: '🚀 NFT 5G 功率 (:Dev.Power 5180)', tag: '🟢 產線實戰', patch: { rf_sw_port: '2', osp_freq: '5180', dl_val: '-60', ul_val: '25', title_name: 'OSP120 NFT 5G' } },
        ],
        verifiedCmds: [`:Dev.Power,"1","2441" (🟢 SCRIPTS 實戰 + Ver1.65)`],
      };
    }
    if (/vnxrfsw/.test(k)) {
      return {
        badge: '🟢 Peter OTA 實戰已驗證',
        presets: [
          { lbl: '🔀 切至主天線 Port 1 (setSwitch 1)', tag: '🟢 Peter 實戰', patch: { rf_sw_port: '1', subdev_cmd: ':sDev.setSwitch,"1","1"', title_name: 'vnxRFSW Port 1' } },
          { lbl: '🔀 切至副天線 Port 2 (setSwitch 2)', tag: '🟢 Peter 實戰', patch: { rf_sw_port: '2', subdev_cmd: ':sDev.setSwitch,"1","2"', title_name: 'vnxRFSW Port 2' } },
        ],
        verifiedCmds: [`:ObtainSubDevice,"vnxRFSW" + :sDev.gInfo + :sDev.setSwitch,"1","<port>" (🟢 Peter OTA 實戰)`],
      };
    }
    if (/feasa/.test(k)) {
      return {
        badge: '🟢 產線 414 筆＋本機 LED_analyser.dll',
        presets: [
          { lbl: '🌈 RGB 三色全測 (Ch01紅 + Ch02綠 + Ch03藍)', tag: '🟢 多燈組合', patch: { driver_mode: 'analyser', led_ch: '01', dl_val: '620', ul_val: '645', led_items: [{ ch: '01', label: 'Red LED', wave_dl: '620', wave_ul: '645', int_min: '1000', int_max: '99999' }, { ch: '02', label: 'Green LED', wave_dl: '515', wave_ul: '535', int_min: '1000', int_max: '99999' }, { ch: '03', label: 'Blue LED', wave_dl: '455', wave_ul: '480', int_min: '1000', int_max: '99999' }], title_name: 'Feasa RGB 3-LED Check' } },
          { lbl: '💡 單燈綠光擷取 (Ch 01)', tag: '🟢 產線主力', patch: { driver_mode: 'analyser', led_ch: '01', dl_val: '515', ul_val: '535', led_items: [{ ch: '01', label: 'Green LED', wave_dl: '515', wave_ul: '535', int_min: '1000', int_max: '99999' }], title_name: 'Feasa LED Check Ch01' } },
        ],
        verifiedCmds: [`:Dev.CaptureAndRead,"01" (🟢 LED_analyser.dll)`, `:Dev.RGB,"01" / :Dev.All_Combo_channel (🟢 產線 414 筆)`],
      };
    }
    if (/^rst$/.test(k)) {
      return {
        badge: '🟢 Peter 168 筆聲學實戰已驗證',
        presets: [
          { lbl: '🔊🎤 喇叭 SPK + 麥克風 MIC1 全測組合', tag: '🟢 雙測組合', patch: { rst_driver_mode: 'main', ts_phase: 'SPK', return_item: 'Freqresp -SPK-in1,0', rst_items: [{ ts_phase: 'SPK', return_item: 'Freqresp -SPK-in1,0', ret_var: 'TS_SPK', dl: '50.0', ul: '105.0' }, { ts_phase: 'MIC1', return_item: 'Freqresp -MIC-in1,0', ret_var: 'TS_MIC1', dl: '50.0', ul: '105.0' }], title_name: 'Acoustic SPK + MIC1 Test' } },
          { lbl: '🔊 標準主裝置 喇叭頻響 (SPK)', tag: '🟢 Peter 主力', patch: { rst_driver_mode: 'main', ts_phase: 'SPK', return_item: 'Freqresp -SPK-in1,0', rst_items: [{ ts_phase: 'SPK', return_item: 'Freqresp -SPK-in1,0', ret_var: 'TS_SPL', dl: '50.0', ul: '105.0' }], title_name: 'Acoustic SPK Test' } },
          { lbl: '🎤 麥克風收音分析 (MIC1)', tag: '🟢 Peter 實戰', patch: { rst_driver_mode: 'main', ts_phase: 'MIC1', return_item: 'Freqresp -MIC-in1,0', rst_items: [{ ts_phase: 'MIC1', return_item: 'Freqresp -MIC-in1,0', ret_var: 'TS_MIC1', dl: '50.0', ul: '105.0' }], title_name: 'Acoustic MIC1 Test' } },
        ],
        verifiedCmds: [`:Dev.SN_Number -> :Dev.Goto,"SPK,2000" -> :Dev.TSCommand -> :Dev.ReturnData (🟢 Peter 實戰)`],
      };
    }
    if (/fm480/.test(k)) {
      return {
        badge: '🟢 產線 SCRIPTS + Ver1.65 已驗證',
        presets: [
          { lbl: '🔎 觸發條碼掃描 (FSCAN 60s / 15碼)', tag: '🟢 產線實戰', patch: { fm_timeout: '60000', fm_len: '15', title_name: 'FM480 Barcode Scan' } },
        ],
        verifiedCmds: [`:Dev.FSCAN,"60000","15" (🟢 產線實戰 + Ver1.65)`],
      };
    }
    if (/qrdecode/.test(k)) {
      return {
        badge: '🟢 產線 SCRIPTS + Ver1.65 已驗證',
        presets: [
          { lbl: '📷 解析圖片 QR Code (:Dev.DECQR)', tag: '🟢 產線實戰', patch: { qr_img_path: 'D:\\362CVA\\QRcode1.jpg', title_name: 'QRDecode Check' } },
        ],
        verifiedCmds: [`:Dev.DECQR,"D:\\362CVA\\QRcode1.jpg" (🟢 產線實戰 + Ver1.65)`],
      };
    }
    if (/scpicontroller/.test(k)) {
      return {
        badge: '🟢 產線＋本機 SCPI_Controller.dll',
        presets: [
          { lbl: '🔎 SCPI 查詢數值 (:Dev.Query,"READ?")', tag: '🟢 Ver1.65 文件', patch: { subdev_cmd: ':Dev.Query,"READ?"', title_name: 'SCPI Query READ?' } },
          { lbl: '⚡ SCPI 送電 12V/1.5A (:Dev.Set)', tag: '🟢 Ver1.65 文件', patch: { subdev_cmd: ':Dev.Set,"12","1.5","ON"', title_name: 'SCPI Set 12V' } },
        ],
        verifiedCmds: [`:Dev.Query,"READ?" / :Dev.Set,"12","1.5","ON" (🟢 SCPI_Controller.dll + Ver1.65)`],
      };
    }
    if (/devuart|transmitter|devqueue/.test(k)) {
      return {
        badge: '🔵 本機實機 DLL＋產線通訊實戰',
        presets: [
          { lbl: '⚡ 套用標準實機範例指令', tag: '🔵 實機驗證', patch: { subdev_cmd: /devuart/.test(k) ? ':sDev.Announce,"SAT{1},start"' : (/transmitter/.test(k) ? ':sDev.TCP_Transfer,"PING"' : ':sDev.OnOff,"ON"'), title_name: `${nm} Standard` } },
        ],
        verifiedCmds: [/devuart/.test(k) ? `:sDev.Announce / :sDev.Send / :sDev.OpenUart (🟢 Peter FWDL)` : `:sDev.TCP_Transfer / Queue Sync (🔵 本機 DLL)`],
      };
    }
    return null;
  }

  window.bbApplyVerifiedPreset = function (idx, presetIdx) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const spec = _getVerifiedWizardSpec(it.config.inst_name || '');
    const p = spec && spec.presets && spec.presets[presetIdx];
    if (!p) return;
    Object.keys(p.patch || {}).forEach(k => { it.config[k] = JSON.parse(JSON.stringify(p.patch[k])); });
    it.configured = true;
    bbRender();
  };

  function _dmmDefaultRowForMode(fn, ch, idxNum) {
    const f = String(fn || 'MSVOLT').toUpperCase();
    const n = (idxNum || 0) + 1;
    if (f === 'MSCURR' || f === 'DCI') return { func: f, ch: ch || '1', name: `DMM_Curr_${n}`, dl: '0.05', ul: '0.80' };
    if (f === 'MSRES' || f === 'RES') return { func: f, ch: ch || '1', name: `DMM_Res_${n}`, dl: '9500', ul: '10500' };
    if (f === 'MSFREQ' || f === 'FREQ') return { func: f, ch: ch || '1', name: `DMM_Freq_${n}`, dl: '990', ul: '1010' };
    if (f === 'ACV') return { func: f, ch: ch || '1', name: `DMM_ACV_${n}`, dl: '1.0', ul: '2.0' };
    return { func: f, ch: ch || '1', name: `DMM_Volt_${n}`, dl: '3.15', ul: '3.45' };
  }

  function _ensureDmmItems(c, selectedName) {
    const is34401 = /agilent34401/i.test(selectedName);
    const isMda = /mda2700|keithley2700/i.test(selectedName);
    const defFn = c.dmm_func || (is34401 ? 'MSVOLT' : 'DCV');
    const defCh = c.dmm_ch || (isMda ? '101' : '1');
    if (!Array.isArray(c.dmm_items) || !c.dmm_items.length) {
      c.dmm_items = [{
        func: defFn,
        ch: defCh,
        name: isMda ? `CH${defCh}_${defFn}` : 'gDmmVal',
        dl: c.dl_val || '3.15',
        ul: c.ul_val || '3.45',
      }];
    }
    return c.dmm_items;
  }

  window.bbDmmToggleModeCheck = function (idx, fn, checked) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const nm = it.config.inst_name || 'Agilent34401A';
    const isMda = /mda2700|keithley2700/i.test(nm);
    const items = _ensureDmmItems(it.config, nm);
    if (checked) {
      if (!items.some(r => String(r.func).toUpperCase() === fn)) {
        const nextCh = isMda ? String(101 + items.length) : '1';
        items.push(_dmmDefaultRowForMode(fn, nextCh, items.length));
      }
    } else if (items.length > 1) {
      it.config.dmm_items = items.filter(r => String(r.func).toUpperCase() !== fn);
    }
    it.config.dmm_verified = /agilent34401|mda2700|keithley2700/i.test(nm);
    it.config.dmm_func = (it.config.dmm_items[0] && it.config.dmm_items[0].func) || fn;
    it.configured = true;
    bbRender();
  };

  window.bbDmmAddRow = function (idx, presetFn = '') {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const nm = it.config.inst_name || 'Agilent34401A';
    const is34401 = /agilent34401/i.test(nm);
    const isMda = /mda2700|keithley2700/i.test(nm);
    const items = _ensureDmmItems(it.config, nm);
    const fn = presetFn || (is34401 ? 'MSVOLT' : 'DCV');
    const nextCh = isMda ? String(101 + items.length) : '1';
    items.push(_dmmDefaultRowForMode(fn, nextCh, items.length));
    it.config.dmm_verified = /agilent34401|mda2700|keithley2700/i.test(nm);
    it.configured = true;
    bbRender();
  };

  window.bbDmmQuickCombo = function (idx, comboKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const nm = it.config.inst_name || 'Agilent34401A';
    const is34401 = /agilent34401/i.test(nm);
    it.config.dmm_verified = /agilent34401|mda2700|keithley2700/i.test(nm);
    if (comboKey === 'all_vir') {
      const fV = is34401 ? 'MSVOLT' : 'DCV';
      const fC = is34401 ? 'MSCURR' : 'DCI';
      const fR = is34401 ? 'MSRES' : 'RES';
      it.config.dmm_items = [
        { func: fV, ch: '1', name: 'DMM_DCVolt', dl: '3.15', ul: '3.45' },
        { func: fC, ch: '1', name: 'DMM_DCCurr', dl: '0.05', ul: '0.80' },
        { func: fR, ch: '1', name: 'DMM_Res', dl: '9500', ul: '10500' },
      ];
    } else if (comboKey === 'mda_3rail') {
      it.config.dmm_items = [
        { func: 'DCV', ch: '101', name: 'CH101_5V', dl: '4.75', ul: '5.25' },
        { func: 'DCV', ch: '102', name: 'CH102_3V3', dl: '3.15', ul: '3.45' },
        { func: 'DCV', ch: '103', name: 'CH103_1V8', dl: '1.70', ul: '1.90' },
      ];
    } else if (comboKey === 'reset_single') {
      const defFn = is34401 ? 'MSVOLT' : 'DCV';
      const defCh = /2700/i.test(nm) ? '101' : '1';
      it.config.dmm_items = [{ func: defFn, ch: defCh, name: 'gDmmVal', dl: '3.15', ul: '3.45' }];
    }
    it.config.dmm_func = it.config.dmm_items[0].func;
    it.config.dmm_ch = it.config.dmm_items[0].ch;
    it.configured = true;
    bbRender();
  };

  function _ensureLedItems(c) {
    if (!Array.isArray(c.led_items) || !c.led_items.length) {
      c.led_items = [{
        ch: String(c.led_ch || '01').padStart(2, '0'),
        label: 'LED Ch' + String(c.led_ch || '01').padStart(2, '0'),
        wave_dl: c.dl_val || '515',
        wave_ul: c.ul_val || '535',
        int_min: c.led_int_min || '1000',
        int_max: c.led_int_max || '99999',
      }];
    }
    return c.led_items;
  }

  window.bbFeasaAddColor = function (idx, colorKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const items = _ensureLedItems(it.config);
    const map = {
      green: ['Green LED', '515', '535'],
      red: ['Red LED', '620', '645'],
      blue: ['Blue LED', '455', '480'],
      amber: ['Amber LED', '580', '600'],
      white: ['White LED', '440', '650'],
    };
    if (colorKey === 'rgb') {
      it.config.led_items = [
        { ch: '01', label: 'Red LED', wave_dl: '620', wave_ul: '645', int_min: '1000', int_max: '99999' },
        { ch: '02', label: 'Green LED', wave_dl: '515', wave_ul: '535', int_min: '1000', int_max: '99999' },
        { ch: '03', label: 'Blue LED', wave_dl: '455', wave_ul: '480', int_min: '1000', int_max: '99999' },
      ];
      it.config.title_name = 'Feasa RGB 3-LED Check';
    } else {
      const m = map[colorKey] || map.green;
      const nextCh = String(items.length + 1).padStart(2, '0');
      items.push({ ch: nextCh, label: m[0], wave_dl: m[1], wave_ul: m[2], int_min: '1000', int_max: '99999' });
    }
    it.configured = true;
    bbRender();
  };

  function _ensurePmItems(c) {
    if (!Array.isArray(c.pm_items) || !c.pm_items.length) {
      c.pm_items = [{ freq: String(c.pm_freq || '2437'), loss: String(c.pm_loss || '0.5'), dl: String(c.dl_val || '12.0'), ul: String(c.ul_val || '18.0') }];
    }
    return c.pm_items;
  }

  window.bbPmQuickCombo = function (idx, combo) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const items = _ensurePmItems(it.config);
    if (combo === '24g_3ch') {
      it.config.pm_items = [
        { freq: '2412', loss: '0.5', dl: '12.0', ul: '18.0' },
        { freq: '2437', loss: '0.5', dl: '12.0', ul: '18.0' },
        { freq: '2462', loss: '0.5', dl: '12.0', ul: '18.0' },
      ];
    } else if (combo === 'dual_band') {
      it.config.pm_items = [
        { freq: '2437', loss: '0.5', dl: '12.0', ul: '18.0' },
        { freq: '5180', loss: '0.8', dl: '10.0', ul: '17.0' },
      ];
    } else {
      items.push({ freq: '5180', loss: '0.8', dl: '10.0', ul: '17.0' });
    }
    it.configured = true;
    bbRender();
  };

  function _ensureRstItems(c) {
    if (!Array.isArray(c.rst_items) || !c.rst_items.length) {
      const rstDrv = c.rst_driver_mode || 'main';
      c.rst_items = [{
        ts_phase: c.ts_phase || (rstDrv === 'main' ? 'SPK' : 'RECMIC'),
        return_item: c.return_item || 'Freqresp -SPK-in1,0',
        ret_var: c.ret_var || 'TS_SPL',
        dl: c.dl_val || '50.0',
        ul: c.ul_val || '105.0',
      }];
    }
    return c.rst_items;
  }

  window.bbRstQuickCombo = function (idx, combo) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const items = _ensureRstItems(it.config);
    if (combo === 'spk_mic') {
      it.config.rst_items = [
        { ts_phase: 'SPK', return_item: 'Freqresp -SPK-in1,0', ret_var: 'TS_SPK', dl: '50.0', ul: '105.0' },
        { ts_phase: 'MIC1', return_item: 'Freqresp -MIC-in1,0', ret_var: 'TS_MIC1', dl: '50.0', ul: '105.0' },
      ];
    } else {
      items.push({ ts_phase: 'MIC1', return_item: 'Freqresp -MIC-in1,0', ret_var: `TS_SPL_${items.length + 1}`, dl: '50.0', ul: '105.0' });
    }
    it.configured = true;
    bbRender();
  };

  function _ensureScopeItems(c) {
    if (!Array.isArray(c.scope_items) || !c.scope_items.length) {
      c.scope_items = [{ ch: String(c.scope_ch || 'CH1'), func: String(c.scope_func || 'PK2PK'), dl: String(c.dl_val || '3.0'), ul: String(c.ul_val || '3.6') }];
    }
    return c.scope_items;
  }

  window.bbScopeQuickCombo = function (idx, combo) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const items = _ensureScopeItems(it.config);
    if (combo === 'vpp_freq') {
      it.config.scope_items = [
        { ch: 'CH1', func: 'PK2PK', dl: '3.0', ul: '3.6' },
        { ch: 'CH1', func: 'FREQ', dl: '990', ul: '1010' },
      ];
    } else {
      const nextCh = `CH${Math.min(4, items.length + 1)}`;
      items.push({ ch: nextCh, func: 'PK2PK', dl: '3.0', ul: '3.6' });
    }
    it.configured = true;
    bbRender();
  };

  function _ensurePsuItems(c, selectedName) {
    const isPs2005 = /ps2005/i.test(selectedName || '');
    const pv = String(c.pwr_volt || '12').trim() || '12';
    const pc = String(c.pwr_curr || (isPs2005 ? '4' : '2')).trim() || (isPs2005 ? '4' : '2');
    const pw = String(c.pwr_wait_ms || '500').trim() || '500';
    if (!Array.isArray(c.psu_items) || !c.psu_items.length) {
      c.psu_items = [
        { cmd: 'seton', volt: pv, curr: pc, wait_ms: pw },
        { cmd: 'mscurr', name: 'gCurr', dl: String(c.dl_val || '0.15'), ul: String(c.ul_val || '2.0'), cnt: String(c.pwr_sample_cnt || '') },
      ];
      if (c.pwr_action === 'msvolt') {
        c.psu_items[1] = { cmd: 'msvolt', name: 'gVolt', dl: String(c.dl_val || '11.4'), ul: String(c.ul_val || '12.6'), cnt: '' };
      }
      if (c.pwr_auto_off) {
        c.psu_items.push({ cmd: 'off' });
      }
    }
    return c.psu_items;
  }

  window.bbPsuSetAction = function (idx, act) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config.pwr_action = act;
    it.config.psu_multi_enabled = (act === 'multi');
    if (act === 'multi') _ensurePsuItems(it.config, it.config.inst_name || 'PS2005');
    it.configured = true;
    bbRender();
  };

  window.bbPsuQuickCombo = function (idx, comboKey) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const nm = it.config.inst_name || 'PS2005';
    const isPs2005 = /ps2005/i.test(nm);
    const pv = String(it.config.pwr_volt || '12').trim() || '12';
    const pc = String(it.config.pwr_curr || (isPs2005 ? '4' : '2')).trim() || (isPs2005 ? '4' : '2');
    const pw = String(it.config.pwr_wait_ms || '500').trim() || '500';
    it.config.pwr_action = 'multi';
    it.config.psu_multi_enabled = true;
    if (comboKey === 'vi_both') {
      it.config.psu_items = [
        { cmd: 'seton', volt: pv, curr: pc, wait_ms: pw },
        { cmd: 'mscurr', name: 'gCurr', dl: '0.15', ul: '2.0', cnt: '' },
        { cmd: 'msvolt', name: 'gVolt', dl: '11.4', ul: '12.6', cnt: '' },
      ];
      it.config.title_name = `${nm} Power On V+I Check`;
    } else if (comboKey === 'dual_rail_5_12') {
      it.config.psu_items = [
        { cmd: 'seton', volt: '5', curr: pc, wait_ms: '500' },
        { cmd: 'msvolt', name: 'V_5V', dl: '4.75', ul: '5.25', cnt: '' },
        { cmd: 'mscurr', name: 'I_5V', dl: '0.05', ul: '1.5', cnt: '' },
        { cmd: 'seton', volt: '12', curr: pc, wait_ms: '500' },
        { cmd: 'msvolt', name: 'V_12V', dl: '11.4', ul: '12.6', cnt: '' },
        { cmd: 'mscurr', name: 'I_12V', dl: '0.15', ul: '2.0', cnt: '' },
        { cmd: 'off' },
      ];
      it.config.title_name = `${nm} 5V & 12V Sweep V+I`;
    }
    it.configured = true;
    bbRender();
  };

  window.bbPsuAddRow = function (idx, cmdKind) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    const nm = it.config.inst_name || 'PS2005';
    const items = _ensurePsuItems(it.config, nm);
    it.config.pwr_action = 'multi';
    it.config.psu_multi_enabled = true;
    const n = items.length + 1;
    if (cmdKind === 'msvolt') {
      const pv = parseFloat(it.config.pwr_volt || '12') || 12;
      items.push({ cmd: 'msvolt', name: `gVolt_${n}`, dl: (pv * 0.95).toFixed(2), ul: (pv * 1.05).toFixed(2), cnt: '' });
    } else if (cmdKind === 'mscurr') {
      items.push({ cmd: 'mscurr', name: `gCurr_${n}`, dl: '0.15', ul: '2.0', cnt: '' });
    } else if (cmdKind === 'seton') {
      items.push({ cmd: 'seton', volt: String(it.config.pwr_volt || '12'), curr: String(it.config.pwr_curr || '4'), wait_ms: '500' });
    } else if (cmdKind === 'delay') {
      items.push({ cmd: 'delay', wait_ms: '500' });
    } else if (cmdKind === 'off') {
      items.push({ cmd: 'off' });
    }
    it.configured = true;
    bbRender();
  };

  window.bbPsuUpdateVoltCurrLive = function (idx, field, val) {
    const it = window.bbGetBlockByNavIdx(idx);
    if (!it) return;
    it.config = it.config || {};
    it.config[field] = val;
    it.configured = true;
    const vEl = document.getElementById(`bbPsuLcdVolt_${idx}`);
    if (vEl && field === 'pwr_volt') vEl.textContent = `${val || '0'} V`;
    const cEl = document.getElementById(`bbPsuLcdCurr_${idx}`);
    if (cEl && field === 'pwr_curr') cEl.textContent = `${val || '0'} A`;
    const iniBox = document.getElementById('bbLinkedIniBadgeBox');
    if (iniBox) iniBox.innerHTML = _renderLinkedIniBadge(it, idx);
    if (typeof window.bbRefreshLiveScriptPreview === 'function') window.bbRefreshLiveScriptPreview(idx);
  };

  function _renderInstScheduledSummary(c, selectedName, hmiKind) {
    const rows = [];
    if (hmiKind === 'ni6009') {
      (c.channels || []).forEach(ch => {
        rows.push({ kind: 'Voltage (NI)', target: `AI${ch.ch}`, varName: `$${ch.name}`, range: `${ch.dl} ~ ${ch.ul} V` });
      });
    } else if (hmiKind === 'dmm') {
      _ensureDmmItems(c, selectedName).forEach(dm => {
        rows.push({ kind: dm.func || 'MSVOLT', target: `CH ${dm.ch || '1'}`, varName: `$${dm.name || 'gDmmVal'}`, range: `${dm.dl} ~ ${dm.ul}` });
      });
    } else if (hmiKind === 'feasa') {
      _ensureLedItems(c).forEach(ld => {
        rows.push({ kind: 'LED Capture', target: `Ch ${ld.ch} (${ld.label || ''})`, varName: `$LED_Wave`, range: `${ld.wave_dl} ~ ${ld.wave_ul} nm` });
      });
    } else if (hmiKind === 'rst') {
      _ensureRstItems(c).forEach(rm => {
        rows.push({ kind: `Acoustic (${rm.ts_phase})`, target: rm.return_item || rm.ts_phase, varName: `$${rm.ret_var}`, range: `${rm.dl} ~ ${rm.ul}` });
      });
    } else if (hmiKind === 'rf_pmeter') {
      _ensurePmItems(c).forEach((pm, i) => {
        rows.push({ kind: 'RF Power', target: `${pm.freq} MHz (Loss ${pm.loss})`, varName: `$gRfPwr_${i + 1}`, range: `${pm.dl} ~ ${pm.ul} dBm` });
      });
    } else if (hmiKind === 'scope') {
      _ensureScopeItems(c).forEach((sc, i) => {
        rows.push({ kind: `Scope ${sc.func}`, target: sc.ch, varName: `$gScopeVal_${i + 1}`, range: `${sc.dl} ~ ${sc.ul}` });
      });
    } else if (hmiKind === 'psu') {
      const pAct = String(c.pwr_action || 'mscurr').toLowerCase();
      if (Array.isArray(c.psu_items) && c.psu_items.length && (pAct === 'multi' || c.psu_multi_enabled)) {
        c.psu_items.forEach(pi => {
          const cmd = String(pi.cmd || 'mscurr').toLowerCase();
          if (cmd === 'seton') rows.push({ kind: '送電 SetON', target: `${pi.volt}V / ${pi.curr}A (等 ${pi.wait_ms || 0}ms)`, varName: '-', range: 'ON' });
          else if (cmd === 'mscurr') rows.push({ kind: '量電流 MSCurr', target: pi.cnt ? `平均 ${pi.cnt} 次` : '單次', varName: `$${pi.name || 'gCurr'}`, range: `${pi.dl} ~ ${pi.ul} A` });
          else if (cmd === 'msvolt' || cmd === 'mvolt') rows.push({ kind: '量電壓 MSVolt', target: '輸出端', varName: `$${pi.name || 'gVolt'}`, range: `${pi.dl} ~ ${pi.ul} V` });
          else if (cmd === 'delay') rows.push({ kind: '等待 Delay', target: `${pi.wait_ms || 500} ms`, varName: '-', range: '-' });
          else if (cmd === 'off') rows.push({ kind: '關電 OFF', target: 'OutOnOff OFF', varName: '-', range: 'OFF' });
        });
      } else if (pAct === 'mscurr' || pAct === 'mcurr') {
        rows.push({ kind: '送電 SetON', target: `${c.pwr_volt || 12}V / ${c.pwr_curr || 4}A`, varName: '-', range: `Wait ${c.pwr_wait_ms || 500}ms` });
        rows.push({ kind: '量電流 MSCurr', target: c.pwr_sample_cnt ? `平均 ${c.pwr_sample_cnt} 次` : '單次', varName: '$gCurr', range: `${c.dl_val || '0.15'} ~ ${c.ul_val || '2.0'} A` });
        if (c.pwr_auto_off) rows.push({ kind: '自動關電 OFF', target: 'OutOnOff OFF', varName: '-', range: 'OFF' });
      } else if (pAct === 'msvolt') {
        rows.push({ kind: '送電 SetON', target: `${c.pwr_volt || 12}V / ${c.pwr_curr || 4}A`, varName: '-', range: `Wait ${c.pwr_wait_ms || 500}ms` });
        rows.push({ kind: '量電壓 MSVolt', target: '輸出端', varName: '$gVolt', range: `${c.dl_val || '11.4'} ~ ${c.ul_val || '12.6'} V` });
      }
    }
    if (!rows.length) return '';
    const isMany = rows.length > 3;
    const isExpanded = !!BB_STATE.instSummaryShowAll;
    const visible = (isMany && !isExpanded) ? rows.slice(0, 3) : rows;
    const titleHtml = `<span style="font-size:0.93rem; font-weight:900; color:#1E40AF;">📋 已排定測試項目清單（共 ${rows.length} 項${isMany ? ' · 預設摺疊顯示前 3 項' : ''}）</span>`;
    const summaryHtml = rows.slice(0, 2).map(r => `${r.kind}:${r.target}`).join(' / ') + (rows.length > 2 ? ' …' : '');
    const bodyHtml = `
      <div style="overflow-x:auto;">
        <table class="mono" style="width:100%; border-collapse:collapse; font-size:0.84rem; background:#FFFFFF;">
          <thead>
            <tr style="background:#EFF6FF; color:#1E3A8A; text-align:left;">
              <th style="padding:4px 8px; border:1px solid #BFDBFE;">#</th>
              <th style="padding:4px 8px; border:1px solid #BFDBFE;">測試動作</th>
              <th style="padding:4px 8px; border:1px solid #BFDBFE;">通道 / 對象</th>
              <th style="padding:4px 8px; border:1px solid #BFDBFE;">回傳變數</th>
              <th style="padding:4px 8px; border:1px solid #BFDBFE;">規格上下限</th>
            </tr>
          </thead>
          <tbody>
            ${visible.map((r, ri) => `
              <tr>
                <td style="padding:3px 8px; border:1px solid #E2E8F0; font-weight:800;">${ri + 1}</td>
                <td style="padding:3px 8px; border:1px solid #E2E8F0; font-weight:700; color:#0F172A;">${_esc(r.kind)}</td>
                <td style="padding:3px 8px; border:1px solid #E2E8F0; color:#334155;">${_esc(r.target)}</td>
                <td style="padding:3px 8px; border:1px solid #E2E8F0; color:#B45309; font-weight:700;">${_esc(r.varName)}</td>
                <td style="padding:3px 8px; border:1px solid #E2E8F0; color:#0369A1;">${_esc(r.range)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${isMany ? `
        <div style="margin-top:6px; text-align:right;">
          <button type="button" class="bb-hmi-btn" style="padding:3px 10px; font-size:0.82rem;" onclick="BB_STATE.instSummaryShowAll=!BB_STATE.instSummaryShowAll; bbRender();">
            ${isExpanded ? '▲ 收合僅看前 3 項' : `▼ 展開檢視全部 ${rows.length} 項（已摺疊 ${rows.length - 3} 項）`}
          </button>
        </div>
      ` : ''}
    `;
    return _bbRenderStyleCAccordion('instSummaryOpen', titleHtml, summaryHtml, bodyHtml, {
      accentClass: 'accent-sky',
      style: 'margin-top:4px;'
    });
  }

  function _wrapInstHmiWithVerifiedWizard(idx, c, selectedName, hmiKind, hmiHtml) {
    if (hmiKind === 'rf') return hmiHtml;
    const hmiPhotoGallery = {
      ni6008: [['/images/NI6008.png', 'NI USB-6008'], ['/images/NI6009.png', 'NI USB-6009 (14-bit)']],
      agilent34401a: [['/images/Agilent34401A.png', 'Agilent 34401A 6½ 位數電錶']],
      keithley2700: [['/images/Keithley2700.png', 'Keithley 2700 多通道擷取電錶']],
      mda2700: [['/images/MDA2700.png', 'Keithley 2700 / MDA2700']],
      gdm906x: [['/images/GDM906x.png', 'GW Instek GDM-9060 數位電錶']],
      daq970a: [['/images/DAQ970A.png', 'Keysight DAQ970A 資料擷取系統']],
      scptds3014b: [['/images/ScpTDS3014B.png', 'Tektronix TDS3014B 前面板'], ['/images/ScpTDS3014B_Back.png', '後面板 (GPIB / RS-232)']],
      pph1503: [['/images/PPH1503.png', 'GW Instek PPH-1503 高精度電源']],
      pss1503: [['/images/PSS1503.png', 'GW Instek PPH-1503 / PSS-1503']],
      ps2005: [['/images/PS2005.png', '固緯 GW Instek PSS-2005 程控電源']],
      vnxrfsw: [['/images/vnxRFSW.png', 'Vaunix Lab Brick USB RF Switch']],
      chroma6150x: [['/images/Chroma6150x.png', 'Chroma 61504 AC 電源前面板'], ['/images/Chroma6150x_Back.png', '後面板 (GPIB / RS-232 / Terminal)']],
      chroma6310a: [['/images/Chroma6310A.png', 'Chroma 6314A / 63102A / 63103A 電子負載']],
      redrat: [['/images/Redrat.png', 'RedRat3 USB IR Blaster']],
      feasaled: [['/images/FeasaLED.png', 'Feasa LED Analyser']],
    };
    const showTopPhotoStrip = !['rf_pmeter', 'spec_analyzer', 'rf_switch'].includes(hmiKind);
    const photos = showTopPhotoStrip ? (hmiPhotoGallery[String(selectedName || '').trim().toLowerCase()] || []) : [];
    const photoStripHtml = photos.length ? `
      <div style="display:grid; grid-template-columns:repeat(${photos.length > 1 ? 2 : 1}, minmax(0, 1fr)); gap:10px; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:9px; padding:10px;">
        ${photos.map(([src, cap]) => `
          <div style="background:#FFFFFF; border:1px solid #E2E8F0; border-radius:8px; padding:6px; text-align:center;">
            <img src="${src}" alt="${_esc(cap)}" style="max-width:100%; height:115px; object-fit:contain; display:block; margin:0 auto;">
            <div style="font-size:0.8rem; font-weight:800; color:#475569; margin-top:4px;">${_esc(cap)}</div>
          </div>
        `).join('')}
      </div>
    ` : '';

    const verified = _isInstVerified(selectedName);
    if (!verified) {
      return `
        <div style="background:#FEF2F2; border:2px solid #DC2626; border-radius:9px; padding:10px 14px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:4px;">
          <span style="font-size:1.5rem; font-weight:900; color:#DC2626; line-height:1;">✖</span>
          <div style="flex:1; min-width:220px;">
            <div style="font-weight:900; color:#991B1B; font-size:0.96rem;">待補充實戰 Script（未進入實機驗證區）</div>
            <div style="font-size:0.86rem; color:#7F1D1D;">本機 <code>Device\\</code> 無此 DLL，且 94 份產線 SCRIPT 皆未出現過真實測試流程；下方僅為占位預留格式，<b>待取得實戰 SCRIPT 或用 DLLtest.exe 核對後再補齊一鍵精靈</b>。</div>
          </div>
        </div>
        ${photoStripHtml}
        ${hmiHtml}
      `;
    }
    const spec = _getVerifiedWizardSpec(selectedName);
    const summaryCardHtml = _renderInstScheduledSummary(c, selectedName, hmiKind);
    if (!spec) return `${photoStripHtml}${hmiHtml}${summaryCardHtml}`;
    return `
      ${photoStripHtml}
      <div style="background:linear-gradient(135deg, #F0FDF4 0%, #EFF6FF 100%); border:1.5px solid #16A34A; border-radius:10px; padding:10px 14px; display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
          <span style="font-weight:900; color:#166534; font-size:0.96rem;">⚡ 第一層・實證一鍵精靈（點下方情境大按鈕，立即帶入實戰會動的組合）</span>
          <span style="font-size:0.8rem; font-weight:900; padding:2px 9px; border-radius:999px; background:#DCFCE7; color:#166534; border:1px solid #86EFAC;">${_esc(spec.badge)}</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${spec.presets.map((p, pi) => `
            <button type="button" class="bb-hmi-btn"
              data-pop-tip="立即帶入「${_esc(p.lbl)}」真實測試參數"
              style="padding:7px 13px; background:#FFFFFF; border:1.5px solid #22C55E; color:#0F172A; display:inline-flex; align-items:center; gap:6px;"
              onclick="bbApplyVerifiedPreset(${idx},${pi})">
              <span>${_esc(p.lbl)}</span>
              <span style="font-size:0.76rem; font-weight:900; padding:1px 6px; border-radius:999px; background:#DCFCE7; color:#166534;">${_esc(p.tag)}</span>
            </button>
          `).join('')}
        </div>
        <details style="font-size:0.84rem; color:#334155;">
          <summary style="cursor:pointer; font-weight:800; color:#1E40AF;">🔍 第二層・展開檢視此機型已實證之真實指令清單（共 ${spec.verifiedCmds.length} 項・絕無 AI 臆測指令）</summary>
          <div style="margin-top:6px; display:flex; flex-direction:column; gap:4px; background:#FFFFFF; border:1px solid #CBD5E1; border-radius:7px; padding:8px 10px;">
            ${spec.verifiedCmds.map(cmd => `<div class="mono" style="font-size:0.82rem; color:#0F172A;">• ${_esc(cmd)}</div>`).join('')}
          </div>
        </details>
      </div>
      ${hmiHtml}
      ${summaryCardHtml}
    `;
  }

  window.bbSetRfIntentFilter = function (key) {
    BB_STATE.rfIntentFilter = key || 'all';
    bbRender();
  };

  window.bbOpenInstChooser = function (filterKey) {
    const cur = window.bbGetBlockByNavIdx(BB_STATE.selectedIdx);
    if (cur && cur.config && cur.config.rf_ui_tab === 'wiring') {
      cur.config.rf_ui_tab = 'test';
    }
    BB_STATE.instFilter = filterKey || 'USABLE';
    BB_STATE.instSearch = '';
    BB_STATE.instListCollapsed = false;
    bbRender();
  };

  function _renderQaBody(item, idx) {
    const c = item.config || {};
    const _qaEnt = _resolveNavEntry(idx);
    const showAdv = !!(item._showAdv || (_qaEnt && _qaEnt.parentGroup && _qaEnt.parentGroup._showAdv) || BB_STATE.qaShowAdv);
    switch (item.kind) {
      case 'start':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '專案、站別與測槽數設定', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px;">
                <label style="font-weight:800; font-size:0.93rem;">專案名稱 (Project)
                  <input value="${_esc(c.project || 'PEGA_NEW')}" oninput="bbUpdateField(${idx},'project',this.value)" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">測試站別 (Station)
                  <input value="${_esc(c.station || 'MB')}" oninput="bbUpdateField(${idx},'station',this.value)" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">幾槽並行測試 (DUTs)
                  <select onchange="bbUpdateField(${idx},'dut_count',parseInt(this.value,10)||1,true)" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <option value="1" ${Number(c.dut_count || 1) === 1 ? 'selected' : ''}>1 槽 (單板 LOAD_1=true)</option>
                    <option value="2" ${Number(c.dut_count) === 2 ? 'selected' : ''}>2 槽 (雙板同步)</option>
                    <option value="4" ${Number(c.dut_count) === 4 ? 'selected' : ''}>4 槽 (四板同步)</option>
                  </select>
                </label>
              </div>
            `, { subtitle: '決定建立測試站工作表名稱與 DUTs 欄位數量' })}
            ${showAdv ? _bbStepBox('STEP 2', '<span class="bb-adv-badge">⚙️ 進階設定</span> System.ini 開機環境預設值', `
              <div class="bb-adv-box" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
                <label style="font-size:0.93rem; font-weight:800; color:#1E293B;">System.ini DebugMode
                  <select onchange="bbUpdateField(${idx},'debug_mode',this.value,false)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF;">
                    <option value="1" ${String(c.debug_mode ?? '1') === '1' ? 'selected' : ''}>1（工程調試免驗證簽章）</option>
                    <option value="0" ${String(c.debug_mode) === '0' ? 'selected' : ''}>0（量產強制 Checksum 簽章）</option>
                  </select>
                </label>
                <label style="font-size:0.93rem; font-weight:800; color:#1E293B;">System.ini SFIS_Enable 預設
                  <select onchange="bbUpdateField(${idx},'sfis_enable',this.value,false)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF;">
                    <option value="0" ${String(c.sfis_enable ?? '0') === '0' ? 'selected' : ''}>0（離線單機）</option>
                    <option value="1" ${String(c.sfis_enable) === '1' ? 'selected' : ''}>1（連線產線 SFIS）</option>
                  </select>
                </label>
              </div>
            `, { tinted: true }) : ''}
          </div>
        `;

      case 'isn': {
        const bName = String(c.barcode_name != null ? c.barcode_name : 'ISN');
        const bLen = (c.isn_len !== undefined && c.isn_len !== null) ? String(c.isn_len) : '17';
        const bPat = (c.isn_pattern !== undefined && c.isn_pattern !== null) ? String(c.isn_pattern) : '[0-9A-F]';
        const previewStr = (bName === 'QRISN' && !bLen && !bPat) ? '{QRISN,,}' : `{  ${bName || 'ISN'},${bLen},${bPat}  }`;
        const is17Hex = (bName === 'ISN' && bLen === '17' && bPat === '[0-9A-F]' && !c.string_scan_enabled);
        const is15Num = (bName === 'ISN' && bLen === '15' && bPat === '[0-9]' && !c.string_scan_enabled);
        const is12Al = (bName === 'ISN' && bLen === '12' && bPat === '[0-9A-Z]' && !c.string_scan_enabled);
        const is3Tst = (bName === 'ISN' && bLen === '3' && bPat === '[0-9A-Z]' && !c.string_scan_enabled);
        const isQr = (bName === 'QRISN' && !bLen && !bPat);
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '設定條碼掃描開關', `
              <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-weight:800; font-size:0.94rem; color:#0F172A;">
                <input type="checkbox" ${c.enable_scan !== false ? 'checked' : ''} onchange="bbUpdateField(${idx},'enable_scan',this.checked,true)" style="width:16px; height:16px; cursor:pointer;">
                <span>啟用條碼槍掃描 ISN（若本工站無掃碼改由指令讀序號，請取消勾選）</span>
              </label>
            `, { subtitle: '控制 DUTs 工作表 ScanBarcode 規則' })}
            ${c.enable_scan !== false ? _bbStepBox('STEP 2', '條碼格式規則與即時預覽（產線常用 12 / 15 / 17 碼傳統條碼與 QR Code）', `
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                <button type="button" class="bb-hmi-btn ${is17Hex ? 'active' : ''}" onclick="bbSetIsnPreset(${idx},'17_hex')">📋 17 碼 Hex (ISN,17,[0-9A-F])</button>
                <button type="button" class="bb-hmi-btn ${is15Num ? 'active' : ''}" onclick="bbSetIsnPreset(${idx},'15_num')">📋 15 碼數字 (ISN,15,[0-9])</button>
                <button type="button" class="bb-hmi-btn ${is12Al ? 'active' : ''}" onclick="bbSetIsnPreset(${idx},'12_alnum')">📋 12 碼英數 (ISN,12,[0-9A-Z])</button>
                <button type="button" class="bb-hmi-btn ${is3Tst ? 'active' : ''}" onclick="bbSetIsnPreset(${idx},'3_test')">🧪 3 碼快速驗證 (ISN,3,[0-9A-Z])</button>
                <button type="button" class="bb-hmi-btn ${isQr ? 'active' : ''}" onclick="bbSetQrIsnPreset(${idx})">📷 {QRISN,,} QR 掃碼 ＋ StringScan 拆解 (11. LOCK)</button>
              </div>
              <div style="background:#EFF6FF; border:1px solid #93C5FD; border-radius:7px; padding:8px 11px; margin-bottom:10px; font-size:0.88rem; color:#1E3A8A; line-height:1.5;">
                <b>🔎 需要另外設定刷槍嗎？</b>
                一般產線使用的 <b>USB HID 鍵盤模擬刷槍</b>，插上電腦即可使用，<b>不需在腳本另外掛載儀器或設定刷槍</b>，只要在此調好長度與字元規則即可。僅當機台使用 <b>RS-232 串口固定式掃描器</b>（由程式下指令觸發如 <code>FM480</code>）時，才需要到 🧪 儀器掛載 <code>FM480</code>。
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:12px;">
                <label style="font-weight:800; font-size:0.93rem;">條碼欄位名稱 (Name)
                  <input value="${_esc(bName)}" oninput="bbUpdateIsnLive(${idx},'barcode_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">條碼位數 (Length，QRCode 可留空)
                  <input value="${_esc(bLen)}" placeholder="17 或留空" oninput="bbUpdateIsnLive(${idx},'isn_len',this.value.trim())" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">字元規則 (Pattern，QRCode 可留空)
                  <input value="${_esc(bPat)}" list="bbIsnPatList_${idx}" oninput="bbUpdateIsnLive(${idx},'isn_pattern',this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  <datalist id="bbIsnPatList_${idx}">
                    <option value="[0-9A-F]">[0-9A-F] 十六進位 (產線主力)</option>
                    <option value="[0-9A-Z]">[0-9A-Z] 大寫英數字</option>
                    <option value="[0-9]">[0-9] 純數字</option>
                    <option value="[0-9A-Za-z]">[0-9A-Za-z] 大小寫英數</option>
                  </datalist>
                </label>
                <div style="display:flex; flex-direction:column; justify-content:flex-end;">
                  <div style="font-weight:800; font-size:0.93rem; margin-bottom:4px;">ScanBarcode 即時預覽</div>
                  <div id="bbIsnRulePreview_${idx}" class="mono" style="background:#EFF6FF; border:1.5px solid #2563EB; color:#1E3A8A; font-weight:800; padding:7px 10px; border-radius:6px;">${_esc(previewStr)}</div>
                </div>
              </div>
              <div id="bbIsnRuleHint_${idx}" style="margin-top:8px; font-size:0.86rem; font-weight:700; color:#1E40AF; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:6px 10px;">
                ${(!bLen && !bPat)
                  ? '不限長度 QR / 複合條碼（常見於 11. LOCK，搭配下方 StringScan 依分隔符拆出多欄變數）'
                  : `傳統固定碼數條碼：掃碼必須滿 ${_esc(bLen || '不限')} 碼且符合 ${_esc(bPat || '任意字元')} 才允許開始測試`}
              </div>
              <div style="margin-top:10px; padding-top:8px; border-top:1px dashed #CBD5E1;">
                <label style="display:inline-flex; align-items:center; gap:7px; font-weight:800; font-size:0.9rem; cursor:pointer;">
                  <input type="checkbox" ${c.string_scan_enabled ? 'checked' : ''} onchange="bbUpdateField(${idx},'string_scan_enabled',this.checked,true)">
                  <span>附加 :Utility.StringScan 拆解複合條碼欄位（如 QR Code 含多段資訊）</span>
                </label>
                ${c.string_scan_enabled ? `
                  <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:8px;">
                    <label style="font-size:0.86rem; font-weight:700;">格式字串 (Format)
                      <input value="${_esc(c.string_scan_fmt || '-%en-%en-%en')}" oninput="bbUpdateField(${idx},'string_scan_fmt',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                    <label style="font-size:0.86rem; font-weight:700;">Ref 接收變數清單
                      <input value="${_esc(c.string_scan_ref || '$gL1;$gL2;$gL3;')}" oninput="bbUpdateField(${idx},'string_scan_ref',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                  </div>
                ` : ''}
              </div>
            `, { tinted: true }) : _bbStepBox('STEP 2', '免掃條碼說明', `
              <div style="font-size:0.93rem; color:#475569; font-weight:700;">
                ℹ️ 已設為<b>免掃條碼</b>（DUTs ScanBarcode 將留空），可於後續指令積木讀取產品序號後呼叫 <code>:ShowISN</code>。
              </div>
            `, { tinted: true })}
          </div>
        `;
      }

      case 'end':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🏁 測試流程終點與啟動選項', `
              <div style="font-size:0.93rem; color:#475569;">點擊右下角「完成設定，看總覽匯出」即可檢視全部步驟並產生測試包。</div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; align-items:start;">
                <div>
                  <label style="font-size:0.93rem; font-weight:800; color:#0F172A; display:block;">開啟 Centimani 主程式時如何選站？ (System.ini StationName)
                    <select onchange="BB_STATE.exportOpts.station_name_mode=this.value; bbUpdateField(${idx},'confirmed',true,true)" style="width:100%; margin-top:4px; padding:7px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                      <option value="fixed" ${BB_STATE.exportOpts.station_name_mode !== 'ask' ? 'selected' : ''}>固定單站：開程式直接進入本測試站（寫入 StationName=站名）</option>
                      <option value="ask" ${BB_STATE.exportOpts.station_name_mode === 'ask' ? 'selected' : ''}>多站切換：開程式先跳站別選單（StationName 留空）</option>
                    </select>
                  </label>
                  <div style="margin-top:6px; font-size:0.89rem; color:#475569; line-height:1.45; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:6px 10px;">
                    ${BB_STATE.exportOpts.station_name_mode === 'ask'
                      ? '• 若同一個 Excel 內含多個站別分頁（如 FT1＋FT2），打開程式會先彈窗讓作業員點選要測哪一站。'
                      : '• 作業員打開 Centimani.exe 就直接開始測這一站，不會多問一遍要測哪一站（產線單站最常用）。'}
                  </div>
                </div>
                <label class="bb-opt-pill ${BB_STATE.exportOpts.no_hw_phase_pause ? 'active' : ''}" style="padding:10px 14px; margin-top:24px;">
                  <input type="checkbox" ${BB_STATE.exportOpts.no_hw_phase_pause ? 'checked' : ''} onchange="BB_STATE.exportOpts.no_hw_phase_pause=this.checked; bbUpdateField(${idx},'confirmed',true,true)">
                  <span>⏸️ 無硬體試跑版 (儀器先設為 Phase = -1)</span>
                </label>
              </div>
            `)}
          </div>
        `;

      case 'sfis_route': {
        const hb = c.sfis_hmi_bundle;
        const hasBundle = !!(hb && Array.isArray(hb.items) && hb.items.length);
        const presets = (typeof SFIS_PLANT_PRESETS !== 'undefined' && Array.isArray(SFIS_PLANT_PRESETS)) ? SFIS_PLANT_PRESETS : [];
        const activePlantId = c.plant_id || (() => {
          const curUrl = String(c.weblink || '').trim().toLowerCase();
          const m = presets.find(p => {
            const eff = (typeof _getEffectivePlantUrl === 'function') ? _getEffectivePlantUrl(p.id) : p.url;
            return String(eff || p.url || '').trim().toLowerCase() === curUrl;
          });
          return m ? m.id : '';
        })();
        const isUnsaved = _bbGetSfisUnsavedFlag(c);
        const plantBtns = presets.map(p => {
          const isAct = activePlantId === p.id;
          return `<button type="button" class="bb-plant-pill ${isAct ? 'active' : ''}" data-pop-tip="${_esc(p.url || '')}" onclick="bbApplySfisPlantPreset(${idx}, '${_esc(p.id)}')">${isAct ? '✓ ' : ''}${_esc(p.label)}</button>`;
        }).join('');
        const chkEnabled = c.enable_chkroute !== false;
        const techSummary = `${c.use_phase0 !== false ? 'Phase 0 預檢' : 'Phase 1+'} · ${c.require_uart !== false ? '自動 :Disconnect UART' : '不自動斷線 UART'} · LoginID: ${c.login_id ? _esc(c.login_id) : '現場輸入'}`;
        return `
          <div style="display:flex; flex-direction:column; gap:26px;">
            ${hasBundle ? `
              <div style="background:#EEF2FF; border:1.5px solid #818CF8; border-radius:8px; padding:10px 12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                  <span style="font-weight:900; color:#312E81;">✅ 已從 SFIS 堆疊頁帶入 ${hb.items.length} 個步驟（廠區 TSP：<code>${_esc((hb.config && hb.config.tsp) || c.tsp || 'ATLAS,2')}</code>）</span>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn" style="padding:3px 9px; font-size:0.90rem; font-weight:800; background:#FFFFFF; border:1px solid #818CF8; color:#3730A3;" onclick="bbOpenFullSfisWorkspace(${idx})">✏️ 回堆疊頁修改</button>
                    <button type="button" class="btn" style="padding:3px 9px; font-size:0.90rem; background:#FFF; border:1px solid #FCA5A5; color:#B91C1C;" onclick="bbClearSfisBundle(${idx})">🧹 改回下方步驟卡</button>
                  </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${hb.items.map((st, si) => `<span class="mono" style="background:#FFFFFF; border:1px solid #C7D2FE; padding:3px 8px; border-radius:6px; font-size:0.90rem; font-weight:800; color:#1E293B;">#${si + 1} ${_esc(st.kind || 'step')}${st.field ? ` (${_esc(st.field)})` : ''}</span>`).join('')}
                </div>
              </div>
            ` : `
              <!-- 區塊 1｜切換是否連線 SFIS -->
              <div class="bb-chk-step-card">
                <div class="bb-chk-step-hdr">
                  <span class="bb-chk-step-title"><span class="bb-chk-step-num">STEP 1</span>切換 SFIS 執行模式</span>
                  <span style="font-size:0.88rem; color:#475569; font-weight:700;">決定 System.ini 內 <code>SFIS_Enable</code> 與 <code>DebugMode</code> 開關</span>
                </div>
                <div class="bb-chk-step-body">
                  <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <label class="bb-mode-pill ${c.sfis_mode !== 'online' ? 'is-offline' : ''}">
                      <input type="radio" name="bbSfisMode_${idx}" ${c.sfis_mode !== 'online' ? 'checked' : ''} onchange="bbUpdateField(${idx},'sfis_mode','offline',true)">
                      <span>🛠️ 工程調試離線模式 (SFIS_Enable=0 / DebugMode=1)</span>
                    </label>
                    <label class="bb-mode-pill ${c.sfis_mode === 'online' ? 'is-online' : ''}">
                      <input type="radio" name="bbSfisMode_${idx}" ${c.sfis_mode === 'online' ? 'checked' : ''} onchange="bbUpdateField(${idx},'sfis_mode','online',true)">
                      <span>🌐 產線正式過站模式 (SFIS_Enable=1)</span>
                    </label>
                  </div>
                </div>
              </div>

              <!-- 區塊 2｜選擇廠區自動帶入參數 -->
              <div class="bb-chk-step-card is-tinted">
                <div class="bb-chk-step-hdr">
                  <span class="bb-chk-step-title"><span class="bb-chk-step-num">STEP 2</span>點選廠區環境帶入 WebLink 與 TSP</span>
                  <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; font-size:0.92rem; color:#1E293B;">
                    <span>SFIS_TSP 路由代碼</span>
                    <input value="${_esc(c.tsp || 'PEGA,2')}" oninput="bbUpdateField(${idx},'tsp',this.value)" class="mono" style="width:128px; padding:4px 8px; border:1.5px solid #94A3B8; background:#FFFFFF; border-radius:6px; box-sizing:border-box;">
                  </label>
                </div>
                ${plantBtns ? `
                  <div class="bb-chk-step-body">
                    <div style="display:flex; flex-wrap:wrap; gap:7px;">
                      ${plantBtns}
                    </div>
                  </div>
                ` : ''}
              </div>

              <!-- 區塊 3｜:SfCheckRoute 檢核設定與 WebLink 實測/儲存 -->
              <div class="bb-chk-step-card">
                <div class="bb-chk-step-hdr">
                  <span class="bb-chk-step-title"><span class="bb-chk-step-num">STEP 3</span><code>:SfCheckRoute</code> 過站設定與網址實測</span>
                  <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; font-size:0.92rem; color:${chkEnabled ? '#1E3A8A' : '#64748B'}; cursor:pointer;">
                    <input type="checkbox" ${chkEnabled ? 'checked' : ''} onchange="bbUpdateField(${idx},'enable_chkroute',this.checked,true)">
                    <span>寫入 <code>:SfCheckRoute</code> 途程檢核列</span>
                  </label>
                </div>

                <div class="bb-chk-step-body">
                  <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:9px 12px; display:flex; flex-direction:column; gap:6px;">
                    ${chkEnabled ? `
                      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.91rem; font-weight:800; color:#334155;">Title:
                          <input value="${_esc(c.chkroute_title || '0,CheckRoute')}" oninput="bbUpdateField(${idx},'chkroute_title',this.value)" class="mono" style="width:136px; padding:4px 7px; border:1px solid #94A3B8; background:#FFFFFF; border-radius:5px;">
                        </label>
                        <span style="font-size:0.91rem; font-weight:800; color:#334155;">Send:
                          <code style="background:#EFF6FF; border:1px solid #93C5FD; color:#1E40AF; padding:3px 8px; border-radius:5px; font-weight:900;">:SfCheckRoute</code>
                        </span>
                        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.91rem; font-weight:800; color:#334155;">ExecMode:
                          <select onchange="bbUpdateField(${idx},'chkroute_exec_mode',this.value,true)" class="mono" style="padding:4px 7px; border:1px solid #94A3B8; background:#FFFFFF; border-radius:5px;">
                            <option value="8" ${(c.chkroute_exec_mode || '8') === '8' ? 'selected' : ''}>8 (過站失敗退回重掃)</option>
                            <option value="0" ${c.chkroute_exec_mode === '0' ? 'selected' : ''}>0 (一般同步執行)</option>
                          </select>
                        </label>
                        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.91rem; font-weight:800; color:#334155;">Waiting:
                          <input value="${_esc(c.chkroute_waiting || '2000')}" oninput="bbUpdateField(${idx},'chkroute_waiting',this.value)" class="mono" style="width:72px; padding:4px 7px; border:1px solid #94A3B8; background:#FFFFFF; border-radius:5px;"> ms
                        </label>
                      </div>
                    ` : `
                      <div style="font-size:0.92rem; color:#64748B; font-weight:700;">已停用 <code>:SfCheckRoute</code>（僅保留開局條碼顯示與 UART 斷線保護）。</div>
                    `}
                    <div style="font-size:0.89rem; color:#475569;">ℹ️ 開局 <code>:SfCheckRoute</code> 已由本積木自動寫入 Excel，無須另拉 <code>get_SFIS</code>（<code>get_SFIS</code> 僅於測試中需額外讀取 MAC1 / SNA / SSN 等欄位時使用）。</div>
                  </div>

                  <div style="display:flex; gap:8px; align-items:flex-end; flex-wrap:wrap;">
                    <label style="flex:1; min-width:260px; font-weight:800; font-size:0.93rem; color:#0F172A;">
                      <span>SFIS_WebLink 網址 (.asmx)</span>
                      <span id="bbSfisUnsavedHint_${idx}" style="display:${isUnsaved ? 'inline-block' : 'none'}; margin-left:8px; font-size:0.85rem; color:#B45309; background:#FEF3C7; border:1px solid #F59E0B; padding:1px 7px; border-radius:999px;">已手動修改（按右側 💾 可永久寫入廠區設定）</span>
                      <input value="${_esc(c.weblink || '')}" oninput="bbOnSfisWeblinkInput(${idx}, this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 9px; border:1.5px solid #94A3B8; background:#FFFFFF; border-radius:6px; box-sizing:border-box;">
                    </label>
                    <button type="button" class="bb-sfis-btn blue" data-pop-tip="向該 .asmx 網址發送測試連線，確認本機網路與廠區通道" onclick="bbTestSfisLink(${idx})">🔍 測連線</button>
                    <button type="button" class="bb-sfis-btn green" data-pop-tip="將目前 WebLink 與 TSP 永久儲存到所選廠區設定（或建立自訂廠區），重新開啟程式後仍保留" onclick="bbSaveSfisPlantUrl(${idx})">💾 儲存網址</button>
                  </div>
                  <div id="bbSfisLinkResult_${idx}" style="display:none; padding:7px 11px; border-radius:7px; border:1px solid #CBD5E1; font-size:0.93rem; font-weight:800;"></div>
                </div>
              </div>

              <!-- 區塊 4｜進階技術細項（預設摺疊） -->
              <details class="bb-tech-details" ${BB_STATE.chkRouteTechOpen ? 'open' : ''} ontoggle="BB_STATE.chkRouteTechOpen=this.open">
                <summary>
                  <span class="bb-chk-step-title">
                    <span class="bb-chk-step-num s4">STEP 4</span>
                    <span>進階技術細項（Phase 0 / UART 斷線 / LoginID / INI 連動預覽）</span>
                  </span>
                  <span style="display:inline-flex; align-items:center; gap:8px;">
                    <span style="font-size:0.88rem; color:#475569; font-weight:700;">${techSummary}</span>
                    <span class="bb-tech-arrow bb-tech-arrow-closed">▶ 點擊展開</span>
                    <span class="bb-tech-arrow bb-tech-arrow-open">▼ 點擊收合</span>
                  </span>
                </summary>
                <div class="bb-chk-step-body" style="gap:10px;">
                  <div style="display:flex; gap:14px; flex-wrap:wrap;">
                    <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.93rem; font-weight:800; color:#1E293B; cursor:pointer;">
                      <input type="checkbox" ${c.use_phase0 !== false ? 'checked' : ''} onchange="bbUpdateField(${idx},'use_phase0',this.checked,true)">
                      <span>放進 Phase 0 Pretest（不計 Cycle Time、失敗退回重掃條碼；取消則為 NormalTest Phase 1+）</span>
                    </label>
                    <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.93rem; font-weight:800; color:#1E293B; cursor:pointer;">
                      <input type="checkbox" ${c.require_uart !== false ? 'checked' : ''} onchange="bbUpdateField(${idx},'require_uart',this.checked,true)">
                      <span>自動確保並先 :Disconnect UART 埠</span>
                    </label>
                  </div>
                  <label style="max-width:300px; font-weight:800; font-size:0.93rem; color:#1E293B;">作業員 / 預設工號 (LoginID)
                    <input value="${_esc(c.login_id || '')}" placeholder="例 S09166390 (選填)" oninput="bbUpdateField(${idx},'login_id',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1px solid #94A3B8; background:#FFFFFF; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <div id="bbLinkedIniBadgeBox">${_renderLinkedIniBadge(item, idx)}</div>
                </div>
              </details>
            `}
          </div>
        `;
      }

      case 'comm_cmd': {
        const sim = _simulateExtract(c);
        const mainProtos = [
          ['uart', '🔌 UART 串口'],
          ['adb', '🤖 ADB 指令'],
          ['ssh', '🔐 SSH 連線']
        ];
        const extraProtos = [
          ['cmd', '💻 Windows CMD / APP'],
          ['util_cmd', '⚡ Utility.CMD (單次執行)'],
          ['telnet', '📡 Telnet']
        ];
        const extraActive = extraProtos.some(([v]) => c.protocol === v);
        const showExtraProto = !!BB_STATE.commMoreProtoOpen || extraActive;
        const multiCount = Array.isArray(c.multi_refs) ? c.multi_refs.length : 0;
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '選擇通訊方式與送出指令', `
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                ${mainProtos.map(([val, lbl]) => `
                  <button type="button" class="bb-opt-pill ${c.protocol === val ? 'active' : ''}" onclick="bbUpdateField(${idx},'protocol','${val}',true)">${lbl}</button>
                `).join('')}
                <button type="button" class="bb-opt-pill ${extraActive ? 'active' : ''}" style="border-style:dashed; color:#475569;" onclick="bbToggleCommMoreProto()">${showExtraProto ? '▾ 收合其他方式' : '▸ 更多方式 (CMD / Utility / Telnet)'}</button>
              </div>
              ${showExtraProto ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; padding:8px 10px; background:#F8FAFC; border:1px dashed #CBD5E1; border-radius:7px;">
                  ${extraProtos.map(([val, lbl]) => `
                    <button type="button" class="bb-opt-pill ${c.protocol === val ? 'active' : ''}" onclick="bbUpdateField(${idx},'protocol','${val}',true)">${lbl}</button>
                  `).join('')}
                </div>
              ` : ''}
              ${c.protocol === 'util_cmd' ? `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                  <label style="font-weight:800; font-size:1rem;">測項名稱 (Title)
                    <input value="${_esc(c.title || 'Utility CMD')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:1rem;">執行檔路徑 (支援 {0})
                    <input value="${_esc(c.cmd_exe || '{0}\\\\SPT_repeater.exe')}" oninput="bbUpdateField(${idx},'cmd_exe',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:1rem;">傳入參數 (支援 *(變數))
                    <input value="${_esc(c.cmd_args ?? '')}" oninput="bbUpdateField(${idx},'cmd_args',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:1rem;">顯示視窗 / 第5參數
                    <div style="display:flex; gap:5px; margin-top:3px;">
                      <select onchange="bbUpdateField(${idx},'cmd_show',this.value,true)" class="mono" style="flex:1; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                        <option value="ON" ${(c.cmd_show || 'ON') === 'ON' ? 'selected' : ''}>ON</option>
                        <option value="OFF" ${c.cmd_show === 'OFF' ? 'selected' : ''}>OFF</option>
                        <option value="" ${c.cmd_show === '' ? 'selected' : ''}>(精簡2參數)</option>
                      </select>
                      <input value="${_esc(c.cmd_extra ?? '5')}" placeholder="5" oninput="bbUpdateField(${idx},'cmd_extra',this.value)" class="mono" style="width:58px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                    </div>
                  </label>
                </div>
              ` : `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px;">
                  <label style="font-weight:800; font-size:1rem;">測項名稱 (Title)
                    <input value="${_esc(c.title || '')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:1rem;">下達指令 (Send)
                    <input value="${_esc(c.command || '')}" oninput="bbUpdateField(${idx},'command',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  ${c.protocol === 'uart' ? `
                    <label style="font-weight:800; font-size:1rem;">COM Port (DUT_UR1)
                      <input value="${_esc(c.port || 'COM4')}" oninput="bbUpdateField(${idx},'port',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                  ` : (c.protocol === 'ssh' || c.protocol === 'telnet') ? `
                    <label style="font-weight:800; font-size:1rem;">DUT IP / 帳號
                      <div style="display:flex; gap:4px; margin-top:3px;">
                        <input value="${_esc(c.dut_ip || '192.168.11.143')}" oninput="bbUpdateField(${idx},'dut_ip',this.value)" class="mono" style="flex:1.4; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; min-width:0;">
                        <input value="${_esc(c.ssh_user || 'root')}" oninput="bbUpdateField(${idx},'ssh_user',this.value)" class="mono" style="flex:0.8; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; min-width:0;">
                      </div>
                    </label>
                  ` : c.protocol === 'cmd' ? `
                    <label style="font-weight:800; font-size:1rem;">APP 通道別名 (預設 CmdConsole)
                      <input value="${_esc(c.app_alias || 'CmdConsole')}" list="bbAppAliasList_${idx}" oninput="bbUpdateField(${idx},'app_alias',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      <datalist id="bbAppAliasList_${idx}">
                        <option value="CmdConsole">CmdConsole</option>
                        <option value="CmdConsole2">CmdConsole2</option>
                        <option value="MtCmd">MtCmd (MediaTek CLI)</option>
                        <option value="STCmd">STCmd (STM32 CLI)</option>
                        <option value="ViCmd">ViCmd</option>
                      </datalist>
                    </label>
                  ` : ''}
                </div>
              `}
            `, {
              rightHtml: `
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span style="font-size:0.93rem; color:#475569; font-weight:700;">自動註冊 DUTs 與產生腳本</span>
                  <button type="button" class="bb-red-pill-btn" onclick="bbDuplicateNextCommBlock(${idx})" title="自動把目前指令與下一道指令包進同一個 📦 群組（共用同 1 個 Phase）">＋ 同 Phase 加指令</button>
                </div>
              `
            })}

            ${_bbStepBox('STEP 2', '回傳檢查與字串擷取設定', (() => {
              const scen = _detectCommScenario(c);
              const scenCards = [
                ['reply_only', '🔎 只看有沒有 PASS', '只要回傳包含關鍵字（如 PASS / OK）就算過關，不需擷取變數。'],
                ['prefix_str', '🏷️ 抓前綴關鍵字後的字', '例：version=1.0.0_release，抓取標籤後到換行前的文字。'],
                ['numeric_lim', '📊 抓數值並比上下限', '例：Temp=42.5，擷取數字後檢查是否落在 DL ~ UL 範圍。'],
                ['custom_auto', '🧪 貼 Log 反白自動推導', '貼上實機多行 Console 回傳，用滑鼠反白目標文字自動分析。']
              ];
              const passDesc = c.extract_mode === 'reply_only'
                ? `回傳含 "${_esc(c.reply_keyword || 'PASS')}" 即 PASS`
                : (c.val_type === '%s'
                    ? `$${_esc(c.var_name || 'DUT_FW')} = "${_esc(c.expect_min || '')}"`
                    : `$${_esc(c.var_name || 'DUT_FW')} 介於 ${_esc(c.expect_min || '0')} ~ ${_esc(c.expect_max || '0')}`);
              return `
                <!-- 方案 C｜4 種白話情境快選卡 -->
                <div class="bb-scen-grid">
                  ${scenCards.map(([sk, st, sd]) => `
                    <button type="button" class="bb-scen-card ${scen === sk ? 'active' : ''}" onclick="bbSelectCommScenario(${idx}, '${sk}')">
                      <div style="font-size:1rem; font-weight:900; color:#0F172A;">${st}</div>
                      <div style="font-size:0.93rem; color:#475569; line-height:1.42;">${sd}</div>
                    </button>
                  `).join('')}
                </div>

                ${c.extract_mode === 'reply_only' ? `
                  <!-- 精簡關鍵字檢查模式 -->
                  <div class="bb-flow-panel" style="gap:10px;">
                    <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                      <label style="font-weight:800; font-size:1rem; color:#0F172A;">期待待測物回傳要包含哪個關鍵字（寫進 Excel Reply 欄）：
                        <input value="${_esc(c.reply_keyword || 'PASS')}" oninput="bbUpdateField(${idx},'reply_keyword',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:190px; margin-left:6px; padding:6px 10px; border:1.5px solid #94A3B8; border-radius:6px;">
                      </label>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        ${['PASS', 'OK', 'Ready', '#'].map(kw => `
                          <button type="button" class="bb-opt-pill ${(c.reply_keyword || 'PASS') === kw ? 'active' : ''}" style="padding:4px 10px;" onclick="bbUpdateField(${idx},'reply_keyword','${kw}',true)">${kw}</button>
                        `).join('')}
                      </div>
                    </div>
                  </div>
                ` : `
                  <!-- 方案 B｜① 貼原文 ➔ ② 解剖切字邊界 ➔ ③ 存變數與 PASS 門檻 -->
                  <div class="bb-flow-3">
                    <!-- ① 貼上原文並標出目標 -->
                    <div class="bb-flow-panel">
                      <div style="display:flex; align-items:center; gap:7px; font-weight:900; font-size:1rem; color:#0F172A;">
                        <span class="bb-flow-num">1</span>
                        <span>貼上 Console 回傳並選目標</span>
                      </div>
                      <textarea id="bbSampleLog_${idx}" rows="3"
                        oninput="bbUpdateField(${idx},'sample_log',this.value); bbRefreshExtractPreview(${idx});"
                        onmouseup="bbOnLogMouseUp(${idx})"
                        class="mono" style="width:100%; padding:7px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box; font-size:1rem; line-height:1.45;">${_esc(c.sample_log || '')}</textarea>
                      <div style="display:flex; gap:6px; align-items:center;">
                        <input id="bbTargetTxt_${idx}" value="${_esc(item._lastTarget || '')}" placeholder="輸入或反白想抓的字 (例 1.0.0_release)" class="mono" style="flex:1; min-width:0; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-size:1rem;">
                        <button type="button" class="bb-sfis-btn blue" style="padding:6px 11px; font-size:0.96rem;" onclick="bbAutoInferExtract(${idx})">✨ 自動辨識</button>
                      </div>
                      ${(Array.isArray(item._extractCandidates) && item._extractCandidates.length) ? `
                        <div id="bbInferResultBox" style="display:flex; gap:5px; flex-wrap:wrap;">
                          ${item._extractCandidates.map((cd, ci) => `
                            <button type="button" onclick="bbApplyInferCandidate(${idx}, ${ci})" class="bb-opt-pill mono ${item._activeCandIdx === ci ? 'active' : ''}" style="padding:3px 8px; font-size:0.92rem;">${_esc(cd.label)}</button>
                          `).join('')}
                        </div>
                      ` : `<div id="bbInferResultBox" style="display:none;"></div>`}
                    </div>

                    <div class="bb-flow-arrow" aria-hidden="true">➔</div>

                    <!-- ② 確認切字解剖與邊界 -->
                    <div class="bb-flow-panel">
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                        <span style="display:inline-flex; align-items:center; gap:7px; font-weight:900; font-size:1rem; color:#0F172A;">
                          <span class="bb-flow-num">2</span>
                          <span>切字方式與邊界</span>
                        </span>
                        <select onchange="bbUpdateField(${idx},'extract_mode',this.value,true)" style="padding:3px 7px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.95rem; font-weight:800;">
                          <option value="within" ${c.extract_mode !== 'split' && c.extract_mode !== 'sub' ? 'selected' : ''}>頭尾夾字 (WithinString)</option>
                          <option value="split" ${c.extract_mode === 'split' ? 'selected' : ''}>符號分段 (SplitString)</option>
                          <option value="sub" ${c.extract_mode === 'sub' ? 'selected' : ''}>定長切字 (SubString)</option>
                        </select>
                      </div>
                      <div id="bbExtractAnatomy_${idx}" class="bb-anatomy">${_buildExtractAnatomyHtml(c, sim)}</div>
                      <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
                        ${c.extract_mode === 'split' ? `
                          <label style="font-size:0.96rem; font-weight:800;">分隔符號
                            <input value="${_esc(c.split_sep || ':')}" oninput="bbUpdateField(${idx},'split_sep',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                          </label>
                          <label style="font-size:0.96rem; font-weight:800;">取第幾段 (0起算)
                            <input type="number" value="${_esc(c.split_idx || '1')}" oninput="bbUpdateField(${idx},'split_idx',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                          </label>
                        ` : c.extract_mode === 'sub' ? `
                          <label style="font-size:0.96rem; font-weight:800;">起始位置 (0起算)
                            <input type="number" value="${_esc(c.sub_start || '0')}" oninput="bbUpdateField(${idx},'sub_start',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                          </label>
                          <label style="font-size:0.96rem; font-weight:800;">擷取字數
                            <input type="number" value="${_esc(c.sub_len || '8')}" oninput="bbUpdateField(${idx},'sub_len',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                          </label>
                        ` : `
                          <label style="font-size:0.96rem; font-weight:800;">前面寫什麼？(左邊界)
                            <input value="${_esc(c.left_delim ?? '')}" oninput="bbUpdateField(${idx},'left_delim',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                          </label>
                          <label style="font-size:0.96rem; font-weight:800;">到哪結束？(右邊界)
                            <input value="${_esc(c.right_delim ?? '\\n')}" oninput="bbUpdateField(${idx},'right_delim',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                          </label>
                        `}
                      </div>
                    </div>

                    <div class="bb-flow-arrow" aria-hidden="true">➔</div>

                    <!-- ③ 存變數與 PASS 門檻 -->
                    <div class="bb-flow-panel">
                      <div style="display:flex; align-items:center; gap:7px; font-weight:900; font-size:1rem; color:#0F172A;">
                        <span class="bb-flow-num">3</span>
                        <span>存變數與 PASS 門檻</span>
                      </div>
                      <label style="font-size:0.96rem; font-weight:800;">存成變數名稱 ($)
                        <input value="${_esc(c.var_name || 'DUT_FW')}" oninput="bbUpdateField(${idx},'var_name',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                      <div>
                        <span style="font-size:0.96rem; font-weight:800; display:block; margin-bottom:3px;">抓到後如何才算 PASS？</span>
                        <div style="display:flex; gap:5px; flex-wrap:wrap;">
                          <select onchange="bbUpdateField(${idx},'val_type',this.value,true)" style="padding:6px 7px; border:1.5px solid #94A3B8; border-radius:6px; font-weight:800; font-size:0.96rem;">
                            <option value="%s" ${c.val_type === '%s' ? 'selected' : ''}>字串等於</option>
                            <option value="%f" ${c.val_type === '%f' ? 'selected' : ''}>小數介於</option>
                            <option value="%d" ${c.val_type === '%d' ? 'selected' : ''}>整數介於</option>
                          </select>
                          <input value="${_esc(c.expect_min ?? '')}" placeholder="${c.val_type === '%s' ? '標準字串' : '下限 DL'}" oninput="bbUpdateField(${idx},'expect_min',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="flex:1; min-width:72px; padding:6px 7px; border:1.5px solid #94A3B8; border-radius:6px;">
                          ${c.val_type !== '%s' ? `<input value="${_esc(c.expect_max ?? '')}" placeholder="上限 UL" oninput="bbUpdateField(${idx},'expect_max',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="flex:1; min-width:72px; padding:6px 7px; border:1.5px solid #94A3B8; border-radius:6px;">` : ''}
                        </div>
                      </div>
                      <div style="grid-column:1 / -1; background:#F8FAFC; border:1px dashed #CBD5E1; border-radius:6px; padding:6px 10px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.96rem; font-weight:800; color:#1E293B; cursor:pointer;">
                          <input type="checkbox" ${c.use_ini_var ? 'checked' : ''} onchange="bbUpdateField(${idx},'use_ini_var',this.checked); bbRefreshExtractPreview(${idx});"> 抽出門檻到 Global.ini <span style="font-weight:700; color:#64748B;">（將標準值/上下限改成 INI 變數）</span>
                        </label>
                        <span id="bbIniVarHint_${idx}" style="font-size:0.92rem; color:#475569;">${_buildIniVarHint(c)}</span>
                      </div>
                    </div>
                  </div>
                `}

                <div id="bbExtractSimBox" style="background:#FFFFFF; border:1.5px solid #94A3B8; border-radius:7px; padding:8px 12px; font-size:1rem;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span>🔍 試算結果：<b class="mono" style="background:#FEF08A; color:#854D0E; padding:1px 7px; border-radius:4px;">${_esc(sim.text)}</b> <span style="color:#475569; margin-left:6px;">(PASS 條件：<b>${passDesc}</b>)</span></span>
                    <span class="mono" style="font-size:0.95rem; color:#1E40AF; font-weight:800;">產生語法：${_esc(sim.expr)}</span>
                  </div>
                </div>
              `;
            })(), { tinted: true, subtitle: '先選右下方情境 ➔ 再依 ① ➔ ② ➔ ③ 檢查並雙向連動' })}

            ${showAdv ? _bbStepBox('STEP 3', '<span class="bb-adv-badge">⚙️ 進階設定</span> 通訊控制、重試機制與 Multi-Ref 微調', `
              <div class="bb-adv-box">
                <!-- 群組 A：連線與串口屬性 -->
                <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
                  <div style="font-size:1rem; font-weight:900; color:#1E293B; margin-bottom:8px;">🔌 連線控制與串口屬性 <span style="font-weight:600; color:#64748B; font-size:0.92rem;">（平時採預設即可；連續下指令建議在第二塊勾「略過 :Connect」）</span></div>
                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:9px;">
                    ${c.protocol === 'uart' ? `
                      <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">連線別名 (Alias，預設 UART)
                        <input value="${_esc(c.alias || 'UART')}" placeholder="例 LinuxUART / LUART" oninput="bbUpdateField(${idx},'alias',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                      </label>
                      <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">BaudRate <span style="color:#64748B; font-weight:600;">(通訊速率)</span>
                        <select onchange="bbUpdateField(${idx},'baud_rate',this.value,true)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px;">
                          <option value="115200" ${(c.baud_rate || '115200') === '115200' ? 'selected' : ''}>115200 (一般 Linux)</option>
                          <option value="9600" ${c.baud_rate === '9600' ? 'selected' : ''}>9600 (Modbus/氣密)</option>
                          <option value="19200" ${c.baud_rate === '19200' ? 'selected' : ''}>19200</option>
                          <option value="57600" ${c.baud_rate === '57600' ? 'selected' : ''}>57600</option>
                        </select>
                      </label>
                      <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">CharMode <span style="color:#64748B; font-weight:600;">(資料編碼)</span>
                        <select onchange="bbUpdateField(${idx},'char_mode',this.value,true)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px;">
                          <option value="" ${!c.char_mode ? 'selected' : ''}>預設 ASCII (純文字指令)</option>
                          <option value="Hex" ${c.char_mode === 'Hex' ? 'selected' : ''}>Hex (自動免換行，例 01 03)</option>
                          <option value="Mix" ${c.char_mode === 'Mix' ? 'selected' : ''}>Mix (文字+Hex混合)</option>
                        </select>
                      </label>
                    ` : ''}
                    ${c.protocol === 'cmd' ? `
                      <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">APP ConnectString <span style="color:#64748B; font-weight:600;">(連線字串)</span>
                        <input value="${_esc(c.app_conn || '')}" placeholder="cmd.exe,1,5000," oninput="bbUpdateField(${idx},'app_conn',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                      </label>
                    ` : ''}
                    ${c.protocol !== 'util_cmd' ? `
                      <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">執行動作 <span style="color:#64748B; font-weight:600;">(生命週期)</span>
                        <select onchange="bbUpdateField(${idx},'conn_action',this.value,true)" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px;">
                          <option value="send" ${(c.conn_action || 'send') === 'send' ? 'selected' : ''}>一般送出指令 (連線+送指令)</option>
                          <option value="connect_only" ${c.conn_action === 'connect_only' ? 'selected' : ''}>僅開啟連線 (:Connect)</option>
                          <option value="disconnect_only" ${c.conn_action === 'disconnect_only' ? 'selected' : ''}>僅關閉連線 (:Disconnect)</option>
                        </select>
                      </label>
                    ` : ''}
                  </div>
                  ${c.protocol !== 'util_cmd' ? `
                    <div style="display:flex; gap:14px; flex-wrap:wrap; margin-top:9px; padding-top:7px; border-top:1px dashed #E2E8F0;">
                      <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.96rem; font-weight:800; color:#1E293B; cursor:pointer;">
                        <input type="checkbox" ${c.skip_connect ? 'checked' : ''} onchange="bbUpdateField(${idx},'skip_connect',this.checked,true)"> 略過 :Connect <span style="font-weight:600; color:#64748B;">(沿用上塊已開連線)</span>
                      </label>
                      ${c.protocol === 'uart' ? `
                        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.96rem; font-weight:800; color:#1E293B; cursor:pointer;">
                          <input type="checkbox" ${c.close_after ? 'checked' : ''} onchange="bbUpdateField(${idx},'close_after',this.checked,true)"> 送完立即 :Disconnect UART <span style="font-weight:600; color:#64748B;">(預設保持開啟至收尾)</span>
                        </label>
                      ` : `
                        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.96rem; font-weight:800; color:#1E293B; cursor:pointer;">
                          <input type="checkbox" ${c.keep_open ? 'checked' : ''} onchange="bbUpdateField(${idx},'keep_open',this.checked,true)"> 不自動 :Disconnect <span style="font-weight:600; color:#64748B;">(保持開啟供下塊沿用)</span>
                        </label>
                      `}
                      <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.96rem; font-weight:800; color:#1E293B; cursor:pointer;">
                        <input type="checkbox" ${c.skip_prompt_check ? 'checked' : ''} onchange="bbUpdateField(${idx},'skip_prompt_check',this.checked,true)"> 略過開頭空換行預檢 <span style="font-weight:600; color:#64748B;">(無 # 提示字元時勾)</span>
                      </label>
                    </div>
                  ` : ''}
                </div>

                <!-- 群組 B：回傳判定與超時重試 -->
                <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
                  <div style="font-size:1rem; font-weight:900; color:#1E293B; margin-bottom:8px;">⏱️ 回傳判定、提示符與重試 <span style="font-weight:600; color:#64748B; font-size:0.92rem;">（控制等待多久判斷結束、失敗重試幾次與字串清洗）</span></div>
                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:9px;">
                    <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">Reply 比對模式
                      <select onchange="bbUpdateField(${idx},'reply_mode',this.value,true)" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px;">
                        <option value="contains" ${(c.reply_mode || 'contains') === 'contains' ? 'selected' : ''}>含關鍵字 (例 @PASS / @OK)</option>
                        <option value="exact" ${c.reply_mode === 'exact' ? 'selected' : ''}>精確原字 (0 或 @$||@&)</option>
                        <option value="raw" ${c.reply_mode === 'raw' ? 'selected' : ''}>空白/Raw (Hex 專用)</option>
                      </select>
                    </label>
                    <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">結尾提示符 EndPrompt <span style="color:#64748B; font-weight:600;">(例 # 或 &gt;)</span>
                      <input value="${_esc(c.end_prompt ?? '#')}" oninput="bbUpdateField(${idx},'end_prompt',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                    </label>
                    <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">等待超時 Waiting <span style="color:#64748B; font-weight:600;">(ms，例 5000=5秒)</span>
                      <input value="${_esc(c.waiting || '5000')}" oninput="bbUpdateField(${idx},'waiting',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                    </label>
                    <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">重試次數 Retry <span style="color:#64748B; font-weight:600;">(失敗重送上限)</span>
                      <input type="number" min="0" max="50" value="${_esc(c.retry || '3')}" oninput="bbUpdateField(${idx},'retry',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                    </label>
                    <label style="font-size:0.98rem; font-weight:700; color:#1E293B;">Prompt 串流欄位 <span style="color:#64748B; font-weight:600;">(一般留空或填 !)</span>
                      <input value="${_esc(c.prompt || '')}" placeholder="留空或填 !" oninput="bbUpdateField(${idx},'prompt',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                    </label>
                  </div>
                  ${c.extract_mode !== 'reply_only' ? `
                    <div style="border-top:1px dashed #E2E8F0; margin-top:9px; padding-top:9px; display:flex; flex-direction:column; gap:8px;">
                      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px;">
                        ${c.extract_mode === 'split' ? `
                          <label style="font-size:0.96rem; font-weight:700;">分隔符號 (例 : 或 =)
                            <input value="${_esc(c.split_sep || ':')}" oninput="bbUpdateField(${idx},'split_sep',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                          </label>
                          <label style="font-size:0.96rem; font-weight:700;">取第幾段 (0起算)
                            <input type="number" value="${_esc(c.split_idx || '1')}" oninput="bbUpdateField(${idx},'split_idx',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                          </label>
                        ` : c.extract_mode === 'sub' ? `
                          <label style="font-size:0.96rem; font-weight:700;">起始索引 (0起算)
                            <input type="number" value="${_esc(c.sub_start || '0')}" oninput="bbUpdateField(${idx},'sub_start',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                          </label>
                          <label style="font-size:0.96rem; font-weight:700;">截取長度
                            <input type="number" value="${_esc(c.sub_len || '8')}" oninput="bbUpdateField(${idx},'sub_len',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                          </label>
                        ` : `
                          <label style="font-size:0.96rem; font-weight:700;">左邊界關鍵字
                            <input value="${_esc(c.left_delim ?? '')}" oninput="bbUpdateField(${idx},'left_delim',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                          </label>
                          <label style="font-size:0.96rem; font-weight:700;">右邊界關鍵字 (例 \\n 或空白)
                            <input value="${_esc(c.right_delim ?? '\\n')}" oninput="bbUpdateField(${idx},'right_delim',this.value); bbRefreshExtractPreview(${idx});" class="mono" style="width:100%; margin-top:3px; padding:5px; border:1px solid #94A3B8; border-radius:5px; box-sizing:border-box;">
                          </label>
                        `}
                      </div>
                      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                        <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.96rem; font-weight:700; cursor:pointer;" title="去除擷取結果前後多餘空白或換行"><input type="checkbox" ${c.trim ? 'checked' : ''} onchange="bbUpdateField(${idx},'trim',this.checked)"> :Trim 去空白</label>
                        <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.96rem; font-weight:700; cursor:pointer;" title="移除 MAC 位址冒號（例 AA:BB:CC ➔ AABBCC）"><input type="checkbox" ${c.rm_mac ? 'checked' : ''} onchange="bbUpdateField(${idx},'rm_mac',this.checked)"> :rmMAC 去冒號</label>
                        <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.96rem; font-weight:700; cursor:pointer;" title="全部轉為大寫英文字母"><input type="checkbox" ${c.up_string ? 'checked' : ''} onchange="bbUpdateField(${idx},'up_string',this.checked)"> :upString 轉大寫</label>
                        <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.96rem; font-weight:700; cursor:pointer;" title="消除字串中間空白"><input type="checkbox" ${c.rp_space ? 'checked' : ''} onchange="bbUpdateField(${idx},'rp_space',this.checked)"> :rpString 去空白</label>
                      </div>
                    </div>
                  ` : ''}
                </div>

                <!-- 群組 C：單行指令多變數 (Multi-Ref 可收合) -->
                ${c.extract_mode !== 'reply_only' ? `
                  <details ${multiCount > 0 ? 'open' : ''} style="background:#FFFFFF; border:1.5px dashed #93C5FD; border-radius:8px; padding:8px 12px;">
                    <summary style="cursor:pointer; font-size:0.98rem; font-weight:900; color:#1E40AF; display:flex; align-items:center; justify-content:space-between; list-style:none;">
                      <span>🧬 單行指令同時擷取多個變數 Multi-Ref <span style="font-weight:600; color:#64748B; font-size:0.90rem;">（例 mfg sysinfo 一次吐出 MAC＋FW 時使用，目前 ${multiCount} 筆）</span></span>
                      <span style="font-size:0.90rem; color:#2563EB; font-weight:800;">點擊展開 / 收合 ▾</span>
                    </summary>
                    <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #CBD5E1;">
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; flex-wrap:wrap; gap:6px;">
                        <span style="font-size:0.85rem; color:#475569;">若只抓單一變數可忽略此區；有新增時會自動在同一列加上多筆 Ref 擷取。</span>
                        <button type="button" class="bb-sfis-btn blue" style="padding:3px 10px; font-size:0.88rem;" onclick="bbCmdAddRefRow(${idx})">＋ 新增同時擷取變數</button>
                      </div>
                      ${multiCount ? c.multi_refs.map((mr, mi) => `
                        <div style="display:grid; grid-template-columns:110px 95px 1fr 1fr auto 28px; gap:5px; align-items:center; margin-top:4px;">
                          <input value="${_esc(mr.var_name || '')}" placeholder="變數名" oninput="bbCmdUpdateRefRow(${idx},${mi},'var_name',this.value)" class="mono" style="padding:3px 6px; border:1px solid #94A3B8; border-radius:4px; font-size:0.90rem;">
                          <select onchange="bbCmdUpdateRefRow(${idx},${mi},'extract_mode',this.value)" style="padding:3px; border:1px solid #94A3B8; border-radius:4px; font-size:0.90rem;">
                            <option value="within" ${mr.extract_mode !== 'split' && mr.extract_mode !== 'sub' ? 'selected' : ''}>Within</option>
                            <option value="split" ${mr.extract_mode === 'split' ? 'selected' : ''}>Split</option>
                            <option value="sub" ${mr.extract_mode === 'sub' ? 'selected' : ''}>Sub</option>
                          </select>
                          <input value="${_esc(mr.extract_mode === 'split' ? (mr.split_sep || ':') : (mr.extract_mode === 'sub' ? (mr.sub_start || '0') : (mr.left_delim ?? '')))}" placeholder="左界/分隔/起" oninput="bbCmdUpdateRefRow(${idx},${mi},'${mr.extract_mode === 'split' ? 'split_sep' : (mr.extract_mode === 'sub' ? 'sub_start' : 'left_delim')}',this.value)" class="mono" style="padding:3px 6px; border:1px solid #94A3B8; border-radius:4px; font-size:0.90rem;">
                          <input value="${_esc(mr.extract_mode === 'split' ? (mr.split_idx || '1') : (mr.extract_mode === 'sub' ? (mr.sub_len || '8') : (mr.right_delim ?? '\\n')))}" placeholder="右界/段數/長" oninput="bbCmdUpdateRefRow(${idx},${mi},'${mr.extract_mode === 'split' ? 'split_idx' : (mr.extract_mode === 'sub' ? 'sub_len' : 'right_delim')}',this.value)" class="mono" style="padding:3px 6px; border:1px solid #94A3B8; border-radius:4px; font-size:0.90rem;">
                          <label style="font-size:0.88rem; font-weight:700;"><input type="checkbox" ${mr.trim ? 'checked' : ''} onchange="bbCmdUpdateRefRow(${idx},${mi},'trim',this.checked)">Trim</label>
                          <button type="button" style="border:1px solid #FCA5A5; background:#FFF; color:#DC2626; border-radius:4px; cursor:pointer; font-weight:900;" onclick="bbCmdDelRefRow(${idx},${mi})">✕</button>
                        </div>
                      `).join('') : '<div style="font-size:0.88rem; color:#64748B;">（未新增多行 Ref 時，只擷取 STEP 2 設定的單一變數）</div>'}
                    </div>
                  </details>
                ` : ''}
              </div>
            `) : ''}
          </div>
        `;
      }

      case 'delay':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '設定等待時間 (:Delay)', `
              <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">
                <span style="font-weight:800; font-size:0.93rem; color:#334155;">快選：</span>
                ${['500', '1000', '2000', '3000', '5000', '10000'].map(v => `
                  <button type="button" class="bb-opt-pill ${String(c.ms) === v ? 'active' : ''}" style="padding:5px 11px;" onclick="bbUpdateField(${idx},'ms','${v}',true)">${v} ms</button>
                `).join('')}
              </div>
              <div style="display:flex; align-items:flex-end; gap:12px; flex-wrap:wrap;">
                <label style="font-weight:800; font-size:0.93rem; width:170px;">自訂等待毫秒 (ms)
                  <input type="number" min="1" value="${_esc(c.ms || '2000')}" oninput="bbUpdateField(${idx},'ms',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <div style="background:#DCFCE7; border:1.5px solid #4ADE80; color:#14532D; font-weight:900; font-size:0.93rem; padding:7px 12px; border-radius:6px;">
                  💡 自動解讀：<span id="bbDelayReadableHint">${_esc(_formatMsReadable(c.ms || '2000'))}</span>
                </div>
              </div>
            `)}
            ${_bbStepBox('STEP 2', '步驟用途備註 (Description)', `
              <label style="font-weight:800; font-size:0.93rem;">說明文字（寫入 Excel Description 欄）
                <input value="${_esc(c.note || '')}" oninput="bbUpdateField(${idx},'note',this.value)" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
            `, { tinted: true })}
          </div>
        `;

      case 'tbd_stub':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🔖 待補測項佔位 (TBD) 參數設定', `
              <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 12px; font-size:0.93rem; color:#334155; line-height:1.5;">
                固定僅產生 <b>1 列合法的 <code>:Delay,"10"</code></b>，並預設 <b><code>Phase = -1</code></b>（產線與本機皆自動略過，不影響 CT、不報缺指令或格式錯）。日後確定儀器後再插入取代即可。
              </div>
              <div style="display:flex; gap:12px; flex-wrap:wrap;">
                <label style="font-weight:800; font-size:0.93rem; flex:1; min-width:220px;">預留測項名稱 (Title)
                  <input value="${_esc(c.title || 'TBD - 待補測項')}" oninput="bbUpdateField(${idx},'title',this.value)" placeholder="例：TBD - RF Power Meter" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem; flex:1.3; min-width:240px;">用途備註 (Description)
                  <input value="${_esc(c.note || '')}" oninput="bbUpdateField(${idx},'note',this.value)" placeholder="例：待確認儀器型號與上下限後補入" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `)}
          </div>
        `;

      case 'prompt_box':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '選擇提示視窗互動模式', `
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${[
                  ['yes_no', '✅❌ YES / NO 雙按鈕判斷（點 No 判 Fail 或分支）'],
                  ['ok_only', '👍 單顆「好(OK)」提示確認'],
                  ['input', '⌨️ 彈出輸入框讓作業員刷子條碼'],
                  ['image_wait', '🖼️ 顯示等待／導引圖片 (:ShowImageMessage)'],
                  ['close_msg', '✖️ 關閉先前訊息／圖片窗 (:CloseMessage)']
                ].map(([m, lbl]) => `
                  <label class="bb-opt-pill ${c.prompt_mode === m ? 'active' : ''}">
                    <input type="radio" name="bbPromptM_${idx}" ${c.prompt_mode === m ? 'checked' : ''} onchange="bbUpdateField(${idx},'prompt_mode','${m}',true)"> ${lbl}
                  </label>
                `).join('')}
              </div>
            `)}
            ${_bbStepBox('STEP 2', '設定視窗文字與判斷規則', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">測項名稱 (Title)
                  <input value="${_esc(c.title || 'Operator Check')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${(c.prompt_mode !== 'image_wait' && c.prompt_mode !== 'close_msg') ? `
                  <label style="font-weight:800; font-size:0.93rem;">視窗上要顯示給作業員看的提示文字
                    <input value="${_esc(c.message || '')}" oninput="bbUpdateField(${idx},'message',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
              </div>
              ${c.prompt_mode === 'image_wait' ? `
                ${(function(){ if (!window._bbPromptImgFetched) { window._bbPromptImgFetched = true; fetch('/api/list_prompt_images').then(r=>r.json()).then(d=>{ if(d && d.status==='ok'){ BB_STATE.promptImages = d.images || []; const sel = document.getElementById('bbPromptImgSel'); if(sel) bbRender(); } }).catch(()=>{}); } return ''; })()}
                <div style="margin-top:8px; padding:10px 12px; background:#EFF6FF; border:1.5px solid #93C5FD; border-radius:8px; font-size:0.90rem; color:#1E3A8A; line-height:1.5;">
                  <b>📁 圖片存放位置與匯入說明：</b>Centimani 執行 <code>:ShowImageMessage</code> 時，一律讀取 <b><code>System\\</code> 同層的 <code>Image\\</code> 資料夾</b>（例如 <code>Centmimani_Altas_TRY\\Image\\Loimage.gif</code>）。
                  您可以直接從下方選用主程式內建圖片，或點「<b>📤 匯入自訂圖片</b>」上傳 <code>.png/.jpg/.gif</code>（會自動存進主程式 <code>Image\\</code> 並於匯出腳本時自動打包附帶）。
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(195px, 1fr)); gap:10px; align-items:end; padding-top:8px;">
                  <label style="font-size:0.93rem; font-weight:800;">顯示圖片／GIF 檔名
                    <input id="bbPromptImgInput_${idx}" value="${_esc(c.img_file || 'Loimage.gif')}" oninput="bbUpdateField(${idx},'img_file',this.value); window.bbRefreshPromptImgPreview(${idx}, this.value);" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">從主程式 <code>Image\\</code> 快速挑選
                    <select id="bbPromptImgSel" onchange="if(this.value){ bbUpdateField(${idx},'img_file',this.value,true); }" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF;">
                      <option value="">— 選擇 Image\\ 既有圖片 (${(BB_STATE.promptImages || []).length} 張) —</option>
                      ${(BB_STATE.promptImages || []).map(fn => `<option value="${_esc(fn)}" ${(c.img_file || 'Loimage.gif').toLowerCase() === fn.toLowerCase() ? 'selected' : ''}>${_esc(fn)}</option>`).join('')}
                    </select>
                  </label>
                  <div style="display:flex; flex-direction:column; gap:4px;">
                    <span style="font-size:0.90rem; font-weight:800; color:#334155;">匯入特殊圖片 (.gif/.png/.jpg)</span>
                    <label class="bb-hmi-btn" style="display:inline-flex; align-items:center; justify-content:center; gap:6px; background:#ECFDF5; border-color:#16A34A; color:#15803D; cursor:pointer;">
                      📤 匯入自訂圖片並預覽
                      <input type="file" accept=".gif,.png,.jpg,.jpeg,.bmp,image/*" style="display:none;" onchange="window.bbUploadPromptImage(${idx}, this)">
                    </label>
                  </div>
                </div>
                <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center; margin-top:10px; padding:10px 12px; background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px;">
                  <div style="min-width:160px; max-width:260px; min-height:110px; background:#F8FAFC; border:1px dashed #94A3B8; border-radius:6px; display:flex; align-items:center; justify-content:center; padding:6px; overflow:hidden;">
                    <img id="bbPromptImgPreview_${idx}" src="/api/prompt_image?name=${encodeURIComponent(c.img_file || 'Loimage.gif')}"
                      alt="${_esc(c.img_file || 'Loimage.gif')}"
                      style="max-width:240px; max-height:140px; object-fit:contain; border-radius:4px;"
                      onload="this.style.display='block'; var fb=document.getElementById('bbPromptImgFallback_${idx}'); if(fb) fb.style.display='none';"
                      onerror="this.style.display='none'; var fb=document.getElementById('bbPromptImgFallback_${idx}'); if(fb) fb.style.display='block';">
                    <span id="bbPromptImgFallback_${idx}" style="display:none; font-size:0.86rem; color:#B45309; font-weight:700; text-align:center; padding:8px;">尚未在 Image\\ 找到「${_esc(c.img_file || 'Loimage.gif')}」，請改選或點右側匯入</span>
                  </div>
                  <div style="flex:1; min-width:210px; display:flex; flex-direction:column; gap:8px;">
                    <label style="display:inline-flex; align-items:center; gap:7px; font-size:0.93rem; font-weight:800; cursor:pointer;">
                      <input type="checkbox" ${c.pair_close ? 'checked' : ''} onchange="bbUpdateField(${idx},'pair_close',this.checked,true)">
                      <span>待機後自動接續 :CloseMessage（顯示幾毫秒後自動關閉圖片窗）</span>
                    </label>
                    ${c.pair_close ? `
                      <label style="font-size:0.93rem; font-weight:800; max-width:220px;">顯示持續時間 (ms)
                        <input type="number" value="${_esc(c.delay_ms || '1500')}" oninput="bbUpdateField(${idx},'delay_ms',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                    ` : ''}
                  </div>
                </div>
              ` : c.prompt_mode === 'close_msg' ? `
                <div style="font-size:0.92rem; color:#475569; background:#FFFFFF; border:1px solid #CBD5E1; border-radius:6px; padding:8px 10px; margin-top:6px;">
                  執行 <code>:CloseMessage</code>（<code>ExecMode=3</code>），安全關閉先前透過 <code>ShowImageMessage</code> 開啟的提示畫面。
                </div>
              ` : c.prompt_mode === 'yes_no' ? `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; align-items:end; padding-top:4px;">
                  <label style="font-size:0.93rem; font-weight:800;">過關按鈕文字
                    <input value="${_esc(c.yes_label || 'Yes')}" oninput="bbUpdateField(${idx},'yes_label',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">失敗按鈕文字
                    <input value="${_esc(c.no_label || 'No')}" oninput="bbUpdateField(${idx},'no_label',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">如果作業員點「No」怎麼辦？
                    <select onchange="bbUpdateField(${idx},'no_policy',this.value,true)" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                      <option value="fail" ${c.no_policy === 'fail' ? 'selected' : ''}>直接判定此測項 FAIL (ExecMode=0，產線最標準)</option>
                      <option value="retry" ${c.no_policy === 'retry' ? 'selected' : ''}>再重試 3 次確認，仍按 No 才 FAIL (ExecMode=1)</option>
                      <option value="branch" ${c.no_policy === 'branch' ? 'selected' : ''}>走 4:P,F 分支紀錄 PASS / FAIL 標記列</option>
                    </select>
                  </label>
                </div>
              ` : c.prompt_mode === 'input' ? `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; padding-top:4px;">
                  <label style="font-size:0.93rem; font-weight:800;">輸入存進變數名 ($)
                    <input value="${_esc(c.var_name || 'ScanSub')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">最短碼數
                    <input type="number" value="${_esc(c.min_len || '1')}" oninput="bbUpdateField(${idx},'min_len',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">最長碼數
                    <input type="number" value="${_esc(c.max_len || '32')}" oninput="bbUpdateField(${idx},'max_len',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                </div>
              ` : ''}
            `, { tinted: true })}
          </div>
        `;

      case 'var_check': {
        const vcPreset = String(c.check_preset || (c.check_mode === 'string' ? 'sfis_cross' : 'num_limit'));
        const vcMode = String(c.check_mode || 'limit');
        const tipBody = `
          <div style="font-size:0.93rem; color:#334155; line-height:1.55;">
            <div>• <b>一般單步指令判讀</b>：請優先直接在「<b>💬 指令</b>」積木內設定 <code>Reply</code> 或 <code>Validation</code>，不需要另外拉這顆。</div>
            <div>• <b>跨來源互比（最常用）</b>：例如前面用 <code>get_SFIS</code> 抓到 <code>*(sfMAC)</code>、又從 DUT 讀回 <code>$gMAC</code>，可用這顆做 <code>:GetVal,"$gMAC"</code> 核對。</div>
            <div>• <b>運算／工具後置檢查</b>：前面用「<b>🧮 運算</b>」或外部程式算出 <code>$變數</code> 後，再用 <code>:CheckLimit</code> 設最後一道 PASS/FAIL 門檻。</div>
          </div>
        `;
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '選擇比對情境與目標變數（來源為前面步驟抓到的 $變數）', `
              <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
                <span style="font-weight:800; color:#475569;">Peter 實戰情境：</span>
                ${[
                  ['sfis_cross', '🔍 核對 SFIS 欄位 (DUT vs SFIS)'],
                  ['ini_ver', '📋 核對 INI 標準版號 / Model'],
                  ['num_limit', '📊 數值上下限閘門 (DL ~ UL)'],
                  ['custom', '自訂']
                ].map(([pid, plbl]) => `
                  <button type="button" onclick="bbSelectVarCheckPreset(${idx},'${pid}')" class="bb-opt-pill ${vcPreset === pid ? 'active' : ''}" style="padding:4px 10px; font-size:0.92rem;">${plbl}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; margin-bottom:10px;">
                <label style="font-weight:800; font-size:0.93rem;">前面已抓到的變數名稱 (免打 $)
                  <input value="${_esc(c.var_name || 'VCC_3V3')}" oninput="bbUpdateField(${idx},'var_name',this.value); bbUpdateField(${idx},'check_preset','custom',false); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">判斷方式
                  <select onchange="bbUpdateField(${idx},'check_mode',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <option value="string" ${vcMode === 'string' ? 'selected' : ''}>字串交叉比對 (:GetVal Reply)</option>
                    <option value="limit" ${vcMode !== 'string' && vcMode !== 'validation' ? 'selected' : ''}>數值範圍 (:CheckLimit DL ~ UL)</option>
                    <option value="validation" ${vcMode === 'validation' ? 'selected' : ''}>純 Validation 門檻表檢查 (:Delay,"0")</option>
                  </select>
                </label>
                <label style="font-weight:800; font-size:0.93rem;">測項標題 (Title)
                  <input value="${_esc(c.title || 'Check Limit')}" oninput="bbUpdateField(${idx},'title',this.value); bbRefreshLiveScriptPreview(${idx});" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
              ${_bbRenderStyleCAccordion('varCheckTipOpen', '<span style="font-weight:900; color:#334155;">💡 什麼時候需要用到這顆積木？</span>', '一般指令直接內建判讀；跨來源互比或運算後檢查才用此積木', tipBody, { accentClass: 'accent-slate' })}
            `)}
            ${_bbStepBox('STEP 2', '設定合格標準（固定值 / 另一變數 / INI 門檻）', `
              ${vcMode === 'string' ? `
                <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end; margin-bottom:10px;">
                  <label style="font-weight:800; font-size:0.93rem; flex:1; min-width:260px;">預期相等目標值（可填固定字，或填 <code class="mono">*(變數)</code> / <code class="mono">*$(INI變數)</code> 互比）
                    <input value="${_esc(c.expect_str || 'PASS')}" placeholder="例：*(sfMAC)、*$(FW_Model) 或 IN" oninput="bbUpdateField(${idx},'expect_str',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; color:#1E293B; cursor:pointer; padding-bottom:6px;">
                    <input type="checkbox" ${c.exact_match ? 'checked' : ''} onchange="bbUpdateField(${idx},'exact_match',this.checked,true)"> 精確完全相等（不加 <code class="mono">@</code> 包含前綴）
                  </label>
                </div>
              ` : `
                <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end; margin-bottom:10px;">
                  <label style="font-weight:800; font-size:0.93rem;">格式
                    <select onchange="bbUpdateField(${idx},'val_type',this.value,true)" class="mono" style="display:block; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                      <option value="%f" ${c.val_type !== '%d' && c.val_type !== '%s' ? 'selected' : ''}>%f (浮點數)</option>
                      <option value="%d" ${c.val_type === '%d' ? 'selected' : ''}>%d (整數)</option>
                      ${vcMode === 'validation' ? `<option value="%s" ${c.val_type === '%s' ? 'selected' : ''}>%s (字串)</option>` : ''}
                    </select>
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">${c.val_type === '%s' ? '預期字串' : '下限 DL'}
                    <input value="${_esc(c.dl ?? '3.15')}" oninput="bbUpdateField(${idx},'dl',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="display:block; width:120px; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                  </label>
                  ${c.val_type !== '%s' ? `
                    <label style="font-weight:800; font-size:0.93rem;">上限 UL
                      <input value="${_esc(c.ul ?? '3.45')}" oninput="bbUpdateField(${idx},'ul',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="display:block; width:120px; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                    </label>
                  ` : ''}
                </div>
              `}
              <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:8px 11px;">
                <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.93rem; font-weight:800; cursor:pointer; color:#1E293B;">
                  <input type="checkbox" ${c.use_ini_var ? 'checked' : ''} onchange="bbUpdateField(${idx},'use_ini_var',this.checked,true)"> 將門檻／目標值抽出至 <code class="mono">Global.ini [Scripts]</code>（產線換料號／版號只需改 INI，不必改腳本）
                </label>
              </div>
            `, { tinted: true })}
          </div>
        `;
      }

      case 'inst': {
        const insts = BB_STATE.catalogInsts || [];
        const usableCount = insts.filter(i => i.dll_exists !== false).length;
        const activeFilter = BB_STATE.instFilter || (usableCount > 0 ? 'USABLE' : 'ALL');
        const q = (BB_STATE.instSearch || '').trim().toLowerCase();
        const matchCat = (inst, cat) => {
          const nm = String(inst.Name || '');
          if (cat === 'USABLE') return inst.dll_exists !== false;
          if (cat === 'DAQ') return /NI6008|DAQ970A|DIO6509/i.test(nm);
          if (cat === 'DMM') return /Agilent34401|Keithley27|MDA2700|GDM|DAQ970|ScpTDS/i.test(nm);
          if (cat === 'POWER') return /IPOWER|IPRO|PPH|PSS1503|PS2005|Chroma|KEITHLEY23|Keithley2380/i.test(nm);
          if (cat === 'AUDIO') return /^RST$|NI4461|HXTaudio|SAu3751/i.test(nm);
          if (cat === 'LED') return /Feasa|LED/i.test(nm);
          if (cat === 'RF') return /IQ|XelM8|MT8870|U2004|E4418|RFSW|OSP|SAn|SFE|FC6000/i.test(nm);
          return true;
        };
        let filtered = insts;
        if (q) {
          filtered = insts.filter(i =>
            String(i.Name || '').toLowerCase().includes(q) ||
            String(i.Desc || '').toLowerCase().includes(q) ||
            String(i.Functions || '').toLowerCase().includes(q)
          );
        } else {
          filtered = insts.filter(i => matchCat(i, activeFilter));
          if (activeFilter === 'USABLE' && !filtered.length) filtered = insts;
        }

        const catBadge = (nm) => {
          if (/NI6008|DAQ970A|DIO6509/i.test(nm)) return '⚡ DAQ';
          if (/^RST$|NI4461|HXTaudio|SAu3751/i.test(nm)) return '🔊 聲學';
          if (/IQ|XelM8|MT8870|U2004|E4418|RFSW|OSP|SAn|SFE|FC6000/i.test(nm)) return '📶 RF';
          if (/Feasa|LED/i.test(nm)) return '💡 色光';
          if (/PPH|PSS1503|PS2005|IPOWER|IPRO|Chroma|2302|2380/i.test(nm)) return '🔋 電源';
          if (/Agilent|34401|GDM|Keithley27|MDA/i.test(nm)) return '📏 電錶';
          return '🧪 儀器';
        };
        const selectedName = c.inst_name || 'NI6008';
        const isCollapsed = !!BB_STATE.instListCollapsed;
        const hmiKind = (() => {
          if (c.inst_mode === 'ni6009' || /ni6008/i.test(selectedName)) return 'ni6009';
          if (c.inst_mode === 'rf' || /iqapi|iqflex|xelm8|mt8870/i.test(selectedName)) return 'rf';
          if (/fc6000/i.test(selectedName)) return 'fc6000';
          if (/u2004|e4418/i.test(selectedName)) return 'rf_pmeter';
          if (/san9000/i.test(selectedName)) return 'spec_analyzer';
          if (/osp120|vnxrfsw/i.test(selectedName)) return 'rf_switch';
          if (/scptds/i.test(selectedName)) return 'scope';
          if (/chroma6310|keithley2380/i.test(selectedName)) return 'eload';
          if (/ni4461|hxtaudio|sau3751/i.test(selectedName)) return 'audio_ana';
          if (/feasa/i.test(selectedName)) return 'feasa';
          if (/^rst$/i.test(selectedName)) return 'rst';
          if (/ipower|ipro/i.test(selectedName)) return 'ipower';
          if (/pph1503|pss1503|ps2005|keithley2302|chroma615/i.test(selectedName)) return 'psu';
          if (/agilent34401|keithley2700|mda2700|daq970a|gdm/i.test(selectedName)) return 'dmm';
          if (/dio6509/i.test(selectedName)) return 'dio';
          return 'utility_dev';
        })();
        const hasHmi = !!hmiKind;
        const showHmi = hasHmi;

        const traditionalHtml = `
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div style="font-weight:900; font-size:1.02rem; color:#0F172A;">🧪 傳統參數模式：<span class="mono" style="color:#DC2626;">${_esc(selectedName)}</span></div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <button type="button" class="bb-hmi-btn" style="padding:4px 11px; background:#EFF6FF; border-color:#60A5FA; color:#1D4ED8;" onclick="bbOpenInstChooser(_isRfCatalogInstName('${_esc(selectedName)}') ? 'RF' : 'USABLE')">🔄 選錯了？重選其他儀器（回挑選清單）</button>
                <span style="font-size:0.86rem; font-weight:700; color:#64748B; background:#F1F5F9; padding:3px 9px; border-radius:999px;">此機型無專用人機，使用標準欄位</span>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px;">
              <label style="font-size:0.95rem; font-weight:700;">測項名稱 (Title)
                <input value="${_esc(c.title_name || `${selectedName} Test`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
              <label style="font-size:0.95rem; font-weight:700;">下限 DL
                <input value="${_esc(c.dl_val || '')}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
              <label style="font-size:0.95rem; font-weight:700;">上限 UL
                <input value="${_esc(c.ul_val || '')}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
              ${/devuart|scpicontroller|transmitter|vnxrfsw/i.test(selectedName) ? `
                <label style="grid-column:1/-1; font-size:0.95rem; font-weight:700;">SubDevice 指令 (:sDev.*)
                  <input value="${_esc(c.subdev_cmd || (/devuart/i.test(selectedName) ? ':sDev.Announce,"SAT{1},start"' : (/vnxrfsw/i.test(selectedName) ? ':sDev.SetSwitch,"1"' : ':sDev.OnOff,"ON"')))}" oninput="bbUpdateField(${idx},'subdev_cmd',this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              ` : ''}
            </div>
          </div>
        `;

        let hmiHtml = '';
        if (showHmi) {
          if (hmiKind === 'ni6009') {
            const niDriverMissing = (BB_STATE.niDaqmxInstalled === false) || insts.some(x => (x.Name === selectedName || x.Name === 'NI6008') && x.driver_missing);
            hmiHtml = `
              ${niDriverMissing ? `
                <div style="background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:8px; padding:9px 12px; color:#92400E; font-size:0.93rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <div>
                    <b>⚠️ 本機未安裝 NI-DAQmx 驅動（缺 <code>NationalInstruments.DAQmx.dll / nicaiu.dll</code>）：</b>
                    直接在本機開啟 <code>CentimaniSystem.exe</code> 載入 <code>NI6008</code> 會立即報 <code>FileNotFoundException</code>。若要在無驅動電腦試跑，請於匯出頁勾選「<b>⏸️ 無硬體試跑</b>」或改選其他儀器。
                  </div>
                  <button type="button" class="bb-hmi-btn" style="background:#FFFFFF; border-color:#D97706; color:#92400E;" onclick="bbSelectBuilderInst(${idx},'Agilent34401A')">🔄 改用免驅動 Agilent34401A</button>
                </div>
              ` : ''}
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                <div style="font-weight:900; color:#1E3A8A; font-size:1.05rem;">⚡ NI-6008 / NI-6009 圖解接線設定（點下方按鈕進入 32-Pin 圖解接線大視窗）</div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="bb-hmi-btn" onclick="bbSetInstNiPreset(${idx},1)">1 軌預設</button>
                  <button type="button" class="bb-hmi-btn" onclick="bbSetInstNiPreset(${idx},3)">3 軌 (5V/3V3/1V8)</button>
                  <button type="button" class="bb-hmi-btn" onclick="bbSetInstNiPreset(${idx},8)">8 軌 AI0~7</button>
                </div>
              </div>
              <div style="background:#EFF6FF; border:1.5px solid #60A5FA; border-radius:10px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                <div style="display:flex; flex-direction:column; gap:6px; flex:1; min-width:240px;">
                  <div style="font-weight:900; color:#1E3A8A; font-size:0.98rem;">
                    目前已配孔：<span class="mono">${_esc(c.mode || 'RSE')}</span> 模式 · 裝置 <span class="mono">${_esc(c.dev_id || 'Dev1')}</span> · 共 <b>${(c.channels || []).length}</b> 路通道
                  </div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                    ${(c.channels || []).slice(0, 3).map(ch => `
                      <span class="mono" style="background:#FFFFFF; border:1px solid #93C5FD; border-radius:999px; padding:3px 10px; font-size:0.84rem; font-weight:800; color:#1E3A8A;">
                        AI${_esc(ch.ch)} ${_esc(ch.name)} (${_esc(ch.dl)}~${_esc(ch.ul)}V)
                      </span>
                    `).join('')}
                    ${(c.channels || []).length > 3 ? `
                      <span style="background:#DBEAFE; border:1px solid #60A5FA; border-radius:999px; padding:3px 10px; font-size:0.82rem; font-weight:800; color:#1E40AF;">
                        … 其餘 ${(c.channels || []).length - 3} 路（見下方折疊清單）
                      </span>
                    ` : ''}
                  </div>
                </div>
                <button type="button" class="btn btn-primary-blue" style="padding:11px 18px; font-size:1rem; font-weight:900; white-space:nowrap;" onclick="bbOpenNi6DiagramFromBuilder(${idx})">🔌 開啟圖解接線大視窗</button>
              </div>
              <div class="bb-hmi-lcd" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <span>DEV: <b>${_esc(c.dev_id || 'Dev1')}</b> | MODE: <b>${_esc(c.mode || 'RSE')}</b> | CHANNELS: <b>${(c.channels || []).length}</b></span>
                <span style="color:#4ADE80;">:Dev.VOLTAGE,"${_esc(c.mode || 'RSE')},${_esc(c.sample_ms || '1000')},${(c.channels || []).map(x => x.ch).join(',') || '0'}"</span>
              </div>
            `;
          } else if (hmiKind === 'feasa') {
            const ledItems = _ensureLedItems(c);
            hmiHtml = `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-weight:900; color:#065F46; font-size:1.05rem;">💡 FeasaLED 光學人機介面（支援 RGB 多燈複選 ＋ 光纖通道）</span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="bb-hmi-btn" style="background:#FEF08A; border-color:#CA8A04; color:#0F172A; font-weight:900;" onclick="bbFeasaAddColor(${idx},'rgb')">🌈 RGB 三色全測 (Ch01~03)</button>
                <button type="button" class="bb-hmi-btn" style="background:#DCFCE7; border-color:#4ADE80; color:#14532D;" onclick="bbFeasaAddColor(${idx},'green')">+ 綠燈 515~535nm</button>
                <button type="button" class="bb-hmi-btn" style="background:#FFE4E6; border-color:#FB7185; color:#9F1239;" onclick="bbFeasaAddColor(${idx},'red')">+ 紅燈 620~645nm</button>
                <button type="button" class="bb-hmi-btn" style="background:#DBEAFE; border-color:#60A5FA; color:#1E40AF;" onclick="bbFeasaAddColor(${idx},'blue')">+ 藍燈 455~480nm</button>
                <button type="button" class="bb-hmi-btn" style="background:#FEF3C7; border-color:#FBBF24; color:#92400E;" onclick="bbFeasaAddColor(${idx},'amber')">+ 橘黃 580~600nm</button>
                <button type="button" class="bb-hmi-btn" style="background:#F8FAFC; border-color:#94A3B8; color:#0F172A;" onclick="bbFeasaAddColor(${idx},'white')">+ 白光 440~650nm</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <label style="font-weight:700;">控制驅動
                  <select onchange="bbUpdateField(${idx},'driver_mode',this.value,true)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <option value="analyser" ${c.driver_mode !== 'devuart' ? 'selected' : ''}>LED_analyser.dll</option>
                    <option value="devuart" ${c.driver_mode === 'devuart' ? 'selected' : ''}>DevUart.dll (:sDev.Send)</option>
                  </select>
                </label>
                <label style="font-weight:700;">測項標題 (Title)
                  <input value="${_esc(c.title_name || 'Feasa LED Color Check')}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
              <div style="font-weight:800; color:#0F172A;">已排定 LED 通道清單（共 ${ledItems.length} 顆燈號）：</div>
              <div style="display:flex; flex-direction:column; gap:6px; max-height:220px; overflow-y:auto;">
                ${ledItems.map((ld, li) => `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#F8FAFC; padding:6px 10px; border-radius:7px; border:1px solid #CBD5E1;">
                    <span class="mono" style="font-weight:900; color:#065F46;">Ch</span>
                    <input value="${_esc(ld.ch)}" oninput="bbUpdateListField(${idx},'led_items',${li},'ch',this.value)" class="mono" style="width:46px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <input value="${_esc(ld.label || '')}" placeholder="Green LED" oninput="bbUpdateListField(${idx},'led_items',${li},'label',this.value)" style="width:100px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">波長</span>
                    <input value="${_esc(ld.wave_dl)}" oninput="bbUpdateListField(${idx},'led_items',${li},'wave_dl',this.value)" class="mono" style="width:60px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span>~</span>
                    <input value="${_esc(ld.wave_ul)}" oninput="bbUpdateListField(${idx},'led_items',${li},'wave_ul',this.value)" class="mono" style="width:60px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">亮度下限</span>
                    <input value="${_esc(ld.int_min)}" oninput="bbUpdateListField(${idx},'led_items',${li},'int_min',this.value)" class="mono" style="width:68px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    ${ledItems.length > 1 ? `<button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="BB_STATE.stack[${idx}].config.led_items.splice(${li},1); bbRender();">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
              <div>
                <button type="button" class="bb-hmi-btn" onclick="bbFeasaAddColor(${idx},'green')">+ 新增 LED 光纖通道</button>
              </div>
            `;
          } else if (hmiKind === 'fc6000') {
            const fcMode = c.fc_mode || 'fcrg';
            hmiHtml = `
              <div style="font-weight:900; color:#6D28D9; font-size:1.05rem;">📶 ${_esc(selectedName)} Sub-GHz 頻率／功率計人機 (FCPM6000.dll)</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="bb-hmi-btn ${fcMode !== 'rst' ? 'active' : ''}" onclick="bbUpdateField(${idx},'fc_mode','fcrg',true)">📡 頻偏與功率量測 (FcRG · :Dev.rFRPW)</button>
                <button type="button" class="bb-hmi-btn ${fcMode === 'rst' ? 'active' : ''}" onclick="bbUpdateField(${idx},'fc_mode','rst',true)">🔄 裝置復位 Reset (Rst · :Dev.Rst)</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                <label style="font-weight:700;">測項標題 (Title)
                  <input value="${_esc(c.title_name || 'Sub-G_Cal')}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${fcMode !== 'rst' ? `
                  <label style="font-weight:700;">頻率下限 DL (MHz)
                    <input value="${_esc(c.dl_val || '433.4200')}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:700;">頻率上限 UL (MHz)
                    <input value="${_esc(c.ul_val || '434.4200')}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:700;">功率下限 (dBm)
                    <input value="${_esc(c.pwr_dl || '-20')}" oninput="bbUpdateField(${idx},'pwr_dl',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:700;">功率上限 (dBm)
                    <input value="${_esc(c.pwr_ul || '20')}" oninput="bbUpdateField(${idx},'pwr_ul',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
                <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; padding-top:20px; cursor:pointer;">
                  <input type="checkbox" ${c.use_slot_switch ? 'checked' : ''} onchange="bbUpdateField(${idx},'use_slot_switch',this.checked,true)">
                  <span>Switch 多槽參數 (FC6000-{1})</span>
                </label>
              </div>
              <div style="background:#F5F3FF; color:#5B21B6; border:1px solid #DDD6FE; border-radius:7px; padding:8px 10px; font-size:0.9rem;">
                依 Peter 02. RF SubG 實戰規範：<code>:ObtainDevice</code> ➔ <code>:Dev.GSN</code> ➔ <code>:Dev.CHECK</code> ➔ <code>:Dev.rFRPW</code> ($sg_Freq / $sg_PWR) ➔ <code>:ReleaseDevice</code>
              </div>
            `;
          } else if (hmiKind === 'rst') {
            const rstDrv = c.rst_driver_mode || 'main';
            const rstItems = _ensureRstItems(c);
            hmiHtml = `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-weight:900; color:#0F766E; font-size:1.05rem;">🔊 TrustSystem 13.0 聲學人機介面 (RST.dll · 支援 SPK+MIC 多測項)</span>
                <button type="button" class="bb-hmi-btn" style="background:#CCFBF1; border-color:#14B8A6; color:#0F766E;" onclick="bbRstQuickCombo(${idx},'spk_mic')">🔊🎤 一鍵全測 SPK + MIC1</button>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                <button type="button" class="bb-hmi-btn ${rstDrv === 'main' ? 'active' : ''}" onclick="bbUpdateField(${idx},'rst_driver_mode','main',true)">🎯 標準主裝置模式 (Peter 09. ACOUSTIC · :ObtainDevice)</button>
                <button type="button" class="bb-hmi-btn ${rstDrv === 'subdev' ? 'active' : ''}" onclick="bbUpdateField(${idx},'rst_driver_mode','subdev',true)">🧩 舊版 Sub=1 模式 (:ObtainSubDevice,"RST")</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <label style="font-weight:700;">測項標題 (Title)
                  <input value="${_esc(c.title_name || 'Acoustic SPL Test')}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${rstDrv !== 'main' ? `
                  <label style="font-weight:700;">ReturnData 解析工具
                    <input value="${_esc(c.parse_tool || 'TrustSystem_Return_Tool.exe')}" oninput="bbUpdateField(${idx},'parse_tool',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
              </div>
              <div style="font-weight:800; color:#0F172A;">已排定聲學 Phase 清單（共 ${rstItems.length} 項）：</div>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${rstItems.map((rm, ri) => `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#F8FAFC; padding:6px 10px; border-radius:7px; border:1px solid #CBD5E1;">
                    <select onchange="BB_STATE.stack[${idx}].config.rst_items[${ri}].ts_phase=this.value; bbRender();" class="mono" style="padding:4px 6px; border:1px solid #94A3B8; border-radius:5px; font-weight:800;">
                      ${['SPK','MIC1','RECMIC','SPKFR'].map(p => `<option value="${p}" ${rm.ts_phase === p ? 'selected' : ''}>${p}</option>`).join('')}
                    </select>
                    ${rstDrv === 'main' ? `<input value="${_esc(rm.return_item || '')}" placeholder="Freqresp -SPK-in1,0" oninput="bbUpdateListField(${idx},'rst_items',${ri},'return_item',this.value)" class="mono" style="width:165px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">` : ''}
                    <input value="${_esc(rm.ret_var || 'TS_SPL')}" placeholder="TS_SPL" oninput="bbUpdateListField(${idx},'rst_items',${ri},'ret_var',this.value)" class="mono" style="width:88px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">DL</span>
                    <input value="${_esc(rm.dl)}" oninput="bbUpdateListField(${idx},'rst_items',${ri},'dl',this.value)" class="mono" style="width:65px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">UL</span>
                    <input value="${_esc(rm.ul)}" oninput="bbUpdateListField(${idx},'rst_items',${ri},'ul',this.value)" class="mono" style="width:65px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    ${rstItems.length > 1 ? `<button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="BB_STATE.stack[${idx}].config.rst_items.splice(${ri},1); bbRender();">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
              <div>
                <button type="button" class="bb-hmi-btn" onclick="bbRstQuickCombo(${idx},'add')">+ 新增聲學 Phase 測項</button>
              </div>
              <div style="background:#CCFBF1; color:#115E59; border-radius:7px; padding:8px 10px; font-size:0.9rem;">
                ${rstDrv === 'main'
                  ? '主裝置序列 (Peter 09. ACOUSTIC)：<code>:ObtainDevice</code> ➔ <code>:Dev.SN_Number</code> ➔ <code>:Dev.Goto</code> ➔ <code>:Dev.TSCommand</code> ➔ <code>:Func.ChkFileExit</code> ➔ <code>:Dev.TSEnd</code> ➔ <code>:Dev.ReturnData</code>'
                  : '相容子裝置序列：<code>:ObtainSubDevice,"RST"</code> ➔ <code>:Utility.DFile,"ReturnData.txt"</code> ➔ <code>:sDev.Goto</code> ➔ <code>TSCommand</code> ➔ <code>TSEnd</code> ➔ <code>CMD</code>'}
              </div>
            `;
          } else if (hmiKind === 'ipower') {
            const pCh = String(c.pwr_ch || '1');
            const pAct = c.pwr_action || 'on';
            hmiHtml = `
              <div style="font-weight:900; color:#92400E; font-size:1.05rem;">🔌 ${_esc(selectedName)} 網路排插控制人機</div>
              <div>
                <div style="font-weight:800; margin-bottom:6px;">選擇控制插座 (Outlet)：</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${['1','2','3','4'].map(o => `
                    <button type="button" class="bb-hmi-btn ${pCh === o ? 'active' : ''}" onclick="bbUpdateField(${idx},'pwr_ch','${o}',true)">🔌 Outlet ${o}</button>
                  `).join('')}
                </div>
              </div>
              <div>
                <div style="font-weight:800; margin-bottom:6px;">電源控制動作：</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${[['on','🟢 開啟供電 ON'],['off','🔴 關閉供電 OFF'],['cycle','🔄 斷電重啟 Cycle']].map(([act, lbl]) => `
                    <button type="button" class="bb-hmi-btn ${pAct === act ? 'active' : ''}" onclick="bbUpdateField(${idx},'pwr_action','${act}',true)">${lbl}</button>
                  `).join('')}
                </div>
              </div>
              <div style="display:grid; grid-template-columns:1fr 180px; gap:10px;">
                <label style="font-weight:700;">測項標題
                  <input value="${_esc(c.title_name || `${selectedName} Outlet ${pCh}`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${pAct === 'cycle' ? `
                  <label style="font-weight:700;">放電等待 (ms)
                    <input type="number" value="${_esc(c.pwr_wait_ms || '500')}" oninput="bbUpdateField(${idx},'pwr_wait_ms',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : '<div></div>'}
              </div>
            `;
          } else if (hmiKind === 'psu') {
            const pAct = String(c.pwr_action || 'mscurr').toLowerCase();
            const isCurrAct = (pAct === 'mcurr' || pAct === 'mscurr');
            const isVoltAct = (pAct === 'msvolt');
            const isMultiAct = (pAct === 'multi' || !!c.psu_multi_enabled);
            const pVolt = String(c.pwr_volt || '12');
            const pCurr = String(c.pwr_curr || (/ps2005/i.test(selectedName) ? '4' : '2'));
            const psuItems = isMultiAct ? _ensurePsuItems(c, selectedName) : [];
            const modeLabelMap = { mcurr: '上電＋量開機電流', mscurr: '上電＋量開機電流 (MSCurr)', msvolt: '上電＋量輸出電壓 (MSVolt)', multi: `複合序列（${psuItems.length} 步：電流＋多段電壓）`, on: '僅開啟供電 ON', off: '關閉電源 OFF', cycle: '冷重開 Cycle' };
            hmiHtml = `
              <div style="font-weight:900; color:#92400E; font-size:1.05rem;">🔋 ${_esc(selectedName)} 程控電源供應器人機面板（支援上電同測電流＋多段電壓）</div>
              <div class="bb-hmi-lcd" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <span>SET OUTPUT: <b id="bbPsuLcdVolt_${idx}" style="color:#FDE047; font-size:1.15em;">${_esc(pVolt)} V</b> / <b id="bbPsuLcdCurr_${idx}" style="color:#4ADE80;">${_esc(pCurr)} A</b></span>
                <span>MODE: <b>${_esc(modeLabelMap[isMultiAct ? 'multi' : pAct] || pAct.toUpperCase())}</b></span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <span style="font-weight:800;">快選電壓：</span>
                ${['3.3','5','12','19','24'].map(v => `
                  <button type="button" class="bb-hmi-btn mono ${pVolt === v ? 'active' : ''}" onclick="bbUpdateField(${idx},'pwr_volt','${v}',true)">${v}V</button>
                `).join('')}
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="bb-hmi-btn ${(!isMultiAct && isCurrAct) ? 'active' : ''}" onclick="bbPsuSetAction(${idx},'mscurr')">⚡ 送電 + 量電流 (MSCurr)</button>
                <button type="button" class="bb-hmi-btn ${(!isMultiAct && isVoltAct) ? 'active' : ''}" onclick="bbPsuSetAction(${idx},'msvolt')">📏 送電 + 量電壓 (MSVolt)</button>
                <button type="button" class="bb-hmi-btn ${isMultiAct ? 'active' : ''}" style="${isMultiAct ? '' : 'background:#EFF6FF; border-color:#3B82F6; color:#1D4ED8;'}" onclick="bbPsuQuickCombo(${idx},'vi_both')">🔋⚡ 上電並同測：電流 ＋ 電壓</button>
                <button type="button" class="bb-hmi-btn" style="background:#EFF6FF; border-color:#60A5FA; color:#1D4ED8;" onclick="bbPsuQuickCombo(${idx},'dual_rail_5_12')">🔁 5V/12V 雙電軌輪測 (V+I)</button>
                <button type="button" class="bb-hmi-btn ${(!isMultiAct && pAct === 'on') ? 'active' : ''}" onclick="bbPsuSetAction(${idx},'on')">🟢 僅開啟供電 ON</button>
                <button type="button" class="bb-hmi-btn ${(!isMultiAct && pAct === 'off') ? 'active' : ''}" onclick="bbPsuSetAction(${idx},'off')">🔴 關閉電源 OFF</button>
                <button type="button" class="bb-hmi-btn ${(!isMultiAct && pAct === 'cycle') ? 'active' : ''}" onclick="bbPsuSetAction(${idx},'cycle')">🔄 冷重開 Cycle</button>
              </div>
              <div style="background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:8px; padding:8px 12px; font-size:0.86rem; color:#78350F; line-height:1.5;">
                <b>💡 上電怎麼同時量電流與多個電壓？</b>
                ① 先點上方「<b>🔋⚡ 上電並同測：電流 ＋ 電壓</b>」或使用下方「<b>＋ 新增量測電壓 / ＋ 新增量測電流 / ＋ 切換電壓</b>」，即可在同一次 <code>:ObtainDevice</code> 鎖定內執行 <code>:Dev.SetON</code> ➔ <code>:Delay</code> ➔ <code>:Dev.MSCurr</code> ➔ <code>:Dev.MSVolt</code>。
                ② 若要同時量測待測板上多點降壓電源軌（例 <code>5V / 3.3V / 1.8V</code>），請於左側再加入一顆 <b>🧪 儀器</b>（選 <code>NI6008</code> 或 <code>Agilent34401A</code>），放入 📦 群組即可同 Phase 連續量測！
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                <label style="font-weight:700;">預設輸出電壓 (V)
                  <input value="${_esc(pVolt)}" oninput="bbPsuUpdateVoltCurrLive(${idx},'pwr_volt',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">預設限流 (A)
                  <input value="${_esc(pCurr)}" oninput="bbPsuUpdateVoltCurrLive(${idx},'pwr_curr',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${(!isMultiAct && (isCurrAct || isVoltAct || pAct === 'cycle')) ? `
                  <label style="font-weight:700;">穩壓等待 (ms)
                    <input type="number" value="${_esc(c.pwr_wait_ms || '500')}" oninput="bbUpdateField(${idx},'pwr_wait_ms',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
                ${(!isMultiAct && (isCurrAct || isVoltAct)) ? `
                  <label style="font-weight:700;">${isVoltAct ? '電壓下限 DL (V)' : '電流下限 DL (A)'}
                    <input value="${_esc(c.dl_val || (isVoltAct ? '11.4' : '0.15'))}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:700;">${isVoltAct ? '電壓上限 UL (V)' : '電流上限 UL (A)'}
                    <input value="${_esc(c.ul_val || (isVoltAct ? '12.6' : '2.0'))}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  ${isCurrAct ? `
                    <label style="font-weight:700;">採樣次數 (例 5 -> MSCurr,5)
                      <input value="${_esc(c.pwr_sample_cnt || '')}" placeholder="空白單次" oninput="bbUpdateField(${idx},'pwr_sample_cnt',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                  ` : ''}
                  <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; padding-top:20px; cursor:pointer; color:#991B1B;">
                    <input type="checkbox" ${c.pwr_auto_off ? 'checked' : ''} onchange="bbUpdateField(${idx},'pwr_auto_off',this.checked,true)">
                    <span>測完後自動關閉供電 (OFF)</span>
                  </label>
                ` : ''}
                ${/pss1503|ps2005/i.test(selectedName) ? `
                  <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; padding-top:20px; cursor:pointer;">
                    <input type="checkbox" ${c.use_slot_switch ? 'checked' : ''} onchange="bbUpdateField(${idx},'use_slot_switch',this.checked,true)">
                    <span>Switch 多槽參數 (例 ${_esc(selectedName.split('-')[0])}-{1})</span>
                  </label>
                ` : ''}
              </div>
              <div style="background:#F8FAFC; border:1.5px solid #93C5FD; border-radius:9px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                  <span style="font-weight:900; color:#1E3A8A; font-size:0.93rem;">➕ 複數上電與量測編排（要在單次鎖定內增測多個電流／電壓請按下方按鈕）：</span>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="bb-hmi-btn" onclick="bbPsuAddRow(${idx},'mscurr')">+ 新增量測電流</button>
                    <button type="button" class="bb-hmi-btn" onclick="bbPsuAddRow(${idx},'msvolt')">+ 新增量測電壓</button>
                    <button type="button" class="bb-hmi-btn" onclick="bbPsuAddRow(${idx},'seton')">+ 新增送電/切電壓</button>
                    <button type="button" class="bb-hmi-btn" onclick="bbPsuAddRow(${idx},'off')">+ 關閉供電 OFF</button>
                  </div>
                </div>
                ${isMultiAct ? `
                  <div style="display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto;">
                    ${psuItems.map((pi, ri) => `
                      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#FFFFFF; padding:6px 10px; border-radius:7px; border:1px solid #CBD5E1;">
                        <span class="mono" style="font-weight:900; color:#1E40AF;">#${ri + 1}</span>
                        <select onchange="BB_STATE.stack[${idx}].config.psu_items[${ri}].cmd=this.value; bbRender();" class="mono" style="padding:4px 6px; border:1px solid #94A3B8; border-radius:5px; font-weight:800;">
                          ${[['seton','送電 SetON'],['mscurr','量電流 MSCurr'],['msvolt','量電壓 MSVolt'],['delay','等待 Delay'],['off','關閉電源 OFF']].map(([ck, cl]) => `<option value="${ck}" ${pi.cmd === ck ? 'selected' : ''}>${cl}</option>`).join('')}
                        </select>
                        ${pi.cmd === 'seton' ? `
                          <span>電壓V</span><input value="${_esc(pi.volt || '12')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'volt',this.value)" class="mono" style="width:58px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                          <span>限流A</span><input value="${_esc(pi.curr || '4')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'curr',this.value)" class="mono" style="width:52px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                          <span>穩壓ms</span><input value="${_esc(pi.wait_ms || '500')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'wait_ms',this.value)" class="mono" style="width:62px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                        ` : (pi.cmd === 'delay' ? `
                          <span>等待ms</span><input value="${_esc(pi.wait_ms || '500')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'wait_ms',this.value)" class="mono" style="width:72px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                        ` : (pi.cmd === 'off' ? `<span style="color:#991B1B; font-weight:700;">切斷電源輸出</span>` : `
                          <span>變數</span><input value="${_esc(pi.name || '')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'name',this.value)" class="mono" style="width:82px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                          <span>DL</span><input value="${_esc(pi.dl || '')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'dl',this.value)" class="mono" style="width:62px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                          <span>UL</span><input value="${_esc(pi.ul || '')}" oninput="bbUpdateListField(${idx},'psu_items',${ri},'ul',this.value)" class="mono" style="width:62px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                          ${pi.cmd === 'mscurr' ? `<span>次數</span><input value="${_esc(pi.cnt || '')}" placeholder="1" oninput="bbUpdateListField(${idx},'psu_items',${ri},'cnt',this.value)" class="mono" style="width:44px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">` : ''}
                        `))}
                        ${psuItems.length > 1 ? `<button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="BB_STATE.stack[${idx}].config.psu_items.splice(${ri},1); bbRender();">✕</button>` : ''}
                      </div>
                    `).join('')}
                  </div>
                ` : '<div style="font-size:0.84rem; color:#475569;">目前為單項快速模式；點擊上方任一「+ 新增…」按鈕即自動切換為多步驟序列編排。</div>'}
              </div>
            `;
          } else if (hmiKind === 'dmm') {
            const is34401 = /agilent34401/i.test(selectedName);
            const isMda = /mda2700|keithley2700/i.test(selectedName);
            const dModes = is34401
              ? [['MSVOLT', '直流電壓 MSVolt DC'], ['ACV', '交流電壓 MSVolt AC'], ['MSCURR', '直流電流 MSCurr DC'], ['MSRES', '電阻 MSRes'], ['MSFREQ', '頻率 MSFreq']]
              : (isMda ? [['DCV', '直流掃描 DC'], ['ACV', '交流掃描 AC']] : [['DCV', '直流電壓 DCV'], ['ACV', '交流電壓 ACV'], ['DCI', '直流電流 DCI'], ['RES', '電阻 RES'], ['FREQ', '頻率 FREQ']]);
            const dmmItems = _ensureDmmItems(c, selectedName);
            const activeFuncs = new Set(dmmItems.map(r => String(r.func || '').toUpperCase()));
            const firstItem = dmmItems[0] || {};
            hmiHtml = `
              <div style="font-weight:900; color:#1E40AF; font-size:1.05rem;">📏 ${_esc(selectedName)} 數位電錶 / 複數測項量測面板（可同時測電壓＋電流＋電阻）</div>
              <div class="bb-hmi-lcd" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span>QUEUED: <b style="color:#FDE047; font-size:1.15em;">${dmmItems.length} 項</b> | ITEMS: <b>${dmmItems.map(r => _esc(r.func)).join(' + ')}</b></span>
                <span style="color:#4ADE80;">首項: ${_esc(firstItem.func || 'MSVOLT')} (${_esc(firstItem.dl || '3.15')} ~ ${_esc(firstItem.ul || '3.45')})</span>
              </div>

              <!-- 類 RF 一鍵測量精靈：勾選多個檔位或一鍵套用全套組合 -->
              <div style="background:#F8FAFC; border:1.5px solid #93C5FD; border-radius:9px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <span style="font-weight:900; color:#1E3A8A; font-size:0.95rem;">⚡ 一鍵設定測量精靈（可直接勾選複數項目，不必三選一）：</span>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${isMda ? `
                      <button type="button" class="bb-hmi-btn" style="background:#EFF6FF; border-color:#3B82F6; color:#1D4ED8;" onclick="bbDmmQuickCombo(${idx},'mda_3rail')">⚡ 三軌巡檢 (Ch101~103)</button>
                    ` : `
                      <button type="button" class="bb-hmi-btn" style="background:#EFF6FF; border-color:#3B82F6; color:#1D4ED8;" onclick="bbDmmQuickCombo(${idx},'all_vir')">⚡ 一鍵全套：電壓 ＋ 電流 ＋ 電阻</button>
                    `}
                    <button type="button" class="bb-hmi-btn" onclick="bbDmmQuickCombo(${idx},'reset_single')">↺ 重置單項</button>
                  </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  ${dModes.map(([fn, lbl]) => {
                    const chk = activeFuncs.has(fn);
                    return `
                      <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; padding:5px 11px; border-radius:999px; border:1.5px solid ${chk ? '#2563EB' : '#CBD5E1'}; background:${chk ? '#DBEAFE' : '#FFFFFF'}; color:${chk ? '#1E3A8A' : '#334155'}; font-weight:800; font-size:0.88rem;">
                        <input type="checkbox" ${chk ? 'checked' : ''} onchange="bbDmmToggleModeCheck(${idx},'${fn}',this.checked)">
                        <span>${lbl}</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>

              <div style="display:grid; grid-template-columns:minmax(200px, 1fr); gap:10px;">
                <label style="font-weight:700;">測項區塊標題 (Title)
                  <input value="${_esc(c.title_name || `${selectedName} Multi-Measure Check`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-weight:800; color:#0F172A;">📋 已排定電錶測項清單（共 ${dmmItems.length} 筆，依序於單次鎖定內量測）：</span>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="bb-hmi-btn" onclick="bbDmmAddRow(${idx},'${is34401 ? 'MSVOLT' : 'DCV'}')">+ 新增電壓測項</button>
                  ${!isMda ? `<button type="button" class="bb-hmi-btn" onclick="bbDmmAddRow(${idx},'${is34401 ? 'MSCURR' : 'DCI'}')">+ 新增電流測項</button>` : ''}
                  ${!isMda ? `<button type="button" class="bb-hmi-btn" onclick="bbDmmAddRow(${idx},'${is34401 ? 'MSRES' : 'RES'}')">+ 新增電阻測項</button>` : ''}
                </div>
              </div>
              <div style="display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto;">
                ${dmmItems.map((dm, di) => `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#F8FAFC; padding:6px 10px; border-radius:7px; border:1px solid #CBD5E1;">
                    <span class="mono" style="font-weight:900; color:#1E40AF;">#${di + 1}</span>
                    <select onchange="BB_STATE.stack[${idx}].config.dmm_items[${di}].func=this.value; bbRender();" class="mono" style="padding:4px 6px; border:1px solid #94A3B8; border-radius:5px; font-weight:800;">
                      ${dModes.map(([fn, lbl]) => `<option value="${fn}" ${String(dm.func || '').toUpperCase() === fn ? 'selected' : ''}>${lbl}</option>`).join('')}
                    </select>
                    <span style="font-weight:700;">CH</span>
                    <input value="${_esc(dm.ch || '1')}" oninput="bbUpdateListField(${idx},'dmm_items',${di},'ch',this.value)" class="mono" style="width:68px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">變數</span>
                    <input value="${_esc(dm.name || '')}" placeholder="DMM_Val" oninput="bbUpdateListField(${idx},'dmm_items',${di},'name',this.value)" class="mono" style="width:110px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">DL</span>
                    <input value="${_esc(dm.dl)}" oninput="bbUpdateListField(${idx},'dmm_items',${di},'dl',this.value)" class="mono" style="width:68px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">UL</span>
                    <input value="${_esc(dm.ul)}" oninput="bbUpdateListField(${idx},'dmm_items',${di},'ul',this.value)" class="mono" style="width:68px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    ${dmmItems.length > 1 ? `<button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="BB_STATE.stack[${idx}].config.dmm_items.splice(${di},1); bbRender();">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
            `;
          } else if (hmiKind === 'dio') {
            const dPin = c.dio_pin || 'P0.0';
            const dAct = c.dio_action || 'high';
            hmiHtml = `
              <div style="font-weight:900; color:#1E40AF; font-size:1.05rem;">🎛️ DIO6509 數位 I/O 腳位人機控制</div>
              <div>
                <div style="font-weight:800; margin-bottom:6px;">選擇 Port 0 腳位：</div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${Array.from({ length: 8 }, (_, k) => `P0.${k}`).map(p => `
                    <button type="button" class="bb-hmi-btn mono ${dPin === p ? 'active' : ''}" onclick="bbUpdateField(${idx},'dio_pin','${p}',true)">${p}</button>
                  `).join('')}
                </div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${[['high','⬆️ 設為 High (1)'],['low','⬇️ 設為 Low (0)'],['read','🔍 讀取狀態 DI_Read']].map(([act, lbl]) => `
                  <button type="button" class="bb-hmi-btn ${dAct === act ? 'active' : ''}" onclick="bbUpdateField(${idx},'dio_action','${act}',true)">${lbl}</button>
                `).join('')}
              </div>
              <label style="font-weight:700;">測項標題
                <input value="${_esc(c.title_name || `DIO ${dPin} Control`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
            `;
          } else if (hmiKind === 'rf_pmeter') {
            const pmImg = /u2004/i.test(selectedName) ? '/images/U2004A.png' : '/images/E4418B.png';
            const pmItems = _ensurePmItems(c);
            hmiHtml = `
              <div style="font-weight:900; color:#92400E; font-size:1.05rem;">⚡ ${_esc(selectedName)} 純 RF 功率計人機介面 (支援多頻點連測)</div>
              <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap; background:#FFFBEB; border:1.5px solid #FCD34D; border-radius:9px; padding:10px 14px;">
                <img src="${pmImg}" alt="${_esc(selectedName)}" style="width:190px; height:95px; object-fit:contain; background:#FFFFFF; border:1px solid #FDE68A; border-radius:8px; padding:4px;">
                <div style="display:flex; flex-direction:column; gap:6px; flex:1; min-width:220px;">
                  <div style="font-weight:800; color:#78350F;">一鍵常用頻點組合：</div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="bb-hmi-btn" style="background:#FEF3C7; border-color:#F59E0B; color:#92400E;" onclick="bbPmQuickCombo(${idx},'24g_3ch')">⚡ 2.4G CH1/6/11 三頻</button>
                    <button type="button" class="bb-hmi-btn" style="background:#EFF6FF; border-color:#60A5FA; color:#1D4ED8;" onclick="bbPmQuickCombo(${idx},'dual_band')">🚀 2.4G + 5G 雙頻</button>
                    <button type="button" class="bb-hmi-btn" onclick="bbPmQuickCombo(${idx},'add')">+ 新增頻點</button>
                  </div>
                </div>
              </div>
              <label style="font-weight:700;">測項標題 (Title)
                <input value="${_esc(c.title_name || `${selectedName} RF Power Test`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${pmItems.map((pm, pi) => `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#F8FAFC; padding:6px 10px; border-radius:7px; border:1px solid #CBD5E1;">
                    <span class="mono" style="font-weight:900; color:#92400E;">#${pi + 1}</span>
                    <span style="font-weight:700;">MHz</span>
                    <input value="${_esc(pm.freq)}" oninput="bbUpdateListField(${idx},'pm_items',${pi},'freq',this.value)" class="mono" style="width:74px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">Loss</span>
                    <input value="${_esc(pm.loss)}" oninput="bbUpdateListField(${idx},'pm_items',${pi},'loss',this.value)" class="mono" style="width:55px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">DL</span>
                    <input value="${_esc(pm.dl)}" oninput="bbUpdateListField(${idx},'pm_items',${pi},'dl',this.value)" class="mono" style="width:62px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">UL</span>
                    <input value="${_esc(pm.ul)}" oninput="bbUpdateListField(${idx},'pm_items',${pi},'ul',this.value)" class="mono" style="width:62px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    ${pmItems.length > 1 ? `<button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="BB_STATE.stack[${idx}].config.pm_items.splice(${pi},1); bbRender();">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
            `;
          } else if (hmiKind === 'spec_analyzer') {
            const saMode = String(c.sa_mode || 'RFPWR');
            hmiHtml = `
              <div style="font-weight:900; color:#5B21B6; font-size:1.05rem;">📻 Keysight N9000A (SAn9000) 頻譜分析儀人機介面</div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; background:#F5F3FF; border:1.5px solid #C4B5FD; border-radius:9px; padding:10px;">
                <div style="background:#FFFFFF; border:1px solid #DDD6FE; border-radius:8px; padding:6px; text-align:center;">
                  <div style="font-size:0.8rem; font-weight:800; color:#5B21B6; margin-bottom:4px;">前面板（RF IN 50Ω）</div>
                  <img src="/images/SAn9000.png" alt="Keysight N9000A 前面板" style="width:100%; height:110px; object-fit:contain;">
                </div>
                <div style="background:#FFFFFF; border:1px solid #DDD6FE; border-radius:8px; padding:6px; text-align:center;">
                  <div style="font-size:0.8rem; font-weight:800; color:#1D4ED8; margin-bottom:4px;">後面板（LAN / GPIB / USB / 10MHz）</div>
                  <img src="/images/SAn9000_Back.png" alt="Keysight N9000A 後面板" style="width:100%; height:110px; object-fit:contain;">
                </div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${[['RFPWR', '📶 峰值功率 dBm'], ['FREQ', '🎯 單音頻率精度 MHz'], ['SMASK', '📉 頻譜遮罩 / 雜散 Mask']].map(([md, lbl]) => `
                  <button type="button" class="bb-hmi-btn ${saMode === md ? 'active' : ''}" onclick="bbUpdateField(${idx},'sa_mode','${md}',true)">${lbl}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                <label style="font-weight:700;">中心頻率 (MHz)
                  <input value="${_esc(c.sa_freq || '2437')}" oninput="bbUpdateField(${idx},'sa_freq',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">掃描頻寬 Span (MHz)
                  <input value="${_esc(c.sa_span || '20')}" oninput="bbUpdateField(${idx},'sa_span',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">下限 DL
                  <input value="${_esc(c.dl_val || '-10')}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">上限 UL
                  <input value="${_esc(c.ul_val || '25')}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `;
          } else if (hmiKind === 'rf_switch') {
            const swPort = String(c.rf_sw_port || '1');
            const isOsp = /osp120/i.test(selectedName);
            hmiHtml = `
              <div style="font-weight:900; color:#334155; font-size:1.05rem;">🔀 ${_esc(selectedName)} ${isOsp ? 'NFT / RF 多路功率切換器 (NFT.dll)' : 'RF 射頻切換開關 (vnxRFSW)'}</div>
              ${isOsp ? `
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:9px; padding:10px;">
                  <img src="/images/OSP120.png" alt="R&S OSP120" style="width:100%; height:105px; object-fit:contain; background:#FFFFFF; border-radius:6px;">
                  <img src="/images/OSP120_Module.png" alt="OSP120 切換模組" style="width:100%; height:105px; object-fit:contain; background:#FFFFFF; border-radius:6px;">
                </div>
              ` : ''}
              <div>
                <div style="font-weight:800; margin-bottom:6px;">選擇通道 Port：</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  ${['1', '2', '3', '4', '5', '6', '7', '8'].map(p => `
                    <button type="button" class="bb-hmi-btn mono ${swPort === p ? 'active' : ''}" onclick="bbUpdateField(${idx},'rf_sw_port','${p}',true); bbUpdateField(${idx},'subdev_cmd',':sDev.setSwitch,\\"1\\",\\"${p}\\"')">Port ${p}</button>
                  `).join('')}
                </div>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                <label style="font-weight:700;">測項標題 (Title)
                  <input value="${_esc(c.title_name || `${selectedName} Port ${swPort}`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${isOsp ? `
                  <label style="font-weight:700;">中心頻率 MHz (:Dev.Power)
                    <input value="${_esc(c.osp_freq || '2441')}" oninput="bbUpdateField(${idx},'osp_freq',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
              </div>
            `;
          } else if (hmiKind === 'scope') {
            const scopeItems = _ensureScopeItems(c);
            hmiHtml = `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-weight:900; color:#1E40AF; font-size:1.05rem;">〰️ ${_esc(selectedName)} 示波器波形量測人機介面（支援多波道/多指標連測）</span>
                <button type="button" class="bb-hmi-btn" style="background:#EFF6FF; border-color:#60A5FA; color:#1D4ED8;" onclick="bbScopeQuickCombo(${idx},'vpp_freq')">⚡ CH1 峰對峰 Vpp + 頻率 Hz</button>
              </div>
              <label style="font-weight:700;">測項標題 (Title)
                <input value="${_esc(c.title_name || 'Scope Measure Test')}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
              </label>
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${scopeItems.map((sc, si) => `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#F8FAFC; padding:6px 10px; border-radius:7px; border:1px solid #CBD5E1;">
                    <select onchange="BB_STATE.stack[${idx}].config.scope_items[${si}].ch=this.value; bbRender();" class="mono" style="padding:4px 6px; border:1px solid #94A3B8; border-radius:5px; font-weight:800;">
                      ${['CH1','CH2','CH3','CH4'].map(ch => `<option value="${ch}" ${sc.ch === ch ? 'selected' : ''}>${ch}</option>`).join('')}
                    </select>
                    <select onchange="BB_STATE.stack[${idx}].config.scope_items[${si}].func=this.value; bbRender();" class="mono" style="padding:4px 6px; border:1px solid #94A3B8; border-radius:5px; font-weight:800;">
                      ${[['PK2PK','峰對峰 Vpp'],['RMS','均方根 RMS'],['FREQ','頻率 Hz'],['MEAN','平均值'],['AMPL','振幅']].map(([fn, lbl]) => `<option value="${fn}" ${sc.func === fn ? 'selected' : ''}>${lbl}</option>`).join('')}
                    </select>
                    <span style="font-weight:700;">DL</span>
                    <input value="${_esc(sc.dl)}" oninput="bbUpdateListField(${idx},'scope_items',${si},'dl',this.value)" class="mono" style="width:65px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    <span style="font-weight:700;">UL</span>
                    <input value="${_esc(sc.ul)}" oninput="bbUpdateListField(${idx},'scope_items',${si},'ul',this.value)" class="mono" style="width:65px; padding:4px; border:1px solid #94A3B8; border-radius:5px;">
                    ${scopeItems.length > 1 ? `<button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="BB_STATE.stack[${idx}].config.scope_items.splice(${si},1); bbRender();">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
              <div>
                <button type="button" class="bb-hmi-btn" onclick="bbScopeQuickCombo(${idx},'add')">+ 新增波形測項</button>
              </div>
            `;
          } else if (hmiKind === 'eload') {
            const elMode = String(c.eload_mode || 'CC');
            hmiHtml = `
              <div style="font-weight:900; color:#92400E; font-size:1.05rem;">🪫 ${_esc(selectedName)} 程控電子負載人機介面</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${[['CC', '⚡ 定電流模式 CC (A)'], ['CV', '🔋 定電壓模式 CV (V)'], ['CR', '🔌 定電阻模式 CR (Ω)'], ['OFF', '🔴 關閉負載 OFF']].map(([m, lbl]) => `
                  <button type="button" class="bb-hmi-btn ${elMode === m ? 'active' : ''}" onclick="bbUpdateField(${idx},'eload_mode','${m}',true)">${lbl}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                <label style="font-weight:700;">測項標題 (Title)
                  <input value="${_esc(c.title_name || `${selectedName} E-Load ${elMode}`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">抽載設定值
                  <input value="${_esc(c.eload_val || '1.0')}" oninput="bbUpdateField(${idx},'eload_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">回讀下限 DL
                  <input value="${_esc(c.dl_val || '0.9')}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">回讀上限 UL
                  <input value="${_esc(c.ul_val || '1.1')}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `;
          } else if (hmiKind === 'audio_ana') {
            const auFreq = String(c.audio_freq || '1000');
            hmiHtml = `
              <div style="font-weight:900; color:#0F766E; font-size:1.05rem;">🎵 ${_esc(selectedName)} 聲學音訊分析人機介面</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                <span style="font-weight:800;">測試音頻：</span>
                ${['500', '1000', '2000', '4000'].map(f => `
                  <button type="button" class="bb-hmi-btn mono ${auFreq === f ? 'active' : ''}" onclick="bbUpdateField(${idx},'audio_freq','${f}',true)">${f} Hz</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                <label style="font-weight:700;">測項標題 (Title)
                  <input value="${_esc(c.title_name || `${selectedName} Audio ${auFreq}Hz`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">下限 DL
                  <input value="${_esc(c.dl_val || '60.0')}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">上限 UL
                  <input value="${_esc(c.ul_val || '100.0')}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `;
          } else if (hmiKind === 'utility_dev') {
            const isSubDev = /devuart|scpicontroller|transmitter|vnxrfsw/i.test(selectedName);
            const curMeta = (insts.find(i => i.Name === selectedName) || {});
            hmiHtml = `
              <div style="font-weight:900; color:#1E40AF; font-size:1.05rem;">🧪 ${_esc(selectedName)} 專用儀器控制人機面板</div>
              <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:8px 12px; font-size:0.88rem; color:#334155;">
                <b>機台說明：</b>${_esc(curMeta.Desc || selectedName)}｜<span class="mono">${_esc(curMeta.ControlDLL || '')}</span>（可用指令：<code>${_esc(curMeta.Functions || 'Standard')}</code>）
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px;">
                <label style="font-weight:700;">測項名稱 (Title)
                  <input value="${_esc(c.title_name || `${selectedName} Test`)}" oninput="bbUpdateField(${idx},'title_name',this.value)" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">下限 DL
                  <input value="${_esc(c.dl_val || '')}" oninput="bbUpdateField(${idx},'dl_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:700;">上限 UL
                  <input value="${_esc(c.ul_val || '')}" oninput="bbUpdateField(${idx},'ul_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${isSubDev ? `
                  <label style="grid-column:1/-1; font-weight:700;">SubDevice 控制指令 (:sDev.*)
                    <input value="${_esc(c.subdev_cmd || (/devuart/i.test(selectedName) ? ':sDev.Announce,"SAT{1},start"' : ':sDev.OnOff,"ON"'))}" oninput="bbUpdateField(${idx},'subdev_cmd',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
              </div>
            `;
          } else if (hmiKind === 'rf') {
            const rfEng = _getRfEngine(c);
            const isMt8870 = /mt8870/i.test(selectedName);
            const isIqFlex = /iqflex/i.test(selectedName);
            const rfPortText = isMt8870 ? 'TRX1 / TRX2 (Port 1~12)' : (isIqFlex ? 'RF1 / RF2' : 'RF1A ~ RF4B');
            const txList = Array.isArray(c.tx_tests) ? c.tx_tests : [];
            const rxList = Array.isArray(c.rx_tests) ? c.rx_tests : [];
            const btTxList = Array.isArray(c.bt_tx_tests) ? c.bt_tx_tests : [];
            const btRxList = Array.isArray(c.bt_rx_tests) ? c.bt_rx_tests : [];
            const lteList = Array.isArray(c.lte_tests) ? c.lte_tests : [];
            const qMode = String(c.rf_quick_mode || 'tx').toLowerCase();
            const showFullLimits = !!c.rf_edit_limits;
            const totalRfRows = txList.length + rxList.length + btTxList.length + btRxList.length + lteList.length;
            const rfTab = (c.rf_ui_tab === 'wiring') ? 'wiring' : 'test';
            const rfTech = (() => {
              let t = String(c.rf_tech || 'wifi24');
              if (isIqFlex && (t === 'wifi5' || t === 'lte')) t = 'wifi24';
              if (!isMt8870 && t === 'lte') t = 'wifi24';
              return t;
            })();

            const freqChipHas = (freqStr) => {
              const ch = _rfInputToCh(freqStr);
              const hasTx = txList.some(r => _rfInputToCh(r.channel) === ch);
              const hasRx = rxList.some(r => _rfInputToCh(r.channel) === ch);
              if (qMode === 'both') return hasTx && hasRx;
              if (qMode === 'rx') return hasRx;
              return hasTx;
            };
            const btChipHas = (freqMhz) => {
              const f = String(freqMhz);
              const hasTx = btTxList.some(r => String(r.freq_mhz) === f);
              const hasRx = btRxList.some(r => String(r.freq_mhz) === f);
              if (qMode === 'both') return hasTx && hasRx;
              if (qMode === 'rx') return hasRx;
              return hasTx;
            };

            const _defRfSet = isMt8870
              ? 'Ethernet,192.168.2.1,1,1,1,1,Device\\MT8870A_PathLoss.ini'
              : (/iqflex/i.test(selectedName)
                  ? '*$(IQ_IP),0,0,3,60000,PathLoss.ini'
                  : (/xelm8-b/i.test(selectedName) ? '*$(IQ_IP),1,2,*$(IQapt),60000,XelM8_PathLoss-B.ini' : '192.168.100.254,1,2,1,60000,PathLoss.ini'));
            const curSetStr = String(c.settings_str || _defRfSet);
            const setParts = curSetStr.split(',');

            const rfWiringStageHtml = _buildRfWiringStageHtml(idx, c, selectedName, rfEng, rfPortText, { layoutMode: 'tab' });
            const rfModelHeroHtml = _buildRfModelHeroHtml(idx, c, selectedName);

            const mentorGuideBody = `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:10px; font-size:0.88rem; color:#334155; line-height:1.55;">
                <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:7px; padding:9px;">
                  <div style="font-weight:900; color:#1E3A8A; margin-bottom:4px;">📐 一、新手怎麼測（30 秒搞懂原理）</div>
                  <div>• <b>TX (測發射)</b>：電腦叫待測板一直發射訊號 ➔ 儀器接住並檢查「功率 dBm 夠不夠、訊號 EVM 乾不乾淨」。</div>
                  <div>• <b>RX (測接收)</b>：儀器發送固定的微弱測試包（如 <code>-59 dBm</code>）➔ 最後問待測板「收到幾包 (<code>RxOK</code>)」。</div>
                  <div>• <b>試跑黃金順序</b>：第一次調機先按 <b>「🧪 最小試跑」</b> 只測 1 個頻率，通了再改標準 3 頻，能大幅省下除錯時間。</div>
                </div>
                <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:7px; padding:9px;">
                  <div style="font-weight:900; color:#92400E; margin-bottom:4px;">🔌 二、現場接線 4 大技巧（最常造成誤判）</div>
                  <div>• <b>1. 線損補償 (<code>PathLoss.ini</code>)</b>：線材、轉接頭與箱體會吃掉 <b>1.5 ~ 4 dB</b>；沒設定補償時量到的功率會整組偏低。</div>
                  <div>• <b>2. SMA 接頭勿折直角、鎖緊但別鎖死</b>：接觸不良會造成每次重測跳動 <b>3 ~ 10 dB</b>。</div>
                  <div>• <b>3. 確認實接埠位</b>：線接在儀器哪個 RF Port，就要與下方的天線 <code>Chain / Port</code> 一致。</div>
                  <div>• <b>4. 關好屏蔽箱門</b>：測 RX 靈敏度若沒進屏蔽箱，外部 Wi-Fi 雜訊會讓封包數忽高忽低。</div>
                </div>
                <div style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:7px; padding:9px;">
                  <div style="font-weight:900; color:#065F46; margin-bottom:4px;">🧭 三、關鍵名詞白話翻譯</div>
                  <div>• <b>頻率 MHz / CH</b>：<code>2412 MHz = CH1</code>、<code>2437 = CH6</code>；藍牙 <code>2402 / 2440 / 2480 MHz</code>（系統自動對應）。</div>
                  <div>• <b>EVM 上限 (dB)</b>：訊號歪斜誤差，<b>負值越大越乾淨</b>（例：量到 <code>-32</code> 優於門檻 <code>-28</code> 即 PASS）。</div>
                  <div>• <b>VSG 電平 (dBm)</b>：RX 時儀器發給板子的音量（越負代表測試距離越遠、門檻越嚴苛）。</div>
                </div>
              </div>
            `;

            const techList = [
              ['wifi24', '📶 Wi-Fi 2.4G', true, '測 2412 / 2437 / 2462 MHz TX 功率·EVM 與 RX 靈敏度'],
              ['wifi5', '📶 Wi-Fi 5G', !isIqFlex, isIqFlex ? 'LitePoint IQflex 僅支援 2.4GHz / BT' : '測 5180 / 5500 / 5745 MHz TX 與 RX'],
              ['bt', '🔵 藍牙 BT / BLE', true, '測 2402 / 2440 / 2480 MHz 藍牙發射功率與接收封包'],
              ['lte', '📱 LTE / Cellular', isMt8870, isMt8870 ? 'MT8870A 測 LTE Band 1 / 3 / 7 / 41' : '需選用 Anritsu MT8870A 支援蜂巢式 LTE 測試'],
            ];

            const wiz24 = (c.rf_wiz_wifi24 !== false);
            const wiz5 = !isIqFlex && (rfEng !== 'mt7682_xelm8') && (c.rf_wiz_wifi5 !== false);
            const wizBt = (c.rf_wiz_bt !== false);
            const wizLte = isMt8870 && Boolean(c.rf_wiz_lte);
            const wizDir = String(c.rf_wiz_dir || 'both');
            const wizScope = (c.rf_wiz_wifi_scope === 'all') ? 'all' : 'std';
            const wizWifiAnts = (rfEng === 'mt7682_xelm8') ? ['1'] : _rfGetWifiAnts(c);
            const wizBtAnts = _rfGetBtAnts(c);
            const wiz24Cnt = wiz24 ? (wizScope === 'all' ? 11 : 3) : 0;
            const wiz5Cnt = wiz5 ? (wizScope === 'all' ? 25 : 6) : 0;
            const wizDirMul = (wizDir === 'both') ? 2 : 1;
            const wizWifiRowsEst = (wiz24Cnt + wiz5Cnt) * wizWifiAnts.length * wizDirMul;
            const wizBtTxEst = (wizBt && (wizDir === 'both' || wizDir === 'tx')) ? (3 * wizBtAnts.length) : 0;
            const wizBtRxEst = (wizBt && (wizDir === 'both' || wizDir === 'rx')) ? ((wizScope === 'all' ? 3 : 1) * wizBtAnts.length) : 0;
            const wizLteEst = wizLte ? 4 : 0;
            const wizTotalEst = wizWifiRowsEst + wizBtTxEst + wizBtRxEst + wizLteEst;
            const wizIsSynced = (totalRfRows === wizTotalEst && wizTotalEst > 0);

            const step1Body = `
              <div style="display:flex; flex-direction:column; gap:14px;">
                <!-- ⚡ 一鍵組合精靈：你要測試什麼？＋幾根天線？ -->
                <div style="background:linear-gradient(135deg,#F0FDF4 0%,#EFF6FF 100%); border:2px solid #3B82F6; border-radius:10px; padding:12px 14px; display:flex; flex-direction:column; gap:10px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div style="font-weight:900; color:#0F172A; font-size:0.99rem;">⚡ 一鍵組合精靈：點選「你要測什麼」與「幾根天線」，立即同步產生 Wi-Fi ＋ BT 至 STEP 2</div>
                    <span style="font-size:0.82rem; font-weight:900; color:${wizIsSynced ? '#065F46' : '#92400E'}; background:${wizIsSynced ? '#D1FAE5' : '#FEF3C7'}; border:1px solid ${wizIsSynced ? '#34D399' : '#F59E0B'}; padding:2px 10px; border-radius:999px;">
                      ${wizIsSynced ? `✅ STEP 2 已同步：共 ${totalRfRows} 筆測項` : `⚠️ 目前 STEP 2 僅 ${totalRfRows} 筆（尚未套用下方 ${wizTotalEst} 筆）`}
                    </span>
                  </div>

                  <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px; background:#FFFFFF; border:1px solid #BFDBFE; border-radius:8px; padding:8px 10px;">
                    <span style="font-weight:900; color:#1E3A8A; font-size:0.9rem;">① 你要測試什麼：</span>
                    <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; padding:4px 10px; border-radius:7px; border:1.5px solid ${wiz24 ? '#2563EB' : '#CBD5E1'}; background:${wiz24 ? '#EFF6FF' : '#F8FAFC'}; font-weight:800; font-size:0.87rem; color:${wiz24 ? '#1D4ED8' : '#64748B'};">
                      <input type="checkbox" ${wiz24 ? 'checked' : ''} onchange="bbRfWizardUpdate(${idx},'rf_wiz_wifi24',this.checked)">Wi-Fi 2.4G
                    </label>
                    <label style="display:inline-flex; align-items:center; gap:5px; cursor:${(isIqFlex || rfEng === 'mt7682_xelm8') ? 'not-allowed' : 'pointer'}; padding:4px 10px; border-radius:7px; border:1.5px solid ${wiz5 ? '#2563EB' : '#CBD5E1'}; background:${wiz5 ? '#EFF6FF' : '#F8FAFC'}; font-weight:800; font-size:0.87rem; color:${wiz5 ? '#1D4ED8' : '#64748B'}; opacity:${(isIqFlex || rfEng === 'mt7682_xelm8') ? '0.5' : '1'};">
                      <input type="checkbox" ${wiz5 ? 'checked' : ''} ${(isIqFlex || rfEng === 'mt7682_xelm8') ? 'disabled' : ''} onchange="bbRfWizardUpdate(${idx},'rf_wiz_wifi5',this.checked)">Wi-Fi 5G
                    </label>
                    <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; padding:4px 10px; border-radius:7px; border:1.5px solid ${wizBt ? '#4338CA' : '#CBD5E1'}; background:${wizBt ? '#EEF2FF' : '#F8FAFC'}; font-weight:800; font-size:0.87rem; color:${wizBt ? '#4338CA' : '#64748B'};">
                      <input type="checkbox" ${wizBt ? 'checked' : ''} onchange="bbRfWizardUpdate(${idx},'rf_wiz_bt',this.checked)">藍牙 BT / BLE
                    </label>
                    ${isMt8870 ? `
                      <label style="display:inline-flex; align-items:center; gap:5px; cursor:pointer; padding:4px 10px; border-radius:7px; border:1.5px solid ${wizLte ? '#D97706' : '#CBD5E1'}; background:${wizLte ? '#FFFBEB' : '#F8FAFC'}; font-weight:800; font-size:0.87rem; color:${wizLte ? '#B45309' : '#64748B'};">
                        <input type="checkbox" ${wizLte ? 'checked' : ''} onchange="bbRfWizardUpdate(${idx},'rf_wiz_lte',this.checked)">LTE (MT8870A)
                      </label>
                    ` : ''}
                    <span style="margin-left:6px; font-weight:900; color:#334155; font-size:0.86rem;">測項：</span>
                    ${[['both', 'TX ＋ RX 全測'], ['tx', '只測 TX'], ['rx', '只測 RX']].map(([dk, dl]) => `
                      <button type="button" class="bb-opt-pill ${wizDir === dk ? 'active' : ''}" style="padding:3px 10px; font-size:0.84rem;" onclick="bbRfWizardUpdate(${idx},'rf_wiz_dir','${dk}')">${dl}</button>
                    `).join('')}
                  </div>

                  <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; background:#FFFFFF; border:1px solid #BFDBFE; border-radius:8px; padding:8px 10px;">
                    <span style="font-weight:900; color:#1E3A8A; font-size:0.9rem;">② 產品有幾根天線：</span>
                    <span style="font-size:0.83rem; font-weight:800; color:#334155;">Wi-Fi：</span>
                    ${[1, 2, 3, 4, 5, 6, 7, 8].map(cnt => {
                      const isMatch = (wizWifiAnts.length === cnt && wizWifiAnts.every((a, k) => a === String(k + 1)));
                      return `<button type="button" class="bb-opt-pill ${isMatch ? 'active' : ''}" style="padding:3px 9px; font-size:0.84rem;" onclick="bbRfWizardSetWifiAnt(${idx},${cnt})">${cnt} 根</button>`;
                    }).join('')}
                    <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.82rem; font-weight:800; color:#475569; margin-left:4px;">自訂:
                      <input type="number" min="1" max="16" value="${wizWifiAnts.length}" class="mono" style="width:46px; padding:2px 4px; border:1px solid #94A3B8; border-radius:5px; text-align:center;" onchange="bbRfWizardSetWifiAnt(${idx},this.value)">
                    </label>
                    <span style="margin-left:8px; font-size:0.83rem; font-weight:800; color:#334155;">BT：</span>
                    ${[['ant1', '1 根 (Ant1)'], ['dual', '2 根 (Ant1+2)']].map(([bk, bl]) => `
                      <button type="button" class="bb-opt-pill ${(c.bt_ant_mode || 'ant1') === bk ? 'active' : ''}" style="padding:3px 9px; font-size:0.83rem;" onclick="bbRfWizardSetBtAnt(${idx},'${bk}')">${bl}</button>
                    `).join('')}
                    ${isIqFlex && wizWifiAnts.length > 2 ? `<span style="font-size:0.78rem; color:#B45309; font-weight:800;">（註：IQflex 實體為 RF1/RF2 兩孔，選 3+ 根請搭配外接切換盒）</span>` : ''}
                  </div>

                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div style="display:flex; align-items:center; flex-wrap:wrap; gap:7px;">
                      <span style="font-weight:900; color:#1E3A8A; font-size:0.88rem;">③ 頻率範圍：</span>
                      <button type="button" class="bb-opt-pill ${wizScope === 'std' ? 'active' : ''}" data-pop-tip="產線預設：2.4G 取 CH1/6/11，5G 取各 Band 代表頻點 (CH36/48/64/100/149/165)，兼顧覆蓋率與節拍時間" style="padding:4px 11px; font-size:0.85rem;" onclick="bbRfWizardUpdate(${idx},'rf_wiz_wifi_scope','std')">🌿 方案 A：標準高/中/低及 5G 代表頻點（預設）</button>
                      <button type="button" class="bb-opt-pill ${wizScope === 'all' ? 'active' : ''}" data-pop-tip="DVT 掃描進階選項：展開 2.4G CH1~CH11 全部頻道與 5G 全部 25 個頻道（含 BT 3 頻 TX+RX）" style="padding:4px 11px; font-size:0.85rem;" onclick="bbRfWizardUpdate(${idx},'rf_wiz_wifi_scope','all')">📡 進階：展開所有 CH1~CH11 / 全 5G 頻道</button>
                    </div>
                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                      <button type="button" class="bb-hmi-btn" data-pop-tip="清除目前所有 RF / BT / LTE 測項並將天線與勾選條件重設回初始狀態" style="padding:7px 12px; font-size:0.88rem; color:#B91C1C; border-color:#FCA5A5; background:#FFFFFF;" onclick="bbRfResetWizard(${idx})">🗑️ 清除重設（回到初始）</button>
                      <button type="button" class="btn" data-pop-tip="依上方勾選的技術、Wi-Fi 1~8 根天線與頻率範圍，立即重新產生完整測試清單至 STEP 2" style="padding:8px 16px; font-size:0.93rem; font-weight:900; border:none; border-radius:7px; color:#FFFFFF; background:${wizIsSynced ? '#15803D' : '#1D4ED8'}; box-shadow:0 2px 8px rgba(15,23,42,0.22); cursor:pointer;" onclick="bbRfGenerateComboWizard(${idx})">
                        ${wizIsSynced ? `✅ 已同步產生 ${totalRfRows} 筆測項（可按此重置）` : `⚡ 立即產生全部 ${wizTotalEst} 筆測項 ➔ 寫入 STEP 2`}
                      </button>
                    </div>
                  </div>
                </div>

                <!-- 進階單項微調頻道（預設收合折疊；預設只看上方快速組合精靈） -->
                <div class="bb-acc-c accent-blue ${c.rf_adv_tune_open ? 'is-open' : ''}">
                  <button type="button" class="bb-acc-c-hdr" onclick="bbUpdateField(${idx},'rf_adv_tune_open',${!c.rf_adv_tune_open},true)">
                    <span style="font-weight:900; color:#0F172A; font-size:0.96rem;">📌 進階單項技術微調頻段（預設收合・點開可逐筆增減 <span class="mono" style="color:#1D4ED8;">${_esc(selectedName)}</span> 個別頻道）</span>
                    <span class="bb-acc-c-chev">${c.rf_adv_tune_open ? '▲ 收合進階微調' : '▼ 展開進階微調'}</span>
                  </button>
                  ${c.rf_adv_tune_open ? `
                    <div class="bb-acc-c-body" style="display:flex; flex-direction:column; gap:10px;">
                      <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        ${techList.map(([tk, tlbl, allowed, ttip]) => `
                          <button type="button" class="bb-hmi-btn ${rfTech === tk ? 'active' : ''}"
                            ${allowed ? '' : 'disabled'}
                            data-pop-tip="${_esc(ttip)}"
                            style="padding:7px 14px; font-size:0.93rem; ${!allowed ? 'opacity:0.45; cursor:not-allowed; background:#F1F5F9;' : ''}"
                            onclick="bbRfSetTech(${idx},'${tk}')">${tlbl}</button>
                        `).join('')}
                      </div>

                ${(rfTech === 'wifi24' || rfTech === 'wifi5') ? `
                  <div style="background:#EFF6FF; border:1.5px solid #93C5FD; border-radius:9px; padding:11px; display:flex; flex-direction:column; gap:9px;">
                    <div style="background:#FFFFFF; border:2px solid #60A5FA; border-radius:8px; padding:9px 11px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-weight:900; color:#1E3A8A; font-size:0.95rem;">📡 產品 Wi-Fi 有幾根天線 (MIMO)：</span>
                        ${(() => {
                          const curAnts = _rfGetWifiAnts(c);
                          const maxAnts = Math.max(8, curAnts.reduce((m, x) => Math.max(m, Number(x) || 1), 1));
                          const presets = [[1, '1 根 (1T1R)'], [2, '2 根 (2T2R)'], [3, '3 根 (3T3R)'], [4, '4 根 (4T4R)'], [6, '6 根'], [8, '8 根 (8T8R)']];
                          return presets.map(([cnt, lbl]) => {
                            const isMatch = (curAnts.length === cnt && curAnts.every((a, k) => a === String(k + 1)));
                            return `<button type="button" class="bb-opt-pill ${isMatch ? 'active' : ''}" data-pop-tip="自動為每組頻率產生 Ant 1~${cnt} 的獨立測試列（點選即自動展開現有清單）" style="padding:4px 10px; font-size:0.85rem;" onclick="bbRfSetWifiAntCount(${idx},${cnt})">${lbl}</button>`;
                          }).join('') + `<span style="margin-left:6px; font-size:0.84rem; color:#475569; font-weight:700;">勾選：</span>` +
                          Array.from({ length: maxAnts }, (_, k) => String(k + 1)).map(a => {
                            const on = curAnts.includes(a);
                            return `<label style="display:inline-flex; align-items:center; gap:3px; cursor:pointer; font-size:0.84rem; font-weight:800; color:${on ? '#1D4ED8' : '#64748B'};"><input type="checkbox" ${on ? 'checked' : ''} onchange="bbRfToggleWifiAnt(${idx},'${a}')">Ant${a}</label>`;
                          }).join('');
                        })()}
                      </div>
                      <span style="font-size:0.8rem; font-weight:800; color:#0369A1;">每個頻段會自動對選定天線輪流量測 (目前 Chain ${_rfGetWifiAnts(c).join('/')})</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                      <span style="font-weight:900; color:#1E3A8A; font-size:0.95rem;">② 一鍵快速加入 ${rfTech === 'wifi5' ? 'Wi-Fi 5G' : 'Wi-Fi 2.4G'} 常用組合：</span>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="bb-hmi-btn" data-pop-tip="初次接機測試推薦：僅建立 1 筆中頻 TX，快速確認控板與儀器讀值" style="padding:5px 10px; background:#FFFBEB; border-color:#F59E0B; color:#92400E;" onclick="bbRfApplyMentorCombo(${idx},'smoke_1ch')">🧪 最小試跑（1頻 TX）</button>
                        <button type="button" class="bb-hmi-btn" data-pop-tip="產線 2.4G 標準設定：自動排入低/中/高 3 頻 TX ＋ 中頻 RX" style="padding:5px 10px; background:#ECFDF5; border-color:#10B981; color:#065F46;" onclick="bbRfApplyMentorCombo(${idx},'starter_24g')">🌿 標準 2.4G 入門（TX 3頻 + RX 1頻）</button>
                        ${(rfEng === 'iqxel' && !isIqFlex) ? `<button type="button" class="bb-hmi-btn" data-pop-tip="同時測試 2.4G 與 5G 雙頻，一鍵配置 6 TX + 2 RX" style="padding:5px 10px; background:#FFFFFF; border-color:#60A5FA; color:#1E3A8A;" onclick="bbRfApplyMentorCombo(${idx},'dual_band')">🚀 2.4G ＋ 5G 雙頻全套</button>` : ''}
                      </div>
                    </div>

                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; border-top:1px dashed #BFDBFE; padding-top:8px;">
                      <span style="font-weight:900; color:#1E3A8A;">方向：</span>
                      ${[
                        ['tx', '📤 只測 TX 發射', '點選下方頻率按鈕時，切換 TX 發射測試項目的開關'],
                        ['rx', '📥 只測 RX 接收', '點選下方頻率按鈕時，切換 RX 靈敏度測試項目的開關'],
                        ['both', '🔁 TX ＋ RX 都要測', '點一下同時加入該頻率的 TX 與 RX 測項']
                      ].map(([mk, mlbl, mtip]) => `
                        <button type="button" class="bb-opt-pill ${qMode === mk ? 'active' : ''}" data-pop-tip="${mtip}" style="padding:4px 11px; font-size:0.88rem;" onclick="bbUpdateField(${idx},'rf_quick_mode','${mk}',true)">${mlbl}</button>
                      `).join('')}
                    </div>

                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                      <span style="font-weight:900; color:#1E3A8A;">點頻段開關（✓ 已選 · 再點取消）：</span>
                      ${(rfTech === 'wifi5'
                        ? [['5180', '5180 MHz (CH36)'], ['5240', '5240 MHz (CH48)'], ['5320', '5320 MHz (CH64)'], ['5500', '5500 MHz (CH100)'], ['5745', '5745 MHz (CH149)'], ['5825', '5825 MHz (CH165)']]
                        : [['2412', '2412 MHz (CH1)'], ['2437', '2437 MHz (CH6)'], ['2462', '2462 MHz (CH11)'], ['2472', '2472 MHz (CH13)']]
                      ).map(([fVal, fLbl]) => {
                        const isOn = freqChipHas(fVal);
                        return `<button type="button" class="bb-hmi-btn ${isOn ? 'active' : ''}" style="padding:5px 11px; font-size:0.87rem; ${isOn ? 'background:#1D4ED8; color:#FFFFFF; border-color:#1E40AF;' : 'background:#FFFFFF;'}" onclick="bbRfToggleFreq(${idx},'${fVal}')">${isOn ? '✓ ' : ''}${fLbl}</button>`;
                      }).join('')}
                    </div>

                    <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; border-top:1px dashed #BFDBFE; padding-top:8px; font-size:0.86rem;">
                      <label style="font-weight:800; color:#334155;">TX 目標功率 (dBm):
                        <input value="${_esc(c.wifi_def_tx_pwr || (rfEng === 'mt7682_xelm8' ? '19' : '15'))}" oninput="bbUpdateField(${idx},'wifi_def_tx_pwr',this.value); bbRfApplySimpleDefaults(${idx},'wifi');" class="mono" style="width:54px; padding:3px 6px; border:1px solid #94A3B8; border-radius:5px; background:#FFFFFF;">
                      </label>
                      <label style="font-weight:800; color:#334155;">RX 靈敏度電平 (dBm):
                        <input value="${_esc(c.wifi_def_rx_lvl || '-59')}" oninput="bbUpdateField(${idx},'wifi_def_rx_lvl',this.value); bbRfApplySimpleDefaults(${idx},'wifi');" class="mono" style="width:60px; padding:3px 6px; border:1px solid #94A3B8; border-radius:5px; background:#FFFFFF;">
                      </label>
                      <div style="display:flex; gap:6px; align-items:center;">
                        <span style="font-weight:800; color:#334155;">其他頻道：</span>
                        <input id="bbRfFreqInput_${idx}" type="text" value="${rfTech === 'wifi5' ? '5200' : '2422'}" class="mono" style="width:76px; padding:3px 6px; border:1.5px solid #60A5FA; border-radius:5px; background:#FFFFFF;">
                        <button type="button" class="btn btn-primary-blue" style="padding:3px 10px; font-size:0.84rem;" onclick="bbRfQuickAddFreq(${idx})">➕ 加入</button>
                      </div>
                    </div>
                  </div>
                ` : (rfTech === 'bt' ? `
                  <div style="background:#EFF6FF; border:1.5px solid #60A5FA; border-radius:9px; padding:11px; display:flex; flex-direction:column; gap:9px;">
                    <div style="background:#FFFFFF; border:1.5px solid #BFDBFE; border-radius:8px; padding:8px 10px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-weight:900; color:#1E3A8A; font-size:0.92rem;">🔵 BT 天線數（一般產品藍牙為 1 根）：</span>
                        ${[
                          ['ant1', '1 根 (標準 Ant 1)'],
                          ['ant2', '1 根 (接在 Ant 2)'],
                          ['dual', '雙天線 Diversity (Ant 1+2)']
                        ].map(([mk, ml]) => `
                          <button type="button" class="bb-opt-pill ${(c.bt_ant_mode || 'ant1') === mk ? 'active' : ''}" style="padding:3px 10px; font-size:0.84rem;" onclick="bbRfSetBtAntMode(${idx},'${mk}')">${ml}</button>
                        `).join('')}
                      </div>
                      <span style="font-size:0.77rem; color:#475569; font-weight:700;">多數裝置 BT/BLE 為單天線 (Chain 1)，若共用第 2 天線可改選 Ant 2</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                      <span style="font-weight:900; color:#1E3A8A; font-size:0.95rem;">② 藍牙 BT / BLE 測試模式與頻段（一點就加入）：</span>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="bb-hmi-btn" style="padding:5px 10px; background:#FFFBEB; border-color:#F59E0B; color:#92400E;" onclick="bbRfApplyBtCombo(${idx},'ble_1ch')">🧪 BLE 最小試跑 (2402 TX)</button>
                        <button type="button" class="bb-hmi-btn" style="padding:5px 10px; background:#ECFDF5; border-color:#10B981; color:#065F46;" onclick="bbRfApplyBtCombo(${idx},'ble_std')">🔵 BLE 標準低中高 3 頻 (TX+RX)</button>
                      </div>
                    </div>

                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                      <span style="font-weight:900; color:#1E3A8A;">調變規格：</span>
                      ${[['1LE', 'BLE 1M (1LE)'], ['1DH5', 'BT BDR (1DH5)'], ['3DH5', 'BT EDR (3DH5)']].map(([pk, pl]) => `
                        <button type="button" class="bb-opt-pill ${(c.bt_pkt_type || '1LE') === pk ? 'active' : ''}" style="padding:4px 10px; font-size:0.86rem;" onclick="bbUpdateField(${idx},'bt_pkt_type','${pk}',true)">${pl}</button>
                      `).join('')}
                      <span style="font-weight:900; color:#1E3A8A; margin-left:8px;">方向：</span>
                      ${[['tx', '📤 BT TX'], ['rx', '📥 BT RX'], ['both', '🔁 TX+RX']].map(([mk, ml]) => `
                        <button type="button" class="bb-opt-pill ${qMode === mk ? 'active' : ''}" style="padding:4px 10px; font-size:0.86rem;" onclick="bbUpdateField(${idx},'rf_quick_mode','${mk}',true)">${ml}</button>
                      `).join('')}
                    </div>

                    <div style="display:flex; gap:7px; align-items:center; flex-wrap:wrap;">
                      <span style="font-weight:900; color:#1E3A8A;">點藍牙頻段：</span>
                      ${[['2402', '2402 MHz (低頻 CH0)'], ['2440', '2440 MHz (中頻 CH19)'], ['2480', '2480 MHz (高頻 CH39)']].map(([fv, fl]) => {
                        const on = btChipHas(fv);
                        return `<button type="button" class="bb-hmi-btn ${on ? 'active' : ''}" style="padding:5px 12px; font-size:0.88rem; ${on ? 'background:#1D4ED8; color:#FFFFFF;' : 'background:#FFFFFF;'}" onclick="bbRfToggleBtFreq(${idx},'${fv}')">${on ? '✓ ' : ''}${fl}</button>`;
                      }).join('')}
                    </div>

                    <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap; border-top:1px dashed #BFDBFE; padding-top:8px; font-size:0.86rem;">
                      <label style="font-weight:800; color:#334155;">BT TX 目標功率 (dBm):
                        <input value="${_esc(c.bt_def_tx_pwr || '4')}" oninput="bbUpdateField(${idx},'bt_def_tx_pwr',this.value); bbRfApplySimpleDefaults(${idx},'bt');" class="mono" style="width:54px; padding:3px 6px; border:1px solid #94A3B8; border-radius:5px; background:#FFFFFF;">
                      </label>
                      <label style="font-weight:800; color:#334155;">BT RX 電平 (dBm):
                        <input value="${_esc(c.bt_def_rx_lvl || '-75')}" oninput="bbUpdateField(${idx},'bt_def_rx_lvl',this.value); bbRfApplySimpleDefaults(${idx},'bt');" class="mono" style="width:60px; padding:3px 6px; border:1px solid #94A3B8; border-radius:5px; background:#FFFFFF;">
                      </label>
                    </div>
                  </div>
                ` : `
                  <div style="background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:9px; padding:11px; display:flex; flex-direction:column; gap:9px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                      <span style="font-weight:900; color:#92400E; font-size:0.95rem;">② MT8870A LTE 蜂巢式頻段選取：</span>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="bb-hmi-btn" style="padding:5px 10px; background:#FFFFFF; border-color:#F59E0B; color:#92400E;" onclick="bbRfApplyLteCombo(${idx},'main')">📱 LTE 主流雙頻 (B1 + B3)</button>
                        <button type="button" class="bb-hmi-btn" style="padding:5px 10px; background:#FFFFFF; border-color:#F59E0B; color:#92400E;" onclick="bbRfApplyLteCombo(${idx},'high')">🚀 LTE 高頻 (B7 + B41)</button>
                      </div>
                    </div>
                    <div style="display:flex; gap:7px; align-items:center; flex-wrap:wrap;">
                      <span style="font-weight:900; color:#92400E;">點 LTE Band：</span>
                      ${[['B1', '1950', 'Band 1 (1950 MHz)'], ['B3', '1747.5', 'Band 3 (1747.5 MHz)'], ['B7', '2535', 'Band 7 (2535 MHz)'], ['B41', '2595', 'Band 41 TDD (2595 MHz)']].map(([bd, fq, bl]) => {
                        const on = lteList.some(r => String(r.band) === bd);
                        return `<button type="button" class="bb-hmi-btn ${on ? 'active' : ''}" style="padding:5px 11px; font-size:0.87rem;" onclick="bbRfToggleLteBand(${idx},'${bd}','${fq}')">${on ? '✓ ' : ''}${bl}</button>`;
                      }).join('')}
                    </div>
                  </div>
                `)}
                    </div>
                  ` : ''}
                </div>
              </div>
            `;

            const combinedRows = [
              ...txList.map((t, ti) => ({ kind: 'WiFi TX', row: t, rIdx: ti, listKey: 'tx_tests', color: '#1D4ED8' })),
              ...rxList.map((r, ri) => ({ kind: 'WiFi RX', row: r, rIdx: ri, listKey: 'rx_tests', color: '#047857' })),
              ...btTxList.map((bt, bi) => ({ kind: 'BT TX', row: bt, rIdx: bi, listKey: 'bt_tx_tests', color: '#4338CA' })),
              ...btRxList.map((br, bi) => ({ kind: 'BT RX', row: br, rIdx: bi, listKey: 'bt_rx_tests', color: '#0F766E' })),
              ...lteList.map((lr, li) => ({ kind: 'LTE TX', row: lr, rIdx: li, listKey: 'lte_tests', color: '#B45309' })),
            ];

            const step2Body = `
              <div style="display:flex; flex-direction:column; gap:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                  <span style="font-size:0.9rem; font-weight:800; color:#334155;">
                    已排入：<b style="color:#1D4ED8;">Wi-Fi (${txList.length} TX / ${rxList.length} RX)</b>
                    ${(btTxList.length + btRxList.length) > 0 ? ` · <b style="color:#4338CA;">BT (${btTxList.length} TX / ${btRxList.length} RX)</b>` : ''}
                    ${lteList.length > 0 ? ` · <b style="color:#B45309;">LTE (${lteList.length})</b>` : ''}
                  </span>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="bb-hmi-btn ${showFullLimits ? 'active' : ''}" data-pop-tip="平時保持精簡白話檢視；需要細調 MCS、BW、Chain 或上限值時再點開" style="padding:4px 10px; font-size:0.85rem;" onclick="bbUpdateField(${idx},'rf_edit_limits',${!showFullLimits},true)">
                      ${showFullLimits ? '📋 切回新手精簡檢視' : '🔧 展開詳細門檻微調'}
                    </button>
                    ${totalRfRows > 0 ? `<button type="button" class="bb-hmi-btn" style="padding:4px 10px; font-size:0.85rem; color:#B91C1C; border-color:#FCA5A5;" onclick="bbRfClearList(${idx},'all')">🗑️ 清空清單</button>` : ''}
                  </div>
                </div>

                ${!showFullLimits ? `
                  <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:9px; overflow-x:auto;">
                    <table class="meas-table" style="width:100%; font-size:0.88rem;">
                      <thead>
                        <tr><th>測項分類</th><th>頻率 / 頻道</th><th>PASS 判定標準（白話說明）</th><th>操作</th></tr>
                      </thead>
                      <tbody>
                        ${combinedRows.map(itemRow => {
                          const rw = itemRow.row || {};
                          let freqLabel = '';
                          let desc = '';
                          if (itemRow.listKey === 'bt_tx_tests') {
                            freqLabel = `${_esc(rw.freq_mhz || '2402')} MHz (${_esc(rw.mode || 'BLE')})`;
                            desc = `BT 目標功率 <b>${_esc(rw.target_pwr || '4')} dBm</b>（合格 <b>${_esc(rw.pwr_min || '-2')} ~ ${_esc(rw.pwr_max || '10')} dBm</b>）`;
                          } else if (itemRow.listKey === 'bt_rx_tests') {
                            freqLabel = `${_esc(rw.freq_mhz || '2440')} MHz (${_esc(rw.pkt_type || '1LE')})`;
                            desc = `BT VSG 送小訊號 <b>${_esc(rw.rx_level || '-75')} dBm</b>`;
                          } else if (itemRow.listKey === 'lte_tests') {
                            freqLabel = `${_esc(rw.band || 'B1')} (${_esc(rw.freq_mhz || '1950')} MHz)`;
                            desc = `LTE 目標 <b>${_esc(rw.target_pwr || '23')} dBm</b>（合格 <b>${_esc(rw.pwr_min || '20')} ~ ${_esc(rw.pwr_max || '25')} dBm</b> · BW ${rw.bw || '10'}M）`;
                          } else {
                            const chStr = String(rw.channel || '6');
                            const mhzTxt = _rfChToMhz(chStr) || `CH${chStr}`;
                            freqLabel = `${_esc(mhzTxt)} <span style="color:#64748B;">(CH${_esc(chStr)})</span>`;
                            const isTx = itemRow.listKey === 'tx_tests';
                            desc = isTx
                              ? `期望 <b>${_esc(rw.target_pwr || (rfEng === 'mt7682_xelm8' ? '19' : '15'))} dBm</b>（介於 <b>${_esc(rw.pwr_min || '13')} ～ ${_esc(rw.pwr_max || '17')} dBm</b> · EVM ≤ <b>${_esc(rw.evm_max || '-28')} dB</b>）`
                              : `儀器發小訊號 <b>${_esc(rw.rx_level || '-59')} dBm</b>${rfEng === 'mt7682_xelm8' ? ` · 至少收滿 <b>≥ ${_esc(rw.rx_min_ok || '900')}</b> 封` : ' · 檢查收包封數達標'}`;
                          }
                          return `
                            <tr>
                              <td style="white-space:nowrap; font-weight:900; color:${itemRow.color};">${_esc(itemRow.kind)} <span style="display:inline-block; background:#F1F5F9; border:1px solid #CBD5E1; color:#334155; font-size:0.74rem; padding:0 5px; border-radius:999px; margin-left:3px;">Ant${_esc(rw.antenna || '1')}</span></td>
                              <td class="mono" style="white-space:nowrap; font-weight:800; color:#0F172A;">${freqLabel}</td>
                              <td style="color:#334155;">${desc}</td>
                              <td style="white-space:nowrap;">
                                <button type="button" class="bb-hmi-btn" style="padding:2px 8px; font-size:0.82rem;" onclick="bbUpdateField(${idx},'rf_edit_limits',true,true)">✏️ 調數值</button>
                                <button type="button" class="bb-hmi-btn" style="padding:2px 7px; font-size:0.82rem; color:#DC2626;" onclick="bbRfDelRow(${idx},'${itemRow.listKey}',${itemRow.rIdx})">✕</button>
                              </td>
                            </tr>
                          `;
                        }).join('') || '<tr><td colspan="4" style="text-align:center;color:#B45309;background:#FFFBEB;font-weight:800;padding:12px;">目前尚無測項 — 請在上方挑選技術並點擊頻段加入</td></tr>'}
                      </tbody>
                    </table>
                  </div>
                ` : `
                  <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:9px;">
                    <div style="font-weight:900; font-size:0.92rem; color:#0F172A; margin-bottom:5px;">📤 Wi-Fi TX 發射功率 &amp; EVM 參數微調</div>
                    <div style="overflow-x:auto;">
                      <table class="meas-table" style="width:100%; font-size:0.85rem;">
                        <thead><tr>
                          <th>頻道 / 頻率(MHz)</th>
                          <th>${rfEng === 'mt7682_xelm8' ? 'Rate 速率' : '頻寬 BW'}</th>
                          <th>${rfEng === 'mt7682_xelm8' ? 'Tag 標籤' : 'MCS'}</th>
                          ${rfEng === 'iqxel' ? '<th>Chain</th>' : ''}
                          <th>目標(dBm)</th><th>下限 Min</th><th>上限 Max</th><th>EVM 上限</th><th>刪</th>
                        </tr></thead>
                        <tbody>
                          ${txList.map((t, ti) => {
                            const mhzTxt = _rfChToMhz(t.channel || '6') || '自訂';
                            return `
                            <tr>
                              <td style="white-space:nowrap;"><input value="${_esc(t.channel || '6')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'channel',this.value)" class="mono" style="width:42px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"><span id="bbRfMhz_${idx}_tx_tests_${ti}" class="mono" style="font-size:0.78rem; color:#1D4ED8; font-weight:800; margin-left:3px;">${_esc(mhzTxt)}</span></td>
                              <td>${rfEng === 'mt7682_xelm8' ? `<input value="${_esc(t.rate || '11ag_54')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'rate',this.value)" class="mono" style="width:78px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;">` : `<select onchange="bbRfSetRowField(${idx},'tx_tests',${ti},'bw',this.value)" style="padding:3px;border:1px solid #94A3B8;border-radius:4px;"><option value="20" ${(t.bw||'20')==='20'?'selected':''}>20 MHz</option><option value="40" ${t.bw==='40'?'selected':''}>40 MHz</option><option value="80" ${t.bw==='80'?'selected':''}>80 MHz</option></select>`}</td>
                              <td><input value="${_esc(rfEng === 'mt7682_xelm8' ? (t.tag || 'Mid_OFDM-54') : (t.mcs || '7'))}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'${rfEng === 'mt7682_xelm8' ? 'tag' : 'mcs'}',this.value)" class="mono" style="width:${rfEng === 'mt7682_xelm8' ? '122px' : '42px'};padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              ${rfEng === 'iqxel' ? `<td><input value="${_esc(t.antenna || '1')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'antenna',this.value)" class="mono" style="width:38px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>` : ''}
                              <td><input value="${_esc(t.target_pwr || '15')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'target_pwr',this.value)" class="mono" style="width:46px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              <td><input value="${_esc(t.pwr_min || '13')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'pwr_min',this.value)" class="mono" style="width:46px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              <td><input value="${_esc(t.pwr_max || '17')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'pwr_max',this.value)" class="mono" style="width:46px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              <td><input value="${_esc(t.evm_max || '-28')}" oninput="bbRfSetRowField(${idx},'tx_tests',${ti},'evm_max',this.value)" class="mono" style="width:48px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              <td><button type="button" class="bb-hmi-btn" style="padding:2px 7px; color:#DC2626;" onclick="bbRfDelRow(${idx},'tx_tests',${ti})">✕</button></td>
                            </tr>`;
                          }).join('') || '<tr><td colspan="9" style="text-align:center;color:#64748B;padding:8px;">無 Wi-Fi TX 測項</td></tr>'}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:9px;">
                    <div style="font-weight:900; font-size:0.92rem; color:#0F172A; margin-bottom:5px;">📥 Wi-Fi RX 接收靈敏度 (PER) 參數微調</div>
                    <div style="overflow-x:auto;">
                      <table class="meas-table" style="width:100%; font-size:0.85rem;">
                        <thead><tr>
                          <th>頻道 / 頻率(MHz)</th>
                          <th>${rfEng === 'mt7682_xelm8' ? 'Rate 速率' : '頻寬 BW'}</th>
                          <th>${rfEng === 'mt7682_xelm8' ? 'Tag 標籤' : 'MCS'}</th>
                          ${rfEng === 'iqxel' ? '<th>Chain</th>' : ''}
                          <th>VSG 電平 (dBm)</th>
                          ${rfEng === 'mt7682_xelm8' ? '<th>最小 OK 包數</th>' : ''}
                          <th>刪</th>
                        </tr></thead>
                        <tbody>
                          ${rxList.map((r, ri) => {
                            const mhzTxt = _rfChToMhz(r.channel || '6') || '自訂';
                            return `
                            <tr>
                              <td style="white-space:nowrap;"><input value="${_esc(r.channel || '6')}" oninput="bbRfSetRowField(${idx},'rx_tests',${ri},'channel',this.value)" class="mono" style="width:44px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"><span id="bbRfMhz_${idx}_rx_tests_${ri}" class="mono" style="font-size:0.78rem; color:#047857; font-weight:800; margin-left:3px;">${_esc(mhzTxt)}</span></td>
                              <td>${rfEng === 'mt7682_xelm8' ? `<input value="${_esc(r.rate || '11ag_54')}" oninput="bbRfSetRowField(${idx},'rx_tests',${ri},'rate',this.value)" class="mono" style="width:78px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;">` : `<select onchange="bbRfSetRowField(${idx},'rx_tests',${ri},'bw',this.value)" style="padding:3px;border:1px solid #94A3B8;border-radius:4px;"><option value="20" ${(r.bw||'20')==='20'?'selected':''}>20 MHz</option><option value="40" ${r.bw==='40'?'selected':''}>40 MHz</option><option value="80" ${r.bw==='80'?'selected':''}>80 MHz</option></select>`}</td>
                              <td><input value="${_esc(rfEng === 'mt7682_xelm8' ? (r.tag || 'CH1_OFDM-54') : (r.mcs || '7'))}" oninput="bbRfSetRowField(${idx},'rx_tests',${ri},'${rfEng === 'mt7682_xelm8' ? 'tag' : 'mcs'}',this.value)" class="mono" style="width:${rfEng === 'mt7682_xelm8' ? '122px' : '42px'};padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              ${rfEng === 'iqxel' ? `<td><input value="${_esc(r.antenna || '1')}" oninput="bbRfSetRowField(${idx},'rx_tests',${ri},'antenna',this.value)" class="mono" style="width:38px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>` : ''}
                              <td><input value="${_esc(r.rx_level || '-59')}" oninput="bbRfSetRowField(${idx},'rx_tests',${ri},'rx_level',this.value)" class="mono" style="width:62px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>
                              ${rfEng === 'mt7682_xelm8' ? `<td><input value="${_esc(r.rx_min_ok || '900')}" oninput="bbRfSetRowField(${idx},'rx_tests',${ri},'rx_min_ok',this.value)" class="mono" style="width:58px;padding:3px 5px;border:1px solid #94A3B8;border-radius:4px;"></td>` : ''}
                              <td><button type="button" class="bb-hmi-btn" style="padding:2px 7px; color:#DC2626;" onclick="bbRfDelRow(${idx},'rx_tests',${ri})">✕</button></td>
                            </tr>`;
                          }).join('') || '<tr><td colspan="7" style="text-align:center;color:#64748B;padding:8px;">無 Wi-Fi RX 測項</td></tr>'}
                        </tbody>
                      </table>
                    </div>
                  </div>
                `}
              </div>
            `;

            const step3Body = `
              <div style="display:flex; flex-direction:column; gap:10px;">
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <span style="font-weight:900; color:#334155;">待測板晶片控制模式：</span>
                  <button type="button" class="bb-hmi-btn ${rfEng === 'iqxel' ? 'active' : ''}" data-pop-tip="大多數 Linux / Broadcom 機種：電腦透過 LAN@wl 下指令控板，配合標準 Marco 子表" onclick="bbRfSwitchEngine(${idx},'iqxel')">📡 Broadcom / 通用 Wi-Fi (wl 指令)</button>
                  <button type="button" class="bb-hmi-btn ${rfEng === 'mt7682_xelm8' ? 'active' : ''}" data-pop-tip="聯發科 MT7682 方案（對照 Peter 實戰範例）：使用 DutMT7682.dll + XelM8-A/B（含 TX-Cal eFuse 校準）" onclick="bbRfSwitchEngine(${idx},'mt7682_xelm8')">🔥 MT7682 + XelM8 (Peter 實戰)</button>
                </div>

                ${rfEng === 'mt7682_xelm8' ? `
                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:8px;">
                    <label style="font-weight:700;">測項標題
                      <input value="${_esc(c.title_name || 'MT7682 WIFI RF Test')}" oninput="bbUpdateField(${idx},'title_name',this.value); bbRefreshLiveScriptPreview(${idx});" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                    <label style="font-weight:700;">$txIndex 預設
                      <input value="${_esc(c.tx_index || '21')}" oninput="bbUpdateField(${idx},'tx_index',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                    <label style="font-weight:700;">$XtaIndex 預設
                      <input value="${_esc(c.xta_index || '1E')}" oninput="bbUpdateField(${idx},'xta_index',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                    <label style="font-weight:700;">$OfData 預設
                      <input value="${_esc(c.of_data || 'D5')}" oninput="bbUpdateField(${idx},'of_data',this.value)" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                  </div>
                  <div style="display:flex; gap:14px; flex-wrap:wrap; font-weight:800; font-size:0.88rem;">
                    <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" ${c.include_tx_cal !== false ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_tx_cal',this.checked,true)"> 含 TX-Cal (寫 eFuse)</label>
                    <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" ${c.include_tx_pl ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_tx_pl',this.checked,true)"> 含 TX-PL (PathLoss 寫 INI)</label>
                    <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" ${c.use_slot_switch !== false ? 'checked' : ''} onchange="bbUpdateField(${idx},'use_slot_switch',this.checked,true)"> 參數化 Switch (XelM8-{2},"1:{3}-{4}")</label>
                  </div>
                ` : `
                  <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:7px; padding:8px 10px; font-size:0.85rem; color:#334155;">
                    <span><b>當前群組標題：</b>${_esc(c.title_name || 'WIFI RF Test')}</span>
                    <span style="margin-left:12px;"><b>Settings：</b><code class="mono">${_esc(curSetStr)}</code></span>
                    <button type="button" class="bb-hmi-btn" style="padding:2px 8px; font-size:0.78rem; margin-left:8px;" onclick="bbRfSetTab(${idx},'wiring')">✏️ 到接線/設定頁調整</button>
                  </div>
                `}

                <div style="background:${BB_STATE.exportOpts.no_hw_phase_pause ? '#FFFBEB' : '#ECFDF5'}; border:1.5px solid ${BB_STATE.exportOpts.no_hw_phase_pause ? '#F59E0B' : '#10B981'}; border-radius:8px; padding:10px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                  <div style="font-size:0.9rem; color:${BB_STATE.exportOpts.no_hw_phase_pause ? '#92400E' : '#065F46'}; font-weight:800;">
                    ${totalRfRows > 0
                      ? `✅ 已就緒：<b>共 ${totalRfRows} 筆測項</b>（匯出時會依 Wi-Fi 2.4G / Wi-Fi 5G / BT / LTE 自動分開 Phase 寫入主表並建立 Marco 子頁）。${BB_STATE.exportOpts.no_hw_phase_pause ? '<br><span style="color:#B45309;">⚠️ 注意：目前開啟「無硬體試跑 (Phase = -1)」，匯出主表會將 Phase 設為 <code>-1</code> 暫停；實際上機量測時請於下一頁取消勾選。</span>' : ''}`
                      : `⚠️ 尚無測項 — 請在上方挑選技術並點選至少 1 個頻段。`}
                  </div>
                  <button type="button" class="btn btn-primary-green" style="padding:6px 15px; font-weight:900;" onclick="bbGoView('export')">🚀 完成設定，前往「一鍵產出 Excel」 ▶</button>
                </div>
              </div>
            `;

            const wiringTabHtml = `
              <div style="display:flex; flex-direction:column; gap:14px;">
                ${rfWiringStageHtml}
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:12px;">
                  <div style="background:#FFFFFF; border:1.5px solid #93C5FD; border-radius:9px; padding:12px; display:flex; flex-direction:column; gap:9px;">
                    <div style="font-weight:900; color:#1E3A8A; font-size:0.96rem;">⚙️ 前導 Settings 拆欄設定（自動組合寫入 Instrument 分頁）</div>
                    <div class="bb-hmi-lcd" style="font-size:0.86rem;">Settings: <span id="bbRfLcdPreview_${idx}" style="color:#4ADE80; font-weight:800;">${_esc(curSetStr)}</span></div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                      <label style="font-size:0.84rem; font-weight:800;">儀器 IP 位址 (或變數)
                        <input value="${_esc(setParts[isMt8870 ? 1 : 0] || '')}" oninput="bbRfUpdateSettingsPart(${idx},${isMt8870 ? 1 : 0},this.value,'${_esc(_defRfSet)}')" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                      <label style="font-size:0.84rem; font-weight:800;">線損補償檔名 (PathLoss)
                        <input value="${_esc(setParts[setParts.length - 1] || 'PathLoss.ini')}" oninput="bbRfUpdateSettingsPart(${idx},${Math.max(1, setParts.length - 1)},this.value,'${_esc(_defRfSet)}')" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                    </div>
                    <label style="font-size:0.84rem; font-weight:800;">完整 Settings 字串（進階直接編輯）
                      <input id="bbRfRawSettings_${idx}" value="${_esc(curSetStr)}" oninput="bbUpdateField(${idx},'settings_str',this.value); const l=document.getElementById('bbRfLcdPreview_${idx}'); if(l) l.textContent=this.value;" class="mono" style="width:100%; margin-top:3px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                  </div>

                  <div style="background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:9px; padding:12px; display:flex; flex-direction:column; justify-content:space-between; gap:8px; font-size:0.86rem; color:#334155; line-height:1.5;">
                    <div>
                      <div style="font-weight:900; color:#1E3A8A; font-size:0.96rem; margin-bottom:4px;">📋 本機前導環境自動準備清單（匯出同步寫入）</div>
                      <div>• <b>Instrument 分頁</b>：自動掛載 <code>${_esc(selectedName)}</code> ➔ ControlDLL <code>${_esc(isMt8870 ? 'InstAnritsu.dll' : (/xelm8-b/i.test(selectedName) ? 'InstIQApi_B.dll' : 'InstIQApi_A.dll'))}</code></div>
                      <div>• <b>DUTs / Global.ini 連動</b>：${rfEng === 'mt7682_xelm8' ? '自動註冊 <code>DLL:DutMT7682.dll (MT7682)</code> ＋ <code>IQ_IP / IQapt / DUT_MTKUR1</code>' : '自動註冊 <code>TCP "LAN"</code> (<code>PCIP_1 / DUT_IP1</code>) 供控板執行'}</div>
                      <div>• <b>現場提醒</b>：請確認線損補償檔（如 <code>${_esc(isMt8870 ? 'Device\\MT8870A_PathLoss.ini' : 'PathLoss.ini')}</code>）與射頻同軸線接妥。</div>
                    </div>
                    <button type="button" class="btn btn-primary-blue" style="padding:8px 14px; font-weight:900; align-self:flex-end;" onclick="bbRfSetTab(${idx},'test')">✅ 接線與設定完成，前往「選擇要測的頻段」 ▶</button>
                  </div>
                </div>
                <div style="background:#FFFFFF; border:1.5px solid #BFDBFE; border-radius:9px; padding:12px;">
                  <div style="font-weight:900; color:#0F766E; font-size:0.96rem; margin-bottom:8px;">🎓 新手 RF 實戰教室：原理怎麼測、現場接線 4 技巧、名詞白話解說</div>
                  ${mentorGuideBody}
                </div>
              </div>
            `;

            hmiHtml = `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                <span style="font-weight:900; color:#6D28D9; font-size:1.08rem;">📶 ${_esc(selectedName)} 大圖人機介面（先選要測什麼，再微調或對照接線）</span>
                <button type="button" class="bb-hmi-btn" style="padding:4px 10px; background:#F5F3FF; border-color:#C4B5FD; color:#5B21B6;" onclick="bbSelectBuilderInst(${idx},'FC6000')">📻 改測 433MHz Sub-G？切至 FC6000</button>
              </div>

              <!-- 方案 B：全寬雙分頁 Tab 切換（選測項目 vs 實機大圖接線與設定） -->
              <div class="bb-rf-tab-bar">
                <button type="button" class="bb-rf-tab-btn ${rfTab !== 'wiring' ? 'active' : ''}" onclick="bbRfSetTab(${idx},'test')">🎯 ① 我想測什麼？（選技術與頻段）</button>
                <button type="button" class="bb-rf-tab-btn ${rfTab === 'wiring' ? 'active' : ''}" onclick="bbRfSetTab(${idx},'wiring')">🔌 ② 實機大圖接線 ＋ 前導設定</button>
              </div>

              ${rfTab === 'wiring' ? wiringTabHtml : `
                <div class="bb-step-stack">
                  ${rfModelHeroHtml}
                  ${_bbStepBox('STEP 1', '告訴我你要測什麼（Wi-Fi / 藍牙 BT / LTE），直接勾選頻段', step1Body)}
                  ${_bbStepBox('STEP 2', '檢視已排定的 RF 測項清單（預設白話簡表，可切換展開微調）', step2Body, { tinted: true })}
                  ${_bbStepBox('STEP 3', '確認待測板晶片控制模式並產出 Excel', step3Body)}
                </div>
              `}
            `;
          }
        }

        const isCurrentRf = _isRfCatalogInstName(selectedName) || (hmiKind === 'rf');
        const isRfGalleryOpen = (!isCollapsed && activeFilter === 'RF' && !q);
        const isAnyGalleryOpen = !isCollapsed;

        return `
          <div style="background:#FEF2F2; border:1.5px solid #EF4444; border-radius:10px; padding:12px;">
            ${!isRfGalleryOpen ? `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  ${isCollapsed ? (isCurrentRf ? `
                    <button type="button" class="bb-hmi-btn" style="padding:5px 12px; background:#EFF6FF; border-color:#60A5FA; color:#1D4ED8;" onclick="bbOpenInstChooser('RF')">◀ 重選其他 RF 儀器（6 大類）</button>
                    <button type="button" class="bb-hmi-btn" style="padding:5px 12px; background:#FFFFFF; border-color:#FCA5A5; color:#991B1B;" onclick="bbOpenInstChooser('USABLE')">◀ 一般儀器（DAQ/電源/電錶）</button>
                  ` : `
                    <button type="button" class="bb-hmi-btn" style="padding:5px 12px; background:#FFFFFF; border-color:#FCA5A5; color:#991B1B;" onclick="bbOpenInstChooser('USABLE')">◀ 重選其他儀器（回儀器清單）</button>
                  `) : `
                    <span style="font-weight:900; font-size:0.96rem; color:#991B1B;">🧩 請從下方大圖卡挑選儀器（點卡片即開啟專屬人機，目前已選：<span class="mono">${_esc(selectedName)}</span>）</span>
                    <button type="button" class="bb-hmi-btn" style="padding:3px 10px; background:#FFFFFF; border-color:#FCA5A5; color:#991B1B;" onclick="BB_STATE.instListCollapsed=true; bbRender();">🔼 收合挑選牆回人機（${_esc(selectedName)}）</button>
                  `}
                </div>
                ${isCollapsed ? `<span class="mono" style="font-size:0.9rem; font-weight:900; color:#991B1B; background:#FFFFFF; border:1px solid #FCA5A5; padding:4px 10px; border-radius:999px;">目前已選：${_esc(selectedName)}</span>` : ''}
              </div>
            ` : ''}

            <div class="bb-inst-split ${isRfGalleryOpen ? 'is-rf-gallery' : ''} ${isAnyGalleryOpen ? 'is-all-gallery' : ''}">
              ${!isCollapsed ? `
                <div class="bb-inst-list-col" style="${isAnyGalleryOpen ? 'padding:0; border:none; background:transparent;' : ''}">
                  ${!isRfGalleryOpen ? `
                    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; background:#FFFFFF; border:1.5px solid #FECACA; border-radius:10px; padding:10px 12px; align-items:center;">
                      <span style="font-weight:900; font-size:0.95rem; color:#991B1B; margin-right:4px;">🗂️ 分類大圖牆：</span>
                      ${[
                        ['USABLE', `✅ 實機 (${usableCount})`],
                        ['DAQ', '⚡ DAQ'],
                        ['POWER', '🔋 電源'],
                        ['DMM', '📏 電錶'],
                        ['AUDIO', '🔊 聲學'],
                        ['LED', '💡 色光'],
                        ['RF', '📶 RF'],
                        ['ALL', `全部 (${insts.length})`]
                      ].map(([fid, flbl]) => `
                        <button type="button" class="bb-inst-pill ${activeFilter === fid && !q ? 'active' : ''}" onclick="BB_STATE.instSearch=''; bbSetInstFilter('${fid}')">${flbl}</button>
                      `).join('')}
                    </div>
                  ` : ''}
                  <div class="bb-inst-list-wrap">
                    ${(activeFilter === 'RF' && !q)
                      ? _buildRf4CategoryCardsHtml(idx, insts, selectedName)
                      : _buildGeneralInstGalleryHtml(idx, filtered, selectedName, catBadge)}
                  </div>
                </div>
              ` : ''}

              <div class="bb-inst-hmi-col">
                ${showHmi ? _wrapInstHmiWithVerifiedWizard(idx, c, selectedName, hmiKind, hmiHtml) : traditionalHtml}
              </div>
            </div>
          </div>
        `;
      }

      case 'acoustic_rst':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🔊 Acoustic TrustSystem 13.0 聲學分析參數 (Sub=1 RST.dll)', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px;">
                <label style="font-size:0.93rem; font-weight:800;">測項標題 (Title)
                  <input value="${_esc(c.title || 'Acoustic SPL Test')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">TrustSystem Phase 名稱 (TS_Phase)
                  <input value="${_esc(c.ts_phase || 'RECMIC')}" oninput="bbUpdateField(${idx},'ts_phase',this.value)" class="mono" placeholder="例 RECMIC / SPKFR" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">ReturnData 解析工具 (.exe)
                  <input value="${_esc(c.parse_tool || 'TrustSystem_Return_Tool.exe')}" oninput="bbUpdateField(${idx},'parse_tool',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">輸出變數名稱 (免打 $)
                  <input value="${_esc(c.ret_var || 'TS_SPL')}" oninput="bbUpdateField(${idx},'ret_var',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">下限 DL (dBSPL)
                  <input value="${_esc(c.dl ?? '50.0')}" oninput="bbUpdateField(${idx},'dl',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">上限 UL (dBSPL)
                  <input value="${_esc(c.ul ?? '105.0')}" oninput="bbUpdateField(${idx},'ul',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
              <div style="font-size:0.92rem; color:#334155; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:7px 11px;">
                自動產出序列：<code>:ObtainSubDevice,"RST"</code> ➔ <code>:Utility.DFile,"ReturnData.txt"</code> ➔ <code>:sDev.Goto,"*$(TS_Phase),2000"</code> ➔ <code>:sDev.TSCommand,"Start,5000"</code> ➔ <code>:sDev.TSEnd,"10000"</code> ➔ <code>:Utility.CMD</code> ➔ <code>:ReleaseSubDevice</code>（ExecMode=3）
              </div>
            `)}
          </div>
        `;

      case 'psu_ps2005':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '⚡ PSU 程控電源上電設定 (PS2005 / PSS2005.dll)', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(165px, 1fr)); gap:10px;">
                <label style="font-size:0.93rem; font-weight:800;">測項標題 (Title)
                  <input value="${_esc(c.title || 'PS2005 Power On')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">輸出電壓 (V)
                  <input value="${_esc(c.voltage ?? '5')}" oninput="bbUpdateField(${idx},'voltage',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">限流保護 (A)
                  <input value="${_esc(c.current ?? '4')}" oninput="bbUpdateField(${idx},'current',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">穩壓延遲 (ms)
                  <input type="number" value="${_esc(c.delay_ms ?? '1000')}" oninput="bbUpdateField(${idx},'delay_ms',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">GPIB 位址 (GPIB2005)
                  <input value="${_esc(c.gpib_addr || 'GPIB0::4::INSTR')}" oninput="bbUpdateField(${idx},'gpib_addr',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `)}
            ${_bbStepBox('STEP 2', '開機電流量測與上下限 (:sDev.MSCurr)', `
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:0.93rem; font-weight:800; color:#0F172A;">
                <input type="checkbox" ${c.measure_curr !== false ? 'checked' : ''} onchange="bbUpdateField(${idx},'measure_curr',this.checked,true)">
                <span>順便量測開機電流 (:sDev.MSCurr) 並驗證上下限</span>
              </label>
              ${c.measure_curr !== false ? `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
                  <label style="font-size:0.93rem; font-weight:800;">電流變數名
                    <input value="${_esc(c.curr_var || 'bootCurr')}" oninput="bbUpdateField(${idx},'curr_var',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">下限 DL (A)
                    <input value="${_esc(c.curr_dl ?? '0.05')}" oninput="bbUpdateField(${idx},'curr_dl',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">上限 UL (A)
                    <input value="${_esc(c.curr_ul ?? '2.5')}" oninput="bbUpdateField(${idx},'curr_ul',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                </div>
              ` : ''}
            `, { tinted: true })}
          </div>
        `;

      case 'telnet_login':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🔌 Ziris TCP / Telnet 三步登入序列 (Port 23 · 無 SSH 機台專用)', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px;">
                <label style="font-size:0.93rem; font-weight:800;">測項標題 (Title)
                  <input value="${_esc(c.title || 'Telnet Login')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">DUTs 連線別名 (TCP)
                  <input value="${_esc(c.conn_name || 'TCP1')}" oninput="bbUpdateField(${idx},'conn_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">待測物 IP (DUTIP_1)
                  <input value="${_esc(c.dut_ip || '192.168.11.143')}" oninput="bbUpdateField(${idx},'dut_ip',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">PC 端網卡 IP (PCIP_1)
                  <input value="${_esc(c.pc_ip || '192.168.11.3')}" oninput="bbUpdateField(${idx},'pc_ip',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">Login Prompt 等待
                  <input value="${_esc(c.login_prompt || '@Ziris login:')}" oninput="bbUpdateField(${idx},'login_prompt',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">登入帳號 / Shell 提示符
                  <div style="display:flex; gap:4px; margin-top:4px;">
                    <input value="${_esc(c.login_user || 'root')}" oninput="bbUpdateField(${idx},'login_user',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <input value="${_esc(c.shell_prompt || '@#')}" oninput="bbUpdateField(${idx},'shell_prompt',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                  </div>
                </label>
              </div>
              <div style="font-size:0.92rem; color:#334155; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:7px 11px;">
                自動產生：<code>:Connect,"TCP1"</code> ➔ <code>:Delay,"500"</code> ➔ <code>TCP1@\r\n</code> ➔ <code>TCP1@root\r\n</code>（並自動註冊 DUTs Port 23）
              </div>
            `)}
          </div>
        `;

      case 'feasa_led':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '💡 Feasa LED 光學主波長與亮度檢測（禁用 getallwavelength 防卡死）', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px;">
                <label style="font-size:0.93rem; font-weight:800;">控制驅動體系
                  <select onchange="bbUpdateField(${idx},'driver_mode',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <option value="devuart" ${c.driver_mode !== 'analyser' ? 'selected' : ''}>DevUart.dll (:sDev.Send)</option>
                    <option value="analyser" ${c.driver_mode === 'analyser' ? 'selected' : ''}>LED_analyser.dll (:Dev.CaptureAndRead)</option>
                  </select>
                </label>
                <label style="font-size:0.93rem; font-weight:800;">光纖通道編號 (01~20)
                  <input value="${_esc(c.channel || '01')}" oninput="bbUpdateField(${idx},'channel',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">波長下限 / 上限 (nm)
                  <div style="display:flex; gap:4px; margin-top:4px;">
                    <input value="${_esc(c.wave_dl ?? '515')}" oninput="bbUpdateField(${idx},'wave_dl',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <input value="${_esc(c.wave_ul ?? '545')}" oninput="bbUpdateField(${idx},'wave_ul',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                  </div>
                </label>
                <label style="font-size:0.93rem; font-weight:800;">亮度下限 / 上限 (Intensity)
                  <div style="display:flex; gap:4px; margin-top:4px;">
                    <input value="${_esc(c.int_dl ?? '500')}" oninput="bbUpdateField(${idx},'int_dl',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <input value="${_esc(c.int_ul ?? '99999')}" oninput="bbUpdateField(${idx},'int_ul',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                  </div>
                </label>
              </div>
            `)}
          </div>
        `;

      case 'multi_sku': {
        return `
          <div style="background:#FEF2F2; border:1.5px solid #EF4444; border-radius:10px; padding:12px;">
            <div id="bbInlineSkuMount_${idx}">⏳ 正在載入同頁多 SKU 分流設定...</div>
          </div>
        `;
      }

      case 'fixture': {
        const fxPreset = String(c.fx_preset || 'uartf_g');
        const fxAlias = String(c.fx_alias || 'UARTF').trim() || 'UARTF';
        const iniVar = String(c.ini_var || 'PCUART_fixture_1').trim() || 'PCUART_fixture_1';
        const baudRate = String(c.baud_rate || '9600').trim() || '9600';
        const charMode = String(c.char_mode || 'ascii').toLowerCase();
        const fxCmds = _bbEnsureFxCmds(c);
        const charLbl = charMode === 'hex' ? 'Hex' : (charMode === 'mix' ? 'Mix' : 'ASCII');
        const connLbl = c.skip_connect ? '略過 :Connect' : '開局 :Connect';
        const detailSummary = `INI:${iniVar} · ${baudRate} bps · ${charLbl} · ${connLbl}${c.dynamic_com ? ' · 動態COM' : ''}`;
        const detailBody = `
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; align-items:end; margin-bottom:9px;">
            <label style="font-weight:800;">INI 變數名稱 (Global.ini)
              <input value="${_esc(iniVar)}" oninput="bbUpdateField(${idx},'ini_var',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
            </label>
            <label style="font-weight:800;">波特率 (BaudRate)
              <select onchange="bbUpdateField(${idx},'baud_rate',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                ${['9600', '19200', '38400', '115200'].map(br => `<option value="${br}" ${baudRate === br ? 'selected' : ''}>${br}</option>`).join('')}
              </select>
            </label>
            <label style="font-weight:800;">傳輸格式 (CharMode)
              <select onchange="bbUpdateField(${idx},'char_mode',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                <option value="ascii" ${charMode === 'ascii' ? 'selected' : ''}>ASCII（文字＋\\r\\n，預設）</option>
                <option value="hex" ${charMode === 'hex' ? 'selected' : ''}>Hex（16 進位 Byte）</option>
                <option value="mix" ${charMode === 'mix' ? 'selected' : ''}>Mix（混合傳送）</option>
              </select>
            </label>
          </div>
          <div style="display:flex; gap:16px; flex-wrap:wrap; align-items:center; margin-bottom:8px;">
            <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; cursor:pointer;">
              <input type="checkbox" ${!c.skip_connect ? 'checked' : ''} onchange="bbUpdateField(${idx},'skip_connect',!this.checked,true)">
              <span>開局建立 <code class="mono">:Connect,"${_esc(fxAlias)}"</code></span>
            </label>
            <label style="display:inline-flex; align-items:center; gap:6px; font-weight:800; cursor:pointer;">
              <input type="checkbox" ${c.dynamic_com ? 'checked' : ''} onchange="bbUpdateField(${idx},'dynamic_com',this.checked,true)">
              <span>動態抓 COM（<code class="mono">:AddAttribute + :Parameter</code>）</span>
            </label>
          </div>
          <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:6px; padding:7px 10px; font-size:0.92rem; color:#1E3A8A; line-height:1.45;">
            📚 <b>知識庫治具指引：</b>若 4 槽一拖多共板共用單一治具控制器（避免 COM Port 搶佔），請改用左側進階區「<b>🔗 同步</b>」（<code class="mono">DevUart Sub=1 + FinalGo</code>）。
          </div>
        `;
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '治具控制類型與常用連線（常見參數已展開，細項可點 >> 展開）', `
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:${c.fixture_type === 'pneumatic' ? '10px' : '0'};">
                ${[
                  ['pneumatic', '🤖 串口治具 (UART)'],
                  ['ipower', '🔌 iPower 電源控制'],
                  ['none', '🚫 此站沒有治具']
                ].map(([m, lbl]) => `
                  <label class="bb-opt-pill ${c.fixture_type === m ? 'active' : ''}">
                    <input type="radio" name="bbFx_${idx}" ${c.fixture_type === m ? 'checked' : ''} onchange="bbUpdateField(${idx},'fixture_type','${m}',true)"> ${lbl}
                  </label>
                `).join('')}
              </div>
              ${c.fixture_type === 'pneumatic' ? `
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
                  <span style="font-weight:800; color:#475569;">Peter 實戰範本：</span>
                  ${[
                    ['uartf_g', '標準下壓 (UARTF@G)'],
                    ['fixtureuart_2step', '雙段閉鎖 (in → A DN)'],
                    ['fuart_in', '進料確認 (FUART)'],
                    ['fuart_hex', 'Hex 模式'],
                    ['custom', '自訂']
                  ].map(([pid, plbl]) => `
                    <button type="button" onclick="bbSelectFixturePreset(${idx},'${pid}')" class="bb-opt-pill ${fxPreset === pid ? 'active' : ''}" style="padding:4px 10px; font-size:0.92rem;">${plbl}</button>
                  `).join('')}
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px; align-items:end; margin-bottom:10px;">
                  <label style="font-weight:800;">通道別名 (DUTs Name)
                    <input value="${_esc(fxAlias)}" oninput="bbUpdateField(${idx},'fx_alias',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800;">本機 COM Port (<code class="mono">${_esc(iniVar)}</code>)
                    <input value="${_esc(c.com_port || 'COM8')}" oninput="bbUpdateField(${idx},'com_port',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800;">測項標題 (Title)
                    <input value="${_esc(c.title || 'Fixture Down')}" oninput="bbUpdateField(${idx},'title',this.value); bbRefreshLiveScriptPreview(${idx});" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                </div>
                ${_bbRenderStyleCAccordion('fxDetailOpen', '<span style="font-weight:900; color:#334155;">⚙️ 更多串口細項</span>', _esc(detailSummary), detailBody, { accentClass: 'accent-slate' })}
              ` : ''}
            `)}
            ${c.fixture_type !== 'none' ? _bbStepBox('STEP 2', c.fixture_type === 'pneumatic' ? '指令與動作序列（多指令＋Phase 97 自動退蓋）' : 'iPower 上電斷放穩定時間', `
              ${c.fixture_type === 'pneumatic' ? `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:9px;">
                  <span style="font-weight:800; color:#334155;">依序執行下壓／觸發指令 (Send) 與等待時間（同 Block 內順序執行）：</span>
                  <button type="button" class="bb-red-pill-btn" onclick="bbFxAddCmd(${idx})">＋ 新增一道治具指令</button>
                </div>
                <div style="display:flex; flex-direction:column; gap:8px;">
                  ${fxCmds.map((row, ridx) => `
                    <div class="bb-fx-cmd-row">
                      <span class="mono" style="background:#EFF6FF; color:#1D4ED8; border:1px solid #BFDBFE; border-radius:6px; text-align:center; padding:4px 0; font-weight:900;">#${ridx + 1}</span>
                      <label style="font-size:0.86rem; font-weight:800; color:#475569;">指令 Send（自動冠 <code class="mono">${_esc(fxAlias)}@</code>）
                        <input value="${_esc(row.cmd || '')}" placeholder="例：G\\r\\n 或 Fixture_in\\r\\n" oninput="bbFxUpdateCmd(${idx},${ridx},'cmd',this.value,false)" class="mono" style="width:100%; margin-top:2px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                      <label style="font-size:0.86rem; font-weight:800; color:#475569;">期望回覆 Reply（可留空）
                        <input value="${_esc(row.reply || '')}" placeholder="例：@in pass 或 @OK" oninput="bbFxUpdateCmd(${idx},${ridx},'reply',this.value,false)" class="mono" style="width:100%; margin-top:2px; padding:5px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                      <label style="font-size:0.86rem; font-weight:800; color:#475569;">格式
                        <select onchange="bbFxUpdateCmd(${idx},${ridx},'fmt',this.value,true)" style="width:100%; margin-top:2px; padding:5px 6px; border:1.5px solid #94A3B8; border-radius:6px;">
                          <option value="ASCII" ${(String(row.fmt || 'ASCII').toUpperCase() !== 'HEX') ? 'selected' : ''}>ASCII</option>
                          <option value="Hex" ${(String(row.fmt || 'ASCII').toUpperCase() === 'HEX') ? 'selected' : ''}>Hex</option>
                        </select>
                      </label>
                      <label style="font-size:0.86rem; font-weight:800; color:#475569;">等待 (ms)
                        <input type="number" value="${_esc(row.delay_ms != null ? row.delay_ms : '0')}" oninput="bbFxUpdateCmd(${idx},${ridx},'delay_ms',this.value,false)" class="mono" style="width:100%; margin-top:2px; padding:5px 7px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                      </label>
                      <button type="button" onclick="bbFxDelCmd(${idx},${ridx})" ${fxCmds.length <= 1 ? 'disabled' : ''} title="${fxCmds.length <= 1 ? '至少保留一道指令' : '刪除此道指令'}" style="padding:5px 9px; border-radius:6px; border:1.5px solid ${fxCmds.length <= 1 ? '#CBD5E1' : '#FCA5A5'}; background:${fxCmds.length <= 1 ? '#F1F5F9' : '#FEF2F2'}; color:${fxCmds.length <= 1 ? '#94A3B8' : '#DC2626'}; font-weight:900; cursor:${fxCmds.length <= 1 ? 'not-allowed' : 'pointer'}; align-self:end; margin-bottom:1px;">✕</button>
                    </div>
                  `).join('')}
                </div>
                <div style="margin-top:10px; background:#FFFFFF; border:1.5px solid #FCD34D; border-left:4px solid #F59E0B; border-radius:8px; padding:9px 12px; display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                  <label style="display:inline-flex; align-items:center; gap:6px; font-weight:900; color:#92400E; cursor:pointer;">
                    <input type="checkbox" ${c.auto_release ? 'checked' : ''} onchange="bbUpdateField(${idx},'auto_release',this.checked,true)">
                    <span>🔄 測試結束 (Phase 97) 自動送出退蓋指令＋<code class="mono">:Disconnect,"${_esc(fxAlias)}"</code></span>
                  </label>
                  ${c.auto_release ? `
                    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; flex:1; min-width:260px;">
                      <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.9rem; font-weight:800; color:#78350F;">退蓋 Send：
                        <input value="${_esc(c.auto_release_cmd || 'F\\r\\n')}" oninput="bbUpdateField(${idx},'auto_release_cmd',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:120px; padding:4px 8px; border:1.5px solid #F59E0B; border-radius:6px;">
                      </label>
                      <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.9rem; font-weight:800; color:#78350F;">期望 Reply：
                        <input value="${_esc(c.auto_release_reply || '')}" placeholder="可留空或 @out pass" oninput="bbUpdateField(${idx},'auto_release_reply',this.value); bbRefreshLiveScriptPreview(${idx});" class="mono" style="width:140px; padding:4px 8px; border:1.5px solid #F59E0B; border-radius:6px;">
                      </label>
                    </div>
                  ` : ''}
                </div>
              ` : `
                <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end;">
                  <label style="font-weight:800;">斷電放電等待毫秒 (ms)
                    <input type="number" value="${_esc(c.delay_ms || '3000')}" oninput="bbUpdateField(${idx},'delay_ms',this.value,true)" class="mono" style="display:block; width:145px; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                  </label>
                  <span style="font-weight:800; color:#15803D; padding-bottom:6px;">(${_esc(_formatMsReadable(c.delay_ms || '3000'))})</span>
                </div>
              `}
            `, { tinted: true }) : ''}
          </div>
        `;
      }

      case 'sfis_rw': {
        const hb = c.sfis_hmi_bundle;
        const hasBundle = !!(hb && Array.isArray(hb.items) && hb.items.length);
        const sfSim = _simulateSfisExtract(c);
        const sfSliceMode = String(c.ref_slice_mode || 'raw').toLowerCase();
        const sfScen = String(c.sfis_scenario || '');
        const isLegacySaveLink = (c.rw_mode === 'save_link');
        const sfPresetBtns = [
          ['raw_mac', '單欄位直讀 (MAC1/69MO)'],
          ['imac_12', '前12碼 iMAC'],
          ['multi_bt', '多值分段 (BT1,sn3)'],
          ['within_tag', '夾字取段 ([ITEM]...)']
        ];
        const sfSliceBtns = [
          ['raw', '整段直接存 ($變數;)'],
          ['split', '依符號分段 (:SplitString)'],
          ['sub', '固定長度切字 (:SubString)'],
          ['within', '前後夾字 (:WithinString)']
        ];
        const addSameSfisBtn = !hasBundle
          ? `<button type="button" class="bb-red-pill-btn" onclick="bbAddSamePhaseStep(${idx},'sfis_rw')" data-pop-tip="維持同一個 Phase 階段，自動包裝為 📦 同 Phase 群組並接續查詢下一個 SFIS 欄位">＋ 同 Phase 加查欄位</button>`
          : '';
        return `
          <div class="bb-step-stack">
            ${hasBundle ? `
              <div style="background:#EEF2FF; border:1.5px solid #818CF8; border-radius:8px; padding:10px 12px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                  <span style="font-weight:900; color:#312E81;">✅ 已從 SFIS 堆疊頁帶入 ${hb.items.length} 個步驟</span>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn" style="padding:3px 9px; font-size:0.90rem; font-weight:800; background:#FFFFFF; border:1px solid #818CF8; color:#3730A3;" onclick="bbOpenFullSfisWorkspace(${idx})">✏️ 回堆疊頁修改</button>
                    <button type="button" class="btn" style="padding:3px 9px; font-size:0.90rem; background:#FFF; border:1px solid #FCA5A5; color:#B91C1C;" onclick="bbClearSfisBundle(${idx})">🧹 改回單筆欄位</button>
                  </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${hb.items.map((st, si) => `<span class="mono" style="background:#FFFFFF; border:1px solid #C7D2FE; padding:3px 8px; border-radius:6px; font-size:0.90rem; font-weight:800; color:#1E293B;">#${si + 1} ${_esc(st.kind || 'step')}${st.field ? ` (${_esc(st.field)})` : ''}</span>`).join('')}
                </div>
              </div>
            ` : `
              ${_bbStepBox('STEP 1', '選擇 SFIS 查詢情境與目標欄位', `
                ${isLegacySaveLink ? `
                  <div style="margin-bottom:10px; background:#FEF3C7; border:1.5px solid #F59E0B; border-radius:7px; padding:7px 10px; font-size:0.89rem; color:#92400E; font-weight:800;">
                    ℹ️ 寫回 SFIS (:SfSaveLinkData) 已獨立為專用「📤 write_SFIS」積木，建議改用 write_SFIS 上傳；或於下方切換為讀取模式。
                  </div>
                ` : ''}
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-bottom:10px;">
                  <span style="font-size:0.92rem; font-weight:800; color:#475569;">常用情境：</span>
                  ${sfPresetBtns.map(([sid, slbl]) => `
                    <button type="button" onclick="bbSelectSfisScenario(${idx},'${sid}')" class="bb-opt-pill ${sfScen === sid ? 'active' : ''}" style="padding:5px 11px;">${slbl}</button>
                  `).join('')}
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px;">
                  <label style="font-weight:800; font-size:0.93rem;">SFIS 查詢類型
                    <select onchange="bbUpdateField(${idx},'rw_mode',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF;">
                      <option value="get_version" ${(!c.rw_mode || c.rw_mode === 'get_version' || isLegacySaveLink) ? 'selected' : ''}>讀取 SFIS 欄位 (:SfGetVersion)</option>
                      <option value="get_imac" ${c.rw_mode === 'get_imac' ? 'selected' : ''}>讀取 SFIS MAC (:SfGetiMAC)</option>
                      <option value="scan_label" ${c.rw_mode === 'scan_label' ? 'selected' : ''}>作業員額外掃描副條碼 (ScanLabel)</option>
                    </select>
                  </label>
                  ${(c.rw_mode !== 'scan_label' && c.rw_mode !== 'get_imac') ? `
                    <label style="font-weight:800; font-size:0.93rem;">查詢表別 (Table Type)
                      <select onchange="bbUpdateField(${idx},'table_name',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF;">
                        <option value="ISN_BASEINFO" ${c.table_name === 'ISN_BASEINFO' ? 'selected' : ''}>ISN_BASEINFO (MAC1 / SNA~SNG / SSN)</option>
                        <option value="ITEMINFO" ${c.table_name === 'ITEMINFO' ? 'selected' : ''}>ITEMINFO (60/80 階關聯序號)</option>
                        <option value="MOKP_SN" ${c.table_name === 'MOKP_SN' ? 'selected' : ''}>MOKP_SN (關鍵組件明細)</option>
                        <option value="GET_IVMAC_NEW" ${c.table_name === 'GET_IVMAC_NEW' ? 'selected' : ''}>GET_IVMAC_NEW (GUID/MAC1)</option>
                        <option value="GETSN_BYRULE" ${c.table_name === 'GETSN_BYRULE' ? 'selected' : ''}>GETSN_BYRULE (Rule 取號)</option>
                        <option value="ITEM_FEATURE_BASEINFO" ${c.table_name === 'ITEM_FEATURE_BASEINFO' ? 'selected' : ''}>ITEM_FEATURE_BASEINFO (機種特徵值)</option>
                        <option value="ASSIGN_SSN" ${c.table_name === 'ASSIGN_SSN' ? 'selected' : ''}>ASSIGN_SSN (分配序號與工單)</option>
                      </select>
                    </label>
                  ` : ''}
                  <label style="font-weight:800; font-size:0.93rem;">欄位 / 標籤名稱
                    <input value="${_esc(c.field_name != null ? c.field_name : 'MAC1')}" placeholder="例: MAC1 / BT1,sn3 / 留空(*)" oninput="bbUpdateField(${idx},'field_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box; background:#FFFFFF;">
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">存進變數 ($)
                    <input value="${_esc(c.var_name || 'sfMAC')}" oninput="bbUpdateField(${idx},'var_name',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box; background:#FFFFFF;">
                  </label>
                </div>
              `, { rightHtml: addSameSfisBtn })}
              ${_bbStepBox('STEP 2', '✂️ Ref 字串拆解與即時試算（避開 \\, 與舊版函式地雷）', `
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
                  ${sfSliceBtns.map(([mVal, mLbl]) => `
                    <button type="button" onclick="bbUpdateField(${idx},'ref_slice_mode','${mVal}',true)" class="bb-opt-pill ${sfSliceMode === mVal ? 'active' : ''}" style="padding:5px 11px;">${mLbl}</button>
                  `).join('')}
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px;">
                  <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
                    <div style="font-size:0.94rem; font-weight:900; color:#1E293B; margin-bottom:6px;">1. 模擬 / 貼上 SFIS 實測回傳</div>
                    <input value="${_esc(c.sample_sfis_reply != null ? c.sample_sfis_reply : '')}" placeholder="例：41947326;60641373 或 [ITEM2,...]001335U"
                      oninput="bbUpdateField(${idx},'sample_sfis_reply',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono"
                      style="width:100%; padding:7px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box; font-weight:700; background:#F8FAFC;">
                    <div style="font-size:0.86rem; color:#64748B; margin-top:6px;">常見樣本：<code>41947326;60641373</code>、<code>[ITEM2,...]SSN</code>、<code>001122334455,MAC2</code></div>
                  </div>
                  <div style="background:#FFFFFF; border:1.5px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
                    <div style="font-size:0.94rem; font-weight:900; color:#1E293B; margin-bottom:6px;">2. 切字參數與防呆規則</div>
                    ${sfSliceMode === 'split' ? `
                      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end;">
                        <label style="font-size:0.90rem; font-weight:800; color:#334155;">分隔符號
                          <input value="${_esc(c.ref_split_sep != null ? c.ref_split_sep : ',')}" placeholder="如 ; 或 ," oninput="bbUpdateField(${idx},'ref_split_sep',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:92px; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; display:block;">
                        </label>
                        <label style="font-size:0.90rem; font-weight:800; color:#334155;">取第幾段 (0 起算)
                          <input type="number" min="0" value="${_esc(c.ref_split_idx || '0')}" oninput="bbUpdateField(${idx},'ref_split_idx',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:92px; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; display:block;">
                        </label>
                      </div>
                      <div style="font-size:0.86rem; color:#B45309; margin-top:7px; line-height:1.45;">⚠️ 填 <code>,</code> 時保留 <code>","</code>（不轉 <code>\\,</code>）；填 <code>;</code> 時系統自動轉為 <code>"\\;"</code>。</div>
                    ` : sfSliceMode === 'sub' ? `
                      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end;">
                        <label style="font-size:0.90rem; font-weight:800; color:#334155;">起始位置 (0 起算)
                          <input type="number" min="0" value="${_esc(c.ref_sub_start || '0')}" oninput="bbUpdateField(${idx},'ref_sub_start',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:96px; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; display:block;">
                        </label>
                        <label style="font-size:0.90rem; font-weight:800; color:#334155;">擷取長度
                          <input type="number" min="1" value="${_esc(c.ref_sub_len || '12')}" oninput="bbUpdateField(${idx},'ref_sub_len',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:96px; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; display:block;">
                        </label>
                      </div>
                      <div style="font-size:0.86rem; color:#475569; margin-top:7px;">例：iMAC 前 12 碼採 <code>SubString,"0","12"</code>；18+0 版系統相容免用 :Trim。</div>
                    ` : sfSliceMode === 'within' ? `
                      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:flex-end;">
                        <label style="font-size:0.90rem; font-weight:800; color:#334155;">左界關鍵字
                          <input value="${_esc(c.ref_left || '')}" placeholder="例：] 或 Key=" oninput="bbUpdateField(${idx},'ref_left',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:118px; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; display:block;">
                        </label>
                        <label style="font-size:0.90rem; font-weight:800; color:#334155;">右界關鍵字
                          <input value="${_esc(c.ref_right != null ? c.ref_right : ';')}" placeholder="例：; 或 ,（可留空）" oninput="bbUpdateField(${idx},'ref_right',this.value); bbRefreshSfisExtractPreview(${idx});" class="mono" style="width:118px; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; display:block;">
                        </label>
                      </div>
                      <div style="font-size:0.86rem; color:#475569; margin-top:7px;">提示：若分號在參數值內，系統會自動跳脫為 <code>\\;</code>。</div>
                    ` : `
                      <div style="font-size:0.90rem; color:#334155; line-height:1.5;">
                        單一純淨欄位建議直接使用 <code>$${_esc(c.var_name || 'sfMAC')};</code> 整段存入變數，不額外生成 :Trim 以維持 Centimani v1.2.1.2 相容性。
                      </div>
                    `}
                  </div>
                </div>
                <div id="bbSfisExtractSimBox" style="margin-top:10px; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:8px; padding:8px 12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span>🔍 試算結果：<b class="mono" style="background:${sfSim.ok ? '#FEF08A' : '#FEE2E2'}; color:${sfSim.ok ? '#854D0E' : '#991B1B'}; padding:1px 8px; border-radius:4px;">${_esc(sfSim.text)}</b></span>
                    <span class="mono" style="font-size:0.90rem; color:#1E40AF; font-weight:800;">產生語法：${_esc(sfSim.expr)}</span>
                  </div>
                </div>
              `, { tinted: true })}
            `}
          </div>
        `;
      }

      case 'python':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🐍 外部 Python 腳本呼叫與結果門檻', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">Python 資料夾路徑 (PythonPath)
                  <input value="${_esc(c.python_path || 'D:\\PythonScript')}" oninput="bbUpdateField(${idx},'python_path',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">腳本檔名 (.py)
                  <input value="${_esc(c.script_name || 'my_test.py')}" oninput="bbUpdateField(${idx},'script_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">輸出前綴字 (擷取用)
                  <input value="${_esc(c.result_prefix || 'RESULT=')}" oninput="bbUpdateField(${idx},'result_prefix',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <div style="display:flex; gap:6px;">
                  <label style="flex:1; font-weight:800; font-size:0.93rem;">下限
                    <input value="${_esc(c.min_val ?? '0.0')}" oninput="bbUpdateField(${idx},'min_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="flex:1; font-weight:800; font-size:0.93rem;">上限
                    <input value="${_esc(c.max_val ?? '100.0')}" oninput="bbUpdateField(${idx},'max_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                </div>
              </div>
            `)}
          </div>
        `;

      case 'ping':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🌐 網路連通性 Ping 參數 (:Utility.Ping)', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">待測物 IP (DUTIP_1)
                  <input value="${_esc(c.dut_ip || '192.168.11.143')}" oninput="bbUpdateField(${idx},'dut_ip',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">電腦網卡 IP (PCIP_1)
                  <input value="${_esc(c.pc_ip || '192.168.11.3')}" oninput="bbUpdateField(${idx},'pc_ip',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">超時 (ms)
                  <input type="number" value="${_esc(c.timeout_ms || '5000')}" oninput="bbUpdateField(${idx},'timeout_ms',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `)}
          </div>
        `;

      case 'ext_file': {
        const batchList = Array.isArray(c.rini_batch) ? c.rini_batch : [];
        const isBatch = (c.file_mode !== 'rtxt' && batchList.length > 0);
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '📄 讀取外部設定檔 (.ini / .txt) 並寫入變數', `
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                <button type="button" class="bb-hmi-btn" onclick="bbApplyFConfigPreset(${idx})">🤖 一鍵套用 FConfig.ini 治具命令批次表 (6 項)</button>
                ${c.file_mode !== 'rtxt' ? `<button type="button" class="bb-hmi-btn" onclick="bbAddRiniBatchRow(${idx})">➕ 新增多筆 INI 鍵值列 (${batchList.length})</button>` : ''}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">檔案類型
                  <select onchange="bbUpdateField(${idx},'file_mode',this.value,true)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <option value="rini" ${c.file_mode !== 'rtxt' ? 'selected' : ''}>讀取 .ini 欄位 (:Utility.Rini)</option>
                    <option value="rtxt" ${c.file_mode === 'rtxt' ? 'selected' : ''}>讀取 .txt 文字 (:Utility.Rtxt)</option>
                  </select>
                </label>
                ${isBatch ? `
                  <label style="font-weight:800; font-size:0.93rem;">階段標題 (Title)
                    <input value="${_esc(c.title || 'Read INI Batch')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
                <label style="font-weight:800; font-size:0.93rem;">檔案路徑
                  <input value="${_esc(c.file_path || '.\\\\System\\\\config.ini')}" oninput="bbUpdateField(${idx},'file_path',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${c.file_mode !== 'rtxt' && !isBatch ? `
                  <label style="font-weight:800; font-size:0.93rem;">INI Section / Key
                    <div style="display:flex; gap:4px; margin-top:4px;">
                      <input value="${_esc(c.section || 'Scripts')}" oninput="bbUpdateField(${idx},'section',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                      <input value="${_esc(c.key || 'TargetKey')}" oninput="bbUpdateField(${idx},'key',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                    </div>
                  </label>
                ` : ''}
                ${!isBatch ? `
                  <label style="font-weight:800; font-size:0.93rem;">存進變數 ($)
                    <input value="${_esc(c.var_name || 'gExtVal')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
              </div>
              ${isBatch ? `
                <div style="margin-top:10px; display:flex; flex-direction:column; gap:6px;">
                  <div style="font-weight:800; font-size:0.88rem; color:#334155;">批次 INI 鍵值清單（同一 Title 連續產生 :Utility.Rini）：</div>
                  ${batchList.map((br, bi) => `
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; background:#F8FAFC; padding:5px 8px; border-radius:6px; border:1px solid #CBD5E1;">
                      <input value="${_esc(br.section || '')}" placeholder="Section" oninput="bbUpdateRiniBatchRow(${idx},${bi},'section',this.value)" class="mono" style="flex:1; min-width:110px; padding:4px 7px; border:1px solid #94A3B8; border-radius:5px;">
                      <input value="${_esc(br.key || '')}" placeholder="Key" oninput="bbUpdateRiniBatchRow(${idx},${bi},'key',this.value)" class="mono" style="width:110px; padding:4px 7px; border:1px solid #94A3B8; border-radius:5px;">
                      <span style="font-weight:800;">➔ $</span>
                      <input value="${_esc(br.var_name || '')}" placeholder="變數名" oninput="bbUpdateRiniBatchRow(${idx},${bi},'var_name',this.value)" class="mono" style="flex:1; min-width:110px; padding:4px 7px; border:1px solid #94A3B8; border-radius:5px;">
                      <button type="button" class="bb-hmi-btn" style="padding:3px 8px; color:#DC2626;" onclick="bbRemoveRiniBatchRow(${idx},${bi})">✕</button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            `)}
          </div>
        `;
      }

      case 'set_val': {
        const preVars = _collectPrecedingVars(idx);
        const curVn = String(c.var_name || 'gTag').trim().replace(/[^A-Za-z0-9_]/g, '') || 'gTag';
        const curExpr = String(c.value_expr != null && c.value_expr !== '' ? c.value_expr : '*(ISN)');
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '了解 :SetVal 使用方式與常見場景（一鍵帶入實戰範例）', `
              <div style="background:#EFF6FF; border:1.5px solid #93C5FD; border-radius:8px; padding:10px 12px; font-size:0.89rem; color:#1E3A8A; line-height:1.58;">
                <div style="font-weight:900; margin-bottom:4px;">📖 什麼是 :SetVal？語法規則只要記 3 件事：</div>
                <div>1. <b>存入誰</b>：左側填入變數名稱（系統自動加上 <code class="mono">$</code>），建立或覆寫全域變數，供後續積木／SFIS 上傳／分支判斷使用。</div>
                <div>2. <b>怎麼引用值</b>：引用前面積木抓到的變數寫 <code class="mono">*(變數名)</code>；引用 <code class="mono">Global.ini</code> 設定值寫 <code class="mono">*$(INI變數)</code>。</div>
                <div>3. <b>如何組裝拼接</b>：Centimani <b>不需加 <code class="mono">+</code> 號</b>，直接把文字與多個變數連寫即可（例 <code class="mono">*(subUID)*(gSSN)</code> 或 <code class="mono">f1*(subMAC)</code> 或 <code class="mono">*(MAC1)_*(SKU)</code>）。</div>
              </div>
              <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center; margin-top:10px;">
                <span style="font-size:0.88rem; font-weight:800; color:#334155;">⚡ 實戰使用場景快選：</span>
                <button type="button" class="bb-opt-pill" data-pop-tip="將前步抓到的多個變數串接成完整序號／UUID，或合併高低位元暫存器" style="padding:5px 11px;" onclick="bbApplySetValPreset(${idx},'concat_uuid')">🔗 串接多變數 (*(subUID)*(gSSN))</button>
                <button type="button" class="bb-opt-pill" data-pop-tip="在讀到的 MAC / 條碼前面或後面加上固定前綴／字元（例 f1*(subMAC)）" style="padding:5px 11px;" onclick="bbApplySetValPreset(${idx},'prefix_mac')">🏷️ 加固定前綴 (f1*(subMAC))</button>
                <button type="button" class="bb-opt-pill" data-pop-tip="把 Global.ini 的設定鍵值（*$(Key)）寫進全域變數，方便後續統一判斷" style="padding:5px 11px;" onclick="bbApplySetValPreset(${idx},'ini_load')">📌 讀 INI 進變數 (*$(FixAuto))</button>
                <button type="button" class="bb-opt-pill" data-pop-tip="指定固定文字或狀態旗標（如 IN / PASS / 0），常用於治具狀態或分支條件初始化" style="padding:5px 11px;" onclick="bbApplySetValPreset(${idx},'flag_init')">🚩 設定固定值 / 旗標 (IN)</button>
              </div>
              <details style="margin-top:9px; border:1px dashed #CBD5E1; border-radius:8px; padding:7px 10px; background:#F8FAFC;">
                <summary style="cursor:pointer; font-size:0.87rem; font-weight:800; color:#334155;">📚 查看 4 種產線真實使用場合與 Peter 腳本寫法對照</summary>
                <div style="margin-top:6px; font-size:0.84rem; color:#334155; line-height:1.55; display:flex; flex-direction:column; gap:4px;">
                  <div>• <b>場景 A｜合併高低位元或雙序號</b>：<code class="mono">:SetVal,"$gUUID","*(subUID)*(gSSN)"</code>（也用於合併暫存器高/低字元如 <code class="mono">*(PP3V1_S_INH)*(PP3V1_S_INL)</code>）</div>
                  <div>• <b>場景 B｜加上廠商固定前綴或分隔線</b>：<code class="mono">:SetVal,"$gSSN","f1*(subMAC)"</code> 或 <code class="mono">:SetVal,"$gTag","*(ISN)_*(SKU)"</code></div>
                  <div>• <b>場景 C｜把 Global.ini 參數存成執行變數</b>：<code class="mono">:SetVal,"$Fixauto","*$(FixAuto)"</code>（搭配後續 4:P,F 或條件跳轉）</div>
                  <div>• <b>場景 D｜初始化站別狀態旗標</b>：<code class="mono">:SetVal,"$FixIn","IN"</code>（記錄治具已進站、或後續當成條件分支旗標）</div>
                </div>
              </details>
            `)}
            ${_bbStepBox('STEP 2', '填寫目標變數名稱與組裝內容（可點選下方變數晶片直接插入）', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">目標變數名稱（不含 $，系統自動補上）
                  <input value="${_esc(curVn)}" placeholder="例 gTag 或 gUUID" oninput="bbSetValLiveInput(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">測項標題 (寫入 Station Title)
                  <input value="${_esc(c.title || 'Set Variable Value')}" oninput="bbSetValLiveInput(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <div style="grid-column:1 / -1; background:#FFFFFF; border:1px solid #CBD5E1; border-radius:8px; padding:8px 10px;">
                  <div style="font-size:0.86rem; font-weight:800; color:#334155; margin-bottom:6px;">🧩 點擊直接插入前方已擷取的變數或常用 Token 到下方公式：</div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                    ${preVars.map(v => `<button type="button" class="btn" style="padding:3px 9px; font-size:0.82rem; font-family:Consolas,monospace;" title="來自 ${_esc(v.source)}" onclick="bbInsertSetValToken(${idx},'*(${_esc(v.name)})')">+ *(${_esc(v.name)})</button>`).join('')}
                    <button type="button" class="btn" style="padding:3px 9px; font-size:0.82rem; font-family:Consolas,monospace;" title="插入連字符分隔" onclick="bbInsertSetValToken(${idx},'_')">+ _ 分隔</button>
                    <button type="button" class="btn" style="padding:3px 9px; font-size:0.82rem; font-family:Consolas,monospace;" title="插入 Global.ini 參數引用格式" onclick="bbInsertSetValToken(${idx},'*$(INI_KEY)')">+ *$(INI_KEY)</button>
                  </div>
                </div>
                <label style="grid-column:1 / -1; font-weight:800; font-size:0.93rem;">設定數值或組合公式（直接連寫不需 + 號，例 <code class="mono">*(subUID)*(gSSN)</code>）
                  <input id="bbSetValExpr_${idx}" value="${_esc(curExpr)}" placeholder="例 *(ISN) 或 *(MAC1)_*(SKU) 或 IN" oninput="bbSetValLiveInput(${idx},'value_expr',this.value)" class="mono" style="width:100%; margin-top:4px; padding:7px 10px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box; font-size:0.96rem;">
                </label>
              </div>
              <div style="margin-top:8px; padding:7px 10px; border-radius:6px; background:#FFFFFF; border:1px solid #93C5FD; font-size:0.88rem; color:#1E3A8A; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="font-weight:900;">👁️ 即將寫入 Station Send：</span>
                <code id="bbSetValLiveExpr_${idx}" class="mono" style="font-weight:900; color:#0F172A; background:#EFF6FF; padding:2px 8px; border-radius:4px;">:SetVal,"$${_esc(curVn)}","${_esc(curExpr)}"</code>
              </div>
            `, { tinted: true })}
          </div>
        `;
      }

      case 'add_attr':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🔧 動態綁定連線屬性 (:AddAttr)', `
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">目標連線物件 (如 UART)
                  <input value="${_esc(c.target || 'UART')}" oninput="bbUpdateField(${idx},'target',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">屬性欄位 (如 COM / BaudRate)
                  <input value="${_esc(c.attr_key || 'COM')}" oninput="bbUpdateField(${idx},'attr_key',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">屬性值 (例 *(comPort))
                  <input value="${_esc(c.attr_val || '*(comPort)')}" oninput="bbUpdateField(${idx},'attr_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">測項標題 (Title)
                  <input value="${_esc(c.title || 'Bind Dynamic Attribute')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
              </div>
            `)}
          </div>
        `;

      case 'sfis_upload': {
        const preVars = _collectPrecedingVars(idx);
        const rows = (Array.isArray(c.items) && c.items.length) ? c.items : [{ field: 'SN1', var_name: (preVars[0] && preVars[0].name) || 'DUT_FW' }];
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '設定 SFIS 上傳標題與欄位列數', `
              <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:10px;">
                <label style="font-weight:800; font-size:0.93rem; flex:1; min-width:220px;">上傳階段標題 (Title)
                  <input value="${_esc(c.title || 'Update SFIS')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <button type="button" class="bb-sfis-btn blue" style="font-weight:900;" onclick="bbUploadAddRow(${idx})">＋ 新增一列回寫欄位</button>
              </div>
            `)}
            ${_bbStepBox('STEP 2', '📤 打包上傳 SFIS 欄位對照（自動偵測前面積木 $變數）', `
              <div style="display:flex; flex-direction:column; gap:8px;">
                ${rows.map((rw, ri) => {
                  const matched = preVars.some(v => v.name === rw.var_name);
                  return `
                    <div style="display:grid; grid-template-columns:150px 1fr 1fr 34px; gap:7px; align-items:center;">
                      <input value="${_esc(rw.field || 'SN1')}" placeholder="SFIS欄位(如SN1/FW)" oninput="bbUploadUpdateRow(${idx},${ri},'field',this.value)" class="mono" style="padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-weight:800;">
                      <select onchange="if(this.value) bbUploadUpdateRow(${idx},${ri},'var_name',this.value,true)" style="padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-weight:700;">
                        <option value="">-- 從前面積木選變數 --</option>
                        ${preVars.map(v => `<option value="${_esc(v.name)}" ${v.name === rw.var_name ? 'selected' : ''}>*(${_esc(v.name)}) 【${_esc(v.source)}】</option>`).join('')}
                      </select>
                      <input value="${_esc(rw.var_name || '')}" placeholder="或手輸入變數名" oninput="bbUploadUpdateRow(${idx},${ri},'var_name',this.value)" class="mono" style="padding:6px 8px; border:1.5px solid ${matched ? '#10B981' : '#94A3B8'}; border-radius:6px;">
                      <button type="button" style="border:1.5px solid #FCA5A5; background:#FFFFFF; color:#DC2626; font-weight:900; border-radius:6px; height:32px; cursor:pointer;" onclick="bbUploadDelRow(${idx},${ri})" ${rows.length <= 1 ? 'disabled' : ''}>✕</button>
                    </div>
                  `;
                }).join('')}
              </div>
            `, { tinted: true })}
          </div>
        `;
      }

      case 'math_opr': {
        const om = c.opr_mode || 'set_opr_val';
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '選擇運算模式與公式參數', `
              <div style="display:flex; gap:7px; flex-wrap:wrap;">
                ${[
                  ['set_opr_val', '🧮 公式賦值 (:SetOprVal)'],
                  ['conversion', '🔄 進制轉換 (:Utility.ConVersion H2D/D2H)'],
                  ['set_cdti_val', '🔀 條件賦值 (:SetCdtiVal)'],
                  ['math', '➕ 四則運算 (:Utility.MATH)'],
                  ['hex_signed_16', '➖ 16-bit Hex 補數換算 (-65.536)'],
                ].map(([mk, ml]) => `
                  <button type="button" class="bb-opt-pill ${om === mk ? 'active' : ''}" onclick="bbUpdateField(${idx},'opr_mode','${mk}',true)">${ml}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px;">
                <label style="font-weight:800; font-size:0.93rem;">階段標題 (Title)
                  <input value="${_esc(c.title || 'Calculate Variable')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-weight:800; font-size:0.93rem;">輸出變數名稱 (免打 $)
                  <input value="${_esc(c.var_name || 'DUT_DIFF')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${om === 'hex_signed_16' ? `
                  <label style="font-weight:800; font-size:0.93rem;">來源 Hex 變數
                    <input value="${_esc(c.src_expr || '*(ch1pek)')}" oninput="bbUpdateField(${idx},'src_expr',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">首位判斷字元變數
                    <input value="${_esc(c.sign_var || 'ch1First')}" oninput="bbUpdateField(${idx},'sign_var',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">縮放除數 / 負數扣除值
                    <div style="display:flex; gap:5px; margin-top:4px;">
                      <input value="${_esc(c.scale_div || '1000')}" oninput="bbUpdateField(${idx},'scale_div',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                      <input value="${_esc(c.neg_offset || '65.536')}" oninput="bbUpdateField(${idx},'neg_offset',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;">
                    </div>
                  </label>
                ` : om === 'conversion' ? `
                  <label style="font-weight:800; font-size:0.93rem;">轉換模式 (H2D / D2H / Asc2Hex)
                    <input value="${_esc(c.conv_mode || 'H2D')}" oninput="bbUpdateField(${idx},'conv_mode',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">來源變數運算式
                    <input value="${_esc(c.src_expr || '*(rawHex)')}" oninput="bbUpdateField(${idx},'src_expr',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : om === 'set_cdti_val' || om === 'math' ? `
                  <label style="font-weight:800; font-size:0.93rem;">左運算元 (Var1)
                    <input value="${_esc(c.var1 || '*(P1)')}" oninput="bbUpdateField(${idx},'var1',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">運算子 (> / < / == / + / - / * / /)
                    <input value="${_esc(c.op || (om === 'math' ? '+' : '>'))}" oninput="bbUpdateField(${idx},'op',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-weight:800; font-size:0.93rem;">右運算元 (Var2)
                    <input value="${_esc(c.var2 || '0')}" oninput="bbUpdateField(${idx},'var2',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  ${om === 'set_cdti_val' ? `
                    <label style="font-weight:800; font-size:0.93rem;">成立賦值
                      <input value="${_esc(c.true_val ?? '1')}" oninput="bbUpdateField(${idx},'true_val',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                    </label>
                  ` : ''}
                ` : `
                  <label style="font-weight:800; font-size:0.93rem;">運算公式 Expr (例 *(P1)-*(P2) 或 *(P1)/10)
                    <input value="${_esc(c.expr || '*(P1)-*(P2)')}" oninput="bbUpdateField(${idx},'expr',this.value)" class="mono" style="width:100%; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                `}
              </div>
            `)}
            ${_bbStepBox('STEP 2', '掛載 Validation 門檻檢查', `
              <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.93rem; font-weight:800; color:#0F172A; cursor:pointer;">
                <input type="checkbox" ${c.validation_enabled ? 'checked' : ''} onchange="bbUpdateField(${idx},'validation_enabled',this.checked,true)"> 同時掛載 Validation 門檻檢查
              </label>
              ${c.validation_enabled ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <input value="${_esc(c.val_var || c.var_name || 'DUT_DIFF')}" placeholder="檢查變數" oninput="bbUpdateField(${idx},'val_var',this.value)" class="mono" style="width:140px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                  <select onchange="bbUpdateField(${idx},'val_type',this.value,true)" class="mono" style="padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                    <option value="%f" ${c.val_type === '%f' || !c.val_type ? 'selected' : ''}>%f</option>
                    <option value="%d" ${c.val_type === '%d' ? 'selected' : ''}>%d</option>
                    <option value="%s" ${c.val_type === '%s' ? 'selected' : ''}>%s</option>
                  </select>
                  <input value="${_esc(c.dl ?? '-10')}" placeholder="DL" oninput="bbUpdateField(${idx},'dl',this.value)" class="mono" style="width:96px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                  <input value="${_esc(c.ul ?? '10')}" placeholder="UL" oninput="bbUpdateField(${idx},'ul',this.value)" class="mono" style="width:96px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
                </div>
              ` : ''}
            `, { tinted: true })}
          </div>
        `;
      }

      case 'dll_call': {
        const dmode = c.dll_mode || 'utility';
        const uact = c.util_action || 'gen_dt';
        const alAct = c.al_action || 'init';
        const rbAct = c.rb_action || 'init_query';
        const camAct = c.cam_action || 'SFR';
        const isSpecialMode = (dmode === 'autlabs' || dmode === 'robot' || dmode === 'campega');
        const isRareUtil = ['get_yr', 'imei_chk', 'crc16', 'two_float', 'get_devid'].includes(uact);
        const isLegacyImgUtil = (uact === 'show_img' || uact === 'close_msg');
        const primaryUtils = ['cmd', 'get_com', 'gen_dt', 'ex_file', 'cfile', 'kill_pro', 'chk_len', 'fchksum', 'chk_dt'];
        const primaryLabels = {
          cmd: '⚡ 執行外部程式 (.exe / .bat)',
          get_com: '🔌 依 USB 孔自動抓 COM 口',
          gen_dt: '🕒 產生時間戳 (GenDT)',
          ex_file: '📂 檢查檔案存在 (ExFile)',
          cfile: '📁 複製檔案 (CFile)',
          kill_pro: '🔪 結束殘留背景程式 (KillPro)',
          chk_len: '📏 檢查字串長度 (ChkLEN)',
          fchksum: '🔐 MD5 檔案檢查 (fChkSum)',
          chk_dt: '📅 校驗天數檢查 (ChkDT)'
        };
        const activeGuide = DLL_UTILITY_GUIDE[uact] || null;
        const step2Title = dmode === 'utility'
          ? '挑選 Utility 動作、查看使用場合與參數（依實戰高頻排序）'
          : (dmode === 'autlabs'
            ? 'AutLabs 生命週期動作 (*$(AULAB))'
            : (dmode === 'robot'
              ? 'RobotClient 機械手臂握手動作'
              : (dmode === 'campega'
                ? 'CamPEGA / SMCC 光學視覺與擷取'
                : '設定外部 DLL 檔案路徑與呼叫參數（寫入 DUTs 與 Station）')));
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '選擇工具類型（一般測站主要使用「內建工具」或「手動掛載外部 DLL」）', `
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <label class="bb-opt-pill ${dmode === 'utility' ? 'active' : ''}" data-pop-tip="呼叫 Centimani 內建 UtilityLibrary.dll（執行 .exe、抓 COM 口、時間戳、檢檔、MD5、殺程式）">
                  <input type="radio" name="bbDllM_${idx}" ${dmode === 'utility' ? 'checked' : ''} onchange="bbSelectDllMode(${idx},'utility')"> 🧰 內建常用工具 (Utility)
                </label>
                <label class="bb-opt-pill ${dmode === 'custom_dll' ? 'active' : ''}" data-pop-tip="掛載自製或廠商提供的 API\\\\*.dll，支援下方即時預覽寫入格式">
                  <input type="radio" name="bbDllM_${idx}" ${dmode === 'custom_dll' ? 'checked' : ''} onchange="bbSelectDllMode(${idx},'custom_dll')"> 🔌 手動掛載外部 DLL (API\\*.dll)
                </label>
              </div>
              <details ${isSpecialMode ? 'open' : ''} style="margin-top:10px; border:1px dashed #CBD5E1; border-radius:8px; padding:8px 12px; background:#F8FAFC;">
                <summary style="cursor:pointer; font-size:0.9rem; font-weight:800; color:#475569;">🏭 特殊產線／光學站專用外掛（AutLabs ／ Robot 機械手臂 ／ CamPEGA 光學影像）</summary>
                <div style="font-size:0.86rem; color:#64748B; margin:6px 0 8px;">一般人工單站測試無須使用。若僅需在結束時執行 AutLabs 上傳或機械手退料，建議直接使用「🧹 清理 (Phase 97/98/99)」積木勾選即可。</div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <label class="bb-opt-pill ${dmode === 'autlabs' ? 'active' : ''}">
                    <input type="radio" name="bbDllM_${idx}" ${dmode === 'autlabs' ? 'checked' : ''} onchange="bbSelectDllMode(${idx},'autlabs')"> 🏭 AutLabs 產線整合 (AutLabs.dll)
                  </label>
                  <label class="bb-opt-pill ${dmode === 'robot' ? 'active' : ''}">
                    <input type="radio" name="bbDllM_${idx}" ${dmode === 'robot' ? 'checked' : ''} onchange="bbSelectDllMode(${idx},'robot')"> 🦾 Robot 機械手臂 (RobotClient.dll)
                  </label>
                  <label class="bb-opt-pill ${dmode === 'campega' ? 'active' : ''}">
                    <input type="radio" name="bbDllM_${idx}" ${dmode === 'campega' ? 'checked' : ''} onchange="bbSelectDllMode(${idx},'campega')"> 📷 光學影像 (CamPEGA / SMCC)
                  </label>
                </div>
              </details>
            `)}
            ${_bbStepBox('STEP 2', step2Title, dmode === 'utility' ? `
              <div style="display:flex; gap:7px; flex-wrap:wrap;">
                ${primaryUtils.map(ak => {
                  const g = DLL_UTILITY_GUIDE[ak] || {};
                  return `<button type="button" class="bb-opt-pill ${uact === ak ? 'active' : ''}" data-pop-tip="${_esc(g.tip || '')}" style="padding:5px 11px;" onclick="bbSelectDllUtilAction(${idx},'${ak}')">${primaryLabels[ak]}</button>`;
                }).join('')}
              </div>
              ${activeGuide ? `
                <div style="margin-top:10px; background:#FFFFFF; border:1.5px solid #93C5FD; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:5px; font-size:0.89rem; color:#1E293B; line-height:1.5;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span style="font-weight:900; color:#1D4ED8;">📖 目前所選指令說明：${_esc(primaryLabels[uact] || uact)}</span>
                    <button type="button" class="btn" style="padding:3px 10px; font-size:0.84rem;" onclick="bbApplyUtilityExample(${idx},'${uact}')">⚡ 套用此實戰範例並展開預覽</button>
                  </div>
                  <div><b>🎯 功能說明：</b>${_esc(activeGuide.summary)}</div>
                  <div><b>🏭 使用場合：</b>${_esc(activeGuide.whenToUse)}</div>
                  <div><b>📝 Peter 實戰範例：</b><code class="mono" style="background:#F1F5F9; padding:2px 6px; border-radius:4px; color:#0F172A; word-break:break-all;">${_esc(activeGuide.example)}</code></div>
                </div>
              ` : ''}
              ${isLegacyImgUtil ? `
                <div style="margin-top:8px; padding:7px 10px; border-radius:6px; background:#FEF3C7; border:1px solid #FCD34D; font-size:0.86rem; color:#92400E;">
                  💡 提醒：「圖片彈窗 / 關閉彈窗」已統一整合至 <b>💬 提示</b> 積木（圖文更好管理）；此舊腳本仍可正常編輯與匯出，不受影響。
                </div>
              ` : ''}
              <details style="margin-top:8px; border:1px solid #CBD5E1; border-radius:8px; padding:7px 10px; background:#FFFFFF;">
                <summary style="cursor:pointer; font-size:0.88rem; font-weight:800; color:#0F172A;">📚 一次看完 9 個常用 Utility 功能說明、使用場合與範例總覽（點此展開比較）</summary>
                <div style="overflow-x:auto; margin-top:8px;">
                  <table style="width:100%; border-collapse:collapse; font-size:0.84rem; background:#FFFFFF;">
                    <thead>
                      <tr style="background:#1E293B; color:#FFFFFF; text-align:left;">
                        <th style="padding:6px 8px; border:1px solid #334155; white-space:nowrap;">Utility 工具</th>
                        <th style="padding:6px 8px; border:1px solid #334155;">功能說明與使用場合</th>
                        <th style="padding:6px 8px; border:1px solid #334155;">實戰寫法範例</th>
                        <th style="padding:6px 8px; border:1px solid #334155; white-space:nowrap;">選用</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${primaryUtils.map(ak => {
                        const g = DLL_UTILITY_GUIDE[ak];
                        return `
                          <tr style="background:${uact === ak ? '#EFF6FF' : '#FFFFFF'};">
                            <td style="padding:5px 8px; border:1px solid #CBD5E1; font-weight:800; white-space:nowrap;">${_esc(primaryLabels[ak])}</td>
                            <td style="padding:5px 8px; border:1px solid #CBD5E1; color:#334155;"><b>功能：</b>${_esc(g.summary)}<br><b>場合：</b>${_esc(g.whenToUse)}</td>
                            <td class="mono" style="padding:5px 8px; border:1px solid #CBD5E1; color:#0F172A; font-size:0.80rem; word-break:break-all;">${_esc(g.example)}</td>
                            <td style="padding:5px 8px; border:1px solid #CBD5E1; text-align:center; white-space:nowrap;">
                              <button type="button" class="btn" style="padding:3px 8px; font-size:0.82rem;" onclick="bbApplyUtilityExample(${idx},'${ak}')">${uact === ak ? '已選' : '帶入'}</button>
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              </details>
              <details ${isRareUtil ? 'open' : ''} style="margin-top:8px; border:1px dashed #CBD5E1; border-radius:8px; padding:7px 10px; background:#FFFFFF;">
                <summary style="cursor:pointer; font-size:0.88rem; font-weight:800; color:#64748B;">🔧 展開更多進階 Ver1.65 指令（少用：年份 ／ IMEI ／ CRC16 ／ 浮點轉換 ／ 取裝置 ID）</summary>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:7px;">
                  ${['get_yr', 'imei_chk', 'crc16', 'two_float', 'get_devid'].map(ak => {
                    const rareLbl = { get_yr: '📅 GetYR 年份', imei_chk: '🆔 IMEIAPI (v1.65)', crc16: '🔐 sChkSum CRC16', two_float: '🔢 2Float 轉小數', get_devid: '🔍 GetDevID 取裝置 ID' }[ak];
                    const g = DLL_UTILITY_GUIDE[ak] || {};
                    return `<button type="button" class="bb-opt-pill ${uact === ak ? 'active' : ''}" data-pop-tip="${_esc(g.tip || '')}" style="padding:4px 10px;" onclick="bbSelectDllUtilAction(${idx},'${ak}')">${rareLbl}</button>`;
                  }).join('')}
                </div>
              </details>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(195px, 1fr)); gap:9px; padding-top:8px;">
                <label style="font-size:0.93rem; font-weight:800;">階段標題 (Title)
                  <input value="${_esc(c.title || (activeGuide && activeGuide.title) || 'Utility Step')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${uact === 'chk_dt' ? `
                  <label style="font-size:0.93rem; font-weight:800;">專案名稱 <input value="${_esc(c.chk_proj || 'Olympus')}" oninput="bbUpdateField(${idx},'chk_proj',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">PathLoss Key <input value="${_esc(c.chk_key || 'M8_Path')}" oninput="bbUpdateField(${idx},'chk_key',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">容許天數 (DL / UL) <div style="display:flex; gap:5px; margin-top:3px;"><input value="${_esc(c.dl ?? '0')}" oninput="bbUpdateField(${idx},'dl',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;"><input value="${_esc(c.ul ?? '2')}" oninput="bbUpdateField(${idx},'ul',this.value)" class="mono" style="flex:1; min-width:0; padding:6px; border:1.5px solid #94A3B8; border-radius:6px;"></div></label>
                ` : uact === 'ex_file' ? `
                  <label style="font-size:0.93rem; font-weight:800;">檢查檔案路徑 <input value="${_esc(c.src_path || '.\\\\System\\\\fw.hex')}" placeholder="例 .\\System\\fw.hex" oninput="bbUpdateField(${idx},'src_path',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">結果變數 <input value="${_esc(c.var_name || 'rMSG')}" placeholder="例 rMSG" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'get_com' ? `
                  <label style="font-size:0.93rem; font-weight:800;">USB PortID / Token <input value="${_esc(c.port_id || '*$(PortID)')}" oninput="bbUpdateField(${idx},'port_id',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">COM 索引序號 (預設 1) <input value="${_esc(c.com_idx || '1')}" placeholder="預設 1" oninput="bbUpdateField(${idx},'com_idx',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">綁定 UART 別名 <input value="${_esc(c.target_alias || 'LinuxUART')}" oninput="bbUpdateField(${idx},'target_alias',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'cfile' ? `
                  <label style="font-size:0.93rem; font-weight:800;">來源檔案路徑 <input value="${_esc(c.src_path || '.\\\\capture\\\\shot.bmp')}" oninput="bbUpdateField(${idx},'src_path',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">目的儲存路徑 <input value="${_esc(c.dst_path || '.\\\\Record\\\\shot.bmp')}" oninput="bbUpdateField(${idx},'dst_path',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'fchksum' ? `
                  <label style="font-size:0.93rem; font-weight:800;">所在資料夾 <input value="${_esc(c.file_dir || '.\\\\API')}" oninput="bbUpdateField(${idx},'file_dir',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">目標檔名 <input value="${_esc(c.file_name || 'sample.ini')}" oninput="bbUpdateField(${idx},'file_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">預期 MD5 值 <input value="${_esc(c.expect_md5 || '*$(sampleMD5)')}" oninput="bbUpdateField(${idx},'expect_md5',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'show_img' ? `
                  <label style="font-size:0.93rem; font-weight:800;">圖片檔名 <input value="${_esc(c.img_file || 'Loimage.gif')}" oninput="bbUpdateField(${idx},'img_file',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'chk_len' ? `
                  <label style="font-size:0.93rem; font-weight:800;">檢查變數 <input value="${_esc(c.src_expr || '*(rawData)')}" oninput="bbUpdateField(${idx},'src_expr',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">預期字元長度 <input value="${_esc(c.expect_len ?? '70')}" oninput="bbUpdateField(${idx},'expect_len',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'cmd' ? `
                  <label style="font-size:0.93rem; font-weight:800;">執行檔路徑 (.exe / .bat) <input value="${_esc(c.cmd_exe || '{0}\\\\SPT_repeater.exe')}" oninput="bbUpdateField(${idx},'cmd_exe',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">傳入命令參數 <input value="${_esc(c.cmd_args ?? '')}" placeholder="可留空或填參數" oninput="bbUpdateField(${idx},'cmd_args',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">預期回覆 / 錯誤判斷 <input value="${_esc(c.reply ?? '0')}" placeholder="預設 0 或 @no_error" oninput="bbUpdateField(${idx},'reply',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">等待逾時 (ms) <input value="${_esc(c.waiting || '10000')}" placeholder="預設 10000" oninput="bbUpdateField(${idx},'waiting',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'kill_pro' ? `
                  <label style="font-size:0.93rem; font-weight:800;">欲結束程式名稱 (Process) <input value="${_esc(c.proc_name || 'adb.exe')}" placeholder="例 iperf.exe 或 adb.exe" oninput="bbUpdateField(${idx},'proc_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'close_msg' ? `
                  <div style="font-size:0.93rem; color:#475569; align-self:center;">呼叫 <code>:CloseMessage</code> 關閉先前的圖片提示視窗</div>
                ` : uact === 'get_yr' ? `
                  <label style="font-size:0.93rem; font-weight:800;">存進變數 ($) <input value="${_esc(c.var_name || 'currYR')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'imei_chk' ? `
                  <label style="font-size:0.93rem; font-weight:800;">模式 (gIMEI / veyIMEI) <input value="${_esc(c.imei_mode || 'veyIMEI')}" oninput="bbUpdateField(${idx},'imei_mode',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">IMEI 來源變數 <input value="${_esc(c.src_expr || '*(gIMEI)')}" oninput="bbUpdateField(${idx},'src_expr',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'crc16' ? `
                  <label style="font-size:0.93rem; font-weight:800;">校驗類型 <input value="${_esc(c.chk_type || 'CRC16MBHL')}" oninput="bbUpdateField(${idx},'chk_type',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">輸入字串 / 變數 <input value="${_esc(c.src_expr || '*(rawData)')}" oninput="bbUpdateField(${idx},'src_expr',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">存進變數 ($) <input value="${_esc(c.var_name || 'gCRC')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'two_float' ? `
                  <label style="font-size:0.93rem; font-weight:800;">輸入數值/變數 <input value="${_esc(c.src_expr || '*(rawVal)')}" oninput="bbUpdateField(${idx},'src_expr',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">小數位數 <input value="${_esc(c.decimals || '2')}" oninput="bbUpdateField(${idx},'decimals',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">除數 (選填) <input value="${_esc(c.divisor || '1')}" oninput="bbUpdateField(${idx},'divisor',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">存進變數 ($) <input value="${_esc(c.var_name || 'gFloat')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : uact === 'get_devid' ? `
                  <label style="font-size:0.93rem; font-weight:800;">Port Chain <input value="${_esc(c.port_id || '[1-1-4]')}" oninput="bbUpdateField(${idx},'port_id',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">裝置關鍵字 <input value="${_esc(c.child_kw || 'USB')}" oninput="bbUpdateField(${idx},'child_kw',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">存進變數 ($) <input value="${_esc(c.var_name || 'gDevID')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                ` : `
                  <label style="font-size:0.93rem; font-weight:800;">時間格式 <input value="${_esc(c.dt_fmt || 'yyyyMMddhhmmss')}" oninput="bbUpdateField(${idx},'dt_fmt',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                  <label style="font-size:0.93rem; font-weight:800;">存進變數 ($) <input value="${_esc(c.var_name || 'sDATE1')}" oninput="bbUpdateField(${idx},'var_name',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                `}
              </div>
            ` : dmode === 'autlabs' ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                ${[
                  ['init', '🚀 開局 Load ＋ UnitIn'],
                  ['active', '🔵 回報階段狀態 Active'],
                  ['upload', '📤 上傳圖檔 Upload'],
                  ['teardown', '🏁 收尾 Metric2 / UnLoad']
                ].map(([ak, al]) => `
                  <button type="button" class="bb-opt-pill ${alAct === ak ? 'active' : ''}" style="padding:5px 11px;" onclick="bbUpdateField(${idx},'al_action','${ak}',true)">${al}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:9px;">
                <label style="font-size:0.93rem; font-weight:800;">階段標題 (Title)
                  <input value="${_esc(c.title || 'AutLabs Step')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${alAct === 'active' ? `
                  <label style="font-size:0.93rem; font-weight:800;">狀態顯示文字 (Step Label)
                    <input value="${_esc(c.al_label || 'Check Station Status')}" oninput="bbUpdateField(${idx},'al_label',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : alAct === 'upload' ? `
                  <label style="font-size:0.93rem; font-weight:800;">Upload 標籤名
                    <input value="${_esc(c.upload_tag || 'Station Image')}" oninput="bbUpdateField(${idx},'upload_tag',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                  <label style="font-size:0.93rem; font-weight:800;">圖檔路徑
                    <input value="${_esc(c.src_path || '.\\\\Record\\\\*(ISN).bmp')}" oninput="bbUpdateField(${idx},'src_path',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : `<div style="font-size:0.9rem; color:#475569; align-self:center;">自動掛載 <code>API\\AutLabs.dll</code> 與全域開關 <code>*$(AULAB)</code>。</div>`}
              </div>
            ` : dmode === 'robot' ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                ${[
                  ['init_query', '🤖 開局詢問手臂狀態 (FStatusQuery)'],
                  ['unload_pass', '🟢 PASS 通知退料握手'],
                  ['unload_fail', '🔴 FAIL 通知退料握手']
                ].map(([rk, rl]) => `
                  <button type="button" class="bb-opt-pill ${rbAct === rk ? 'active' : ''}" style="padding:5px 11px;" onclick="bbUpdateField(${idx},'rb_action','${rk}',true)">${rl}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:9px;">
                <label style="font-size:0.93rem; font-weight:800;">階段標題 (Title)
                  <input value="${_esc(c.title || 'Robot Handshake')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <div style="font-size:0.9rem; color:#475569; align-self:center;">自動掛載 <code>API\\RobotClient.dll</code> 與 <code>RobotIP_1</code> / <code>FStatusTimeOut</code>。</div>
              </div>
            ` : dmode === 'campega' ? `
              <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
                ${[
                  ['SFR', '🔍 CamPEGA.SFR (%SELF)'],
                  ['SHADING2', '🌤️ CamPEGA.SHADING2 (%SELF)'],
                  ['BLEMISH3', '✨ CamPEGA.BLEMISH3 (%SELF)'],
                  ['Detect', '📏 CamPEGA.Detect 暗線'],
                  ['VERSION', '📋 CamPEGA.VERSION'],
                  ['smcc_cap', '📸 SMCC.SMRCAMCAP 擷取']
                ].map(([ck, cl]) => `
                  <button type="button" class="bb-opt-pill ${camAct === ck ? 'active' : ''}" style="padding:5px 11px;" onclick="bbUpdateField(${idx},'cam_action','${ck}',true)">${cl}</button>
                `).join('')}
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(185px, 1fr)); gap:9px;">
                <label style="font-size:0.93rem; font-weight:800;">階段標題 (Title)
                  <input value="${_esc(c.title || `Optical ${camAct}`)}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                ${camAct !== 'VERSION' ? `
                  <label style="font-size:0.93rem; font-weight:800;">${camAct === 'smcc_cap' ? '輸出影像名' : '影像與參數 (ImgPath / Args)'}
                    <input value="${_esc(c.src_path || (camAct === 'smcc_cap' ? '*(ISN)_H264-*(sDATE1)' : '*(ISN),1,1,.\\\\Record\\\\*(ISN).bmp'))}" oninput="bbUpdateField(${idx},'src_path',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                  </label>
                ` : ''}
              </div>
            ` : `
              <div style="background:#EFF6FF; border:1.5px solid #93C5FD; border-radius:8px; padding:10px 12px; margin-bottom:10px; font-size:0.9rem; color:#1E3A8A; line-height:1.55;">
                <div style="font-weight:900; margin-bottom:4px;">📁 外部 DLL 使用場合與檔案放置位置</div>
                <div><b>1. 檔案放哪：</b>請將自製或廠商提供之 <code class="mono">.dll</code> 放入 <b>Centimani 主程式目錄下的 <code class="mono">API\\</code> 資料夾</b>（例如 <code class="mono">主程式\\API\\Function0712.dll</code>，下方 DLL 檔名填 <code class="mono">Function0712.dll</code>；若放子資料夾可填 <code class="mono">.\\HQA1\\HQADLL-1.dll</code>）。</div>
                <div><b>2. 何時使用：</b>需呼叫廠商專用燒錄／算法／產線外掛 DLL，且不在前面 9 個內建 Utility 內時使用（電源／電錶／治具儀器則放在 <code class="mono">Device\\</code> 資料夾並改用 <b>🧪 儀器</b> 積木）。</div>
                <div><b>3. 運作原理：</b>上面前 3 欄（DLL 檔名／別名／Init Args）會自動寫入 Excel 的 <b>[DUTs] 工作表</b> 建立物件連線；下面 <b>呼叫指令</b> 會寫入 <b>[Station] Send</b> 呼叫該別名的方法（格式 <code class="mono">:別名.函式名稱,"參數"</code>）。</div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:10px; padding:8px 10px; border-radius:8px; background:#FFFFFF; border:1px solid #CBD5E1;">
                <span style="font-size:0.88rem; font-weight:800; color:#334155;">⚡ 實戰範本一鍵帶入：</span>
                <button type="button" class="btn" data-pop-tip="套用 Function0712.dll 實戰外掛呼叫範例並展開即時預覽" style="padding:4px 10px; font-size:0.86rem;" onclick="bbDllApplyExample(${idx},'func_0712')">📋 Function0712 外掛</button>
                <button type="button" class="btn" data-pop-tip="套用 AutLabs.dll 產線狀態回報 (:autLabs.Active)" style="padding:4px 10px; font-size:0.86rem;" onclick="bbDllApplyExample(${idx},'autlabs_active')">📋 AutLabs.Active 回報</button>
                <button type="button" class="btn" data-pop-tip="套用放於 API\\HQA1\\ 子資料夾的自訂 C# DLL 範例" style="padding:4px 10px; font-size:0.86rem;" onclick="bbDllApplyExample(${idx},'custom_csharp')">📋 子資料夾 C# DLL</button>
              </div>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(215px, 1fr)); gap:9px;">
                <label style="font-size:0.93rem; font-weight:800;">階段標題 (寫入 Station Title)
                  <input value="${_esc(c.title || 'Run Custom DLL')}" oninput="bbUpdateField(${idx},'title',this.value)" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">DLL 檔名 (位於主程式 API\\) <input value="${_esc(c.dll_file || 'AutLabs.dll')}" placeholder="例 Function0712.dll" oninput="bbUpdateField(${idx},'dll_file',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                <label style="font-size:0.93rem; font-weight:800;">連線別名 Alias (寫入 DUTs Connection) <input value="${_esc(c.dll_alias || 'autLabs')}" placeholder="例 Function0712" oninput="bbUpdateField(${idx},'dll_alias',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                <label style="font-size:0.93rem; font-weight:800;">初始化參數 Init Args (DUTs 第 3 欄，可留空) <input value="${_esc(c.init_arg || '')}" placeholder="例 COM1,115200 或留空" oninput="bbUpdateField(${idx},'init_arg',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                <label style="grid-column:1 / -1; font-size:0.93rem; font-weight:800;">呼叫指令 (寫入 Station Send — 寬欄顯示避免截斷)
                  <input value="${_esc(c.send_cmd || '')}" placeholder="格式 :別名.函式名稱,&quot;*(ISN)&quot;" oninput="bbUpdateField(${idx},'send_cmd',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;">
                </label>
                <label style="font-size:0.93rem; font-weight:800;">預期回覆 Reply (預設 0) <input value="${_esc(c.reply ?? '0')}" placeholder="預設 0 或 @" oninput="bbUpdateField(${idx},'reply',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                <label style="font-size:0.93rem; font-weight:800;">Ref 擷取變數 (寫入 Station Ref) <input value="${_esc(c.ref || '')}" placeholder="例 $dllRet 或 items" oninput="bbUpdateField(${idx},'ref',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
                <label style="font-size:0.93rem; font-weight:800;">Validation 判斷式 (支援 %SELF) <input value="${_esc(c.validation || '')}" placeholder="例 (items,%SELF,,)" oninput="bbUpdateField(${idx},'validation',this.value)" class="mono" style="width:100%; margin-top:3px; padding:6px 8px; border:1.5px solid #94A3B8; border-radius:6px; box-sizing:border-box;"></label>
              </div>
            `, { tinted: true })}
          </div>
        `;
      }

      case 'teardown':
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '🧹 選擇收尾斷電與通訊清理策略', `
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <label class="bb-opt-pill ${c.teardown_mode !== '97_98_99' ? 'active' : ''}" style="flex:1; min-width:240px; padding:11px 14px;">
                  <input type="radio" name="bbTd_${idx}" ${c.teardown_mode !== '97_98_99' ? 'checked' : ''} onchange="bbUpdateField(${idx},'teardown_mode','97_only',true)">
                  <span>🧹 標準 Phase 97 清理（僅針對實際有安裝的儀器／通訊做安全收尾）</span>
                </label>
                <label class="bb-opt-pill ${c.teardown_mode === '97_98_99' ? 'active' : ''}" style="flex:1; min-width:240px; padding:11px 14px;">
                  <input type="radio" name="bbTd_${idx}" ${c.teardown_mode === '97_98_99' ? 'checked' : ''} onchange="bbUpdateField(${idx},'teardown_mode','97_98_99',true)">
                  <span>🔀 加開 Phase 98 (PASS 綠燈) ＋ Phase 99 (FAIL 紅燈) 雙分流清理</span>
                </label>
              </div>
              <div style="margin-top:8px; padding:8px 11px; background:#F0FDF4; border:1px solid #86EFAC; border-radius:8px; font-size:0.88rem; color:#166534;">
                ✅ 智慧防呆：若前面流程未掛載 <code>POWERSWITCH</code>（如 IPOWER2401）或氣動治具（<code>UARTF</code>）／<code>UART</code>，Phase 97 不會憑空生成未安裝之儀器與斷線指令，改為安全關閉提示訊息（<code>:CloseMessage</code>）。
              </div>
            `)}
            ${_bbStepBox('STEP 2', '硬體額外收尾項目與產線系統整合（AutLabs／機械手臂）', `
              <div style="display:flex; flex-direction:column; gap:10px;">
                <div style="display:flex; gap:16px; flex-wrap:wrap;">
                  <label style="display:inline-flex; align-items:center; gap:7px; font-weight:800; font-size:0.93rem; cursor:pointer;">
                    <input type="checkbox" ${c.include_powerswitch_off ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_powerswitch_off',this.checked,true)">
                    <span>🔌 收尾強制斷開 Power Switch (IPOWER2401 / POWERSWITCH)</span>
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:7px; font-weight:800; font-size:0.93rem; cursor:pointer;">
                    <input type="checkbox" ${c.include_fixture_up ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_fixture_up',this.checked,true)">
                    <span>🤖 收尾強制復位氣動治具並斷線 (UARTF@F / :Disconnect,"UARTF")</span>
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:7px; font-weight:800; font-size:0.93rem; cursor:pointer;">
                    <input type="checkbox" ${c.include_uart_disconnect ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_uart_disconnect',this.checked,true)">
                    <span>🔌 收尾強制斷開 DUT UART (:Disconnect,"UART")</span>
                  </label>
                </div>
                <div style="display:flex; gap:16px; flex-wrap:wrap; padding-top:6px; border-top:1px dashed #CBD5E1;">
                  <label style="display:inline-flex; align-items:center; gap:7px; font-weight:800; font-size:0.93rem; cursor:pointer;">
                    <input type="checkbox" ${c.include_autlabs ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_autlabs',this.checked,true)">
                    <span>🏭 附加 AutLabs 收尾（Phase 97 Metric2/Idle ＋ 98/99 Log/UnitOut/UnLoad）</span>
                  </label>
                  ${c.teardown_mode === '97_98_99' ? `
                    <label style="display:inline-flex; align-items:center; gap:7px; font-weight:800; font-size:0.93rem; cursor:pointer;">
                      <input type="checkbox" ${c.include_robot ? 'checked' : ''} onchange="bbUpdateField(${idx},'include_robot',this.checked,true)">
                      <span>🦾 附加 Robot 機械手臂 PASS/FAIL 退料握手</span>
                    </label>
                  ` : ''}
                </div>
              </div>
            `, { tinted: true })}
          </div>
        `;

      case 'group': {
        const gIdx = BB_STATE.stack.indexOf(item);
        const quickChoices = [
          ['comm_cmd', '💬 加入指令'],
          ['delay', '⏳ 加入等待'],
          ['tbd_stub', '🔖 加入佔位'],
          ['inst', '🧪 加入儀器'],
          ['fixture', '🤖 加入治具'],
          ['var_check', '🔍 加入比對'],
          ['ping', '🌐 加入網路'],
        ];
        return `
          <div class="bb-step-stack">
            ${_bbStepBox('STEP 1', '📦 設定群組共用標題與快速加入子積木', `
              <div style="font-size:0.93rem; color:#475569;">
                您可以直接點擊下方按鈕加入子積木（例如：先下 <b>💬 指令</b> 上電 ➔ 再呼叫 <b>🧪 儀器</b> 量測），設定頁面會自動展開為 <code>#${gIdx + 1}.1</code>、<code>#${gIdx + 1}.2</code> 逐頁設定，產出時共用同一個 <b>Phase</b> 與 <b>Title</b>！
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${quickChoices.map(([k, lbl]) => `
                  <button type="button" class="bb-opt-pill" onclick="bbGroupAddChild(${gIdx}, '${k}'); bbJumpQa(${gIdx}, 0);">${lbl}</button>
                `).join('')}
              </div>
              <label style="font-weight:800; font-size:0.93rem; max-width:360px;">群組共用標題 (Phase Title)
                <input value="${_esc(c.title || '自訂機能群組')}" oninput="bbGroupSetField(${gIdx},'title',this.value)" style="width:100%; display:block; margin-top:4px; padding:6px 9px; border:1.5px solid #94A3B8; border-radius:6px;">
              </label>
            `)}
          </div>
        `;
      }

      default:
        if (item.kind === 'subdev_finalgo') {
          return `
            <div class="bb-step-stack">
              ${_bbStepBox('STEP 1', '🔗 多槽共用治具 FinalGo 同步選項', `
                <label style="display:inline-flex; align-items:center; gap:8px; font-weight:800; font-size:0.93rem; cursor:pointer;">
                  <input type="checkbox" ${c.wrap_uart ? 'checked' : ''} onchange="bbUpdateField(${idx},'wrap_uart',this.checked,true)">
                  <span>完整包覆 :sDev.OpenUart ＋ :sDev.AddAttribute,"CharMode,Hex" ＋ :sDev.CloseUart（Peter 01. FWDL 實戰規範）</span>
                </label>
              `)}
            </div>
          `;
        }
        return `
          <div style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:12px; font-size:0.86rem; color:#334155;">
            <b>${_esc(META_BY_KIND[item.kind]?.popTitle || item.kind)}</b>：此積木將套用官方實戰標準模板生成，無需額外填寫。
          </div>
        `;
    }
  }

  window.bbToggleStripGroups = function () {
    BB_STATE.stripExpandGroups = !BB_STATE.stripExpandGroups;
    bbRender();
  };

  function _renderProgressStrip(activeNavIdx) {
    const nav = _getQaNavList();
    const hasAnyGroup = BB_STATE.stack.some(b => b.kind === 'group' && Array.isArray(b.config && b.config.children) && b.config.children.length > 0);
    const pills = [];
    if (BB_STATE.stripExpandGroups || !hasAnyGroup) {
      nav.forEach((ent, ni) => {
        const it = ent.item;
        const meta = META_BY_KIND[it.kind] || {};
        const isAct = (ni === activeNavIdx);
        const isRed = !!meta.exclusivePage;
        const isChild = (ent.subIdx >= 0);
        pills.push(`
          ${ni > 0 ? '<span class="bb-progress-arrow" aria-hidden="true">➔</span>' : ''}
          <button type="button" onclick="bbJumpQa(${ni}, -1, true)" class="bb-step-pill ${isAct ? 'active' : ''} ${isRed ? 'is-red' : ''}"
            style="${isChild ? 'border-left:3.5px solid #D97706;' : ''}"
            title="${ent.parentGroup ? _esc('所屬群組：' + ((ent.parentGroup.config && ent.parentGroup.config.title) || '群組')) : ''}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; margin-bottom:2px;">
              <span class="mono" style="font-weight:900; font-size:0.90rem; color:${isChild ? '#B45309' : (isAct ? (isRed ? '#991B1B' : '#1E3A8A') : '#475569')};">${_esc(ent.numLabel)}</span>
              ${isAct ? `<span style="font-size:0.93rem; font-weight:900; color:${isRed ? '#DC2626' : '#2563EB'};">● 設定中</span>` : (it.configured ? `<span style="font-size:0.90rem; color:#15803D;">✓</span>` : '')}
            </div>
            <div style="font-weight:800; font-size:0.94rem; color:#0F172A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:flex; align-items:center; gap:5px;">${_bbBlockIconHtml(meta, 18, true)} <span>${_esc(_blockLabelText(meta) || it.kind)}</span></div>
          </button>
        `);
      });
    } else {
      let stepOut = 0;
      BB_STATE.stack.forEach((blk, sIdx) => {
        const grpIdxs = [];
        nav.forEach((e, ni) => { if (e.stackIdx === sIdx) grpIdxs.push(ni); });
        if (!grpIdxs.length) return;
        const firstNi = grpIdxs[0];
        const isGrp = (blk.kind === 'group' && Array.isArray(blk.config && blk.config.children) && blk.config.children.length > 0);
        const arrow = stepOut > 0 ? '<span class="bb-progress-arrow" aria-hidden="true">➔</span>' : '';
        stepOut++;
        if (isGrp) {
          const chs = blk.config.children;
          const activePos = grpIdxs.indexOf(activeNavIdx);
          const isAct = (activePos >= 0);
          const allDone = chs.every(ch => ch && ch.configured);
          const gTitle = String((blk.config && blk.config.title) || '群組').trim();
          pills.push(`
            ${arrow}
            <button type="button" onclick="bbJumpQa(${firstNi}, -1, true)" class="bb-step-pill ${isAct ? 'active' : ''}"
              style="border-left:4px solid #D97706; background:${isAct ? '#DBEAFE' : '#FFFBEB'};"
              title="${_esc('同 Phase 群組：' + gTitle + '（共 ' + chs.length + ' 步，點擊從 #1 開始檢視）')}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; margin-bottom:2px;">
                <span class="mono" style="font-weight:900; font-size:0.90rem; color:#B45309;">#${sIdx + 1} 📦 群組 (${chs.length})</span>
                ${isAct ? `<span style="font-size:0.90rem; font-weight:900; color:#1E40AF;">● ${activePos + 1}/${chs.length}</span>` : (allDone ? `<span style="font-size:0.90rem; color:#15803D;">✓</span>` : '')}
              </div>
              <div style="font-weight:800; font-size:0.94rem; color:#78350F; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${_esc(gTitle)}</div>
            </button>
          `);
        } else {
          const meta = META_BY_KIND[blk.kind] || {};
          const isAct = (firstNi === activeNavIdx);
          const isRed = !!meta.exclusivePage;
          pills.push(`
            ${arrow}
            <button type="button" onclick="bbJumpQa(${firstNi}, -1, true)" class="bb-step-pill ${isAct ? 'active' : ''} ${isRed ? 'is-red' : ''}">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; margin-bottom:2px;">
                <span class="mono" style="font-weight:900; font-size:0.90rem; color:${isAct ? (isRed ? '#991B1B' : '#1E3A8A') : '#475569'};">#${sIdx + 1}</span>
                ${isAct ? `<span style="font-size:0.93rem; font-weight:900; color:${isRed ? '#DC2626' : '#2563EB'};">● 設定中</span>` : (blk.configured ? `<span style="font-size:0.90rem; color:#15803D;">✓</span>` : '')}
              </div>
              <div style="font-weight:800; font-size:0.94rem; color:#0F172A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:flex; align-items:center; gap:5px;">${_bbBlockIconHtml(meta, 18, true)} <span>${_esc(_blockLabelText(meta) || blk.kind)}</span></div>
            </button>
          `);
        }
      });
    }
    return `
      <div class="bb-progress-strip">
        ${pills.join('')}
        ${hasAnyGroup ? `
          <button type="button" onclick="bbToggleStripGroups()" class="bb-opt-pill" style="margin-left:auto; flex-shrink:0; padding:5px 10px; font-size:0.86rem; background:#FFFBEB; border-color:#F59E0B; color:#92400E;"
            title="切換群組在下方進度條是摺疊成 1 顆還是展開顯示每步">
            ${BB_STATE.stripExpandGroups ? '▲ 摺疊群組' : '▼ 展開群組'}
          </button>
        ` : ''}
      </div>
    `;
  }

  function _renderQaView() {
    const nav = _getQaNavList();
    const navIdx = Math.max(0, Math.min(BB_STATE.qaIdx, Math.max(0, nav.length - 1)));
    const entry = nav[navIdx] || { stackIdx: 0, subIdx: -1, numLabel: '#1', item: BB_STATE.stack[0], parentGroup: null };
    const item = entry.item;
    const meta = META_BY_KIND[item.kind] || {};
    const isLast = (navIdx === nav.length - 1);
    const parentGrp = entry.parentGroup;

    const chList = (parentGrp && Array.isArray(parentGrp.config && parentGrp.config.children)) ? parentGrp.config.children : [];

    return `
      <div style="background:#FFFFFF; border:2px solid ${meta.exclusivePage ? '#EF4444' : (parentGrp ? '#D97706' : '#3B82F6')}; border-radius:11px; padding:16px;">
        ${parentGrp ? `
          <div class="bb-substep-bar">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                <span class="mono" style="background:#D97706; color:#FFF; padding:2px 8px; border-radius:999px; font-size:0.86rem; font-weight:900;">📦 同 Phase 群組</span>
                <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.86rem; font-weight:800; color:#78350F;">
                  <span>Title：</span>
                  <input value="${_esc((parentGrp.config && parentGrp.config.title) || '自訂機能群組')}" oninput="bbGroupSetField(${entry.stackIdx},'title',this.value)" style="padding:3px 8px; border:1px solid #F59E0B; border-radius:5px; font-size:0.86rem; font-weight:800; min-width:155px; background:#FFFFFF;">
                </label>
              </div>
              <button type="button" class="bb-red-pill-btn" style="padding:3px 12px; font-size:0.90rem;" onclick="bbAddSamePhaseStep(${navIdx},'${item.kind === 'sfis_rw' ? 'sfis_rw' : 'comm_cmd'}')" title="${item.kind === 'sfis_rw' ? '在這個同 Phase 群組內再接續查詢下一個 SFIS 欄位' : '在這個同 Phase 群組內再接續下一道指令'}">${item.kind === 'sfis_rw' ? '＋ 欄位' : '＋ 指令'}</button>
            </div>
            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
              ${chList.map((ch, ci) => `
                ${ci > 0 ? '<span style="color:#D97706; font-weight:900; font-size:0.88rem;">➔</span>' : ''}
                <button type="button" class="bb-substep-pill ${ci === entry.subIdx ? 'active' : ''}" onclick="bbJumpQa(${entry.stackIdx}, ${ci}, false)">
                  <span class="mono" style="opacity:0.82;">#${ci + 1}</span>
                  <span>${_esc(_getSubStepShortLabel(ch))}</span>
                </button>
              `).join('')}
            </div>
            ${(parentGrp._showAdv || item._showAdv) ? `
              <div class="bb-adv-box" style="width:100%; margin-top:2px; padding:9px 12px;">
                <div style="font-size:0.84rem; color:#4338CA; font-weight:700; width:100%; margin-bottom:2px;">💡 控制這整包群組寫進 Excel 第一列的 <code>Phase</code> 與 <code>Title</code>（預設免改；調整後可直接在下方「即時腳本列預覽」確認）</div>
                <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                  <span class="bb-adv-badge">⚙️ 進階設定</span>
                  <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.86rem; font-weight:800; color:#312E81;" data-pop-tip="決定這整組寫入哪個 Phase 欄位（一般測項=1+ / Phase 0=預檢 / -1=略過 / 97~99=收尾）">
                    <span>群組階段角色 (Phase)：</span>
                    <select onchange="bbGroupSetField(${entry.stackIdx},'phase_role',this.value); bbRender();" style="padding:4px 8px; border:1px solid #6366F1; border-radius:5px; font-size:0.86rem; font-weight:800; background:#FFFFFF;">
                      <option value="normal" ${(!parentGrp.config || !parentGrp.config.phase_role || parentGrp.config.phase_role === 'normal') ? 'selected' : ''}>一般測項 (自動順編 Phase 1+)</option>
                      <option value="0" ${(parentGrp.config && parentGrp.config.phase_role) === '0' ? 'selected' : ''}>Phase 0 (Pretest 不計CT/Fail退重掃)</option>
                      <option value="-1" ${(parentGrp.config && parentGrp.config.phase_role) === '-1' ? 'selected' : ''}>Phase -1 (暫停略過不跑)</option>
                      <option value="97:PWROFF" ${(parentGrp.config && parentGrp.config.phase_role) === '97:PWROFF' ? 'selected' : ''}>Phase 97:PWROFF (收尾前先斷電)</option>
                      <option value="97" ${(parentGrp.config && parentGrp.config.phase_role) === '97' ? 'selected' : ''}>Phase 97 強制收尾</option>
                      <option value="98" ${(parentGrp.config && parentGrp.config.phase_role) === '98' ? 'selected' : ''}>Phase 98 (PASS 綠燈收尾)</option>
                      <option value="99" ${(parentGrp.config && parentGrp.config.phase_role) === '99' ? 'selected' : ''}>Phase 99 (FAIL 紅燈收尾)</option>
                    </select>
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.86rem; font-weight:800; color:#312E81;" data-pop-tip="設定寫入 Excel Title 欄逗號前方的 RunMode（*$(TitleStatus), 可由 Global.ini 動態開關是否執行）">
                    <span>Title 前綴 (RunMode)：</span>
                    <select onchange="bbGroupSetField(${entry.stackIdx},'title_run_mode',this.value); bbRender();" style="padding:4px 8px; border:1px solid #6366F1; border-radius:5px; font-size:0.86rem; font-weight:800; background:#FFFFFF;">
                      <option value="0" ${(!parentGrp.config || !parentGrp.config.title_run_mode || parentGrp.config.title_run_mode === '0') ? 'selected' : ''}>0,</option>
                      <option value="1" ${(parentGrp.config && parentGrp.config.title_run_mode) === '1' ? 'selected' : ''}>1, (AlwaysRun)</option>
                      <option value="2" ${(parentGrp.config && parentGrp.config.title_run_mode) === '2' ? 'selected' : ''}>2, (Skip)</option>
                      <option value="*$(TitleStatus)" ${(parentGrp.config && parentGrp.config.title_run_mode) === '*$(TitleStatus)' ? 'selected' : ''}>*$(TitleStatus),</option>
                      <option value="none" ${(parentGrp.config && parentGrp.config.title_run_mode) === 'none' ? 'selected' : ''}>無前綴</option>
                    </select>
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.86rem; font-weight:800; color:#312E81;" data-pop-tip="設定這整個群組失敗時重試幾次（寫在 Title 最後方，0=不重跑）">
                    <span>Retry (重試)：</span>
                    <input value="${_esc((parentGrp.config && parentGrp.config.retry) || '0')}" oninput="bbGroupSetField(${entry.stackIdx},'retry',this.value)" class="mono" style="width:52px; padding:3px 6px; border:1px solid #6366F1; border-radius:5px; font-size:0.86rem; background:#FFFFFF;">
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:4px; font-size:0.86rem; font-weight:800; color:#312E81; cursor:pointer;" data-pop-tip="勾選後本群組 Phase 欄留空，接續上一個積木同一個 Phase 一起執行">
                    <input type="checkbox" ${parentGrp.config && parentGrp.config.same_phase ? 'checked' : ''} onchange="bbGroupSetField(${entry.stackIdx},'same_phase',this.checked); bbRender();">
                    <span>沿用前一個 Phase (留空不換號)</span>
                  </label>
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
        <div class="bb-qa-title-bar">
          <div style="display:flex; align-items:center; gap:11px; min-width:0;">
            <span class="bb-qa-title-num">${_esc(entry.numLabel)}</span>
            <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
              <span style="font-weight:900; font-size:1.18rem; color:${meta.exclusivePage ? '#991B1B' : '#0F172A'}; line-height:1.25;">${_esc(meta.popTitle || meta.name || item.kind)}</span>
              ${item.kind === 'comm_cmd'
                ? `<span style="font-size:0.95rem; color:#1E40AF; font-weight:700; display:inline-flex; align-items:center; gap:6px;">${_bbBlockIconHtml(meta, 18, true)} ${_esc(_blockLabelText(meta) || item.kind)} · 第 ${navIdx + 1} / ${nav.length} 頁</span>`
                : (meta.popDesc ? `<span style="font-size:0.95rem; color:#1E40AF; font-weight:700;">💡 ${_esc(meta.popDesc)}</span>` : '')}
            </div>
          </div>
          <label class="bb-adv-toggle" data-pop-tip="展開或收合目前積木／同組的進階設定（STEP 3 通訊細項、TestID 錯誤碼與 ExecMode），預設皆關閉，不影響其他獨立積木。" style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; padding:5px 12px; border-radius:999px; border:1.5px solid ${(item._showAdv || (parentGrp && parentGrp._showAdv)) ? '#4F46E5' : '#94A3B8'}; background:${(item._showAdv || (parentGrp && parentGrp._showAdv)) ? '#E0E7FF' : '#FFFFFF'}; font-size:0.96rem; font-weight:900; color:${(item._showAdv || (parentGrp && parentGrp._showAdv)) ? '#312E81' : '#334155'};">
            <input type="checkbox" ${(item._showAdv || (parentGrp && parentGrp._showAdv)) ? 'checked' : ''} onchange="bbToggleItemAdv(${navIdx}, this.checked)" style="cursor:pointer;">
            <span>⚙️ 顯示進階細項設定（僅本積木）</span>
          </label>
        </div>
        <div style="min-height:175px;">
          ${_renderQaBody(item, navIdx)}
          ${_renderUnifiedAdvCard(item, navIdx, !!parentGrp, !!(parentGrp && parentGrp._showAdv))}
          <div id="bbLiveScriptPreviewBox">${_renderLiveScriptPreviewHtml(entry, navIdx)}</div>
          ${item.kind === 'sfis_route' ? '' : `<div id="bbLinkedIniBadgeBox">${_renderLinkedIniBadge(item, navIdx)}</div>`}
          ${_renderPostDelayBar(item, navIdx)}
        </div>

        <!-- 最底部：固定整排彩/灰積木進度條 ＋ 導覽操作列 -->
        <div class="bb-bottom-dock">
          ${_renderProgressStrip(navIdx)}
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn" data-pop-tip="返回左側積木庫與右側流程排列畫面，調整順序或增減積木" style="padding:7px 14px; font-size:0.98rem; font-weight:800;" onclick="bbGoView('stack')">◀ 回積木編排</button>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="mono" style="background:${meta.exclusivePage ? '#FEE2E2' : '#DBEAFE'}; color:${meta.exclusivePage ? '#991B1B' : '#1E3A8A'}; padding:4px 11px; border-radius:999px; font-weight:900; font-size:0.96rem;">第 ${navIdx + 1} / ${nav.length} 頁 (${_esc(entry.numLabel)})</span>
              <span style="font-weight:800; font-size:0.98rem; color:#334155; display:inline-flex; align-items:center; gap:5px;">${_bbBlockIconHtml(meta, 18, true)} ${_esc(_blockLabelText(meta) || item.kind)}</span>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn" data-pop-tip="切換至前一塊積木（首頁時會回到流程編排頁）" style="padding:7px 15px; font-size:0.98rem; font-weight:800;" onclick="bbQaStep(-1)">${navIdx === 0 ? '◀ 回排順序' : '◀ 上一塊'}</button>
              <button type="button" class="btn ${isLast ? 'btn-primary-green' : 'btn-primary-blue'}" data-pop-tip="${isLast ? '檢視所有積木與連動 INI 摘要並匯出 Excel' : '儲存目前積木參數並前往下一塊繼續設定'}" style="padding:7px 20px; font-size:1rem; font-weight:900;" onclick="bbQaStep(1)">${isLast ? '✅ 完成設定，看總覽匯出 ▶' : '下一塊 ▶'}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function _allFlatBlocksInOrder() {
    const out = [];
    BB_STATE.stack.forEach((it) => {
      if (it.kind === 'group') {
        ((it.config && it.config.children) || []).forEach(ch => out.push(ch));
      } else {
        out.push(it);
      }
    });
    return out;
  }

  window.bbExportSetIniParam = function (paramKey, val) {
    const all = _allFlatBlocksInOrder();
    const startBlk = BB_STATE.stack.find(b => b.kind === 'start');
    const routeBlk = all.find(b => b.kind === 'sfis_route');
    if (paramKey === 'debug_mode') {
      if (startBlk) { startBlk.config = startBlk.config || {}; startBlk.config.debug_mode = String(val); }
      if (routeBlk) { routeBlk.config = routeBlk.config || {}; routeBlk.config.debug_mode = String(val); }
    } else if (paramKey === 'sfis_enable') {
      if (startBlk) { startBlk.config = startBlk.config || {}; startBlk.config.sfis_enable = String(val); }
      if (routeBlk) { routeBlk.config = routeBlk.config || {}; routeBlk.config.sfis_mode = (String(val) === '1' ? 'online' : 'offline'); }
    } else if (paramKey === 'DUT_UR1') {
      all.filter(b => b.kind === 'comm_cmd' && String((b.config && b.config.protocol) || 'uart').toLowerCase() === 'uart')
        .forEach(b => { b.config.port = val; b.configured = true; });
    } else if (paramKey === 'DAQ_1') {
      all.filter(b => b.kind === 'inst' && (b.config && (b.config.inst_mode === 'ni6009' || /ni6008/i.test(b.config.inst_name || ''))))
        .forEach(b => { b.config.dev_id = val; b.configured = true; });
    } else if (paramKey === 'PCUART_fixture_1') {
      all.filter(b => b.kind === 'fixture' && b.config && b.config.fixture_type === 'pneumatic')
        .forEach(b => { b.config.com_port = val; b.configured = true; });
    } else if (paramKey === 'DUTIP_1' || paramKey === 'PCIP_1') {
      const fKey = (paramKey === 'DUTIP_1') ? 'dut_ip' : 'pc_ip';
      all.filter(b => b.kind === 'ping' || (b.kind === 'comm_cmd' && ['ssh', 'telnet'].includes(String((b.config && b.config.protocol) || '').toLowerCase())))
        .forEach(b => { b.config[fKey] = val; b.configured = true; });
    }
  };

  function _renderExportIniQuickEditor() {
    const all = _allFlatBlocksInOrder();
    const startCfg = (BB_STATE.stack.find(b => b.kind === 'start') || {}).config || {};
    const routeBlk = all.find(b => b.kind === 'sfis_route');
    const dbgVal = String(startCfg.debug_mode ?? '1');
    const sfEnableVal = routeBlk
      ? (routeBlk.config && routeBlk.config.sfis_mode === 'online' ? '1' : '0')
      : String(startCfg.sfis_enable ?? '0');

    const uartBlk = all.find(b => b.kind === 'comm_cmd' && String((b.config && b.config.protocol) || 'uart').toLowerCase() === 'uart');
    const daqBlk = all.find(b => b.kind === 'inst' && (b.config && (b.config.inst_mode === 'ni6009' || /ni6008/i.test(b.config.inst_name || ''))));
    const fxBlk = all.find(b => b.kind === 'fixture' && b.config && b.config.fixture_type === 'pneumatic');
    const netBlk = all.find(b => b.kind === 'ping' || (b.kind === 'comm_cmd' && ['ssh', 'telnet'].includes(String((b.config && b.config.protocol) || '').toLowerCase())));
    const scriptVars = [];
    all.forEach(b => {
      const bc = b.config || {};
      if (!bc.use_ini_var) return;
      if (b.kind === 'comm_cmd' && bc.extract_mode !== 'reply_only') {
        const vn = bc.var_name || 'DUT_FW';
        scriptVars.push(bc.val_type === '%s' ? `${vn}_SPEC=${bc.expect_min || ''}` : `${vn}_DL/UL=${bc.expect_min || 0}~${bc.expect_max || 0}`);
      } else if (b.kind === 'var_check') {
        const vn = bc.var_name || 'gVal';
        scriptVars.push(bc.check_mode === 'string' ? `${vn}_EXPECT=${bc.expect_str || 'PASS'}` : `${vn}_DL/UL=${bc.dl || 0}~${bc.ul || 100}`);
      }
    });

    return `
      <div class="bb-exp-inner-panel">
        <div style="font-size:0.96rem; font-weight:900; color:#1E293B; border-bottom:1px solid #E2E8F0; padding-bottom:6px;">⚙️ 重點 INI 快速調整（Global.ini / System.ini）</div>
        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end;">
          <label style="display:flex; flex-direction:column; gap:4px; font-size:0.92rem; font-weight:800; color:#334155;">
            <span>DebugMode</span>
            <select onchange="bbExportSetIniParam('debug_mode', this.value)" style="min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; font-weight:700; font-size:0.94rem;">
              <option value="1" ${dbgVal === '1' ? 'selected' : ''}>1 (工程調試)</option>
              <option value="0" ${dbgVal === '0' ? 'selected' : ''}>0 (產線量產)</option>
            </select>
          </label>
          <label style="display:flex; flex-direction:column; gap:4px; font-size:0.92rem; font-weight:800; color:#334155;">
            <span>SFIS_Enable</span>
            <select onchange="bbExportSetIniParam('sfis_enable', this.value)" style="min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; font-weight:700; font-size:0.94rem;">
              <option value="0" ${sfEnableVal === '0' ? 'selected' : ''}>0 (離線免連)</option>
              <option value="1" ${sfEnableVal === '1' ? 'selected' : ''}>1 (產線連線)</option>
            </select>
          </label>
          ${uartBlk ? `
            <label style="display:flex; flex-direction:column; gap:4px; font-size:0.92rem; font-weight:800; color:#334155;">
              <span class="mono">DUT_UR1</span>
              <input value="${_esc((uartBlk.config && uartBlk.config.port) || 'COM4')}" oninput="bbExportSetIniParam('DUT_UR1', this.value)" class="mono" style="width:calc(96px * var(--app-scale, 1)); min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; font-weight:800; box-sizing:border-box;">
            </label>
          ` : ''}
          ${daqBlk ? `
            <label style="display:flex; flex-direction:column; gap:4px; font-size:0.92rem; font-weight:800; color:#334155;">
              <span class="mono">DAQ_1</span>
              <input value="${_esc((daqBlk.config && daqBlk.config.dev_id) || 'Dev1')}" oninput="bbExportSetIniParam('DAQ_1', this.value)" class="mono" style="width:calc(94px * var(--app-scale, 1)); min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; font-weight:800; box-sizing:border-box;">
            </label>
          ` : ''}
          ${fxBlk ? `
            <label style="display:flex; flex-direction:column; gap:4px; font-size:0.92rem; font-weight:800; color:#334155;">
              <span class="mono">PCUART_fixture_1</span>
              <input value="${_esc((fxBlk.config && fxBlk.config.com_port) || 'COM8')}" oninput="bbExportSetIniParam('PCUART_fixture_1', this.value)" class="mono" style="width:calc(98px * var(--app-scale, 1)); min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; font-weight:800; box-sizing:border-box;">
            </label>
          ` : ''}
          ${netBlk ? `
            <label style="display:flex; flex-direction:column; gap:4px; font-size:0.92rem; font-weight:800; color:#334155;">
              <span class="mono">DUTIP_1</span>
              <input value="${_esc((netBlk.config && netBlk.config.dut_ip) || '192.168.11.143')}" oninput="bbExportSetIniParam('DUTIP_1', this.value)" class="mono" style="width:calc(142px * var(--app-scale, 1)); min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; background:#FFFFFF; font-weight:800; box-sizing:border-box;">
            </label>
          ` : ''}
        </div>
        ${scriptVars.length ? `
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; padding-top:4px; border-top:1px dashed #E2E8F0;">
            <span style="font-size:0.88rem; font-weight:800; color:#475569;">[Scripts] 門檻變數：</span>
            ${scriptVars.map(sv => `<span class="mono" style="background:#EFF6FF; border:1px solid #BFDBFE; color:#1E40AF; border-radius:5px; padding:2px 7px; font-size:0.88rem; font-weight:800;">${_esc(sv)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  function _renderExportView() {
    const startCfg = (BB_STATE.stack.find(b => b.kind === 'start') || {}).config || {};
    const isnCfg = (BB_STATE.stack.find(b => b.kind === 'isn') || {}).config || {};
    const projName = startCfg.project || isnCfg.project || 'PEGA_NEW';
    const stName = startCfg.station || isnCfg.station || 'MB';
    const nav = _getQaNavList();
    const totalPages = nav.length;
    const allFlat = _allFlatBlocksInOrder();
    const doneCnt = allFlat.filter(b => b.configured || (META_BY_KIND[b.kind] && META_BY_KIND[b.kind].fixed)).length;
    const pendCnt = allFlat.length - doneCnt;
    const checkSyntax = (BB_STATE.exportOpts.run_syntax_check !== false);
    const hasNi6008Block = allFlat.some(b => {
      if (b.kind !== 'inst') return false;
      const ic = b.config || {};
      return ic.inst_mode === 'ni6009' || /ni6008/i.test(String(ic.inst_name || ''));
    });
    const niDrvWarn = hasNi6008Block && BB_STATE.niDaqmxInstalled === false && !BB_STATE.exportOpts.no_hw_phase_pause;

    const collectedVars = _collectPrecedingVars(BB_STATE.stack.length);
    const hwChips = [];
    if (allFlat.some(b => b.kind === 'comm_cmd' && String((b.config && b.config.protocol) || 'uart').toLowerCase() === 'uart')) {
      const u = allFlat.find(b => b.kind === 'comm_cmd' && String((b.config && b.config.protocol) || 'uart').toLowerCase() === 'uart');
      hwChips.push(`UART (DUT_UR1=${(u && u.config && u.config.port) || 'COM4'})`);
    }
    if (allFlat.some(b => ['sfis_route', 'sfis_rw', 'sfis_upload'].includes(b.kind))) hwChips.push('SFIS WebService');
    allFlat.filter(b => b.kind === 'inst').forEach(b => hwChips.push((b.config && b.config.inst_name) || '儀器'));

    return `
      <div style="background:#FFFFFF; border:2px solid #94A3B8; border-radius:12px; padding:18px; display:flex; flex-direction:column; gap:26px;">
        <!-- Style B2 晴空霧藍頂欄 -->
        <div class="bb-qa-title-bar" style="margin-bottom:0;">
          <div style="display:flex; align-items:center; gap:11px; min-width:0;">
            <span class="bb-qa-title-num" style="font-size:1.25rem;">📦</span>
            <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
              <span style="font-weight:900; font-size:1.18rem; color:#0F172A; line-height:1.25;">總覽確認與產出 Excel 測試包</span>
              <span style="font-size:0.90rem; color:#1E40AF; font-weight:700;">專案 <code class="mono">${_esc(projName)}</code> ｜ 站別 <code class="mono">${_esc(stName)}</code> ｜ 共 ${BB_STATE.stack.length} 塊主積木 (${totalPages} 設定步驟) · 點擊卡片直接跳回修改</span>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="background:#DCFCE7; border:1px solid #86EFAC; color:#166534; padding:4px 10px; border-radius:999px; font-size:0.90rem; font-weight:800;">✓ 已完成 ${doneCnt} 步</span>
            ${pendCnt > 0 ? `<span style="background:#FEF3C7; border:1px solid #F59E0B; color:#92400E; padding:4px 10px; border-radius:999px; font-size:0.90rem; font-weight:800;">⚠ 待確認 ${pendCnt} 步</span>` : ''}
            <button type="button" class="btn" style="padding:5px 13px; font-size:0.94rem; font-weight:800;" onclick="bbGoView('stack')">◀ 回積木拖曳編排</button>
          </div>
        </div>

        <div class="bb-step-stack">
          ${_bbStepBox('STEP 1', '測試流程與積木摘要確認（依實際執行順序）', `
            ${_renderSnakeCardsHtml(true)}
            <div style="margin-top:8px; padding-top:9px; border-top:1px dashed #CBD5E1; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:0.92rem; color:#334155;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <b>已收集變數：</b>
                ${collectedVars.length
                  ? collectedVars.map(v => `<span class="mono" style="background:#EFF6FF; border:1px solid #BFDBFE; color:#1E40AF; padding:2px 8px; border-radius:5px; font-weight:800; font-size:0.88rem;">$${_esc(v.name)}</span>`).join('')
                  : '<span style="color:#64748B;">（無動態變數擷取）</span>'}
              </div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <b>硬體通訊介面：</b>
                ${hwChips.length
                  ? [...new Set(hwChips)].map(h => `<span class="mono" style="background:#F1F5F9; border:1px solid #CBD5E1; color:#334155; padding:2px 8px; border-radius:5px; font-weight:800; font-size:0.88rem;">${_esc(h)}</span>`).join('')
                  : '<span style="color:#64748B;">僅本機邏輯流程</span>'}
              </div>
            </div>
          `, { subtitle: '群組內直接顯示查詢欄位與儲存變數，點擊任一格可跳回編輯' })}

          ${_bbStepBox('STEP 2', '重點 INI 參數與匯出控制確認', `
            <div class="bb-exp-step2-grid">
              ${_renderExportIniQuickEditor()}
              <div class="bb-exp-inner-panel">
                <div style="font-size:0.98rem; font-weight:900; color:#1E293B; border-bottom:1px solid #E2E8F0; padding-bottom:6px;">🎛️ 啟動行為與檢核選項</div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="white-space:nowrap; font-size:0.94rem; font-weight:800; color:#1E293B;">🎯 啟動站別：</span>
                  <select onchange="BB_STATE.exportOpts.station_name_mode=this.value" style="flex:1; min-width:0; min-height:calc(34px * var(--app-scale, 1)); padding:4px 8px; border:1.5px solid #94A3B8; border-radius:6px; font-weight:700; font-size:0.94rem; background:#FFFFFF;">
                    <option value="fixed" ${BB_STATE.exportOpts.station_name_mode !== 'ask' ? 'selected' : ''}>固定單站：開程式直接進入本測試站（寫入 StationName=${_esc(stName)}）</option>
                    <option value="ask" ${BB_STATE.exportOpts.station_name_mode === 'ask' ? 'selected' : ''}>多站切換：開程式先跳站別選單（StationName 留空）</option>
                  </select>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:9px;">
                  <label class="bb-exp-toggle-pill ${BB_STATE.exportOpts.no_hw_phase_pause ? 'is-amber' : ''}" title="勾選後匯出為「無儀器試跑版」：自動把儀器測項改寫為 Phase = -1 並卸載 Mount，Office PC 直接試跑；回產線改回 1,2... 與 Mount 即可。">
                    <input type="checkbox" ${BB_STATE.exportOpts.no_hw_phase_pause ? 'checked' : ''} onchange="BB_STATE.exportOpts.no_hw_phase_pause=this.checked; bbRender();" style="width:16px; height:16px; cursor:pointer; accent-color:#D97706;">
                    <span>⏸️ 無硬體試跑（儀器寫 <code>Phase = -1</code>）</span>
                  </label>
                  <label class="bb-exp-toggle-pill ${checkSyntax ? 'is-green' : ''}" title="預設開啟：產出 Excel 時同步執行 16 欄結構與語法檢查，於下方顯示 Error / Warning 與 INI 寫入明細。">
                    <input type="checkbox" ${checkSyntax ? 'checked' : ''} onchange="BB_STATE.exportOpts.run_syntax_check=this.checked; bbRender();" style="width:16px; height:16px; cursor:pointer; accent-color:#16A34A;">
                    <span>🔍 匯出同步執行語法檢查（預設開啟）</span>
                  </label>
                </div>
              </div>
            </div>
          `, { tinted: true, subtitle: '修改下列選項後，產出時同步寫入 Global.ini 與 System.ini' })}
        </div>

        ${niDrvWarn ? `
          <div style="background:#FEF2F2; border:1.5px solid #F87171; border-radius:9px; padding:10px 13px; color:#991B1B; font-size:0.94rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <b>⚠️ 本機缺 NI-DAQmx 系統驅動（<code>NationalInstruments.DAQmx.dll / nicaiu.dll</code>）：</b>
              目前序列含 <code>NI6008</code>，直接在本機啟動 <code>CentimaniSystem.exe</code> 會在載入 <code>Instrument</code> 工作表時報錯（產線有裝驅動的機台可正常執行）。
            </div>
            <button type="button" class="bb-hmi-btn" style="background:#FFFBEB; border-color:#F59E0B; color:#92400E;" onclick="BB_STATE.exportOpts.no_hw_phase_pause=true; bbRender();">⏸️ 自動切換無硬體試跑 (暫卸載 NI6008)</button>
          </div>
        ` : ''}

        <div class="bb-exp-action-bar">
          <div style="font-size:0.92rem; color:#475569; font-weight:700;">
            📁 輸出內容：<code class="mono">System\\${_esc(projName)}_TestFlow_${_esc(stName)}.xlsx</code>（16 欄母體）＋ <code class="mono">Global.ini</code> ＋ <code class="mono">System.ini</code>（含 Checksum 簽章，匯出後開啟檔案夾與 Excel）
          </div>
          <div style="display:flex; gap:10px; align-items:center; flex-shrink:0;">
            <button type="button" class="btn" style="min-height:calc(42px * var(--app-scale, 1)); padding:8px 16px; font-size:0.96rem; font-weight:800; white-space:nowrap;" onclick="bbJumpQa(${Math.max(0, totalPages - 1)}, -1, true)">◀ 回上一個積木</button>
            <button type="button" class="bb-exp-cta" onclick="bbExportExcel(false)">💾 匯出 script files + INI + Checksum</button>
          </div>
        </div>
      </div>
    `;
  }

  function _renderAuditAndIniHtml(data) {
    const ar = data && data.audit_report;
    const isum = data && data.ini_summary;
    let html = '';
    if (ar && ar.enabled) {
      const eCnt = Number(ar.error_count || 0);
      const wCnt = Number(ar.warning_count || 0);
      const ok = eCnt === 0;
      const errList = Array.isArray(ar.errors) ? ar.errors : [];
      const warnList = Array.isArray(ar.warnings) ? ar.warnings : [];
      html += `
        <div style="margin-top:8px; padding:7px 10px; border-radius:7px; border:1px solid ${ok ? '#86EFAC' : '#FCA5A5'}; background:${ok ? '#F0FDF4' : '#FEF2F2'}; font-size:0.93rem; color:${ok ? '#14532D' : '#991B1B'};">
          <b>🔍 Excel 語法與結構體檢結果：</b>
          ${ok ? `✅ 通過（<code>0 Error</code> · <code>${wCnt} Warning</code>）` : `⚠️ 發現 <code>${eCnt} Error</code> · <code>${wCnt} Warning</code>`}
          ${(errList.length || warnList.length) ? `
            <details style="margin-top:4px;">
              <summary style="cursor:pointer; font-weight:700;">展開檢查明細 (${errList.length + warnList.length} 筆)</summary>
              <ul style="margin:4px 0 0 18px; padding:0;">
                ${errList.map(e => `<li>❌ ${_esc(e.message || e.code || JSON.stringify(e))}</li>`).join('')}
                ${warnList.map(w => `<li>⚠️ ${_esc(w.message || w.code || JSON.stringify(w))}</li>`).join('')}
              </ul>
            </details>
          ` : ''}
        </div>
      `;
    }
    if (isum && (isum.system || isum.settings || isum.scripts)) {
      const mkChips = (obj) => Object.entries(obj || {}).filter(([_k, v]) => String(v || '').trim() !== '').map(([k, v]) => `<span class="mono" style="background:#FFFFFF; border:1px solid #FCD34D; border-radius:4px; padding:1px 6px; font-size:0.93rem;">${_esc(k)}=${_esc(v)}</span>`).join(' ');
      const sysChips = mkChips(isum.system);
      const setChips = mkChips(isum.settings);
      const scrChips = mkChips(isum.scripts);
      html += `
        <div style="margin-top:8px; padding:7px 10px; border-radius:7px; border:1px solid #FDE68A; background:#FFFBEB; font-size:0.93rem; color:#78350F;">
          <b>🔗 本次實際寫入之 INI 設定（有設定者一併通知）：</b>
          ${sysChips ? `<div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; align-items:center;"><b>System.ini：</b>${sysChips}</div>` : ''}
          ${setChips ? `<div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; align-items:center;"><b>Global.ini [Settings]：</b>${setChips}</div>` : ''}
          ${scrChips ? `<div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap; align-items:center;"><b>Global.ini [Scripts]：</b>${scrChips}</div>` : ''}
        </div>
      `;
    }
    const missDrvs = Array.isArray(data && data.missing_drivers) ? data.missing_drivers : [];
    const missDlls = Array.isArray(data && data.missing_dlls) ? data.missing_dlls : [];
    if (missDrvs.length || missDlls.length) {
      html += `
        <div style="margin-top:8px; padding:8px 11px; border-radius:7px; border:1.5px solid #F87171; background:#FEF2F2; font-size:0.93rem; color:#991B1B;">
          <b>⚠️ 本機實機驅動／DLL 相依性提醒：</b>
          <ul style="margin:4px 0 0 18px; padding:0;">
            ${missDrvs.map(d => `<li>${_esc(d)}</li>`).join('')}
            ${missDlls.map(m => `<li>缺少 DLL <code>${_esc(m.dll)}</code>（${_esc(m.inst)}）</li>`).join('')}
          </ul>
        </div>
      `;
    }
    return html;
  }

  window.bbExportExcel = async function (dryRun) {
    bbHidePop();
    const startCfg = (BB_STATE.stack.find(b => b.kind === 'start') || {}).config || {};
    const isnCfg = (BB_STATE.stack.find(b => b.kind === 'isn') || {}).config || {};
    const skuBlk = BB_STATE.stack.find(b => b.kind === 'multi_sku');
    const skuCfg = (skuBlk && skuBlk.config && skuBlk.config.sku_wizard) || (window.STATE && window.STATE.createSkuConfig) || null;
    const isPhasePause = !!BB_STATE.exportOpts.no_hw_phase_pause;
    const projName = (startCfg.project || isnCfg.project || 'PEGA_NEW').trim() || 'PEGA_NEW';
    const stName = (startCfg.station || isnCfg.station || 'MB').trim() || 'MB';
    const dutCnt = Number(startCfg.dut_count || isnCfg.dut_count || 1);
    const body = {
      project_name: projName,
      station_name: stName,
      dut_count: dutCnt,
      dry_run: false,
      no_hw_phase_pause: isPhasePause || !!dryRun,
      run_syntax_check: (BB_STATE.exportOpts.run_syntax_check !== false),
      station_name_mode: BB_STATE.exportOpts.station_name_mode || 'fixed',
      open_folder: true,
      open_excel: true,
      wizard_config: {
        isn_length: Number(isnCfg.isn_len || 3),
        isn_pattern: isnCfg.isn_pattern || '[0-9A-Z]',
      },
      builder_sequence: BB_STATE.stack.map(it => ({ uid: it.uid, kind: it.kind, config: it.config || {} })),
    };
    if (skuCfg && skuCfg.enabled) body.sku_wizard = skuCfg;

    const data = await window.withLoadingTimer(
      (isPhasePause || !!dryRun) ? '正在依積木順序產出「Phase = -1 無硬體試跑版」、執行語法體檢並開啟 Excel' : '正在依積木順序產出 16 欄正式測試包與 INI、執行語法體檢並直接開啟 Excel',
      async () => {
        const res = await fetch('/api/generate_new_standalone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        return await res.json();
      },
      900
    );
    if (!data || data.status !== 'ok') {
      alert('產出失敗：' + ((data && data.message) || ''));
      return;
    }
    const alertBox = document.getElementById('genAlertBox');
    if (alertBox) {
      alertBox.style.display = 'block';
      alertBox.innerHTML = `
        ✅ <strong>測試包產出完成，已直接開啟 Excel</strong>（已自動寫入 Checksum；儲存於程式預設輸出目錄）<br>
        📂 <span class="mono">${_esc(data.output_dir)}</span>
        <button type="button" class="btn" style="padding:2px 8px; font-size:0.93rem; margin-left:6px;" onclick="if(typeof openOutputFolder==='function') openOutputFolder(${JSON.stringify(data.output_dir)})">📂 打開資料夾</button><br>
        📄 <span class="mono">${_esc(data.excel_path)}</span>
        ${data.guide_txt_path ? `<button type="button" class="btn" style="padding:2px 8px; font-size:0.93rem; margin-left:6px;" onclick="if(typeof openGuideTxtFile==='function') openGuideTxtFile(${JSON.stringify(data.guide_txt_path)})">📄 開啟說明 .txt</button>` : ''}<br>
        ${typeof window.formatIsnHtml === 'function' ? window.formatIsnHtml(data.isn_info) : ''}
        ${_renderAuditAndIniHtml(data)}
      `;
    }
  };

  window.bbRender = function () {
    bbHidePop();
    _ensureStylesAndPop();
    const topBackBtn = document.getElementById('btnGenModeHubBack');
    const bbTopHost = document.getElementById('bbTopActionHost');
    if (topBackBtn && (typeof GEN_SUB_MODE === 'undefined' || GEN_SUB_MODE === 'create')) {
      if (BB_STATE.view === 'qa' || BB_STATE.view === 'export') {
        topBackBtn.style.display = 'inline-flex';
        topBackBtn.textContent = '◀ 回到積木調整';
        topBackBtn.onclick = () => bbGoView('stack');
      } else {
        topBackBtn.style.display = 'inline-flex';
        topBackBtn.textContent = '⬅ 返回模式選擇';
        topBackBtn.onclick = () => { if (typeof switchGenSubMode === 'function') switchGenSubMode('hub'); };
      }
    }
    if (bbTopHost && (typeof GEN_SUB_MODE === 'undefined' || GEN_SUB_MODE === 'create')) {
      if (BB_STATE.view === 'stack' && !BB_STATE.fullscreen) {
        bbTopHost.style.display = 'flex';
        bbTopHost.innerHTML = _buildTopActionButtonsHtml();
      } else {
        bbTopHost.style.display = 'none';
        bbTopHost.innerHTML = '';
      }
    }
    const host = document.getElementById('createBlockBuilderRoot');
    if (!host) return;
    host.classList.toggle('bb-fullscreen-shell', !!BB_STATE.fullscreen);
    if (BB_STATE.view === 'qa') {
      host.innerHTML = _renderQaView();
      const nav = _getQaNavList();
      const navIdx = Math.max(0, Math.min(BB_STATE.qaIdx, Math.max(0, nav.length - 1)));
      const curItem = (nav[navIdx] && nav[navIdx].item) || null;
      if (curItem && curItem.kind === 'multi_sku') {
        const inlineHost = document.getElementById(`bbInlineSkuMount_${navIdx}`);
        if (inlineHost && typeof window.tswMountInline === 'function') {
          const secs = BB_STATE.stack
            .filter(b => !['start', 'end', 'isn', 'sfis_route', 'multi_sku', 'teardown', 'sfis_upload'].includes(b.kind))
            .map(b => ({
              section_title: (b.config && (b.config.title || b.config.title_name)) || (META_BY_KIND[b.kind] && META_BY_KIND[b.kind].shortName) || b.kind,
              badge: b.kind === 'group' ? '群組Phase' : '目前積木'
            }));
          window.tswMountInline(inlineHost, curItem.config && curItem.config.sku_wizard, secs, function (updatedSku) {
            curItem.config = curItem.config || {};
            curItem.config.sku_wizard = updatedSku;
            curItem.configured = true;
            window.STATE = window.STATE || {};
            window.STATE.createSkuConfig = updatedSku;
          });
        }
      }
    } else if (BB_STATE.view === 'export') {
      host.innerHTML = _renderExportView();
    } else {
      host.innerHTML = _renderStackView();
    }
    if (typeof window._syncAppFooterBar === 'function') window._syncAppFooterBar();
  };

  window.bbInsertImportedMtpBlocks = function (importedBlocks, sheetLabel) {
    if (!Array.isArray(importedBlocks) || !importedBlocks.length) return;
    let insertPos = BB_STATE.stack.findIndex(b => b.kind === 'teardown' || b.kind === 'end' || b.kind === 'sfis_upload');
    if (insertPos < 0) insertPos = BB_STATE.stack.length;
    const newItems = importedBlocks.map(b => ({
      uid: _newUid(),
      kind: b.kind || 'var_check',
      configured: b.configured !== false,
      config: Object.assign(_defaultConfigForKind(b.kind || 'var_check'), b.config || {})
    }));
    BB_STATE.stack.splice(insertPos, 0, ...newItems);
    BB_STATE.view = 'stack';
    BB_STATE.autoSortMsg = `✅ 已從 MTP 分頁「${sheetLabel || ''}」匯入 ${newItems.length} 顆測項積木至流程（可繼續拖曳調整或點選設定儀器）。`;
    if (typeof switchGenSubMode === 'function' && window.GEN_SUB_MODE !== 'create') {
      switchGenSubMode('create');
      return;
    }
    bbRender();
  };

  window.bbRefreshPromptImgPreview = function (idx, val) {
    const img = document.getElementById('bbPromptImgPreview_' + idx);
    const nm = String(val || '').trim();
    if (img && nm) {
      img.src = '/api/prompt_image?name=' + encodeURIComponent(nm) + '&t=' + Date.now();
    }
  };

  window.bbUploadPromptImage = function (idx, fileInput) {
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function () {
      try {
        const res = await fetch('/api/upload_prompt_image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, data_b64: String(reader.result || '') })
        });
        const data = await res.json();
        if (!res.ok || data.status !== 'ok') {
          alert('圖片匯入失敗：' + ((data && data.message) || '未知錯誤'));
          return;
        }
        const cleanName = data.filename || file.name;
        if (!Array.isArray(BB_STATE.promptImages)) BB_STATE.promptImages = [];
        if (!BB_STATE.promptImages.some(x => x.toLowerCase() === cleanName.toLowerCase())) {
          BB_STATE.promptImages.unshift(cleanName);
        }
        bbUpdateField(idx, 'img_file', cleanName, true);
      } catch (e) {
        alert('圖片上傳失敗：' + e.message);
      } finally {
        if (fileInput) fileInput.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  window.initCreateBlockBuilder = function () {
    _syncCompatInputsFromIsnBlock();
    bbRender();
  };
})();
