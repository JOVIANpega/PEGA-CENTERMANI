# -*- coding: utf-8 -*-
"""
Centimani Studio - 10-Point Deep Logic & Optimization Auditor (Script Doctor V2.1)
Includes Smart Step-Target Inference & Interactive Choice Cards for Zero-Burden Fixing.
"""
import os
import re
from .golden_data import get_valid_test_ids

_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_PROJECT_ROOT = os.path.dirname(_BASE_DIR)
VALID_EXEC_PREFIXES = {"0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"}


def _build_title_blocks(steps):
    """Groups a station sheet's steps into Title blocks with 0-indexed relative step offsets."""
    blocks = []
    curr_block = None
    for idx, step in enumerate(steps):
        s_title = str(step.get("Title", "")).strip()
        if s_title != "" or curr_block is None:
            curr_block = {
                "title": s_title or "Untitled",
                "start_idx": idx,
                "steps": []
            }
            blocks.append(curr_block)
        offset = len(curr_block["steps"])
        curr_block["steps"].append({
            "global_idx": idx,
            "row_num": idx + 2,
            "offset": offset,
            "step": step
        })
    return blocks


def _infer_smart_retry_target(block_steps, curr_offset):
    """
    Infers the most likely intended retry target (0..curr_offset-1) when ExecMode 2:X is out of bounds.
    - If curr_offset == 0: returns ("1", "當前已是區塊第 0 步，建議改為 '1' (單步直接重試)")
    - If previous step (curr_offset - 1) is a setup/write command (e.g. setenv, Delay, send command):
      recommends 2:{curr_offset-1}.
    - Otherwise recommends 2:0.
    """
    if curr_offset == 0:
        return "1", "當前已是本區塊第 0 步，改為 '1' (單步原地重試)"

    curr_send = str(block_steps[curr_offset]["step"].get("Send", "")).strip().lower()
    prev_step = block_steps[curr_offset - 1]
    prev_send = str(prev_step["step"].get("Send", "")).strip()

    # Check if previous step is a paired write/setup command (e.g. fw_setenv before fw_printenv, or Delay before check)
    if ("printenv" in curr_send and "setenv" in prev_send.lower()) or (curr_offset >= 1 and not prev_send.startswith(":SfEnabled")):
        rec_mode = f"2:{curr_offset - 1}"
        return rec_mode, f"退回上一步 [步號 {curr_offset - 1}] ({prev_send[:32]}) 重新執行"

    return "2:0", f"退回本區塊最開頭 [步號 0] ({str(block_steps[0]['step'].get('Send', ''))[:32]})"


def _infer_smart_cond_target(block_steps, curr_offset, p_step, f_step):
    """
    Infers the most likely intended 4:Pass,Fail target when p_step or f_step is out of bounds or backward.
    - If curr_offset is ALREADY the last step of the Title block (curr_offset == len(block_steps) - 1),
      there is no later step to jump to -> recommend '0' (for :Delay) or '1' (for normal commands).
    - Often ':Delay,\"000\"' with '4:17,17' is an unconditional jump to the end of the Title block!
    """
    last_offset = len(block_steps) - 1
    curr_send = str(block_steps[curr_offset]["step"].get("Send", "")).strip()
    if curr_offset >= last_offset:
        rec = "0" if curr_send.startswith(":Delay") else "1"
        return rec, f"當前已是本區塊最後一步 [步號 {curr_offset}]，無後續步驟可跳轉，改為 '{rec}'"

    if p_step == f_step and p_step > last_offset:
        return f"4:{last_offset},{last_offset}", f"無條件跳至本區塊結尾 [步號 {last_offset}] ({str(block_steps[last_offset]['step'].get('Send', ''))[:28]})"

    new_p = min(max(p_step, curr_offset + 1), last_offset)
    new_f = min(max(f_step, curr_offset + 1), last_offset)
    return f"4:{new_p},{new_f}", f"修正跳轉至有效範圍 [Pass->步號 {new_p}, Fail->步號 {new_f}]"


def _is_block_skipped_or_paused(blk, run_phase_lbl=""):
    """Title 開頭為 '2,'（整段 Skip）或 Phase = '-1'（暫停）的區塊，免報邏輯死步/貫穿雜訊。"""
    t_raw = str(blk.get("title", "")).strip()
    if t_raw.split(",")[0].strip() == "2":
        return True
    b_steps = blk.get("steps", [])
    p0 = str(b_steps[0]["step"].get("Phase", "")).strip().split(":")[0].strip() if b_steps else ""
    eff_phase = p0 or str(run_phase_lbl or "").strip()
    return eff_phase == "-1"


def _analyze_block_jump_flow(st_name, blk, warnings, run_phase_lbl=""):
    """
    分析單一 Title 區塊內的跳轉控制流 (Control Flow)：
    1. 偵測因 4:P,F 跳轉而永遠走不到的「死步 (Unreachable Step)」。
    2. 偵測「分支貫穿 (Fall-through)」：當 4:P,F 分成 PASS(P) 與 FAIL(F) 兩條路徑 (P < F) 時，
       若 PASS 分支最後一步 (F - 1) 沒有設 4:N,N (例如跳至末行 :Delay) 跳過 FAIL 分支，
       執行完 PASS 分支後會直接掉進 FAIL 分支。
    """
    if _is_block_skipped_or_paused(blk, run_phase_lbl):
        return
    b_steps = blk.get("steps", [])
    b_len = len(b_steps)
    if b_len <= 1:
        return

    adj = {i: [] for i in range(b_len)}
    branch_splits = []
    for i, item in enumerate(b_steps):
        s_mode = str(item["step"].get("ExecMode", "")).strip()
        if s_mode.startswith("4:") and "," in s_mode:
            parts = s_mode[2:].split(",")
            if len(parts) == 2:
                try:
                    p_st, f_st = int(parts[0].strip()), int(parts[1].strip())
                    if 0 <= p_st < b_len:
                        adj[i].append(p_st)
                    if 0 <= f_st < b_len and f_st != p_st:
                        adj[i].append(f_st)
                    if i < p_st < f_st < b_len:
                        branch_splits.append((i, p_st, f_st, item["row_num"]))
                    continue
                except ValueError:
                    pass
        if i + 1 < b_len:
            adj[i].append(i + 1)

    visited = {0}
    queue = [0]
    while queue:
        cur = queue.pop(0)
        for nxt in adj.get(cur, []):
            if nxt not in visited:
                visited.add(nxt)
                queue.append(nxt)

    for i, item in enumerate(b_steps):
        if i not in visited:
            s_mode = str(item["step"].get("ExecMode", "")).strip()
            if s_mode != "6":
                warnings.append(
                    f"[{st_name} 第 {item['row_num']} 列] 跳轉死步警告：Title '{blk['title']}' 的第 {i} 步"
                    f" ({str(item['step'].get('Send', ''))[:30]}) 被前方 4:P,F 跳過且無任何路徑可到達"
                )

    for src_off, p_st, f_st, src_row in branch_splits:
        if f_st >= b_len - 1:
            # FAIL jumps directly to the last convergence/exit step of the block (Guard pattern)
            continue
        end_of_pass = f_st - 1
        if end_of_pass >= p_st:
            end_mode = str(b_steps[end_of_pass]["step"].get("ExecMode", "")).strip()
            has_skip_out = False
            if end_mode.startswith("4:") and "," in end_mode:
                try:
                    ep, ef = [int(x.strip()) for x in end_mode[2:].split(",", 1)]
                    if ep >= f_st and ef >= f_st:
                        has_skip_out = True
                except ValueError:
                    pass
            if not has_skip_out:
                end_row = b_steps[end_of_pass]["row_num"]
                warnings.append(
                    f"[{st_name} 第 {end_row} 列] 分支貫穿警告：第 {src_row} 列使用 4:{p_st},{f_st} 分流，"
                    f"但 PASS 分支末行（第 {end_row} 列）未設 4:N,N 跳過 FAIL 分支（步號 {f_st}），執行完會直接掉入 FAIL 分支"
                )


def _build_jump_summary(st_name, sheet_type, blk, block_retry_count, run_phase_lbl=""):
    """
    將含有 2:XX 或 4:P,F 的 Title 區塊翻譯為白話流程摘要，並判斷狀態 (ok / warning / error) 與一鍵推薦修法。
    """
    if _is_block_skipped_or_paused(blk, run_phase_lbl):
        return None
    b_steps = blk.get("steps", [])
    b_len = len(b_steps)
    if b_len == 0:
        return None

    narratives = []
    status = "ok"
    quick_fix = None
    has_jump = False

    def _step_brief(off_idx):
        if 0 <= off_idx < b_len:
            cmd = str(b_steps[off_idx]["step"].get("Send", "")).strip() or "(無指令)"
            return f"步 {off_idx:02d} ({cmd[:22]})"
        return f"步 {off_idx:02d} (⚠️越界)"

    for i, item in enumerate(b_steps):
        s_mode = str(item["step"].get("ExecMode", "")).strip()
        s_send = str(item["step"].get("Send", "")).strip() or "(無指令)"
        r_num = item["row_num"]

        if s_mode.startswith("2:"):
            has_jump = True
            try:
                r_pt = int(s_mode[2:].strip())
                if r_pt < 0 or r_pt > i or (i == 0 and r_pt > 0):
                    status = "error"
                    rec_mode, rec_reason = _infer_smart_retry_target(b_steps, i)
                    narratives.append(f"❌ 步 {i:02d} ({s_send[:22]})：失敗跳回步 {r_pt:02d}【越界錯誤，區塊僅 {b_len} 步】")
                    if not quick_fix:
                        quick_fix = {
                            "global_idx": item["global_idx"], "row_num": r_num, "field": "ExecMode",
                            "old": s_mode, "new": rec_mode, "label": f"一鍵修正第 {r_num} 列為 {rec_mode}（{rec_reason}）"
                        }
                else:
                    if block_retry_count == 0 and status == "ok":
                        status = "warning"
                    if block_retry_count is None:
                        retry_txt = "沿用預設重試設定"
                    elif block_retry_count > 0:
                        retry_txt = f"Title 重試上限 {block_retry_count} 次"
                    else:
                        retry_txt = "⚠️ Title RetryCount 明確設為 0"
                    narratives.append(f"↩ 步 {i:02d} ({s_send[:22]})：失敗時跳回 {_step_brief(r_pt)} 重試（{retry_txt}）")
            except ValueError:
                status = "error"
                narratives.append(f"❌ 步 {i:02d} ({s_send[:22]})：ExecMode '{s_mode}' 格式非整數")

        elif s_mode.startswith("4:") and "," in s_mode:
            has_jump = True
            parts = s_mode[2:].split(",")
            if len(parts) == 2:
                try:
                    p_st, f_st = int(parts[0].strip()), int(parts[1].strip())
                    if p_st <= i or f_st <= i:
                        status = "error"
                        rec_mode, rec_reason = _infer_smart_cond_target(b_steps, i, p_st, f_st)
                        narratives.append(f"❌ 步 {i:02d} ({s_send[:22]})：寫成 {s_mode} 往回跳【無窮迴圈風險】")
                        if not quick_fix:
                            quick_fix = {
                                "global_idx": item["global_idx"], "row_num": r_num, "field": "ExecMode",
                                "old": s_mode, "new": rec_mode, "label": f"一鍵修正第 {r_num} 列為 {rec_mode}"
                            }
                    elif p_st >= b_len or f_st >= b_len:
                        if status == "ok":
                            status = "warning"
                        rec_mode, rec_reason = _infer_smart_cond_target(b_steps, i, p_st, f_st)
                        narratives.append(
                            f"⚠️ 步 {i:02d} ({s_send[:22]})：跳轉 {s_mode} 超過區塊末行（步 {b_len - 1:02d}），建議收斂為 {rec_mode}"
                        )
                        if not quick_fix:
                            quick_fix = {
                                "global_idx": item["global_idx"], "row_num": r_num, "field": "ExecMode",
                                "old": s_mode, "new": rec_mode, "label": f"一鍵收斂第 {r_num} 列為 {rec_mode}"
                            }
                    elif p_st == f_st:
                        narratives.append(f"⏭ 步 {i:02d} ({s_send[:22]})：無論 PASS/FAIL 皆跳至 {_step_brief(p_st)} 匯流")
                    else:
                        narratives.append(
                            f"🔀 步 {i:02d} ({s_send[:22]})：PASS 走 {_step_brief(p_st)}，FAIL 跳 {_step_brief(f_st)}"
                        )
                        # Check fall-through (only when FAIL branch is NOT the final exit step of the block)
                        end_of_pass = f_st - 1
                        if i < p_st < f_st < b_len - 1 and end_of_pass >= p_st:
                            end_mode = str(b_steps[end_of_pass]["step"].get("ExecMode", "")).strip()
                            has_skip_out = False
                            if end_mode.startswith("4:") and "," in end_mode:
                                try:
                                    ep, ef = [int(x.strip()) for x in end_mode[2:].split(",", 1)]
                                    if ep >= f_st and ef >= f_st:
                                        has_skip_out = True
                                except ValueError:
                                    pass
                            if not has_skip_out:
                                if status == "ok":
                                    status = "warning"
                                end_item = b_steps[end_of_pass]
                                last_off = b_len - 1
                                narratives.append(
                                    f"⚠️ 分支貫穿風險：PASS 分支末行（步 {end_of_pass:02d} / 第 {end_item['row_num']} 列）"
                                    f"跑完未跳過 FAIL 分支，會直接掉入 {_step_brief(f_st)}"
                                )
                                if not quick_fix and end_of_pass < last_off:
                                    quick_fix = {
                                        "global_idx": end_item["global_idx"], "row_num": end_item["row_num"],
                                        "field": "ExecMode", "old": end_mode, "new": f"4:{last_off},{last_off}",
                                        "label": f"一鍵在步 {end_of_pass:02d} 補上 4:{last_off},{last_off}（跳至末行收尾）"
                                    }
                except ValueError:
                    status = "error"
                    narratives.append(f"❌ 步 {i:02d} ({s_send[:22]})：ExecMode '{s_mode}' 步號非整數")

    if not has_jump:
        return None

    tree_lines = []
    i = 0
    while i < b_len:
        s_mode = str(b_steps[i]["step"].get("ExecMode", "")).strip()
        s_send = (str(b_steps[i]["step"].get("Send", "")).strip() or "(無指令)")[:24]
        if s_mode.startswith("4:") and "," in s_mode:
            try:
                p_st, f_st = [int(x.strip()) for x in s_mode[2:].split(",", 1)]
                if p_st == f_st:
                    tgt = f"步 {p_st:02d}" + (" (⚠️越界)" if p_st >= b_len or p_st <= i else "")
                    tree_lines.append(f"[步 {i:02d}] {s_send}  ⏭ 無條件跳至 {tgt}")
                    i += 1
                    continue
                if i < p_st < f_st < b_len:
                    tree_lines.append(f"[步 {i:02d}] {s_send}")
                    p_end = f_st - 1
                    p_range = f"步 {p_st:02d}..{p_end:02d}" if p_end > p_st else f"步 {p_st:02d}"
                    p_end_mode = str(b_steps[p_end]["step"].get("ExecMode", "")).strip()
                    p_tail = ""
                    if p_end_mode.startswith("4:") and "," in p_end_mode:
                        p_tail = f" ──▶ ⏭ 跳至 ({p_end_mode})"
                    elif f_st < b_len - 1:
                        p_tail = " ──▶ ⚠️ 未跳出(貫穿)"
                    tree_lines.append(f"  ├─ PASS ──▶ [{p_range}]{p_tail}")
                    f_send = (str(b_steps[f_st]["step"].get("Send", "")).strip() or "(無指令)")[:20]
                    f_tag = " (末行收尾)" if f_st == b_len - 1 else ""
                    tree_lines.append(f"  └─ FAIL ──▶ [步 {f_st:02d}] {f_send}{f_tag}")
                    i = f_st
                    continue
                tree_lines.append(f"[步 {i:02d}] {s_send}  🔀 P→步{p_st:02d} / F→步{f_st:02d}")
                i += 1
                continue
            except ValueError:
                pass
        elif s_mode.startswith("2:"):
            tree_lines.append(f"[步 {i:02d}] {s_send}  ↩ 失敗跳回 {s_mode}")
            i += 1
            continue
        tree_lines.append(f"[步 {i:02d}] {s_send}")
        i += 1

    return {
        "sheet": st_name,
        "sheet_type": sheet_type,
        "title": blk.get("title", ""),
        "row_start": b_steps[0]["row_num"],
        "total_steps": b_len,
        "status": status,
        "narratives": narratives,
        "tree_text": "\n".join(tree_lines),
        "quick_fix": quick_fix
    }


def _collect_dll_search_dirs(src_file=""):
    """Returns prioritized directories (configured Centimani Device/API/Switch first, then source_file siblings)."""
    from .golden_data import get_configured_centimani_dir
    dirs = []
    cm_dir = get_configured_centimani_dir()
    if cm_dir and os.path.isdir(cm_dir):
        for sub in ("Device", "API", "Switch"):
            cand = os.path.join(cm_dir, sub)
            if os.path.isdir(cand):
                dirs.append(cand)
    if src_file and os.path.exists(src_file):
        f_dir = os.path.dirname(os.path.abspath(src_file))
        for cand in (
            os.path.join(f_dir, "Device"), os.path.join(f_dir, "API"), os.path.join(f_dir, "Switch"),
            os.path.join(os.path.dirname(f_dir), "Device"), os.path.join(os.path.dirname(f_dir), "API"), os.path.join(os.path.dirname(f_dir), "Switch"),
        ):
            if os.path.isdir(cand) and cand not in dirs:
                dirs.append(cand)
    for root_sub in ("Centmimani_Altas_TRY", "Centimani_1.5.3_sample"):
        for sub in ("Device", "API", "Switch"):
            cand = os.path.join(_PROJECT_ROOT, root_sub, sub)
            if os.path.isdir(cand) and cand not in dirs:
                dirs.append(cand)
    return dirs


def _iter_dut_connection_columns(d_row):
    """Yields (col_index, col_key) for Connection1..10 columns of a DUT row in numeric order."""
    conn_cols = []
    for key in d_row.keys():
        m_col = re.match(r"^Connection(\d+)\b", str(key).strip(), re.I)
        if m_col:
            conn_cols.append((int(m_col.group(1)), key))
    conn_cols.sort(key=lambda item: item[0])
    for col_idx, col_key in conn_cols:
        yield col_idx, col_key


_REF_DELIM_CALL_RE = re.compile(r'(:(?:SplitString|WithinString)((?:,"(?:\\.|[^"\\])*")+))')
_UNESC_COL_SEMI_RE = re.compile(r'(?<!\\)([:;])')


def _fix_ref_unescaped_delims(raw_ref):
    """Escape unescaped ':' and ';' inside quoted SplitString/WithinString Ref arguments."""
    def _repl_call(m):
        full = m.group(0)
        head_pos = full.find(",")
        fn_name = full[:head_pos]
        args_part = full[head_pos:]
        fixed_args = re.sub(
            r'"((?:\\.|[^"\\])*)"',
            lambda qm: '"' + _UNESC_COL_SEMI_RE.sub(r'\\\1', qm.group(1)) + '"',
            args_part,
        )
        return fn_name + fixed_args

    return _REF_DELIM_CALL_RE.sub(_repl_call, str(raw_ref or ""))


