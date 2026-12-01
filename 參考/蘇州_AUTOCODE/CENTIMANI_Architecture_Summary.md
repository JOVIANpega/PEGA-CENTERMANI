# CENTIMANI 架构总结 (Architecture Summary)

> **版本**: 综合更新版 (基于 Ver1.65 20230104 + Script User Guide 20230104 + INI Setting 20210506 v2 + dbaccess2_iPLAS v2.0 + Lory/Arlo 实例)
> **生成时间**: 2026-08-12
> **用途**: 供未来 Excel 脚本编写快速参考，无需重新阅读源文件
> **源文件位置**: `E:\opencode\Centimani_Package\`
> **变更摘要**: 在 Ver1.6 综合版基础上，整合 Ver1.65 仪器参数 (新增 DAQ970A、DevUart、大量 UtilityLibrary 新 API)、INI 配置 v2 (新增 SetScanFocus/CreateReport/YRsetting/CSVReport/Python section)、iPLAS v2.0 完整参数清单 (新增 ConvertErrorCode/ShowDialog/Python)。

---

## 0. 目录 (Table of Contents)

1. [目录结构与文件说明](#1-目录结构与文件说明)
2. [Centimani 平台概览](#2-centimani-平台概览)
3. [配置文件 System.ini / Global.ini](#3-配置文件-systemini--globalini)
4. [变量语法 (CRITICAL)](#4-变量语法-critical)
5. [TestFlow.xlsx 7种 Sheet 结构](#5-testflowxlsx-7种-sheet-结构)
6. [Station Sheet 列定义](#6-station-sheet-列定义)
7. [Marco Sheet 列定义](#7-marco-sheet-列定义)
8. [Phase / RunMode / ExecMode 枚举](#8-phase--runmode--execmode-枚举)
9. [Send 列命令语法](#9-send-列命令语法)
10. [Centimani 内建 Command](#10-centimani-内建-command)
11. [Ref 辅助 Function](#11-ref-辅助-function)
12. [Validation 格式](#12-validation-格式)
13. [Instrument 库 API 总览 (Ver1.65)](#13-instrument-库-api-总览-ver165)
14. [UtilityLibrary 工具 API (Ver1.65 完整)](#14-utilitylibrary-工具-api-ver165-完整)
15. [EditorScriptTool 工作流](#15-editorscripttool-工作流)
16. [Log / Report / 上传](#16-log--report--上传)
17. [Lory MB_TEST 实例模式](#17-lory-mb_test-实例模式)
18. [Arlo IPL 实例模式](#18-arlo-ipl-实例模式)
19. [iPLAS 完整参数清单 (dbaccess2 v2.0)](#19-iplas-完整参数清单-dbaccess2-v20)
20. [CSVReport 配置 (Ring 专用)](#20-csvreport-配置-ring-专用)
21. [编写 Excel 脚本 Checklist](#21-编写-excel-脚本-checklist)
22. [附录: 常用速查](#22-附录-常用速查)
23. [已知问题与陷阱 (Known Issues & Gotchas)](#23-已知问题与陷阱-known-issues--gotchas)
24. [测试方案实例 (Test Recipe Templates)](#24-测试方案实例-test-recipe-templates)
25. [TrustSystem 调用架构 (RST.dll Pattern)](#25-trustsystem-调用架构-rstdll-pattern)
26. [Python 工具集成模式](#26-python-工具集成模式)
27. [外部工具 vs 内置函数选择指南](#27-外部工具-vs-内置函数选择指南)
28. [TestID / Description 语义匹配补完 (TestFlow 从总表补完)](#28-testid--description-语义匹配补完-testflow-从总表补完)

---

## 1. 目录结构与文件说明

```
E:\opencode\Centimani_Package\
├── CENTIMANI_Architecture_Summary.md                          (★ 本架构总结)
├── 1. study/                                                  (★ 规范参考 + 历史版本)
│   ├── Centimani - How to edit scripts (20210217).pptx        (★ 新版教学 2021)
│   ├── Centimani - How to edit scripts v1.4(20180427).pptx    (历史 v1.4, 2018)
│   ├── Centimani INI file setting(20210506) 2.xlsx            (★ INI 配置 v2 - 增补 SetScanFocus/CreateReport/YRsetting/CSVReport/Python)
│   ├── Centimani INI file setting(20210506).xlsx              (INI 配置 v1 - 基础版)
│   ├── Centimani instrument parameter -Ver1.34 (20190613).xlsx (历史 v1.34, 2019)
│   ├── Centimani instrument parameter -Ver1.65 (20230104).xlsx (★ 仪器参数权威 v1.65)
│   ├── Centimani Platform draft - 20190410.pptx               (平台 draft, 2019)
│   ├── Centimani Script User Guide V3.xlsx                    (脚本指南 V3)
│   ├── Centimani Script User Guide(202230104).xlsx            (★ 脚本指南 20230104)
│   ├── Centimani System_User's Guide v1.4.docx                 (系统指南 v1.4)
│   ├── dbaccess2_iPLAS_Argument_List_v2.0.xlsx                (★ 全新: iPLAS 参数清单 v2.0)
│   └── Platform_Training_20230104.7z                          (★ 全新: 平台训练包 v1.65, 含以上 x4 + pptx)
├── 2. Updated/                                                (规范参考版本 2021)
│   ├── Centimani INI file setting(20210506).xlsx              (INI 配置基础版)
│   ├── Centimani instrument parameter -Ver1.6 (20211203).xlsx (Instrument v1.6 旧版)
│   └── Centimani Script User Guide(20210217).xlsx             (脚本编写 v20210217)
└── 3. System/                                                 (真实运行配置 - Arlo IPL 实例)
    ├── Arlo_ParakeetTestFlow-Rework-1162021.xlsx               (Arlo 项目示例)
    ├── Global.ini                                             (含 SSH 凭据/IP/DEVID_1..8/download_cmd/md5_ota)
    └── System.ini                                             (含 NewFormatScriptFile/TestItemCodeFile/StationList=IPL/iPLAS_Enable=1)
```

> **注**: `~$xxx` 文件为 Office 锁定文件, 忽略即可。
> **优先级**: `1. study/Ver1.65 (20230104)` > `2. Updated/Ver1.6 (20211203)` > `1. study/历史版本`；`3. System/` 下的 .ini 为实时运行配置。


### 1.1 TestFlow 版本備份原則 (★ 强制)

| 規則 | 說明 |
|---|---|
| **System/ 只保留 1 個當前 TestFlow** | 任何時刻 System/ 內只能有 1 個 xlsx 脚本（+ .ini 配置） |
| **編輯前備份** | 修改前將現行檔複製為 `原檔名_N.xlsx`（N = 当前版本號 +1），移入 `backup/` |
| **version 號遞增** | 檔名末尾 `_N` 為純數字遞增（`_1`, `_2`, `_3`...），不用 hash、不用日期代替 |
| **backup/ 累積所有歷史** | 所有舊版 `.xlsx` 都保留在 `backup/`，不刪除 |
| **適用範圍** | 所有 14 站，無例外 |

**範例流程**：
```
System/TestFlow-20261114_Ziris_RGB_B_EV2_1.xlsx  (當前 v1)
  ↓ 要修改
backup/TestFlow-20261114_Ziris_RGB_B_EV2_1.xlsx  (備份 v1)
System/TestFlow-20261115_Ziris_RGB_B_EV2_2.xlsx  (新 v2)
```

---

## 2. Centimani 平台概览

**Centimani** = Pegatron CVP RD3-SW2 开发的多 DUT 并行测试执行平台。

**核心组件**:
- Protocol Center (协议中心)
- Resource Manager (资源管理器)
- Device Pool (设备池)
- SFIS Service (产线信息系统)
- Report Creator (报告生成器)

**支持协议**: Telnet / UDP / RS232 / SCPI / VISA / Socket / SSH / HTTP / DLL / APP

**运行环境**:
- .NET Framework 4.0
- Windows 7+
- 多 DUT 并行 (最多 4-8 DUT 通过 Switch 共享仪器)

---

## 3. 配置文件 System.ini / Global.ini

### 3.1 System.ini

位于 `3. System/` 目录, 控制 Centimani 系统级行为。

**主要 Section**:

#### [System]
| Key | 说明 |
|---|---|
| LargeWindow | 系統視窗大小 (0=Default; 1=1608x890) |
| DUTFlowDirection | 視窗上 DUT 的排序方向 (0=左到右 Default; 1=右到左) |
| RetryCount | 默认重试次数 (=3) |
| DeviceSemaphore | 设备信号量 (1=Enable Semaphore) |
| DebugMode | 调试模式 (配合 DebugLaunch.exe) |
| IndividualScanBarCode | 是否独立扫描条码 (1=Enable) |
| **NewFormatScriptFile** | ★ 指向 *TestFlow.xlsx 主脚本 (EditorScriptTool 自动生成) |
| **TestItemCodeFile** | ★ Test Item Code xlsx 路径 (TestID 错误码映射) |
| StationList | 工站列表 (EditorScriptTool 自动生成, 如 IPL/SFR) |
| StationName | 工站名称 (可清空以利下次开选单) |
| SendWithout\n | 发送是否带 \n (1=不自動加入, Default) |
| LoopRunning | 循环运行 (0=Disable 壓測功能) |
| RobotMode | 机器人模式 (0=Default) |
| DontLogRef | 不记录 Ref (1=Default) |
| DontConvertErrorCode | 不转换错误码 (0=轉換 for PTSN) |
| **SetScanFocus** | ★ 新增: 扫描后焦点跳到下一个 DUT (1=ON, 0=OFF default) - 多 DUT 用 |
| **CreateReport** | ★ 新增: 自动生成 item value excel 到 log folder (1=ON) |

#### [IpFinder]
| Key | 说明 |
|---|---|
| IpFinder_Enable | 启用 Find IP function (=0 預設關閉) |
| IpFinder_LocalIP | PC 端對應 IP address |
| IpFinder_Segment | 對應 IP subAddress (如 192.168.1) |
| IpFinder_LastNoStart | search 起始 IP |
| IpFinder_LastNoEnd | search 中止 IP |
| IpFinder_SaveDebugLog | 保存调试日志 |

#### [SFIS] (产线信息系统)
| Key | 说明 |
|---|---|
| SFIS_Enable | 启用 SFIS (1=上傳, 0=不上傳) |
| SFIS_AutoLogin | 自动登录 (timeout 时) |
| SFIS_WebLink | Web 链接 (格式: URL, Mode(0/1/2), ErrorMapping.el); Mode 2=Save GPRS data only failed items |
| SFIS_TSP | 格式: Project, repairCount, SaveLinkDataOnFailed(TRUE/FALSE); TRUE=Failed 也存 LinkData |
| SFIS_OPID_LENGTH | OPID 长度 (=9) |
| SFIS_OPID_PATTERN | OPID 正则 (可空白) |
| SFIS_CheckRouteType | 路线检查类型 (格式: Type, x; x=SaveResultStatus 預設空白) |
| SFIS_RepairEnable / Type / Reason / Duty / NGRP | 修复相关; Duty 格式可扩展: `7C0,E00PI000003,TBE,PIRFalseTrigger` (后段排除无法 autoRepair 项) |
| SFIS_SkipSaveResultOnFail | 失败时跳过保存 (1=不存) |
| SFIS_GetDateISN | 获取 ISN 日期 (需填可正常 GetVersion ISN, 空白=不執行) |
| SFIS_ResultFile | 结果文件 (本机路径, 用于 Debug SFIS save data) |
| SFIS_SaveGPRS | 保存 GPRS (1=Enable) |
| SFIS_SaveError | 整合 sfErrorCode+ErrorItem+ErrorDesc 為一字串 (0=Pega Default, 1=PTSN) |
| **SFIS_SyncTime** | ★ 新增: 与 SFIS 同步日期 (0=none sync Default) |
| **SFIS_skipShowGetNull** | ★ 新增: GetVersion return null 时是否显示 Dialog (0=固定顯示 Default, 1=不顯示) |
| **SFIS_LoginID** | ★ 新增: Robot mode autologin ID (空白=開啟 login keyin) |
| **SFIS_LinkiPLAS** | ★ 新增: iPLAS 与 SFIS 绑定 (1=绑SFIS Enable/Disable, 0=iPLAS 每次上傳) |
| **SFIS_BreakGoName** | ★ 新增: BreakGo 名称 (空白=无) |

#### [iPLAS]
| Key | 说明 |
|---|---|
| iPLAS_Enable | 启用 iPLAS (1=開啟上傳) |
| iPLAS_DebugMsg | 调试信息 (1=開啟, 需 DebugMode=1 才生效) |
| iPLAS_ProjectName | 项目名 (空白=使用 MiniCloud_ProjectName) |
| iPLAS_ScanDirectories | 扫描目录 (=Log;Report;Record; 空白=全目錄, NOT_EXIST=不上傳) |
| iPLAS_UploadPassLog / FailLog | 上传通过/失败日志 (1=Enable) |
| iPLAS_UploadValidInSeconds | 上传有效秒数 (=600, 10分钟内; 0/空白=當天) |
| iPLAS_UploadFileTypes | 上传文件类型 (=log;ini;ct; 空白=全部) |
| iPLAS_UploadDebugFile | 上传调试文件 (1=開啟, 独立于 DebugMode) |
| iPLAS_UploadMatchISN | 上传匹配 ISN (1=檔名必須含 ISN) |
| iPLAS_EncryptedZip | 加密 ZIP (0=不加密 Default; 1=加密, 密碼 "Barrel#666666") |
| iPLAS_SkipErrorCode | 跳过错误码 (=BSFO14;OTCH013; 多个用 `;` 隔) |
| iPLAS_Site | 站点; **扩展取值**: PSZ(默认) / CNS / PTB / PTSN / XD |
| **iPLAS_ConvertErrorCode** | ★ 新增 (v1.5+): ErrorCode 轉換功能 (0=關閉, 1=開啟, 將 Report 的 Internal ErrorCode 轉成 SFIS ErrorCode) |
| **iPLAS_ShowDialog** | ★ 新增: 以 MessageBox 提示 VC++ Redistributable 检查及 Ping 结果 (0=Console 输出 Default, 1=視窗) |
| **iPLAS_ProjectName 覆盖规则** | 有值=优先使用; 空白=使用 MiniCloud_ProjectName |

#### [FTP]
| Key | 说明 |
|---|---|
| FTP_Enable | 启用 FTP log 上传 (0=Disable) |
| FTP_Host | FTP Server IP |
| FTP_Folder | FTP 默认目录 |
| **FTP_ID** | ★ 新增: FTP 登录 ID (空白=default PT server) |
| **FTP_PW** | ★ 新增: FTP 登录密码 (空白=default PT server) |

#### [MiniCloud]
| Key | 说明 |
|---|---|
| MiniCloud_Enable | 启用 MiniCloud (0=Disable) |
| MiniCloud_Host | MiniCloud Server IP |
| MiniCloud_ProjectName | 项目名 (iPLAS_ProjectName 空白时用此) |
| MiniCloud_ModelName | 模型名 (对应 MiniCloud 上的 Model Name) |
| MiniCloud_LogPath | Log 路径 |
| MiniCloud_iPLAS | 启用 iPLAS 集成 (=1) |
| MiniCloud_iPLASLogPath | iPLAS Log 路径 |
| MiniCloud_DebugMode | 调试模式 (0=Disable) |
| **MiniCloud_iPLASProjectName** | ★ 新增: iPLAS 专用 Project Name |
| **MiniCloud_BreakGo** | ★ 新增: BreakGo 模式 (0=Disable) |

#### [YRsetting] (★ 新增 section, Yield Rate 配置)
| Key | 说明 |
|---|---|
| Auto_Clear | 自动清除 YR record (1=Enable) |
| Diff_Hrs | 清除周期 (小时, =48) |
| YR_Limit | YR 阈值 (浮点, =0.9) |
| YR_FileN | YR record 文件名 (=YR.st) |

#### [CSVReport] (★ 新增 section, Ring 专用 CSV 报告)
| Key | 说明 |
|---|---|
| CSVReport_Enable | 启用 CSV Report (1=Enable) |
| CSVReport_LogFile | 报告保存文件名 |
| CSVReport_WhiteList | 白名单 (空白=全部) |
| CSVReport_ContactInfo | 联系人 Email |
| CSVReport_ToHex | 需转 Hex 的 item 列表 (分号隔, 如 `ItemA;ItemB;ItemC`; 同名 item 的字串会被拼接) |

#### [Python] (★ 新增 section, dbaccess2 v1.8+ 内嵌 Python)
| Key | 说明 |
|---|---|
| Python_Enable | 启用 Python (0=Disable Default; 1=檢查本機 Python 資料夾, 不存在则从 xdata 下载解压) |
| Python_Remove | 移除 Python 套件 (0=Disable; 1=強制刪除本機 Python 資料夾, 即使 Enable=1 也刪除) |

#### [Checksum] (自动生成)
- 格式: `filename=SHA256hash`
- 由 EditorScriptTool 在签名时自动写入
- 用于验证 TestItemCode + TestFlow + Instruments.xml + Switches.xml 完整性

### 3.2 Global.ini

变量仓库, 被脚本通过 `*$(VarName)` 引用。

**Section 划分**:
- `[Settings]` — 供 DUTs / Instrument / Switch sheet 引用 (`*$(var)`)
- `[Scripts]` — 供 station sheet 引用 (`*$(var)`)

**当前实例 (3. System/Global.ini)**:
```ini
[Settings]
SSHCmd=-ssh -no-antispoof -pw jvVWltzV3XrG1EHuPHQfd7F5p8s3HWtj
SSH_PATH=.\ssh\
SN_len=13
LOAD_1=True
LOAD_2=false
LOAD_3=false
LOAD_4=false
DUTIP_1=192.168.1.100
APPCIP_1=192.168.1.99
DEVID_1=330705
DEVID_2=631404
DEVID_3=517863
DEVID_4=517864
DEVID_5=777777
DEVID_6=777777
DEVID_7=777777
DEVID_8=777777

[Scripts]
MONGOOSE_PATH=.\Tftpds\mongoose.exe
download_cmd=http://192.168.1.99:8000/tftproot/Manufacture_v0135/AVD1001_OTA
md5_ota=b10e15ac422deeffcdf1e147cd693ad8
WIFI_SSID=dd-wrt-2.png
```

**常见变量**:
| 变量 | 用途 |
|---|---|
| LOAD_1..LOAD_8 | DUT 启用开关 (true/false) |
| DUTIP_n | DUT IP 地址 |
| APPCIP_n / PCIP_n | APC/PC IP |
| DEVID_1..8 | 设备 ID |
| PCUART_n | PC UART 端口 |
| GPIB2005 | GPIB 地址 |
| LED_AZ | LED 分析仪 |
| DAQ_n | DAQ 设备 |
| MONGOOSE_PATH | Mongoose 路径 |
| download_cmd | 下载命令 (如 wget 选项) |
| md5_ota | OTA 文件 MD5 校验值 |
| WIFI_SSID | WiFi SSID |
| Fixture | 治具相关 |
| DCpwr | DC 电源 |
| DUT_COM | DUT COM 口 |
| FX_UR | Fixture UART |
| PEGA_SN | Pegatron SN |
| MfgFW | 制造固件版本 |
| Diag_VER | 诊断版本 |
| ALS_L / ALS_H | ALS 上下限 |
| SSHCmd / SSH_PATH | SSH 凭据与路径 |

---

## 4. 变量语法 (CRITICAL)

| 语法 | 含义 | 示例 |
|---|---|---|
| `*$(VarName)` | 读取 Global.ini 值 (Settings→DUT/Instr/Switch sheet 用; Scripts→station sheet 用) | `*$(DCpwr)`, `*$(MfgFW)` |
| `*(VarName)` | 读取脚本存储的变量值 (本地或全局) | `*(ISN)`, `*(bootCurr)` |
| `VarName` (无 $) | 本地变量, 仅在同一 Title block 内持久 | `bootCurr` |
| `$VarName` | 全局变量, 跨 Title block 持久 | `$MAC`, `$sf69MO` |
| `{0},{1}...` | Station Sheet 参数 (来自 DUTs sheet Parameter 列, 0-indexed) | `{0}` = 第1个参数 |

**重要规则**:
- 区域變數僅在同一 Title block 內保留, A title block 的區域變數到 B title block 會被清除
- 全域變數在不同 Title block 都能使用
- `:SetVal` 無法為 Global.ini 宣告變數設定值

**特殊转义** (Ref/Send 列):
- `\"` 引号, `\,` 逗号, `\*` 星号, `\\` 反斜杠, `\/` 斜杠
- `}}` 表示字面 `}`

---

## 5. TestFlow.xlsx 7种 Sheet 结构

每个 TestFlow.xlsx 包含以下 7 类 sheet:

### Sheet 1: Properties
- Name/Value 键值对
- 常见: Version, Creator, FailCount

### Sheet 2: Switch
| 列 | 说明 |
|---|---|
| Mount | 挂载的 station 名 (逗号分隔, 空=全部) |
| Name | Switch 名称 |
| ControlDLL | 控制 DLL |
| Settings | 配置 (如 GPIB,GPIB0::1::INSTR,1,1) |
| Version | DLL 版本 |
| Loss | 损耗 |
| Desc | 描述 |

### Sheet 3: Instrument
| 列 | 说明 |
|---|---|
| Mount | 挂载的 station 名 (逗号分隔, 空=全部) |
| Name | 设备名 |
| Sub | 1 = 子设备 (须用 :ObtainSubDevice/:ReleaseSubDevice) |
| ControlDLL | 控制 DLL |
| Settings | 配置 (GPIB/Ethernet/COM 等) |
| Functions | ★ 逗号分隔的 API 名 (匹配 DLL) — Station sheet Instrument 列引用此 |
| Version | DLL 版本 |
| Switch | 若设备使用 Switch: `SwitchName,"connect1","connect2"` |
| Desc | 描述 |

### Sheet 4: DUTs
| 列 | 说明 |
|---|---|
| Load | `*$(LOAD_n)` true/false 启用 |
| DUT Name | 格式: `Project$Station` (如 `Lory$MB_TEST`, `Arlo_Doorbell$FCT`) |
| Station | 格式: `StationName,SkipConfirm(0/1)` (设 1 跳过 "Is DUT Ready?" 确认) |
| Parameter | `P1,P2,...` 在 station sheet 中以 `{0},{1}` 引用 (數字值不能≧參數個數) |
| SFIS_DeviceID | SFIS 设备 ID |
| ScanBarcode | 格式: `{Name1,Length1,Pattern1};{Name2,Length2,Pattern2}` (多個用分號, 不刷的空白) |
| Connection1..10 | 格式: `"Type","Name","ConnectString"` |

**Connection Type 详细**:
| Type | ConnectString 格式 |
|---|---|
| TCP | 网卡IP,DUT IP,TCP Port,ConnTimeout,RespTimeout |
| UDP | 网卡IP,DUT IP,UDP Port,ConnTimeout,RespTimeout |
| Uart | ComPort,BaudRate,DataBit,StopBit,Parity,FlowControl,ReadyTimeout,RespTimeout |
| SSH | 网卡IP,DUT IP,Port,User,Password,ReadyTimeout,DefaultTimeout |
| HTTP | 网卡IP,DUT IP,Port,ReadyTimeout,DefaultTimeout,Path,ContentType |
| APP | FilePath,checkAppAction(0/1),timeout (必須支援 std input/std output) |
| DLL | `DLL:LibraryName` (Library 須放置在 API 資料夾; 如 `DLL:DutMT7682.dll`) |

