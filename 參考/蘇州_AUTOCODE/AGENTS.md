# AGENTS.md — opencode_project 项目规则

> 本文件是 opencode 项目级规则，会被自动加载。全局规则在 `C:\Users\aben_wang\.config\opencode\AGENTS.md`，本文件只补充项目特定规则，不重复全局内容。

---

## 🔴 硬性触发：处理 E:\opencode 任务的第一步 (MANDATORY)

**触发条件**：用户请求涉及 `E:\opencode\` 路径下任何文件/目录（包括但不限于 `Arlo\`、`Centimani\`、`_tools\` 等子目录）。

**强制动作（不可跳过、不可并行其他探索）**：

1. **第一步：读 `E:\opencode\WORK_RULES.md` 全文**。这是该知识库的操作硬规则，定义了"怎么找文件""哪些动作禁止""任务后如何清理"。未读此文件前**不得**派 explore subagent、不得 grep 搜索、不得读任何 xlsx/md/ini。

   > ⚠️ **必须完全读完，不可只读一部分就动手**（2026-09-04 教训）。WORK_RULES.md 包含跨章节强制工作流（如 xlsx 写操作的 6 层验证、ExecMode 架构定义、iPLAS 已知陷阱等），只读"任务直接相关"的章节会漏掉关键约束。历史教训见下方"教训记录"及 `WORK_RULES.md` 尾部"教訓記錄"节。

2. **第二步：按 WORK_RULES.md 的"操作前"流程走**：
   - 先找 `*Architecture_Summary*.md` 拿背景
   - `read` 客户/产品目录看实际结构
   - 读对应站别 README.md
   - **对已文档化的知识不得派 explore subagent**（WORK_RULES.md 第 34 行）

3. **第三步：任务完成后按 WORK_RULES.md 的"操作后"流程走**：
   - 更新站别 README.md
   - 如有架构变动更新 `*Architecture_Summary*.md`
   - 清理 `C:\Users\<user>\AppData\Local\Temp\opencode\` 临时文件（垃圾桶删除，不用永久删除）

---

## 教训记录

### 2026-09-02 — 未读 WORK_RULES.md 就派 explore subagent

**任务**：用户问 `E:\opencode\Arlo\ZIRIS` 下 Acoustic 如何与测试仪器通讯。
**错误**：直接读了 README/架构文档/Global.ini 回答，并派了 explore subagent (`bg_b395010e`) 去搜通讯代码。但通讯架构在 `CENTIMANI_Architecture_Summary.md §24` + 站点 README + `Ziris_Lory_TrustSystem_Call_Analysis.md` 里**已完整文档化**，按 WORK_RULES.md 第 34 行"不要对知识库已有的知识使用 explore subagent"，应只读文档直接回答。explore 跑了 58 秒，最终只印证文档已有内容 + 补充 Global.ini 里注册的辅助仪器（NI6008/GPIB/HQADLL，这些读 Global.ini 就能看到）。
**根因**：没先读 `E:\opencode\WORK_RULES.md`，不知道有"禁用 explore subagent 探索已文档化知识"这条规则。
**修复**：本文件的"硬性触发"规则就是为此设立——以后任何 `E:\opencode` 任务，第一步读 WORK_RULES.md，避免重复犯错。

### 2026-09-03 — 读了 WORK_RULES.md 但跳过主架构文件，导致 deviceid 查错

**任务**：用户问昨天 RGB_B Test 测试状况。
**错误**：读了 WORK_RULES.md 但**跳过第二步"先找 `*Architecture_Summary*.md` 拿背景"**，直接调 iplas 工具。用了脚本标头旧注释的 deviceid `512162` 查到 0 笔，误判"昨天没生产"。经用户多次追问才：(1) 用用户给的 ISN 反查到真实 deviceid `516229`；(2) 读原始 iPLAS tool 发现 v2 `test_station_device_list` 端点；(3) 读 `E:\opencode\Arlo\ZIRIS\Public\iplas_config\StationConfig_*.xlsx` 发现 deviceid 权威映射（RGB_B Test → 516229~516232 共 4 台治具）。
**根因**：违反 WORK_RULES.md 第 10 行"先找架構文件"——虽然读了 WORK_RULES.md，但没执行它要求的第二步读主架构文件。如果一开始读了 `CENTIMANI_Architecture_Summary.md`，会知道 `DEVID_1..8` 在 Global.ini 的定义和架构文件覆盖范围，进而定位 deviceid 权威源头（StationConfig xlsx），不会盲目信脚本标头旧注释。
**修复**：WORK_RULES.md 已知陷阱已补充 deviceid 查询方法（StationConfig xlsx 为最权威源头）。**执行层面必须严格遵守"操作前"三步全做**：读 WORK_RULES.md → 读主架构文件 → 读站别 README，不得跳过任何一步。

### 2026-09-04 — 读了 WORK_RULES.md 但没完全读完 + 没查架构 §8 就解释 ExecMode + 修格式不彻底

**任务**：死机后恢复工作，修改 Acoustic System xlsx，用户要求统一字体/填充色并加入 verify 规则。
**错误**（6 个，详见 `WORK_RULES.md` 尾部"教訓記錄"节）：
1. 没读 `_tools` 就写临时 openpyxl 脚本（违反 WORK_RULES.md 第 62 行）
2. 字体修复漏了字体颜色（只改 name/size，没全面扫描 color/bold/italic/alignment）
3. 通用规则塞进测站 README（应放 verify_xlsx.py 文档头 + WORK_RULES.md todo 模板）
4. 用户删 6 行后没主动检查实际状态（Index 跳号、README 过时记录没清理）
5. 对齐规则改错（用户说 col1-2 center，自行理解为全 center）
6. ExecMode `2:23` 解释成"重试 23 次"（架构 §8：N 是重试起点不是次数）
**根因**：不读文档先动手 + 修复不彻底 + 位置/状态假设错误
**修复**：教训已写入 `WORK_RULES.md` 尾部，预防措施已固化

---

## 通用原则

- **Python 环境**：执行 Python 脚本统一用 `E:\AI\Python313\python.exe`（即 `C:\Users\aben_wang\AppData\Local\Programs\Python\Python313\python.exe`）。**不要**用 Doctor venv 或其他环境（经实测 Doctor venv 无 openpyxl 等组件）。
- **pip 安装组件**：如需安装第三方包，使用清华镜像源加速：
  ```powershell
  & 'E:\AI\Python313\python.exe' -m pip install <package> -i https://pypi.tuna.tsinghua.edu.cn/simple
  ```
- **本文件不重复 WORK_RULES.md 的内容**：WORK_RULES.md 会动态更新，本文件只定义"必须先读它"这一触发动作。
- **找不到文件不要报错放弃**：按 WORK_RULES.md 第 19 行，动态探索目录，目录结构会变。
- **xlsx 写操作**：触发全局 AGENTS.md 的"xlsx 写操作强制工作流" + WORK_RULES.md 的 excel_resave/verify_xlsx 规则。先读 WORK_RULES.md 再动手。