def audit_workspace(workspace):
    """
    Runs the 10-Point Logic & Optimization Audit on a workspace dict.
    Also produces `choice_cards` for interactive 1-click resolution of ambiguous logic errors,
    and `auto_fixable_count` for mechanical issues that can be fixed automatically.
    """
    errors = []
    warnings = []
    suggestions = []
    choice_cards = []
    jump_summaries = []
    valid_tids = get_valid_test_ids()

    # Collect defined instruments, switches, and globals
    inst_names = {str(r.get("Name", "")).strip() for r in workspace.get("instruments", []) if r.get("Name")}
    sw_names = {str(r.get("Name", "")).strip() for r in workspace.get("switches", []) if r.get("Name")}
    marco_names = set(workspace.get("marcos", {}).keys()) | set(workspace.get("stations", {}).keys())

    g_ini = workspace.get("global_ini", {})
    settings_vars = set(g_ini.get("Settings", {}).keys())
    scripts_vars = set(g_ini.get("Scripts", {}).keys())

    # Rule 5A: Check DUTs & mounted Instrument *$(VAR) against Global.ini [Settings]
    for sec_label, rows in [("DUTs", workspace.get("duts", [])), ("Instrument", workspace.get("instruments", []))]:
        for idx, r in enumerate(rows, start=2):
            is_unmounted_inst = (sec_label == "Instrument" and not str(r.get("Mount", "") or "").strip())
            row_text = " ".join([str(v) for v in r.values() if v])
            for m in re.finditer(r"\*\$\(([^)]+)\)", row_text):
                vname = m.group(1).strip()
                if vname not in settings_vars:
                    msg_var = f"[{sec_label} 第 {idx} 列] 變數 *$({vname}) 尚未在 Global.ini 的 [Settings] 區段宣告（系統將自動補入 [Settings]）"
                    if is_unmounted_inst:
                        suggestions.append(msg_var)
                    else:
                        warnings.append(msg_var)

    # Rule 5A-2: Ensure every non-empty Station sheet has matching rows in DUTs (otherwise Centimani throws "No any DUT is set.")
    dut_station_prefixes = {
        str(d.get("Station", "")).split(",")[0].strip()
        for d in workspace.get("duts", [])
        if str(d.get("Station", "")).strip()
    }
    for st_n, st_rows in workspace.get("stations", {}).items():
        if st_rows and st_n not in dut_station_prefixes:
            errors.append(
                f"[DUTs 表] 找不到測試站 '{st_n}' 的 DUT 設定列（Centimani 啟動將報錯 'No any DUT is set.'，一鍵修復可自動補齊）"
            )

    # Rule 5A-3: Ensure Connection1..10 names are unique within each DUT row
    # (In CentimaniSystem.exe, DUT.ConnectionList is checked per DUT object; multi-DUT slots share aliases like UART/STCmd.)
    for idx_d, d_row in enumerate(workspace.get("duts", []), start=2):
        st_prefix = str(d_row.get("Station", "")).split(",")[0].strip() or "?"
        seen_c = set()
        for _, c_col in _iter_dut_connection_columns(d_row):
            c_raw = str(d_row.get(c_col, "")).strip()
            m_cn = re.match(r'^"[^"]*","([^"]*)"', c_raw)
            if m_cn:
                c_name = m_cn.group(1).strip()
                if c_name:
                    if c_name in seen_c:
                        errors.append(
                            f"[DUTs 第 {idx_d} 列] 站別 '{st_prefix}' 同一 DUT 列內出現重複連線名稱 '{c_name}'（Centimani 啟動將報錯 'Connection Name :{c_name} is duplicate.'，一鍵修復可自動區隔）"
                        )
                    else:
                        seen_c.add(c_name)

    # Rule 5B: Check Instrument ControlDLL version against disk PE FileVersion
    src_file = workspace.get("source_file", "")
    base_search_dirs = _collect_dll_search_dirs(src_file)

    try:
        import win32api
        def _get_dll_ver(dll_name):
            if not dll_name:
                return None
            clean_name = os.path.basename(dll_name).strip()
            for s_dir in base_search_dirs:
                cand = os.path.join(s_dir, clean_name)
                if os.path.exists(cand):
                    try:
                        info = win32api.GetFileVersionInfo(cand, "\\")
                        ms, ls = info["FileVersionMS"], info["FileVersionLS"]
                        return f"{ms>>16}.{ms&0xFFFF}.{ls>>16}.{ls&0xFFFF}"
                    except Exception:
                        pass
            return None

        for idx, inst_row in enumerate(workspace.get("instruments", []), start=2):
            c_dll = inst_row.get("ControlDLL", "")
            pe_ver = _get_dll_ver(c_dll)
            if pe_ver:
                declared_ver = str(inst_row.get("Version", "")).strip()
                if declared_ver != pe_ver:
                    is_mounted = bool(str(inst_row.get("Mount", "") or "").strip())
                    msg_ver = f"[Instrument 第 {idx} 列] 儀器 {inst_row.get('Name','')} 的 ControlDLL ({c_dll}) 版本 '{declared_ver}' 與實體 DLL 版本 '{pe_ver}' 不符！(Centimani 將報 Version mismatch，存檔時將自動校正為 {pe_ver})"
                    if is_mounted:
                        errors.append(msg_ver)
                    else:
                        suggestions.append(msg_ver)
    except Exception:
        pass

    # Audit each Station Sheet
    all_inst_rows = workspace.get("instruments", [])
    ws_headers_a1 = workspace.get("_station_headers_a1") or {}
    for st_name, steps in workspace.get("stations", {}).items():
        if not steps:
            continue
        if st_name in ws_headers_a1:
            a1_val = str(ws_headers_a1.get(st_name) or "").strip()
            if not re.match(r"^Index_\d+$", a1_val):
                errors.append(
                    f"[{st_name} 第 1 列 A1] Station 表頭為 '{a1_val or '(空白)'}'，必須為 'Index_NNN' 格式（否則 Centimani 載入將報錯 '序列未包含項目'，一鍵修復可自動還原）"
                )

        # Collect instruments mounted specifically to this station (from Instrument Sheet Col A 'Mount')
        mounted_insts = []
        mounted_funcs_low = set()
        mounted_names_low = set()
        mounted_dlls_low = set()
        for ir in all_inst_rows:
            m_tokens = [x.strip() for x in str(ir.get("Mount", "")).split(",") if x.strip()]
            if st_name in m_tokens:
                mounted_insts.append(ir)
                i_nm = str(ir.get("Name", "")).strip().lower()
                if i_nm:
                    mounted_names_low.add(i_nm)
                c_dll_low = str(ir.get("ControlDLL", "")).strip().lower()
                if c_dll_low:
                    mounted_dlls_low.add(c_dll_low)
                for fn in str(ir.get("Functions", "")).split(","):
                    if fn.strip():
                        mounted_funcs_low.add(fn.strip().lower())
        all_inst_funcs_low = {
            fn.strip().lower()
            for ir in all_inst_rows
            for fn in str(ir.get("Functions", "")).split(",")
            if fn.strip()
        }
        sw_names_low = {str(sn).strip().lower() for sn in sw_names if str(sn).strip()}

        # Pre-collect station DUT connection types (e.g. TCP vs SSH alias check per Architecture §23.4)
        st_conn_type_by_name = {}
        duts_all = workspace.get("duts", [])
        st_duts = [dr for dr in duts_all if str(dr.get("Station", "")).split(",")[0].strip() == st_name]
        for dr in (st_duts if st_duts else duts_all):
            for _, c_col in _iter_dut_connection_columns(dr):
                c_raw = str(dr.get(c_col, "")).strip()
                m_cn = re.match(r'^"([^"]*)"\s*,\s*"([^"]*)"', c_raw)
                if m_cn:
                    c_tp, c_nm = m_cn.group(1).strip().lower(), m_cn.group(2).strip().lower()
                    if c_nm:
                        st_conn_type_by_name[c_nm] = c_tp

        blocks = _build_title_blocks(steps)

        # Pre-scan all defined $global vars across the entire sheet so we know if a local var was defined earlier
        defined_local_by_title = {}  # var_name -> list of (title_name, row_num, global_idx)
        defined_global_vars = {"$ISN", "$sfisLANMAC", "$sfisWIFIMAC", "$sf69PN"}

        for b_idx, blk in enumerate(blocks):
            for item in blk["steps"]:
                s_ref = str(item["step"].get("Ref", "")).strip()
                s_send = str(item["step"].get("Send", "")).strip()
                if s_ref:
                    for part in s_ref.split(";"):
                        v_raw = part.split(":")[0].strip()
                        if not v_raw:
                            continue
                        if v_raw.startswith("$"):
                            defined_global_vars.add(v_raw[1:])
                        else:
                            defined_local_by_title.setdefault(v_raw, []).append((b_idx, item["row_num"], item["global_idx"]))
                if s_send.startswith((":SetVal", ":SetOprVal", ":SetCdtiVal")):
                    m_set = re.search(r'"(\$?[A-Za-z0-9_]+)"', s_send)
                    if m_set:
                        vn = m_set.group(1)
                        if vn.startswith("$"):
                            defined_global_vars.add(vn[1:])
                        else:
                            defined_local_by_title.setdefault(vn, []).append((b_idx, item["row_num"], item["global_idx"]))

        has_phase_97 = False
        seen_phases = {}
        prev_phase_val = None
        obtain_lock_open = False
        obtain_lock_row = None
        ni6008_single_Check_streak = 0

        # CentimaniSystem.exe LoadNewFormatScript mandatory checks (:ShowISN & :SfCheckRoute + unique Title per Phase)
        show_isn_idx = None
        sf_route_idx = None
        for r_i, r_obj in enumerate(steps):
            s_cmd_low = str(r_obj.get("Send", "")).strip().lower()
            if show_isn_idx is None and s_cmd_low.startswith(":showisn"):
                show_isn_idx = r_i
            if sf_route_idx is None and s_cmd_low.startswith(":sfcheckroute"):
                sf_route_idx = r_i
        if show_isn_idx is None:
            errors.append(
                f"[{st_name}] 缺少必要前置指令 :ShowISN（Centimani 載入將報錯 'DUT1 can't find \":ShowISN\" function.'，一鍵修復可自動補齊）"
            )
        if sf_route_idx is None:
            errors.append(
                f"[{st_name}] 缺少必要前置指令 :SfCheckRoute（Centimani 載入將報錯 'DUT1 can't find \":SfCheckRoute\" function.'，一鍵修復可自動補齊）"
            )
        if show_isn_idx is not None and sf_route_idx is not None and show_isn_idx > sf_route_idx:
            errors.append(
                f"[{st_name}] :ShowISN 必須排在 :SfCheckRoute 之前（Centimani 載入將報錯 'Please execute ShowISN first.'）"
            )

        cur_phase_lbl = ""
        titles_in_phase = {}
        for blk_chk in blocks:
            first_step = blk_chk["steps"][0]["step"]
            p_raw = str(first_step.get("Phase", "")).strip()
            t_first = str(first_step.get("Title", "")).strip()
            if p_raw:
                cur_phase_lbl = p_raw.split(":")[0].strip()
                if cur_phase_lbl != "-1" and not t_first:
                    errors.append(
                        f"[{st_name} 第 {blk_chk['steps'][0]['row_num']} 列] Phase '{p_raw}' 起始列缺少 Title 名稱（Centimani 將報錯 'The Phase {cur_phase_lbl} lacks title !!!'）"
                    )
            t_raw = str(blk_chk.get("title", "")).strip()
            t_norm = t_raw.split(",")[1].strip() if "," in t_raw else t_raw
            if cur_phase_lbl and cur_phase_lbl != "-1" and t_norm and t_first:
                key_pt = (cur_phase_lbl, t_norm)
                if key_pt in titles_in_phase:
                    errors.append(
                        f"[{st_name}] 同一個 Phase {cur_phase_lbl} 內存在重複的 Title '{t_norm}'（Centimani 將報錯 'There are duplicated titles ({t_norm}) in the Phase {cur_phase_lbl} !!!'）"
                    )
                else:
                    titles_in_phase[key_pt] = True

        run_phase_lbl = ""
        for b_idx, blk in enumerate(blocks):
            b_steps = blk["steps"]
            b_len = len(b_steps)
            b0_p = str(b_steps[0]["step"].get("Phase", "")).strip()
            if b0_p:
                run_phase_lbl = b0_p.split(":")[0].strip()
            blk_is_paused = (run_phase_lbl == "-1")
            blk_is_skipped = _is_block_skipped_or_paused(blk, run_phase_lbl)
            _analyze_block_jump_flow(st_name, blk, warnings, run_phase_lbl)
            title_parts = [p.strip() for p in str(blk.get("title", "")).split(",")]
            block_retry_count = None
            if len(title_parts) >= 3 and title_parts[2] != "":
                try:
                    block_retry_count = int(title_parts[2])
                except ValueError:
                    block_retry_count = None
            block_has_retry2_warned = False
            js = _build_jump_summary(st_name, "Station", blk, block_retry_count, run_phase_lbl)
            if js:
                jump_summaries.append(js)

            # Local vars defined so far within THIS Title block
            curr_block_locals = set()
            active_title_inst = ""
            dup_inst_suggested = False
            validated_vars_in_block = set()
            prev_transport_unisolated = False

            for item in b_steps:
                idx = item["global_idx"]
                r_num = item["row_num"]
                offset = item["offset"]
                step = item["step"]

                s_idx = str(step.get("Index", "")).strip()
                s_phase = str(step.get("Phase", "")).strip()
                s_title = str(step.get("Title", "")).strip()
                s_marco = str(step.get("Marco", "")).strip()
                s_inst = str(step.get("Instrument", "")).strip()

                if s_inst:
                    if offset > 0 and s_inst == active_title_inst:
                        if not dup_inst_suggested:
                            dup_inst_suggested = True
                            suggestions.append(
                                f"[{st_name} 第 {r_num} 列] 同一 Title 區塊 '{blk['title']}' 內連續重複填寫 Instrument '{s_inst}'（依實戰腳本規範僅需於首列或切換功能列寫一次，自動修復可代為精簡）"
                            )
                    else:
                        active_title_inst = s_inst
                s_sw = str(step.get("Switch", "")).strip()
                s_send = str(step.get("Send", "")).strip()
                s_reply = str(step.get("Reply", "")).strip()
                s_endp = str(step.get("EndPrompt", "")).strip()
                s_ref = str(step.get("Ref", "")).strip()
                s_val = str(step.get("Validation", "")).strip()
                s_wait = str(step.get("Waiting", "")).strip()
                s_mode = str(step.get("ExecMode", "")).strip()
                s_prompt = str(step.get("Prompt", "")).strip()
                s_tid = str(step.get("TestID", "")).strip()

                # Rule 8: Reply multi-condition syntax check (cannot mix && and ||; && clauses require @)
                if s_reply:
                    if "&&" in s_reply and "||" in s_reply:
                        errors.append(
                            f"[{st_name} 第 {r_num} 列] Reply '{s_reply}' 不可同時混用 '&&' 與 '||'（Centimani 解析將失效）"
                        )
                    elif "&&" in s_reply:
                        and_parts = [p.strip() for p in s_reply.split("&&") if p.strip()]
                        if any(not p.startswith("@") for p in and_parts):
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] Reply 使用 '&&' 多條件時，每個子條件皆建議加上 '@' 前綴（例如 '@OK&&@PASS'）"
                            )

                # Rule 8B: Loose '@#' reply trap without EndPrompt / Prompt / Validation protection
                if not blk_is_paused and not blk_is_skipped and s_mode != "6":
                    is_transport_cmd = ("@" in s_send and not s_send.startswith(":"))
                    if s_reply == "@#" and not s_endp and not s_prompt and not s_val and is_transport_cmd:
                        payload_low = s_send.split("@", 1)[1].strip().lower()
                        is_harmless_cleanup = bool(re.match(r"^(?:rm\s|mkdir\s|cd\s|echo\s|\\r|\\n|$)", payload_low))
                        is_risky_cmd = any(k in payload_low for k in ("wget ", "tftp ", "otaunpack", "flash", "burn", "diag "))
                        if not is_harmless_cleanup and (is_risky_cmd or prev_transport_unisolated):
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] Reply 僅為寬鬆 '@#' 且缺少 EndPrompt / Prompt / Validation 保護（若指令異常或長下載未完成卻回傳 '#' 提示符，可能誤判 PASS）"
                            )
                    prev_transport_unisolated = bool(is_transport_cmd and not s_endp and not s_prompt)

                # Rule 2: Index continuity
                expected_idx = f"{idx:03d}"
                if s_idx != expected_idx and s_idx != str(idx):
                    warnings.append(f"[{st_name} 第 {r_num} 列] Index 序號 '{s_idx}' 不連續（應為 '{expected_idx}'，可自動重編）")

                # Rule 8: Phase lifecycle & mandatory Title on Phase start row
                if s_phase != "":
                    p_num_str = s_phase.split(":")[0].strip()
                    if p_num_str != "-1" and not s_title:
                        errors.append(
                            f"[{st_name} 第 {r_num} 列] Phase '{s_phase}' 起始列缺少 Title 名稱（Centimani 將報錯 'The Phase {p_num_str} lacks title !!!'）"
                        )
                    try:
                        p_int = int(float(p_num_str))
                        if p_int == 97:
                            has_phase_97 = True
                        if 1 <= p_int <= 96:
                            if p_int in seen_phases and p_int != prev_phase_val:
                                warnings.append(
                                    f"[{st_name} 第 {r_num} 列] Phase '{p_int}' 與第 {seen_phases[p_int]} 列重複（官方建議 1~96 避免重複 Phase）"
                                )
                            seen_phases[p_int] = r_num
                        prev_phase_val = p_int
                    except ValueError:
                        errors.append(f"[{st_name} 第 {r_num} 列] Phase 欄位值 '{s_phase}' 非有效整數！")

                # Rule 1: TestID validation (official DV tooltip exempts rows that invoke a Marco subroutine; skipped/paused blocks skip noisy V2.04 warnings)
                if not s_tid:
                    if not s_marco and not blk_is_skipped:
                        errors.append(f"[{st_name} 第 {r_num} 列] 缺少第 16 欄 TestID（系統可自動補齊合法 7 碼代碼）")
                elif not blk_is_skipped and len(s_tid) != 7 and "," not in s_tid and ";" not in s_tid:
                    warnings.append(f"[{st_name} 第 {r_num} 列] TestID '{s_tid}' 長度非標準 7 碼")
                elif not blk_is_skipped and valid_tids and s_tid not in valid_tids and "," not in s_tid and ";" not in s_tid:
                    warnings.append(f"[{st_name} 第 {r_num} 列] TestID '{s_tid}' 未出現在 Test Item Code V2.04 標準表中")

                # Rule 1B: Title comma syntax typo guard (e.g. '0.THERMAL,1' -> '0,THERMAL,1')
                if s_title and re.match(r"^\d+\.[^,]+", s_title):
                    warnings.append(
                        f"[{st_name} 第 {r_num} 列] Title '{s_title}' 開頭使用句點 '.' 分隔（應為半形逗號 ','，如 '0,THERMAL,1'，否則引擎可能誤判啟用碼）"
                    )

                # Rule 5C: Instrument (Col E) & Switch (Col F) vs mounted devices consistency check (exempt Phase=-1 & skipped 2,Title blocks)
                if all_inst_rows and not blk_is_paused and not blk_is_skipped:
                    if s_inst and s_inst.lower() not in mounted_funcs_low:
                        if s_inst.lower() in all_inst_funcs_low:
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] Instrument '{s_inst}' 存在於 Instrument 表，但對應裝置之 Mount 欄未包含站別 '{st_name}'"
                            )
                        else:
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] Instrument '{s_inst}' 未出現於已掛載至 '{st_name}' 裝置的 Functions 清單中"
                            )
                    if s_sw:
                        sw_head = s_sw.split(",", 1)[0].strip().lower()
                        sw_base = re.sub(r"-\{\d+\}$", "", sw_head)
                        sw_matched = (
                            sw_head in sw_names_low
                            or sw_head in mounted_names_low
                            or (sw_base != sw_head and any(mn == sw_base or mn.startswith(sw_base + "-") for mn in mounted_names_low))
                        )
                        if not sw_matched:
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] Switch 欄指向 '{s_sw}'，但在已掛載至 '{st_name}' 的 Instrument/Switch 中找不到對應名稱（謹防像 PS2005 vs PSS1503 之錯名地雷）"
                            )

                # Rule 3: ExecMode relative step bounds + interactive choice card generation
                if s_mode == "":
                    warnings.append(f"[{st_name} 第 {r_num} 列] ExecMode 為空白（建議明確填寫 0 或 1）")
                elif re.fullmatch(r"\*\$\([^)]+\)", s_mode):
                    # Dynamic variable ExecMode such as *$(AULAB), *$(execmode_n) used in production scripts
                    pass
                else:
                    mode_head = s_mode.split(":")[0].strip()
                    cmd_head_low = s_send.split(",", 1)[0].strip().lower()
                    if cmd_head_low in (":sfcheckroute", ":sfgetversion", ":sfssdinputdata") and mode_head not in ("8", "9", "10", "11"):
                        errors.append(
                            f"[{st_name} 第 {r_num} 列] SFIS 指令 '{s_send.split(',', 1)[0].strip()}' 之 ExecMode='{s_mode}' "
                            f"不合 Centimani 1.2.1.2 規定（必須為 8~11，否則主程式將報錯 'ExecMode of {s_send.split(',', 1)[0].strip().lstrip(':')} must be 8~11.'，一鍵修復可自動改為 8/9）"
                        )
                    elif cmd_head_low in (":sfgetimac", ":sfsavelinkdata") and mode_head not in ("6", "8", "9"):
                        errors.append(
                            f"[{st_name} 第 {r_num} 列] SFIS 指令 '{s_send.split(',', 1)[0].strip()}' 之 ExecMode='{s_mode}' "
                            f"不合規定（必須為 8 或 9，否則主程式將報錯 'ExecMode of {s_send.split(',', 1)[0].strip().lstrip(':')} must be 8 or 9.'）"
                        )
                    if re.search(r',""\$[A-Za-z_]', s_send):
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] Send 指令 '{s_send}' 變數前出現重複雙引號 '\"\"$'（請移除多餘引號以免主程式變數解析失敗）"
                        )
                    if ':SplitString,"\\,"' in s_ref:
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] Ref '{s_ref}' 在 SplitString 誤用跳脫逗號 '\\,'（Centimani 僅還原 \\: 與 \\;，逗號應直接寫為 \",\"）"
                        )
                    if _fix_ref_unescaped_delims(s_ref) != s_ref:
                        errors.append(
                            f"[{st_name} 第 {r_num} 列] Ref '{s_ref}' 參數內含未跳脫之冒號 ':' 或分號 ';'（Centimani 載入時會誤分割函式名稱並報錯 The Ref function doesn't define，應寫為 \\: 或 \\;）"
                        )
                    if cmd_head_low == ":sfgetimac" and ':SplitString,"\\;"' in s_ref and "%len,12,12" in s_val:
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] :SfGetiMAC 多 MAC 回傳常以逗號分隔（如 MAC1,MAC2），建議改用 :SubString,\"0\",\"12\"; 或 :SplitString,\",\",\"0\";"
                        )
                    if mode_head not in VALID_EXEC_PREFIXES:
                        errors.append(f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 主代碼無效（僅支援 0~11）")
                    elif mode_head == "2":
                        if block_retry_count == 0 and not block_has_retry2_warned:
                            block_has_retry2_warned = True
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] 步驟使用 ExecMode '{s_mode}' 重試，"
                                f"但所屬 Title '{blk['title']}' 將 RetryCount 明確設為 0，失敗時將不會重複執行"
                            )
                        if ":" not in s_mode:
                            errors.append(f"[{st_name} 第 {r_num} 列] ExecMode '2' 缺少冒號與 RetryPoint（格式應為 2:0）")
                        else:
                            try:
                                r_pt = int(s_mode.split(":", 1)[1].strip())
                                if r_pt < 0 or r_pt > offset or (offset == 0 and r_pt >= 0 and r_pt > 0):
                                    rec_mode, rec_reason = _infer_smart_retry_target(b_steps, offset)
                                    errors.append(
                                        f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 重試步號 ({r_pt}) 越界！"
                                        f"（當前位於 Title '{blk['title']}' 的第 {offset} 步，區塊共 {b_len} 步 👉 推薦改為 '{rec_mode}'：{rec_reason}）"
                                    )
                                    # Build interactive choice card
                                    options = [
                                        {"value": rec_mode, "label": f"【智慧推薦】改為 {rec_mode} — {rec_reason}", "recommended": True}
                                    ]
                                    if rec_mode != "2:0" and offset > 0:
                                        options.append({
                                            "value": "2:0",
                                            "label": f"改為 2:0 — 退回本區塊第 0 步 ({str(b_steps[0]['step'].get('Send', ''))[:35]})",
                                            "recommended": False
                                        })
                                    if rec_mode != "1":
                                        options.append({
                                            "value": "1",
                                            "label": "改為 1 — 僅單步原地重試本行指令",
                                            "recommended": False
                                        })
                                    # Also list all valid prior steps in this Title block
                                    step_choices = []
                                    for prev_item in b_steps[:offset + 1]:
                                        p_off = prev_item["offset"]
                                        p_send = str(prev_item["step"].get("Send", "")).strip()
                                        p_desc = str(prev_item["step"].get("Description", "")).strip()
                                        step_choices.append({
                                            "offset": p_off,
                                            "row_num": prev_item["row_num"],
                                            "mode_val": f"2:{p_off}" if p_off < offset else "1",
                                            "text": f"[步號 {p_off} / 第 {prev_item['row_num']} 列] {p_send[:40]} ({p_desc[:24]})"
                                        })
                                    choice_cards.append({
                                        "card_id": f"{st_name}_{idx}_exec2",
                                        "sheet": st_name,
                                        "global_idx": idx,
                                        "row_num": r_num,
                                        "title_block": blk["title"],
                                        "current_offset": offset,
                                        "block_total_steps": b_len,
                                        "send_cmd": s_send,
                                        "description": str(step.get("Description", "")),
                                        "field": "ExecMode",
                                        "current_value": s_mode,
                                        "recommended_value": rec_mode,
                                        "issue_title": f"[{st_name} 第 {r_num} 列] 重試步號 '{s_mode}' 越界（本區塊共 {b_len} 步，目前在第 {offset} 步）",
                                        "options": options,
                                        "block_steps": step_choices
                                    })
                            except ValueError:
                                errors.append(f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 重試點非整數！")
                    elif mode_head == "4":
                        parts = s_mode.split(":", 1)[1].split(",") if ":" in s_mode else []
                        if len(parts) != 2:
                            errors.append(f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 格式錯誤（應為 4:PassStep,FailStep）")
                        else:
                            try:
                                p_st, f_st = int(parts[0].strip()), int(parts[1].strip())
                                is_backward = (p_st <= offset or f_st <= offset)
                                is_over = (p_st >= b_len or f_st >= b_len)
                                if is_backward or is_over:
                                    rec_mode, rec_reason = _infer_smart_cond_target(b_steps, offset, p_st, f_st)
                                    if is_backward:
                                        errors.append(
                                            f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 違反『不可往回跳 (<= 當前步號 {offset})』規定！"
                                        )
                                        issue_msg = f"[{st_name} 第 {r_num} 列] 條件跳轉 '{s_mode}' 往回跳（有無限迴圈風險，當前步號 {offset}）"
                                    else:
                                        warnings.append(
                                            f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 跳轉目標超過當前 Title 區塊總步數 ({b_len}) 👉 推薦改為 '{rec_mode}'"
                                        )
                                        issue_msg = f"[{st_name} 第 {r_num} 列] 條件跳轉 '{s_mode}' 超過區塊步數（本區塊最後一步為步號 {b_len - 1}）"
                                    options = [
                                        {"value": rec_mode, "label": f"【智慧推薦】改為 {rec_mode} — {rec_reason}", "recommended": True},
                                        {"value": "0", "label": "改為 0 — 不跳轉，依序往下執行", "recommended": False}
                                    ]
                                    step_choices = []
                                    for sub_item in b_steps:
                                        p_off = sub_item["offset"]
                                        p_send = str(sub_item["step"].get("Send", "")).strip()
                                        p_desc = str(sub_item["step"].get("Description", "")).strip()
                                        step_choices.append({
                                            "offset": p_off,
                                            "row_num": sub_item["row_num"],
                                            "mode_val": f"4:{p_off},{p_off}",
                                            "text": f"[步號 {p_off} / 第 {sub_item['row_num']} 列] {p_send[:40]} ({p_desc[:24]})"
                                        })
                                    choice_cards.append({
                                        "card_id": f"{st_name}_{idx}_exec4",
                                        "sheet": st_name,
                                        "global_idx": idx,
                                        "row_num": r_num,
                                        "title_block": blk["title"],
                                        "current_offset": offset,
                                        "block_total_steps": b_len,
                                        "send_cmd": s_send,
                                        "description": str(step.get("Description", "")),
                                        "field": "ExecMode",
                                        "current_value": s_mode,
                                        "recommended_value": rec_mode,
                                        "issue_title": issue_msg,
                                        "options": options,
                                        "block_steps": step_choices
                                    })
                            except ValueError:
                                errors.append(f"[{st_name} 第 {r_num} 列] ExecMode '{s_mode}' 跳轉步號非整數！")

                # Rule 4: Local vs Global ($) Ref variable lifecycle across Title blocks
                if s_ref:
                    for part in s_ref.split(";"):
                        v_raw = part.split(":")[0].strip()
                        if v_raw and not v_raw.startswith("$"):
                            curr_block_locals.add(v_raw)
                if s_send.startswith((":SetVal", ":SetOprVal", ":SetCdtiVal")):
                    m_set = re.search(r'"([A-Za-z0-9_]+)"', s_send)
                    if m_set:
                        curr_block_locals.add(m_set.group(1))

                row_all_str = f"{s_send} {s_val} {s_sw} {s_inst}"
                for m_var in re.finditer(r"(?<!\*)\*\(([^)$]+)\)", row_all_str):
                    used_v = m_var.group(1).strip()
                    if used_v in ["ISN", "60ISN", "SAGCSN", "SSN", "lbMAC", "cDT"]:
                        continue
                    if used_v not in curr_block_locals and used_v not in defined_global_vars:
                        prev_defs = defined_local_by_title.get(used_v, [])
                        earlier_defs = [d for d in prev_defs if d[0] < b_idx]
                        if earlier_defs:
                            def_row = earlier_defs[0][1]
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] 跨 Title 引用了變數 *({used_v})，但第 {def_row} 列定義時未加 '$' 前綴（離開該 Title 會被清空，系統可自動升級為 ${used_v}）"
                            )

                # Rule 5B: Station *$(VAR) in Global.ini [Scripts] (scan Send/Validation/Switch/Instrument AND Title/Waiting/ExecMode)
                row_gvar_str = f"{row_all_str} {s_title} {s_wait} {s_mode}"
                for m_gvar in re.finditer(r"\*\$\(([^)]+)\)", row_gvar_str):
                    gv = m_gvar.group(1).strip()
                    if gv not in scripts_vars:
                        if gv in settings_vars:
                            errors.append(
                                f"[{st_name} 第 {r_num} 列] 站位引用了 *$({gv})，但該變數只定義在 Global.ini [Settings] 而未定義於 [Scripts]！（系統可自動同步至 [Scripts]）"
                            )
                        else:
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] 測試步驟引用了未在 Global.ini [Scripts] 宣告的變數 *$({gv})（系統可自動補入 [Scripts]）"
                            )

                # Rule 7: :ObtainDevice / :ReleaseDevice pairing & ExecMode=3 (also guard :Dev.* before :ObtainDevice)
                if ":ObtainDevice" in s_send or ":ObtainSubDevice" in s_send:
                    obtain_lock_open = True
                    obtain_lock_row = r_num
                elif ":ReleaseDevice" in s_send or ":ReleaseSubDevice" in s_send:
                    obtain_lock_open = False
                    if s_mode not in ["3", "6"]:
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] :ReleaseDevice 的 ExecMode 應設為 '3' (Continue)，目前為 '{s_mode}'（系統可自動改為 3）"
                        )
                elif s_send.startswith(":Dev.") and s_mode != "6" and not blk_is_paused:
                    if not obtain_lock_open:
                        errors.append(
                            f"[{st_name} 第 {r_num} 列] 步驟呼叫 '{s_send.split(',')[0]}' 前尚未執行 :ObtainDevice（Centimani 實機將報錯 \"Don't obtain device.\"）"
                        )
                    if s_send.upper().startswith(":DEV.VOLAGE"):
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] 指令 '{s_send.split(',')[0]}' 疑似拼字錯誤，DaqUSBNi.dll 標準函式名稱為 ':Dev.VOLTAGE'"
                        )

                # Rule 12 (MD 실戰擴充): Feasa getallwavelength deadlock, DevUart :sDev.Send vs LED_analyser :sDev.Sent, :Utility.CMD relative CWD {0}, Telnet TCP1 vs SSH ISP mismatch
                if not blk_is_paused and not blk_is_skipped and s_mode != "6":
                    s_send_low = s_send.lower()
                    if "getallwavelength" in s_send_low:
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] 偵測到禁用指令 'getallwavelength'（Feasa 實測一次讀取全通道易造成 DLL ReadLine 阻塞卡死，請改用單通道 'getwavelengthNN'）"
                        )
                    has_devuart = any("devuart" in d for d in mounted_dlls_low)
                    has_led_analyser = any("led_analyser" in d for d in mounted_dlls_low)
                    if s_send_low.startswith(":sdev.sent,") and has_devuart and not has_led_analyser:
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] 已掛載 DevUart.dll 但誤用 LED_analyser 函式 ':sDev.Sent'（DevUart 體系應使用 ':sDev.Send'）"
                        )
                    elif s_send_low.startswith(":sdev.send,") and has_led_analyser and not has_devuart:
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] 已掛載 LED_analyser 但誤用 DevUart 函式 ':sDev.Send'（LED_analyser v2.1 體系應使用 ':sDev.Sent'）"
                        )
                    if s_send_low.startswith(":utility.cmd"):
                        u_args = re.findall(r'"([^"]*)"', s_send)
                        exe_a = u_args[0] if len(u_args) >= 1 else ""
                        prm_a = u_args[1] if len(u_args) >= 2 else ""
                        has_rel = any(tok in f"{exe_a} {prm_a}".lower() for tok in (".\\", "..\\", "tools\\", ".py"))
                        if has_rel and "{0}" not in s_send and not re.search(r"[A-Za-z]:\\", exe_a) and "*$(" not in exe_a:
                            warnings.append(
                                f"[{st_name} 第 {r_num} 列] :Utility.CMD 使用相對路徑或 .py 腳本卻未帶入 DUTs Parameter '{{0}}'（執行工作目錄可能偏向 System\\ 而找不到檔案，建議加入 {{0}} 或完整路徑）"
                            )
                    if st_conn_type_by_name:
                        alias_raw = ""
                        m_conn_step = re.match(r'^:Connect,"([^"]+)"', s_send, re.IGNORECASE)
                        if m_conn_step:
                            alias_raw = m_conn_step.group(1).strip()
                        elif "@" in s_send and not s_send.startswith(":"):
                            alias_raw = s_send.split("@", 1)[0].strip()
                        alias_low = alias_raw.lower()
                        has_tcp_conn = any(t == "tcp" for t in st_conn_type_by_name.values())
                        has_ssh_conn = any(t == "ssh" for t in st_conn_type_by_name.values())
                        if alias_low in ("isp", "ssh", "ssh1") and alias_low not in st_conn_type_by_name and has_tcp_conn and not has_ssh_conn:
                            errors.append(
                                f"[{st_name} 第 {r_num} 列] 步驟呼叫 SSH 別名 '{alias_raw}'，但 DUTs 僅設定 TCP (Telnet) 連線（Ziris DUT 僅有 telnetd 無 sshd，請改用 TCP1@ 或補齊 SSH 連線）"
                            )
                        elif alias_low.startswith("tcp") and alias_low not in st_conn_type_by_name and has_ssh_conn and not has_tcp_conn:
                            errors.append(
                                f"[{st_name} 第 {r_num} 列] 步驟呼叫 TCP/Telnet 別名 '{alias_raw}'，但 DUTs 僅定義 SSH 連線（請於 DUTs 補上 \"TCP\",\"{alias_raw}\" 連線字串）"
                            )

                # Rule 10: Cycle time optimization suggestions
                if "@" in s_send and not s_send.startswith(":") and s_endp == "" and s_wait not in ["", "0"]:
                    suggestions.append(
                        f"[{st_name} 第 {r_num} 列] 序列埠/命令列指令 '{s_send[:28]}...' 未設定 EndPrompt（如 # 或 >），設定後可縮短等待時間"
                    )
                if ":CheckLimit" in s_send:
                    m_cl_var = re.search(r'"\*\(([^)]+)\)"', s_send)
                    if (
                        m_cl_var
                        and not blk_is_paused
                        and not blk_is_skipped
                        and s_mode != "6"
                        and m_cl_var.group(1).strip().lower() in validated_vars_in_block
                    ):
                        warnings.append(
                            f"[{st_name} 第 {r_num} 列] 同一 Title 區塊先前已透過 Ref+Validation 驗證 '{m_cl_var.group(1).strip()}'，緊接重複呼叫 :CheckLimit 實測會導致 Centimani 截斷該 @STEP 後續 SPC CSV 欄位（建議移除冗餘 :CheckLimit 或拆出獨立 Title）"
                        )
                    ni6008_single_Check_streak += 1
                    if ni6008_single_Check_streak == 6:
                        suggestions.append(
                            f"[{st_name} 第 {r_num} 列] 連續多步單獨呼叫 :CheckLimit，建議可收納為共用 Marco 分頁以精簡主表"
                        )
                else:
                    ni6008_single_Check_streak = 0

                if not blk_is_paused and not blk_is_skipped and s_mode != "6" and s_val and not s_send.lower().startswith(":checklimit"):
                    for v_chk in re.findall(r"\(\s*([A-Za-z0-9_]+)\s*,", s_val):
                        validated_vars_in_block.add(v_chk.strip().lower())

                # Rule 11: CmdConsole@ external .py existence & Station-scoped DUTs Parameter {N} index check
                if s_mode != "6":
                    duts_rows = workspace.get("duts", [])
                    st_dut_rows = [
                        dr for dr in duts_rows
                        if str(dr.get("Station", "")).split(",")[0].strip() == st_name
                    ]
                    scope_dut_rows = st_dut_rows if st_dut_rows else duts_rows
                    max_dut_params = 0
                    for dr in scope_dut_rows:
                        p_str = str(dr.get("Parameter", "")).strip()
                        if p_str:
                            max_dut_params = max(max_dut_params, len([x for x in p_str.split(",") if x.strip() != ""]))
                    if max_dut_params > 0 or (st_dut_rows and not s_marco):
                        for m_p in re.finditer(r"\{(\d+)\}", f"{s_send} {s_ref}"):
                            p_idx = int(m_p.group(1))
                            if p_idx >= max_dut_params:
                                warnings.append(
                                    f"[{st_name} 第 {r_num} 列] 引用了 DUTs Parameter '{{{p_idx}}}'，但站別 '{st_name}' 於 DUTs 僅定義了 {max_dut_params} 個參數"
                                    + (f" (0~{max_dut_params - 1})" if max_dut_params > 0 else "（Parameter 為空）")
                                )
                    if "cmdconsole@" in s_send.lower() and ".py" in s_send.lower() and src_file and os.path.exists(src_file):
                        m_py = re.search(r"([A-Za-z0-9_.\-]+\.py)", s_send, re.IGNORECASE)
                        if m_py:
                            py_name = m_py.group(1)
                            f_dir = os.path.dirname(os.path.abspath(src_file))
                            parent_dir = os.path.dirname(f_dir)
                            found_py = any(
                                os.path.exists(os.path.join(d, py_name))
                                for d in (f_dir, parent_dir, os.path.join(f_dir, "Tools"), os.path.join(parent_dir, "Tools"))
                            )
                            if not found_py:
                                suggestions.append(
                                    f"[{st_name} 第 {r_num} 列] CmdConsole@ 呼叫外部腳本 '{py_name}'（未在同層或 Tools 目錄找到，請確認實際執行路徑是否正確）"
                                )

        if obtain_lock_open:
            warnings.append(f"[{st_name}] 腳本結束前仍有 :ObtainDevice (第 {obtain_lock_row} 列) 未呼叫 :ReleaseDevice 釋放")
        if not has_phase_97:
            warnings.append(f"[{st_name}] 缺少 Phase 97 (End Test 強制收尾階段)，建議加入斷電與治具復位步驟")

    # Also audit Marco sheets for jump logic & build summaries
    for m_name, m_steps in workspace.get("marcos", {}).items():
        if not isinstance(m_steps, list):
            continue
        m_blocks = _build_title_blocks(m_steps)
        for blk in m_blocks:
            _analyze_block_jump_flow(m_name, blk, warnings)
            t_parts = [p.strip() for p in str(blk.get("title", "")).split(",")]
            try:
                r_cnt = int(t_parts[2]) if len(t_parts) >= 3 and t_parts[2] != "" else None
            except ValueError:
                r_cnt = None
            js = _build_jump_summary(m_name, "Marco", blk, r_cnt)
            if js:
                jump_summaries.append(js)

    # Check Phase order regression across all stations
    from .block_sorter import find_phase_order_issues
    phase_order_issues, phase_order_warns = find_phase_order_issues(workspace)
    warnings.extend(phase_order_warns)

    # Separate mechanical auto-fixable warnings & non-blocking historical/style advisories from actionable manual-review warnings
    auto_fix_keywords = (
        "TestID ",
        "Index 序號",
        "ExecMode 為空白",
        ":ReleaseDevice 的 ExecMode",
        "跨 Title 引用了變數",
        "尚未在 Global.ini 的",
        "未在 Global.ini [Scripts] 宣告的變數",
        "表頭為 'Index_",
        "必須為 'Index_NNN'",
        "避免重複 Phase",
        "未呼叫 :ReleaseDevice",
        "缺少 Phase 97"
    )
    advisory_keywords = (
        "跳轉死步警告",
        "分支貫穿警告",
        "未出現在 Test Item Code V2.04 標準表中",
    )
    advisory_warnings = [w for w in warnings if any(k in w for k in advisory_keywords)]
    auto_fix_warnings = [
        w for w in warnings
        if w not in advisory_warnings and any(k in w for k in auto_fix_keywords)
    ]
    manual_warnings = [
        w for w in warnings
        if w not in auto_fix_warnings and w not in advisory_warnings
    ]

    # Build per-sheet health statistics for multi-sheet dashboard filtering
    sheet_stats = []
    all_sheet_items = [("Station", s) for s in workspace.get("stations", {}).keys()] + [
        ("Marco", m) for m, v in workspace.get("marcos", {}).items() if isinstance(v, list)
    ]
    for s_type, s_name in all_sheet_items:
        prefix = f"[{s_name}"
        s_errs = sum(1 for e in errors if e.startswith(prefix))
        s_warns = sum(1 for w in manual_warnings if w.startswith(prefix))
        s_adv = sum(1 for w in advisory_warnings if w.startswith(prefix))
        s_auto = sum(1 for w in auto_fix_warnings if w.startswith(prefix))
        s_jumps = [j for j in jump_summaries if j["sheet"] == s_name]
        s_j_issues = sum(1 for j in s_jumps if j["status"] in ("error", "warning"))
        sheet_stats.append({
            "sheet": s_name,
            "sheet_type": s_type,
            "errors": s_errs,
            "warnings": s_warns,
            "advisory_count": s_adv,
            "auto_fix_count": s_auto,
            "jump_blocks": len(s_jumps),
            "jump_issues": s_j_issues
        })

    return {
        "passed": len(errors) == 0,
        "error_count": len(errors),
        "warning_count": len(warnings),
        "manual_warning_count": len(manual_warnings),
        "advisory_warning_count": len(advisory_warnings),
        "auto_fix_warning_count": len(auto_fix_warnings),
        "suggestion_count": len(suggestions),
        "choice_card_count": len(choice_cards),
        "errors": errors,
        "warnings": warnings,
        "manual_warnings": manual_warnings,
        "advisory_warnings": advisory_warnings,
        "auto_fix_warnings": auto_fix_warnings,
        "suggestions": suggestions,
        "choice_cards": choice_cards,
        "jump_summaries": jump_summaries,
        "sheet_stats": sheet_stats,
        "phase_order_issues": phase_order_issues
    }