### Sheet 5: Station Sheet (★ 核心, 以 DUTs sheet 中 Station 命名)
- 例如 `MB_TEST`, `IPL`, `FCT`, `Audio`
- 详见 [§6 Station Sheet 列定义](#6-station-sheet-列定义)

### Sheet 6: Marco Sheet (宏, 可选)
- 详见 [§7 Marco Sheet 列定义](#7-marco-sheet-列定义)

### Sheet 7 (可选): TestItemCode 引用文件
- 路径在 System.ini `TestItemCodeFile` 配置
- 提供 TestID → 错误码映射 (如 `B7PL025`, `OTFX054`, `OTCH013`)
- ★ 从总表补完 TestID/Description 的工作流详见 [§28](#28-testid--description-语义匹配补完-testflow-从总表补完)

---

## 6. Station Sheet 列定义

| 列 | 说明 | 示例 |
|---|---|---|
| **Index** | EditorScriptTool 自动生成的唯一索引; 新行留空, 不能重複 | 1,2,3... |
| **Phase** | 测试阶段, 见 [§8](#8-phase--runmode--execmode-枚举); 支援 `Phase:Phase Name` 别名 | -1, 0, 1-96, 97, 98, 99 |
| **Title** | `(RunMode,)Title(,RetryCount)` 格式; RunMode 见 [§8](#8-phase--runmode--execmode-枚举) | `0,Pretest,1` 或 `1,AlwaysRun Step` |
| **Marco** | 调用的宏 sheet 名; 参数放 Send 列 | `CheckLED` |
| **Instrument** | 引用 Instrument sheet 的 Functions 列 API 名 | `VOLTAGE` |
| **Switch** | 设备/switch 路由: `DeviceName,"DUT(ChainNo):Device(RoutePort)"` 或 `SwitchName,"DUT(ChainNo):Switch(L1,L2)"` | |
| **Send** | 命令, 见 [§9](#9-send-列命令语法) | `:Delay,"1000"` 或 `FUART@OUTOFF_15\r\n` |
| **Reply** | 期望回复; `'abc'`=精确, `'@abc'`=包含; `&&`(AND)/`\|\|`(OR) 不可混用; `&&` 时判断条件请设成包含(@) | `@OUTOFF_15_OK` |
| **EndPrompt** | 表示回复完成的字符串 (Reply 未匹配时可提早终止等待, 减少等满 timeout 时间) | `#` |
| **Ref** | 变量名 + helper 链; 见 [§11](#11-ref-辅助-function) | `$NKey:rpString," ","":Trim` |
| **Validation** | 见 [§12](#12-validation-格式); 支援多組用分號 `;` 隔 | `(VSYS_ALIVE,%f,3.99,4.41)` |
| **Prompt** | 发送前等待的特定 prompt; `@`=包含, `!`=保留连接缓冲 | |
| **Waiting** | DUT 回复超时 (ms) | 5000 |
| **ExecMode** | 执行模式, 见 [§8](#8-phase--runmode--execmode-枚举) | 0, 3, 7:3,1000 |
| **Description** | 描述, 约定: `{Category}#-#{Action}` | `PSU#-#Power On` |
| **TestID** | 错误码映射 (来自 TestItemCode xlsx); Test ID 必須是 Test Item Code 有設定的 | `B7PL025` |

> **⚠️ 关键: 全列必须为 String 类型 (CRITICAL)**
>
> Centimani 读取 TestFlow.xlsx 时，**Station Sheet 所有 16 列的值都必须是 String (文字) 类型**，不能是 int/float (数字)。
> 即使单元格的 `number_format` 设为 `'@'` (文本格式)，Excel 仍会在内部把 int 值存为 Double。
> Centimani 读取时遇到 Double 会报错：
> - `無法在 ExecMode 資料行中儲存 <2:2>。需要的型別是 Double。` (ExecMode 列有 int 又有 `2:N` 字符串)
> - `無法將類型 'System.Double' 的物件轉換為類型 'System.String'。` (其他列有 int 值)
>
> **常见问题列**: Phase (数字阶段号)、Waiting (数字超时)、ExecMode (混合 int + `2:N` 字符串)
>
> **正确做法**: 用 openpyxl 写入时，所有值都用 `str()` 转换；用 Excel 手动编辑时，输入前先设单元格格式为"文本"。
> **验证方法**: `openpyxl` 读取后检查 `type(cell.value) is str`，不能有 `int`/`float`。
> 详见 [§23 已知问题与陷阱](#23-已知问题与陷阱-known-issues--gotchas)。

---

## 7. Marco Sheet 列定义

与 Station Sheet **相同列** 但 **减去**: Phase, Title, Marco, Instrument, Switch。

| 列 | 说明 |
|---|---|
| Index | 同 Station Sheet |
| Send | 同 Station Sheet |
| Reply | 同 Station Sheet |
| EndPrompt | 同 Station Sheet |
| Ref | 同 Station Sheet |
| Validation | 同 Station Sheet |
| Prompt | 同 Station Sheet |
| Waiting | 同 Station Sheet |
| ExecMode | 同 Station Sheet |
| Description | 同 Station Sheet |
| TestID | 同 Station Sheet |

- 参数通过 `{0},{1}...` 传入 (来自调用方的 Send 列)
- 用于封装可重用步骤

---

## 8. Phase / RunMode / ExecMode 枚举

### Phase (测试阶段)
| 值 | 含义 |
|---|---|
| -1 | Disable (禁用) |
| 0 | Pretest (前置测试, 不納入 cycle time 計算) |
| 1-96 | Normal Test (正常测试) |
| 97 | End Test (结束测试 — Power Off, Disconnect; 建議放 Release/Reset 動作) |
| 98 | End Pass (通过结束) |
| 99 | End Fail (失败结束) |

> **★ 重要建议 (v20230104)**: Phase 97/98/99 建议都执行一定 PASS 的 command, 否则该 command 的 ExecMode 请设 `3`, 避免重要 command 因前面 fail 而 skip 没执行。

> **⚠️ CRITICAL — Phase 必须连续 (2026-09-05 实测教训)**:
> Centimani 按 Phase 编号顺序执行测试。**Phase 不连续会导致测试中断** — 缺少的 Phase 之后的测试不会执行。
>
> - 例：脚本有 Phase 0, 6, 7, 8, 12, 97 → Centimani 执行到 Phase 8 后找不到 Phase 9，**停止执行**，Phase 12-16 和 97 全部不跑
> - **正确做法**：所有未实现的 Phase 必须有占位行（Phase=N, Title=`0,XXX (skip)`, ExecMode=6），Centimani 跳过但不中断执行流
> - Phase -1 (Disable) 不占正数编号位置，不计入连续性要求
> - 验证方法：列出所有 Phase 值，确认从 0 到最大正数 Phase（如 16）无缺口，最后接 97/98/99

### RunMode (在 Title 列前缀)
| 值 | 含义 |
|---|---|
| 0 | Normal (默认, 可省略) |
| 1 | AlwaysRun (始终运行) |
| 2 | Skip (跳过) |
| 3 | RunOnFail (失败时运行) |

> RetryCount 若没设定就以 System.ini 的 RetryCount 为准; RunMode 若没设定就以 0 为准。

### ExecMode (执行模式)
| 值 | 含义 | 附加参数 | 备注 |
|---|---|---|---|
| 0 | Normal | — | 默认, 失败则停止 |
| 1 | DirectRetryOnFail | — | 失败时直接重试 |
| 2 | RetryFromPoint | `2:RetryPoint` | 从指定点重试 |
| 3 | Continue | — | ★ 始终运行, 跳过失败 (推荐用于 Release/Reset 命令) |
| 4 | Condition | `4:PassStep,FailStep` | PassStep/FailStep 不能往回; Fail 不會有 Fail 标记 |
| 5 | RunOnFail | — | 失败时才运行 |
| 6 | Skip | — | 跳过此步骤 |
| 7 | Loop / Calibration | `7:LoopStep,timeout` | 循环/校准 |
| 8 | NormalWhileSFISEnable | — | SFIS Enable 时 Normal |
| 9 | DirectRetryWhileSFISEnable | — | SFIS Enable 时 DirectRetry |

> **重要**: RetryPoint 和 Step 都是以同一个 Title block 为主, 其值以同 Title block 的第一行为 0 往下递增。

---

## 9. Send 列命令语法

5 种命令类型:

### (a) 内建 Command — `:FunctionName,"param1","param2"`
详见 [§10](#10-centimani-内建-command)

### (b) DUT 命令 — `ConnectionName@Command`
- ConnectionName 来自 DUTs sheet Connection
- 加 `\r` 或 `\r\n` 触发 Enter (若 DUT 定义需要)
- 示例: `FUART@OUTOFF_15\r\n`, `DOSCmd@killall pega_misc\r\n`

### (c) 设备 Command — `:Dev.FunctionName,"param1","param2"`
- 调用 Instrument sheet 定义的设备 API

### (d) 子设备 Command — `:sDev.FunctionName,"param1","param2"`
- Sub=1 的设备, 须先 `:ObtainSubDevice,"subname"` 并最后 `:ReleaseSubDevice`

### (e) 外部 DLL — `ConnectionName(DLLType).FunctionName` 或 `Utility.FunctionName`
- 详见 [§14 UtilityLibrary](#14-utilitylibrary-工具-api-ver165-完整)
- 如 `:Utility.ChkLEN,"1234567890","10"`, `:Utility.CMD,"D:\iperf.exe","-c 1.1.1.1 -t 5","on","10000","0"`

---

## 10. Centimani 内建 Command

| Command | 参数 | 用途 |
|---|---|---|
| `:Delay` | `"ms"` | 延迟 |
| `:SetOprVal` | `"var","expr"` | 算术存入 var (`$` 前缀=全局, 反之區域) |
| `:SetCdtiVal` | `"var","condition","trueVal","falseVal"` | 条件存储 |
| `:ObtainDevice` / `:ReleaseDevice` | — | 设备信号量控制 (必须配对, Release 的 ExecMode 建议设 3) |
| `:ObtainSubDevice` | `"subname"` | 获取子设备 (Sub=1); 用完记得 ReleaseSubDevice, ExecMode 设 3 |
| `:ReleaseSubDevice` | — | 释放子设备 (ExecMode 建议设 3) |
| `:Connect` | `"connName"` | 连接 DUT (name from DUTs sheet) |
| `:Disconnect` | `"connName"` | 断开 DUT (ExecMode 建议设 3) |
| `:CheckReady` | `"connName","sendCmd","replyStr"` | 检查 DUT 就绪 (Uart/UDP) |
| `:Load` / `:Unload` | `"lib"` | 加载/卸载外部库 |
| `:AddAttribute` | `"connName","attrName","value"` | 添加属性 (如 http Method=POST) |
| `:ShowISN` | `"value"` | ★ **必须** 在 `:SfCheckRoute` 前运行; 用于 CheckRoute 的 ISN |
| `:SfCheckRoute` | — | SFIS 路线检查 |
| `:SfGetVersion` | `"ISN","info_type","index","checkdata","checkdata2"` | 获取 SFIS 版本信息 |
| `:SfGetiMAC` | `"ISN","Status","MACnum","Index"` | 获取 iMAC |
| `:SfSaveLinkData` | `"KeyName","KeyValue"` | 保存到 SFIS ISN_SN_MAC 欄位 |
| `:SfSsdInputData` | `"MAC,SNTYPE"` | 修改 SFIS SNTYPE |
| `:SfEnabled` | — | 返回 1/0 |
| `:ShowConfirmBox` | `"msg","btn1;btn2;btn3"` | 最多 3 个按钮; Reply 设为 PASS 按钮字串 |
| `:ShowImageConfirmBox` | `"imgpath_or_filename","btns","1 if fullpath"` | 带图确认框; 圖放 Image 資料夾或填完整路徑 |
| `:ShowMessage` | `"msg"` | 显示消息 (持續到 CloseMessage) |
| `:ShowImageMessage` | `"img","1 if fullpath"` | 显示图消息 (持續到 CloseMessage) |
| `:CloseMessage` | — | 关闭消息 |
| `:SetVal` | `"$KeyName","Value"` | 设置值 (`$`=全域); 無法為 Global.ini 宣告變數設定值 |
| `:GetVal` | `"$KeyName"` | 获取值 (`$`=全域, `*$KeyName`=Global.ini 設定變數 V1.1.8.34+) |
| `:CheckLimit` | `"value","LL","UL","%s\|%d\|%f\|%x"` | 检查上下限 |
| `:FindIP` | `"MAC","timeout_ms","saveVarName"` | 查找 IP (需 IpFinder_Enable=1, IP 段與 AP Server 一致) |

### 10.1 `:CheckLimit` 使用規則

**語意**：對已提取的變數做上下限判斷，超限 → 該 item FAIL。

**與 Validation 欄位的關係**：

| 場景 | 做法 | 說明 |
|---|---|---|
| 量測 item **有** Validation | 不用 CheckLimit | Vali 已做 pass/fail，CheckLimit 冗餘 |
| 量測 item **無** Validation | 用 CheckLimit | 唯一驗證手段 |

**⚠️ 禁止**：在同一 @STEP 內，對已有 Validation 的量測 item 的變數再加 CheckLimit。
- 功能冗餘（Vali 已擋住 fail）
- 會導致 SPC CSV 欄位截斷（見 §20.1）

**正確模式**（標準 LED 量測）：
```
ON (action) → Wait → capture → Wait → getwi(Ref+Vali) → OFF (action)
```

**錯誤模式**（CSV 會截斷）：
```
ON → Wait → capture → Wait → getwi(Ref+Vali) → CheckLimit → CheckLimit → OFF
```

---

## 11. Ref 辅助 Function

链式调用, 在变量名后追加 `:HelperFunction,"param1","param2"`。

**示例**: `$NKey:rpString," ","":WithinString,"writeN-key\:","\n","":Trim`

| Helper | 参数 | 用途 |
|---|---|---|
| `:SubString` | `"Index","Length"` | 子串 |
| `:WithinString` | `"leftStr","rightStr","Index"` | 取两串之间 |
| `:rpString` | `"old","new"` | 替换 |
| `:maString` | `"str"` | 取该串之后 |
| `:mbString` | `"str"` | 取该串之前 |
| `:RegexString` | `"regex","Index"` | 正则匹配 |
| `:rpMatch` | `"regex","replacement"` | 正则替换 |
| `:SplitString` | `"separator","Index"` (-1=ALL) | 分割 |
| `:getMAC` | — | xx:xx:xx:xx:xx:xx |
| `:getMAC2` | — | xxxxxxxxxxxx |
| `:getMAC3` | — | xx-xx-xx-xx-xx-xx |
| `:upString` | — | 转大写 |
| `:lwString` | — | 转小写 |
| `:inMAC` | — | xxxxxxxxxxxx → xx:xx:xx:xx:xx:xx |
| `:rmMAC` | — | 反向 inMAC |
| `:Trim` | — | 去空白 |

**特殊字符转义**: `\"` `\\,` `\\*` `\\` `\\/`; `}}` 表示字面 `}`

---

## 12. Validation 格式

格式: `(KeyName,ValueType,DL,UL);(KeyName2,ValueType2,DL2,UL2);...`

**ValueType 类型**:
| 类型 | 含义 |
|---|---|
| `%s` | 字符串 (DL=比對字串, UL=MatchString) |
| `%d` | 整数 |
| `%f` | 浮点 |
| `%x` | 十六进制 |
| `%len` | 长度 (DL=MinLen, UL=MaxLen) |

**示例**:
- 单值: `(VSYS_ALIVE,%f,3.99,4.41)`
- 多值: `(RING_LED_1,%f,2.15,2.45);(RING_LED_2,%f,2.15,2.45)`

> 多组验证使用分号 `;` 隔开。

> **★ 变量展开规则 (2026-09-21 XFUPLOAD 產線實證)**: Validation 內引用腳本變數**必須寫 `*(var)`** 才會被替換 — 如 `(sfis_model,%s,*(model),*(model))`; **裸變數名不展開** (如 `(sfis_model,%s,model,model)` 會拿字面字串 `model` 比對, 必 FAIL)。產線 log 實證: 展開後顯示 `The validation: sfis_model = SHC1001 (SHC1001,SHC1001)` (DL/UL 皆為展開後值)。來源: `TestFlow-20260919_2_Ziris_XFUPLOAD_EVT.xlsx` 11 格 Validation 由裸變數修正為 `*(var)` 後首跑 PASS。**已納入 `verify_xlsx.py` 自動檢查** (2026-09-21: DL/UL 裸識別字命中已存值變數集合 → FAIL; `*(var)` 引用未知變數 → WARN)。

---

## 13. Instrument 库 API 总览 (Ver1.65)

> **完整参数**: 见 `1. study/Centimani instrument parameter -Ver1.65 (20230104).xlsx`
> **变更记录**: V1.61 加 DAQ970A; V1.62 加 2Float; V1.63 加 GetDevID/2Float 除数; V1.64 DevUart 多機共用; V1.65 加 Crc16/IMEI Check digit

### Summary 总表 (Ver1.65)

| Library | API Functions | Type | 备注 |
|---|---|---|---|
| IPOWER2401 | POWERSWITCH | Device | Power Switch 2401, Reply=0 為正常完成 |
| OSP120 | NFT | Device | NFT analyser |
| FeasaLED | LED_Test | Device | LED analyser (RGB/HSI/All_channel) |
| IPRO800 | POWERSWITCH | Device | Power Switch Pro800 |
| Transmitter1 | TCP_Transfer | Device | Virtual Transmitter |
| NI6008-1 | Voltage, Freq, P2P, AMP, MaxPeak, MinPeak, RMS | Device | DAQ NI6008/9 |
| NI4461 | VOIP, RMS | Device | DAQ NI4461 for VOIP |
| DIO6509 | IOswitch | Device | DigitIO 6509 |
| SAu3751 | RFPwrFreq, SMask | Device | SA U3751 |
| SAn9000 | CHPwr, Freq, SMask | Device | SA N9000 |
| ScpTDS3014B | RMS, Voltage, Freq, Mean, AMPL, PK2PK, cvbsCB, svCB, ypbCB, MEASQuery, GetVideoResult | Device | Scope TDS3014B |
| MDA2700 | Freq, AC, DC, CAC, CDC | Device | Data ACQ MDA2700 |
| **DAQ970A** ★ | Freq, AC, DC, CAC, CDC | Device | ★ 新增 (v1.61): Data Acquisition 970A, USB 接口 |
| E4418B | RFPwr, ZERO, CALIB | Device | PowerMeter |
| QRDecode | QRCode | Device | Decode QR Code (zxing.dll + QRDecode.dll) |
| RedratOut | OutKeys | Device | RedRat Keys Output (RedRat.dll) |
| LV_Device | LVdev | Device | LabView Library Transfer |
| E4438C | ModON, ModOFF, PreDev, ResDev, DefDev | Device | SG |
| SFE100 | SetDVBC, PreDev, ResDev, DefDev | Device | SG |
| FM480 | FScan | Device | FM480 scanner |
| InstIQApiA | MeasWIFI, MeasCW, GenWIFI, GenBT, MeasBT | Device | IQxel A route |
| InstIQApiB | MeasWIFI, MeasCW, GenWIFI, GenBT, MeasBT | Device | IQxel B route |
| UtilityLibrary | (见 §14) | DUT | Utility functions |
| IQ_Log | CMD, LOG_SEACH | DUT | IQ fact+ process |
| iRFSW3001 | SetCH, GetCH | Device | RF Switch 1 to 4 |
| PSS2005 | MSCurr, MSVolt, SetCurr, SetVolt, SetON, OUTONOFF, CLR | Device | DC Power Supply |
| PSH1503 | (同 PSS2005) | Device | DC Power (含 OVP via COM) |
| BS2302 | Relay, Set, Send, Receive, Query | Device | Battery Simulator |
| Agilent6643A | Relay, Set, Send, Receive, Query | Device | DC Power Supply |
| Agilent34401A | MSCurr, MSVolt, MSFreq, MSPer, MSCont | Device | AC/DC Power |
| RF_Switch | Set_Switch | Device | Mini-Circuits RF Switch (mcl_RF_Switch_Controller64.dll) |
| SCPI_Controller | Set, Send, Receive, Query | Device | 通用 SCPI |
| **DevUart** ★ | AddAttribute, Parameter, Send, Receive, CloseUart, OpenUart, SetVar, GetVar, clrVar, Announce, rmIndex, clrTable, chkFinal, chkSync | Device | ★ 新增 (v1.5/v1.64): Common Uart/Variable; 支援多機共用, 同步狀態 |
| Switch: RFSwitch3001 | 75 RF Switch | Switch | RF Switch 1 to 4 |

### 详细 API

#### 电源类
| 设备 | DLL | 关键 API | 接口 |
|---|---|---|---|
| IPOWER2401 | iPower2401.dll | POWERSWITCH (SwitchON/SwitchOFF), port fmt `1:1-Port` (1~4) | PCIP,DeviceIP,Port,Semaphore |
| IPRO800 | iPowerPro800.dll | POWERSWITCH, COM, `1:1-Port` (0~8, 0=all) | DevicePort, RoutNo |
| PSS2005 | PSS2005.dll | MSCurr, MSVolt, SetCurr, SetVolt, SetON, OUTONOFF, CLR | GPIB,GPIB0::4::INSTR |
| PSH1503 | PSH1503.dll | 同 PSS2005 + OVP via COM; Settings 扩展 `[VOP,OutPort(FRONt/READ)]` | GPIB or COM |
| BS2302 / Agilent6643A | — | Relay, Set, Send, Receive, Query | GPIB |

#### 万用表/数据采集
| 设备 | DLL | 关键 API | 接口 |
|---|---|---|---|
| Agilent34401A | — | MSCurr(AC/DC), MSVolt(AC/DC), MSFreq, MSPer, MSCont; Settings 加 Terminal(1:Front/0:Rear) | GPIB |
| MDA2700 | — | FREQ, AC, DC, CAC, CDC, 7709(仅 close port); Settings: `GPIB,GPIB::4::INSTR,1` | GPIB |
| **DAQ970A** ★ | — | FREQ, AC, DC, CAC, CDC; PortList 用 `-` 连; Settings: `USB,USB0::0x2A8D::0x5101::MY58005778::INSTR` | USB |
| NI6008-1 / 6009 | DaqUSBNi.dll | Voltage, Freq, P2P, AMP, MaxPeak, MinPeak, RMS; VOLTAGE API: AITerminal(RSE/DIFF), ClkRate, Channels(0~7); PS 量測 Audio 需串接 10K 電阻 | USB |
| NI4461 | DaqNI4461.dll | VOIP, RMS, FREQ, P2P, AMP, MaxPeak, MinPeak; VOIP: AIport, SampleRate, AOport, AOfrequency, AOdBm, AOduration → FREQ, SNR, THD, ATT | — |

#### 示波器
| 设备 | 关键 API |
|---|---|
| ScpTDS3014B | RMS, Voltage, Freq, Mean, AMPL, PK2PK, cvbsCB, svCB, ypbCB, MEASQuery(0~17 类型, CH1~4), GetVideoResult(vType/vStand/Channels/nLine/HD_Format/...) |

#### RF / 频谱
| 设备 | DLL | 关键 API | 接口 |
|---|---|---|---|
| SAu3751 | SA u3751 | PWRLV, SMASK, FREQ; Units: DBM/DBMV/DBUV/DBEMF/DBPW/W/V; Settings 加 Semaphore,CalTemperature | Ethernet,TCPIP0::IP::inst0::INSTR |
| SAn9000 | SA N9000 | SMASK, CHPWR, FRPWR, Def; 更多 Units: DBMA/A/DBUAM/DBPT/DBG | 同上 |
| E4418B (PowerMeter) | — | ZERO, CALIB, PWR | GPIB,GPIB::4::INSTR,1,HP8481A |
| E4438C (SG) | — | ModON(Freq,Power,WAVeform), ModOFF(Freq,Power) | Ethernet |
| SFE100 (SG) | — | SETDVBC(Freq,Power,SymRate,Modulation C16/C32/C64/C128/C256), PREDEV, RESDEV, DEFDEV | Ethernet |

#### LitePoint IQ 测试
| 设备 | DLL | 关键 API |
|---|---|---|
| IQ_Log | — | CMD(exe_location,run script), LOG_SEACH(test item up/down,seach item,unit,[log_location]) |
| InstIQApi_A / B | LitePoint XelM8 | MeasWIFI, MeasCW, GenWIFI, MeasBT, GenBT |

**InstIQApi 配置**: IP, IQXelConnectionType (XEL=1 / XEL_M=3 / XEL_M6=7 / XEL_M8=8), DH_APT_Enable(1=DH/2=APT), TokenID, LockTimeout, CableLossFile

**DataRate 列表** (Ver1.65 完整):
```
802.11b: 11b_1L, 11b_2L, 11b_2S, 11b_5.5L, 11b_5.5S, 11b_11L, 11b_11S
802.11g/a: 11ag_6, 11ag_9, 11ag_12, 11ag_18, 11ag_24, 11ag_36, 11ag_48, 11ag_54
802.11n 20M: 11n_MCS0_20 ~ 11n_MCS7_20
802.11n 40M: 11n_MCS0_40 ~ 11n_MCS7_40
802.11ac 20M: 11ac_MCS0_20 ~ 11ac_MCS9_20
802.11ac 40M: 11ac_MCS0_40 ~ 11ac_MCS9_40
802.11ac 80M: 11ac_MCS0_80 ~ 11ac_MCS9_80
```

**InstIQApi 调用示例**:
```
:Dev.MeasWIFI,"1","11n_MCS7_20","7","15","0",""  ->  Power, FreqErrPPM, EVM, Spectrum  -> 0|15.3|1.2|33|0
:Dev.GenWIFI,"1","11n_MCS7_20","7","-60","1000","0"  ->  0
:Dev.MeasBT,"1","2441","5"  ->  (BT1.0: TxPower|InitialCarrierFreq|DeltaF1Avg|...; BT2.x/3.x: ...)
:Dev.GenBT,"1","2441","3DH5","prbs9","5","500"  ->  0
```

#### LED / 其他
| 设备 | DLL | 关键 API | 接口 |
|---|---|---|---|
| FeasaLED | LED_analyser.dll | RGB(Channel 01~20), HSI, All_channel; Returns R\|G\|B\|Intensity | COM_PORT, exposure_time |
| OSP120 | NFT.dll | Power(Port,Freq); switch `1:Module(1-2)-Port(1-6)` | IP, Timeout, Com_Port |
| FM480 (scanner) | — | FSCAN(DelayTime, Length) | COM, 9600 |
| QRDecode | — | DECQR(Picture PathName) | zxing.dll + QRDecode.dll |
| RedRat | RedRat.dll | OUTKEYS(XMK_PathName, DeviceName, Delay, key1, key2...) | DeviceName |
| Transmitter1 | VirtualTransmitter.dll | TCP_Transfer | — |
| tf_LVDevice | — | LVdev (By LabView Define) | — |

#### 数字 IO / Switch
| 设备 | DLL | 关键 API |
|---|---|---|
| DIO6509 | DigitIO6509.dll | SWITCH - 1-16, all, SG, NS, ATT(0~127); 路由示例: `1:SW2(DUT1)-DS` |
| iRFSW3001 (RF Switch) | — | SetCH(1~4, Delay), GetCH; GPIB,GPIB0::1::INSTR |
| RFSwitch3001 | — | 75 RF Switch 1 to 4 |
| RF_Switch (mcl) | — | Set_Switch - SwitchName(A-D), Port(0-1); mcl_RF_Switch_Controller64.dll 放 CentimaniSystem.exe 同層, RF_Switch.dll 放 Device 資料夾 |
| SCPI_Controller | — | Set, Send, Receive, Query (通用 SCPI) |

### DevUart 详细 API (★ 新增 v1.5/v1.64)

**LoadSettings**: `Port,Rate,DBits,SBits,Parity,FlowControl,ReadyTimeout,ResponseTimeout`
- Example: `COM3,115200,8,One,None,None,10000,5000`
- 無使用 Uart 保留空白

**API 列表**:
| API | 参数 | 用途 |
|---|---|---|
| AddAttribute | `0.Name(CharMode/SendMode/[COM]), 1.Value(Text/Hex/Dec/Mix/[Port])` | 設定 Uart Type |
| Parameter | `0.Name` | 取得 Uart 設定 |
| Send | `0.SendData, 1.newline(r/n), [2~5].CheckReply_EndPrompt_[DelayMs]_Clear` | Uart send |
| Receive | `0.Prompt, [1.DelayMs]` | Receive Uart reply |
| CloseUart / OpenUart | — | 关闭/重开 Uart |
| SetVar | `0.varName, 1.varValue` | 设定变量 |
| GetVar | `0.varName` | 取得变量 |
| clrVar | — | 清除变量 |
| **Announce** | `0.index, 1.active(init/start/end)` | ★ 設定同步狀態 (多機共用) |
| rmIndex | `0.IndexNumber` | 移除同步機數 |
| clrTable | — | 清除所有機點同步狀況 |
| chkFinal | `0.Final keyWord` | 確認最終狀況 |
| chkSync | `0.Sync keyWord` | 確認同步狀況 |

**DevUart 调用示例**:
```
:Dev.AddAttribute,"CharMode,Hex"
:Dev.Send,"diag ver,n,@version,#,5000,true"  ->  @version  ->  $SWver
:Dev.SetVar,"250LI,12345"
:Dev.GetVar,"250LI"  ->  g250LI=12345
:Dev.Announce,"SAT1,init"  ->  init
:Dev.chkSync,"end"  ->  SyncPass  ->  AnnCont=3  (判斷是否都為 end)
:Dev.chkFinal,"start"  ->  finish  ->  AnnCont=3  (判斷還有 start 嗎?)
```

---

## 14. UtilityLibrary 工具 API (Ver1.65 完整)

> **完整列表**: 见 `1. study/Centimani instrument parameter -Ver1.65` 的 UtilityLibrary sheet
> 调用方式: `Utility.FunctionName` 或 `:Utility.FunctionName,"param1","param2",...`

### 字符串操作
| API | 参数 (0-based index) | RetValues | 用途 |
|---|---|---|---|
| ChkLEN | `0:Source String, 1:Length` | 0 | 確認字串長度 |
| StrCMP | `0:Src, 1:比較字串, 2:Index, 3:Length` | 0 | 比較字串內文字 |
| ChkRegex | `0:String, 1:Regex Pattern` | 0 | 確認字串格式 (正規化) |
| GetSTR | `0:String, 1:Regex Pattern` | 0 | 取得字串 (正規化) |
| StrRep | `0:String, 1:Replace string, 2:new string` | 0 | 字串取代 |
| StrSpilt | `0:String, 1:SubKey, 2:Index(-1=ALL)` | 0 | 字串切割 |
| **StringScan** | `0:Source, 1:Fmt (separate by '-')` | 0 | 幾個 `%` 就有幾個 Result |
| **StringProcess** | `0:Src, 1~N:express` | 0 | 幾個 `,` 就有幾個 Result |

**StringScan Format 类型**:
```
%d       整數
%x       [0-9A-Fa-f]
%x2      0x[0-9A-Fa-f]
%f       浮點
%s       字串 (英文)
%e       英文
%en      英文+數字+_
%mac     格式 00:00:00:....
%mac2    000102030405
%mac3    00-01-02-03-04-05
%ip      格式 x.x.x.x
```

**StringProcess Express**:
```
R[eplace] | S1 | S2             替換字元
S[ubst]   | Offset | Len        擷取一段字串
M[atch]   | Express             搜尋吻合規則字串
M[atch]A[fter] | Express        搜尋吻合規則"之前"字串
M[atch]B[efore] | Express       搜尋吻合規則"之後"字串
U[pper] / L[ower] / m[AC]       轉大/小寫/MAC 轉換
A[dd] / B[traction] / Mu[ltiply] / D[ivide] / Re[mainder]   加減乘除餘
I[p add] / [ma]C / IPG[enerate] / MACG[enerate]   IP/MAC 運算與生成
```

### 网络 / 系统
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| Ping | `0:IP, 1:timeout(ms), 2:SrcIP` | 0 | Ping check |
| UnPing | `0:IP, 1:timeout(ms), 2:SrcIP` | 0 | UnPing check |
| **CMD** | `0:ExeFilePath, 1:COMM, 2:OnReturn(on/off), 3:TimeOut(-1=waitExit)` | return 字串(OnReturn=ON) | 執行外部程式 |
| KillPro | `0:Kill Name` | 0 | Kill Process |
| **LSPCIP** ★ | — | 0 | 抓取所有 PC IP address |
| **FINDCOM** ★ | — | 0 | 取得當下 COM port list (`-` 為區隔) |
| **DIFFCOM** ★ | `0:COM list(with -)` | 0 | 與輸入 COM list 對比, 查找前後不同 COM |
| **GETCOM** ★ | `0:Port ID (Port_#0001.Hub_#0001), [1:ChildNum, -1 for all]` | 0 | 利用 Port&Hub 取得 COM port |
| **GetChainCOM** ★ | `0:Port Chain ([1-1-4]), [1:ChildNum, -1 for all]` | 0 | 利用 Port Chain 取得 COM port |
| **SETEP** ★ | `0:path` | 0 | 設定程序當下運行路徑 |
| **GETEP** ★ | — | 0 | 取得程序當下運行路徑 |
| **EXPROG** ★ | `0:ExeFilePath, 1:COMM` | 0 | 判斷程式是否存在, 若無時自動開啟 |
| **lsPCIP** ★ | — | 0 | 列出 PC IP (含網卡名) |

### 文件操作
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| Rtxt | `0:FilePath, 1:Line(-1=ALL)` | 0 | read file |
| Wtxt | `0:FilePath, 1:Value, 2:Mode(0=Append/1=Create)` | 0 | write file |
| DFile | `0:FilePath` | 0 | del file |
| MFile | `0:Src, 1:Dest` | 0 | move file |
| CFile | `0:Src, 1:Dest` | 0 | copy file |
| Rini | `0:INI FilePath, 1:Section, 2:Key` | 0 | Read ini value |
| Wini | `0:INI FilePath, 1:Section, 2:Key, 3:Value` | 0 | Write value to ini |
| **CRTDIR** ★ | `0:path` | 0 | 創建資料夾 |
| **LSDIR** ★ | `0:Path, 1:KeyWord, [2:Index, null for last]` | 0 | 取得某資料夾下檔案名, 依生成時間排序 |
| **ExFile** ★ | `0:FilePath` | 0 | 判斷檔案是否存在, 回傳 File Size |

### 时间 / 计数
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| SetCount | `0:Step Increment, 1:Default Count(TRUE/FALSE)` | 0 | 累積 Count |
| SetDT | `0:KeyName, 1:SubKey(Default:PathCalTime)` | 0 | Set DateTime (yyyyMMddHHmmss) |
| GetDT | `0:KeyName, 1:SubKey(Default:PathCalTime)` | 0 | Get DateTime |
| ChkDT | `0:KeyName, 1:SubKey` | 0 | Check Diff days, yyyyMMddHHmmss |
| **GenDT** ★ | `0:format [, 1:UTC]` | 0 | 取得當前時間 (標準日期時間格式) |
| **DiffDT** ★ | `0:format [, 1:UTC], 2:minuend DateTime(20220722163020)` | 0 | 計算時間差 for sec |
| GetPath | `0:DateTime format(yyyyMMddHHmmss), 1:UTC/NOW, 2:minuend` | 0 | 程式執行路徑 |

### 校验和
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| THChkSum | `string` | 0 | Gen TestHarness CheckSum (頭@ 尾# 都要) |
| fChkSum | `0:Type(MD5/SHA256/SHA512/CRC32), 1:FilePath, 2:FileName` | 0 | File CheckSum |
| **sChkSum** ★ | `0:Type(MD5/SHA256/SHA512/CRC32/**CRC16MBHL/CRC16MBLH**), 1:String` | 0 | String CheckSum; CRC16MBHL=High-Low, CRC16MBLH=Low-High |

### 进制转换
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| ConVersion | `0:Type(B2D/B2O/B2H/D2B/D2O/D2H/O2B/O2D/O2H/H2B/H2O/H2D), 1:source` | 0 | 進制轉換 |
| AHCONV | `0:Type(A2H/H2A), 1:source` | 0 | 16進制 ↔ ASCII 互轉 |

### 数学
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| **MATH** ★ | `0:Type(MAX/MIN/AVG/**Median/Mode/STDEV**), 1:input String, 2:splits, 3:ABS ON/OFF(Default OFF)` | 0 | 整串數值數學轉換 |

### 字符串填充与格式化
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| **LPAD** ★ | `0:Data, 1:TotalWidth, 2:Padding` | 0 | 向左補滿 (00123) |
| **RPAD** ★ | `0:Data, 1:TotalWidth, 2:Padding` | 0 | 向右補滿 (12300) |
| **2Float** ★ | `0:Data, 1:TotalPoint, [2:divisor]` | 0 | Format 數值為小數點後 N 位; v1.63 加除数参数 |

### 设备 ID (★ v1.63 新增)
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| **GetDevID** ★ | `0:Port Chain ([1-1-4]), 1:Child name KW (如 ATOLL-AB-IDP)` | 0 | 取得 Parent Device ID for Child name |

### IMEI (★ v1.65 新增)
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| **IMEIAPI** ★ | `0:Type(gIMEI/veyIMEI), 1:IMEI` | 0 | gIMEI: 輸入 14 碼, return 15 碼 (含 Check digit); veyIMEI: 檢驗 15 碼正確性 (0:PASS, 1:FAIL) |

### 其他
| API | 参数 | RetValues | 用途 |
|---|---|---|---|
| PlaySound | `0:File, 1:time(ms)` | 0 | 播音檔 |
| **UUID** ★ | — | 0 | 亂數生成 32 碼 UUID |

### Utility 实战示例
```
:Utility.ChkLEN,"1234567890","10"  ->  Msg = Success Length:10
:Utility.StrCMP,"aabbccdd","cc","4","2"  ->  Msg = Success compare:cc
:Utility.GetSTR,"aabb9835.988ccdd","[0-9]+\.[0-9]+"  ->  Value=9835.988
:Utility.StrRep,"aabbccddeeff","cc","0099"  ->  Value=aabb0099ddeeff
:Utility.StrSpilt,"aabb-ccdd-eeff","-","-1"  ->  V1=aabb; V2=ccdd; V3=eeff
:Utility.Ping,"192.168.1.111","5000","192.168.1.11"  ->  Msg = Ping Successed.
:Utility.CMD,"D:\iperf.exe","-c 192.168.1.11 -t 5","on","10000","0"  ->  @Gbit/sec
:Utility.Rtxt,"D:\doorbell.txt","1"  ->  Msg = CHIP = MT7686
:Utility.Wtxt,"D:\Test.txt","test 123~~","1"  ->  Write File Successed.
:Utility.KillPro,"iperf.exe"  ->  Kill Process Successed.
:Utility.Rini,"D:\setting.ini","WIFI","XO_TRIM2"  ->  Key = 0xB7
:Utility.SetCount,"1","TRUE"  ->  Value = 1
:Utility.ConVersion,"B2O","1001010"  ->  Value = 112
:Utility.GenDT,"yyyyMMdd_hh:mm:ss"  ->  Value = 20181115_10:25:19
:Utility.DiffDT,"yyyyMMddHHmmss","UTC","20220722163020"  ->  Value = 52.12
:Utility.fChkSum,"MD5","D:\Efuse","chime.txt"  ->  df0e662742757ebfd21de149a1ce74c0
:Utility.sChkSum,"CRC16MBHL","AA 13 88"  ->  AA 13 88 5C B6
:Utility.sChkSum,"CRC16MBLH","AA 13 88"  ->  AA 13 88 B6 5C
:Utility.IMEIAPI,"gIMEI","35755323000001"  ->  IMEI = 357553230000017
:Utility.StringScan,"WiFi MAC: 00:11:22:33:44:55","%s-MAC:-%mac"  ->  Dev=WiFi; MAC=00:11:22:33:44:55
:Utility.StringProcess,"192.168.1.5","I|5"  ->  Value=192.168.1.10 (IP + 5)
:Utility.StringProcess,"00112233445E","C|5"  ->  Value=001122334463 (MAC + 5)
:Utility.StringProcess,"00112233445E","IG"  ->  Value=10.69.214.179 (MAC → IP)
:Utility.StringProcess,"192.168.1.5","MG"  ->  Value=006B4AF806CD (IP → MAC)
:Utility.Lpad,"123","5","0"  ->  Ldata=00123
:Utility.GetChainCOM,"[1-1-4]","0"  ->  gCOM=COM2
:Utility.2Float,"12345","2","16"  ->  gFdata=771.56 (12345/16=771.5625 → 2位小數)
:Utility.GerDevID,"[1-1-4]","ATOLL-AB-IDP"  ->  gDevID=1H123456789
:Utility.UUID  ->  gUUID=fcb000f3b76d451aac92c7012e510895
```

---

## 15. EditorScriptTool 工作流

**Step 1**: 選擇 user & 輸入 Password
**Step 2**: 選擇 TestID list & Main Script
  - 验证 *TestFlow.xlsx 定义, **自动生成 TestID 索引** (新行 Index 留空)
  - 若出現錯誤, 查看 `CentimaniTrace.log` 並排除異常 item
**Step 3**: 若沒增加任何 Test ID, 可直接 Gen Checksum
**Step 4**: Generate CheckSum, 過程中沒彈出異常訊息即完成
  - 签名 TestItemCode + TestFlow + Instruments.xml + Switches.xml
  - 将 SHA256 写入 `System.ini [Checksum]` section

**DebugLaunch.exe**:
- 绕过 checksum 检查 1 天
- 需 `System.ini DebugMode=1`
- 需 ID/PW 认证

---

## 16. Log / Report / 上传

| 文件/路径 | 说明 |
|---|---|
| `System.log` | 系统启动 + 错误日志 |
| `Log/{DUTno}+{Station}-ISN-{yyyymmddhh}-{PASS\|ErrorCode}.log` | DUT 日志 |
| `Report/ISN+yyyy-mm-dd_hh_mm_ss.ct` | 报告 (用 GnGReport 工具统计良率/失败Top/cycle-time) |
| `Waveform/ISN+timestamp.ct` | 波形 (snapshot + waveform + limit) |
| `NotUploadList.txt` | 待 FTP 上传列表 |
| ★ `CreateReport=1` | 自动生成 item value excel 到 log folder |

---

## 17. Lory MB_TEST 实例模式

> 源: `TestFlow-20260511_Lory_MB_MP_InitialiseCali.xlsx`, Joe, v2605191810315

### 治具控制
- Fixture UART: `FUART@OUTOFF_15\r\n` → Reply `@OUTOFF_15_OK`

### 电源控制 (Sub-device)
```
:ObtainSubDevice,"PS2005-1"
:sDev.SetON,"*$(DCpwr)","2"
:sDev.MSCurr  -> bootCurr (Ref)
:ReleaseSubDevice
```

### DAQ 电压量测
```
:ObtainSubDevice,"NI6008-2"
:sDev.VOLTAGE,"RSE,1000,4"  -> VSYS_ALIVE
Validation: (VSYS_ALIVE,%f,3.99,4.41)
:ReleaseSubDevice
```

### SFIS 流程
```
:ShowISN,"*(ISN)"           ; ★ 必须先于 :SfCheckRoute
:SfCheckRoute
:SfGetVersion,"*(ISN)","ISN_ITEMINFO","2","",""  -> $sf69MO
:SfSaveLinkData,"FW","*$(MfgFW)"
```

### 多值 Validation
```
(RING_LED_1,%f,2.15,2.45);(RING_LED_2,%f,2.15,2.45)
```

### Ref 链式 helper
```
$NKey:rpString," ","":WithinString,"writeN-key\:","\n","":Trim
```

### Description 约定
格式: `{Category}#-#{Action}`

| Category | 示例 |
|---|---|
| PC | Open Fixture UART |
| DUT | Check Wi-Fi FW |
| SFIS | Save MFG FW |
| PSU | Power On |
| FIXTURE | Fixture Down |
| Dev | Status LED Voltage |

### Phase 97 (End Test) 典型
- Power Off
- Disconnect (ExecMode 建议 3)

### Phase 99 (End Fail) 实际案例 — RGBB 20260828

> 来源: `TestFlow-20260828_Ziris_RGBB_EVT.xlsx` (RGBB_TEST, Index 149/14A/14B)

测试 FAIL 时走 Phase 99 路径, 与 Phase 97 (PASS 路径) 区分:

| Index | Phase | 命令 | ExecMode | 说明 | TestID |
|---|---|---|---|---|---|
| 149 | 99 | `UART@reboot\r\n` | 1 | Reboot DUT (退出 diag 模式) | ITIF005 |
| 14A | 99 | `:ShowConfirmBox,"测试完毕,移除DUT...","OK"` | 1 | 提示 OP 拔线 | B7PL025 |
| 14B | 99 | `:Disconnect,"UART"` | 3 | 关闭 UART (always run) | OTFX082 |

**设计意图**:
- **PASS 路径 (Phase 97)**: 不 reboot, 直接拔线 → 省 cycle time, DUT 状态正常直接放行
- **FAIL 路径 (Phase 99)**: 先 `reboot` 让 DUT 退出 diag 模式回到正常开机状态, 再拔线 → 维修工位拿到的是已恢复的 DUT, 可直接重新测试, 无需手动重启

> **★ 关键**: Index 用特殊编号 (`149`/`14A`/`14B`) 与主测试流程 (`000`-`036`) 区分, 标识为收尾步骤。物理行顺序在 Phase 97 步骤之后, 但只有 FAIL 时才执行。

### ExecMode 3 (Continue)
- 始终运行, 跳过失败

### 测试顺序资源冲突案例 — NFC 干扰 Audio (RGBB 20260828 实测)

> 来源: `TestFlow-20260828_Ziris_RGBB_EVT.xlsx` + 产线 log 实测 (2026-08-29)

**现象**: NFC Test 在 MIC 测试之前时, MIC L/R recording 阶段 DUT 报 `MI_AO_Open failed, ret: 0xa0052009` (Audio Output 初始化失败), 录音无音源输入 → OP 听不到声音 → 判 NG。

**根因** (log + init.txt + 实验确认):
1. DUT 开机 init 后, NFC 服务默认进入 **Wake Mode** (低功耗待机, 不干扰 audio)
2. NFC Test 时 OP 放置 NFC card → NFC 读取成功 → 回传一次 → 稳定
3. **OP 拿走 NFC card 后**, NFC 进入"无卡寻找"状态 (**Wake Mode / Polling Mode 不停切换**), 高频活动持续干扰 MI_AO (Media Interface Audio Output) 资源
4. 干扰导致后续 `diag audio test` 的 `MI_AO_Open` 初始化失败 → MIC 录音无音源 → OP 听不到声音

**关键实验结论**:
- 卡片靠近时: 读取成功, 只回传一次就停止 (稳定, 不干扰)
- 卡片拿走后: NFC 不停切换 Wake/Polling Mode (寻找卡片), 持续干扰 MI_AO
- Polling Mode 粘滞: 卡片拿走后不会自动退回 Wake Mode, 需重新 init 或取放卡片复位

**修复 (双轨)**:
- **Workaround (测试脚本侧)**: NFC Test 移到 MIC 测试之后。MIC 测试期间 OP 未操作 NFC card, NFC 保持 Wake Mode (init 默认), 不干扰 audio; NFC Test 在 MIC 完成后才执行, 之后 OP 拿走卡片触发的高频寻找不再影响已完成的 audio 测试。
- **根本修复 (firmware 侧, 2026-08-29 SW 团队更新 image)**: 从 firmware 层面修复 NFC/Audio 资源冲突。新 image 实测 NFC Test 在 MIC 之前或之后均不再干扰 audio (`MI_AO_Open failed` 不再出现, 录音/播放正常, log 干净无 NFC polling 噪音)。**测试顺序不再强制**, 当前脚本保留"NFC 移到 MIC 之后"作为双保险 (兼容旧 image)。

> **★ 教训**: 测试顺序不只是逻辑分组, 还需考虑**DUT 内部服务状态机**对后续测试的资源影响。NFC/Audio 共用或冲突硬件资源 (MI_AO) 时, 触发高频活动的测试 (NFC card 取放) 应放在资源敏感测试 (MIC recording) 之后。但根本解决应回到 firmware 层隔离资源访问, 而非依赖测试顺序 workaround。

---

## 18. Arlo IPL 实例模式

> 源: `3. System/Arlo_ParakeetTestFlow-Rework-1162021.xlsx`
> 当前 System.ini 配置: NewFormatScriptFile=Arlo_ParakeetTestFlow-Rework-20210610.xlsx, StationList=IPL, iPLAS_Enable=1, iPLAS_Site=PTB

### SSH APP 连接 (DUTs sheet)
```
"APP","DOSCmd","*$(SSH_PATH)plink.exe,0,20000,*$(SSHCmd) root@*$(DUTIP_1)"
```

### SSH 命令 (Station sheet)
```
DOSCmd@killall pega_misc\r\n  ->  @~ #  with EndPrompt #
```

### 镜像下载
```
DOSCmd@wget *$(download_cmd) -O /tmp/pega/ota/AVD1001_OTA\r\n  ->  @100%
```

### MD5 校验
```
DOSCmd@md5sum /tmp/pega/ota/AVD1001_OTA\r\n  ->  @*$(md5_ota)
```

### Flash 写入
```
DOSCmd@flash_eraseall /dev/mtd2\r\n
DOSCmd@nandwrite -p /dev/mtd2 /tmp/...\r\n
```

### Arlo Doorbell 实例 (DUTs sheet, from Ver1.65 Script Guide)
```
Load: *$(LOAD_1)
DUT Name: Arlo_Doorbell$FCT
Station: FCT,0  (SkipConfirm=0, 會跳 "Is DUT Ready?")
Parameter: *$(PCIP_1),1,*$(IQPort),*$(IQMap)
SFIS_DeviceID: *$(DEVID_1)
Connection1: "Uart","UART","*$(PCUART_1),115200,8,One,None,None,10000,5000"
Connection2: "DLL:DutMT7682.dll","MT7682",".\HQADLL.dll,*$(PCUART_W),921600"
Connection3: "Uart","FUART","*$(PCUART_1F),9600,8,One,None,None,10000,5000"

# Audio station 实例
DUT Name: Arlo_Doorbell$Audio
Station: Audio,0
Connection1: "DLL:UtilityLibrary.dll","LIB","testing"
Connection2: "UDP","UDPP","*$(PCIP_1),*$(DUTIP_1),2345,60000,10000"
Connection3: "APP","CmdConsole","cmd.exe,1,5000,"
```

### Doorbell Station sheet 实例
```
Phase 0  :ShowConfirmBox,"請按下Power鍵","確定"  ->  確定  (Reply=按下的按鈕)
Phase 1  :ShowISN,"*(ISN)"
Phase 1  :SfCheckRoute  ExecMode=9  Waiting=2000
Phase 1  :Connect,"UART"
Phase 1  UART@fw testfw\r  ->  @Start Test Firmware  EndPrompt=#
Phase 2  :ObtainSubDevice,"Transmitter{3}"  (5G WIFI)
Phase 2  :sDev.Connect,"*(ISN),*$(DUT_IP),2390,30000,0"
Phase 2  :ReleaseSubDevice  ExecMode=3
Phase 2  :Ipq5G.Connect
```

---

## 19. iPLAS 完整参数清单 (dbaccess2 v2.0)

> 源: `1. study/dbaccess2_iPLAS_Argument_List_v2.0.xlsx`, Kenny Pan, v2.0 (2021-09-08), Stable, dbAccess v1.0.1.60
> 用途: iPLAS 上传参数完整说明, 与 System.ini 的 [iPLAS] / [SFIS] / [System] 配合使用

### 参数区块总览
| 区块 | 关键参数 |
|---|---|
| System | DebugMode, TestItemCodeFile |
| SFIS | SFIS_Enable, SFIS_LinkiPLAS |
| iPLAS | iPLAS_Enable, iPLAS_DebugMsg, iPLAS_ProjectName, iPLAS_ScanDirectories, iPLAS_UploadPassLog, iPLAS_UploadFailLog, iPLAS_UploadValidInSeconds, iPLAS_UploadMatchISN, iPLAS_UploadFileTypes, iPLAS_UploadDebugFile, iPLAS_EncryptedZip, iPLAS_SkipErrorCode, iPLAS_Site, iPLAS_ConvertErrorCode, iPLAS_ShowDialog |
| Python | Python_Enable, Python_Remove |

### 参数详细说明

#### System
| 参数 | 可设定值 | 说明 | 建议 | 默认 |
|---|---|---|---|---|
| DebugMode | `DebugMode=0` | 关闭 debug 模式 | 1 | 无 |
|  | `DebugMode=1` | 开启 debug 模式 |  |  |
| TestItemCodeFile | `TestItemCodeFile=Test Item Code V1.38_20210621` | 指定 TestItem Code 檔案 (可由 VersionChecker 下載) | 无 | 无 |

#### SFIS
| 参数 | 可设定值 | 说明 | 建议 | 默认 |
|---|---|---|---|---|
| SFIS_Enable | `SFIS_Enable=0` | 不上傳 SFIS 資料 | 1 | 1 |
|  | `SFIS_Enable=1` | 上傳 SFIS 資料 |  |  |
| SFIS_LinkiPLAS | `SFIS_LinkiPLAS=0` | iPLAS 上傳不綁定 SFIS_Enable, 會根據 iPLAS_Enable 決定 | 1 | 1 |
|  | `SFIS_LinkiPLAS=1` | iPLAS 上傳綁定 SFIS_Enable, 必須同時 SFIS_Enable=1 且 iPLAS_Enable=1 時 iPLAS 才會上傳 |  |  |

#### iPLAS
| 参数 | 可设定值 | 说明 | 建议 | 默认 |
|---|---|---|---|---|
| iPLAS_Enable | `=0` | 关闭 iPLAS 上传 | 1 | 无 |
|  | `=1` | 开启 iPLAS 上传 |  |  |
| iPLAS_DebugMsg | `=0` | 关闭 debug 讯息输出 | 1 | 1 |
|  | `=1` | 开启 debug 讯息输出 (需 DebugMode=1) |  |  |
| iPLAS_ProjectName | `=XYZ` | 设为 XYZ | (空值) | (空值) |
|  | `=` (空白) | 使用 MiniCloud_ProjectName |  |  |
|  | `MiniCloud_ProjectName=PEGA` + `iPLAS_ProjectName=TRON` | 优先使用 = TRON |  |  |
| iPLAS_ScanDirectories | `=Log` | 只扫 Log 目录 | (空值=全部) | (空值) |
|  | `=Log;Report;Record` | 扫描多个目录 (分号隔开) |  |  |
|  | `=NOT_EXIST` | 扫描不存在的目录, 不会上传 |  |  |
| iPLAS_UploadPassLog | `=0` 或空白 | PASS 时不上传 | 0 | 0 |
|  | `=1` | PASS 时上传 |  |  |
| iPLAS_UploadFailLog | `=0` 或空白 | FAIL 时不上传 | 1 | 1 |
|  | `=1` | FAIL 时上传 |  |  |
| iPLAS_UploadValidInSeconds | `=` 或 `=0` | 上传当天建立的文件 | 600 | 0 |
|  | `=600` | 10 分钟之内建立的文件 |  |  |
|  | `=60` | 1 分钟之内建立的文件 |  |  |
| iPLAS_UploadMatchISN | `=0` 或空白 | 文件名不用包含 ISN | 1 | 1 |
|  | `=1` | 文件名必须包含 ISN |  |  |
| iPLAS_UploadFileTypes | `=` | 所有副档名都上传 | (空值) | (空值) |
|  | `=txt` | 只传 txt |  |  |
|  | `=txt;ct;jpg` | 传 txt/ct/jpg (分号隔) |  |  |
| iPLAS_UploadDebugFile | `=0` 或空白 | 不上传 iPLAS 除错资讯 | 0 | 0 |
|  | `=1` | 上传 iPLAS 除错资讯 (独立于 DebugMode/iPLAS_DebugMsg) |  |  |
| iPLAS_EncryptedZip | `=0` 或空白 | 上传文件不加密 | 1 | 1 |
|  | `=1` | 加密, 密码 "Barrel#666666" |  |  |
| iPLAS_SkipErrorCode | `=BSFO14;OTCH013` | 不上传 BSFO14 和 OTCH013 (分号隔) | BSFO14;OTCH013 | BSFO14;OTCH013 |
|  | `=ABC123` | 不上传 ABC123 |  |  |
| iPLAS_Site | `=PSZ` | PSZ 厂区 | 无 | 不变更 |
|  | `=CNS` | CNS 厂区 |  |  |
|  | `=PTB` | PTB 厂区 |  |  |
|  | `=PTSN` | PTSN 厂区 |  |  |
|  | `=XD` | XD 厂区 |  |  |
| **iPLAS_ConvertErrorCode** ★ | `=0` | 不开启转换 | 1 | 1 |
|  | `=1` | 开启转换, 将 Report 的 Internal ErrorCode 轉成 SFIS ErrorCode (依据 TestItemCodeFile) |  |  |
| **iPLAS_ShowDialog** ★ | `=0` 或空白 | 不显示视窗, 结果输出至 Console (若 DebugMode 开启) | 0 | 0 |
|  | `=1` | 以 MessageBox 视窗提示 VC++ Redistributable 检查与 Ping 结果 (供 DLL 调用程式查看错误) |  |  |

#### Python (dbaccess2 v1.8+ 内嵌)
| 参数 | 可设定值 | 说明 | 建议 | 默认 |
|---|---|---|---|---|
| Python_Enable | `=0` | 不开启 Python | 0 | 0 |
|  | `=1` | 先检查本机 Python 资料夹, 不存在则从 xdata 下载解压到当前目录 |  |  |
| Python_Remove | `=0` | 不移除 Python | 0 | 0 |
|  | `=1` | 强制删除本机 Python 资料夹与相关执行档, 即使 Enable=1 也删除, 认定 Enable=0 |  |  |

### iPLAS 完整配置示例
```ini
[iPLAS]
iPLAS_Enable=1
iPLAS_DebugMsg=1
iPLAS_ProjectName={YOUR PROJECT NAME}
iPLAS_ScanDirectories=Log;Report;Record
iPLAS_UploadPassLog=1
iPLAS_UploadFailLog=1
iPLAS_UploadValidInSeconds=600
iPLAS_UploadMatchISN=1
iPLAS_UploadFileTypes=log;ini;ct
iPLAS_UploadDebugFile=1
iPLAS_EncryptedZip=1
iPLAS_SkipErrorCode=BSFO14;OTCH013
iPLAS_Site=PTB
iPLAS_ConvertErrorCode=1
iPLAS_ShowDialog=0

[SFIS]
SFIS_Enable=1
SFIS_LinkiPLAS=1

[System]
DebugMode=1
TestItemCodeFile={YOUR TESTITEM CODE FILENAME}
```

---

## 20. CSVReport 配置 (Ring 专用)

> 源: dbaccess2 v1.7+ (2021-08-05), ChienKuo 提供
> 用途: Ring 项目特殊需求, 额外产生特殊规格的 log 文件给客户参考

### 配置
```ini
[CSVReport]
CSVReport_Enable=1
CSVReport_LogFile={SAVE LOG FILENAME}
CSVReport_WhiteList=
CSVReport_ContactInfo={YOUR EMAIL ADDRESS}
CSVReport_ToHex=ItemA;ItemB;ItemC
```

### CSVReport_ToHex 使用方式 (ChienKuo 范例)
> RootfsUpgrade Sheet, Phase 4
> 要將記錄到 CSV 的字串先切分為幾個字串, 每個字串長度為 5
> 再使用 dll 轉換存到同一個 Reference

```
:FanDLL.ASCIITOHEX,"*(gDev1)"
:FanDLL.ASCIITOHEX,"*(gDev2)"
```

**说明**: `CSVReport_ToHex` 会将相同 test item name 的 text 拼接 (concat)。

### 20.1 SPC CSV 欄位產生行為（未正式文件化，2026-11-18 實測確認）

> 源: ZIRIS SUB 站實測 (2026-11-18), 非官方文件

**SPC CSV** (檔名格式 `Ziris$SUB_Test-v{version}c{checksum}_{date}-OFF.csv`) 的欄位產生規則：

**正常模式**（產生完整 CSV 欄位）：
```
ON (action) → Wait → capture → Wait → getwi(Ref+Vali) → OFF (action)
```
每個 item 產生一個 3 位 prefix 欄位（如 `064:Status LED Green On`），Ref 變數產生 4 位 prefix 欄位（如 `0680:StatusLED_Green_Wavelength`）。

**破壞模式**（CSV 欄位截斷）：
```
ON → Wait → capture → Wait → getwi(Ref+Vali) → CheckLimit(冗餘) → CheckLimit(冗餘) → OFF
```
在 Ref+Vali 量測 item 之後跟隨 CheckLimit item（用**相同變數 + 相同 limits** 重複驗證），會導致 Centimani CSV generator **停止包含該 @STEP 內後續 item 的欄位**。

**規則**：
1. `:CheckLimit` 不應跟隨一個已有 Validation 的量測 item 驗證同一變數
2. 冗餘 CheckLimit 對 pass/fail 判斷無貢獻（Vali 已擋住 fail 場景，CheckLimit 只在 pass 後執行 → 必然也 pass）
3. 標準 LED 量測模式：量測 item 只用 Ref+Vali，不需要額外 CheckLimit
4. 一旦 @STEP 內出現此模式，該 @STEP 中 CheckLimit 之後的所有 item 都不會出現在 SPC CSV

**確認方式**：對比正常 LED 段（如 Status LED Green 064/066/0680/069）vs 異常段的 xlsx 結構，找出多出的 CheckLimit item。

---

## 21. 编写 Excel 脚本 Checklist

### 新建 TestFlow.xlsx 前
- [ ] 确认项目名 / Station 名 (用于 DUTs sheet `Project$Station`)
- [ ] 列出所需 Connection (TCP/UDP/Uart/SSH/HTTP/APP/DLL:LibraryName)
- [ ] 列出所需 Instrument (对应 `1. study/Centimani instrument parameter -Ver1.65` 中的设备)
- [ ] 列出所需 Switch (若仪器需要共享)
- [ ] 确认 Global.ini 变量已定义 (LOAD_n, DUTIP_n, DCpwr, PCUART_n, DEVID_n, ...)
- [ ] 确认 TestItemCode 文件中已有所有 TestID

### 填写 Sheet 顺序
1. **Properties** — Version / Creator / FailCount
2. **Switch** — 列出所有 Switch 设备
3. **Instrument** — 列出所有仪器 (注意 Sub=1 标记, Functions 逗号分隔)
4. **DUTs** — 列出 DUT, 参数/连接/扫码配置
5. **Station sheet** — 按 Phase 顺序填写 (Pretest → Normal → End Test)
6. **Marco sheet** — 抽取可重用步骤 (可选)
7. **Index 列** — 新行留空, EditorScriptTool 自动生成

### 每行 Station sheet 检查
- [ ] Phase 值正确 (-1/0/1-96/97/98/99); 支持 `Phase:Phase Name` 别名
- [ ] ★ **Phase 连续性**: 列出所有 Phase 值, 确认从 0 到最大正数 Phase 无缺口 (Phase -1 不计); 未实现的 Phase 必须有 ExecMode=6 占位行, 否则 Centimani 会中断执行 (2026-09-05 实测教训)
- [ ] Title 格式 `(RunMode,)Title(,RetryCount)` 正确
- [ ] Marco 引用的 sheet 存在
- [ ] Instrument 引用的 Function 在 Instrument sheet Functions 列
- [ ] Send 语法符合 [§9](#9-send-列命令语法) 5 种类型之一
- [ ] Reply 用 `@` 包含或精确匹配, 不混用 `&&` / `||`; 用 `&&` 时判断条件设成包含(@)
- [ ] ★ **Reply 宽松匹配检查**: 若 Reply 用 `@#` (仅包含 `#`), 确认有保护机制 (EndPrompt/Prompt/Validation/下一行精确匹配)。连续两个 UART 命令产生相似输出时, 必须用 EndPrompt + Prompt + 精确 Reply `@#INFO#0#END#`, 否则会误匹配残留输出导致指令错误却 Pass。详见 [§23.2](#232-reply-宽松匹配--导致指令错误却-pass-critical)
- [ ] Ref 变量前缀: `$` 全局, 无 `$` 本地
- [ ] Validation 格式 `(KeyName,Type,DL,UL);...` 正确
- [ ] Waiting 单位是 ms
- [ ] ExecMode 附加参数 (如 `7:3,1000`) 正确; ExecMode 4 的 PassStep/FailStep 不能往回
- [ ] ★ **数据类型: 所有 16 列值必须是 String (文字) 类型**, 不能有 int/float; 否则 Centimani 报错 `無法將類型 'System.Double' 的物件轉換為類型 'System.String'`。重点检查: Phase (数字阶段)、Waiting (数字超时)、ExecMode (混合 int + `2:N`)。详见 [§23](#23-已知问题与陷阱-known-issues--gotchas)
- [ ] Description 符合 `{Category}#-#{Action}` 约定
- [ ] TestID 在 TestItemCode 文件存在 (必须是 Test Item Code 有设定的)
- [ ] Sub=1 设备成对使用 `:ObtainSubDevice` / `:ReleaseSubDevice`
- [ ] `:ObtainDevice` / `:ReleaseDevice` 成对使用
- [ ] `:Connect` / `:Disconnect` 成对使用
- [ ] `:ShowISN` 在 `:SfCheckRoute` 之前
- [ ] ★ Phase 97/98/99 重要 command 的 ExecMode 设 `3`, 避免前面 fail 导致 skip

### 变量引用检查
- `*$(VarName)` — 读 Global.ini (Settings→DUT/Instr/Switch, Scripts→Station; 确认变量存在)
- `*(VarName)` — 读脚本变量 (确认前序步骤已写入)
- `{n}` — station 参数 (确认 DUTs sheet Parameter 列有对应值; n 不能 ≥ 参数个数)
- `$VarName` — 全域變數, 不同 Title block 可使用
- VarName (无 $) — 區域變數, 同一 Title block 內保留

### INI 配置检查
- [ ] System.ini: NewFormatScriptFile / TestItemCodeFile / StationList / StationName 正确
- [ ] System.ini: SetScanFocus (多 DUT 时设 1) / CreateReport (设 1 自动生成 excel)
- [ ] SFIS: SFIS_Enable / SFIS_LinkiPLAS / SFIS_SkipSaveResultOnFail / SFIS_SaveError (PTSN=1/Pega=0)
- [ ] iPLAS: iPLAS_Enable / iPLAS_Site (PSZ/CNS/PTB/PTSN/XD) / iPLAS_ConvertErrorCode / iPLAS_EncryptedZip
- [ ] iPLAS: iPLAS_UploadFileTypes / iPLAS_SkipErrorCode (分号隔)
- [ ] Python: Python_Enable (需 dbaccess2 v1.8+) / Python_Remove
- [ ] YRsetting: Auto_Clear / Diff_Hrs / YR_Limit / YR_FileN
- [ ] CSVReport (Ring 专用): CSVReport_Enable / CSVReport_LogFile / CSVReport_ToHex

### 完成后
- [ ] 用 EditorScriptTool → Check MainScript 验证
- [ ] 用 EditorScriptTool → Gen CheckSum 签名
- [ ] 用 DebugLaunch.exe (DebugMode=1) 调试

---

## 22. 附录: 常用速查

### 内建 Command 速查
```
:Delay,"ms"
:ObtainDevice / :ReleaseDevice              (Release ExecMode 建议设 3)
:ObtainSubDevice,"name" / :ReleaseSubDevice  (Release ExecMode 建议设 3)
:Connect,"name" / :Disconnect,"name"         (Disconnect ExecMode 建议设 3)
:SetOprVal,"var","expr"               ($ 前缀=全局)
:SetCdtiVal,"var","cond","t","f"
:ShowISN,"*(ISN)"                     (★ SfCheckRoute 前必须)
:SfCheckRoute
:SfGetVersion,"ISN","type","idx","chk","chk2"
:SfSaveLinkData,"Key","Value"
:CheckLimit,"value","LL","UL","%f"
:ShowMessage,"msg" / :CloseMessage
:ShowConfirmBox,"msg","btn1;btn2;btn3"  (Reply 设为 PASS 按钮)
:FindIP,"MAC","timeout_ms","saveVar"
:GetVal,"*$KeyName"  (V1.1.8.34+ 支援 Global.ini 變數)
```

### Ref helper 速查
```
$var:WithinString,"left","right",idx
$var:rpString,"old","new"
$var:SubString,"idx","len"
$var:upString / $var:lwString
$var:getMAC / $var:getMAC2 / $var:getMAC3
$var:inMAC / $var:rmMAC
$var:Trim
$var:SplitString,"sep",idx
```

### Validation 速查
```
(Value,%f,Lower,Upper)         ; 浮点
(Value,%d,Lower,Upper)         ; 整数
(Value,%x,Lower,Upper)         ; 十六进制
(Value,%s,String,MatchString)  ; 字符串
(Value,%len,MinLen,MaxLen)     ; 长度
```

### Phase 速查
```
-1 = Disable
 0 = Pretest (不计 cycle time)
 1-96 = Normal
 97 = End Test (Power Off, Disconnect; 建议放 Release/reset)
 98 = End Pass
 99 = End Fail
 ★ 97/98/99 重要 command ExecMode 设 3
 ★ Phase 必须连续! 未实现的 Phase 用 ExecMode=6 占位, 否则中断执行
```

### ExecMode 速查
```
0 = Normal (失败停止)
1 = DirectRetryOnFail
2 = RetryFromPoint,2:RetryPoint
3 = Continue (★ 始终运行, 跳过失败; 用于 Release/Reset)
4 = Condition,4:PassStep,FailStep (不能往回)
5 = RunOnFail
6 = Skip
7 = Loop/Calibration,7:LoopStep,timeout
8 = NormalWhileSFISEnable
9 = DirectRetryWhileSFISEnable
```

### RunMode 速查 (Title 前缀)
```
0 = Normal (可省略)
1 = AlwaysRun
2 = Skip
3 = RunOnFail
```

### Utility 新增 API 速查 (v1.5+)
```
:Utility.GenDT,"yyyyMMddHHmmss"[,"UTC"]      ; 当前时间
:Utility.DiffDT,"fmt"[,"UTC"],"20220722163020"  ; 时间差 sec
:Utility.lsPCIP  ->  IP=乙太網路:...#10.196.161.121#...
:Utility.UUID  ->  32 码 UUID
:Utility.FindCOM / DiffCOM / GETCOM / GetChainCOM  ; COM port 操作
:Utility.SetEP,"path" / GetEP  ; 运行路径
:Utility.CRTDIR,"path" / LSDIR  ; 目录操作
:Utility.LPAD,"123","5","0"  ->  00123
:Utility.RPAD,"123","5","0"  ->  12300
:Utility.2Float,"12345","2"[,"divisor"]  ; 格式化小数
:Utility.GetDevID,"[1-1-4]","ATOLL-AB-IDP"  ; 取得 Device ID
:Utility.EXPROG,"exePath","args"  ; 判断/开启 程式
:Utility.ExFile,"D:\test.jpg"  ->  FileSize
:Utility.AHCONV,"A2H","ABC"  ; ASCII ↔ Hex
:Utility.MATH,"MAX","11|22|33","|","OFF"  ; MAX/MIN/AVG/Median/Mode/STDEV
:Utility.sChkSum,"CRC16MBHL","AA 13 88"  ->  AA 13 88 5C B6
:Utility.sChkSum,"CRC16MBLH","AA 13 88"  ->  AA 13 88 B6 5C
:Utility.IMEIAPI,"gIMEI","35755323000001"  ->  15 码含 check digit
:Utility.IMEIAPI,"veyIMEI","357553230000025"  ->  0:PASS, 1:FAIL
```

### DevUart 速查 (新增 v1.5/v1.64)
```
:Dev.AddAttribute,"CharMode,Hex"  ; 设定字符模式 (Text/Hex/Dec/Mix)
:Dev.AddAttribute,"COM,COM5"      ; 重新設定 COM port
:Dev.Send,"cmd,n,@reply,#,5000,true"  ; Send (newline r/n, check reply)
:Dev.Receive,"prompt,10000"       ; Receive
:Dev.SetVar,"name,value" / GetVar,"name" / clrVar
:Dev.Announce,"SAT1,init"         ; ★ 多机同步 (init/start/end)
:Dev.chkSync,"end"  ->  AnnCont=N  ; 检查是否都到达某状态
:Dev.chkFinal,"start"  ->  AnnCont=N  ; 检查是否还有某状态
:Dev.rmIndex,"SAT1"  ; 移除同步机数
:Dev.clrTable  ; 清除所有同步状态
```

### iPLAS 关键参数速查
```
iPLAS_Enable=1                    ; 开启上传
iPLAS_Site=PTB                    ; PSZ/CNS/PTB/PTSN/XD
iPLAS_ConvertErrorCode=1          ; ErrorCode 轉換 (v1.5+)
iPLAS_EncryptedZip=1              ; 加密 (密码 Barrel#666666)
iPLAS_SkipErrorCode=BSFO14;OTCH013  ; 不上传的 ErrorCode
iPLAS_UploadFileTypes=log;ini;ct  ; 上传副档名
iPLAS_UploadValidInSeconds=600    ; 10 分钟内
iPLAS_ShowDialog=1                ; MessageBox 提示
SFIS_LinkiPLAS=1                  ; iPLAS 绑定 SFIS_Enable
Python_Enable=1                   ; 内嵌 Python (v1.8+)
```

---

## 23. 已知问题与陷阱 (Known Issues & Gotchas)

本节记录实际开发中遇到的 Centimani 平台陷阱与解决方案，避免重复踩坑。

### 23.1 Excel 单元格数据类型必须全为 String (CRITICAL)

**现象**: Centimani 加载 TestFlow.xlsx 时报错：
```
Start to load RGBB_TEST's script...
LoadNewFormatScript occurs exception!!!
無法在 ExecMode 資料行中儲存 <2:2>。需要的型別是 Double。
```
或：
```
無法將類型 'System.Double' 的物件轉換為類型 'System.String'。
```

**根因**: Station Sheet 的单元格存在 **int/float 值** (如 Phase=0, Waiting=5000, ExecMode=0/1/8)，Excel 内部存为 Double。Centimani 读取时期望 String，遇到 Double 报错。即使 `number_format='@'` (文本格式)，Excel 仍保留值的原始类型。

**陷阱点**: ExecMode 列尤其容易出问题——因为它常混合 int (`0`, `1`, `3`, `8`) 和 str (`'2:2'`, `'2:1'`, `'4:3,2'`)。当列里有 int 值时，Excel 把整列当 Double 处理，遇到 `'2:2'` 字符串就无法转换。

**影响列 (实测)**:
| 列 | 常见 int 值 | 应转为 |
|---|---|---|
| Phase | `0`, `1`, `2`... (阶段号) | `'0'`, `'1'`, `'2'`... |
| Waiting | `5000`, `10000` (超时 ms) | `'5000'`, `'10000'` |
| ExecMode | `0`, `1`, `3`, `8` | `'0'`, `'1'`, `'3'`, `'8'` |
| Index | (openpyxl 生成时已是 str) | 已正确 |

**正确做法 (openpyxl 写入)**:
```python
# ❌ 错误: 直接写 int
ws.cell(row=r, column=2).value = 0           # Phase
ws.cell(row=r, column=13).value = 5000       # Waiting
ws.cell(row=r, column=14).value = 1         # ExecMode

# ✅ 正确: 全部转 str
ws.cell(row=r, column=2).value = '0'
ws.cell(row=r, column=13).value = '5000'
ws.cell(row=r, column=14).value = '1'
ws.cell(row=r, column=14).value = '2:2'      # ExecMode 附加参数
```

**正确做法 (Excel 手动编辑)**:
1. 选中整列 → 设置单元格格式为"文本"
2. 或在输入数字前加单引号 `'` (如 `'0`)

**修复脚本 (openpyxl + Excel COM)**:
```python
import openpyxl
wb = openpyxl.load_workbook(xlsx, data_only=False)
ws = wb[sheet]
for r in range(2, ws.max_row + 1):
    for c in range(1, 17):
        cell = ws.cell(row=r, column=c)
        if cell.value is not None and isinstance(cell.value, (int, float)):
            cell.value = str(cell.value)
wb.save(temp)
# Excel COM 重新存储确保格式正确
excel.Workbooks.Open(temp).SaveAs(xlsx, FileFormat=51)
```

**验证方法**:
```python
wb = openpyxl.load_workbook(xlsx)
ws = wb[sheet]
for r in range(2, ws.max_row + 1):
    for c in range(1, 17):
        v = ws.cell(row=r, column=c).value
        if v is not None and not isinstance(v, str):
            print(f"❌ Row {r} Col {c}: {type(v).__name__} = {repr(v)}")
```

**案例 (2026-08-18)**:
- 文件: `TestFlow-20260803_Ziris_RGBB_EVT.xlsx` (RGBB_TEST sheet)
- 问题: Phase 列 14 个 int + Waiting 列 17 个 int + ExecMode 列混合 int/str
- 报错: 先 `無法在 ExecMode 資料行中儲存 <2:2>` → 修 ExecMode 后变 `無法將類型 'System.Double'`
- 修复: 全 16 列 int/float → str，共 31 个值
- 对照正常脚本: `TestFlow-20260720_Ziris_SUB_TEST_EVT.xlsx` (SUB_TEST) 全列为 str，无此问题

**陷阱: number_format `General` 导致 `@` 开头内容被当公式 (2026-08-30)**:

**现象**: openpyxl `insert_rows()` 插入的新行继承 `General` 格式。若 Reply 列填 `@0.0.0.14a` 等以 `@` 开头的字串, Excel 打开时报"公式有问题"。

**根因**: Excel 365 的 `@` 是隐式交叉运算符 (spill operator)。`General` 格式下 Excel 尝试解析 `@` 开头内容为公式 → 报错。文本格式 `@` 下则不解析, 直接当文本显示。

**与 §23.1 的区别**: §23.1 是 int/float 值被 Excel 存为 Double 导致 Centimani 报错; 本陷阱是 number_format 不对导致 Excel 自身报公式错误。两者独立。

**修复 (openpyxl)**:
```python
# insert_rows 后, 新行所有 cell 默认为 General 格式
# 必须手动设为文本格式 '@' (与原有行一致)
ws.insert_rows(14)
for c in range(1, 17):
    ws.cell(row=14, column=c).number_format = '@'
```

**验证方法**:
```python
for r in range(2, ws.max_row + 1):
    for c in range(1, 17):
        cell = ws.cell(row=r, column=c)
        if cell.value is not None and cell.number_format != '@':
            print(f"⚠️ R{r} Col{c}: fmt={cell.number_format} (应为 @)")
```

**案例 (2026-08-30, XFUPLOAD)**:
- 文件: `TestFlow-20260811_Ziris_MB_XFUPLOAD.xlsx` (MB_XFUPLOAD sheet)
- 问题: R14 (版本检查行, `insert_rows` 插入) Reply=`@0.0.0.14a`, number_format=`General` → Excel 报公式错误
- 修复: R14 + R19-R30 (所有 insert_rows 新增行) 共 28 个 cell 的 number_format → `@`
- 对照: 原有行 (R2-R13) 全为 `@` 格式, 无此问题

---

### 23.2 Reply 宽松匹配 (`@#`) 导致指令错误却 Pass (CRITICAL)

**现象**: DUT 指令执行错误 (返回 `#INFO#-1#END#`)，但 Centimani 判定 Pass，测试继续执行。

**根因**: Reply 列用 `@#` (包含 `#`) 过于宽松。如果前一个命令的输出残留 `#INFO#0#END#`，下一个命令的 Reply `@#` 会匹配到残留，即使当前命令失败 (`#INFO#-1#END#`) 仍判定 Pass。

**误匹配三条件** (同时满足才会发生):
1. 两个**连续的 UART 命令** (中间无 Prompt 隔离)
2. 两个命令产生**相似输出** (都输出 `#INFO#0#END#`)
3. 后一个命令 Reply 用 `@#` 或 `@#INFO#0#END#` 但无 Prompt 保护

**典型案例 (2026-08-19, RGBB_TEST)**:
```
R24 (Record): UART@diag audio test -o /data/test1.wav
              Reply=@#INFO#0#END#  EndPrompt=#INFO#0#END#
              → DUT 输出残留 #INFO#0#END# 在 buffer 中

R25 (Playback): UART@diag audio play -i /data/test1.wav   ← 指令错误 (-i 是 Lory 格式, Ziris 不支持)
                Reply=@#                                    ← 宽松匹配, 匹配到 R24 残留的 #INFO#0#END#
                → Centimani 判定 Pass, 实际 DUT 返回 #INFO#-1#END# (失败)
```
- 生产日志结果: PASS 但 MIC0/MIC1 录音实际失败 (`wav_play: invalid option -- 'i'`)
- Root cause: Centimani 匹配到 Record 残留 → 误判 Pass

**修复方案 (三件套)**:
| 列 | Record 行 | Playback 行 | 作用 |
|---|---|---|---|
| **EndPrompt** | `#INFO#0#END#` (确保 Record 完全输出) | (空) | 阻塞直到 Record 完成, 防残留 |
| Prompt | (空) | `@/ # ` (等待 shell prompt) | 清空 buffer, 隔离前后命令 |
| Reply | `@#INFO#0#END#` (精确匹配成功码) | `@#INFO#0#END#` (精确匹配) | 避免宽松 `@#` 误匹配 |

**EndPrompt vs Prompt 区别** (详见 [§6](#6-station-sheet-列定义)):
- **EndPrompt** (col I): 当前命令完成后, 等待此字符串出现 → 确保命令完整结束
- **Prompt** (col L): 发送下一个命令前, 等待此 prompt → 清空 buffer, 隔离前后命令

> **★ EndPrompt 机制澄清 (2026-08-29, 架构师确认)**:
>
> 1. **Reply 匹配成功 → 立即终止等待** (不等 EndPrompt, 不等 timeout)。所以 EndPrompt 不影响速度 — 有无 EndPrompt, 只要 Reply 匹配上都会立刻结束。
> 2. **EndPrompt 的作用**: 看到 EndPrompt 字串 → 视为回覆完成 (作为 Reply 之外的另一个终止条件, 可在 Reply 没匹配上时提早结束等待, 减少等满 timeout 的时间)。
> 3. **Reply 与 EndPrompt 同值时 → 验证层面冗余** (架构师确认)。Reply 已能精确匹配成功, EndPrompt 同字串不增加额外验证信息。
>
> **RGBB 20260828 实测结论**: 移除 Record 行 (Index 022/028/032) 的 EndPrompt=`#INFO#0#END#` 后 (Reply 已是 `@#INFO#0#END#`, 同值冗余), 紧跟的 Mute 行 (Index 023) 虽用宽松 `@#`, 但产线实测**无误判**。
>
> **注意**: §23.2 上方"典型案例"中"Record 输出残留 #INFO#0#END# 在 buffer"的精确机制 (Reply 匹配是否消费 buffer / EndPrompt 是否消费 buffer / 命令切换时 buffer 是否自动清) 仍需进一步向架构师确认。当前结论以实测为准: **后一命令若用精确 Reply (非 `@#`), 即使前行移除 EndPrompt 也不会误匹配**。
>
> **判断流程** (是否需要 EndPrompt):
> ```
> 后一命令 Reply 是否为宽松 @# (仅含 #)?
>   ├─ 是 → 前行建议设 EndPrompt 或本行设 Prompt 隔离 (防残留误匹配)
>   └─ 否 (精确 Reply) → EndPrompt 可省略 (验证冗余, 不影响速度)
> ```

**安全 Reply 模式 (按场景)**:

| 场景 | 安全 Reply | 依赖保护 |
|---|---|---|
| 连续 UART + 后行宽松 `@#` | 前行加 EndPrompt + 后行加 Prompt | 隔离防残留误匹配 |
| 连续 UART + 后行精确 Reply | 精确 Reply (如 `@#INFO#0#END#`) | 无需 EndPrompt (验证冗余, 不影响速度) |
| `rm file.wav` 清理命令 | `@#` | 无需保护 (失败不影响测试) |
| `diag xxx` + 字符串确认 | `@specific_string&&@#` | specific_string 先验证 |
| `diag xxx` + Validation 数值检查 | `@#` + Validation | Validation 兜底 |
| `diag xxx` + 下一行精确匹配 | `@#` + 下一行 `@precise_value` | 下一行卡关 |
| Setup `UART@\r\n` | `@#` + EndPrompt `#` | EndPrompt 隔离 (后行无 Reply 时用 EndPrompt 提早终止) |

**审计方法**:
```python
# 检查所有 Reply=@# 但无 EndPrompt/Prompt/Validation 保护的行
for r in range(2, ws.max_row+1):
    reply = ws.cell(row=r, column=8).value or ''
    send = ws.cell(row=r, column=7).value or ''
    endp = ws.cell(row=r, column=9).value or ''
    prompt = ws.cell(row=r, column=12).value or ''
    val = ws.cell(row=r, column=11).value or ''
    if '@#' in reply and '#INFO#' not in reply and '#END#' not in reply:
        if not endp and not prompt and not val:
            print(f"⚠️ R{r}: Reply={reply}, Send={send} → 无保护, 需确认")
```

**编辑 Station 检查清单**:
- [ ] 检查所有 `@#` Reply 行是否有保护 (EndPrompt/Prompt/Validation/下一行精确匹配)
- [ ] 连续两个 UART 命令产生相似输出时, 必须用 EndPrompt + Prompt + 精确 Reply
- [ ] `@#` 仅用于: rm 清理 / setup 空格 / 有 `@specific&&` 双重验证 / 有 Validation 兜底
- [ ] 生产日志中若 PASS 但 DUT 报错, 优先检查 Reply 是否过于宽松

**案例 (2026-08-29, XFUPLOAD wget)**:
```
R15 (wget): TCP1@wget http://.../ifsOta_0.0.0.14a.bin.gz -O /other/ifs0ta.bin.gz\r\n
            Reply=@#  ← 宽松匹配, DUT 下载中途回 ~ # 就匹配到
            → 下载只到 22% 就判定 Pass, 立刻执行下一行 otaunpack
            → otaunpack 解压不完整文件 → ErrId:1, block 3 read error!

修复: Reply=@100% (等下载进度条到 100% 才 Pass) + timeout 加大到 120000
```
> **教训**: 长时间下载/刷写命令**不能用 `@#`**。必须用命令完成时的特征字串 (如 `@100%`, `@OTA UPGRADE STATUS: 0`) 作为 Reply, 并设足够大的 timeout。

---

### 23.3 openpyxl 保存产生 inlineStr 格式 — NPOI 读取为空 (CRITICAL)

**现象**: 用 openpyxl 编辑 TestFlow.xlsx 后，Centimani 加载报错：
```
No any DUT is set
```
或 Station Sheet 所有字符串读出来都是空。

**根因**: openpyxl 保存 xlsx 时，如果原文件没有 `xl/sharedStrings.xml`，会把所有字符串 cell 存为 `t="inlineStr"` (内联字符串)，而非标准的 `t="s"` (共享字符串引用)。

- **openpyxl 能读 inlineStr** → 你用 openpyxl 检查文件内容一切正常
- **NPOI (Centimani 用的库) 不支持 inlineStr** → 读出所有字符串为空 → "No any DUT is set"

**诊断方法**:
```python
import zipfile
with zipfile.ZipFile(xlsx, 'r') as z:
    has_shared = 'xl/sharedStrings.xml' in z.namelist()
    inline_count = 0
    for name in z.namelist():
        if name.startswith('xl/worksheets/sheet') and name.endswith('.xml'):
            content = z.read(name).decode('utf-8')
            inline_count += content.count('t="inlineStr"')
    print(f'sharedStrings.xml: {has_shared}')
    print(f'inlineStr cells: {inline_count}')
    # inlineStr > 0 → 需要转换
```

**陷阱**: Excel "另存为" 和 openpyxl `wb.save()` 都**不会自动转换** inlineStr → sharedStrings。必须在 XML 层面手动处理。

**修复 (XML 层面转换)**:
```python
import zipfile, shutil
from xml.etree import ElementTree as ET

src = 'TestFlow.xlsx'
tmp = src + '.tmp'
NS = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
      'ct': 'http://schemas.openxmlformats.org/package/2006/content-types',
      'pr': 'http://schemas.openxmlformats.org/package/2006/relationships'}

shared_strings, string_index = [], {}
def get_or_add(val):
    if val in string_index: return string_index[val]
    idx = len(shared_strings)
    shared_strings.append(val); string_index[val] = idx
    return idx

with zipfile.ZipFile(src, 'r') as zin:
    file_data = {n: zin.read(n) for n in zin.namelist()}

for name in list(file_data):
    if name.startswith('xl/worksheets/sheet') and name.endswith('.xml'):
        tree = ET.fromstring(file_data[name])
        changed = False
        for c in tree.iter(f'{{{NS["main"]}}}c'):
            if c.get('t') == 'inlineStr':
                is_elem = c.find(f'{{{NS["main"]}}}is')
                val = ''
                if is_elem is not None:
                    texts = [t.text for t in is_elem.iter(f'{{{NS["main"]}}}t') if t.text]
                    val = ''.join(texts) if texts else ''
                    c.remove(is_elem)
                v = ET.SubElement(c, f'{{{NS["main"]}}}v')
                v.text = str(get_or_add(val))
                c.set('t', 's')
                changed = True
        if changed:
            file_data[name] = ET.tostring(tree, encoding='UTF-8', xml_declaration=True)

# 生成 sharedStrings.xml
ss = ET.Element(f'{{{NS["main"]}}}sst', {'count': str(len(shared_strings)), 'uniqueCount': str(len(shared_strings))})
for s in shared_strings:
    si = ET.SubElement(ss, f'{{{NS["main"]}}}si')
    t = ET.SubElement(si, f'{{{NS["main"]}}}t')
    t.text = s; t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
file_data['xl/sharedStrings.xml'] = ET.tostring(ss, encoding='UTF-8', xml_declaration=True)

# 更新 [Content_Types].xml 和 workbook.xml.rels (添加 sharedStrings 引用)
# (详见完整脚本)

with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
    for name, data in file_data.items():
        zout.writestr(name, data)
shutil.move(tmp, src)
```

**预防**: 每次 openpyxl 编辑后，**必须**检查并转换 inlineStr。建议将转换步骤封装为固定后处理函数。

**案例 (2026-08-29, XFUPLOAD)**:
- 文件: `TestFlow-20260813_Ziris_MB_XFUPLOAD.xlsx`
- 问题: 用户用其他工具创建，产生 inlineStr 格式
- 报错: `No any DUT is set` (NPOI 读 DUTs sheet 全空)
- 修复: XML 层面转换 155 个 inlineStr → sharedStrings
- 注意: 空 inlineStr cell (无 `<is>` 子元素的 `t="inlineStr"`) 也需处理

**★ openpyxl 保存的其他副作用与 Excel COM 重存 (2026-08-30)**:

openpyxl 保存的 xlsx 除了 inlineStr 问题外, 还有以下副作用, 导致 Excel 打开时行为异常:

| 问题 | 症状 | 根因 |
|------|------|------|
| 缺 `Ignorable` 命名空间属性 | Excel 编辑时随机产生超链接、多回车 | openpyxl 不写 `mc:Ignorable` 属性, Excel 365 打开时部分扩展功能异常 |
| 缺 `x14ac` 命名空间 | 同上 | openpyxl 不声明 `x14ac` (Excel 2010 兼容命名空间) |
| number_format 默认 General | `@` 开头内容被当公式报错 | `insert_rows()` 新行继承 General 格式 (详见 §23.1) |

**根本修复: openpyxl 改完后用 Excel COM 重新 SaveAs**

openpyxl 只负责数据修改, 保存后用 Excel COM 重写一次文件, 让 Excel 原生格式化所有 XML 属性:

```python
import win32com.client, shutil

def excel_resave(src):
    """openpyxl 保存后用 Excel COM 重存, 消除 openpyxl 副作用"""
    temp = src + '.excel_tmp'
    excel = win32com.client.Dispatch("Excel.Application")
    excel.Visible = False
    excel.DisplayAlerts = False
    try:
        wb = excel.Workbooks.Open(src)
        wb.SaveAs(temp, FileFormat=51)  # 51 = xlOpenXMLWorkbook (.xlsx)
        wb.Close(False)
    finally:
        excel.Quit()
    shutil.move(temp, src)
```

**验证 Ignorable 属性**:
```python
import zipfile, re
with zipfile.ZipFile(src, 'r') as z:
    for name in z.namelist():
        if name.startswith('xl/worksheets/sheet') and name.endswith('.xml'):
            content = z.read(name).decode('utf-8')
            ns = re.search(r'<worksheet[^>]*>', content)
            has_ignorable = ns and 'Ignorable' in ns.group(0)
            print(f'{name}: Ignorable={has_ignorable}')
            break
# openpyxl 保存: Ignorable=False
# Excel 原生保存: Ignorable=True
```

**标准后处理流程 (openpyxl 编辑 → Excel 原生)**:
```
1. openpyxl 编辑 (insert_rows / 写值 / 改格式)
2. wb.save() 保存
3. convert_inline.py (inlineStr → sharedStrings, NPOI 兼容)
4. excel_resave.py (Excel COM 重存, 消除 Ignorable/超链接/回车副作用)
5. EditorScriptTool 签名
```

> **注意**: Excel COM 需要 Windows + 安装 Excel。`excel_resave` 会打开 Excel 进程, 确保运行时没有其他 Excel 实例占用文件。

---

### 23.4 Ziris DUT 无 SSH — 使用 TCP/telnet 连接 (IMPORTANT)

**现象**: Ziris DUT (ETH mode) 只有 telnetd (port 23)，没有 SSH daemon (sshd/dropbear)。用 SSH Connection 连接报 `由于目标计算机积极拒绝，无法连接。` (TCP RST, port 22 关闭)。

**与 Lory 的差异**:
| | Lory | Ziris |
|---|---|---|
| DUT SSH daemon | 有 (sshd, port 22) | **无** |
| DUT telnet daemon | 无 | 有 (telnetd, port 23) |
| Connection Type | `SSH` | **`TCP`** |
| Connection Name | `ISP` | **`TCP1`** |
| 指令前缀 | `ISP@` | **`TCP1@`** |
| 自动登录 | 框架用 Connection string 中的 User 自动登录 | **手动发 root** |

**Ziris TCP 连接配置 (DUTs sheet)**:
```
Connection1: "TCP","TCP1","*$(PCIP_1),*$(DUT_IP),23,60000,10000"
```
- Type=`TCP`, Name=`TCP1`, Port=23 (telnet)
- 不需要 Connection2 (单一 TCP 连接)

**登录流程 (Station Sheet)**:
```
Index 005: :Connect,"TCP1"                    ExecMode=2:0
Index 006: :Delay,"500"                       ExecMode=0
Index 007: TCP1@\r\n         Reply=@Ziris login:   ExecMode=2:1  ← 发空行, 等 login prompt
Index 008: TCP1@root\r\n     Reply=@#              ExecMode=2:1  ← 发 root, 等 shell prompt (~ #)
```

**关键模式**:
1. Connect 后先 `:Delay,"500"` 等 telnetd 准备好
2. 先发 `TCP1@\r\n` (空行) 确认收到 `Ziris login:` prompt
3. 再发 `TCP1@root\r\n` 登录, 等待 `~ #` (Reply=`@#`)
4. ExecMode 用 `2:1` (自动重试 1 次)

**reboot 后重新连接**:
```
:Disconnect,"TCP1"           ← reboot 前断开
:Delay,"5000"                ← 等 reboot
:Connect,"TCP1"               ← 重新连接
:Delay,"500"
TCP1@\r\n     Reply=@Ziris login:   ← 再次确认 login prompt
TCP1@root\r\n Reply=@#              ← 再次登录
```

**范本文件**: `Test_TestFlow_Arlo_Ziris_StreamingStetup_EV1-20260804.xlsx` (Streaming sheet)
- DUTs: Connection1=`"TCP","TCP1","*$(PCIP),*$(DUTIP),23,60000,10000"`
- Station: 用 `TCP1@` 前缀, Delay 500 + check login + root 三步登录

**诊断 DUT 是否有 SSH**:
```sh
# 通过 telnet 进 DUT 后执行:
which sshd        # 无输出 = 没有 SSH daemon
which dropbear    # 无输出 = 没有 dropbear
ps | grep -E 'ssh|dropbear|telnet'  # 看 telnetd PID
netstat -tlnp 2>/dev/null | grep -E '22|23'  # 看哪些端口在监听
```

**案例 (2026-08-29, XFUPLOAD)**:
- DUT: Ziris, ETH mode, 只有 telnetd (PID 748), 无 sshd/dropbear
- 原 Connection: `"SSH","ISP","...port 22..."` → 连接被拒 (TCP RST)
- 修复: 改用 `"TCP","TCP1","...port 23..."` + 手动 root 登录
- 对比: Lory 的 DUT 有 sshd, 所以 Lory_Upgrade 脚本用 SSH 能直接跑

### 23.5 Station sheet A1 表头必须是 `Index_1003` — 改动即 "序列未包含項目" (CRITICAL)

**现象**: Centimani 加载 TestFlow.xlsx 失败（站别 `doe log\` 下日志）：
```
LoadNewFormatScript occurs exception!!!
序列未包含項目
Load Test_TestFlow_XXX.xlsx Fail !
Please check file's contents
```

**根因**: Station sheet 的 A1（Index 列表头单元格）不是普通表头名，而是固定值 `Index_1003`。LoadNewFormatScript 按该单元格识别 Index 列；A1 被误改成其他值（2026-09-17 Acoustic 实测被改成 `-01`）后，加载器找不到 Index 列 → .NET LINQ `First()` 对空序列抛 `序列未包含項目`（Sequence contains no elements）。

**与 §23.1 的区别**: §23.1 是 int/float 类型错误（报 "需要的型別是 Double"）；本条 A1 表头值错误时 XML 层/全 String 类型检查全部正常也会中招，报错文案完全不同。

**修复**: A1 改回 `Index_1003` 即可加载（2026-09-17 用户实测确认）。

**排查路径**: 站别 `doe log\` 错误日志 → `verify_xlsx.py --xml-only` 排除 openpyxl 副作用 → 检查 A1 表头值。

**案例 (2026-09-17, Acoustic)**:
- 文件: `Test_TestFlow_Arlo_Ziris_Acoustic_EV1_20260917.xlsx`（ACOUSTIC_TEST sheet）
- 对照: 0916 备份 A1=`Index_1003`（可加载），0917 A1=`-01`（加载失败）
- 修复实测: 用户改回 `Index_1003` 后恢复正常；知识库侧同批套用（2026-09-17 马达移位批次）

---

## 24. 测试方案实例 (Test Recipe Templates)

本节记录可复用的测试方案模板，来自实际项目脚本 (Lory MB_PR / Lory_Function)，供未来直接调用或复制到新脚本。

### 24.1 FEASA LED 自动量测方案 (Ring LED Status) — ⚠️ 波長量測已被 §24.5 取代 (HSL 顏色判定法僅存檔參考)

**来源**: `TestFlow-Lory_Function_20260531_MP_310_wifiLoad.xlsx` (FUNCTION_TEST, R55-R75)
**适用**: 多颗 Ring LED 颜色检测，用 FEASA LED analyzer 自动读 RGB → 转 HSL 判定颜色合格性
**场景**: EVT2 RGBB_TEST_EVT2 的 Ring LED Status 自动量测

#### Instrument 配置

| Name | Sub | ControlDLL | Settings | Functions | Version | Desc |
|---|---|---|---|---|---|---|
| FeasaLED | (无) | LED_analyser.dll | `*$(FEASA_COM),03` | LED_Test | 2.1.2.0 | Feasa LED analyser |

- `*$(FEASA_COM)` 来自 Global.ini，是 FEASA 设备的 COM port
- `,03` = 3 通道 (实际探头数依设备)

#### DUT 命令 (Turn ON/OFF LED)

```
# Turn ON Ring LED (Ziris 用 UART@, Lory 用 ISP@)
UART@diagc -w gpio pwm 3 100\r\n     # Ziris
ISP@diagc -w gpio pwm 3 100\r\n      # Lory (原版)

# Turn OFF
UART@diagc -w gpio pwm 3 0\r\n       # Ziris
ISP@diagc -w gpio pwm 3 0\r\n        # Lory
```

#### 量测流程模板 (6 颗 LED 循环)

每颗 LED 3 步骤: `:Dev.RGB` 读取 → `:Utility.RGB2HSL` 转换 → `:Utility.StringScan` 解析 + 判定

```
Row N+0: :Dev.RGB,"0X"                                      # X=LED编号(01-08)
         Ref=wLEDR;wLED_G;wLED_B;                             # 3个变量存RGB
         ExecMode=2:0                                         # 失败从本步重试
         Description=FEASA#-#Check LED_WN
         TestID=IOLE015

Row N+1: :Utility.RGB2HSL,"*(wLEDR)","*(wLED_G)","*(wLED_B)"
         Ref=hslWhite                                          # HSL结果变量
         ExecMode=1
         Description=PC#-#Convert RGB to HSL
         TestID=IOLE015

Row N+2: :Utility.StringScan,"*(hslWhite)","-%f-%f-%f"
         Reply=@
         Ref=hWhiteN;sWhiteN:rpString,"-","";lWhiteN:rpString,"-","";
         Validation=(hWhiteN,%f,110,130);
                    (sWhiteN,%f,0.31,0.5);
                    (lWhiteN,%f,0.36,0.42);
         ExecMode=1                                            # 最后一颗LED设2:N (N=重试起点)
         Description=DUT#-#Show HSL Value
         TestID=IOLE015
```

#### 判定标准 (白光)

| 维度 | 变量 | 下限 | 上限 | 说明 |
|---|---|---|---|---|
| Hue (色相) | `hWhiteN` | 110 | 130 | 白光色相范围 |
| Saturation (饱和度) | `sWhiteN` | 0.31 | 0.5 | 低饱和度偏白 |
| Lightness (亮度) | `lWhiteN` | 0.36 | 0.42 | 亮度范围 |

> 最后一颗 LED 的 `StringScan` 行 ExecMode 设为 `2:N` (N=同 Title block 重试起点), 失败时回退到首颗 LED 重新量测。

#### LED 编号对照 (实测)

Lory_Function 原版用 `01,02,03,04,05,08` (6 颗, 跳过 06/07)。新项目依实际 LED 布局调整。

#### TestID 映射

| TestID | 用途 |
|---|---|
| `IOLE015` | FEASA LED 检测 (RGB 读取+HSL 转换+判定) |
| `NUOP007` | Turn ON LED_W (DUT 命令) |
| `NUVO020` | Turn OFF LED_W (DUT 命令) |
| `B7PL025` | Delay/Wait 步骤 |

#### 完整 Row 模板 (可直接复制)

```
# === Phase: Ring LED Status ON ===
# 1. Turn ON
Send=UART@diagc -w gpio pwm 3 100\r\n   Reply=@OK    ExecMode=1   TestID=NUOP007   Desc=DUT#-#Turn ON LED_W

# 2. Delay
Send=:Delay,"300"                        Reply=0       Waiting=1000 ExecMode=0   TestID=B7PL025   Desc=Wait

# 3. 6颗LED循环 (LED_W1..LED_W6, 编号 01,02,03,04,05,08)
#    每颗: :Dev.RGB → :Utility.RGB2HSL → :Utility.StringScan + Validation
#    最后一颗 ExecMode=2:N

# 4. Turn OFF
Send=UART@diagc -w gpio pwm 3 0\r\n     Reply=@OK    ExecMode=1   TestID=NUVO020   Desc=DUT#-#Turn OFF LED_W
```

---

### 24.2 NI6008 DAQ MIC 频率量测方案

**来源**: `TestFlow-20260326_Lory_MB_PR 1.xlsx` (MB_TEST, R97-R109, Phase 7)
**适用**: MIC 录音后用 NI6008 DAQ 分析频率 (1kHz Tone 频率判定)
**场景**: EVT2 RGBB_TEST_EVT2 的 MIC 自动量测

#### Instrument 配置

| Name | Sub | ControlDLL | Settings | Functions | Version | Desc |
|---|---|---|---|---|---|---|
| NI6008-2 | 1 | DaqUSBNi.dll | `*$(DAQ_2)` | Voltage,Freq,RMS | 1.1.2.0 | DAQ device NI6008/9 |

- `Sub=1` = Sub-device, 须用 `:ObtainSubDevice` / `:ReleaseSubDevice` 配对
- `*$(DAQ_2)` = DAQ 设备 ID, 来自 Global.ini
- Functions: `Voltage` (电压), `Freq` (频率), `RMS` (均方根)

#### DUTs Connection 配置 (AudioConsole)

```
Connection: "APP","AudioConsole","cmd.exe,1,5000,"
```
- Type=`APP` (应用程序)
- 超时 5000ms
- 用于执行 PC 端音频播放命令

#### Global.ini 变量

```ini
DAQ_2=DevX              # NI6008-2 设备 ID
SPK_INDEX=0             # PC 喇叭索引
PC_SPK_Volume_Record=1.0 # PC 喇叭音量
savePath=/tmp            # DUT 录音保存路径
DUT_COM=COMX            # DUT UART COM port
```

#### 量测流程模板 (13 步骤)

```
# 1. 取得 NI6008-2
Send=:ObtainSubDevice,"NI6008-2"     Reply=0   ExecMode=0   TestID=B7PL025   Desc=ObtainDevice

# 2. 连接 AudioConsole (PC端音频控制台)
Send=:Connect,"AudioConsole"          Reply=0   ExecMode=1   TestID=B7PL025   Desc=PC#-#Connect AudioConsole

# 3. DUT 开启 Speaker
Send=UART@gpio AUD_AMP_EN high\r\n     Reply=@gpio-20 out 1   ExecMode=1   TestID=NUAU002   Desc=Golden#-#Turn On Speaker

# 4. DUT 启动 Media Server
Send=UART@start_mediaserver.sh\r\n    Reply=@exec function pass.||@prog_mediaserver is already running.   ExecMode=1   TestID=IPIO00Z   Desc=DUT#-#Start Media Server

# 5. DUT 设置麦克风增益
Send=UART@diag audio aigain 5\r\n      Reply=@ai dpga gain Vol 5   ExecMode=1   TestID=IPIO00Z   Desc=DUT#-#Set Microphone Gain

# 6. PC 播放 1kHz Tone (20s wav, SPK_INDEX指定喇叭)
Send=AudioConsole@cmd /c .\Audio_play_duration\Audio_play_duration.exe .\Audio_play_duration\1k_20s.wav *$(SPK_INDEX) 1.0 *$(PC_SPK_Volume_Record) 10\r\n
ExecMode=1   TestID=NBAO003   Desc=SPEAKER#-#Play 1k Tone

# 7. DUT 录音 (5秒, Waiting=10000ms)
Send=UART@diag audio record /tmp/test.wav 5\r\n   Reply=@get 5 sec audio data   Waiting=10000   ExecMode=1   TestID=ADOT003   Desc=DUT#-#Mic Record

# 8. 等待录音完成
Send=:Delay,"6000"                      Reply=0   ExecMode=0   TestID=B7PL025   Desc=Wait

# 9. 检查录音文件存在 (失败从步骤7重试)
Send=UART@ls /tmp/\r\n                  Reply=@test.wav   ExecMode=2:7   TestID=OTFX095   Desc=DUT#-#Check File Existence

# 10. DUT 播放录音
Send=UART@diag audio play 5 *$(savePath) 5\r\n   Reply=@set speaker gain 5   ExecMode=1   TestID=NBAO002   Desc=DUT#-#Play Recorded 1k Tone

# 11. NI6008-2 频率分析 (核心步骤, Waiting=7000ms, ExecMode=2:2 失败从步骤2重试)
Send=:sDev.FREQ,"DIFF,6000,0"           Reply=0
Ref=1kFreq
Validation=(1kFreq,%d,900,1100);        # 频率 900-1100 Hz (1kHz ±10%)
Waiting=7000   ExecMode=2:2   TestID=NUVO007   Desc=Dev#-#AMP Frequency Check

# 12. 释放 NI6008-2 (ExecMode=3 始终运行)
Send=:ReleaseSubDevice                 Reply=0   ExecMode=3   TestID=B7PL025   Desc=ReleaseDevice

# 13. 断开 AudioConsole (ExecMode=3)
Send=:Disconnect,"AudioConsole"        Reply=0   ExecMode=3   TestID=B7PL025   Desc=PC#-#Close AudioConsole
```

#### 判定标准

| 指标 | 变量 | 下限 | 上限 | 说明 |
|---|---|---|---|---|
| 频率 | `1kFreq` | 900 | 1100 | 1kHz ±10% (整数 %d) |

#### NI6008 DAQ API (`:sDev.*`)

| API | 参数格式 | 用途 |
|---|---|---|
| `:sDev.VOLTAGE` | `"RSE,1000,1,5,2,6,3,7"` (RSE模式,采样率,通道1-6) | 电压量测 (Ring LED 电压) |
| `:sDev.FREQ` | `"DIFF,6000,0"` (DIFF模式,采样数,通道) | 频率量测 (MIC 1kHz) |
| `:sDev.RMS` | (同上格式) | RMS 量测 |

> `RSE` = Referenced Single-Ended (单端参考), `DIFF` = Differential (差分)

#### TestID 映射

| TestID | 用途 |
|---|---|
| `NUAU002` | Turn On Speaker (DUT) |
| `IPIO00Z` | Start Media Server / Set Gain |
| `NBAO003` | Play 1k Tone (PC speaker) |
| `ADOT003` | Mic Record (DUT) |
| `OTFX095` | Check File Existence |
| `NBAO002` | Play Recorded Tone (DUT) |
| `NUVO007` | AMP Frequency Check (NI6008-2) |
| `B7PL025` | Obtain/Release/Connect/Disconnect |

#### 关键 ExecMode 设计

| 步骤 | ExecMode | 原因 |
|---|---|---|
| 检查录音文件 | `2:7` | 失败时回退到 Mic Record 重试 |
| NI6008 频率分析 | `2:2` | 失败时回退到 Connect AudioConsole 重新量测 |
| ReleaseSubDevice | `3` | 始终运行, 避免前步 fail 导致 NI6008-2 未释放 |
| Disconnect AudioConsole | `3` | 始终运行, 避免资源泄漏 |

#### Global.ini 必要变量

```ini
[Settings]
DAQ_2=Dev2              ; NI6008-2 设备 ID
SPK_INDEX=1             ; PC 喇叭索引
PC_SPK_Volume_Record=1.0 ; 录音时 PC 喇叭音量
savePath=/tmp           ; DUT 录音路径

[Scripts]
; (Station 相关变量)
```

#### 24.2.1 Ziris RGB_B EVT2 正式版差異 (20261019 上線版 — 與 Lory 模板的 3 個實證差異)

> 證據: `TestFlow-20260901_Ziris_RGB_B_EVT.xlsx` Phase 19 MIC FREQ Test (R202-211) + Acoustic 產線 log (record 行為) + USB_B 臨時腳本實測 (play 阻塞地雷)。

| 差異點 | Lory MB_PR 模板 (§24.2 上表) | Ziris RGB_B 正式版 | 原因 |
|---|---|---|---|
| record 回覆 | 同步: Reply=`@get 5 sec audio data` + Waiting=10000 | **非同步**: `UART@diag audio record -t 5 -v 58 -n 0 /data/test2.wav\r\n` **Reply 留空** + `:Delay,"6000"` 蓋錄音窗 | Ziris record 回空字串 (Acoustic 產線 log 實證), 綁回覆字串會直接 fail |
| play (DUT) | 同步 `diag audio play 5 ...` 綁開播字串 | **背景化**: `UART@diag audio play -v 40 /data/test2.wav >/tmp/p.log 2>&1 &\r\n` Reply=`@#` EndPrompt 清空 | 綁播放結束標記會阻塞 15s → FREQ 量到靜音噪聲 (197Hz) fail — **背景播放 + 短回覆是 FREQ 可量到聲音的前提** |
| PC 播音 | exe 前景 (命令返回=播完) | exe 實測 **33ms 即返回** (背景播音), 其後 Delay 控制時序 | Audio_play_duration.exe 本身非阻塞 |
| DAQ 實例 | NI6008-2 (`DAQ_2`) | **NI6008-3** (`DAQ_3`, 佔位 Dev3, NI MAX 實名待確認) | 多 DAQ 並存各站獨立 |

> FREQ 行完整寫法 (兩版通用): `:sDev.FREQ,"DIFF,6000,0"` + Reply=`0` + Ref=`1kFreq` + Validation=`(1kFreq,%d,900,1100)` + Waiting=`7000` + EM=`2:2` + TestID=`NUVO007`。Waiting=7000 意義: 正常回應 ~1.8s × 3.9 裕量, 最壞逾時 T+8.3 仍落在音檔窗口內。

#### 24.2.2 USB-6008 接線 (FREQ/VOLTAGE DIFF 模式)

| DIFF 通道 | 正端 | 負端 | 用途 |
|---|---|---|---|
| ch0 | AI0 | AI4 | audio 量測 (需串 **10K 電阻**) |
| ch1 | AI1 | AI5 | |
| ch2 | AI2 | AI6 | |
| ch3 | AI3 | AI7 | |

> RSE (單端) 模式不需差分對, 直接量通道對地 — 電壓類用 RSE, 音頻 FREQ 用 DIFF。

---

### 24.3 两种方案对比

| 项 | FEASA LED 方案 | NI6008 DAQ 方案 |
|---|---|---|
| **量测目标** | LED 颜色 (RGB→HSL) | MIC 频率 (1kHz Tone) |
| **Instrument** | FeasaLED (LED_analyser.dll) | NI6008-2 (DaqUSBNi.dll) |
| **Sub-device** | 否 (直接使用) | 是 (ObtainSubDevice/ReleaseSubDevice) |
| **核心 API** | `:Dev.RGB` | `:sDev.FREQ` |
| **辅助 API** | `:Utility.RGB2HSL` + `:Utility.StringScan` | `:Delay` + `UART@` 录音命令 |
| **DUT 命令** | `UART@diagc -w gpio pwm N X` (亮/灭LED) | `UART@gpio`/`UART@diag audio` (录音/播放) |
| **PC 工具** | 无 | AudioConsole (APP type, cmd.exe) |
| **判定方式** | HSL 三维度 (H/S/L) 各有上下限 | 频率单一维度 (±10%) |
| **重试策略** | 最后一颗 LED 失败回退首颗重试 | 录音失败回退重录, 频率失败回退重量测 |
| **资源释放** | 无 SubDevice 释放 | ReleaseSubDevice + Disconnect (ExecMode=3) |

### 24.4 复用注意事项

1. **DUT 连接前缀**: Lory 用 `ISP@`, Ziris 用 `UART@` — 复用时须替换
2. **Global.ini 变量**: `FEASA_COM`, `DAQ_2`, `SPK_INDEX`, `PC_SPK_Volume_Record`, `savePath` 必须先在 Global.ini 定义
3. **Instrument sheet**: 须先在 Instrument sheet 注册 FeasaLED / NI6008-2, Sub 列正确设定
4. **DUTs sheet**: AudioConsole 连接 (`"APP","AudioConsole","cmd.exe,1,5000,"`) 须在 DUTs sheet Connection 列定义
5. **LED 编号**: 依实际 LED 布局调整 `:Dev.RGB,"0X"` 的 X 值
6. **TestID**: 须先在 TestItemCode xlsx 注册, 或复用已有的 `IOLE015`/`NUVO007` 等
7. **数据类型**: 所有列值必须为 String (见 [§23.1](#231-excel-单元格数据类型必须全为-string-critical))

### 24.5 FEASA 主波長量測方案 (Ziris RGB_B EVT2 實證, 2026-10 上線版)

> 取代 §24.1 的 RGB→HSL 舊方案。證據: 同事 SUB_Test 實測 log ×4 (20261014, `TestFlow-20261013_Ziris_SUB_Test_EVT2 - test.xlsx`, Fight_Feng) + `TestFlow-20260901_Ziris_RGB_B_EVT.xlsx` 完整 16 燈流程。FeasaLED = **DevUart.dll** 體系 (透明串口), API = `Send` (DLL 反射證實; 注意 LED_analyser v2.1 體系用 `Sent`, 兩者不同源, 見 §24.5.5)。

#### 24.5.1 註冊層

- **Instrument**: `FeasaLED | Sub=1 | DevUart.dll | *$(FEASA_COM),57600,8,One,None,None,10000,5000 | Send,Receive | Mount=<站別>`
- **Global.ini**: `FEASA_COM=COMx` (RS232/USB-C, 鮑率 57600)

#### 24.5.2 命令鏈 (回覆語義已實證 — 20261014 log)

| 步驟 | Send | 實證回覆 | Reply 寫法 | 說明 |
|---|---|---|---|---|
| 1. 點燈 | `UART@diag rled single 255 0 0 1 1\r\n` | `@R:255,G:0,B:0` | 精確匹配 | 先點燈再 capture; single=奇數8顆 / even=偶數8顆 |
| 2. Delay | `:Delay,"300"` | 0 | — | 點燈穩定 |
| 3. 採集 | `:sDev.Send,"capture"` | **`OK`** (TestTime ~1.5s) | **`OK`** | 全幀採集存記憶體, 回覆僅小 ack; **不可無 Waiting<1500** (預設 5000 即可) |
| 4. 讀波長 | `:sDev.Send,"getwavelengthNN"` | **nm 整數** (`520`/`521`) | **`@#`** + Ref `$wl` + Validation `(wl,%f,450,470)` | NN=01-16; **Reply 不可寫 `0`** — nm 值不含字元 '0' 時必 fail (含匹配地雷, §24.5.4) |
| 5. 讀亮度 | `:sDev.Send,"getintensityNN"` | **5 位補零** (`00046`) | **`@#`** + Ref `$Is` + Validation `(Is,%f,0,300)` | Reply='0' 碰運氣過 (00046 含 '0'), 語義錯 |

#### 24.5.3 關鍵規則 (實證教訓)

1. **必須先 capture 才能讀**: 直接 `getwavelength01` 回 `000` (無數據) — get* 讀快取, readwavelength* 才是當場採集
2. **get* 回覆不能用 Reply='0' 判定**: 520 (含'0') 碰運氣過, 521 (無'0') 必 fail → 一律 `@#` + Ref/Validation 判定
3. **每色/每批 capture 前必先點燈切換**: 同事單燈驗證鏈路 (三次同值 520 = 鏈路穩定); 完整流程每批點燈→Delay 300→capture→Delay 300→逐燈 get
4. **capture 檔位**: `capture#` 1-6 檔 (1=Low 500ms/18x, 2=Medium 200ms/9x SOP用, 3=High 100ms/3x 預設, 4=Supper 25ms/1x, 5=Ultra 100ms/1x, 6=Supper Low 1000ms/18x); 波長是色度值對檔位不敏感
5. **禁用 `getallwavelength`** (一次回全部通道 — 大回覆卡死/DLL ReadLine 無逾時阻塞, 同事實證)
6. **光纖通道 NN ↔ LED NN 對位必須上機驗證** (實測曾出現通道01 對到非預期色)
7. ** 波長 spec 用 nm 尺度** (R 450-470 / G 515-545 / B 615-640, 以 MTP 為準)

#### 24.5.4 Reply 包含匹配地雷 (CRITICAL)

`Reply` 是包含匹配 (§10)。FEASA 讀值類命令的回覆是**數值**, 數值裡有沒有字元 '0' 是隨機的:

- 量到 `520` → `'0' in '520'` = True → Reply='0' 碰運氣 PASS → 進 Validation
- 量到 `521` → `'0' in '521'` = False → **fail** (`Reply="521" doesn't match 0`, 實測 log 原話)

→ **規則: 量測值類命令一律 `@#` 寬鬆 + Ref 提取 + Validation 判定**, 不用 Reply 精確判定數值。

> ⚠️ **未實證假設 (20261021 發現)**: `@#` = 包含字元 `#` (§6: `@abc`=包含, `#` 非萬用字元)。DUT 回覆 (`~ # `/`#INFO#`) 必含 `#` 故實效寬鬆; **但 FEASA 回覆 (`520`/`00046`/`OK`) 不含 `#`** — `@#` 對純數值回覆的匹配行為未實證 (同事 log 用 Reply='0', 從未跑過 `@#`)。若 `#` 是字面匹配 → FEASA 量測行等滿 timeout 全 fail。**FEASA 恢復上機第一輪必先單測一行 getwavelength 驗證**; fail 則改 Reply 空+EndPrompt / 綁波段首位 (`@4`/`@5`/`@6`) / 向架構師確認 `#` 語義。§23.2 白名單「Validation 兜底」成立的前提是回覆含 `#`。

#### 24.5.5 兩種 FEASA 體系對照

| | DevUart.dll 體系 | LED_analyser v2.1 體系 |
|---|---|---|
| 方法名 | `:sDev.Send,"<cmd>",n` | `:sDev.Sent,"<cmd>"` (內部 API, DLL 字串表實證) |
| 使用案例 | Ziris RGB_B_Test (20261019b/20) | Lory Acoustic MP / Ziris SUB_Test EVT2 |
| Settings | `*$(FEASA_COM),57600,8,...` | `*$(FEASA_COM),03` |
| 判定 | Ref+Validation (nm) | 內部 RGB/HSI/All_channel |

> 移植腳本時先確認來源檔的 FeasaLED 用哪份 DLL (Instrument sheet ControlDLL 欄), 方法名不可混用。

### 24.6 治具控制調用 (FUART Fixture 進/出, Ziris RGB_B 實證)

#### 註冊層

- **DUTs sheet Connection**: `"Uart","FUART","*$(FX_UR),9600,8,One,None,None,2000,2000"` (治具控制器 9600 鮑率)
- **Global.ini**: `FX_UR=COMx`

#### 命令鏈 (單一 Connect ↔ 分流 Disconnect)

| 場景 | Phase | Send | Reply | EM | TestID |
|---|---|---|---|---|---|
| 進夾 (PASS 路徑開頭) | 0 | `:Connect,"FUART"` | 0 | 1 | IOET17N |
| | 0 | `FUART@Fixture_in\r\n` | `@Fixture_in_ok` | 1 | OTFX15A |
| 退夾 PASS 路徑 | 97 | `FUART@Fixture_out\r\n` | `@Fixture_out_ok` | 1 | OTFX035 |
| | 97 | `:Disconnect,"FUART"` | 0 | 3 | OTFX082 |
| 退夾 FAIL 路徑 (reboot 後) | 99 | `FUART@Fixture_out\r\n` | `@Fixture_out_ok` | **3** | OTFX035 |
| | 99 | `:Disconnect,"FUART"` | 0 | 3 | OTFX082 |

> **雙路徑退夾模式**: Phase 97 (PASS) 正常退夾; Phase 99 (FAIL) 每行 EM=3 保證執行 — fail path 時 Phase 97 不執行, FUART 仍在線, reboot 後由 99 塊保證退夾。同一 Connect 配 2 個 Disconnect (97/99 分流各一) 是合法建模 (verify 的「1↔2 配對」WARN 可豁免)。

### 24.7 PSU 電源調用 (PS2005, Lory log + Ziris RGB_B 實證)

#### 註冊層

- **Instrument**: `PS2005-1 | Sub=1 | PSS2005.dll | GPIB,*$(GPIB2005) | MCurr,MVolt,SCurr,SVolt,SON,OnOff,CLR | Mount=<站別>`
- **Global.ini**: `GPIB2005=GPIB0::4::INSTR` (GPIB 位址以實機為準)
- **TestID**: 開電 `BRPW134` (POWER_CONTROL_ON) / 關電 `SMTE028` (Power Off Fail) / 量電流 `BRPW138` (CURRENT)

#### Power On (Lory MB log Run 005-009 實證: `:sDev.SetON,"4.2","2"` = 4.2V/2A)

```
:ObtainSubDevice,"PS2005-1"    Reply=0   EM=0   (B7PL025, PC#-#Obtain PS2005-1)
:sDev.SetON,"5","4"            Reply=0   EM=1   (BRPW134, PSU#-#Power On — 直接帶電壓V,電流A)
:Delay,"1000"                  Reply=0   EM=1   (B7PL025, WAIT)
:ReleaseSubDevice              Reply=0   EM=3   (B7PL025, PC#-#Release PS2005-1)
```

> 選配: `:sDev.MSCurr` → Ref `bootCurr` 量開機電流 (Lory 用), Validation `(bootCurr,%f,下,上)`。

#### Power Off (雙路徑, Lory Phase 97 + Ziris fail path 實證)

```
PASS 路徑 (Phase 97):  Obtain EM=0 → :sDev.OUTONOFF,"OFF" EM=3 (SMTE028) → Release EM=3
FAIL 路徑 (Phase 99):  Obtain EM=3 → :sDev.OUTONOFF,"OFF" EM=3 (SMTE028) → Release EM=3   ← Reboot 行之前
```

> **雙路徑斷電模式**: fail path 時 Phase 97 不執行, PSU 持續供電 — Phase 99 (reboot 前) 保證斷電。與 §24.6 退夾雙路徑同構 (治具安全收尾三件套: 斷電 → reboot/斷 UART → 退夾)。

#### PSS2005 API 族 (Instrument Functions 欄對照)

| Functions 欄 | DLL API | 用途 |
|---|---|---|
| SON | `:sDev.SetON,"V","A"` | 開電+設定 (直接帶數值, 非變數) |
| OnOff | `:sDev.OUTONOFF,"OFF"` | 關電 |
| MCurr / MVolt | `:sDev.MSCurr` / `:sDev.MSVolt` | 量電流/電壓 |
| SCurr / SVolt | `:sDev.SetCurr` / `:sDev.SetVolt` | 設定電流/電壓 |
| CLR | `:sDev.CLR` | 清除 |

> Sub-device 呼叫通用形態: `:ObtainSubDevice,"<註冊名>"` (EM=0) → `:sDev.<API>,<參數字串>` (EM=1/2) → `:ReleaseSubDevice` (EM=3) — 適用 PS2005/NI6008/FeasaLED/DevUart 全部 Sub=1 裝置。

### 24.8 NI6008 VOLTAGE 電壓量測 (RSE 多通道, Lory MB log 實證 20261020)

> 證據: `1+MB_TEST-269492520010855-20261020135613-PASS.log` (TestFlow-20260909_Lory_MB_MP.xlsx)。VOLTAGE 是 NI6008 最常用量測 — 電壓判定類測項 (上電電壓/LED 分壓/IR 電壓) 全走此 API。

#### 命令形態

```
:sDev.VOLTAGE,"<模式>,<取樣率>,<通道列表>"     Reply=0   Ref=<變數>   Validation=(變數,%f,下,上)
```

- 模式: `RSE` (單端, 電壓類標準用法) / `DIFF` (差分, 見 §24.2.2 接線)
- 取樣率: `1000` (電壓類通用)
- 通道: 單通道寫一個號, 多通道逗號串

#### 實證案例 (同一顆 NI6008-2, Lory MB 站)

| 用途 | Send | 實測值 | Validation | TestID |
|---|---|---|---|---|
| 系統電壓 (單通道) | `:sDev.VOLTAGE,"RSE,1000,4"` | VSYS_ALIVE=4.171V | `(VSYS_ALIVE,%f,3.99,4.41)` | 0390 |
| IR LED OFF (單通道, 負值容差) | `:sDev.VOLTAGE,"RSE,1000,0"` | IR_Voltage_OFF=0.00034V | `(IR_Voltage_OFF,%f,0,0.05)` | 0510 |
| IR LED ON | 同上 | IR_Voltage=0.113V | `(IR_Voltage,%f,0.09,0.4)` | 0540 |
| Ring LED ×6 (多通道) | `:sDev.VOLTAGE,"RSE,1000,1,5,2,6,3,7"` | RING_LED_1..6 ≈2.28-2.32V | `(RING_LED_1,%f,2.15,2.45);(RING_LED_2,...);...×6` | 0600-0605 |
| Status LED ×3 | `:sDev.VOLTAGE,"RSE,1000,1,2,3"` | ALL_LED_R/G/B | 同構 ×3 | 0740-0742 |

#### 多通道規則

1. **Ref 一個變數收全部值**, Validation 分段: Ref=`VSYS` → log 自動展開 `Result: RING_LED_1=2.28; RING_LED_2=2.31; ...`, Validation 用 `(RING_LED_1,%f,2.15,2.45);(RING_LED_2,%f,2.15,2.45);` 分號串接 (變數名與通道順序一一對應)
2. **多通道一個 TestItem Code 每通道一碼** (0600/0601/... 連號, Validation 段數=通道數)
3. **ON/OFF 對照測法**: 點燈→Delay→量 ON 值; 熄燈→Delay→量 OFF 殘餘 (如 IR 0.05V 上限); 失敗重測常見 `2:N` 回點燈步 (log 實例: IR_OFF fail 後 EM 2 重跑全段)
4. **量測行 EM=2 + Retry**: 量測失敗重試該行 (Mode: 2), 非 Obtain/Release
5. **Waiting 預設 5000 即可** (實測 TestTime 0.16-0.17s)

#### 與 FEASA 波長法的分工

| | NI6008 VOLTAGE (§24.8) | FEASA getwavelength (§24.5) |
|---|---|---|
| 量什麼 | LED 分壓 (電氣特性) | 光波長 nm (光學色度) |
| 判 fail 能力 | 開路/短路/不亮 | 亮但顏色錯 (偏色) — 電壓法測不出 |
| 硬體 | DaqUSBNi (USB) | DevUart (RS232) |
| Ziris RGB_B 採用 | — (Lory MB 用) | ✅ Ring LED 16 燈波長 |

---

## 25. TrustSystem 调用架构 (RST.dll Pattern)

**来源**: `Ziris_Lory_TrustSystem_Call_Analysis.md` §2 + `Acoustic README` §5
**适用**: 任何需要 TrustSystem 13.0.exe 做音频分析的测站

### 25.1 三层架构

TrustSystem 13.0.exe 不是被 xlsx 直接 `Shell.Execute` 启动，而是通过 **SFIS DSL + RST.dll 控制层 + Instrument sheet 注册** 三层架构完成"启动 + 隐藏 + 通讯"。

```
┌────────────────┐  sDev.Goto "PHASE,2000"   ┌──────────────┐
│  SFIS (PC)     │ ────────────────────────► │  DUT 固件    │
│  TrustSystem   │                            │  ISP / MCU   │
│  13.0.exe      │ ◄──── tftp wav ────────── │              │
└─────┬──────────┘                            └──────────────┘
      │ :Utility.CMD TrustSystem_Return_Tool
      ▼
ReturnData.txt ──► TrustSystem_Return_Tool.exe ──► 命名变量 ──► CSV 列
```

### 25.2 注册层 — Instrument sheet

```ini
Mount    = <Station sheet 名> (如 ACOUSTIC_TEST)
Name     = RST
Sub      = 1                    ; Sub-device, 须用 ObtainSubDevice 配对
ControlDLL = RST.dll
Settings = *$(TrustSystem path)\TrustSystem 13.0.exe,TS 144011,Engineer,Engineer
Functions = RST
Version  = 1.0.0.2
Desc     = Mic Test Trustsystem
```

**Settings 格式**: `<exe_path>,<project_id>,<user>,<password>`
- `exe_path` — TrustSystem 13.0.exe 绝对路径 (来自 Global.ini `TrustSystem path`)
- `project_id` — TrustSystem 内部 project ID (在 .rs project 文件里定义)
- `user,password` — TrustSystem 内部权限

### 25.3 控制层 — RST.dll

- `RST.dll` 暴露 `RST` 函数集 (Functions 字段)
- SFIS 调用 `RST.dll::RST_Init(Settings)` 时，RST.dll 用 **COM/DDE 自动化** 启动 TrustSystem 13.0.exe
- 启动参数包含 `<project_id>,<user>,<password>`，TrustSystem 自动加载 .rs 项目并进入 **headless (无 UI) 模式**
- TrustSystem 启动后**不弹窗、不显示 GUI**，只在后台监听 RST.dll 转发的命令

### 25.4 调用层 — 4 个 DSL 命令

| DSL 命令 | 作用 | TrustSystem 行为 |
|---|---|---|
| `:ObtainSubDevice,"RST"` | 取得 RST 仪器控制权 | RST.dll 检查是否已启动；未启动则启动；已启动则连接现有进程 |
| `:sDev.Goto,"<PHASE>,2000"` | 切换固件状态 | TrustSystem 切状态机到 PHASE，通知 DUT 准备 |
| `:sDev.TSCommand,"Start,5000"` | 开始分析 | TrustSystem 读 wav、跑算法、写 ReturnData.txt |
| `:sDev.TSEnd,"10000"` | 等结束 | SFIS 阻塞等 ReturnData.txt 写完 (超时 10000ms) |
| `:ReleaseSubDevice` | 释放控制 | 断开 RST 连接 (ExecMode=3) |

### 25.5 启动时序

```
1. 用户点"开始测试" → SFIS 加载 xlsx sheet
2. :Utility.fChkSum "MD5" → 校验 .rs project 文件
3. :Connect "CmdConsole" / "ISP" / "MCU" → 建立连接
4. :ObtainSubDevice "RST" → ★ RST.dll 启动 TrustSystem (隐藏)
5. ISP@start_mediaserver.sh → DUT 启动 mediaserver
6. :Utility.DFile "ReturnData.txt" → 删旧文件
7. :sDev.Goto "RECMICxxx,2000" → 第一次命令 TrustSystem
8. ISP@agw_mediaserver_demo ... → DUT 录音
9. :sDev.TSCommand "Start,5000" → TrustSystem 分析
10. :sDev.TSEnd "10000" → 等完成
```

### 25.6 REC + Analyze 两阶段模式

```
阶段一 REC (录音)：
  ObtainSubDevice → sDev.Goto RECMICxxx → DUT record → tftp → sDev.TSEnd

阶段二 Analyze (分析)：
  sDev.Goto MICxxx → sDev.TSCommand Start → ExFile ReturnData.txt → sDev.TSEnd

阶段三 解析 (Parse)：
  Utility.CMD TrustSystem_Return_Tool → GetVal
```

### 25.7 隐藏运行的 3 个原因

1. **避免抢占焦点**: 测试中 SFIS UI 需要 focus，TrustSystem 弹窗会抢焦点
2. **避免误操作**: TrustSystem 有完整 GUI，operator 误点会中断测试
3. **多实例隔离**: 一台 PC 可能并行跑多个 DUT，每个对应独立 TrustSystem 实例

### 25.8 移植注意事项

1. 保留 Instrument sheet 的 RST 注册格式 (Mount/ControlDLL/Settings/Functions 四字段不能改)
2. 确保 TrustSystem 13.0.exe 安装路径正确 (`TrustSystem path` 变量在 Global.ini)
3. 保留 4 个 DSL 命令 (`:ObtainSubDevice / :sDev.Goto / :sDev.TSCommand / :sDev.TSEnd`)
4. .rs project 文件的 MD5 校验 — 改了 .rs 配置必须同步更新 `RS_setting_MD5` (Global.ini)

### 25.9 ReturnData.txt 数据格式

```
Freqresp-3 -in1soundcard
-57.00  -54.00  ...  -6.00       ← 18 个 dBFS step (title)
52.446  69.953  ...  93.042      ← 18 个 dBSPL 值 (value)
999     999     ...  999         ← uplimit
-999    -999    ...  -999        ← lowlimit
dBFS                               ← title unit
dBSPL                              ← value unit
T                                  ← test result
```

每段 8 行：标题行 + 值行 + 上限行 + 下限行 + 单位行×2 + 结果行 + 空行。

---

## 26. Python 工具集成模式

**来源**: `Ziris_Lory_TrustSystem_Call_Analysis.md` §4.2
**适用**: 当 Centimani 内置函数无法满足计算需求时，用 `:Utility.CMD` 调用外部编译的 Python 工具

### 26.1 何时使用 Python 工具

| 情况 | 示例 | 解决方案 |
|---|---|---|
| TrustSystem 内置算法不够 | A-weighting (IEC 61672) 底噪测试 | Python (numpy + scipy) 实现 |
| 数组条件搜索 | 找第一个超过阈值的 step + break | Python 脚本 |
| 复杂数学运算 | RMS = sqrt(Σv²/n) | `Utility.MATH` 无 RMS，用 Python |

### 26.2 调用方式

xlsx 里用 `:Utility.CMD` 调用 `.exe` (Python 用 PyInstaller 编译)：

```
Send=:Utility.CMD,"*$(tool_path)","arg1 arg2 ..."
Ref=result_var:WithinString,"label:","end_char",""
```

### 26.3 参考工具: analyze_noise_crest_Tool

| 项 | 值 |
|---|---|
| 用途 | A-weighted RMS + Crest Factor (底噪测试) |
| 依赖 | numpy (>=1.20.0) + scipy (>=1.7.0) |
| 编译 | PyInstaller |
| 调用 | `.exe` (从 xlsx 看不到 Python 痕迹) |
| 输出 | 通过 stdout，用 `WithinString` 抓取 |

### 26.4 输出抓取

```python
# stdout 输出格式
crest factor: 12.34 dB
RMS: -56.78 dBSPL

# xlsx Ref 抓取
Ref=cf:WithinString,"crest factor:","dB","";rms:WithinString,"RMS:","dBSPL","";
```

---

## 27. 外部工具 vs 内置函数选择指南

**来源**: `Ziris_Lory_TrustSystem_Call_Analysis.md` §10
**适用**: 判断需求能否用 Centimani 内置函数完成，何时必须用外部工具

### 27.1 内置函数能力

| 函数 | 能力 | 限制 |
|---|---|---|
| `:Utility.MATH` | MAX, MIN, AVG, Median, Mode, STDEV | **无 RMS** (sqrt(Σv²/n)) |
| `:Utility.CMD` | 调用外部 .exe | 需编译/部署 |
| `:CheckLimit` | 单点上下限比较 | 无法数组迭代 |
| `:SetOprVal` | 算术表达式 | 无 sqrt, 无条件 break |
| `ExecMode 4` | Condition 分支 | FailStep 不能往回 |
| `ExecMode 7` | 循环步骤 | 循环脚本步骤，不是数组元素 |

### 27.2 决策表

| 需求 | 内置可行? | 说明 |
|---|---|---|
| 读取文件 | ✅ `Utility.Rtxt` | 读全部行 |
| 字符串查找 | ✅ `WithinString` | 定位段标题 |
| Tab 分隔解析 | ⚠️ `SplitString` | 每次取一个 index，N 个值需 N 次调用 |
| 逐点上下限检查 | ✅ `CheckLimit` | 完全对应 |
| 统计: AVG/MAX/MIN | ✅ `Utility.MATH` | 支持 |
| **统计: RMS** | ❌ | MATH 无 sqrt(Σv²/n) |
| 数组迭代 + 条件 break | ❌ | 步骤式引擎无数组迭代 |
| 条件数组搜索 (找第一个 > 输入) | ❌ | 需 16 次 CheckLimit + 分支，极度繁琐 |
| 累积逻辑 (跳前 N + 跳匹配) | ❌ | 无法用步骤式表达 |

### 27.3 结论

**当前架构已是最优**：Centimani 通过 `:Utility.CMD` 调用外部工具，再用 `Ref:WithinString` 从 stdout 提取结果。这是 Centimani 的设计意图——**复杂的数据处理交给外部工具，Centimani 负责流程编排和结果验证**。

| 工具类型 | 何时用 |
|---|---|
| 内置 `Utility.MATH` | 简单统计 (AVG/MAX/MIN/STDEV) |
| 内置 `CheckLimit` | 单点上下限 |
| 内置 `WithinString` | 字符串抓取 |
| 外部 Python (.exe) | RMS / A-weighting / 数组搜索 / 条件 break |
| TrustSystem 13.0.exe | 音频 FR/THD/SPL 分析 (通过 RST.dll) |

---

## 28. TestID / Description 语义匹配补完 (TestFlow 从总表补完)

> **用途**: 编写新 TestFlow.xlsx 时, **以脚本内已有的 Description 作为搜索关键字**, 从 `Test Item Code` 总表 (CSV) 中查找**最相似的 Description**, 把对应的 `TestID` 填入 Station Sheet。
> **关键**: **Description 保留不动**, 只补完 TestID; TestID 取自总表中最相似 Description 的对应行 (col C)。

### 28.1 总表 (Test Item Code CSV) 结构

- **编码**: latin-1 (含 CJK 字符在「中文」列显示为 `?`, 但 TestID/Description 列为 ASCII)
- **表头行**: 第 5 行 (1-indexed) — `Main Function, Interface, Internal Error Code, Description, 中文, Version, Error Code, Note`
- **关键列**:
  - **Column C (index 2)** = `Internal Error Code` = **TestID** (如 `B7PL025`, `OTFX082`)
  - **Column D (index 3)** = `Description` (失败描述, 如 `UART Failure`, `Check Route Fail`)
- **数据起始**: 第 6 行
- **唯一性**: 每个 TestID → 1 个 Description (1:1 映射, 无冲突)
- **组织**: 按 `Main Function / Interface` 分区 (如 `LORY /`, `IP_Camera / I/O`, `IOT / LD FUNCTION`, `BOARD Measure / Power`)

### 28.2 匹配工作流 (Workflow)

```
1. Dump 每个 TestFlow.xlsx 的 Station Sheet 行 (Description / TestID)
2. Dump 总表 CSV 按 Main Function / Interface 分区 (含 TestID + Description)
3. 对每一行测项, **以脚本内已有的 Description 作为搜索关键字**
4. 在总表中搜索最相似的 Description (优先级: 精确匹配 > 关键词包含 > 分类近似 > 兜底 B7PL025)
5. 取出对应 TestID, **只写入 TestID**, Description 保持原值不动
6. 验证: 所有 TestID 在总表存在 + Description 保持原值 + 全为 String 类型
```

### 28.3 Description → TestID 匹配对照表 (Ziris/Arlo 项目实例)

> 以下为 Ziris USB_B_TEST / SUB_TEST 实际匹配结果, 可作为同类测站模板。
> **使用方式**: 当脚本内的 Description 落入「说明」对应测试类别时, 应匹配到该行的 TestID。
> **匹配关键字是「Description」列**, 第一列「实际测项 (Send)」仅作辅助参考, 帮助判断该 TestID 对应的测试场景。

#### (a) 框架操作类 → 通用码 B7PL025

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `:ObtainSubDevice` / `:ReleaseSubDevice` | B7PL025 | Test program can not running | 设备获取/释放 |
| `:Delay,"1000"` | B7PL025 | Test program can not running | 延迟等待 |
| `:ShowISN,"*(ISN)"` | OTFX136 | Send ISN Number Fail | 显示 ISN (有专用码) |
| `:ShowImageConfirmBox` / `:ShowConfirmBox` (OP 提示) | B7PL025 | Test program can not running | 操作员确认框 |
| `:Connect,"UART"` / `:Disconnect` (framework) | OTFX082 | UART Failure | 连接/断开 (UART) |
| `diagTcp@root\r\n` (login) | B7PL025 | Test program can not running | DUT 登录 |

#### (b) 电源类 → BOARD Measure / Power

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `:sDev.SetON,"{1}","*{2}"` (电源开) | BRPW134 | POWER_CONTROL_ON | PSU 开 |
| `:sDev.OUTONOFF,"OFF"` (电源关) | SMTE028 | Power Off Fail | PSU 关 |
| `:sDev.MSCurr` (量电流) | BRPW138 | CURRENT | 量测电流 |

#### (c) 通讯/连接类 → Other / IP_Camera

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `:Connect,"UART"` / UART 连接断开 | OTFX082 | UART Failure | UART 通讯 |
| `:Connect,"diagTcp"` (Telnet) | IPIO01D | Telnet_DUT Fail | Telnet 连接 |
| `:Disconnect,"diagTcp"` | OTCT014 | Close Telnet Fail | 关闭 Telnet |
| `:Utility.Ping,"{0}","30000","{1}"` | IOPI113 | Ping Test Fail | Ping DUT |
| `UART@\r\n` (检查开机提示) | OTFX131 | Check Boot Fail | 开机检查 |
| `diagTcp@\r\n` (检查 login 提示) | OTFX131 | Check Boot Fail | 登入提示检查 |

#### (d) SFIS/版本类 → Other / Version

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `:SfCheckRoute` | OTCH013 | Check Route Fail | SFIS 路线检查 |
| `:SfGetVersion` (取板号) | OTFX139 | GET SASN Fail | SFIS 获取板号 |
| `UART@diag ver sw\r\n` | VSCH026 | Check Diag Version Fail | 诊断版本 |
| `UART@diag ver wifi\r\n` / `diag ver wifi` | VSCH024 | WiFi Version Fail | WiFi 版本 |
| `diag factory mbsn` | OTFX134 | Get SerialNum Fail | 读取 MB SN |
| SFIS 比对 UUID | CACK162 | UUID Check Error | UUID 比对 |

#### (e) 传感器类 → IP_Camera / NB

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag als id` | IPIO01Q | ALS_Function Fail | 环境光传感器 |
| `diag nfc id` | NBOT024 | NFC fail | NFC 传感器 |
| `diag acc id` / `diag acc attr` | NBOT020 | Acclerometer sensor test error | 加速度计 |

#### (f) Z-Wave 类 → Z-WAVE

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag zg23 check` | ZWCF002 | Z-Wave Communication Fail | Z-Wave 通讯 |
| `diag zg23 get fw_ver` | ZWFW004 | Z-Wave FW Fail | Z-Wave 固件 |
| `diag zg23 get_sn` | ZWIF005 | Z-Wave Information Fail | Z-Wave UUID/信息 |

#### (g) LED 类 → IP_Camera / IOT / KANGAROO

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag led off` / Status LED White | NUVO020 | LED OFF failed | LED 关闭 (通用) |
| Status LED White ON/OFF | IPIO02B | White_LED fail | 白色 LED |
| `diag led duty 1 0 0` (Red) | KALE006 | STATUS LED RED FAIL | 红色 LED |
| `diag led duty 0 1 0` (Green) | KALE007 | STATUS LED GREEN FAIL | 绿色 LED |
| `diag led duty 0 0 1` (Blue) | IPIO01N | Blue_LED Fail | 蓝色 LED |
| `diag rled palette 30 0 0` (Ring Red) | IOET17H | Ring LED has incorrect R indicator! | Ring LED 红 |
| `diag rled palette 0 30 0` (Ring Green) | IOET17I | Ring LED has incorrect G indicator! | Ring LED 绿 |
| `diag rled palette 0 0 30` (Ring Blue) | IOET17J | Ring LED has incorrect B indicator! | Ring LED 蓝 |
| `diag spotled on/off` | IPIO02C | All_LED fail | Spotlight (通用 LED) |
| `diag irled on/off` | IPIO001 | Check IR LED | IR LED |

#### (h) 按键类 → IP_Camera

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag button get sync-btn` | IPIO02I | U_RESETBUTTON_TEST | Sync Button |
| `diag button get rising-det` | IPIO02J | U_RINGBUTTON_TEST | Rising Detect Button |

#### (i) 音频类 → IP_Camera / Audio

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag audio play 1k_20s.wav` | NUVO007 | Check Audio 1K Amplitude failed | 播放 1K 音频 |
| `:ShowConfirmBox` (OP 听音确认) | IPAU004 | Speaker_Loudness Fail | 操作员听音 |

#### (j) SN 读写类 → NB

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag factory 81flowSN *(81ISN)` (写) | NBOT030 | Write ISN error | 写入 ISN |
| `diag factory 81flowSN` (读) | NBOT031 | Read ISN error | 读取 ISN |

#### (k) 安全启动/OTP 类 → Firmware / IP_Camera

| 实际测项 (Send) | TestID | Description | 说明 |
|---|---|---|---|
| `diag otp rsa_dev_check` | CACK073 | Check RSA Fail | RSA 密钥检查 |
| `otpctrl_user -w 0x3` (RSA_KEY_LOCK) | IPIO028 | check otp Ekey | OTP 密钥 |
| `otpctrl_user -w 0x2` (SECURE_BOOT) | IPCP005 | Check MT7686 Secure Status Fail | 安全启动状态 |
| `diag dtbo erase` | FWES004 | ERASE SECTOR2 Fail | 擦除 dtbo |
| `diag mfg erase` | FWEE003 | Erase EEPROM Fail | 擦除制造数据 |

### 28.4 匹配规则与注意事项 (Matching Rules)

1. **以脚本 Description 为搜索关键字**: 取 Station Sheet 每行的 Description 值, 直接对总表 Description 列做相似度搜索; 不再以 Send 命令 / Title / Phase 推断「实际在测什么」
2. **Description 保留不动**: 只写 TestID, 不改写 Description (脚本内已有的 Description 视为权威来源, 总表 Description 仅作为搜索匹配的目标)
3. **匹配优先级**:
   - **(a) 精确匹配**: Description == 总表 Description (忽略大小写 / 空白) → 直接取该行 TestID
   - **(b) 关键词包含**: 脚本 Description 的关键词出现在总表 Description 中 (或反之) → 取该行 TestID
   - **(c) 分类近似**: 按 Main Function / Interface 分区 (见 §28.5), 取该分类下最相似的 Description
   - **(d) 兜底**: 实在无近似 → `B7PL025` (Test program can not running) 通用框架码
4. **同名 TestID 可重复**: 同一测试步骤的 ON/OFF/Check 多个动作若 Description 相近, 可匹配到同一 TestID (如 Status LED Red 的 ON + OFF Description 都含 "Red LED" → 都取 KALE006)
5. **OP 目视确认行 → 用对应量测 TestID, 不用 B7PL025** (★ 2026-08-29 修订):
   - **场景**: `:ShowImageConfirmBox` / `:ShowConfirmBox` + Reply `OK/NG` 让 OP 看灯/听音的确认行
   - **新规则**: OP 确认行应使用该测试块的**量测 TestID** (与同块的 DUT 命令行同码), 而非 `B7PL025`
   - **理由**: OP 按 NG 时, log 会报量测失败码 (如 `IOET17H` Ring LED R 失败 / `LRY0101` MIC L 异常), 比 B7PL025 (Test program can not running) 更直观
   - **例子** (RGBB_TEST):
     - `Chuck Ring LED R/G/B/OFF` + ShowImageConfirmBox → IOET17H/I/J / NUVO020 (跟同块 Turn on/off Ring LED 行同码)
     - `Check MIC L/R/L+R` + ShowConfirmBox 听音 → LRY0101/102/105 (跟同块 MIC recording/Play 行同码)
   - **仍用 B7PL025 的 ShowConfirmBox 行 (非量测确认)**: `Prompt to place NFC tag` / `Remove NFC card` / `Unplug Cable and UART` (这些是引导 OP 动作, 失败不算量测失败)
6. **数据类型必须为 String**: 写入 xlsx 时 TestID 值必须用 `str()` 转换 (Centimani 要求 Station Sheet 全列为 String, 见 §23.1); Description 不改写故不动
7. **备份原文件**: 修改前先 `shutil.copy2` 备份为 `.bak`, 避免误覆盖
8. **DUT 命令无专用码 → 兜底 B7PL025**: 如 `UART@diag rled id` (RING LED ID 检查) 在总表无对应专用码, 且不是 OP 确认行 → 用 B7PL025

### 28.5 总表常用分类索引 (Ziris/Arlo 相关)

| Main Function / Interface | 用途 | 常见 TestID 前缀 |
|---|---|---|
| `LORY /` | Arlo/Lory 项目专用 (WiFi/BLE/PIR/Audio/Shipping) | LRY0xxx |
| `IP_Camera / I/O` | IP Camera I/O (LED/PIR/ALS/Battery/Sensor/Button) | IPIOxxx |
| `IP_Camera / Chipset` | 芯片安全 (MGMKID/Secure Status/ISP) | IPCPxxx |
| `IP_Camera / ALS` | 环境光传感器校准 | IPALxxx |
| `IP_Camera / Audio` | 音频 (Speaker/MIC) | IPAUxxx |
| `IOT / BUTTON` | IoT 按键 | ITBUxxx |
| `IOT / LD FUNCTION` | IoT LED 测试 | ITLDxxx |
| `IOT / IF FUNCTION` | IoT 接口 (WiFi/SIM/Mode) | ITIFxxx |
| `IOT / FX FUNCTION` | IoT 治具控制 | ITFXxxx |
| `BOARD Measure / Power` | 电源量测 (PSU/Voltage/Current) | BRPWxxx |
| `BOARD Measure / System` | 系统量测 (Frequency/Current/Instrument) | BRPW/BRME/BRFRxxx |
| `Firmware / Firmware` | 固件 (Flash/Boot/Secure Boot/ADB) | FWCB/FWES/FWSB/FWCKxxx |
| `Version / Version` | 版本检查 (MCU/Modem/BIST/Diag/WiFi) | VSCHxxx |
| `Other / Other` | 通用 (FCT/SFIS/UART/Telnet/Route/SN/MAC) | OTCH/OTFX/OTCT/IOPIxxx |
| `Z-WAVE / Z-WAVE` | Z-Wave (FW/Communication/Information) | ZWxx/ZWCF/ZWFW/ZWIFxxx |
| `NB / Sensor` | NB 传感器 (Accelerometer/NFC/GPS) | NBOTxxx |
| `KANGAROO / LED` | LED 测试 (5G/Status LED Red/Green/Amber) | KALExxx |

### 28.6 实现脚本参考

补完逻辑用 Python + openpyxl 实现, 核心步骤 (Description 搜索 → 只回填 TestID):
```python
# 1. 加载总表 CSV (latin-1 编码), 建立 Description → TestID 索引
import csv
desc_testid_pairs = []  # list[(Description, TestID)] 用于 fuzzy 匹配
testid_set = set()
with open(CSV_PATH, "r", encoding="latin-1", newline="") as f:
    for r in csv.reader(f):
        if len(r) >= 4 and r[2].strip():
            desc_testid_pairs.append((r[3].strip(), r[2].strip()))  # (Description, TestID)
            testid_set.add(r[2].strip())

# 2. 备份原 xlsx
import shutil
shutil.copy2(xlsx_path, xlsx_path + ".bak")

# 3. Description 相似度搜索 (示例: 大小写不敏感 + 关键词重叠)
def find_testid(script_desc: str) -> str:
    s = script_desc.strip().lower()
    if not s:
        return "B7PL025"
    # (a) 精确匹配
    for desc, tid in desc_testid_pairs:
        if desc.strip().lower() == s:
            return tid
    # (b) 关键词包含 (取重叠度最高)
    best, best_score = "B7PL025", 0  # 兜底 B7PL025
    for desc, tid in desc_testid_pairs:
        d = desc.strip().lower()
        overlap = sum(1 for kw in s.split() if kw in d)
        if overlap > best_score:
            best, best_score = tid, overlap
    return best

# 4. 读 Station Sheet, 用脚本内 Description 搜索 → 只写 TestID (Description 不动)
import openpyxl
wb = openpyxl.load_workbook(xlsx_path, data_only=False)
ws = wb[sheet_name]
for row_idx in range(data_start_row, ws.max_row + 1):
    desc_cell = ws.cell(row=row_idx, column=desc_col)
    tid_cell  = ws.cell(row=row_idx, column=testid_col)
    script_desc = str(desc_cell.value or "")
    if not script_desc.strip():
        continue
    new_tid = find_testid(script_desc)
    tid_fmt = tid_cell.number_format
    tid_cell.value = str(new_tid)           # 必须 str(); Description 不动
    tid_cell.number_format = tid_fmt
wb.save(xlsx_path)

# 5. 验证: 所有 TestID 在总表 + Description 保持原值 + 全为 String
```

> **完整实现脚本**: 见项目 `apply_mapping.py` (临时目录) — 已应用于 Ziris USB_B_TEST + SUB_TEST。

---

**文档结束** — 如需新增/修改内容, 直接编辑此文件。下次会话可直接引用本文件作为权威参考, 无需重新阅读源 xlsx/pptx/docx。

**变更日志**:
- 2026-10-20: v2.8 NI6008 案例补完
  - §24.2.1: Ziris RGB_B 正式版與 Lory 模板的 3 個實證差異 (record 非同步回空/play 背景化防靜音地雷/exe 背景播音) + FREQ 行完整寫法
  - §24.2.2: USB-6008 DIFF 接線表 (AI0/AI4=ch0, audio 串 10K)
  - §24.8: NI6008 VOLTAGE 電壓量測 (RSE 多通道, Lory MB log 實證: 單/多通道 + 多段 Validation + ON/OFF 對照測法) + 與 FEASA 波長法分工表
- 2026-10-20: v2.7 新增 FEASA 波長法 + 治具/PSU 調用案例 (Ziris RGB_B EVT2 實證)
  - §24.5: FEASA 主波長量測方案 — DevUart 體系命令鏈 + 回覆語義實證 (capture=OK 1.5s / getwavelength=nm 整數 / getintensity=5位補零) + Reply 包含匹配地雷 (量測值一律 @# + Ref/Validation) + 兩種體系對照 (DevUart Send vs LED_analyser Sent)
  - §24.6: 治具控制調用 (FUART 進/出 + 雙路徑退夾: Phase 97 EM=1 PASS / Phase 99 EM=3 FAIL)
  - §24.7: PSU 電源調用 (PS2005 SetON 直接帶 V,A + 雙路徑斷電; Sub-device 通用呼叫形態)
  - 證據: 同事 SUB_Test 實測 log ×4 (20261014) + Lory MB log (20261020 iPLAS) + Ziris RGB_B_Test 20261019b/c/20
- 2026-08-03: v1.0 综合版 (Ver1.6 + Script Guide 20210217 + INI 20210506 + Lory/Arlo)
- 2026-08-12: v2.0 综合更新版 (Ver1.65 + Script Guide 20230104 + INI v2 + iPLAS v2.0)
  - 新增 DAQ970A、DevUart 详解
  - 新增 UtilityLibrary 20+ API (Crc16/IMEI/GetDevID/2Float/DiffDT/lsPCIP/UUID/FindCOM/DiffCOM/SetEP/GetEP/CRTDIR/LPAD/RPAD/GetCOM/LSDIR/GetChainCOM/EXPROG/ExFile/AHCONV/MATH 扩展)
  - 新增 System.ini 参数: SetScanFocus, CreateReport, SFIS_SyncTime, SFIS_skipShowGetNull, SFIS_LoginID, SFIS_BreakGoName, FTP_ID/PW, MiniCloud_iPLASProjectName, MiniCloud_BreakGo
  - 新增 section: [YRsetting], [CSVReport], [Python]
  - 新增 §19: iPLAS 完整参数清单 (dbaccess2 v2.0)
  - 新增 §20: CSVReport 配置 (Ring 专用)
  - 更新 Phase 97/98/99 ExecMode 建议 (设 3 避免重要 command 被 skip)
  - 更新 iPLAS_Site 取值扩展 (PSZ/CNS/PTB/PTSN/XD)
  - 更新 Instrument Sheet Connection Type: DLL:LibraryName (Library 须放 API 资料夹)
  - 更新 DataRate 完整列表 (802.11b/g/a/n/ac 各 20M/40M/80M)
- 2026-08-18: v2.1 增补已知问题
  - 新增 §23: 已知问题与陷阱 (Known Issues & Gotchas)
  - §23.1: Excel 单元格数据类型必须全为 String (RGBB ExecMode/Phase/Waiting Double 报错案例)
  - §6 列定义表后新增数据类型警告
  - §21 Checklist 新增数据类型检查项
- 2026-08-19: v2.2 增补测试方案与待处理事项
  - 新增 §24: 测试方案实例 (Test Recipe Templates)
  - §24.1: FEASA LED 自动量测方案 (Lory_Function Ring LED, RGB→HSL 判定)
  - §24.2: NI6008 DAQ MIC 频率量测方案 (Lory MB_PR MIC Record, 1kHz FREQ 判定)
  - §24.3: 两种方案对比
  - §24.4: 复用注意事项
  - §24.4.1: Audio_play_duration 工具缺失 (PENDING) — Ziris 环境未找到 Lory 专用播放工具
- 2026-08-19: v2.3 整合架构内容，清理测站文档重复
  - 新增 §25: TrustSystem 调用架构 (RST.dll Pattern) — 三层架构/4 DSL 命令/REC+Analyze 模式
  - 新增 §26: Python 工具集成模式 — Utility.CMD 调用外部 .exe + WithinString 抓取
  - 新增 §27: 外部工具 vs 内置函数选择指南 — 决策表 (RMS/数组搜索用外部, AVG/MAX/CheckLimit 用内置)
  - 移除 §24.4.1 (测站特定问题, 移到 RGBB README)
  - 各测站 README 移除与架构文档重复的章节 (ExecMode/Waiting/Send 类型等)
- 2026-08-27: v2.4 新增 TestID/Description 语义匹配补完工作流
  - 新增 §28: TestID / Description 语义匹配补完 (TestFlow 从总表补完)
  - §28.1: 总表 (Test Item Code CSV) 结构 — latin-1 编码, 表头第5行, col C=TestID, col D=Description, 1:1 映射
  - §28.2: 匹配工作流 — Dump 行 → Dump 总表分区 → 按 Send/Title/Phase 判断 → 搜索最相似 Description → 取 TestID+Description 一起写入
  - §28.3: 测项语义 → 总表 TestID 匹配对照表 (Ziris USB_B_TEST/SUB_TEST 实例, 11 类: 框架/电源/通讯/SFIS/传感器/Z-Wave/LED/按键/音频/SN/安全启动)
  - §28.4: 匹配规则与注意事项 — 框架操作用 B7PL025, OP 检查行用 B7PL025, DUT 命令行才匹配专用码, 同名 TestID 可重复, 总表无码找最近似, 必须 String 类型
  - §28.5: 总表常用分类索引 (LORY/IP_Camera/IOT/BOARD Measure/Firmware/Version/Other/Z-WAVE/NB/KANGAROO)
  - §28.6: 实现脚本参考 (Python + openpyxl, 备份/匹配/写入/验证)
  - §5.7: Sheet 7 TestItemCode 描述新增 §28 交叉引用
- 2026-08-29: v2.5 修订 §28 匹配方向 (Description 搜索)
  - §28 intro: 用途改为「以脚本内已有 Description 为搜索关键字」, Description 保留不动只补 TestID
  - §28.2: 工作流改为「Dump 行 → 以脚本 Description 为关键字 → 总表相似 Description → 只写 TestID (Description 不动)」
  - §28.3: 标题改为「Description → TestID 匹配对照表」, 新增使用说明 (匹配关键字是 Description 列, Send 命令仅作辅助参考)
  - §28.4: 重写匹配规则 — 以 Description 为搜索关键字 + Description 保留不动 + 匹配优先级 (精确/关键词/分类/兜底 B7PL025) + OP 检查行规则
  - §28.6: 实现脚本改为「Description 相似度搜索 → 只回填 TestID, 不改写 Description」
- 2026-08-29: v2.6 修订 §28.4 规则5 (OP 确认行 → 量测 TestID)
  - §28.4 规则5: OP 目视确认行 (ShowImageConfirmBox/ShowConfirmBox + OK/NG) 改为使用对应量测块的量测 TestID, 而非 B7PL025
  - 理由: OP 按 NG 时报量测失败码 (IOET17H/LRY0101 等) 比 B7PL025 (Test program can not running) 更直观
  - 例子: Chuck Ring LED R/G/B → IOET17H/I/J; Chuck Ring LED OFF → NUVO020; Check MIC L/R/L+R → LRY0101/102/105
  - 仍用 B7PL025 的 ShowConfirmBox 行: Prompt/Remove NFC tag, Unplug Cable (引导 OP 动作, 非量测确认)
  - §28.4 新增规则8: DUT 命令无专用码 (如 diag rled id) → 兜底 B7PL025
  - 已应用于 RGBB 项目: TestFlow-20260828_Ziris_RGBB_EVT.xlsx (两轮共修正 10 处 TestID)