def _infer_script_var_default(vname):
    """Infer safe field default for dynamic Global.ini [Scripts] switches/timeouts/retries."""
    up = vname.upper()
    if "IP" in up and "SKIP" not in up:
        return "192.168.1.10"
    if any(k in up for k in ("TIMEOUT", "DELAY", "WAIT")):
        return "5000"
    if "RETRY" in up:
        return "3"
    if any(k in up for k in ("AULAB", "EXECMODE")):
        return "6"
    if any(k in up for k in ("LOCKTEST", "TITLESTATUS", "SPT")):
        return "2"
    return "DEFAULT_VAL"


def _sync_missing_script_vars(step, scripts_dict, settings_dict, label_prefix, fixed_logs):
    """Ensure every *$(VAR) referenced across any column of `step` is declared in [Scripts]."""
    row_text = " ".join([str(v) for v in step.values() if v])
    for m in re.finditer(r"\*\$\(([^)]+)\)", row_text):
        vname = m.group(1).strip()
        if vname not in scripts_dict:
            scripts_dict[vname] = settings_dict.get(vname, _infer_script_var_default(vname))
            fixed_logs.append(f"{label_prefix} 已自動將變數 *$({vname}) 補齊至 Global.ini [Scripts] 區段")


def auto_fix_workspace(workspace, user_choices=None):
    """
    One-Click Smart Repair Engine (V2.1):
    1. Re-indexes all steps sequentially (000, 001, ...) and updates Index_N header.
    2. Fills any empty TestID with valid 7-character code ('B7PL025').
    3. Upgrades cross-Title Ref variables to global '$VAR' automatically.
    4. Applies smart target inference (or user_choices from choice cards) to out-of-range ExecMode '2:X' and '4:P,F'.
    5. Sets :ReleaseDevice ExecMode to '3' (even if it was '0' or '6' at the end of a test).
    6. Syncs all *$(VAR) into the correct Global.ini section ([Settings] vs [Scripts]).
    Returns (fixed_logs, modified_cells) where modified_cells is a list of dicts for Excel highlighting.
    """
    user_choices = user_choices or {}
    fixed_logs = []
    modified_cells = list(workspace.get("_modified_cells", []))  # [{"sheet": st_name, "row": r_num, "col_name": "ExecMode", "old": ..., "new": ..., "note": ...}]

    g_ini = workspace.setdefault("global_ini", {"Settings": {}, "Scripts": {}})
    settings_dict = g_ini.setdefault("Settings", {})
    scripts_dict = g_ini.setdefault("Scripts", {})

    # 1. Sync DUTs & Instrument *$(VAR) to [Settings]
    for sec_key in ["duts", "instruments"]:
        for row in workspace.get(sec_key, []):
            row_text = " ".join([str(v) for v in row.values() if v])
            for m in re.finditer(r"\*\$\(([^)]+)\)", row_text):
                vname = m.group(1).strip()
                if vname not in settings_dict:
                    settings_dict[vname] = scripts_dict.get(vname, "192.168.1.10" if "IP" in vname else "COM1")
                    fixed_logs.append(f"已自動將環境表變數 *$({vname}) 補齊至 Global.ini [Settings] 區段")

    # 1-0. Ensure every active Station has matching DUTs rows & deduplicate per-Station (Resolves 'No any DUT is set.' and duplicate key errors)
    import copy as _copy
    duts = workspace.setdefault("duts", [])
    dut_station_prefixes = {
        str(d.get("Station", "")).split(",")[0].strip()
        for d in duts
        if str(d.get("Station", "")).strip()
    }
    proj_nm = str(workspace.get("project_name", "PROJECT") or "PROJECT").strip() or "PROJECT"
    for st_n, st_rows in workspace.get("stations", {}).items():
        if st_rows and st_n not in dut_station_prefixes:
            base_st = st_n[:-7] if st_n.endswith("_TAIPEI") and st_n[:-7] in dut_station_prefixes else ""
            tpl_rows = [d for d in duts if base_st and str(d.get("Station", "")).split(",")[0].strip() == base_st]
            if not tpl_rows and duts:
                tpl_rows = [duts[0]]
            if tpl_rows:
                for i_t, td in enumerate(tpl_rows, start=1):
                    nd = _copy.deepcopy(td)
                    old_s = str(nd.get("Station", "")).strip()
                    slot_s = old_s.split(",", 1)[1].strip() if "," in old_s else str(i_t)
                    nd["Station"] = f"{st_n},{slot_s}"
                    nd["DUT Name"] = f"{proj_nm}${st_n}" if i_t == 1 else f"{st_n}_{i_t}"
                    duts.append(nd)
            else:
                duts.append({
                    "Load": "*$(LOAD_1)",
                    "DUT Name": f"{proj_nm}${st_n}",
                    "Station": f"{st_n},1",
                    "Parameter": "*$(PCIP_1),*$(DUTIP_1),1",
                    "SFIS_DeviceID": "*$(DEVID_1)",
                    "ScanBarcode( {Name,Lengh,Pattern} )": "{ISN,3,[0-9A-Z]}",
                    "Connection1 (Type,Name,ConnectString)": '"Uart","UART","*$(DUT_UR1),115200,8,One,None,None,10000,5000"',
                    "Connection2 (Type,Name,ConnectString)": '"APP","CmdConsole","C:\\Windows\\System32\\cmd.exe,0,5000,"',
                    "Connection3 (Type,Name,ConnectString)": '"Uart","UARTF","*$(PCUART_fixture_1),9600,8,One,None,None,10000,5000"',
                    "Connection4(Type,Name,ConnectString)": "",
                })
            dut_station_prefixes.add(st_n)
            fixed_logs.append(f"[DUTs 表] 已為測試站 '{st_n}' 自動補齊 DUT 設定列（防止 Centimani 啟動報錯 'No any DUT is set.'）")

    if len(duts) >= 1:
        st_row_groups = {}
        for d in duts:
            sv = str(d.get("Station", "")).strip()
            sp = sv.split(",")[0].strip() if sv else (next(iter(workspace.get("stations", {}).keys()), "MB"))
            st_row_groups.setdefault(sp, []).append(d)

        proj_fallback = str(workspace.get("project_name", "")).strip() or "PROJ"
        slot_counters = {}
        for d in duts:
            st_val = str(d.get("Station", "")).strip()
            st_prefix = st_val.split(",")[0].strip() if "," in st_val else (st_val or "MB")
            slot_idx = slot_counters.get(st_prefix, 0) + 1
            slot_counters[st_prefix] = slot_idx
            group_len = len(st_row_groups.get(st_prefix, [d]))

            d_name = str(d.get("DUT Name", "")).strip()
            if not d_name or not d_name.endswith(st_prefix):
                d["DUT Name"] = f"{proj_fallback}${st_prefix}"
                fixed_logs.append(f"[DUTs 表] {st_prefix} 第 {slot_idx} 列 DUT Name 已標準化為 '{d['DUT Name']}'（符合 Project$StationName 規範）")

            # Update Station column per-station (preserve single-slot ',0' or dynamic '*$(...)', else 1..4)
            if "," in st_val:
                raw_slot = st_val.split(",", 1)[1].strip()
                if raw_slot == "0" and group_len == 1:
                    pass
                elif raw_slot.startswith("*$("):
                    pass
                elif group_len > 1 or raw_slot.isdigit():
                    d["Station"] = f"{st_prefix},{slot_idx}"

            # Enforce Connection1..10 uniqueness within each DUT row (multi-DUT slots 1..4 intentionally share aliases)
            seen_conn_names = set()
            for c_idx, c_col in _iter_dut_connection_columns(d):
                if d.get(c_col):
                    raw_c = str(d[c_col]).strip()
                    if "UtilityLibrary.dll" in raw_c:
                        d[c_col] = ""
                        fixed_logs.append(f"[DUTs 表] {st_prefix} 第 {slot_idx} 列已自動移除多餘的 UtilityLibrary 宣告（Centimani 內建加載，宣告會造成索引鍵衝突）")
                        continue
                    parts = [p.strip().strip('"') for p in raw_c.split(",")]
                    if len(parts) >= 2:
                        c_type = parts[0]
                        c_name = parts[1]
                        c_conn = ",".join(parts[2:])
                        if c_name in seen_conn_names:
                            new_c_name = f"{c_name}_{c_idx}"
                            d[c_col] = f'"{c_type}","{new_c_name}","{c_conn}"'
                            fixed_logs.append(f"[DUTs 表] {st_prefix} 第 {slot_idx} 列同一 DUT 內連線名稱 '{c_name}' 重複，已自動更名為 '{new_c_name}' 避免 Centimani 索引鍵衝突")
                            seen_conn_names.add(new_c_name)
                        else:
                            seen_conn_names.add(c_name)

    # 1A. Auto-verify & correct DLL versions in Instrument & Switch tables against disk PE FileVersion
    src_file = workspace.get("source_file", "")
    base_search_dirs = _collect_dll_search_dirs(src_file)

    try:
        import win32api
        def _get_dll_ver(dll_name):
            if not dll_name:
                return None
            clean_name = os.path.basename(dll_name).strip()
            for s_dir in base_search_dirs:
                cand = os.path.join(s_dir, clean_name)
                if os.path.exists(cand):
                    try:
                        info = win32api.GetFileVersionInfo(cand, "\\")
                        ms, ls = info["FileVersionMS"], info["FileVersionLS"]
                        return f"{ms>>16}.{ms&0xFFFF}.{ls>>16}.{ls&0xFFFF}"
                    except Exception:
                        pass
            return None

        from .golden_data import _resolve_shared_control_dll, _get_local_dll_versions, get_golden_mother
        _cat_insts = get_golden_mother().get("instruments", [])
        _loc_dlls = _get_local_dll_versions()
        for inst_row in workspace.get("instruments", []):
            raw_dll = str(inst_row.get("ControlDLL", "")).strip()
            fixed_dll = _resolve_shared_control_dll(inst_row.get("Name", ""), raw_dll, _cat_insts, _loc_dlls)
            if fixed_dll and fixed_dll != raw_dll:
                inst_row["ControlDLL"] = fixed_dll
                fixed_logs.append(f"[Instrument 表] 修正 {inst_row.get('Name','')} 之共用 ControlDLL：'{raw_dll}' -> '{fixed_dll}'")
            c_dll = inst_row.get("ControlDLL", "")
            pe_ver = _get_dll_ver(c_dll)
            if pe_ver:
                old_ver = str(inst_row.get("Version", "")).strip()
                if old_ver != pe_ver:
                    inst_row["Version"] = pe_ver
                    fixed_logs.append(f"[Instrument 表] 自動校正 {c_dll} 版本號為實體 DLL 檔案版本 '{pe_ver}' (原為 '{old_ver}')")
                    modified_cells.append({
                        "sheet": "Instrument", "row": 2, "col_name": "Version",
                        "old": old_ver, "new": pe_ver, "note": f"實體 DLL 檔案版本為 {pe_ver}，校正以避免 Centimani 報 Version mismatch"
                    })

        for sw_row in workspace.get("switches", []):
            c_dll = sw_row.get("ControlDLL", "")
            pe_ver = _get_dll_ver(c_dll)
            if pe_ver:
                old_ver = str(sw_row.get("Version", "")).strip()
                if old_ver != pe_ver:
                    sw_row["Version"] = pe_ver
                    fixed_logs.append(f"[Switch 表] 自動校正 {c_dll} 版本號為實體 DLL 檔案版本 '{pe_ver}' (原為 '{old_ver}')")
                    modified_cells.append({
                        "sheet": "Switch", "row": 2, "col_name": "Version",
                        "old": old_ver, "new": pe_ver, "note": f"實體 DLL 檔案版本為 {pe_ver}，校正以避免 Centimani 報 Version mismatch"
                    })
    except Exception:
        pass

    # 1B. Auto-sync Instrument 'Mount' column for newly generated mother templates OR missing explicit Switch matches in imported files
    if not workspace.get("source_file"):
        explicit_inst_by_station = {}
        unswitched_funcs_by_station = {}
        for st_name, steps in workspace.get("stations", {}).items():
            for st_row in steps:
                sw_raw = str(st_row.get("Switch", "")).strip()
                fn = str(st_row.get("Instrument", "")).strip()
                s_cmd = str(st_row.get("Send", "")).strip()
                m_sub = re.match(r'^:ObtainSubDevice,"([^"]+)"', s_cmd, re.I)
                if m_sub:
                    explicit_inst_by_station.setdefault(m_sub.group(1).strip().lower(), set()).add(st_name)
                if sw_raw:
                    sw_head = sw_raw.split(",", 1)[0].strip().lower()
                    explicit_inst_by_station.setdefault(sw_head, set()).add(st_name)
                elif fn:
                    unswitched_funcs_by_station.setdefault(fn.upper(), set()).add(st_name)
        mounted_funcs = set()
        for inst_row in workspace.get("instruments", []):
            iname_low = str(inst_row.get("Name", "")).strip().lower()
            inst_funcs = [f.strip().upper() for f in str(inst_row.get("Functions", "")).split(",") if f.strip()]
            matched_stations = set(explicit_inst_by_station.get(iname_low, set()))
            for sh_key, sh_sts in explicit_inst_by_station.items():
                sh_base = re.sub(r"-\{\d+\}$", "", sh_key)
                if sh_base != sh_key and (iname_low == sh_base or iname_low.startswith(sh_base + "-")):
                    matched_stations |= sh_sts
            for fn in inst_funcs:
                if fn in unswitched_funcs_by_station and fn not in mounted_funcs:
                    matched_stations |= unswitched_funcs_by_station[fn]
                    mounted_funcs.add(fn)
            inst_row["Mount"] = ",".join(sorted(matched_stations)) if matched_stations else ""
    else:
        for st_name, steps in workspace.get("stations", {}).items():
            active_sw_heads = set()
            cur_ph_m = ""
            for blk_m in _build_title_blocks(steps):
                b0_pm = str(blk_m["steps"][0]["step"].get("Phase", "")).strip()
                if b0_pm:
                    cur_ph_m = b0_pm.split(":")[0].strip()
                if cur_ph_m == "-1":
                    continue
                for it_m in blk_m["steps"]:
                    sw_raw = str(it_m["step"].get("Switch", "")).strip()
                    em_raw = str(it_m["step"].get("ExecMode", "")).strip()
                    if sw_raw and em_raw != "6":
                        active_sw_heads.add(sw_raw.split(",", 1)[0].strip().lower())
            if not active_sw_heads:
                continue
            for idx_ir, inst_row in enumerate(workspace.get("instruments", []), start=2):
                iname_low = str(inst_row.get("Name", "")).strip().lower()
                if not iname_low:
                    continue
                matched_sw = any(
                    sh == iname_low or (re.sub(r"-\{\d+\}$", "", sh) != sh and (iname_low == re.sub(r"-\{\d+\}$", "", sh) or iname_low.startswith(re.sub(r"-\{\d+\}$", "", sh) + "-")))
                    for sh in active_sw_heads
                )
                if matched_sw:
                    m_cur = [x.strip() for x in str(inst_row.get("Mount", "")).split(",") if x.strip()]
                    if st_name not in m_cur:
                        m_cur.append(st_name)
                        inst_row["Mount"] = ",".join(m_cur)
                        fixed_logs.append(f"[Instrument 第 {idx_ir} 列] 站別 '{st_name}' 引用了 {inst_row.get('Name','')}，已自動將 '{st_name}' 補入 Mount 欄")
                        modified_cells.append({
                            "sheet": "Instrument", "row": idx_ir, "col_name": "Mount",
                            "old": ",".join([x for x in m_cur if x != st_name]), "new": inst_row["Mount"],
                            "note": f"站別 '{st_name}' 之 Switch 明確指定此儀器，自動補齊 Mount 掛載"
                        })

    # 2. Repair each Station Sheet
    ws_headers_a1 = workspace.get("_station_headers_a1")
    for st_name, steps in workspace.get("stations", {}).items():
        if not steps:
            continue
        if isinstance(ws_headers_a1, dict) and st_name in ws_headers_a1:
            old_a1 = str(ws_headers_a1.get(st_name) or "").strip()
            if not re.match(r"^Index_\d+$", old_a1):
                new_a1 = f"Index_{len(steps):03d}"
                ws_headers_a1[st_name] = new_a1
                fixed_logs.append(f"[{st_name} 第 1 列 A1] 表頭 '{old_a1}' 已修復為 '{new_a1}'（防止 Centimani 載入報錯 '序列未包含項目'）")
                modified_cells.append({
                    "sheet": st_name, "row": 1, "col_name": "Index",
                    "old": old_a1, "new": new_a1,
                    "note": "修復 Station Sheet A1 表頭為標準 Index_NNN 格式"
                })

        blocks = _build_title_blocks(steps)

        # Find all *(VAR) referenced across the sheet
        all_used_vars = set()
        for step in steps:
            row_text = " ".join([str(v) for v in step.values() if v])
            for m in re.finditer(r"(?<!\*)\*\(([^)$]+)\)", row_text):
                all_used_vars.add(m.group(1).strip())

        obtain_lock_open = False
        used_phases = set()
        for s in steps:
            sp = str(s.get("Phase", "")).strip()
            if sp.isdigit() and 1 <= int(sp) <= 96:
                used_phases.add(int(sp))
        seen_phases_fix = set()

        for b_idx, blk in enumerate(blocks):
            b_steps = blk["steps"]
            b_len = len(b_steps)
            active_title_inst_fix = ""

            for item in b_steps:
                idx = item["global_idx"]
                r_num = item["row_num"]
                offset = item["offset"]
                step = item["step"]

                # Clean consecutive duplicate Instrument inside the same Title block (per real script convention)
                cur_inst_fix = str(step.get("Instrument", "")).strip()
                if cur_inst_fix:
                    if offset > 0 and cur_inst_fix == active_title_inst_fix:
                        step["Instrument"] = ""
                        fixed_logs.append(f"[{st_name} 第 {r_num} 列] 同區塊重複填寫之 Instrument '{cur_inst_fix}' 已精簡留空（僅保留首列單次宣告）")
                        modified_cells.append({
                            "sheet": st_name, "row": r_num, "col_name": "Instrument",
                            "old": cur_inst_fix, "new": "", "note": f"同 Title 區塊內連續重複之 Instrument '{cur_inst_fix}' 已精簡為僅首列填寫"
                        })
                    else:
                        active_title_inst_fix = cur_inst_fix

                # Re-index
                new_idx = f"{idx:03d}"
                old_idx = str(step.get("Index", "")).strip()
                if old_idx != new_idx:
                    step["Index"] = new_idx
                    modified_cells.append({
                        "sheet": st_name, "row": r_num, "col_name": "Index",
                        "old": old_idx, "new": new_idx, "note": f"自動重編連續序號 {new_idx}"
                    })

                # Fix duplicate Phase (1..96) automatically
                s_phase = str(step.get("Phase", "")).strip()
                if s_phase.isdigit() and 1 <= int(s_phase) <= 96:
                    p_int = int(s_phase)
                    if p_int in seen_phases_fix:
                        cand = p_int + 1
                        while cand in used_phases and cand <= 96:
                            cand += 1
                        if cand <= 96:
                            used_phases.add(cand)
                            seen_phases_fix.add(cand)
                            step["Phase"] = str(cand)
                            fixed_logs.append(f"[{st_name} 第 {r_num} 列] 重複之 Phase '{s_phase}' 已自動順延為 '{cand}'")
                            modified_cells.append({
                                "sheet": st_name, "row": r_num, "col_name": "Phase",
                                "old": s_phase, "new": str(cand),
                                "note": f"原 Phase '{s_phase}' 與前段重複，已自動順延為 '{cand}'"
                            })
                    else:
                        seen_phases_fix.add(p_int)

                # Fix missing TestID (exempt Marco call rows per official Col P rule)
                tid = str(step.get("TestID", "")).strip()
                if not tid and not str(step.get("Marco", "")).strip():
                    step["TestID"] = "B7PL025"
                    fixed_logs.append(f"[{st_name} 第 {r_num} 列] 已自動補齊空白 TestID 為 'B7PL025'")
                    modified_cells.append({
                        "sheet": st_name, "row": r_num, "col_name": "TestID",
                        "old": "", "new": "B7PL025", "note": "補齊空白 TestID 為標準代碼 B7PL025"
                    })

                s_send = str(step.get("Send", "")).strip()
                if s_send.upper().startswith(":DEV.VOLAGE"):
                    fixed_send = ":Dev.VOLTAGE" + s_send[len(":Dev.VOLAGE"):]
                    modified_cells.append({
                        "sheet": st_name, "row": r_num, "col_name": "Send",
                        "old": s_send, "new": fixed_send, "note": "修正 DaqUSBNi.dll 拼字錯誤 :Dev.VOLAGE -> :Dev.VOLTAGE"
                    })
                    fixed_logs.append(f"[{st_name} 第 {r_num} 列] 已自動修正指令拼字 '{s_send[:20]}' -> ':Dev.VOLTAGE'")
                    step["Send"] = fixed_send
                    s_send = fixed_send
                s_mode = str(step.get("ExecMode", "")).strip()

                raw_ref_val = str(step.get("Ref", "") or "")
                fixed_ref_val = _fix_ref_unescaped_delims(raw_ref_val)
                if fixed_ref_val != raw_ref_val:
                    step["Ref"] = fixed_ref_val
                    fixed_logs.append(f"[{st_name} 第 {r_num} 列] Ref 字串參數內冒號/分號已自動轉義（防止 Centimani 報錯 The Ref function doesn't define）")
                    modified_cells.append({
                        "sheet": st_name, "row": r_num, "col_name": "Ref",
                        "old": raw_ref_val, "new": fixed_ref_val,
                        "note": "轉義 SplitString/WithinString 參數內的 : / ;",
                    })

                # Check if user explicitly picked an option on a Choice Card
                for c_suffix in ["exec2", "exec4", "obtain"]:
                    cid = f"{st_name}_{idx}_{c_suffix}"
                    if cid in user_choices:
                        chosen_val = str(user_choices[cid]).strip()
                        if chosen_val and chosen_val != s_mode:
                            step["ExecMode"] = chosen_val
                            fixed_logs.append(f"[{st_name} 第 {r_num} 列] 已依您的點選將 ExecMode 由 '{s_mode}' 改為 '{chosen_val}'")
                            modified_cells.append({
                                "sheet": st_name, "row": r_num, "col_name": "ExecMode",
                                "old": s_mode, "new": chosen_val, "note": f"原為 '{s_mode}'，已修正為 '{chosen_val}'"
                            })
                            s_mode = chosen_val

                # Fix :ObtainDevice / :ReleaseDevice pairing & ExecMode -> 3
                if ":ObtainDevice" in s_send or ":ObtainSubDevice" in s_send:
                    if obtain_lock_open and s_mode != "6":
                        step["ExecMode"] = "6"
                        fixed_logs.append(f"[{st_name} 第 {r_num} 列] 重複呼叫 :ObtainDevice（前次未釋放），已設為 ExecMode='6' (Skip)")
                        modified_cells.append({
                            "sheet": st_name, "row": r_num, "col_name": "ExecMode",
                            "old": s_mode, "new": "6", "note": f"前次 :ObtainDevice 尚未釋放，將重複借鎖改為 6 (Skip)"
                        })
                        s_mode = "6"
                    else:
                        obtain_lock_open = True
                elif ":ReleaseDevice" in s_send or ":ReleaseSubDevice" in s_send:
                    obtain_lock_open = False
                    if s_mode != "3":
                        step["ExecMode"] = "3"
                        fixed_logs.append(f"[{st_name} 第 {r_num} 列] 已將 :ReleaseDevice 的 ExecMode 由 '{s_mode}' 修正為 '3' (確保必釋放鎖定)")
                        modified_cells.append({
                            "sheet": st_name, "row": r_num, "col_name": "ExecMode",
                            "old": s_mode, "new": "3", "note": f"原為 '{s_mode}'，修正 :ReleaseDevice 為 '3' (Continue)"
                        })
                        s_mode = "3"

                # Smart Fix ExecMode 2:X out of bounds
                if s_mode.startswith("2:"):
                    try:
                        r_pt = int(s_mode[2:].strip())
                        if r_pt < 0 or r_pt > offset or (offset == 0 and r_pt >= 0):
                            rec_mode, rec_reason = _infer_smart_retry_target(b_steps, offset)
                            step["ExecMode"] = rec_mode
                            fixed_logs.append(f"[{st_name} 第 {r_num} 列] 智慧修正越界 ExecMode '{s_mode}' -> '{rec_mode}' ({rec_reason})")
                            modified_cells.append({
                                "sheet": st_name, "row": r_num, "col_name": "ExecMode",
                                "old": s_mode, "new": rec_mode, "note": f"原 '{s_mode}' 越界，智慧修正為 '{rec_mode}' ({rec_reason})"
                            })
                    except ValueError:
                        pass

                # Smart Fix ExecMode 4:P,F out of bounds
                elif s_mode.startswith("4:"):
                    parts = s_mode[2:].split(",")
                    if len(parts) == 2:
                        try:
                            p_st, f_st = int(parts[0].strip()), int(parts[1].strip())
                            if p_st <= offset or f_st <= offset or p_st >= b_len or f_st >= b_len:
                                rec_mode, rec_reason = _infer_smart_cond_target(b_steps, offset, p_st, f_st)
                                step["ExecMode"] = rec_mode
                                fixed_logs.append(f"[{st_name} 第 {r_num} 列] 智慧修正跳轉 ExecMode '{s_mode}' -> '{rec_mode}' ({rec_reason})")
                                modified_cells.append({
                                    "sheet": st_name, "row": r_num, "col_name": "ExecMode",
                                    "old": s_mode, "new": rec_mode, "note": f"原 '{s_mode}' 超出區塊範圍，修正為 '{rec_mode}' ({rec_reason})"
                                })
                        except ValueError:
                            pass

                # Upgrade Ref local variables to $ global if referenced in other Title blocks
                s_ref = str(step.get("Ref", "")).strip()
                if s_ref:
                    new_ref_parts = []
                    changed_ref = False
                    for part in s_ref.split(";"):
                        p_str = part.strip()
                        if not p_str:
                            continue
                        v_head = p_str.split(":")[0].strip()
                        if not v_head.startswith("$") and v_head in all_used_vars:
                            p_str = "$" + p_str
                            changed_ref = True
                        new_ref_parts.append(p_str)
                    if changed_ref:
                        new_ref_val = ";\n".join(new_ref_parts)
                        step["Ref"] = new_ref_val
                        fixed_logs.append(f"[{st_name} 第 {r_num} 列] 已將跨 Title 使用的 Ref 變數升級為 '$' 全域變數 ({new_ref_val})")
                        modified_cells.append({
                            "sheet": st_name, "row": r_num, "col_name": "Ref",
                            "old": s_ref, "new": new_ref_val, "note": "跨 Title 引用之變數自動加上 '$' 升級為全域變數"
                        })

                # Also check :SetVal,"VAR" without $ if used across Title blocks
                if s_send.startswith((":SetVal", ":SetOprVal", ":SetCdtiVal")):
                    m_set = re.search(r'(:Set(?:Opr|Cdti)?Val\s*,\s*")([A-Za-z0-9_]+)(")', s_send)
                    if m_set and m_set.group(2) in all_used_vars:
                        v_local = m_set.group(2)
                        new_send = s_send[:m_set.start(2)] + "$" + v_local + s_send[m_set.end(2):]
                        step["Send"] = new_send
                        fixed_logs.append(f"[{st_name} 第 {r_num} 列] 已將 :SetVal 變數 '{v_local}' 升級為 '${v_local}' 全域變數")
                        modified_cells.append({
                            "sheet": st_name, "row": r_num, "col_name": "Send",
                            "old": s_send, "new": new_send, "note": f"跨 Title 使用之變數升級為 ${v_local}"
                        })

                # Sync Station *$(VAR) to Global.ini [Scripts]
                _sync_missing_script_vars(step, scripts_dict, settings_dict, f"[{st_name} 第 {r_num} 列]", fixed_logs)

    # 3. Repair each Marco Sheet (11-col)
    for m_name, m_steps in workspace.get("marcos", {}).items():
        if not isinstance(m_steps, list) or not m_steps:
            continue
        m_len = len(m_steps)
        for idx, step in enumerate(m_steps):
            r_num = idx + 2
            new_idx = f"{idx:02d}"
            old_idx = str(step.get("Index", "")).strip()
            if old_idx != new_idx:
                step["Index"] = new_idx
            tid = str(step.get("TestID", "")).strip()
            if not tid:
                step["TestID"] = "B7PL025"
                fixed_logs.append(f"[Marco:{m_name} 第 {r_num} 列] 已自動補齊空白 TestID 為 'B7PL025'")
                modified_cells.append({
                    "sheet": m_name, "row": r_num, "col_name": "TestID",
                    "old": "", "new": "B7PL025", "note": "補齊空白 TestID 為標準代碼 B7PL025"
                })
            s_send = str(step.get("Send", "")).strip()
            s_mode = str(step.get("ExecMode", "")).strip()
            if (":ReleaseDevice" in s_send or ":ReleaseSubDevice" in s_send) and s_mode != "3":
                step["ExecMode"] = "3"
                fixed_logs.append(f"[Marco:{m_name} 第 {r_num} 列] 已將 :ReleaseDevice 的 ExecMode 由 '{s_mode}' 修正為 '3'")
                modified_cells.append({
                    "sheet": m_name, "row": r_num, "col_name": "ExecMode",
                    "old": s_mode, "new": "3", "note": f"原為 '{s_mode}'，修正 :ReleaseDevice 為 '3' (Continue)"
                })
            _sync_missing_script_vars(step, scripts_dict, settings_dict, f"[Marco:{m_name} 第 {r_num} 列]", fixed_logs)

    workspace["_modified_cells"] = modified_cells

    # Auto-fix missing :ShowISN / :SfCheckRoute (required by CentimaniSystem.exe), Phase 97, & unclosed :ReleaseDevice
    for st_name in list(workspace.get("stations", {}).keys()):
        st_steps = workspace["stations"][st_name]
        if st_steps:
            # Ensure :Sf* commands use ExecMode 8 or 9
            for r_i, s_obj in enumerate(st_steps):
                s_cmd = str(s_obj.get("Send", "")).strip()
                if s_cmd.startswith((":SfCheckRoute", ":SfGetVersion", ":SfSaveLinkData", ":SfSsdInputData", ":SfGetiMAC")):
                    em_cur = str(s_obj.get("ExecMode", "")).strip()
                    em_head = em_cur.split(":")[0].strip()
                    if not re.fullmatch(r"\*\$\([^)]+\)", em_cur) and em_head not in ("8", "9", "10", "11"):
                        s_obj["ExecMode"] = "8" if s_cmd.startswith(":SfCheckRoute") else "9"
                        fixed_logs.append(f"[{st_name} 第 {r_i + 2} 列] SFIS 指令 {s_cmd.split(',')[0]} 之 ExecMode 已修正為 '{s_obj['ExecMode']}'")

            show_idx = next((i for i, s in enumerate(st_steps) if str(s.get("Send", "")).strip().lower().startswith(":showisn")), None)
            route_idx = next((i for i, s in enumerate(st_steps) if str(s.get("Send", "")).strip().lower().startswith(":sfcheckroute")), None)
            if show_idx is None or route_idx is None:
                inject_rows = []
                first_has_p0 = (str(st_steps[0].get("Phase", "")).strip() == "0")
                if show_idx is None and route_idx is None:
                    if first_has_p0:
                        st_steps[0]["Phase"] = ""
                    inject_rows = [
                        {"Index": "000", "Phase": "0", "Title": "0,CheckRoute", "Marco": "", "Instrument": "", "Switch": "", "Send": ':ShowISN,"*(ISN)"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": "PC#-#Show ISN to UI", "TestID": "B7PL025"},
                        {"Index": "001", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ":SfCheckRoute", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "2000", "ExecMode": "8", "Description": "PC#-#CheckRoute from SFIS", "TestID": "OTFX064"},
                    ]
                    st_steps[0:0] = inject_rows
                    fixed_logs.append(f"[{st_name}] 已自動補齊 Centimani 強制前置指令 :ShowISN 與 :SfCheckRoute (Phase 0)")
                elif show_idx is None:
                    if first_has_p0:
                        st_steps[0]["Phase"] = ""
                    st_steps.insert(0, {"Index": "000", "Phase": "0", "Title": "0,ShowISN_Precheck", "Marco": "", "Instrument": "", "Switch": "", "Send": ':ShowISN,"*(ISN)"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": "PC#-#Show ISN to UI", "TestID": "B7PL025"})
                    fixed_logs.append(f"[{st_name}] 已自動補齊 Centimani 強制前置指令 :ShowISN (Phase 0)")
                elif route_idx is None:
                    ins_pos = show_idx + 1
                    st_steps.insert(ins_pos, {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ":SfCheckRoute", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "2000", "ExecMode": "8", "Description": "PC#-#CheckRoute from SFIS", "TestID": "OTFX064"})
                    fixed_logs.append(f"[{st_name}] 已自動補齊 Centimani 強制前置指令 :SfCheckRoute")
            elif show_idx > route_idx:
                show_row = st_steps.pop(show_idx)
                route_row = st_steps[route_idx]
                if str(route_row.get("Phase", "")).strip() and not str(show_row.get("Phase", "")).strip():
                    show_row["Phase"] = route_row["Phase"]
                    route_row["Phase"] = ""
                if str(route_row.get("Title", "")).strip() and not str(show_row.get("Title", "")).strip():
                    show_row["Title"] = route_row["Title"]
                    route_row["Title"] = ""
                st_steps.insert(route_idx, show_row)
                fixed_logs.append(f"[{st_name}] 已將 :ShowISN 自動移至 :SfCheckRoute 之前（防止載入報錯 'Please execute ShowISN first.'）")

            # Auto-prepend missing :ObtainDevice before orphan :Dev.* calls in active (non-skipped) blocks
            lock_open = False
            i_st = 0
            cur_ph = ""
            while i_st < len(st_steps):
                s_cur = st_steps[i_st]
                p_cur = str(s_cur.get("Phase", "")).strip()
                if p_cur:
                    cur_ph = p_cur.split(":")[0].strip()
                c_send = str(s_cur.get("Send", "")).strip()
                c_mode = str(s_cur.get("ExecMode", "")).strip()
                if ":ObtainDevice" in c_send or ":ObtainSubDevice" in c_send:
                    if c_mode != "6":
                        lock_open = True
                elif ":ReleaseDevice" in c_send or ":ReleaseSubDevice" in c_send:
                    lock_open = False
                elif c_send.startswith(":Dev.") and c_mode != "6" and cur_ph != "-1" and not lock_open:
                    obt_row = {
                        "Index": "", "Phase": s_cur.get("Phase", ""), "Title": s_cur.get("Title", ""), "Marco": "",
                        "Instrument": s_cur.get("Instrument", ""), "Switch": s_cur.get("Switch", ""),
                        "Send": ":ObtainDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "",
                        "Prompt": "", "Waiting": "", "ExecMode": "0",
                        "Description": "PC#-#Auto ObtainDevice", "TestID": str(s_cur.get("TestID", "")).strip() or "B7PL025"
                    }
                    s_cur["Phase"] = ""
                    s_cur["Title"] = ""
                    st_steps.insert(i_st, obt_row)
                    lock_open = True
                    fixed_logs.append(f"[{st_name} 第 {i_st + 2} 列] 呼叫 {c_send.split(',')[0]} 前缺少 :ObtainDevice，已自動於前方補入")
                    modified_cells.append({
                        "sheet": st_name, "row": i_st + 2, "col_name": "Send",
                        "old": "", "new": ":ObtainDevice", "note": f"呼叫 {c_send.split(',')[0]} 前必先取得設備鎖 (:ObtainDevice)"
                    })
                    i_st += 1
                i_st += 1

        has_p97 = any(str(s.get("Phase", "")).strip() == "97" for s in st_steps)
        if not has_p97:
            added_p97 = apply_safety_ending_fix(workspace, st_name, "phase97")
            if added_p97 > 0:
                fixed_logs.append(f"[{st_name}] 已自動補齊無治具 Phase 97 安全收尾步驟 ({added_p97} 列)")
        else:
            added_rel = apply_safety_ending_fix(workspace, st_name, "release")
            if added_rel > 0:
                fixed_logs.append(f"[{st_name}] 已自動補齊遺漏之 :ReleaseDevice (ExecMode=3)")
        for i, s in enumerate(st_steps):
            s["Index"] = f"{i:03d}"

    return fixed_logs


def apply_safety_ending_fix(workspace, sheet_name, fix_kind):
    """
    一鍵補齊工作表安全收尾步驟，並將新增列關鍵欄位寫入 _modified_cells 供匯出時整列高亮黃底：
    - fix_kind == "release": 補上 :ReleaseDevice (ExecMode=3)
    - fix_kind == "phase97": 補上無治具標準 Phase 97 (:CloseMessage + 自動偵測 :Disconnect + 必要時 :ReleaseDevice)
    """
    stations = workspace.get("stations", {})
    if sheet_name not in stations:
        return 0

    steps = stations[sheet_name]
    mods = workspace.setdefault("_modified_cells", [])

    def _make_row(phase="", title="", send="", exec_mode="3", desc=""):
        return {
            "Index": "", "Phase": phase, "Title": title, "Marco": "",
            "Instrument": "", "Switch": "", "Send": send, "Reply": "",
            "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "",
            "Waiting": "", "ExecMode": exec_mode, "Description": desc,
            "TestID": "B7PL025"
        }

    def _mark_row_highlighted(row_num, note_text):
        for col_n in ("Phase", "Title", "Send", "ExecMode", "Description", "TestID"):
            mods.append({
                "sheet": sheet_name, "row": row_num, "col_name": col_n,
                "old": "", "new": "ADDED", "note": note_text
            })

    # Detect open :ObtainDevice and used comm interfaces (e.g. UART@, IcatchUART@, LinuxUART@)
    obtain_open = False
    comm_ifaces = []
    for s in steps:
        cmd = str(s.get("Send", "")).strip()
        if ":ObtainDevice" in cmd:
            obtain_open = True
        elif ":ReleaseDevice" in cmd or ":ReleaseSubDevice" in cmd:
            obtain_open = False
        if "@" in cmd and not cmd.startswith(":"):
            iface = cmd.split("@", 1)[0].strip()
            if iface and iface not in comm_ifaces and len(comm_ifaces) < 3:
                comm_ifaces.append(iface)

    new_rows = []
    if fix_kind == "release":
        if obtain_open:
            new_rows.append((
                _make_row(send=":ReleaseDevice", exec_mode="3", desc="PC#-#Auto ReleaseDevice Safety"),
                "系統自動補齊 :ReleaseDevice (ExecMode=3)，確保儀器獨佔鎖定必釋放"
            ))
    elif fix_kind == "phase97":
        has_p97 = any(str(s.get("Phase", "")).strip().split(":")[0].strip() == "97" for s in steps)
        if not has_p97:
            new_rows.append((
                _make_row(phase="97", title="1,Disconnect", send=":CloseMessage", exec_mode="3", desc="PC#-#Close Prompt Message"),
                "系統自動補齊無治具 Phase 97 收尾：關閉提示訊息"
            ))
            for iface in comm_ifaces:
                new_rows.append((
                    _make_row(send=f':Disconnect,"{iface}"', exec_mode="3", desc=f"PC#-#Disconnect {iface}"),
                    f"系統自動補齊無治具 Phase 97 收尾：斷開 {iface} 連線"
                ))
            if obtain_open:
                new_rows.append((
                    _make_row(send=":ReleaseDevice", exec_mode="3", desc="PC#-#Auto ReleaseDevice Safety"),
                    "系統自動補齊 :ReleaseDevice (ExecMode=3)，釋放未關閉之裝置鎖"
                ))

    if not new_rows:
        return 0

    # Insert before Phase 98/99 if present, otherwise append at end of sheet
    insert_idx = len(steps)
    for idx, s in enumerate(steps):
        if str(s.get("Phase", "")).strip() in ("98", "99"):
            insert_idx = idx
            break

    for offset, (row_dict, note_txt) in enumerate(new_rows):
        pos = insert_idx + offset
        steps.insert(pos, row_dict)
        _mark_row_highlighted(pos + 2, note_txt)

    return len(new_rows)


def _make_ini_switch_var(workspace, inst_name, sheet_name=None):
    """Generates a unique EN_<INST> switch key in Global.ini [Scripts] (0=Run, 2=Skip)."""
    raw = re.sub(r"[^A-Za-z0-9]+", "_", str(inst_name or "INST").upper()).strip("_") or "INST"
    base_key = f"EN_{raw}"
    scripts_ini = workspace.setdefault("global_ini", {}).setdefault("Scripts", {})

    used_in_stations = set()
    stations = workspace.get("stations", {})
    target_sheets = [sheet_name] if (sheet_name and sheet_name in stations) else list(stations.keys())
    for st in target_sheets:
        for row in stations.get(st, []):
            t_str = str(row.get("Title", ""))
            for m in re.findall(r"\*\$\(\s*([A-Za-z0-9_]+)\s*\)", t_str):
                used_in_stations.add(m)

    key = base_key
    suffix = 2
    while key in scripts_ini or key in used_in_stations:
        key = f"{base_key}_{suffix}"
        suffix += 1
    scripts_ini[key] = "0"
    return key


def _resolve_catalog_inst(catalog, inst_name):
    """Look up exact catalog instrument or numbered multi-unit sibling (e.g. NI6008-2 -> NI6008-1, FeasaLED-2 -> FeasaLED)."""
    exact = next((i for i in catalog if i.get("Name") == inst_name), None)
    if exact:
        return dict(exact)
    stem = re.sub(r"-\d+$", "", str(inst_name or "").strip())
    sibling = next((i for i in catalog if i.get("Name") == stem or i.get("Name") == f"{stem}-1"), None)
    if sibling:
        cloned = dict(sibling)
        cloned["Name"] = inst_name
        return cloned
    return None


def _ensure_inst_prereqs(workspace, settings_str="", register_lan=False):
    """確保儀器 Settings 內 *$(...) Global.ini 預設值與 DUTs LAN 連線註冊就緒（實測不中斷）。"""
    g_set = workspace.setdefault("global_ini", {}).setdefault("Settings", {})
    s_txt = str(settings_str or "")
    ini_defaults = {
        "IQ_IP": "192.168.100.254",
        "IQapt": "1",
        "U2004A-1": "USB0::0x2A8D::0x2D18::MY60030011::0::INSTR",
        "DAQ_1": "Dev1",
        "GPIB1503-1": "GPIB0::5::INSTR",
        "GPIB2005": "GPIB0::6::INSTR",
        "GPIBPPH1503": "GPIB0::7::INSTR",
        "PCUART_P": "COM5",
        "LED_AZ1": "COM17",
        "LED_Light1": "01",
    }
    for k, v in ini_defaults.items():
        if f"*$({k})" in s_txt:
            g_set.setdefault(k, v)
    if register_lan:
        dut_list = workspace.get("duts") or []
        for slot_idx, dut in enumerate(dut_list, 1):
            g_set.setdefault(f"PCIP_{slot_idx}", "192.168.100.1")
            g_set.setdefault(f"DUT_IP{slot_idx}", "192.168.100.10")
            conns = [str(dut.get(f"Connection{ci}") or dut.get(f"Connection{ci} (Type,Name,ConnectString)") or dut.get(f"Connection{ci}(Type,Name,ConnectString)") or "") for ci in range(1, 11)]
            if not any('"LAN"' in c for c in conns):
                lan_str = f'"TCP","LAN","*$(PCIP_{slot_idx}),*$(DUT_IP{slot_idx}),23,60000,10000"'
                for col_idx in range(1, 11):
                    placed = False
                    for key_cand in (f"Connection{col_idx} (Type,Name,ConnectString)", f"Connection{col_idx}(Type,Name,ConnectString)", f"Connection{col_idx}"):
                        if key_cand in dut and not str(dut.get(key_cand) or "").strip():
                            dut[key_cand] = lan_str
                            placed = True
                            break
                    if placed:
                        break


def insert_instrument_title_block(workspace, sheet_name, inst_name, title_name, after_block_idx=-1, dl_val="", ul_val="", custom_steps=None, globals_patch=None, same_phase=False, use_ini_switch=False):
    """
    在既有測試站工作表中，以「獨立新 Title 區塊」插入指定儀器範本（嚴格插在既有 Title 區塊之後、Phase 97 之前），
    遵循實戰腳本規則：Phase 與 Title 僅於區塊首列填寫一次；Instrument 僅於首列或切換功能時填寫一次（不連續重複），
    同步補齊 Instrument 分頁與 Mount 掛載，並將整個新區塊寫入 _modified_cells 亮黃底提醒。
    """
    from .golden_data import get_golden_mother

    stations = workspace.get("stations", {})
    if sheet_name not in stations:
        return 0
    steps = stations[sheet_name]

    if globals_patch and isinstance(globals_patch, dict):
        g_ini = workspace.setdefault("global_ini", {})
        for sec, kv in globals_patch.items():
            if isinstance(kv, dict):
                g_ini.setdefault(sec, {}).update({str(k): str(v) for k, v in kv.items()})

    # 1. Lookup instrument metadata from full catalog (supports numbered sibling like FeasaLED-2, PSS1503-2)
    catalog = get_golden_mother().get("instruments", [])
    inst_meta = _resolve_catalog_inst(catalog, inst_name)
    if not inst_meta:
        inst_meta = {"Name": inst_name, "ControlDLL": f"{inst_name}.dll", "Settings": "", "Functions": inst_name, "Version": "1.0.0.0", "Switch": "", "Desc": inst_name}

    # Ensure instrument exists and is mounted to this station
    ws_insts = workspace.setdefault("instruments", [])
    existing = next((i for i in ws_insts if str(i.get("Name", "")).strip() == inst_name), None)
    if existing:
        cur_m = str(existing.get("Mount", "")).strip()
        m_list = [x.strip() for x in cur_m.split(",") if x.strip()]
        if sheet_name not in m_list:
            m_list.append(sheet_name)
            existing["Mount"] = ",".join(m_list)
    else:
        new_inst = dict(inst_meta)
        new_inst["Mount"] = sheet_name
        ws_insts.append(new_inst)
    _ensure_inst_prereqs(workspace, inst_meta.get("Settings", ""), register_lan=False)

    # 2. Determine next unused Phase (1..96)
    used_p = set()
    for s in steps:
        sp = str(s.get("Phase", "")).strip()
        if sp.isdigit() and 1 <= int(sp) <= 96:
            used_p.add(int(sp))
    next_p = 1
    while next_p in used_p and next_p <= 96:
        next_p += 1

    # 3. Determine insertion index: after chosen block, strictly before Phase 97/98/99
    blocks = _build_title_blocks(steps)
    p97_idx = len(steps)
    for idx, s in enumerate(steps):
        if str(s.get("Phase", "")).strip().split(":")[0].strip() in ("97", "98", "99"):
            p97_idx = idx
            break

    if 0 <= after_block_idx < len(blocks):
        last_step_in_blk = blocks[after_block_idx]["steps"][-1]["global_idx"]
        insert_idx = min(last_step_in_blk + 1, p97_idx)
    else:
        insert_idx = p97_idx

    # 4. Build independent Title block rows according to instrument function
    funcs_raw = str(inst_meta.get("Functions", "")).strip()
    funcs = funcs_raw.upper()
    primary_test_type = funcs_raw.split(",")[0].strip() if funcs_raw else inst_name
    clean_title = (title_name or f"{inst_name} Test").strip()
    run_mode_tok = f"*$({_make_ini_switch_var(workspace, inst_name, sheet_name=sheet_name)})" if use_ini_switch else "0"
    t_header = f"{run_mode_tok},{clean_title},3"

    def _row(phase="", title="", inst="", sw="", send="", reply=None, ref="", val="", exec_mode="1", desc="", tid="B7PL025"):
        rep_val = str(reply) if reply is not None else ("0" if (send.startswith(":Dev") or send.startswith(":sDev") or send in (":ObtainDevice", ":ReleaseDevice", ":ReleaseSubDevice") or send.startswith(":ObtainSubDevice")) else "")
        return {
            "Index": "", "Phase": phase, "Title": title, "Marco": "",
            "Instrument": inst, "Switch": sw, "Send": send, "Reply": rep_val,
            "EndPrompt": "", "Ref": ref, "Validation": val, "Prompt": "",
            "Waiting": "", "ExecMode": exec_mode, "Description": desc, "TestID": tid
        }

    phase_row0 = "" if same_phase else str(next_p)
    inst_col = "LED_Test" if "LED_TEST" in funcs else primary_test_type
    active_sw_ref = existing.get("Switch", "").strip() if existing else ""
    target_sw_val = active_sw_ref or inst_name
    is_sub_dev = str((existing or inst_meta).get("Sub", "")).strip() == "1"

    if custom_steps and isinstance(custom_steps, list):
        block_rows = []
        active_inst = ""
        for idx_cs, cs in enumerate(custom_steps):
            raw_cs_inst = cs.get("Instrument")
            raw_cs_sw = cs.get("Switch")
            if idx_cs == 0:
                row_inst = str(raw_cs_inst).strip() if raw_cs_inst not in (None, "") else ("" if is_sub_dev else inst_col)
                active_inst = row_inst
                row_sw = str(raw_cs_sw).strip() if raw_cs_sw not in (None, "") else ("" if is_sub_dev else target_sw_val)
            else:
                cand_inst = str(raw_cs_inst).strip() if raw_cs_inst is not None else ""
                if cand_inst and cand_inst != active_inst:
                    row_inst = cand_inst
                    active_inst = cand_inst
                    row_sw = str(raw_cs_sw).strip() if raw_cs_sw not in (None, "") else ""
                else:
                    row_inst = ""
                    row_sw = str(raw_cs_sw).strip() if raw_cs_sw not in (None, "") else ""
            block_rows.append(_row(
                phase=phase_row0 if idx_cs == 0 else "",
                title=t_header if idx_cs == 0 else "",
                inst=row_inst,
                sw=row_sw,
                send=str(cs.get("Send", "")),
                reply=cs.get("Reply") if "Reply" in cs else None,
                ref=str(cs.get("Ref", "")),
                val=str(cs.get("Validation", "")),
                exec_mode=str(cs.get("ExecMode", "1")),
                desc=str(cs.get("Description", clean_title)),
                tid=str(cs.get("TestID", "B7PL025"))
            ))
    elif is_sub_dev:
        # Sub=1 共用子設備（如 vnxRFSW / DevUart / ScpiController / Keithley2700 / Transmitter1）：Col E/F 留空，改用 :ObtainSubDevice / :sDev.* / :ReleaseSubDevice
        low_in = inst_name.lower()
        if low_in.startswith("vnxrfsw"):
            workspace.setdefault("global_ini", {}).setdefault("Scripts", {}).setdefault("RFSW_PORT", "1")
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="", sw="", send=f':ObtainSubDevice,"{inst_name}"', exec_mode="1", desc=f"PC#-#Obtain SubDevice {inst_name}"),
                _row(send=':sDev.gName,"1"', ref="devName;devSN", exec_mode="1", desc=f"INST#-#Read {inst_name} Device Info"),
                _row(send=':sDev.setSwitch,"1","*$(RFSW_PORT)"', exec_mode="1", desc=f"INST#-#{clean_title} Switch Port"),
                _row(send=":ReleaseSubDevice", exec_mode="3", desc=f"PC#-#Release SubDevice {inst_name}"),
            ]
        elif low_in.startswith("scpicontroller"):
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="", sw="", send=f':ObtainSubDevice,"{inst_name}"', exec_mode="1", desc=f"PC#-#Obtain SubDevice {inst_name}"),
                _row(send=':sDev.OnOff,"ON"', exec_mode="1", desc=f"INST#-#{clean_title} Output ON"),
                _row(send=":ReleaseSubDevice", exec_mode="3", desc=f"PC#-#Release SubDevice {inst_name}"),
            ]
        elif low_in.startswith("keithley2700"):
            dl = str(dl_val).strip() or "3.15"
            ul = str(ul_val).strip() or "3.45"
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="", sw="", send=f':ObtainSubDevice,"{inst_name}"', exec_mode="1", desc=f"PC#-#Obtain SubDevice {inst_name}"),
                _row(send=':sDev.Voltage,"101"', ref="$K2700_V", val=f"(K2700_V,%f,{dl},{ul})", exec_mode="2:0", desc=f"DMM#-#{clean_title} Voltage"),
                _row(send=":ReleaseSubDevice", exec_mode="3", desc=f"PC#-#Release SubDevice {inst_name}"),
            ]
        elif low_in.startswith("transmitter"):
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="", sw="", send=f':ObtainSubDevice,"{inst_name}"', exec_mode="1", desc=f"PC#-#Obtain SubDevice {inst_name}"),
                _row(send=':sDev.TCP_Transfer,"PING"', exec_mode="1", desc=f"INST#-#{clean_title} TCP Transfer"),
                _row(send=":ReleaseSubDevice", exec_mode="3", desc=f"PC#-#Release SubDevice {inst_name}"),
            ]
        elif low_in == "rst":
            workspace.setdefault("global_ini", {}).setdefault("Scripts", {}).setdefault("TS_Phase", "RECMIC")
            dl = str(dl_val).strip() or "50.0"
            ul = str(ul_val).strip() or "105.0"
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="", sw="", send=f':ObtainSubDevice,"{inst_name}"', exec_mode="1", desc=f"PC#-#Obtain TrustSystem SubDevice {inst_name}", tid="B7PL025"),
                _row(send=':Utility.DFile,"ReturnData.txt"', exec_mode="1", desc="PC#-#Clear Previous ReturnData.txt", tid="B7PL025"),
                _row(send=':sDev.Goto,"*$(TS_Phase),2000"', exec_mode="1", desc=f"Audio#-#Switch TrustSystem Phase ({clean_title})", tid="ADOT009"),
                _row(send=':sDev.TSCommand,"Start,5000"', exec_mode="2:0", desc=f"Audio#-#Start TrustSystem Analysis ({clean_title})", tid="ADOT009"),
                _row(send=':sDev.TSEnd,"10000"', exec_mode="2:0", desc="Audio#-#Wait TrustSystem ReturnData Complete", tid="ADOT009"),
                _row(send=':Utility.CMD,"TrustSystem_Return_Tool.exe","ReturnData.txt","on"', ref="$TS_Level", val=f"(TS_Level,%f,{dl},{ul})", exec_mode="2:0", desc=f"Audio#-#Parse ReturnData & Check Limit ({dl}~{ul})", tid="IOSP126"),
                _row(send=":ReleaseSubDevice", exec_mode="3", desc=f"PC#-#Release TrustSystem SubDevice {inst_name}", tid="B7PL025"),
            ]
        else:
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="", sw="", send=f':ObtainSubDevice,"{inst_name}"', exec_mode="1", desc=f"PC#-#Obtain SubDevice {inst_name}"),
                _row(send=':sDev.ClrVar', exec_mode="1", desc=f"INST#-#Clear {inst_name} Buffer"),
                _row(send=":ReleaseSubDevice", exec_mode="3", desc=f"PC#-#Release SubDevice {inst_name}"),
            ]
    else:
        low_in = inst_name.lower()
        if low_in == "rst":
            workspace.setdefault("global_ini", {}).setdefault("Scripts", {}).setdefault("TS_Phase", "SPK")
            workspace.setdefault("global_ini", {}).setdefault("Scripts", {}).setdefault("exePath", ".")
            dl = str(dl_val).strip()
            ul = str(ul_val).strip()
            ret_val_expr = f"(TS_Result,%f,{dl},{ul});" if (dl or ul) else ""
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="RST", sw="RST", send=":ObtainDevice", exec_mode="0", desc=f"PC#-#Obtain {inst_name}", tid="B7PL025"),
                {**_row(inst="", send=':Dev.SN_Number,"*(ISN)"', exec_mode="0", desc="PC#-#TrustSystem SN_Number", tid="ADOT009"), "Reply": "1"},
                {**_row(inst="", send=':Dev.Goto,"*$(TS_Phase),2000"', exec_mode="0", desc=f"TS#-#TrustSystem Goto ({clean_title})", tid="ADOT009"), "Reply": "1"},
                {**_row(inst="", send=':Dev.TSCommand,"Start,5000"', exec_mode="0", desc="TS#-#Start TrustSystem", tid="ADOT009"), "Reply": "1"},
                {**_row(inst="", send=':Func.ChkFileExit,"*$(exePath)\\ReturnData.txt","10000"', exec_mode="1", desc="TS#-#Check ReturnData.txt", tid="B7PL025"), "Reply": "0"},
                {**_row(inst="", send=':Dev.TSEnd,"10000"', exec_mode="0", desc="TS#-#Check TrustSystem Test End", tid="ADOT009"), "Reply": "1"},
                {**_row(inst="", send=':Dev.ReturnData,"Freqresp -SPK-in1,0"', ref="$TS_Result", val=ret_val_expr, exec_mode="1", desc="TS#-#Read TrustSystem ReturnData", tid="IOSP126"), "Reply": "1"},
                _row(inst="", send=":ReleaseDevice", exec_mode="3", desc=f"PC#-#Release {inst_name}", tid="B7PL025"),
            ]
        elif low_in.startswith("fc6000"):
            dl = str(dl_val).strip() or "433.4200"
            ul = str(ul_val).strip() or "434.4200"
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst="FcRG", sw=target_sw_val, send=":ObtainDevice", exec_mode="1", desc=f"PC#-#Obtain {inst_name}", tid="B7PL025"),
                _row(inst="", send=":Dev.GSN", ref="$fcSN", exec_mode="1", desc="RF#-#Get FC6000 SN", tid="B7PL025"),
                _row(inst="", send=':Dev.CHECK,"FCPM-6000RC,1,500"', exec_mode="1", desc="RF#-#Check FC6000 Ready", tid="B7PL025"),
                _row(inst="", send=":Dev.rFRPW", ref="$sg_Freq;\n$sg_PWR;", val=f"(sg_Freq,%f,{dl},{ul});\n(sg_PWR,%f,-20,20);", exec_mode="2:1", desc=f"RF#-#Sub-G Freq & Power ({dl}~{ul})", tid="WFOT036"),
                _row(inst="", send=":ReleaseDevice", exec_mode="3", desc=f"PC#-#Release {inst_name}", tid="B7PL025"),
            ]
        else:
            block_rows = [
                _row(phase=phase_row0, title=t_header, inst=inst_col, sw=target_sw_val, send=":ObtainDevice", exec_mode="0" if "LED_TEST" in funcs else "1", desc=f"PC#-#Obtain {inst_name}", tid="BRME027" if "LED_TEST" in funcs else "B7PL025")
            ]
            if "LED_TEST" in funcs:
                w_min = str(dl_val).strip() or "515"
                w_max = str(ul_val).strip() or "535"
                block_rows.append(_row(
                    inst="",
                    send=':Dev.CaptureAndRead,"01"',
                    ref="$LED_Wave;\n$LED_Int",
                    val=f"(LED_Wave,%f,{w_min},{w_max});\n(LED_Int,%f,1000,99999)",
                    exec_mode="2:0",
                    desc=f"LED#-#{clean_title} ({w_min}~{w_max}nm)",
                    tid="IOLE015"
                ))
            elif "POWERSWITCH" in funcs:
                block_rows.append(_row(inst="", send=':Dev.SwitchOFF,"1"', exec_mode="1", desc=f"PC#-#{inst_name} Power OFF"))
                block_rows.append(_row(send=':Delay,"500"', exec_mode="0", desc="PC#-#Wait 500ms"))
                block_rows.append(_row(inst="", send=':Dev.SwitchON,"1"', exec_mode="1", desc=f"PC#-#{inst_name} Power ON"))
            elif "E-LOAD" in funcs or "DCLOAD" in funcs:
                dl = str(dl_val).strip() or "0.0"
                ul = str(ul_val).strip() or "2.5"
                block_rows.append(_row(inst="", send=':Dev.E-Load,"1.0"', val=f"(ELOAD_CURR,%f,{dl},{ul})", exec_mode="2:0", desc=f"DUT#-#{clean_title} E-Load"))
            elif any(k in funcs for k in ("VOLTAGE", "DC", "DMM", "DAQ", "PMETER")):
                dl = str(dl_val).strip() or "0.0"
                ul = str(ul_val).strip() or "5.0"
                key_base = clean_title.replace(",", "_")
                block_rows.append(_row(inst="", send=':Dev.Measure,"1"', val=f"({key_base}_CH1,%f,{dl},{ul})", exec_mode="2:0", desc=f"DUT#-#{clean_title} Ch1 ({dl}~{ul})"))
                block_rows.append(_row(inst="", send=':Dev.Measure,"2"', val=f"({key_base}_CH2,%f,{dl},{ul})", exec_mode="2:0", desc=f"DUT#-#{clean_title} Ch2 ({dl}~{ul})"))
            else:
                val_str = f"({clean_title.replace(',', '_')},%f,{dl_val},{ul_val})" if (dl_val or ul_val) else ""
                block_rows.append(_row(inst="", send=f':Dev.Run,""', val=val_str, exec_mode="2:0", desc=f"DUT#-#{clean_title}"))

            block_rows.append(
                _row(inst="", send=":ReleaseDevice", exec_mode="3", desc=f"PC#-#Release {inst_name}", tid="BRME027" if "LED_TEST" in funcs else "B7PL025")
            )

    # 5. Insert rows & highlight entire block in _modified_cells
    mods = workspace.setdefault("_modified_cells", [])
    note_txt = f"新增獨立儀器範本區塊 ({inst_name} / {clean_title})"
    for off, r_dict in enumerate(block_rows):
        pos = insert_idx + off
        steps.insert(pos, r_dict)
        r_num = pos + 2
        for col_n in ("Phase", "Title", "Instrument", "Switch", "Send", "Ref", "Validation", "ExecMode", "Description", "TestID"):
            mods.append({
                "sheet": sheet_name, "row": r_num, "col_name": col_n,
                "old": "", "new": "INSERTED", "note": note_txt
            })

    for idx, s in enumerate(steps):
        s["Index"] = f"{idx:03d}"

    return len(block_rows)


def insert_rf_iqxel_block(workspace, sheet_name, inst_name="InstIQApiA", title_name="WIFI RF Test", settings_str="", tx_tests=None, rx_tests=None, bt_tx_tests=None, bt_rx_tests=None, lte_tests=None, after_block_idx=-1, same_phase=False, use_ini_switch=False):
    """
    依 IQxel / IQflex / MT8870A RF 人機介面設定，插入標準 WIFI Tx/Rx MCS、BT Tx/Rx LE、LTE 主站呼叫列，
    並自動補齊對應 11 欄 Marco 子工作表與 Instrument 掛載。
    """
    from .golden_data import get_golden_mother, STANDARD_BLOCKS

    stations = workspace.get("stations", {})
    if sheet_name not in stations:
        return 0
    tx_tests = tx_tests or []
    rx_tests = rx_tests or []
    bt_tx_tests = bt_tx_tests or []
    bt_rx_tests = bt_rx_tests or []
    lte_tests = lte_tests or []
    if not tx_tests and not rx_tests and not bt_tx_tests and not bt_rx_tests and not lte_tests:
        return 0

    steps = stations[sheet_name]

    # 1. Ensure RF instrument is in Instrument and mounted to sheet_name
    catalog = get_golden_mother().get("instruments", [])
    inst_meta = next((i for i in catalog if i.get("Name") == inst_name), None) or {
        "Mount": sheet_name, "Name": inst_name, "Sub": "", "ControlDLL": "InstIQApi_A.dll",
        "Settings": "192.168.100.254,1,2,1,60000,PathLoss.ini",
        "Functions": "MeasWIFI,MeasCW,GenWIFI,GenBT,MeasBT", "Version": "1.0.0.4", "Switch": "", "Desc": "LitePoint IQxel RF Tester"
    }
    ws_insts = workspace.setdefault("instruments", [])
    existing = next((i for i in ws_insts if str(i.get("Name", "")).strip() == inst_name), None)
    eff_settings = settings_str.strip() or str((existing or inst_meta).get("Settings") or "")
    if existing:
        cur_m = str(existing.get("Mount", "")).strip()
        m_list = [x.strip() for x in cur_m.split(",") if x.strip()]
        if sheet_name not in m_list:
            m_list.append(sheet_name)
            existing["Mount"] = ",".join(m_list)
        if settings_str.strip():
            existing["Settings"] = settings_str.strip()
        elif not str(existing.get("Settings") or "").strip() and inst_meta.get("Settings"):
            existing["Settings"] = inst_meta["Settings"]
    else:
        new_inst = dict(inst_meta)
        new_inst["Mount"] = sheet_name
        if settings_str.strip():
            new_inst["Settings"] = settings_str.strip()
        ws_insts.append(new_inst)
    _ensure_inst_prereqs(workspace, eff_settings, register_lan=True)

    # 2. Ensure required Marco sub-sheets exist
    ws_marcos = workspace.setdefault("marcos", {})
    if tx_tests or rx_tests:
        rf_blk = next((b for b in STANDARD_BLOCKS if b.get("block_id") == "BLK_WIFI_RF_IQXEL"), None)
        if rf_blk and rf_blk.get("required_marcos"):
            for m_name, m_rows in rf_blk["required_marcos"].items():
                if m_name not in ws_marcos or not ws_marcos[m_name]:
                    ws_marcos[m_name] = [dict(r) for r in m_rows]
    if bt_tx_tests and not ws_marcos.get("BT Tx LE"):
        ws_marcos["BT Tx LE"] = [
            {"Index": "00", "Send": ":ObtainDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "Obtain Device", "TestID": "OTFX091"},
            {"Index": "01", "Send": ':Dev.MeasBT,"{0}","{1}","{2}"', "Reply": "0", "EndPrompt": "", "Ref": "TxPower", "Validation": "(TxPower,%f,{3},{4})", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": "Measure BT TX Power", "TestID": "OTFX091"},
            {"Index": "02", "Send": ":ReleaseDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "3", "Description": "Release Device", "TestID": "OTFX091"},
        ]
    if bt_rx_tests and not ws_marcos.get("BT Rx LE"):
        ws_marcos["BT Rx LE"] = [
            {"Index": "00", "Send": ":ObtainDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "Obtain Device", "TestID": "OTFX091"},
            {"Index": "01", "Send": ':Dev.GenBT,"{0}","{1}","{2}","prbs9","{3}","1500"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "Generate BT RX VSG Packets", "TestID": "OTFX091"},
            {"Index": "02", "Send": ":ReleaseDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "3", "Description": "Release Device", "TestID": "OTFX091"},
        ]

    # 3. Allocate unused Phases (1..96) & insertion index before Phase 97
    used_p = {int(str(s.get("Phase", "")).strip()) for s in steps if str(s.get("Phase", "")).strip().isdigit() and 1 <= int(str(s.get("Phase", "")).strip()) <= 96}
    def _alloc_phase():
        p = 1
        while p in used_p and p <= 96:
            p += 1
        used_p.add(p)
        return str(p)

    blocks = _build_title_blocks(steps)
    p97_idx = len(steps)
    for idx, s in enumerate(steps):
        if str(s.get("Phase", "")).strip().split(":")[0].strip() in ("97", "98", "99"):
            p97_idx = idx
            break
    if 0 <= after_block_idx < len(blocks):
        insert_idx = min(blocks[after_block_idx]["steps"][-1]["global_idx"] + 1, p97_idx)
    else:
        insert_idx = p97_idx

    rf_run_mode = f"*$({_make_ini_switch_var(workspace, inst_name, sheet_name=sheet_name)})" if use_ini_switch else "0"
    block_rows = []

    def _is_wifi_24g(row_dict):
        try:
            return int(float(str(row_dict.get("channel", "6")).strip())) < 32
        except ValueError:
            return True

    def _append_wifi_phase(sub_tests, is_rx):
        if not sub_tests:
            return
        seen_k = set()
        first_done = False
        phase_val = _alloc_phase()
        marco_nm = "WIFI Rx MCS" if is_rx else "WIFI Tx MCS"
        inst_col = "GenWIFI" if is_rx else "MeasWIFI"
        for rw in sub_tests:
            ch = str(rw.get("channel", "6")).strip()
            bw = str(rw.get("bw", "20")).strip()
            mcs = str(rw.get("mcs", "7")).strip()
            ant = str(rw.get("antenna", "1")).strip()
            rkey = (ch, bw, mcs, ant)
            if rkey in seen_k:
                continue
            seen_k.add(rkey)
            is_first = not first_done
            first_done = True
            if is_rx:
                rlvl = str(rw.get("rx_level", "-59")).strip()
                lbl = f"WIFI RX{ant}_CH{ch} MCS{mcs}_BW{bw}"
                send_str = f"{ch},{bw},{mcs},{ant},{rlvl},{lbl}"
                desc_str = f"RF#-#{lbl} ({rlvl}dBm)"
            else:
                tpwr = str(rw.get("target_pwr", "15")).strip()
                pmin = str(rw.get("pwr_min", "13")).strip()
                pmax = str(rw.get("pwr_max", "17")).strip()
                emin = str(rw.get("evm_min", "-50")).strip()
                emax = str(rw.get("evm_max", "-28")).strip()
                lbl = f"WIFI TX{ant}_CH{ch} MCS{mcs}_BW{bw}"
                send_str = f"{ch},{bw},{mcs},{ant},{tpwr},{pmin},{pmax},{emin},{emax},{lbl}"
                desc_str = f"RF#-#{lbl} ({pmin}~{pmax}dBm)"
            block_rows.append({
                "Index": "", "Phase": ("" if (same_phase or not is_first) else phase_val),
                "Title": f"{rf_run_mode},{lbl}", "Marco": marco_nm,
                "Instrument": inst_col if is_first else "",
                "Switch": inst_name if is_first else "",
                "Send": send_str,
                "Reply": "", "EndPrompt": "", "Ref": "", "Validation": "",
                "Prompt": "", "Waiting": "", "ExecMode": "1",
                "Description": desc_str, "TestID": "WFOT036"
            })

    # Wi-Fi 2.4G TX、Wi-Fi 5G TX、Wi-Fi 2.4G RX、Wi-Fi 5G RX 各自獨立 Phase
    _append_wifi_phase([t for t in tx_tests if _is_wifi_24g(t)], is_rx=False)
    _append_wifi_phase([t for t in tx_tests if not _is_wifi_24g(t)], is_rx=False)
    _append_wifi_phase([r for r in rx_tests if _is_wifi_24g(r)], is_rx=True)
    _append_wifi_phase([r for r in rx_tests if not _is_wifi_24g(r)], is_rx=True)

    # BT / BLE TX 獨立 Phase
    seen_bt_tx = set()
    bt_tx_first_done = False
    bt_tx_phase_val = _alloc_phase() if bt_tx_tests else ""
    for bt in bt_tx_tests:
        freq = str(bt.get("freq_mhz") or bt.get("channel") or "2402").strip()
        ant = str(bt.get("antenna", "1")).strip()
        mode_tag = str(bt.get("mode", "BLE")).strip()
        bkey = (freq, ant, mode_tag)
        if bkey in seen_bt_tx:
            continue
        seen_bt_tx.add(bkey)
        tpwr = str(bt.get("target_pwr", "4")).strip()
        pmin = str(bt.get("pwr_min", "-2")).strip()
        pmax = str(bt.get("pwr_max", "10")).strip()
        lbl = f"BT TX{ant}_{freq}MHz_{mode_tag}"
        is_first_bt_tx = not bt_tx_first_done
        bt_tx_first_done = True
        block_rows.append({
            "Index": "", "Phase": ("" if (same_phase or not is_first_bt_tx) else bt_tx_phase_val),
            "Title": f"{rf_run_mode},{lbl}", "Marco": "BT Tx LE",
            "Instrument": "MeasBT" if is_first_bt_tx else "",
            "Switch": inst_name if is_first_bt_tx else "",
            "Send": f"{ant},{freq},{tpwr},{pmin},{pmax},{lbl}",
            "Reply": "", "EndPrompt": "", "Ref": "", "Validation": "",
            "Prompt": "", "Waiting": "", "ExecMode": "1",
            "Description": f"RF#-#{lbl} ({pmin}~{pmax}dBm)", "TestID": "WFOT036"
        })

    # BT / BLE RX 獨立 Phase
    seen_bt_rx = set()
    bt_rx_first_done = False
    bt_rx_phase_val = _alloc_phase() if bt_rx_tests else ""
    for br in bt_rx_tests:
        freq = str(br.get("freq_mhz") or br.get("channel") or "2402").strip()
        ant = str(br.get("antenna", "1")).strip()
        pkt = str(br.get("pkt_type", "1LE")).strip()
        bkey = (freq, ant, pkt)
        if bkey in seen_bt_rx:
            continue
        seen_bt_rx.add(bkey)
        rlvl = str(br.get("rx_level", "-75")).strip()
        lbl = f"BT RX{ant}_{freq}MHz_{pkt}"
        is_first_bt_rx = not bt_rx_first_done
        bt_rx_first_done = True
        block_rows.append({
            "Index": "", "Phase": ("" if (same_phase or not is_first_bt_rx) else bt_rx_phase_val),
            "Title": f"{rf_run_mode},{lbl}", "Marco": "BT Rx LE",
            "Instrument": "GenBT" if is_first_bt_rx else "",
            "Switch": inst_name if is_first_bt_rx else "",
            "Send": f"{ant},{freq},{pkt},{rlvl},{lbl}",
            "Reply": "", "EndPrompt": "", "Ref": "", "Validation": "",
            "Prompt": "", "Waiting": "", "ExecMode": "1",
            "Description": f"RF#-#{lbl} ({rlvl}dBm)", "TestID": "WFOT036"
        })

    # LTE (MT8870A 等) 獨立 Phase
    seen_lte = set()
    lte_first_done = False
    lte_phase_val = _alloc_phase() if lte_tests else ""
    for lr in lte_tests:
        band = str(lr.get("band", "B1")).strip()
        freq = str(lr.get("freq_mhz", "1950")).strip()
        bw = str(lr.get("bw", "10")).strip()
        lkey = (band, freq, bw)
        if lkey in seen_lte:
            continue
        seen_lte.add(lkey)
        tpwr = str(lr.get("target_pwr", "23")).strip()
        pmin = str(lr.get("pwr_min", "20")).strip()
        pmax = str(lr.get("pwr_max", "25")).strip()
        lbl = f"LTE_{band}_{freq}MHz_BW{bw}"
        is_first_lte = not lte_first_done
        lte_first_done = True
        block_rows.extend([
            {
                "Index": "", "Phase": ("" if (same_phase or not is_first_lte) else lte_phase_val),
                "Title": f"{rf_run_mode},{lbl}", "Marco": "",
                "Instrument": "MeasLTE" if is_first_lte else "",
                "Switch": inst_name if is_first_lte else "",
                "Send": ":ObtainDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "",
                "Prompt": "", "Waiting": "", "ExecMode": "0",
                "Description": f"RF#-#Obtain {inst_name} ({band})", "TestID": "OTFX091"
            },
            {
                "Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "",
                "Send": f':Dev.MeasLTE,"{band}","{freq}","{bw}","{tpwr}"',
                "Reply": "0", "EndPrompt": "", "Ref": "Power",
                "Validation": f"(Power,%f,{pmin},{pmax})",
                "Prompt": "", "Waiting": "", "ExecMode": "1",
                "Description": f"RF#-#{lbl} ({pmin}~{pmax}dBm)", "TestID": "WFOT036"
            },
            {
                "Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "",
                "Send": ":ReleaseDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "",
                "Prompt": "", "Waiting": "", "ExecMode": "3",
                "Description": f"RF#-#Release {inst_name}", "TestID": "OTFX091"
            }
        ])

    mods = workspace.setdefault("_modified_cells", [])
    note_txt = f"透過 {inst_name} RF 人機介面插入 ({len(tx_tests)} WiFi-TX / {len(rx_tests)} WiFi-RX / {len(bt_tx_tests)} BT-TX / {len(bt_rx_tests)} BT-RX / {len(lte_tests)} LTE)"
    for off, r_dict in enumerate(block_rows):
        pos = insert_idx + off
        steps.insert(pos, r_dict)
        r_num = pos + 2
        for col_n in ("Phase", "Title", "Marco", "Instrument", "Switch", "Send", "ExecMode", "Description", "TestID"):
            mods.append({
                "sheet": sheet_name, "row": r_num, "col_name": col_n,
                "old": "", "new": "INSERTED", "note": note_txt
            })

    for idx, s in enumerate(steps):
        s["Index"] = f"{idx:03d}"

    return len(block_rows)


def insert_rf_mt7682_block(workspace, sheet_name, inst_name="XelM8-A", title_name="MT7682 WIFI RF Test", settings_str="", tx_tests=None, rx_tests=None, include_tx_cal=True, include_tx_pl=False, tx_index="21", xta_index="1E", of_data="D5", use_slot_switch=True, after_block_idx=-1):
    """
    依 Peter 02. RF (Olympus_TestFlow-RF-20260907.xlsx) 實戰規範，插入 MT7682 + XelM8-A/B 主站呼叫列，
    並同步補齊 11 欄 Marco 子工作表 (TX-Cal / TX / RX / TX-PL)、DutMT7682.dll 連線與 Global.ini 參數。
    """
    from .golden_data import get_golden_mother

    stations = workspace.get("stations", {})
    if sheet_name not in stations:
        return 0
    tx_tests = tx_tests or []
    rx_tests = rx_tests or []
    if not tx_tests and not rx_tests and not include_tx_cal:
        tx_tests = [{"channel": "7", "rate": "11ag_54", "tag": "Mid_OFDM-54", "target_pwr": "19", "pwr_min": "17", "pwr_max": "21", "evm_max": "-25"}]

    steps = stations[sheet_name]
    catalog = get_golden_mother().get("instruments", [])
    inst_meta = next((i for i in catalog if i.get("Name") == inst_name), None) or {
        "Mount": sheet_name, "Name": inst_name, "Sub": "", "ControlDLL": "InstIQApi_A.dll",
        "Settings": "*$(IQ_IP),4,2,*$(IQapt),20000,XelM8_PathLoss.ini",
        "Functions": "MeasWIFI,GenWIFI,MeasBT,GenBT,WIFI 5G,WIFI 2.4G,BT,11ah,CW",
        "Version": "1.0.1.2", "Switch": "", "Desc": "LitePoint XelM8-A RF Tester"
    }
    ws_insts = workspace.setdefault("instruments", [])
    existing = next((i for i in ws_insts if str(i.get("Name", "")).strip() == inst_name), None)
    if existing:
        m_list = [x.strip() for x in str(existing.get("Mount", "")).split(",") if x.strip()]
        if sheet_name not in m_list:
            m_list.append(sheet_name)
            existing["Mount"] = ",".join(m_list)
        if settings_str.strip():
            existing["Settings"] = settings_str.strip()
    else:
        ni = dict(inst_meta)
        ni["Mount"] = sheet_name
        if settings_str.strip():
            ni["Settings"] = settings_str.strip()
        ws_insts.append(ni)

    # Ensure Global.ini defaults & DUTs Parameter + DutMT7682.dll connection
    g_set = workspace.setdefault("global_ini", {}).setdefault("Settings", {})
    g_scr = workspace.setdefault("global_ini", {}).setdefault("Scripts", {})
    g_set.setdefault("IQ_IP", "192.168.100.254")
    g_set.setdefault("IQapt", "1")
    dut_list = workspace.get("duts") or []
    for slot_idx, dut in enumerate(dut_list, 1):
        g_set.setdefault(f"PCIP_{slot_idx}", "192.168.1.12")
        g_set.setdefault(f"IQPort{slot_idx}", "A")
        g_set.setdefault(f"IQType{slot_idx}", "1")
        g_set.setdefault(f"IQNum{slot_idx}", str(slot_idx))
        g_set.setdefault(f"DUT_UR{slot_idx}", f"COM{slot_idx + 3}")
        g_set.setdefault(f"DUT_MTKUR{slot_idx}", f"COM{slot_idx + 10}")
        if not str(dut.get("Parameter") or "").strip():
            dut["Parameter"] = f"*$(PCIP_{slot_idx}),{slot_idx},*$(IQPort{slot_idx}),*$(IQType{slot_idx}),*$(IQNum{slot_idx}),*$(DUT_UR{slot_idx})"
        conns = [str(dut.get(f"Connection{ci}") or dut.get(f"Connection{ci} (Type,Name,ConnectString)") or dut.get(f"Connection{ci}(Type,Name,ConnectString)") or "") for ci in range(1, 11)]
        if not any('"MT7682"' in c for c in conns):
            conn_str = f'"DLL:DutMT7682.dll","MT7682",".\\HQA{slot_idx}\\HQADLL-{slot_idx}.dll,*$(DUT_MTKUR{slot_idx}),921600"'
            for col_idx in range(1, 11):
                for key_cand in (f"Connection{col_idx} (Type,Name,ConnectString)", f"Connection{col_idx}(Type,Name,ConnectString)", f"Connection{col_idx}"):
                    if key_cand in dut and not str(dut.get(key_cand) or "").strip():
                        dut[key_cand] = conn_str
                        break
                else:
                    continue
                break

    def _mrow(send="", reply="0", endp="", ref="", val="", em="1", desc="", tid="B7PL025"):
        return {
            "Index": "", "Send": send, "Reply": reply, "EndPrompt": endp,
            "Ref": ref, "Validation": val, "Prompt": "", "Waiting": "",
            "ExecMode": em, "Description": desc, "TestID": tid,
        }

    ws_marcos = workspace.setdefault("marcos", {})
    if include_tx_cal and not ws_marcos.get("TX-Cal"):
        ws_marcos["TX-Cal"] = [
            _mrow(':Utility.GenDT,"hh:mm:ss"', "0", ref="$calTime1", em="0", desc="Get Start Time"),
            _mrow(':SetVal,"$calShift","1.2"', "0", em="0", desc="Set Calibration Shift"),
            _mrow(':MT7682.StopTx', "0", em="3", desc="Stop Tx"),
            _mrow(':MT7682.StartTx,"{1}","{2}","1","{3}","*(XtaIndex)","{10}"', "0", em="1", desc="{0}_Start Tx", tid="WFOT021"),
            _mrow(':MT7682.WriteEpaElnaToFW,"1","1"', "0", em="1", desc="Set EpaElna"),
            _mrow(':ObtainDevice', "0", em="0", desc="Obtain Device"),
            _mrow(':Dev.MeasWIFI,"1","{1}","{2}","{4}","0",""', "0", ref="Power;\nFreqErrPPM;\nEVM;\nSpectrum;", em="2:2", desc="{0}_Measure Cal", tid="WFTX002"),
            _mrow(':Delay,"500"', "0", em="0", desc="Stabilize"),
            _mrow(':CheckLimit,"*(Power)","{8}","{9}","%f"', "0", em="4:13,9", desc="PC#-#Check {0}_CalPower", tid="WFOT029"),
            _mrow(':MT7682.CalcOffsetPWR,"*(Power)","{4}","*(calShift)"', "0", ref="$ofPWR;\n$txIndex", val="(txIndex,%d,16,26);", em="1", desc="Calc Offset PWR", tid="WFOT029"),
            _mrow(':MT7682.WritefuseKPWR,"*(ofPWR)","*(OfData)"', "0", em="1", desc="Write eFuse KPWR", tid="WFOT029"),
            _mrow(':Dev.MeasWIFI,"1","{1}","{2}","{4}","0",""', "0", ref="Power;\nFreqErrPPM;\nEVM;\nSpectrum;", em="2:9", desc="{0}_Verify Cal", tid="WFTX002"),
            _mrow(':SetVal,"CalVlaue","*(Power)"', "0", val="(CalVlaue,%f,{8},{9});", em="2:9", desc="Verify Target Narrow Limit", tid="WFTX067"),
            _mrow(':ReleaseDevice', "0", em="3", desc="Release Device"),
        ]
    if not ws_marcos.get("TX"):
        ws_marcos["TX"] = [
            _mrow(':MT7682.StopTx', "0", em="3", desc="Stop Tx"),
            _mrow(':MT7682.StartTx,"{1}","{2}","1","{3}","*(XtaIndex)","{9}"', "0", em="1", desc="{0}_Start Tx Packet", tid="WFOT021"),
            _mrow(':MT7682.WriteEpaElnaToFW,"1","1"', "0", em="1", desc="Set EpaElna"),
            _mrow(':ObtainDevice', "0", em="0", desc="Obtain Device"),
            _mrow(':Delay,"200"', "0", em="0", desc="Delay"),
            _mrow(':Dev.MeasWIFI,"1","{1}","{2}","{4}","0",""', "0", ref="Power;\nFreqErrPPM;\nEVM;\nSpectrum;", em="2:1", desc="{0}_GetValue", tid="WFTX002"),
            _mrow(':SetVal,"{0}_Power","*(Power)"', "0", val="({0}_Power,%f,{5},{6});", em="0", desc="{0}_Power", tid="WFTX067"),
            _mrow(':SetVal,"{0}_FreqErr","*(FreqErrPPM)"', "0", val="({0}_FreqErr,%f,-25,25);", em="0", desc="{0}_FreqErr", tid="WFTX067"),
            _mrow(':SetVal,"{0}_EVM","*(EVM)"', "0", val="({0}_EVM,%f,-50,{7});", em="0", desc="{0}_EVM", tid="WFTX067"),
            _mrow(':SetVal,"{0}_Spectrum","*(Spectrum)"', "0", val="({0}_Spectrum,%s,PASS,);", em="0", desc="{0}_Spectrum", tid="WFTX067"),
            _mrow(':ReleaseDevice', "0", em="3", desc="Release Device"),
        ]
    if rx_tests and not ws_marcos.get("RX"):
        ws_marcos["RX"] = [
            _mrow(':MT7682.StartRx,"{1}","{2}"', "0", em="1", desc="{0}_Start Rx", tid="WFRX001"),
            _mrow(':ObtainDevice', "0", em="0", desc="Obtain Device"),
            _mrow(':Dev.GenWIFI,"1","{1}","{2}","{3}","{5}","0"', "0", em="1", desc="{0}_Gen Packet", tid="WFRX001"),
            _mrow(':ReleaseDevice', "0", em="3", desc="Release Device"),
            _mrow(':Delay,"500"', "0", em="0", desc="Delay"),
            _mrow(':MT7682.GetRxOK,"{5}"', "0", ref="{0}_RX", val="({0}_RX,%d,{4},{5});", em="1", desc="{0}_Check Rx OK", tid="WFRX001"),
            _mrow(':MT7682.StopRx', "0", em="3", desc="Stop Rx"),
        ]
    if include_tx_pl and not ws_marcos.get("TX-PL"):
        ws_marcos["TX-PL"] = [
            _mrow(':ObtainDevice', "0", em="0", desc="Obtain Device"),
            _mrow(':MT7682.StopTx', "0", em="3", desc="Stop Tx"),
            _mrow(':MT7682.StartTx,"{1}","{2}","1","{3}","*(XtaIndex)","{8}"', "0", em="1", desc="{0}_Start Tx", tid="WFOT021"),
            _mrow(':Dev.MeasWIFI,"1","{1}","{2}","{4}","0",""', "0", ref="Power;\nFreqErrPPM;\nEVM;\nSpectrum;", em="2:1", desc="{0}_Measure", tid="WFTX002"),
            _mrow(':ReleaseDevice', "0", em="3", desc="Release Device"),
            _mrow(':Utility.Rini,".\\Device\\{10}","{11}","{9}"', "0", ref="pl-{9};", em="0", desc="Read {9} PathLoss", tid="IOCD041"),
            _mrow(':SetOprVal,"pwrval","{4} - *(Power) + *(pl-{9})"', "0", em="0", desc="Compute {9} PathLoss", tid="IOCD041"),
            _mrow(':Utility.Wini,".\\Device\\{10}","{11}","{9}","*(pwrval)"', "0", em="0", desc="Write {9} PathLoss", tid="IOCD041"),
        ]
    for m_rows in ws_marcos.values():
        if isinstance(m_rows, list):
            for mi, mr in enumerate(m_rows):
                if isinstance(mr, dict):
                    mr["Index"] = f"{mi:02d}"

    used_p = {int(str(s.get("Phase", "")).strip()) for s in steps if str(s.get("Phase", "")).strip().isdigit() and 1 <= int(str(s.get("Phase", "")).strip()) <= 96}
    next_p = 1
    while next_p in used_p and next_p <= 96:
        next_p += 1
    rx_p = next_p + 1
    while rx_p in used_p and rx_p <= 96:
        rx_p += 1

    blocks = _build_title_blocks(steps)
    p97_idx = next((idx for idx, s in enumerate(steps) if str(s.get("Phase", "")).strip().split(":")[0].strip() in ("97", "98", "99")), len(steps))
    insert_idx = min(blocks[after_block_idx]["steps"][-1]["global_idx"] + 1, p97_idx) if (0 <= after_block_idx < len(blocks)) else p97_idx

    inst_base = re.sub(r"-(A|B|\d+)$", "", inst_name, flags=re.I) or "XelM8"
    sw_expr = f'{inst_base}-{{2}},"1:{{3}}-{{4}}"' if use_slot_switch else inst_name

    block_rows = []
    has_tx_section = bool(tx_tests or include_tx_cal)
    if has_tx_section:
        block_rows.extend([
            {"Index": "", "Phase": str(next_p), "Title": "0,Set TX Index", "Marco": "", "Instrument": "WIFI 2.4G", "Switch": sw_expr, "Send": f':SetVal,"$txIndex","{tx_index}"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "PC#-#Set Power Index", "TestID": "B7PL025"},
            {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": f':SetVal,"$XtaIndex","{xta_index}"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "PC#-#Set Xtal Index", "TestID": "B7PL025"},
            {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": f':SetVal,"$OfData","{of_data}"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "PC#-#Set OffsetData", "TestID": "B7PL025"},
        ])
        if include_tx_cal:
            c0 = next((x for x in tx_tests if str(x.get("channel") or "").strip() in ("6", "7")), tx_tests[0] if tx_tests else {})
            ch = str(c0.get("channel") or "7").strip()
            rt = str(c0.get("rate") or "11ag_54").strip()
            tg = str(c0.get("tag") or f"CH{ch}_{rt}").strip()
            tp = str(c0.get("target_pwr") or "19").strip()
            pmin = str(c0.get("pwr_min") or "17").strip()
            pmax = str(c0.get("pwr_max") or "21").strip()
            emax = str(c0.get("evm_max") or "-25").strip()
            block_rows.append({
                "Index": "", "Phase": "", "Title": f"0,{tg} Tx Cal,3", "Marco": "TX-Cal",
                "Instrument": "", "Switch": "",
                "Send": f"{tg},{rt},{ch},*(txIndex),{tp},{pmin},{pmax},{emax},18,20,500",
                "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "",
                "ExecMode": "1", "Description": "WiFi TX Cal", "TestID": ""
            })
        seen_mt_tx = set()
        for t in tx_tests:
            ch = str(t.get("channel") or "1").strip()
            rt = str(t.get("rate") or "11ag_54").strip()
            if (ch, rt) in seen_mt_tx:
                continue
            seen_mt_tx.add((ch, rt))
            raw_tg = str(t.get("tag") or "").strip()
            tg = raw_tg if (raw_tg and raw_tg != "Mid_OFDM-54") else f"CH{ch}_{rt}"
            tp = str(t.get("target_pwr") or "19").strip()
            pmin = str(t.get("pwr_min") or "17").strip()
            pmax = str(t.get("pwr_max") or "21").strip()
            emax = str(t.get("evm_max") or "-25").strip()
            block_rows.append({
                "Index": "", "Phase": "", "Title": f"0,{tg} Tx Test,3", "Marco": "TX",
                "Instrument": "", "Switch": "",
                "Send": f"{tg},{rt},{ch},*(txIndex),{tp},{pmin},{pmax},{emax},500",
                "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "",
                "ExecMode": "1", "Description": "WiFi TX", "TestID": ""
            })
        # TX 測畢立即執行 StopTx 關閉發射，再切入下一個 RX Phase（對齊 Peter RF_Robot R161->R162）
        block_rows.append({
            "Index": "", "Phase": "", "Title": "0,StopTx", "Marco": "",
            "Instrument": "", "Switch": "", "Send": ":MT7682.StopTx",
            "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "",
            "ExecMode": "3", "Description": "Stop Tx", "TestID": "B7PL025"
        })

    # RX 獨立佔用下一個 Phase（與 TX 完全隔離）
    seen_mt_rx = set()
    rx_started = False
    for r in rx_tests:
        ch = str(r.get("channel") or "1").strip()
        rt = str(r.get("rate") or "11ag_54").strip()
        if (ch, rt) in seen_mt_rx:
            continue
        seen_mt_rx.add((ch, rt))
        raw_tg = str(r.get("tag") or "").strip()
        tg = raw_tg if (raw_tg and raw_tg != "CH1_OFDM-54") else f"CH{ch}_{rt}"
        rlvl = str(r.get("rx_level") or "-75").strip()
        pk_dl = str(r.get("rx_min_ok") or "900").strip()
        is_first_rx = not rx_started
        rx_started = True
        block_rows.append({
            "Index": "", "Phase": (str(rx_p if has_tx_section else next_p) if is_first_rx else ""),
            "Title": f"0,{tg} Rx Test,3", "Marco": "RX",
            "Instrument": "WIFI 2.4G" if is_first_rx else "",
            "Switch": sw_expr if is_first_rx else "",
            "Send": f"{tg},{rt},{ch},{rlvl},{pk_dl},1000",
            "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "",
            "ExecMode": "1", "Description": "Start Rx", "TestID": ""
        })

    mods = workspace.setdefault("_modified_cells", [])
    note_txt = f"透過 {inst_name} (MT7682 + XelM8) RF 人機介面插入"
    for off, r_dict in enumerate(block_rows):
        pos = insert_idx + off
        steps.insert(pos, r_dict)
        r_num = pos + 2
        for col_n in ("Phase", "Title", "Marco", "Instrument", "Switch", "Send", "ExecMode", "Description", "TestID"):
            mods.append({"sheet": sheet_name, "row": r_num, "col_name": col_n, "old": "", "new": "INSERTED", "note": note_txt})
    for idx, s in enumerate(steps):
        s["Index"] = f"{idx:03d}"
    return len(block_rows)


def insert_rf_subg_block(workspace, sheet_name, inst_name="FC6000", title_name="Sub-G_Cal", freq_dl="433.4200", freq_ul="434.4200", pwr_dl="-20", pwr_ul="20", uart_alias="UART", use_slot_switch=False, after_block_idx=-1):
    """
    依 Peter 02. RF (SubG sheet) 實戰規範，插入 FC6000 433MHz Sub-G 頻偏校正 ＋ 功率驗測區塊。
    """
    from .golden_data import get_golden_mother

    stations = workspace.get("stations", {})
    if sheet_name not in stations:
        return 0
    steps = stations[sheet_name]
    catalog = get_golden_mother().get("instruments", [])
    inst_meta = next((i for i in catalog if i.get("Name") == inst_name), None) or {
        "Mount": sheet_name, "Name": inst_name, "Sub": "", "ControlDLL": "FCPM6000.dll",
        "Settings": "FCPM-6000RC,1,500", "Functions": "AirTest,PwrRG,FcRG,rFreq,rPwr,rVol,rFrPw,List,gIP,Rst,CHECK",
        "Version": "1.0.1.10", "Switch": "", "Desc": "Sub-GHz RF Frequency & Power Meter FC6000 (FCPM6000.dll)"
    }
    ws_insts = workspace.setdefault("instruments", [])
    existing = next((i for i in ws_insts if str(i.get("Name", "")).strip() == inst_name), None)
    if existing:
        m_list = [x.strip() for x in str(existing.get("Mount", "")).split(",") if x.strip()]
        if sheet_name not in m_list:
            m_list.append(sheet_name)
            existing["Mount"] = ",".join(m_list)
    else:
        ni = dict(inst_meta)
        ni["Mount"] = sheet_name
        ws_insts.append(ni)

    used_p = {int(str(s.get("Phase", "")).strip()) for s in steps if str(s.get("Phase", "")).strip().isdigit() and 1 <= int(str(s.get("Phase", "")).strip()) <= 96}
    next_p = 1
    while next_p in used_p and next_p <= 96:
        next_p += 1

    blocks = _build_title_blocks(steps)
    p97_idx = next((idx for idx, s in enumerate(steps) if str(s.get("Phase", "")).strip().split(":")[0].strip() in ("97", "98", "99")), len(steps))
    insert_idx = min(blocks[after_block_idx]["steps"][-1]["global_idx"] + 1, p97_idx) if (0 <= after_block_idx < len(blocks)) else p97_idx

    sw_expr = "FC6000-{1}" if use_slot_switch else inst_name
    block_rows = [
        {"Index": "", "Phase": str(next_p), "Title": f"0,{title_name},5", "Marco": "", "Instrument": "FcRG", "Switch": sw_expr, "Send": ":ObtainDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_name}", "TestID": "B7PL025"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ":Dev.GSN", "Reply": "0", "EndPrompt": "", "Ref": "$fcSN", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": "RF#-#Get FC6000 SN", "TestID": "B7PL025"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": f"{uart_alias}@mfg radio set-offset 0\\n", "Reply": "@PASS", "EndPrompt": "#", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "3000", "ExecMode": "1", "Description": "DUT#-#Reset SubG Offset", "TestID": "WFOT036"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ':Dev.CHECK,"FCPM-6000RC,1,500"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": "RF#-#Check FC6000 Before Cal", "TestID": "B7PL025"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ":Dev.rFRPW", "Reply": "0", "EndPrompt": "", "Ref": "$sg_Freq1;\n$sg_PWR1;", "Validation": f"(sg_Freq1,%f,{freq_dl},{freq_ul});", "Prompt": "", "Waiting": "", "ExecMode": "2:1", "Description": "RF#-#Measure SubG Freq Before Cal", "TestID": "WFOT036"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ':SetOprVal,"$sg_Freq","*(sg_Freq1) * 1000000"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "RF#-#Convert SubG Freq Hz", "TestID": "B7PL025"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ':Dev.CHECK,"FCPM-6000RC,1,500"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "1", "Description": "RF#-#Check FC6000 After Cal", "TestID": "B7PL025"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ":Dev.rFRPW", "Reply": "0", "EndPrompt": "", "Ref": "$sg_Freq2;\n$sg_PWR;", "Validation": f"(sg_PWR,%f,{pwr_dl},{pwr_ul});\n(sg_Freq2,%f,{freq_dl},{freq_ul});", "Prompt": "", "Waiting": "", "ExecMode": "2:1", "Description": "RF#-#Measure SubG After Cal", "TestID": "WFOT036"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ':SetOprVal,"$sg_afFreq","*(sg_Freq2) * 1000000"', "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "0", "Description": "RF#-#Convert SubG After Freq Hz", "TestID": "B7PL025"},
        {"Index": "", "Phase": "", "Title": "", "Marco": "", "Instrument": "", "Switch": "", "Send": ":ReleaseDevice", "Reply": "0", "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "", "Waiting": "", "ExecMode": "3", "Description": f"PC#-#Release {inst_name}", "TestID": "B7PL025"},
    ]

    mods = workspace.setdefault("_modified_cells", [])
    note_txt = f"透過 {inst_name} Sub-G RF 人機介面插入"
    for off, r_dict in enumerate(block_rows):
        pos = insert_idx + off
        steps.insert(pos, r_dict)
        r_num = pos + 2
        for col_n in ("Phase", "Title", "Instrument", "Switch", "Send", "Ref", "Validation", "ExecMode", "Description", "TestID"):
            mods.append({"sheet": sheet_name, "row": r_num, "col_name": col_n, "old": "", "new": "INSERTED", "note": note_txt})
    for idx, s in enumerate(steps):
        s["Index"] = f"{idx:03d}"
    return len(block_rows)


def insert_ni6009_block(workspace, sheet_name, mode="RSE", sample_ms="1000", dev_id="Dev1", title_name="Measure Voltage Test", channels=None, after_block_idx=-1, same_phase=False, use_ini_switch=False, inst_name="NI6008"):
    """
    依 NI-6009 人機介面設定，插入標準 :Dev.VOLTAGE + :CheckLimit 獨立 Title 區塊，
    同步掛載 NI6008 (多台時為 NI6008-2...) 至 Instrument 分頁、填入 Col F (Switch)、寫入 Global.ini [Settings] DAQ_1/DAQ_2，並整塊亮黃底標記。
    """
    from .golden_data import get_golden_mother

    stations = workspace.get("stations", {})
    if sheet_name not in stations or not channels:
        return 0
    steps = stations[sheet_name]
    target_inst_name = str(inst_name or "NI6008").strip() or "NI6008"

    # 1. Ensure NI6008 device (NI6008-1 / NI6008-2...) is in Instrument and mounted to sheet_name
    catalog = get_golden_mother().get("instruments", [])
    m_daq_num = re.search(r"-(\d+)$", target_inst_name)
    daq_idx = m_daq_num.group(1) if m_daq_num else "1"
    daq_key = f"DAQ_{daq_idx}"
    default_dev = f"Dev{daq_idx}"
    inst_meta = _resolve_catalog_inst(catalog, target_inst_name) or {
        "Mount": sheet_name, "Name": target_inst_name, "Sub": "", "ControlDLL": "DaqUSBNi.dll",
        "Settings": f"*$({daq_key})", "Functions": "Voltage,Freq,RMS", "Version": "1.1.2.0", "Switch": "", "Desc": "DAQ device NI6008/6009"
    }
    inst_meta["Settings"] = f"*$({daq_key})"
    ws_insts = workspace.setdefault("instruments", [])
    existing = next((i for i in ws_insts if str(i.get("Name", "")).strip() == target_inst_name), None)
    if existing:
        cur_m = str(existing.get("Mount", "")).strip()
        m_list = [x.strip() for x in cur_m.split(",") if x.strip()]
        if sheet_name not in m_list:
            m_list.append(sheet_name)
            existing["Mount"] = ",".join(m_list)
        if not str(existing.get("Settings", "")).strip():
            existing["Settings"] = f"*$({daq_key})"
    else:
        new_inst = dict(inst_meta)
        new_inst["Mount"] = sheet_name
        ws_insts.append(new_inst)
    _ensure_inst_prereqs(workspace, inst_meta.get("Settings", ""), register_lan=False)

    workspace.setdefault("global_ini", {}).setdefault("Settings", {})[daq_key] = str(dev_id or default_dev).strip()

    # 2. Next unused Phase (1..96) & insertion index before Phase 97
    used_p = {int(str(s.get("Phase", "")).strip()) for s in steps if str(s.get("Phase", "")).strip().isdigit() and 1 <= int(str(s.get("Phase", "")).strip()) <= 96}
    next_p = 1
    while next_p in used_p and next_p <= 96:
        next_p += 1

    blocks = _build_title_blocks(steps)
    p97_idx = len(steps)
    for idx, s in enumerate(steps):
        if str(s.get("Phase", "")).strip().split(":")[0].strip() in ("97", "98", "99"):
            p97_idx = idx
            break
    if 0 <= after_block_idx < len(blocks):
        insert_idx = min(blocks[after_block_idx]["steps"][-1]["global_idx"] + 1, p97_idx)
    else:
        insert_idx = p97_idx

    clean_title = (title_name or "Measure Voltage Test").strip()
    norm_channels = []
    for raw_c in channels:
        c_ch = str(raw_c.get("ch", 0)).strip()
        raw_nm = str(raw_c.get("name") or f"VCC_AI{c_ch}").strip()
        safe_nm = re.sub(r"\s+", "_", raw_nm) or f"VCC_AI{c_ch}"
        norm_channels.append({
            "ch": c_ch,
            "name": safe_nm,
            "dl": str(raw_c.get("dl") if raw_c.get("dl") is not None else "3.15").strip(),
            "ul": str(raw_c.get("ul") if raw_c.get("ul") is not None else "3.45").strip(),
        })
    ch_nums = ",".join(c["ch"] for c in norm_channels)
    ref_lines = ";\n".join(f"${c['name']}" for c in norm_channels)
    ch_desc = ", ".join(f"AI{c['ch']}({c['name']})" for c in norm_channels)

    def _row(phase="", title="", inst="", sw="", send="", ref="", exec_mode="0", desc="", tid="B7PL025"):
        return {
            "Index": "", "Phase": phase, "Title": title, "Marco": "",
            "Instrument": inst, "Switch": sw, "Send": send, "Reply": "0",
            "EndPrompt": "", "Ref": ref, "Validation": "", "Prompt": "",
            "Waiting": "", "ExecMode": exec_mode, "Description": desc, "TestID": tid
        }

    ni_run_mode = f"*$({_make_ini_switch_var(workspace, target_inst_name.replace('-', '_'), sheet_name=sheet_name)})" if use_ini_switch else "0"
    block_rows = [
        _row(phase=("" if same_phase else str(next_p)), title=f"{ni_run_mode},{clean_title},3", inst="Voltage", sw=target_inst_name, send=":ObtainDevice", exec_mode="0", desc="INST#-#Obtain NI6009 Lock"),
        _row(inst="", send=':Delay,"1500"', exec_mode="0", desc="PC#-#Wait Voltage Stabilize"),
        _row(inst="", send=f':Dev.VOLTAGE,"{mode},{sample_ms},{ch_nums}"', ref=ref_lines, exec_mode="0", desc=f"INST#-#Read {ch_desc}", tid="BRPW033"),
        _row(inst="", send=":ReleaseDevice", exec_mode="3", desc="INST#-#Release NI6009 Lock", tid="BRME027"),
    ]
    for c in norm_channels:
        nm = c["name"]
        dl = c["dl"]
        ul = c["ul"]
        block_rows.append(
            _row(send=f':CheckLimit,"*({nm})","{dl}","{ul}","%f"', exec_mode="2:0", desc=f"DUT#-#Check {nm} ({dl}V~{ul}V)", tid="BRPW024")
        )

    mods = workspace.setdefault("_modified_cells", [])
    note_txt = f"透過 NI-6009 人機介面插入 ({mode}, {len(channels)} 通道)"
    for off, r_dict in enumerate(block_rows):
        pos = insert_idx + off
        steps.insert(pos, r_dict)
        r_num = pos + 2
        for col_n in ("Phase", "Title", "Instrument", "Switch", "Send", "Ref", "ExecMode", "Description", "TestID"):
            mods.append({
                "sheet": sheet_name, "row": r_num, "col_name": col_n,
                "old": "", "new": "INSERTED", "note": note_txt
            })

    for idx, s in enumerate(steps):
        s["Index"] = f"{idx:03d}"

    return len(block_rows)


def update_comm_settings(workspace, dut_ur1="", dut_ip1="", dut_login="", convert_uart_to_ssh=False, target_sheet=""):
    """
    更新 Global.ini 的 UART COM Port (DUT_UR1) 與 DUT IP (DUTIP_1 / DUT_Login)，
    並可選擇將指定測試站（或全部站別）的 UART 指令步驟轉換為 SSH (CmdConsole@ssh)。
    """
    settings = workspace.setdefault("global_ini", {}).setdefault("Settings", {})
    if dut_ur1.strip():
        settings["DUT_UR1"] = dut_ur1.strip()
    if dut_ip1.strip():
        settings["DUTIP_1"] = dut_ip1.strip()
    if dut_login.strip():
        settings["DUT_Login"] = dut_login.strip()

    converted = 0
    if convert_uart_to_ssh:
        login_user = settings.get("DUT_Login", "root") or "root"
        mods = workspace.setdefault("_modified_cells", [])
        stations = workspace.get("stations", {})
        sheets = [target_sheet] if (target_sheet and target_sheet in stations) else list(stations.keys())
        for s_name in sheets:
            for idx, step in enumerate(stations[s_name]):
                send_val = str(step.get("Send", "")).strip()
                r_num = idx + 2
                if send_val.startswith(':Connect,"UART"') or send_val.startswith(':Connect,"UART,'):
                    old_v = send_val
                    step["Send"] = ':Connect,"CmdConsole"'
                    mods.append({"sheet": s_name, "row": r_num, "col_name": "Send", "old": old_v, "new": step["Send"], "note": "UART 連線轉換為 CmdConsole (SSH)"})
                    converted += 1
                elif send_val.startswith(':Disconnect,"UART"'):
                    old_v = send_val
                    step["Send"] = ':Disconnect,"CmdConsole"'
                    mods.append({"sheet": s_name, "row": r_num, "col_name": "Send", "old": old_v, "new": step["Send"], "note": "UART 斷線轉換為 CmdConsole"})
                    converted += 1
                elif send_val.startswith("UART@"):
                    old_v = send_val
                    raw_cmd = send_val[len("UART@"):].replace("\\r\\n", "").replace("\\n", "").strip()
                    step["Send"] = f'CmdConsole@ssh {login_user}@*$(DUTIP_1) "{raw_cmd}"\\r\\n'
                    mods.append({"sheet": s_name, "row": r_num, "col_name": "Send", "old": old_v, "new": step["Send"], "note": "UART@ 指令轉換為 SSH 連線"})
                    converted += 1
    return converted
