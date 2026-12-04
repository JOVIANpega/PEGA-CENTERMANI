# -*- coding: utf-8 -*-
"""
Centimani Studio - Visual Block Builder Backend Engine (0 -> 1)
Converts the ordered `builder_sequence` from the drag-and-drop block builder
into a Script-Doctor-clean Centimani workspace (stations, DUTs, Instrument, Marcos, INIs).
"""
import re
from core.golden_data import STANDARD_BLOCKS
from core.script_doctor import (
    insert_instrument_title_block,
    insert_ni6009_block,
    insert_rf_iqxel_block,
    insert_rf_mt7682_block,
    insert_rf_subg_block,
)


def _step(
    phase="",
    title="",
    marco="",
    inst="",
    sw="",
    send="",
    reply="0",
    end_prompt="",
    ref="",
    validation="",
    prompt="",
    waiting="",
    exec_mode="0",
    description="",
    test_id="B7PL025",
):
    return {
        "Index": "",
        "Phase": str(phase or ""),
        "Title": str(title or ""),
        "Marco": str(marco or ""),
        "Instrument": str(inst or ""),
        "Switch": str(sw or ""),
        "Send": str(send or ""),
        "Reply": str(reply if reply is not None else ""),
        "EndPrompt": str(end_prompt or ""),
        "Ref": str(ref or ""),
        "Validation": str(validation or ""),
        "Prompt": str(prompt or ""),
        "Waiting": str(waiting or ""),
        "ExecMode": str(exec_mode or "0"),
        "Description": str(description or ""),
        "TestID": str(test_id or "B7PL025"),
    }


def _safe_var(name, default="gVal"):
    cleaned = re.sub(r"[^A-Za-z0-9_]", "_", str(name or "").strip()).strip("_")
    return cleaned or default


def _ensure_dut_connection(ws, alias, conn_str_fn, overwrite=False):
    """Ensure every DUT slot has `alias` mounted in Connection1..10 without duplicates."""
    alias_low = str(alias or "").strip().lower()
    if not alias_low:
        return
    conn_cols = [
        "Connection1 (Type,Name,ConnectString)",
        "Connection2 (Type,Name,ConnectString)",
        "Connection3 (Type,Name,ConnectString)",
        "Connection4(Type,Name,ConnectString)",
        "Connection5(Type,Name,ConnectString)",
        "Connection6(Type,Name,ConnectString)",
        "Connection7(Type,Name,ConnectString)",
        "Connection8(Type,Name,ConnectString)",
        "Connection9(Type,Name,ConnectString)",
        "Connection10(Type,Name,ConnectString)",
    ]
    for slot_idx, dut in enumerate(ws.get("duts") or [], 1):
        already = False
        first_empty = None
        for col in conn_cols:
            val = str(dut.get(col) or "").strip()
            if not val:
                if first_empty is None:
                    first_empty = col
                continue
            m = re.match(r'^"[^"]*"\s*,\s*"([^"]+)"', val)
            if m and m.group(1).strip().lower() == alias_low:
                if overwrite:
                    dut[col] = conn_str_fn(slot_idx)
                already = True
                break
        if not already and first_empty:
            dut[first_empty] = conn_str_fn(slot_idx)


def _append_standard_block_steps(bid, blk_map, wizard_config, ws, steps, next_phase_ref):
    b = blk_map.get(bid)
    if not b:
        return
    for k, v in b.get("required_globals", {}).get("Settings", {}).items():
        ws.setdefault("global_ini", {}).setdefault("Settings", {})[k] = v
    for k, v in b.get("required_globals", {}).get("Scripts", {}).items():
        ws.setdefault("global_ini", {}).setdefault("Scripts", {})[k] = v
    for m_name, m_rows in b.get("required_marcos", {}).items():
        ws.setdefault("marcos", {})[m_name] = [dict(mr) for mr in m_rows]
    src = b.get("steps", [])
    for idx, st_row in enumerate(src):
        r = dict(st_row)
        if idx == 0:
            p_raw = str(r.get("Phase") or "").strip()
            if p_raw and p_raw.isdigit() and int(p_raw) < 95:
                r["Phase"] = str(next_phase_ref[0])
                next_phase_ref[0] += 1
        steps.append(r)


_UTILITY_SENDS = (":Delay", ":Connect", ":Disconnect", ":ObtainDevice", ":ReleaseDevice", ":ObtainSubDevice", ":ReleaseSubDevice", ":CloseMessage")


def _apply_custom_test_id(rows_slice, custom_tid):
    """Apply user-chosen 7-char TestID from Advanced Q&A to primary action rows."""
    tid = str(custom_tid or "").strip()
    if not tid or not rows_slice:
        return
    applied = False
    for r in rows_slice:
        s = str(r.get("Send") or "").strip()
        if not any(s.startswith(p) for p in _UTILITY_SENDS):
            r["TestID"] = tid
            applied = True
    if not applied:
        rows_slice[0]["TestID"] = tid


def _apply_custom_exec_mode(rows_slice, custom_em, g_scr=None, g_set=None):
    """Apply user-chosen ExecMode (e.g. '6', '2:0', '*$(AULAB)') to primary action rows."""
    em = str(custom_em or "").strip()
    if not em or not rows_slice:
        return
    ini_target = g_scr if g_scr is not None else g_set
    if ini_target is not None:
        for m in re.finditer(r"\*\$\(([^)]+)\)", em):
            vn = m.group(1).strip()
            if vn and vn not in ini_target:
                ini_target[vn] = "1"
    applied = False
    for r in rows_slice:
        s = str(r.get("Send") or "").strip()
        if not any(s.startswith(p) for p in _UTILITY_SENDS):
            r["ExecMode"] = em
            applied = True
    if not applied:
        rows_slice[0]["ExecMode"] = em


def _apply_custom_title(rows_slice, title_run_mode=None, title_retry=None, g_scr=None):
    """Apply custom Title prefix (0/1/2/*$(Var)/none) and RetryCount on the first titled row."""
    if not rows_slice:
        return
    if title_run_mode is None and title_retry is None:
        return
    for r in rows_slice:
        cur_t = str(r.get("Title") or "").strip()
        if not cur_t or cur_t.startswith("__INST_SLOT_"):
            continue
        parts = [p.strip() for p in cur_t.split(",")]
        cur_mode = "0"
        cur_name = cur_t
        cur_retry = ""
        if len(parts) >= 2 and (parts[0] in ("0", "1", "2") or parts[0].startswith("*$(")):
            cur_mode = parts[0]
            cur_name = parts[1]
            cur_retry = parts[2] if len(parts) >= 3 else ""
        elif len(parts) >= 2 and parts[-1].isdigit():
            cur_mode = ""
            cur_name = ",".join(parts[:-1])
            cur_retry = parts[-1]
        new_mode = cur_mode if title_run_mode is None else str(title_run_mode).strip()
        new_retry = cur_retry if title_retry is None else str(title_retry).strip()
        if g_scr is not None and new_mode and new_mode != "none":
            _register_ini_tokens(new_mode, g_scr, "0")
        if new_mode.lower() == "none" or new_mode == "":
            r["Title"] = f"{cur_name},{new_retry}" if (new_retry and new_retry != "0") else cur_name
        else:
            r["Title"] = f"{new_mode},{cur_name},{new_retry}" if (new_retry and new_retry != "0") else f"{new_mode},{cur_name}"
        break


def _escape_ref_arg(val):
    """Escape literal quotes, colons, and semicolons inside Centimani Ref function arguments."""
    return re.sub(r'(?<!\\)([":;])', r'\\\1', str(val if val is not None else ""))


def _build_single_ref_line(spec):
    vn = _safe_var(spec.get("var_name") or "gCmdOut", "gCmdOut")
    em = str(spec.get("extract_mode") or "within").strip().lower()
    chain = f"${vn}"
    if spec.get("rp_space"):
        chain += ':rpString," ",""'
    if em == "split":
        sep = _escape_ref_arg(spec.get("split_sep") if spec.get("split_sep") is not None else ":")
        idx_s = str(spec.get("split_idx") or "1").strip() or "1"
        chain += f':SplitString,"{sep}","{idx_s}"'
    elif em == "sub":
        st_i = str(spec.get("sub_start") or "0").strip() or "0"
        ln_i = str(spec.get("sub_len") or "8").strip() or "8"
        chain += f':SubString,"{st_i}","{ln_i}"'
    else:
        left_s = _escape_ref_arg(spec.get("left_delim") if spec.get("left_delim") is not None else "version=")
        right_s = _escape_ref_arg(spec.get("right_delim") if spec.get("right_delim") is not None else "\\r\\n")
        chain += f':WithinString,"{left_s}","{right_s}",""'
    if spec.get("trim"):
        chain += ":Trim"
    if spec.get("rm_mac"):
        chain += ":rmMAC"
    if spec.get("up_string"):
        chain += ":upString"
    return chain


def _register_ini_tokens(text, g_set, default_val="1"):
    for m in re.finditer(r"\*\$\(([^)]+)\)", str(text or "")):
        vn = m.group(1).strip()
        if vn and vn not in g_set:
            g_set[vn] = default_val


def _dedup_group_steps(grp_steps):
    """Keep one shared Phase/Title for a group box and strip redundant mid-group UART connects."""
    opened_uart = set()
    cleaned = []
    skip_prompt_alias = ""
    for r in grp_steps:
        s = str(r.get("Send") or "").strip()
        if skip_prompt_alias and s == f"{skip_prompt_alias}@\\r\\n":
            skip_prompt_alias = ""
            continue
        skip_prompt_alias = ""
        m_conn = re.match(r'^:Connect,"([^"]+)"$', s)
        if m_conn:
            alias = m_conn.group(1)
            if alias in opened_uart:
                skip_prompt_alias = alias
                continue
            opened_uart.add(alias)
        m_disc = re.match(r'^:Disconnect,"([^"]+)"$', s)
        if m_disc:
            opened_uart.discard(m_disc.group(1))
        cleaned.append(r)
    return cleaned


def build_workspace_from_sequence(
    ws,
    station_name,
    sequence,
    wizard_config,
    build_wizard_block_steps_fn,
    skip_teardown=False,
):
    """
    Build ordered station steps + DUT connections + instruments + INIs from `builder_sequence`.
    Returns `(ws, sku_wizard_override_or_None)`.
    """
    blk_map = {b["block_id"]: b for b in STANDARD_BLOCKS}
    steps = []
    deferred_inst_blocks = []
    fixture_releases = []
    extracted_sku_cfg = None
    next_phase = [1]  # phase 0 reserved for sfis_route + optional phase0 blocks
    has_phase0 = False
    active_phase_role = [""]
    g_set = ws.setdefault("global_ini", {}).setdefault("Settings", {})
    g_scr = ws.setdefault("global_ini", {}).setdefault("Scripts", {})

    def _alloc_phase(force_zero=False):
        if force_zero:
            return "0"
        ov = active_phase_role[0]
        if ov in ("0", "-1", "same"):
            active_phase_role[0] = ""
            return "" if ov == "same" else ov
        p = str(next_phase[0])
        next_phase[0] += 1
        return p

    # Separate teardown blocks and phase_role 97/98/99 groups cleanly, and ensure Phase 0 always stays above Phase 1+
    setup_items = []
    phase0_items = []
    other_normal_items = []
    teardown_items = []
    teardown_groups = []
    for it in (sequence or []):
        if not isinstance(it, dict):
            continue
        k = str(it.get("kind") or "").strip()
        ic = it.get("config") or {}
        if k == "teardown":
            teardown_items.append(it)
        elif k == "end":
            continue
        elif k == "group" and str(ic.get("phase_role") or "normal").strip() in ("97", "97:PWROFF", "98", "99"):
            teardown_groups.append(it)
        elif k in ("start", "isn"):
            setup_items.append(it)
        elif (k == "sfis_route" and bool(ic.get("use_phase0", True))) or (k not in ("multi_sku",) and str(ic.get("phase_role") or "").strip() == "0"):
            phase0_items.append(it)
        else:
            other_normal_items.append(it)
    normal_items = setup_items + phase0_items + other_normal_items

    def _apply_sfis_hmi_bundle(hmi_bundle, cfg, is_route):
        from core.sfis_client import build_sfis_excel_steps
        scfg = hmi_bundle.get("config") or {}
        sys_ini = ws.setdefault("system_ini", {})
        if is_route or scfg.get("sfis_enable") is not None:
            sys_ini["SFIS_Enable"] = str(scfg.get("sfis_enable") or ("1" if cfg.get("sfis_mode") == "online" else "0"))
        if scfg.get("url"):
            sys_ini["SFIS_WebLink"] = str(scfg["url"]).strip()
        if scfg.get("tsp"):
            sys_ini["SFIS_TSP"] = str(scfg["tsp"]).strip()
        if scfg.get("op"):
            sys_ini["SFIS_LoginID"] = str(scfg["op"]).strip()
            sys_ini["SFIS_AutoLogin"] = "1"
        if scfg.get("isn"):
            sys_ini["SFIS_GetDateISN"] = str(scfg["isn"]).strip()
        if "skip_save_on_fail" in scfg:
            sys_ini["SFIS_SkipSaveResultOnFail"] = "1" if scfg.get("skip_save_on_fail") else "0"
        if scfg.get("device_id"):
            g_set["DEVID_1"] = str(scfg["device_id"]).strip()
        if is_route:
            _ensure_dut_connection(
                ws, "UART", lambda sl: f'"Uart","UART","*$(DUT_UR{sl}),115200,8,One,None,None,10000,5000"'
            )
        start_ph = 0 if is_route else int(_alloc_phase())
        need_show_isn = not has_phase0 and not any(':ShowISN' in str(s.get('Send') or '') for s in steps)
        sfis_steps = build_sfis_excel_steps(hmi_bundle["items"], start_phase=start_ph, include_show_isn=need_show_isn)
        if sfis_steps:
            steps.extend(sfis_steps)
            return True
        return False

    for item in normal_items:
        kind = str(item.get("kind") or "").strip()
        cfg = item.get("config") or {}
        step_start_idx = len(steps)
        req_role = str(cfg.get("phase_role") or "").strip()
        active_phase_role[0] = req_role if (kind not in ("start", "isn", "group", "teardown", "end", "sfis_route", "multi_sku", "inst") and req_role in ("0", "-1", "same")) else ""

        if kind == "start":
            sys_ini = ws.setdefault("system_ini", {})
            if cfg.get("debug_mode") is not None:
                sys_ini["DebugMode"] = str(cfg.get("debug_mode"))
            if cfg.get("sfis_enable") is not None:
                sys_ini["SFIS_Enable"] = str(cfg.get("sfis_enable"))
            continue

        elif kind == "isn":
            # Applied on top-level ws metadata & DUTs; optionally customize or disable ScanBarcode
            b_name = str(cfg.get("barcode_name") or "ISN").strip() or "ISN"
            if cfg.get("enable_scan") is False:
                for dut in (ws.get("duts") or []):
                    dut["ScanBarcode( {Name,Lengh,Pattern} )"] = ""
            elif any(cfg.get(k) is not None for k in ("barcode_name", "barcode_len", "barcode_pattern", "isn_len", "isn_pattern")):
                raw_len = cfg.get("barcode_len") if cfg.get("barcode_len") is not None else cfg.get("isn_len")
                raw_pat = cfg.get("barcode_pattern") if cfg.get("barcode_pattern") is not None else cfg.get("isn_pattern")
                b_len = "" if raw_len is None else str(raw_len).strip()
                b_pat = "" if raw_pat is None else str(raw_pat).strip()
                scan_expr = f"{{  {b_name},{b_len},{b_pat}  }}"
                for dut in (ws.get("duts") or []):
                    dut["ScanBarcode( {Name,Lengh,Pattern} )"] = scan_expr
            if cfg.get("string_scan_enabled"):
                scan_fmt = str(cfg.get("string_scan_fmt") or "-%en-%en-%en").strip() or "-%en-%en"
                scan_ref = str(cfg.get("string_scan_ref") or "$gL1;$gL2;$gL3;").strip() or "$gL1;"
                steps.append(_step(
                    phase="0" if not has_phase0 else "",
                    title="0,GetQRLabel",
                    send=f':Utility.StringScan,"*({b_name})","{scan_fmt}"',
                    reply="0",
                    ref=scan_ref,
                    exec_mode="1",
                    description="OP#-#Parse Formatted Barcode / QR Label",
                    test_id="B7PL025",
                ))
                has_phase0 = True
            continue

        elif kind == "sfis_route":
            # Applies System.ini switches and builds Phase 0 CheckRoute (or synced SFIS HMI bundle)
            use_ph0 = bool(cfg.get("use_phase0", True))
            req_uart = bool(cfg.get("require_uart", True))
            enable_chk = bool(cfg.get("enable_chkroute", True))
            chk_title = str(cfg.get("chkroute_title") or "0,CheckRoute").strip() or "0,CheckRoute"
            chk_em = str(cfg.get("chkroute_exec_mode") or "8").strip() or "8"
            chk_wait = str(cfg.get("chkroute_waiting") or "2000").strip() or "2000"
            hmi_bundle = cfg.get("sfis_hmi_bundle")
            if isinstance(hmi_bundle, dict) and (hmi_bundle.get("items") or []):
                if _apply_sfis_hmi_bundle(hmi_bundle, cfg, is_route=use_ph0):
                    if use_ph0:
                        has_phase0 = True
            else:
                mode = str(cfg.get("sfis_mode") or "offline").strip().lower()
                sys_ini = ws.setdefault("system_ini", {})
                if mode == "online":
                    sys_ini["SFIS_Enable"] = "1"
                    sys_ini["DebugMode"] = str(cfg.get("debug_mode") or "0")
                else:
                    sys_ini["SFIS_Enable"] = "0"
                    sys_ini["DebugMode"] = "1"
                if cfg.get("tsp"):
                    sys_ini["SFIS_TSP"] = str(cfg["tsp"]).strip()
                if cfg.get("weblink"):
                    sys_ini["SFIS_WebLink"] = str(cfg["weblink"]).strip()
                if cfg.get("login_id"):
                    sys_ini["SFIS_LoginID"] = str(cfg["login_id"]).strip()
                    sys_ini["SFIS_AutoLogin"] = "1"
                if cfg.get("date_isn"):
                    sys_ini["SFIS_GetDateISN"] = str(cfg["date_isn"]).strip()
                route_ph = "0" if use_ph0 else _alloc_phase()
                steps.append(_step(
                    phase=route_ph, title=chk_title, send=':ShowISN,"*(ISN)"', reply="0", exec_mode="1",
                    description="PC#-#Display ISN", test_id="B7PL025",
                ))
                if req_uart:
                    _ensure_dut_connection(
                        ws, "UART", lambda sl: f'"Uart","UART","*$(DUT_UR{sl}),115200,8,One,None,None,10000,5000"'
                    )
                    steps.append(_step(
                        send=':Disconnect,"UART"', reply="0", exec_mode="3",
                        description="PC#-#Ensure UART Closed Before Route", test_id="OTFX082",
                    ))
                if enable_chk:
                    steps.append(_step(
                        send=":SfCheckRoute", reply="0", waiting=chk_wait, exec_mode=chk_em,
                        description="SFIS#-#Check Station Route", test_id="OTFX085",
                    ))
                if use_ph0:
                    has_phase0 = True

        elif kind == "fixture":
            fx_type = str(cfg.get("fixture_type") or "none").strip().lower()
            if fx_type == "none":
                continue
            delay_ms = str(cfg.get("delay_ms") or "3000").strip() or "3000"
            if fx_type == "ipower":
                ws["switches"] = ws.get("switches") or []
                ph = "" if has_phase0 else _alloc_phase(force_zero=False)
                steps.extend([
                    _step(phase=ph, title="0,Power Cold Reset", inst="POWERSWITCH", sw="IPOWER2401",
                          send=":ObtainDevice", reply="0", exec_mode="0", description="Power#-#Obtain iPower Lock"),
                    _step(send=':Dev.SwitchOFF,"1"', reply="0", exec_mode="0",
                          description="Power#-#Switch OFF Channel 1", test_id="BRME027"),
                    _step(send=f':Delay,"{delay_ms}"', reply="0", exec_mode="0",
                          description="PC#-#Wait Discharge"),
                    _step(send=':Dev.SwitchON,"1"', reply="0", exec_mode="0",
                          description="Power#-#Switch ON Channel 1", test_id="BRME027"),
                    _step(send=":ReleaseDevice", reply="0", exec_mode="3",
                          description="Power#-#Release Power Lock", test_id="BRME027"),
                ])
            else:
                fx_alias = str(cfg.get("fx_alias") or "UARTF").strip() or "UARTF"
                baud_rate = str(cfg.get("baud_rate") or "9600").strip() or "9600"
                ini_var = re.sub(r"[^A-Za-z0-9_]", "", str(cfg.get("ini_var") or "PCUART_fixture_1").strip()) or "PCUART_fixture_1"
                com_val = str(cfg.get("com_port") or g_set.get(ini_var) or "COM8").strip() or "COM8"
                g_set[ini_var] = com_val

                def _fx_ini_ref(sl, _iv=ini_var):
                    return f"*$({_iv[:-2]}_{sl})" if _iv.endswith("_1") else f"*$({_iv})"

                _ensure_dut_connection(
                    ws, fx_alias, lambda sl, _al=fx_alias, _br=baud_rate, _iv=ini_var: f'"Uart","{_al}","{_fx_ini_ref(sl, _iv)},{_br},8,One,None,None,10000,5000"'
                )
                skip_connect = bool(cfg.get("skip_connect", False))
                dynamic_com = bool(cfg.get("dynamic_com", False))
                char_mode_raw = str(cfg.get("char_mode") or "ascii").strip().lower()
                fx_title = str(cfg.get("title") or "Fixture Down").strip() or "Fixture Down"
                ph = "" if has_phase0 else _alloc_phase(force_zero=False)

                fx_steps = []
                if dynamic_com:
                    fx_steps.append(_step(
                        send=f':AddAttribute,"{fx_alias}","COM","*(comport)"', reply="0",
                        exec_mode="1", description=f"Fixture#-#Bind {fx_alias} Dynamic COM", test_id="OTFX082"
                    ))
                    fx_steps.append(_step(
                        send=f':Parameter,"{fx_alias}"', reply="*(comport)",
                        exec_mode="1", description=f"Fixture#-#Verify {fx_alias} COM Param", test_id="OTFX082"
                    ))
                if not skip_connect:
                    fx_steps.append(_step(
                        send=f':Connect,"{fx_alias}"', reply="0",
                        exec_mode="1", description="Fixture#-#Connect Fixture COM", test_id="OTFX082"
                    ))
                cur_char_mode = "ASCII"
                if char_mode_raw in ("hex", "mix"):
                    cur_char_mode = "Hex" if char_mode_raw == "hex" else "Mix"
                    fx_steps.append(_step(
                        send=f':AddAttribute,"{fx_alias}","CharMode","{cur_char_mode}"', reply="0",
                        exec_mode="1", description=f"Fixture#-#Set {fx_alias} CharMode {cur_char_mode}", test_id="OTFX082"
                    ))

                raw_cmds = cfg.get("fx_cmds")
                if isinstance(raw_cmds, list) and len(raw_cmds) > 0:
                    for cidx, cmd_row in enumerate(raw_cmds):
                        if not isinstance(cmd_row, dict):
                            continue
                        row_cmd = str(cmd_row.get("cmd") if cmd_row.get("cmd") is not None else "").strip()
                        if not row_cmd and len(raw_cmds) == 1:
                            row_cmd = "G\\r\\n"
                        if not row_cmd:
                            continue
                        row_fmt_raw = str(cmd_row.get("fmt") or "ASCII").strip().upper()
                        row_fmt = "Hex" if row_fmt_raw == "HEX" else "ASCII"
                        if row_fmt == "Hex" and cur_char_mode == "ASCII":
                            cur_char_mode = "Hex"
                            fx_steps.append(_step(
                                send=f':AddAttribute,"{fx_alias}","CharMode","Hex"', reply="0",
                                exec_mode="1", description=f"Fixture#-#Set {fx_alias} CharMode Hex", test_id="OTFX082"
                            ))
                        elif row_fmt == "ASCII" and cur_char_mode == "Hex" and char_mode_raw != "hex":
                            cur_char_mode = "ASCII"
                            fx_steps.append(_step(
                                send=f':AddAttribute,"{fx_alias}","CharMode","ASCII"', reply="0",
                                exec_mode="1", description=f"Fixture#-#Set {fx_alias} CharMode ASCII", test_id="OTFX082"
                            ))
                        send_cmd = row_cmd if "@" in row_cmd else f"{fx_alias}@{row_cmd}"
                        row_rep = str(cmd_row.get("reply") if cmd_row.get("reply") is not None else "").strip()
                        fx_steps.append(_step(
                            send=send_cmd, reply=row_rep, exec_mode="1",
                            description=f"Fixture#-#Command #{cidx + 1}", test_id="OTFX157"
                        ))
                        row_del_s = str(cmd_row.get("delay_ms") if cmd_row.get("delay_ms") is not None else "").strip()
                        try:
                            row_del_n = int(float(row_del_s)) if row_del_s else 0
                        except ValueError:
                            row_del_n = 0
                        if row_del_n > 0:
                            fx_steps.append(_step(
                                send=f':Delay,"{row_del_n}"', reply="0", exec_mode="1",
                                description="PC#-#Wait Fixture Stable"
                            ))
                else:
                    raw_cmd = cfg.get("fx_cmd")
                    fx_cmd = "G\\r\\n" if raw_cmd is None else (str(raw_cmd).strip() or "G\\r\\n")
                    send_cmd = fx_cmd if "@" in fx_cmd else f"{fx_alias}@{fx_cmd}"
                    fx_reply = str(cfg.get("fx_reply") if cfg.get("fx_reply") is not None else "").strip()
                    fx_steps.append(_step(
                        send=send_cmd, reply=fx_reply, exec_mode="1",
                        description="Fixture#-#Close Pneumatic Clamp", test_id="OTFX157"
                    ))
                    fx_steps.append(_step(
                        send=f':Delay,"{delay_ms}"', reply="0", exec_mode="1",
                        description="PC#-#Wait DUT Power Stable"
                    ))

                if fx_steps:
                    fx_steps[0]["Phase"] = ph
                    fx_steps[0]["Title"] = f"0,{fx_title},3"
                    steps.extend(fx_steps)

                if bool(cfg.get("auto_release", False)):
                    rel_cmd = str(cfg.get("auto_release_cmd") or "F\\r\\n").strip() or "F\\r\\n"
                    rel_rep = str(cfg.get("auto_release_reply") if cfg.get("auto_release_reply") is not None else "").strip()
                    rel_send = rel_cmd if "@" in rel_cmd else f"{fx_alias}@{rel_cmd}"
                    fixture_releases.append({"alias": fx_alias, "send": rel_send, "reply": rel_rep})

        elif kind == "comm_cmd":
            proto = str(cfg.get("protocol") or "uart").strip().lower()
            title_lbl = str(cfg.get("title") or "Comm Command Test").strip() or "Comm Command Test"
            cmd = str(cfg.get("command") or "cat /etc/version").strip() or "cat /etc/version"
            endp = str(cfg.get("end_prompt") if cfg.get("end_prompt") is not None else ("#" if proto in ("uart", "ssh", "telnet") else ">")).strip()
            wait_ms = str(cfg.get("waiting") or "5000").strip() or "5000"
            retry = str(cfg.get("retry") or "3").strip() or "3"
            extract_mode = str(cfg.get("extract_mode") or "reply_only").strip().lower()
            reply_kw = str(cfg.get("reply_keyword") if cfg.get("reply_keyword") is not None else "PASS").strip()
            reply_mode = str(cfg.get("reply_mode") or "contains").strip().lower()
            prompt_col = str(cfg.get("prompt") or "").strip()
            baud_rate = str(cfg.get("baud_rate") or "115200").strip() or "115200"
            char_mode = str(cfg.get("char_mode") or "").strip()
            skip_connect = bool(cfg.get("skip_connect", False))
            skip_prompt_check = bool(cfg.get("skip_prompt_check", False))
            append_nl = cfg.get("append_newline")
            if append_nl is None:
                append_nl = (char_mode.lower() != "hex")
            else:
                append_nl = bool(append_nl)
            nl_suffix = "\\r\\n" if append_nl else ""
            var_name = _safe_var(cfg.get("var_name") or "gCmdOut", "gCmdOut")
            val_type = str(cfg.get("val_type") or "%s").strip()
            if val_type not in ("%s", "%f", "%d", "%x"):
                val_type = "%s"
            expect_min = str(cfg.get("expect_min") if cfg.get("expect_min") is not None else "").strip()
            expect_max = str(cfg.get("expect_max") if cfg.get("expect_max") is not None else "").strip()
            use_ini = bool(cfg.get("use_ini_var", False))

            ph = _alloc_phase()
            t_str = f"0,{title_lbl},{retry}" if retry and retry != "0" else f"0,{title_lbl}"

            connect_step = None
            prompt_step = None
            char_mode_step = None
            close_step = None

            # Determine connection alias & prefix
            if proto == "uart":
                raw_alias = str(cfg.get("alias") or "UART").strip()
                alias = _safe_var(raw_alias, "UART") if raw_alias else "UART"
                port_val = str(cfg.get("port") or g_set.get("DUT_UR1") or "COM4").strip()
                if alias == "UART":
                    ur_key = str(cfg.get("port_ini_key") or "DUT_UR").strip() or "DUT_UR"
                    g_set[f"{ur_key}1"] = port_val
                    want_ow = bool(cfg.get("port_ini_key") or (baud_rate != "115200"))
                    _ensure_dut_connection(
                        ws, "UART", lambda sl, uk=ur_key, br=baud_rate: f'"Uart","UART","*$({uk}{sl}),{br},8,One,None,None,10000,5000"',
                        overwrite=want_ow,
                    )
                else:
                    ini_ur_key = f"{alias}_UR"
                    g_set[f"{ini_ur_key}1"] = port_val
                    _ensure_dut_connection(
                        ws, alias, lambda sl, a=alias, k=ini_ur_key, br=baud_rate: f'"Uart","{a}","*$({k}{sl}),{br},8,One,None,None,10000,5000"'
                    )
                if not skip_connect:
                    connect_step = _step(phase=ph, title=t_str, send=f':Connect,"{alias}"', reply="0",
                                         exec_mode="1", description=f"PC#-#Connect {alias} Port", test_id="OTFX082")
                    if char_mode:
                        char_mode_step = _step(send=f':AddAttribute,"{alias}","CharMode","{char_mode}"', reply="0",
                                               exec_mode="1", description=f"PC#-#Set {alias} CharMode {char_mode}", test_id="OTFX082")
                    elif not skip_prompt_check:
                        prompt_step = _step(send=f"{alias}@\\r\\n", reply=f"@{endp}" if endp else "@#", end_prompt=endp or "#",
                                            waiting="5000", exec_mode="1", description=f"DUT#-#Check {alias} Prompt", test_id="OTFX079")
                send_str = f"{alias}@{cmd}{nl_suffix}"
                if bool(cfg.get("close_after", False)):
                    close_step = _step(send=f':Disconnect,"{alias}"', reply="0", exec_mode="3",
                                       description=f"PC#-#Disconnect {alias}", test_id="OTFX082")
            elif proto == "ssh":
                alias = "SSH1"
                ssh_user = str(cfg.get("ssh_user") or "root").strip() or "root"
                ssh_pass = str(cfg.get("ssh_pass") or "").strip()
                if cfg.get("dut_ip"):
                    g_set["DUTIP_1"] = str(cfg["dut_ip"]).strip()
                _ensure_dut_connection(
                    ws, "SSH1", lambda sl: f'"SSH","SSH1","*$(PCIP_{sl}),*$(DUTIP_{sl}),22,{ssh_user},{ssh_pass},5000,1000"'
                )
                if not skip_connect:
                    connect_step = _step(phase=ph, title=t_str, send=':Connect,"SSH1"', reply="0",
                                         exec_mode="1", description="PC#-#Connect SSH Console", test_id="OTFX082")
                ssh_nl = "\\n" if cfg.get("append_newline") is None else nl_suffix
                send_str = f"SSH1@{cmd}{ssh_nl}"
                if not bool(cfg.get("keep_open", False)):
                    close_step = _step(send=':Disconnect,"SSH1"', reply="0", exec_mode="3",
                                       description="PC#-#Disconnect SSH Console", test_id="OTFX082")
            elif proto == "telnet":
                alias = "TELNET1"
                t_user = str(cfg.get("ssh_user") or "root").strip() or "root"
                t_pass = str(cfg.get("ssh_pass") or "").strip()
                if cfg.get("dut_ip"):
                    g_set["DUTIP_1"] = str(cfg["dut_ip"]).strip()
                _ensure_dut_connection(
                    ws, "TELNET1", lambda sl: f'"Telnet","TELNET1","*$(PCIP_{sl}),*$(DUTIP_{sl}),23,{t_user},{t_pass},5000,1000"'
                )
                if not skip_connect:
                    connect_step = _step(phase=ph, title=t_str, send=':Connect,"TELNET1"', reply="0",
                                         exec_mode="1", description="PC#-#Connect Telnet Console", test_id="OTFX082")
                send_str = f"TELNET1@{cmd}{nl_suffix}"
                if not bool(cfg.get("keep_open", False)):
                    close_step = _step(send=':Disconnect,"TELNET1"', reply="0", exec_mode="3",
                                       description="PC#-#Disconnect Telnet Console", test_id="OTFX082")
            elif proto in ("util_cmd", "utility_cmd"):
                alias = "Utility.CMD"
                exe_p = str(cfg.get("cmd_exe") or cmd or "{0}\\SPT_repeater.exe").strip()
                exe_args = str(cfg.get("cmd_args") if cfg.get("cmd_args") is not None else "").strip()
                show_f = str(cfg.get("cmd_show") if cfg.get("cmd_show") is not None else "ON").strip()
                extra_f = str(cfg.get("cmd_extra") if cfg.get("cmd_extra") is not None else "").strip()
                _register_ini_tokens(exe_p, g_scr, "")
                _register_ini_tokens(exe_args, g_scr, "")
                if show_f or extra_f:
                    send_str = f':Utility.CMD,"{exe_p}","{exe_args}","{show_f or "ON"}","{wait_ms}","{extra_f or "0"}"'
                else:
                    send_str = f':Utility.CMD,"{exe_p}","{exe_args}"'
            else:
                # adb or cmd (Windows CmdConsole / MtCmd / STCmd / CmdConsole2)
                raw_app_alias = str(cfg.get("app_alias") or cfg.get("alias") or "CmdConsole").strip()
                alias = _safe_var(raw_app_alias, "CmdConsole") if raw_app_alias else "CmdConsole"
                cmd_conn = str(cfg.get("app_conn") or "C:\\Windows\\System32\\cmd.exe,0,5000,").strip()
                _register_ini_tokens(cmd_conn, g_set, "1")
                _ensure_dut_connection(
                    ws, alias, lambda _sl, a=alias, cc=cmd_conn: f'"APP","{a}","{cc}"',
                    overwrite=bool(cfg.get("app_conn")),
                )
                full_cmd = cmd
                if proto == "adb" and not cmd.lower().startswith("adb"):
                    full_cmd = f"adb {cmd}"
                if not skip_connect:
                    connect_step = _step(phase=ph, title=t_str, send=f':Connect,"{alias}"', reply="0",
                                         exec_mode="1", description=f"PC#-#Open Console ({alias})", test_id="B7PL025")
                send_str = f"{alias}@{full_cmd}{nl_suffix}"
                if not bool(cfg.get("keep_open", False)):
                    close_step = _step(send=f':Disconnect,"{alias}"', reply="0", exec_mode="3",
                                       description=f"PC#-#Close Console ({alias})", test_id="B7PL025")

            _register_ini_tokens(cmd, g_scr, "1")
            _register_ini_tokens(reply_kw, g_scr, "1")
            ref_expr = ""
            val_expr = ""
            multi_refs = [mr for mr in (cfg.get("multi_refs") or []) if isinstance(mr, dict) and str(mr.get("var_name") or "").strip()]
            if proto in ("util_cmd", "utility_cmd"):
                if reply_mode in ("exact", "raw"):
                    step_reply = str(cfg.get("raw_reply") if (reply_mode == "raw" and cfg.get("raw_reply") is not None) else reply_kw)
                elif extract_mode == "reply_only" and cfg.get("reply_keyword") and cfg.get("reply_keyword") != "PASS":
                    step_reply = f"@{reply_kw}"
                else:
                    step_reply = "0"
            elif reply_mode in ("exact", "raw"):
                step_reply = str(cfg.get("raw_reply") if (reply_mode == "raw" and cfg.get("raw_reply") is not None) else reply_kw)
            else:
                step_reply = f"@{reply_kw}" if (extract_mode == "reply_only" and reply_kw) else "@"
            if multi_refs:
                ref_lines = [_build_single_ref_line(mr) for mr in multi_refs]
                ref_expr = ";\n".join(ref_lines) + ";"
                if reply_mode not in ("exact", "raw") and reply_kw:
                    step_reply = f"@{reply_kw}"
            elif extract_mode != "reply_only":
                ref_expr = _build_single_ref_line(cfg)

                if expect_min != "" or expect_max != "":
                    if val_type == "%s":
                        exp_str = expect_min or expect_max
                        if use_ini and exp_str:
                            ini_k = f"{var_name}_SPEC"
                            g_scr[ini_k] = exp_str
                            exp_tok = f"*$({ini_k})"
                        else:
                            exp_tok = exp_str
                        val_expr = f"({var_name},%s,{exp_tok},{exp_tok})"
                    else:
                        lo_val = expect_min or "0"
                        hi_val = expect_max or lo_val
                        if use_ini:
                            g_scr[f"{var_name}_DL"] = lo_val
                            g_scr[f"{var_name}_UL"] = hi_val
                            lo_tok = f"*$({var_name}_DL)"
                            hi_tok = f"*$({var_name}_UL)"
                        else:
                            lo_tok, hi_tok = lo_val, hi_val
                        val_expr = f"({var_name},{val_type},{lo_tok},{hi_tok})"

            conn_action = str(cfg.get("conn_action") or "send").strip().lower()
            if conn_action == "connect_only":
                if connect_step:
                    steps.append(connect_step)
                if char_mode_step:
                    steps.append(char_mode_step)
            elif conn_action == "disconnect_only":
                steps.append(_step(
                    phase=ph, title=t_str, send=f':Disconnect,"{alias}"', reply="0",
                    exec_mode="3", description=f"PC#-#Disconnect {alias}", test_id="OTFX082",
                ))
            else:
                if connect_step:
                    steps.append(connect_step)
                if char_mode_step:
                    steps.append(char_mode_step)
                if prompt_step:
                    steps.append(prompt_step)
                steps.append(_step(
                    phase="" if connect_step else ph,
                    title="" if connect_step else t_str,
                    send=send_str,
                    reply=step_reply,
                    end_prompt=endp,
                    ref=ref_expr,
                    validation=val_expr,
                    prompt=prompt_col,
                    waiting=wait_ms,
                    exec_mode="1",
                    description=f"DUT#-#{title_lbl} ({alias})",
                    test_id="VSCH026" if val_expr else "OTFX054",
                ))
                if close_step:
                    steps.append(close_step)

        elif kind == "delay":
            ms = str(cfg.get("ms") or "1000").strip() or "1000"
            note = str(cfg.get("note") or f"Wait {ms} ms").strip()
            ph = _alloc_phase()
            steps.append(_step(
                phase=ph,
                title=f"0,Delay {ms}ms",
                send=f':Delay,"{ms}"',
                reply="0",
                exec_mode="0",
                description=f"PC#-#{note}",
                test_id="B7PL025",
            ))

        elif kind == "tbd_stub":
            raw_title = str(cfg.get("title") or "TBD - 待補測項").strip() or "TBD - 待補測項"
            note = str(cfg.get("note") or "待補測項佔位（尚未填入實機步驟）").strip()
            if req_role in ("", "-1"):
                tbd_ph = "-1"
            elif req_role == "0":
                tbd_ph = "0"
                has_phase0 = True
            elif req_role == "same":
                tbd_ph = ""
            else:
                tbd_ph = _alloc_phase()
            steps.append(_step(
                phase=tbd_ph,
                title=f"0,{raw_title}",
                send=':Delay,"10"',
                reply="0",
                exec_mode="0",
                description=f"PC#-#{note}",
                test_id="B7PL025",
            ))

        elif kind == "prompt_box":
            p_mode = str(cfg.get("prompt_mode") or "ok_only").strip().lower()
            msg = str(cfg.get("message") or "請確認測試狀態").strip()
            title_lbl = str(cfg.get("title") or "Operator Check").strip() or "Operator Check"
            ph = _alloc_phase()
            if p_mode == "input":
                var_in = _safe_var(cfg.get("var_name") or "ScanSub", "ScanSub")
                min_len = str(cfg.get("min_len") or "1").strip() or "1"
                max_len = str(cfg.get("max_len") or "32").strip() or "32"
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl},3",
                    send=':Delay,"10"',
                    reply="0",
                    ref=f"${var_in};",
                    validation=f"({var_in},%len,{min_len},{max_len});",
                    prompt=msg,
                    exec_mode="1",
                    description=f"OP#-#Input {var_in}",
                    test_id="CACK180",
                ))
            elif p_mode == "yes_no":
                yes_lbl = str(cfg.get("yes_label") or "Yes").strip() or "Yes"
                no_lbl = str(cfg.get("no_label") or "No").strip() or "No"
                no_policy = str(cfg.get("no_policy") or "fail").strip().lower()
                if no_policy == "branch":
                    steps.extend([
                        _step(phase=ph, title=f"0,{title_lbl}",
                              send=f':ShowConfirmBox,"{msg}","{yes_lbl};{no_lbl}"',
                              reply=yes_lbl, exec_mode="4:1,2",
                              description=f"OP#-#Confirm ({yes_lbl}/{no_lbl})", test_id="OTFX054"),
                        _step(send=':Delay,"50"', reply="0", exec_mode="4:3,3",
                              description=f"OP#-#Confirmed {yes_lbl} (PASS)", test_id="B7PL025"),
                        _step(send=':Delay,"0"', reply="1", exec_mode="0",
                              description=f"OP#-#Operator Clicked {no_lbl} (FAIL)", test_id="B7PL025"),
                        _step(send=':Delay,"50"', reply="0", exec_mode="0",
                              description="PC#-#Confirm Complete", test_id="B7PL025"),
                    ])
                else:
                    em = "1" if no_policy == "retry" else "0"
                    t_title = f"0,{title_lbl},3" if em == "1" else f"0,{title_lbl}"
                    steps.append(_step(
                        phase=ph,
                        title=t_title,
                        send=f':ShowConfirmBox,"{msg}","{yes_lbl};{no_lbl}"',
                        reply=yes_lbl,
                        exec_mode=em,
                        description=f"OP#-#Confirm ({yes_lbl}/{no_lbl})",
                        test_id="OTFX054",
                    ))
            elif p_mode == "image_wait":
                img_f = str(cfg.get("img_file") or "Loimage.gif").strip() or "Loimage.gif"
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl}",
                    send=f':ShowImageMessage,"{img_f}","0"',
                    reply="0",
                    exec_mode="1",
                    description=f"PC#-#Show Image ({img_f})",
                    test_id="B7PL025",
                ))
                if bool(cfg.get("pair_close", False)):
                    wait_ms = str(cfg.get("delay_ms") or "1500").strip() or "1500"
                    steps.append(_step(
                        send=f':Delay,"{wait_ms}"',
                        reply="0",
                        exec_mode="0",
                        description="PC#-#Wait Operator View",
                        test_id="B7PL025",
                    ))
                    steps.append(_step(
                        send=":CloseMessage",
                        reply="0",
                        exec_mode="3",
                        description="PC#-#Close Prompt / Image Message",
                        test_id="B7PL025",
                    ))
            elif p_mode == "close_msg":
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl}",
                    send=":CloseMessage",
                    reply="0",
                    exec_mode="3",
                    description="PC#-#Close Prompt / Image Message",
                    test_id="B7PL025",
                ))
            else:
                btn_lbl = str(cfg.get("ok_label") or "好(OK)").strip() or "好(OK)"
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl},3",
                    send=f':ShowConfirmBox,"{msg}","{btn_lbl}"',
                    reply=btn_lbl,
                    exec_mode="1",
                    description="OP#-#Operator Action Confirm",
                    test_id="OTFX054",
                ))

        elif kind == "acoustic_rst":
            ph = _alloc_phase()
            title_lbl = str(cfg.get("title") or "Acoustic SPL Test").strip() or "Acoustic SPL Test"
            ts_phase = str(cfg.get("ts_phase") or "RECMIC").strip() or "RECMIC"
            parse_tool = str(cfg.get("parse_tool") or "TrustSystem_Return_Tool.exe").strip() or "TrustSystem_Return_Tool.exe"
            ret_var = _safe_var(cfg.get("ret_var") or "TS_SPL", "TS_SPL")
            dl_v = str(cfg.get("dl") if cfg.get("dl") is not None else "50.0").strip() or "50.0"
            ul_v = str(cfg.get("ul") if cfg.get("ul") is not None else "105.0").strip() or "105.0"
            t_id = str(cfg.get("test_id") or "IOSP126").strip() or "IOSP126"
            g_scr["TS_Phase"] = ts_phase
            for inst_r in ws.get("instruments", []):
                if str(inst_r.get("Name", "")).strip() == "RST":
                    m_cur = [x.strip() for x in str(inst_r.get("Mount", "")).split(",") if x.strip()]
                    if station_name not in m_cur:
                        m_cur.append(station_name)
                        inst_r["Mount"] = ",".join(m_cur)
                    inst_r["Sub"] = "1"
            steps.extend([
                _step(phase=ph, title=f"0,{title_lbl},3", send=':ObtainSubDevice,"RST"', reply="0", exec_mode="1", description="PC#-#Obtain TrustSystem SubDevice RST", test_id="B7PL025"),
                _step(send=':Utility.DFile,"ReturnData.txt"', reply="0", exec_mode="1", description="PC#-#Clear ReturnData.txt", test_id="B7PL025"),
                _step(send=':sDev.Goto,"*$(TS_Phase),2000"', reply="0", exec_mode="1", description=f"Audio#-#Switch TrustSystem Phase ({title_lbl})", test_id="ADOT009"),
                _step(send=':sDev.TSCommand,"Start,5000"', reply="0", exec_mode="2:0", description=f"Audio#-#Start TrustSystem Analysis ({title_lbl})", test_id="ADOT009"),
                _step(send=':sDev.TSEnd,"10000"', reply="0", exec_mode="2:0", description="Audio#-#Wait TrustSystem Complete", test_id="ADOT009"),
                _step(send=':Utility.CMD,"{parse_tool}","ReturnData.txt","on"'.format(parse_tool=parse_tool), reply="", ref=f"${ret_var}", validation=f"({ret_var},%f,{dl_v},{ul_v})", waiting="5000", exec_mode="2:0", description=f"Audio#-#Parse {ret_var} ({dl_v}~{ul_v})", test_id=t_id),
                _step(send=":ReleaseSubDevice", reply="0", exec_mode="3", description="PC#-#Release TrustSystem SubDevice RST", test_id="B7PL025"),
            ])

        elif kind == "psu_ps2005":
            ph = _alloc_phase()
            title_lbl = str(cfg.get("title") or "PS2005 Power On").strip() or "PS2005 Power On"
            inst_nm = str(cfg.get("inst_name") or "PS2005-1").strip() or "PS2005-1"
            volt_v = str(cfg.get("voltage") if cfg.get("voltage") is not None else "5").strip() or "5"
            curr_a = str(cfg.get("current") if cfg.get("current") is not None else "4").strip() or "4"
            delay_ms = str(cfg.get("delay_ms") if cfg.get("delay_ms") is not None else "1000").strip() or "1000"
            gpib_addr = str(cfg.get("gpib_addr") or "GPIB0::4::INSTR").strip() or "GPIB0::4::INSTR"
            g_set["GPIB2005"] = gpib_addr
            found_psu = False
            for inst_r in ws.get("instruments", []):
                if str(inst_r.get("Name", "")).strip().upper() == inst_nm.upper():
                    m_cur = [x.strip() for x in str(inst_r.get("Mount", "")).split(",") if x.strip()]
                    if station_name not in m_cur:
                        m_cur.append(station_name)
                        inst_r["Mount"] = ",".join(m_cur)
                    inst_r["Sub"] = "1"
                    found_psu = True
            if not found_psu:
                ws.setdefault("instruments", []).append({
                    "Mount": station_name,
                    "Name": inst_nm,
                    "Sub": "1",
                    "ControlDLL": "PSS2005.dll",
                    "Settings": "GPIB,*$(GPIB2005)",
                    "Functions": "MCurr,MVolt,SCurr,SVolt,SON,OnOff,CLR",
                    "Version": "1.0.0.0",
                    "Desc": "PS2005 Programmable DC Power Supply",
                })
            steps.extend([
                _step(phase=ph, title=f"0,{title_lbl},3", send=f':ObtainSubDevice,"{inst_nm}"', reply="0", exec_mode="0", description=f"PC#-#Obtain {inst_nm}", test_id="B7PL025"),
                _step(send=f':sDev.SetON,"{volt_v}","{curr_a}"', reply="0", exec_mode="1", description=f"PSU#-#Power On ({volt_v}V/{curr_a}A)", test_id="BRPW134"),
                _step(send=f':Delay,"{delay_ms}"', reply="0", exec_mode="1", description="PC#-#Wait Power Stable", test_id="B7PL025"),
            ])
            if cfg.get("measure_curr"):
                c_var = _safe_var(cfg.get("curr_var") or "bootCurr", "bootCurr")
                c_dl = str(cfg.get("curr_dl") if cfg.get("curr_dl") is not None else "0.05").strip() or "0.05"
                c_ul = str(cfg.get("curr_ul") if cfg.get("curr_ul") is not None else "2.5").strip() or "2.5"
                steps.append(_step(
                    send=":sDev.MSCurr", reply="0", ref=f"${c_var}",
                    validation=f"({c_var},%f,{c_dl},{c_ul});", exec_mode="2:0",
                    description=f"PSU#-#Measure Boot Current ({c_dl}~{c_ul}A)", test_id="BRPW138",
                ))
            steps.append(_step(send=":ReleaseSubDevice", reply="0", exec_mode="3", description=f"PC#-#Release {inst_nm}", test_id="B7PL025"))

        elif kind == "telnet_login":
            ph = _alloc_phase()
            title_lbl = str(cfg.get("title") or "Telnet Login").strip() or "Telnet Login"
            conn_nm = _safe_var(cfg.get("conn_name") or "TCP1", "TCP1")
            pc_ip = str(cfg.get("pc_ip") or "192.168.11.3").strip() or "192.168.11.3"
            dut_ip = str(cfg.get("dut_ip") or "192.168.11.143").strip() or "192.168.11.143"
            port_s = str(cfg.get("port") or "23").strip() or "23"
            wait_ms = str(cfg.get("delay_ms") or "500").strip() or "500"
            login_prompt = str(cfg.get("login_prompt") or "@Ziris login:").strip() or "@Ziris login:"
            login_user = str(cfg.get("login_user") or "root").strip() or "root"
            shell_prompt = str(cfg.get("shell_prompt") or "@#").strip() or "@#"
            g_set["PCIP_1"] = pc_ip
            g_set["DUTIP_1"] = dut_ip
            _ensure_dut_connection(
                ws, conn_nm, lambda sl, cn=conn_nm, pt=port_s: f'"TCP","{cn}","*$(PCIP_{sl}),*$(DUTIP_{sl}),{pt},60000,10000"', overwrite=True
            )
            steps.extend([
                _step(phase=ph, title=f"0,{title_lbl},3", send=f':Connect,"{conn_nm}"', reply="0", exec_mode="2:0", description=f"DUT#-#Connect {conn_nm} Telnet", test_id="IOET17N"),
                _step(send=f':Delay,"{wait_ms}"', reply="0", exec_mode="0", description="PC#-#Wait telnetd Ready", test_id="B7PL025"),
                _step(send=f"{conn_nm}@\\r\\n", reply=login_prompt, exec_mode="2:1", description=f"DUT#-#Check {login_prompt}", test_id="IOET17N"),
                _step(send=f"{conn_nm}@{login_user}\\r\\n", reply=shell_prompt, exec_mode="2:1", description=f"DUT#-#Telnet Login {login_user}", test_id="IOET17N"),
            ])

        elif kind == "feasa_led":
            ph = _alloc_phase()
            title_lbl = str(cfg.get("title") or "Feasa LED Color").strip() or "Feasa LED Color"
            drv_mode = str(cfg.get("driver_mode") or "devuart").strip().lower()
            inst_nm = str(cfg.get("inst_name") or ("DevUart" if drv_mode == "devuart" else "FeasaLED")).strip()
            l_ch = str(cfg.get("channel") or "01").strip().zfill(2) if str(cfg.get("channel") or "").strip().isdigit() else (str(cfg.get("channel") or "01").strip() or "01")
            cap_lvl = str(cfg.get("capture_level") or "2").strip() or "2"
            wait_ms = str(cfg.get("wait_ms") or "1500").strip() or "1500"
            w_var = _safe_var(cfg.get("wave_var") or "LED_Wave", "LED_Wave")
            w_dl = str(cfg.get("wave_dl") if cfg.get("wave_dl") is not None else "515").strip() or "515"
            w_ul = str(cfg.get("wave_ul") if cfg.get("wave_ul") is not None else "545").strip() or "545"
            i_var = _safe_var(cfg.get("int_var") or "LED_Int", "LED_Int")
            i_dl = str(cfg.get("int_dl") if cfg.get("int_dl") is not None else "500").strip() or "500"
            i_ul = str(cfg.get("int_ul") if cfg.get("int_ul") is not None else "99999").strip() or "99999"
            g_set.setdefault("FEASA_COM", "COM17")
            found_f = False
            for inst_r in ws.get("instruments", []):
                if str(inst_r.get("Name", "")).strip().upper() == inst_nm.upper():
                    m_cur = [x.strip() for x in str(inst_r.get("Mount", "")).split(",") if x.strip()]
                    if station_name not in m_cur:
                        m_cur.append(station_name)
                        inst_r["Mount"] = ",".join(m_cur)
                    inst_r["Sub"] = "1"
                    found_f = True
            if not found_f:
                ws.setdefault("instruments", []).append({
                    "Mount": station_name,
                    "Name": inst_nm,
                    "Sub": "1" if drv_mode == "devuart" else "0",
                    "ControlDLL": "DevUart.dll" if drv_mode == "devuart" else "LED_analyser.dll",
                    "Settings": "*$(FEASA_COM),57600,8,One,None,None,2000,2000" if drv_mode == "devuart" else "*$(FEASA_COM),03",
                    "Functions": "DevUart" if drv_mode == "devuart" else "LED_Test",
                    "Version": "1.0.0.0",
                    "Desc": "Feasa LED Analyser",
                })
            if drv_mode == "devuart":
                steps.extend([
                    _step(phase=ph, title=f"0,{title_lbl},3", send=f':ObtainSubDevice,"{inst_nm}"', reply="0", exec_mode="0", description=f"PC#-#Obtain {inst_nm}", test_id="B7PL025"),
                    _step(send=f':sDev.Send,"capture{cap_lvl},1"', reply="@OK", exec_mode="1", description="LED#-#Feasa Capture", test_id="IOLE015"),
                    _step(send=f':Delay,"{wait_ms}"', reply="0", exec_mode="0", description="PC#-#Wait Capture Stable", test_id="B7PL025"),
                    _step(send=f':sDev.Send,"getwavelength{l_ch},1"', reply="@", ref=f"${w_var}", validation=f"({w_var},%f,{w_dl},{w_ul});", exec_mode="2:0", description=f"LED#-#Ch{l_ch} Wavelength ({w_dl}~{w_ul}nm)", test_id="IOLE015"),
                    _step(send=f':sDev.Send,"getintensity{l_ch},1"', reply="@", ref=f"${i_var}", validation=f"({i_var},%d,{i_dl},{i_ul});", exec_mode="2:0", description=f"LED#-#Ch{l_ch} Intensity ({i_dl}~{i_ul})", test_id="IOLE015"),
                    _step(send=":ReleaseSubDevice", reply="0", exec_mode="3", description=f"PC#-#Release {inst_nm}", test_id="B7PL025"),
                ])
            else:
                steps.extend([
                    _step(phase=ph, title=f"0,{title_lbl},3", inst="LED_Test", send=":ObtainDevice", reply="0", exec_mode="0", description=f"PC#-#Obtain {inst_nm}", test_id="B7PL025"),
                    _step(send=f':Dev.CaptureAndRead,"{l_ch}"', reply="0", ref=f"${w_var};\n${i_var}", validation=f"({w_var},%f,{w_dl},{w_ul});\n({i_var},%f,{i_dl},{i_ul});", exec_mode="2:0", description=f"LED#-#Ch{l_ch} ({w_dl}~{w_ul}nm)", test_id="IOLE015"),
                    _step(send=":ReleaseDevice", reply="0", exec_mode="3", description=f"PC#-#Release {inst_nm}", test_id="B7PL025"),
                ])

        elif kind == "var_check":
            var_nm = _safe_var(cfg.get("var_name") or "gVal", "gVal")
            chk_mode = str(cfg.get("check_mode") or "limit").strip().lower()
            title_lbl = str(cfg.get("title") or f"Check {var_nm}").strip()
            use_ini = bool(cfg.get("use_ini_var", False))
            ph = _alloc_phase()
            if chk_mode == "validation":
                dl = str(cfg.get("dl") if cfg.get("dl") is not None else "0").strip()
                ul = str(cfg.get("ul") if cfg.get("ul") is not None else "100").strip()
                vtype = str(cfg.get("val_type") or "%f").strip()
                if vtype not in ("%f", "%d", "%s", "%SELF"):
                    vtype = "%f"
                if cfg.get("skip_validation") or (dl == "" and ul == "" and vtype != "%SELF"):
                    val_out = ""
                elif vtype == "%s":
                    exp_s = str(cfg.get("expect_str") or dl or "1").strip()
                    val_out = f"({var_nm},%s,{exp_s},{exp_s});"
                else:
                    if use_ini:
                        g_scr[f"{var_nm}_DL"] = dl
                        g_scr[f"{var_nm}_UL"] = ul
                        dl_tok = f"*$({var_nm}_DL)"
                        ul_tok = f"*$({var_nm}_UL)"
                    else:
                        _register_ini_tokens(dl, g_scr, "0")
                        _register_ini_tokens(ul, g_scr, "0")
                        dl_tok, ul_tok = dl, ul
                    val_out = f"({var_nm},{vtype},{dl_tok},{ul_tok});"
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl}",
                    send=str(cfg.get("send") or ':Delay,"0"').strip() or ':Delay,"0"',
                    reply=str(cfg.get("reply") if cfg.get("reply") is not None else "0").strip(),
                    ref=str(cfg.get("ref_expr") or "").strip(),
                    validation=val_out,
                    waiting=str(cfg.get("waiting") or "").strip(),
                    exec_mode="0",
                    description=f"PC#-#Validate {var_nm}",
                    test_id="CACK182",
                ))
            elif chk_mode == "string":
                expect_s = str(cfg.get("expect_str") if cfg.get("expect_str") is not None else "PASS").strip()
                exact_m = bool(cfg.get("exact_match", False))
                if use_ini:
                    ini_k = f"{var_nm}_EXPECT"
                    g_scr[ini_k] = expect_s
                    tok = f"*$({ini_k})"
                else:
                    _register_ini_tokens(expect_s, g_scr, "0")
                    tok = expect_s
                send_v = str(cfg.get("send_expr") or f"${var_nm}").strip()
                rep_val = tok if (exact_m or str(tok).startswith("@")) else f"@{tok}"
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl}",
                    send=f':GetVal,"{send_v}"',
                    reply=rep_val,
                    waiting=str(cfg.get("waiting") or "").strip(),
                    exec_mode="0",
                    description=f"PC#-#Compare {var_nm} == {expect_s}",
                    test_id="CACK182",
                ))
            else:
                dl = str(cfg.get("dl") if cfg.get("dl") is not None else "0").strip() or "0"
                ul = str(cfg.get("ul") if cfg.get("ul") is not None else "100").strip() or "100"
                vtype = str(cfg.get("val_type") or "%f").strip()
                if vtype not in ("%f", "%d"):
                    vtype = "%f"
                if use_ini:
                    g_scr[f"{var_nm}_DL"] = dl
                    g_scr[f"{var_nm}_UL"] = ul
                    dl_tok = f"*$({var_nm}_DL)"
                    ul_tok = f"*$({var_nm}_UL)"
                else:
                    dl_tok, ul_tok = dl, ul
                steps.append(_step(
                    phase=ph,
                    title=f"0,{title_lbl}",
                    send=f':CheckLimit,"*({var_nm})","{dl_tok}","{ul_tok}","{vtype}"',
                    reply="0",
                    exec_mode="0",
                    description=f"PC#-#Check {var_nm} ({dl}~{ul})",
                    test_id="CACK182",
                ))

        elif kind == "math_opr":
            opr_mode = str(cfg.get("opr_mode") or "set_opr_val").strip().lower()
            title_lbl = str(cfg.get("title") or "Math / Variable Operation").strip() or "Math / Variable Operation"
            var_nm = _safe_var(cfg.get("var_name") or "gCalc", "gCalc")
            val_expr = ""
            if cfg.get("validation_enabled"):
                v_var = _safe_var(cfg.get("val_var") or var_nm, var_nm)
                vtype = str(cfg.get("val_type") or "%f").strip()
                if vtype not in ("%f", "%d", "%s", "%SELF"):
                    vtype = "%f"
                dl = str(cfg.get("dl") if cfg.get("dl") is not None else "0").strip()
                ul = str(cfg.get("ul") if cfg.get("ul") is not None else dl).strip()
                if bool(cfg.get("use_ini_var", False)) and vtype in ("%f", "%d"):
                    g_scr[f"{v_var}_DL"] = dl
                    g_scr[f"{v_var}_UL"] = ul
                    dl, ul = f"*$({v_var}_DL)", f"*$({v_var}_UL)"
                else:
                    _register_ini_tokens(dl, g_scr, "0")
                    _register_ini_tokens(ul, g_scr, "0")
                val_expr = f"({v_var},{vtype},{dl},{ul});"
            ph = _alloc_phase()
            if opr_mode == "conversion":
                conv_type = str(cfg.get("conv_mode") or "H2D").strip() or "H2D"
                src_expr = str(cfg.get("src_expr") or "*(rawHex)").strip() or "*(rawHex)"
                _register_ini_tokens(src_expr, g_scr, "0")
                steps.append(_step(
                    phase=ph, title=f"0,{title_lbl}",
                    send=f':Utility.ConVersion,"{conv_type}","{src_expr}"',
                    reply="0", ref=f"${var_nm};", validation=val_expr,
                    exec_mode="0", description=f"PC#-#Convert {conv_type} -> {var_nm}", test_id="B7PL025",
                ))
            elif opr_mode == "set_cdti_val":
                lhs = str(cfg.get("var1") or f"*({var_nm})").strip()
                op = str(cfg.get("op") or ">").strip() or ">"
                rhs = str(cfg.get("var2") or "0").strip()
                tval = str(cfg.get("true_val") if cfg.get("true_val") is not None else "1").strip()
                _register_ini_tokens(lhs, g_scr, "0")
                _register_ini_tokens(rhs, g_scr, "0")
                steps.append(_step(
                    phase=ph, title=f"0,{title_lbl}",
                    send=f':SetCdtiVal,"{lhs}","{op}","{rhs}","{var_nm}","{tval}"',
                    reply=str(cfg.get("reply") if cfg.get("reply") is not None else "").strip(),
                    validation=val_expr, exec_mode="0",
                    description=f"PC#-#Condition {var_nm} = ({lhs} {op} {rhs} ? {tval})", test_id="B7PL025",
                ))
            elif opr_mode == "math":
                v1 = str(cfg.get("var1") or f"*({var_nm})").strip()
                op = str(cfg.get("op") or "+").strip() or "+"
                v2 = str(cfg.get("var2") or "1").strip()
                _register_ini_tokens(v1, g_scr, "0")
                _register_ini_tokens(v2, g_scr, "0")
                steps.append(_step(
                    phase=ph, title=f"0,{title_lbl}",
                    send=f':Utility.MATH,"{v1}","{op}","{v2}"',
                    reply="0", ref=f"${var_nm};", validation=val_expr,
                    exec_mode="0", description=f"PC#-#MATH {v1} {op} {v2} -> {var_nm}", test_id="B7PL025",
                ))
            elif opr_mode == "hex_signed_16":
                src_hex = str(cfg.get("src_expr") or "*(ch1pek)").strip() or "*(ch1pek)"
                first_v = _safe_var(cfg.get("sign_var") or "ch1First", "ch1First")
                dec_v = _safe_var(cfg.get("dec_var") or "ch1p", "ch1p")
                scale_div = str(cfg.get("scale_div") or "1000").strip() or "1000"
                sub_offset = str(cfg.get("neg_offset") or "65.536").strip() or "65.536"
                var_target = f"${var_nm}" if cfg.get("prefix_dollar") else var_nm
                steps.extend([
                    _step(phase=ph, title=f"0,{title_lbl}", send=f':Utility.ConVersion,"H2D","{src_hex}"', reply="0", ref=dec_v, exec_mode="2:0", description="PC#-#Convert 16-bit Hex to Dec", test_id="B7PL025"),
                    _step(send=f':GetVal,"*({first_v})"', reply="", validation=f"({first_v},%s,E,E);", exec_mode="4:3,2", description="PC#-#Check High Nibble E (Neg)", test_id="CACK182"),
                    _step(send=f':GetVal,"*({first_v})"', reply="", validation=f"({first_v},%s,F,F);", exec_mode="4:3,4", description="PC#-#Check High Nibble F (Neg)", test_id="CACK182"),
                    _step(send=f':SetOprVal,"{var_target}","*({dec_v}) / {scale_div} - {sub_offset}"', reply="0", exec_mode="4:5,5", description=f"PC#-#Signed Neg Value -> {var_target}", test_id="B7PL025"),
                    _step(send=f':SetOprVal,"{var_target}","*({dec_v}) / {scale_div}"', reply="0", exec_mode="0", description=f"PC#-#Signed Pos Value -> {var_target}", test_id="B7PL025"),
                    _step(send=':Delay,"0"', reply="0", validation=val_expr, exec_mode="0", description="PC#-#Signed 16-bit Hex Converge", test_id="B7PL025"),
                ])
            else:
                expr = str(cfg.get("expr") or "*(A)-*(B)").strip() or "0"
                _register_ini_tokens(expr, g_scr, "0")
                var_target = f"${var_nm}" if cfg.get("prefix_dollar") else var_nm
                steps.append(_step(
                    phase=ph, title=f"0,{title_lbl}",
                    send=f':SetOprVal,"{var_target}","{expr}"',
                    reply="0", validation=val_expr,
                    exec_mode="0", description=f"PC#-#SetOprVal {var_target} = {expr}", test_id="B7PL025",
                ))

        elif kind == "inst":
            # Defer insertion so phase order matches sequence via a placeholder marker
            marker_ph = _alloc_phase()
            placeholder_id = f"__INST_SLOT_{len(deferred_inst_blocks)}__"
            steps.append(_step(
                phase=marker_ph,
                title=placeholder_id,
                send=':Delay,"0"',
                reply="0",
                exec_mode="0",
            ))
            deferred_inst_blocks.append((placeholder_id, marker_ph, cfg))

        elif kind == "multi_sku":
            if isinstance(cfg.get("sku_wizard"), dict) and cfg["sku_wizard"].get("enabled"):
                extracted_sku_cfg = cfg["sku_wizard"]

        elif kind == "sfis_rw":
            hmi_bundle = cfg.get("sfis_hmi_bundle")
            if isinstance(hmi_bundle, dict) and (hmi_bundle.get("items") or []):
                if _apply_sfis_hmi_bundle(hmi_bundle, cfg, is_route=False):
                    has_phase0 = True
            else:
                rw_mode = str(cfg.get("rw_mode") or "get_version").strip().lower()
                table_nm = str(cfg.get("table_name") or "ISN_BASEINFO").strip() or "ISN_BASEINFO"
                raw_fn = cfg.get("field_name")
                field_nm = "MAC1" if raw_fn is None else str(raw_fn).strip()
                if not field_nm and table_nm != "ASSIGN_SSN":
                    field_nm = "MAC1"
                out_var = _safe_var(cfg.get("var_name") or f"sf_{field_nm or table_nm}", "sfField")
                title_lbl = str(cfg.get("title") or f"SFIS {field_nm or table_nm}").strip()
                ph = _alloc_phase()
                ref_mode = str(cfg.get("ref_slice_mode") or "raw").strip().lower()
                if ref_mode == "split":
                    raw_sep = cfg.get("ref_split_sep") if cfg.get("ref_split_sep") is not None else ","
                    raw_sep = str(raw_sep).replace("\\,", ",")
                    s_sep = _escape_ref_arg(raw_sep)
                    s_idx = str(cfg.get("ref_split_idx") or "0").strip() or "0"
                    sf_ref = f'${out_var}:SplitString,"{s_sep}","{s_idx}";'
                elif ref_mode == "sub":
                    sb_s = str(cfg.get("ref_sub_start") or "0").strip() or "0"
                    sb_l = str(cfg.get("ref_sub_len") or "12").strip() or "12"
                    sf_ref = f'${out_var}:SubString,"{sb_s}","{sb_l}";'
                elif ref_mode == "within":
                    w_l = _escape_ref_arg(cfg.get("ref_left") or "")
                    w_r = _escape_ref_arg(cfg.get("ref_right") if cfg.get("ref_right") is not None else ";")
                    sf_ref = f'${out_var}:WithinString,"{w_l}","{w_r}","";'
                else:
                    sf_ref = f"${out_var};"

                if rw_mode == "save_link":
                    val_expr = str(cfg.get("save_value") or f"*({out_var})").strip()
                    steps.append(_step(
                        phase=ph,
                        title=f"0,{title_lbl}",
                        send=f':SfSaveLinkData,"{field_nm}","{val_expr}"',
                        reply="0",
                        waiting="2000",
                        exec_mode="8",
                        description=f"SFIS#-#SaveLinkData {field_nm}",
                        test_id="OTFX085",
                    ))
                elif rw_mode == "scan_label":
                    lbl_len = str(cfg.get("label_len") or "12").strip() or "12"
                    steps.append(_step(
                        phase=ph,
                        title=f"0,{title_lbl},3",
                        send=':Delay,"10"',
                        reply="0",
                        ref=sf_ref,
                        validation=f"({out_var},%len,{lbl_len},{lbl_len});",
                        prompt=f"請掃描 {field_nm} ({lbl_len} 碼)",
                        exec_mode="1",
                        description=f"OP#-#Scan {field_nm}",
                        test_id="CACK180",
                    ))
                elif rw_mode == "get_imac":
                    steps.append(_step(
                        phase=ph,
                        title=f"0,{title_lbl}",
                        send=':SfGetiMAC,"*(ISN)","1","1","2"',
                        reply="",
                        ref=sf_ref,
                        validation=f"({out_var},%len,12,12);",
                        waiting="2000",
                        exec_mode="8",
                        description="SFIS#-#Get iMAC",
                        test_id="OTFX085",
                    ))
                else:
                    col_idx = str(cfg.get("ref_col_idx") or "2").strip() or "2"
                    chk_d2 = str(cfg.get("chk_data2") or "").strip()
                    steps.append(_step(
                        phase=ph,
                        title=f"0,{title_lbl}",
                        send=f':SfGetVersion,"*(ISN)","{table_nm}","{col_idx}","{field_nm}","{chk_d2}"',
                        reply="",
                        ref=sf_ref,
                        validation=f"({out_var},%len,1,64);",
                        waiting="2000",
                        exec_mode="8",
                        description=f"SFIS#-#GetVersion ({table_nm} {field_nm or '*'})",
                        test_id="OTFX085",
                    ))

        elif kind == "sfis_upload":
            title_lbl = str(cfg.get("title") or "Update SFIS").strip() or "Update SFIS"
            upload_items = cfg.get("items")
            if not isinstance(upload_items, list) or not upload_items:
                upload_items = [{"field": str(cfg.get("field_name") or "SN1"), "var_name": str(cfg.get("var_name") or "gCmdOut")}]
            ph = _alloc_phase()
            for u_idx, u_it in enumerate(upload_items):
                if not isinstance(u_it, dict):
                    continue
                u_field = str(u_it.get("field") or "SN1").strip() or "SN1"
                raw_var = str(u_it.get("var_name") or "gCmdOut").strip()
                if raw_var.startswith("*(") or raw_var.startswith("*$("):
                    u_expr = raw_var
                else:
                    clean_v = _safe_var(raw_var.lstrip("$"), "gCmdOut")
                    u_expr = f"*({clean_v})"
                steps.append(_step(
                    phase=ph if u_idx == 0 else "",
                    title=f"0,{title_lbl}" if u_idx == 0 else "",
                    send=f':SfSaveLinkData,"{u_field}","{u_expr}"',
                    reply="0",
                    waiting="2000",
                    exec_mode="8",
                    description=f"SFIS#-#SaveLinkData {u_field}",
                    test_id="OTFX063",
                ))

        elif kind == "python":
            _ensure_dut_connection(
                ws, "CmdConsole", lambda _sl: '"APP","CmdConsole","C:\\Windows\\System32\\cmd.exe,0,5000,"'
            )
            local_wiz = dict(wizard_config or {})
            local_wiz["python_config"] = {
                "python_path": cfg.get("python_path") or "D:\\PythonScript",
                "script_name": cfg.get("script_name") or "my_test.py",
                "result_prefix": cfg.get("result_prefix") or "RESULT=",
                "min_val": cfg.get("min_val") if cfg.get("min_val") is not None else "0.0",
                "max_val": cfg.get("max_val") if cfg.get("max_val") is not None else "100.0",
            }
            custom = build_wizard_block_steps_fn("BLK_PYTHON_SCRIPT_CALL", blk_map.get("BLK_PYTHON_SCRIPT_CALL"), local_wiz, ws)
            if custom:
                custom[0]["Phase"] = _alloc_phase()
                steps.extend(custom)

        elif kind == "ping":
            dip = str(cfg.get("dut_ip") or g_set.get("DUTIP_1") or "192.168.11.143").strip()
            pip = str(cfg.get("pc_ip") or g_set.get("PCIP_1") or "192.168.11.3").strip()
            tmo = str(cfg.get("timeout_ms") or "5000").strip() or "5000"
            g_set["DUTIP_1"] = dip
            g_set["PCIP_1"] = pip
            g_scr["DUTIP_1"] = dip
            g_scr["PCIP_1"] = pip
            ph = _alloc_phase()
            steps.append(_step(
                phase=ph,
                title="0,LAN Ping Test,5",
                send=f':Utility.Ping,"{dip}","{tmo}","{pip}"',
                reply="0",
                ref="$PingRes_1",
                exec_mode="1",
                description=f"PC#-#Ping {dip}",
                test_id="IOPI113",
            ))

        elif kind == "ext_file":
            fmode = str(cfg.get("file_mode") or "rini").strip().lower()
            fpath = str(cfg.get("file_path") or ".\\System\\config.ini").strip()
            out_v = _safe_var(cfg.get("var_name") or "gExtVal", "gExtVal")
            ph = _alloc_phase()
            if fmode == "rtxt":
                steps.append(_step(
                    phase=ph,
                    title=f"0,Read TXT ({out_v})",
                    send=f':Utility.Rtxt,"{fpath}","-1"',
                    reply="0",
                    ref=f"${out_v}",
                    exec_mode="1",
                    description="PC#-#Read External TXT",
                    test_id="IPPR005",
                ))
            else:
                batch_rows = [b for b in (cfg.get("rini_batch") or []) if isinstance(b, dict) and str(b.get("key") or "").strip()]
                if batch_rows:
                    b_title = str(cfg.get("title") or "Read INI Batch").strip() or "Read INI Batch"
                    for bi, br in enumerate(batch_rows):
                        b_sec = str(br.get("section") or cfg.get("section") or "Scripts").strip() or "Scripts"
                        b_key = str(br.get("key") or "").strip()
                        b_var = _safe_var(br.get("var_name") or b_key, "gExtVal")
                        steps.append(_step(
                            phase=ph if bi == 0 else "",
                            title=f"0,{b_title}" if bi == 0 else "",
                            send=f':Utility.Rini,"{fpath}","{b_sec}","{b_key}"',
                            reply="0",
                            ref=f"${b_var}",
                            exec_mode="1",
                            description=f"PC#-#Read INI [{b_sec}] {b_key}",
                            test_id="IPPR005",
                        ))
                else:
                    sec_nm = str(cfg.get("section") or "Scripts").strip() or "Scripts"
                    key_nm = str(cfg.get("key") or "TargetKey").strip() or "TargetKey"
                    steps.append(_step(
                        phase=ph,
                        title=f"0,Read INI ({key_nm})",
                        send=f':Utility.Rini,"{fpath}","{sec_nm}","{key_nm}"',
                        reply="0",
                        ref=f"${out_v}",
                        exec_mode="1",
                        description=f"PC#-#Read INI [{sec_nm}] {key_nm}",
                        test_id="IPPR005",
                    ))

        elif kind == "set_val":
            vname = _safe_var(cfg.get("var_name") or "gTag", "gTag")
            vexpr = str(cfg.get("value_expr") or "*(ISN)").strip()
            title_lbl = str(cfg.get("title") or f"Set {vname}").strip()
            steps.append(_step(
                phase=_alloc_phase(),
                title=f"0,{title_lbl}",
                send=f':SetVal,"${vname}","{vexpr}"',
                reply="0",
                exec_mode="0",
                description=f"PC#-#Set ${vname} = {vexpr}",
                test_id="OTFX054",
            ))

        elif kind == "add_attr":
            target_obj = str(cfg.get("target") or "UART").strip() or "UART"
            attr_k = str(cfg.get("attr_key") or "COM").strip() or "COM"
            attr_v = str(cfg.get("attr_val") or "*(comPort)").strip()
            title_lbl = str(cfg.get("title") or f"Bind {target_obj} {attr_k}").strip()
            steps.append(_step(
                phase=_alloc_phase(),
                title=f"0,{title_lbl}",
                send=f':AddAttribute,"{target_obj}","{attr_k}","{attr_v}"',
                reply="0",
                exec_mode="0",
                description=f"PC#-#AddAttribute {target_obj}.{attr_k}",
                test_id="OTFX15D",
            ))

        elif kind in ("usb_fw", "subdev_finalgo", "sfis_bypass", "stream_flash"):
            bid_map = {
                "usb_fw": "BLK_USB_FW_UPGRADE_COM",
                "subdev_finalgo": "BLK_SUBDEV_DEVUART_FINALGO",
                "sfis_bypass": "BLK_SFIS_ENABLED_BRANCH",
                "stream_flash": "BLK_FW_STREAM_PROMPT_FLASH",
            }
            if kind == "sfis_bypass":
                _ensure_dut_connection(
                    ws, "UART", lambda sl: f'"Uart","UART","*$(DUT_UR{sl}),115200,8,One,None,None,10000,5000"'
                )
            if kind == "subdev_finalgo" and bool(cfg.get("wrap_uart", False)):
                pre_len = len(steps)
                _append_standard_block_steps(bid_map[kind], blk_map, wizard_config, ws, steps, next_phase)
                sub_slice = steps[pre_len:]
                send_idx = next((si for si, sr in enumerate(sub_slice) if ":sdev.send" in str(sr.get("Send") or "").lower()), -1)
                if send_idx >= 0:
                    sub_slice.insert(send_idx + 1, _step(send=":sDev.CloseUart", reply="0", exec_mode="1", description="PC#-#Close Fixture SubUart", test_id="OTFX082"))
                    char_m = str(cfg.get("char_mode") or "Hex").strip() or "Hex"
                    sub_slice.insert(send_idx, _step(send=f':sDev.AddAttribute,"CharMode,{char_m}"', reply="0", exec_mode="1", description=f"PC#-#Set SubUart {char_m}", test_id="OTFX082"))
                    sub_slice.insert(send_idx, _step(send=":sDev.OpenUart", reply="0", exec_mode="1", description="PC#-#Open Fixture SubUart", test_id="OTFX082"))
                    steps[pre_len:] = sub_slice
            else:
                _append_standard_block_steps(bid_map[kind], blk_map, wizard_config, ws, steps, next_phase)

        elif kind == "dll_call":
            dmode = str(cfg.get("dll_mode") or "custom_dll").strip().lower()
            title_lbl = str(cfg.get("title") or "DLL / Utility Step").strip() or "DLL / Utility Step"
            ph = _alloc_phase()
            if dmode == "utility":
                uact = str(cfg.get("util_action") or "gen_dt").strip().lower()
                if uact == "get_com":
                    port_id = str(cfg.get("port_id") or "*$(PortID)").strip() or "*$(PortID)"
                    _register_ini_tokens(port_id, g_scr, "Port_#0001.Hub_#0001")
                    com_idx = str(cfg.get("com_idx") or "1").strip() or "1"
                    tgt_alias = _safe_var(cfg.get("target_alias") or "UART", "UART")
                    if tgt_alias != "UART":
                        _ensure_dut_connection(
                            ws, tgt_alias, lambda sl, a=tgt_alias: f'"Uart","{a}","*$({a}_UR{sl}),115200,8,One,None,None,10000,5000"'
                        )
                    steps.extend([
                        _step(phase=ph, title=f"0,{title_lbl}", send=f':Utility.GetCOM,"{port_id}","{com_idx}"', reply="0",
                              ref="$comPort", exec_mode="2:0", description="PC#-#Get Dynamic COM", test_id="NBOT043"),
                        _step(send=f':AddAttribute,"{tgt_alias}","COM","*(comPort)"', reply="0", waiting="500",
                              exec_mode="0", description=f"PC#-#Bind {tgt_alias} COM", test_id="NBOT043"),
                        _step(send=f':Parameter,"{tgt_alias}"', reply="*(comPort)", exec_mode="0",
                              description=f"PC#-#Verify {tgt_alias} Param", test_id="NBOT043"),
                        _step(send=f':Connect,"{tgt_alias}"', reply="0", waiting="500", exec_mode="2:1",
                              description=f"PC#-#Open {tgt_alias}", test_id="OTFX117"),
                    ])
                elif uact == "get_chain_com":
                    port_id = str(cfg.get("port_id") or "*$(PortID)").strip() or "*$(PortID)"
                    _register_ini_tokens(port_id, g_scr, "Port_#0001.Hub_#0001")
                    com_idx = str(cfg.get("com_idx") or "1").strip() or "1"
                    out_v = _safe_var(cfg.get("var_name") or "comPort", "comPort")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}",
                        send=f':Utility.GetChainCOM,"{port_id}","{com_idx}"',
                        reply="0", ref=f"${out_v}", exec_mode="0",
                        description="PC#-#Get Chain COM Port", test_id="NBOT043",
                    ))
                elif uact == "cfile":
                    src_p = str(cfg.get("src_path") or ".\\capture\\shot.bmp").strip()
                    dst_p = str(cfg.get("dst_path") or ".\\Record\\shot.bmp").strip()
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.CFile,"{src_p}","{dst_p}"',
                        reply="0", exec_mode="1", description=f"PC#-#Copy File ({title_lbl})", test_id="IOCD041",
                    ))
                elif uact == "fchksum":
                    fdir = str(cfg.get("file_dir") or ".\\API").strip()
                    fname = str(cfg.get("file_name") or "sample.ini").strip()
                    exp_md5 = str(cfg.get("expect_md5") or "*$(sampleMD5)").strip()
                    _register_ini_tokens(exp_md5, g_scr, "")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.fChkSum,"MD5","{fdir}","{fname}"',
                        reply="0", ref="$fMD5", validation=f"(fMD5,%s,{exp_md5},)", exec_mode="1",
                        description=f"PC#-#Check MD5 ({fname})", test_id="OTFX076",
                    ))
                elif uact == "show_img":
                    img_f = str(cfg.get("img_file") or "Loimage.gif").strip()
                    wait_ms = str(cfg.get("waiting") or "").strip()
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':ShowImageMessage,"{img_f}","0"',
                        reply="0", waiting=wait_ms, exec_mode="1",
                        description=f"PC#-#Show Image ({img_f})", test_id="B7PL025",
                    ))
                elif uact == "close_msg":
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=":CloseMessage",
                        reply="0", exec_mode="0", description="PC#-#Close Prompt / Image Message", test_id="B7PL025",
                    ))
                elif uact == "chk_len":
                    src_var = str(cfg.get("src_expr") or "*(rawData)").strip() or "*(rawData)"
                    exp_len = str(cfg.get("expect_len") if cfg.get("expect_len") is not None else "70").strip()
                    wait_ms = str(cfg.get("waiting") or "").strip()
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.ChkLEN,"{src_var}","{exp_len}"',
                        reply="0", waiting=wait_ms, exec_mode="0",
                        description=f"PC#-#Check String Length == {exp_len}", test_id="OTKS001",
                    ))
                elif uact == "sf_enabled":
                    out_v = _safe_var(cfg.get("var_name") or "gSFIS", "gSFIS")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=":SfEnabled",
                        reply="@", ref=out_v, exec_mode="0",
                        description="PC#-#Check SFIS Enabled Status", test_id="B7PL025",
                    ))
                elif uact == "cmd":
                    exe_p = str(cfg.get("cmd_exe") or "{0}\\SPT_repeater.exe").strip()
                    exe_args = str(cfg.get("cmd_args") or "").strip()
                    show_f = str(cfg.get("cmd_show") if cfg.get("cmd_show") is not None else "ON").strip()
                    wait_ms = str(cfg.get("waiting") or "10000").strip() or "10000"
                    extra_f = str(cfg.get("cmd_extra") if cfg.get("cmd_extra") is not None else "5").strip()
                    _register_ini_tokens(exe_p, g_scr, "")
                    _register_ini_tokens(exe_args, g_scr, "")
                    send_u = f':Utility.CMD,"{exe_p}","{exe_args}","{show_f or "ON"}","{wait_ms}","{extra_f or "0"}"' if (show_f or extra_f) else f':Utility.CMD,"{exe_p}","{exe_args}"'
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=send_u,
                        reply=str(cfg.get("reply") if cfg.get("reply") is not None else "0").strip(),
                        ref=str(cfg.get("ref") or "").strip(), waiting=wait_ms, exec_mode="1",
                        description=f"PC#-#Utility.CMD ({exe_p})", test_id="OTFX054",
                    ))
                elif uact == "kill_pro":
                    proc_nm = str(cfg.get("proc_name") or "adb.exe").strip() or "adb.exe"
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.KillPro,"{proc_nm}"',
                        reply="0", exec_mode="0", description=f"PC#-#Kill Process ({proc_nm})", test_id="B7PL025",
                    ))
                elif uact == "string_scan":
                    src_p = str(cfg.get("src_path") or ".\\log.txt").strip()
                    s_key = str(cfg.get("scan_key") or "PASS").strip()
                    out_v = _safe_var(cfg.get("var_name") or "sScanOut", "sScanOut")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.StringScan,"{src_p}","{s_key}"',
                        reply="0", ref=f"${out_v}", exec_mode="1", description=f"PC#-#StringScan ({s_key})", test_id="B7PL025",
                    ))
                elif uact == "wini":
                    ini_p = str(cfg.get("ini_file") or ".\\Config\\custom.ini").strip()
                    sec_n = str(cfg.get("ini_section") or "Settings").strip()
                    key_n = str(cfg.get("ini_key") or "Key1").strip()
                    val_n = str(cfg.get("ini_val") or "1").strip()
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.wIni,"{ini_p}","{sec_n}","{key_n}","{val_n}"',
                        reply="0", exec_mode="0", description=f"PC#-#Write INI {sec_n}/{key_n}", test_id="B7PL025",
                    ))
                elif uact == "conversion":
                    conv_mode = str(cfg.get("conv_mode") or "H2D").strip() or "H2D"
                    src_expr = str(cfg.get("src_expr") or "*(rawHex)").strip() or "*(rawHex)"
                    out_v = _safe_var(cfg.get("var_name") or "gDecVal", "gDecVal")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.ConVersion,"{conv_mode}","{src_expr}"',
                        reply="0", ref=f"${out_v}", validation=str(cfg.get("validation") or "").strip(),
                        exec_mode="0", description=f"PC#-#ConVersion {conv_mode} -> {out_v}", test_id="B7PL025",
                    ))
                elif uact == "set_opr_val":
                    out_v = _safe_var(cfg.get("var_name") or "gCalc", "gCalc")
                    expr = str(cfg.get("expr") or "*(A)-*(B)").strip() or "0"
                    _register_ini_tokens(expr, g_scr, "0")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':SetOprVal,"{out_v}","{expr}"',
                        reply="0", validation=str(cfg.get("validation") or "").strip(),
                        exec_mode="0", description=f"PC#-#SetOprVal {out_v}={expr}", test_id="B7PL025",
                    ))
                elif uact == "set_cdti_val":
                    lhs = str(cfg.get("var1") or "*(A)").strip()
                    op = str(cfg.get("op") or ">").strip()
                    rhs = str(cfg.get("var2") or "0").strip()
                    dst_v = _safe_var(cfg.get("var_name") or "gCond", "gCond")
                    tval = str(cfg.get("true_val") if cfg.get("true_val") is not None else "1").strip()
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':SetCdtiVal,"{lhs}","{op}","{rhs}","{dst_v}","{tval}"',
                        reply=str(cfg.get("reply") if cfg.get("reply") is not None else "").strip(),
                        validation=str(cfg.get("validation") or "").strip(),
                        exec_mode="0", description=f"PC#-#SetCdtiVal {dst_v}", test_id="B7PL025",
                    ))
                elif uact == "util_math":
                    v1 = str(cfg.get("var1") or "*(A)").strip()
                    op = str(cfg.get("op") or "+").strip()
                    v2 = str(cfg.get("var2") or "1").strip()
                    out_v = _safe_var(cfg.get("var_name") or "gMath", "gMath")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.MATH,"{v1}","{op}","{v2}"',
                        reply="0", ref=f"${out_v}", validation=str(cfg.get("validation") or "").strip(),
                        exec_mode="0", description=f"PC#-#MATH {v1} {op} {v2}", test_id="B7PL025",
                    ))
                elif uact == "get_yr":
                    out_v = _safe_var(cfg.get("var_name") or "currYR", "currYR")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=":GetYR",
                        reply="@", ref=f"${out_v}", exec_mode="0", description="PC#-#Get Year", test_id="B7PL025",
                    ))
                elif uact == "imei_chk":
                    m_imei = str(cfg.get("imei_mode") or "veyIMEI").strip() or "veyIMEI"
                    src_e = str(cfg.get("src_expr") or "*(gIMEI)").strip() or "*(gIMEI)"
                    out_v = _safe_var(cfg.get("var_name") or "gImeiOut", "gImeiOut")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.IMEIAPI,"{m_imei}","{src_e}"',
                        reply="0", ref=f"${out_v}" if m_imei == "gIMEI" else "", exec_mode="1",
                        description=f"DUT#-#IMEIAPI {m_imei}", test_id="OTFX054",
                    ))
                elif uact == "crc16":
                    chk_t = str(cfg.get("chk_type") or "CRC16MBHL").strip() or "CRC16MBHL"
                    src_e = str(cfg.get("src_expr") or "*(rawData)").strip() or "*(rawData)"
                    out_v = _safe_var(cfg.get("var_name") or "gCRC", "gCRC")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.sChkSum,"{chk_t}","{src_e}"',
                        reply="0", ref=f"${out_v}", exec_mode="0",
                        description=f"PC#-#String CheckSum {chk_t}", test_id="B7PL025",
                    ))
                elif uact == "two_float":
                    src_e = str(cfg.get("src_expr") or "*(rawVal)").strip() or "*(rawVal)"
                    dec_n = str(cfg.get("decimals") or "2").strip() or "2"
                    div_n = str(cfg.get("divisor") or "1").strip() or "1"
                    out_v = _safe_var(cfg.get("var_name") or "gFloat", "gFloat")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.2Float,"{src_e}","{dec_n}","{div_n}"',
                        reply="0", ref=f"${out_v}", exec_mode="0",
                        description=f"PC#-#Format Float ({dec_n} decimals)", test_id="B7PL025",
                    ))
                elif uact == "get_devid":
                    port_c = str(cfg.get("port_id") or "[1-1-4]").strip() or "[1-1-4]"
                    kw_c = str(cfg.get("child_kw") or "USB").strip() or "USB"
                    out_v = _safe_var(cfg.get("var_name") or "gDevID", "gDevID")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.GetDevID,"{port_c}","{kw_c}"',
                        reply="0", ref=f"${out_v}", exec_mode="0",
                        description=f"PC#-#Get Device ID ({kw_c})", test_id="B7PL025",
                    ))
                elif uact == "chk_dt":
                    proj_c = str(cfg.get("chk_proj") or "Olympus").strip() or "Olympus"
                    key_c = str(cfg.get("chk_key") or "M8_Path").strip() or "M8_Path"
                    dl_d = str(cfg.get("dl") if cfg.get("dl") is not None else "0").strip() or "0"
                    ul_d = str(cfg.get("ul") if cfg.get("ul") is not None else "2").strip() or "2"
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.ChkDT,"{proj_c}","{key_c}"',
                        reply="0", ref="DiffDay;\nDate;", validation=f"(DiffDay,%f,{dl_d},{ul_d});", exec_mode="1",
                        description=f"PC#-#Check PathLoss Date ({key_c})", test_id="B7PL025",
                    ))
                elif uact == "ex_file":
                    f_p = str(cfg.get("src_path") or ".\\System\\fw.hex").strip() or ".\\System\\fw.hex"
                    out_v = _safe_var(cfg.get("var_name") or "rMSG", "rMSG")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.ExFile,"{f_p}"',
                        reply="0", ref=out_v, exec_mode="1",
                        description=f"PC#-#Verify File Exists ({f_p})", test_id="IPPR005",
                    ))
                else:
                    # gen_dt default
                    dt_fmt = str(cfg.get("dt_fmt") or "yyyyMMddhhmmss").strip() or "yyyyMMddhhmmss"
                    out_v = _safe_var(cfg.get("var_name") or "sDATE1", "sDATE1")
                    steps.append(_step(
                        phase=ph, title=f"0,{title_lbl}", send=f':Utility.GenDT,"{dt_fmt}"',
                        reply="0", ref=f"${out_v}", exec_mode="0", description="PC#-#Get Current DTS", test_id="NBOT001",
                    ))
            elif dmode == "autlabs":
                al_act = str(cfg.get("al_action") or "active").strip().lower()
                g_scr.setdefault("AULAB", "1")
                g_set.setdefault("AL_Alias", "Tester1")
                g_scr.setdefault("PCT", "60000")
                _ensure_dut_connection(ws, "autLabs", lambda _sl: '"DLL:AutLabs.dll","autLabs","*$(AL_Alias),ON,ON"')
                if al_act == "init":
                    steps.extend([
                        _step(phase=ph, title=f"0,{title_lbl}", send=":SfEnabled", reply="@", ref="gSFIS", exec_mode="0", description="PC#-#Check SFIS status", test_id="B7PL025"),
                        _step(send=":GetYR", reply="@", ref="currYR", exec_mode="0", description="PC#-#GetYR", test_id="B7PL025"),
                        _step(send=':autLabs.Load,"*(gSFIS)","*(currYR)","0.9"', reply="0", ref="sRet", exec_mode="*$(AULAB)", description="PC#-#AutLabs Load", test_id="B7PL025"),
                        _step(send=':autLabs.UnitIn,"*(ISN)","1","*$(PCT)"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs UnitIn", test_id="B7PL025"),
                    ])
                elif al_act == "upload":
                    up_tag = str(cfg.get("upload_tag") or "Station Image").strip() or "Station Image"
                    up_path = str(cfg.get("src_path") or ".\\Record\\*(ISN).bmp").strip() or ".\\Record\\*(ISN).bmp"
                    steps.append(_step(phase=ph, title=f"0,{title_lbl}", send=f':autLabs.Upload,"*(ISN)","1","{up_tag}","{up_path}"', reply="0", exec_mode="*$(AULAB)", description=f"PC#-#AutLabs Upload {up_tag}", test_id="B7PL025"))
                elif al_act == "teardown":
                    steps.extend([
                        _step(phase=ph, title=f"0,{title_lbl}", send=':autLabs.Metric2,"*(ISN)","1","*(#cfName#)","*$(stringUpload)"', reply="0", waiting="20000", exec_mode="*$(AULAB)", description="PC#-#Update Metric Result", test_id="B7PL025"),
                        _step(send=":autLabs.Idle", reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Idle", test_id="B7PL025"),
                        _step(send=':autLabs.Log,"*(ISN)","1","","info","PASS"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Log", test_id="B7PL025"),
                        _step(send=':autLabs.UnitOut,"*(ISN)","1","PASS"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs UnitOut", test_id="B7PL025"),
                        _step(send=':autLabs.UnLoad,"*(#sfResult#)"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Unload", test_id="B7PL025"),
                    ])
                else:
                    al_lbl = str(cfg.get("al_label") or title_lbl or "Step").strip()
                    steps.append(_step(phase=ph, title=f"0,{title_lbl}", send=f':autLabs.Active,"*(ISN)","1","{al_lbl}"', reply="0", exec_mode="*$(AULAB)", description=f"PC#-#AL {al_lbl}", test_id="B7PL025"))
            elif dmode == "robot":
                rb_act = str(cfg.get("rb_action") or "init_query").strip().lower()
                g_scr.setdefault("FStatusTimeOut", "60000")
                _ensure_dut_connection(ws, "Robot", lambda sl: f'"DLL:RobotClient.dll","Robot","*$(RobotIP_1),192.168.127.100,20000,*$(SLOTNO_{sl}),10000,0,0"')
                g_set.setdefault("RobotIP_1", "192.168.127.106")
                for sl_n in range(1, max(1, len(ws.get("duts") or [])) + 1):
                    g_set.setdefault(f"SLOTNO_{sl_n}", f"{sl_n:02d}")
                if rb_act in ("unload_pass", "unload_fail"):
                    is_p = (rb_act == "unload_pass")
                    steps.extend([
                        _step(phase=ph, title=f"1,{title_lbl}", send=":Robot.TestPass" if is_p else ":Robot.TestFail", reply="0", exec_mode="3", description=f"Send {'Pass' if is_p else 'Fail'} to Robot Station", test_id="B7PL025"),
                        _step(send=':Robot.FOpenQuery,"*$(FStatusTimeOut)"', reply="0", ref="return", exec_mode="3", description="Wait for open fixture from robot", test_id="B7PL025"),
                        _step(send=':Robot.FOpenOK,"1"', reply="0", ref="return", exec_mode="0", description="Tell robot fixture open", test_id="B7PL025"),
                        _step(send=':Robot.FStatusQuery,"*$(FStatusTimeOut)"', reply="0", ref="return", exec_mode="0", description="Wait robot query fixture status", test_id="B7PL025"),
                        _step(send=':Robot.FStatus,"1"', reply="0", ref="return", exec_mode="0", description="Tell robot fixture open-dut in", test_id="B7PL025"),
                        _step(send=':Robot.Disconnect,"10000"', reply="0", ref="return", exec_mode="3", description="Disconnect to Robot Station", test_id="B7PL025"),
                    ])
                else:
                    steps.append(_step(phase=ph, title=f"0,{title_lbl}", send=':Robot.FStatusQuery,"*$(FStatusTimeOut)"', reply="0", ref="$FStatusreturn", exec_mode="0", description="Wait Robot Query Fixture Status", test_id="B7PL025"))
            elif dmode == "campega":
                cam_act = str(cfg.get("cam_action") or "SFR").strip()
                if cam_act == "smcc_cap":
                    _ensure_dut_connection(ws, "SMCC", lambda _sl: '"DLL:SMRCameraCapture.dll","SMCC","TEST"')
                    cap_fmt = str(cfg.get("cam_fmt") or "h264").strip() or "h264"
                    cap_name = str(cfg.get("src_path") or "*(ISN)_H264-*(sDATE1)").strip()
                    steps.append(_step(phase=ph, title=f"0,{title_lbl}", send=f':SMCC.SMRCAMCAP,"iCatch V37","{cap_name}","{cap_fmt}"', reply="@", ref="$h264Result", exec_mode="1", description="PC#-#Capture Image (SMCC)", test_id="IPIO01C"))
                else:
                    _ensure_dut_connection(ws, "CamPEGA", lambda _sl: '"DLL:dllCam.dll","CamPEGA",".\\API\\sample.ini"')
                    img_arg = str(cfg.get("src_path") or "*(ISN),1,1,.\\Record\\*(ISN).bmp").strip()
                    if cam_act == "VERSION":
                        g_scr.setdefault("DLLVersion", "1.0.0.0")
                        steps.append(_step(phase=ph, title=f"0,{title_lbl}", send=':CamPEGA.VERSION,"","null"', reply="0", ref="DLLVersion1", validation="(DLLVersion1,%s,*$(DLLVersion),)", exec_mode="1", description="APP#-#Check dllCam Version", test_id="B7PL025"))
                    else:
                        steps.append(_step(phase=ph, title=f"0,{title_lbl}", send=f':CamPEGA.{cam_act},"{img_arg}"', reply="0", ref="items", validation="(items,%SELF,,)" if cam_act != "Detect" else "", exec_mode="1", description=f"APP#-#CamPEGA {cam_act} Analysis", test_id="IPIO01C"))
            else:
                dll_file = str(cfg.get("dll_file") or "AutLabs.dll").strip() or "AutLabs.dll"
                dll_alias = _safe_var(cfg.get("dll_alias") or "autLabs", "autLabs")
                init_arg = str(cfg.get("init_arg") or "").strip()
                send_cmd = str(cfg.get("send_cmd") or f":{dll_alias}.Active,\"*(ISN)\",\"1\",\"Step\"").strip()
                reply_s = str(cfg.get("reply") if cfg.get("reply") is not None else "0").strip()
                ref_s = str(cfg.get("ref") or "").strip()
                val_s = str(cfg.get("validation") or "").strip()
                wait_s = str(cfg.get("waiting") or "").strip()
                _register_ini_tokens(init_arg, g_set, "1")
                _register_ini_tokens(send_cmd, g_scr, "1")
                _register_ini_tokens(reply_s, g_scr, "1")
                _ensure_dut_connection(
                    ws, dll_alias, lambda _sl, df=dll_file, da=dll_alias, ia=init_arg: f'"DLL:{df}","{da}","{ia}"'
                )
                steps.append(_step(
                    phase=ph, title=f"0,{title_lbl}", send=send_cmd, reply=reply_s,
                    ref=ref_s, validation=val_s, waiting=wait_s, exec_mode="1",
                    description=f"APP#-#{title_lbl}", test_id="IPIO01C" if "%SELF" in val_s else "B7PL025",
                ))

        elif kind == "group":
            children = [c for c in (cfg.get("children") or []) if isinstance(c, dict)]
            if children:
                tmp_ws = {
                    "project_name": ws.get("project_name"),
                    "duts": ws.setdefault("duts", []),
                    "instruments": ws.setdefault("instruments", []),
                    "switches": ws.setdefault("switches", []),
                    "marcos": ws.setdefault("marcos", {}),
                    "global_ini": ws.setdefault("global_ini", {}),
                    "system_ini": ws.setdefault("system_ini", {}),
                    "stations": {},
                }
                _, grp_sku = build_workspace_from_sequence(
                    tmp_ws, station_name, children, wizard_config, build_wizard_block_steps_fn, skip_teardown=True
                )
                if grp_sku and not extracted_sku_cfg:
                    extracted_sku_cfg = grp_sku
                raw_grp_steps = _dedup_group_steps(tmp_ws.get("stations", {}).get(station_name) or [])
                if raw_grp_steps:
                    g_role = str(cfg.get("phase_role") or "normal").strip()
                    same_phase = bool(cfg.get("same_phase", False))
                    g_title = str(cfg.get("title") or "Custom Group").strip() or "Custom Group"
                    g_t_mode = str(cfg.get("title_run_mode") if cfg.get("title_run_mode") is not None else "0").strip() or "0"
                    g_retry = str(cfg.get("retry") or "0").strip()
                    if g_t_mode != "none":
                        _register_ini_tokens(g_t_mode, g_scr, "0")
                        g_title_str = f"{g_t_mode},{g_title},{g_retry}" if g_retry and g_retry != "0" else f"{g_t_mode},{g_title}"
                    else:
                        g_title_str = f"{g_title},{g_retry}" if g_retry and g_retry != "0" else g_title
                    if same_phase:
                        g_ph = ""
                    elif g_role == "0":
                        g_ph = "0"
                        has_phase0 = True
                    elif g_role == "-1":
                        g_ph = "-1"
                    else:
                        g_ph = _alloc_phase()
                    for g_i, gr in enumerate(raw_grp_steps):
                        gr["Phase"] = g_ph if g_i == 0 else ""
                        gr["Title"] = g_title_str if g_i == 0 else ""
                    steps.extend(raw_grp_steps)

        active_phase_role[0] = ""
        # Every action block (except start / end / isn / delay / inst / multi_sku / disabled fixture) supports optional post-block Delay row
        skip_post_delay = (
            kind in ("start", "end", "isn", "delay", "tbd_stub", "inst", "multi_sku")
            or (kind == "fixture" and str(cfg.get("fixture_type") or "none").strip().lower() == "none")
        )
        if kind not in ("start", "isn", "group", "teardown", "end", "sfis_route", "multi_sku", "inst") and len(steps) > step_start_idx:
            if req_role in ("0", "-1", "same"):
                steps[step_start_idx]["Phase"] = "" if req_role == "same" else req_role
                if req_role == "0":
                    has_phase0 = True
        if kind != "inst" and cfg.get("test_id"):
            _apply_custom_test_id(steps[step_start_idx:], cfg.get("test_id"))
        if kind != "inst" and cfg.get("exec_mode"):
            _apply_custom_exec_mode(steps[step_start_idx:], cfg.get("exec_mode"), g_scr=g_scr, g_set=g_set)
        if kind not in ("inst", "group") and (cfg.get("title_run_mode") is not None or cfg.get("title_retry") is not None):
            _apply_custom_title(steps[step_start_idx:], cfg.get("title_run_mode"), cfg.get("title_retry"), g_scr=g_scr)
        if not skip_post_delay and cfg.get("post_delay_enabled"):
            try:
                sec = float(cfg.get("post_delay_sec") if cfg.get("post_delay_sec") is not None else 0.5)
            except (ValueError, TypeError):
                sec = 0.5
            if sec > 0:
                ms_val = max(1, int(round(sec * 1000)))
                steps.append(_step(
                    send=f':Delay,"{ms_val}"',
                    reply="0",
                    exec_mode="0",
                    description=f"PC#-#Post-Block Delay ({sec:g}s)",
                    test_id="B7PL025",
                ))

    # Append Teardown block(s) + custom Phase 97 / 97:PWROFF / 98 / 99 groups at the end unless running inside a group box
    if not skip_teardown:
        td_by_role = {}
        for tg in teardown_groups:
            tcfg = tg.get("config") or {}
            role = str(tcfg.get("phase_role") or "97").strip()
            tchs = [c for c in (tcfg.get("children") or []) if isinstance(c, dict)]
            if tchs:
                tmp_td = {
                    "project_name": ws.get("project_name"),
                    "duts": ws.setdefault("duts", []),
                    "instruments": ws.setdefault("instruments", []),
                    "switches": ws.setdefault("switches", []),
                    "marcos": ws.setdefault("marcos", {}),
                    "global_ini": ws.setdefault("global_ini", {}),
                    "system_ini": ws.setdefault("system_ini", {}),
                    "stations": {},
                }
                build_workspace_from_sequence(tmp_td, station_name, tchs, wizard_config, build_wizard_block_steps_fn, skip_teardown=True)
                raw_td = _dedup_group_steps(tmp_td.get("stations", {}).get(station_name) or [])
                if raw_td:
                    def_t = {"97:PWROFF": "PWROFF", "97": "DISCONNECTION", "98": "PASS_DISCONNECTION", "99": "FAIL_DISCONNECTION"}.get(role, "DISCONNECTION")
                    g_t = str(tcfg.get("title") or def_t).strip() or def_t
                    t_mode = str(tcfg.get("title_run_mode") if tcfg.get("title_run_mode") is not None else "none").strip()
                    t_retry = str(tcfg.get("retry") or "").strip()
                    if t_mode and t_mode != "none":
                        _register_ini_tokens(t_mode, g_scr, "0")
                        g_title_s = f"{t_mode},{g_t},{t_retry}" if (t_retry and t_retry != "0") else f"{t_mode},{g_t}"
                    else:
                        g_title_s = f"{g_t},{t_retry}" if (t_retry and t_retry != "0") else g_t
                    for gi, gr in enumerate(raw_td):
                        gr["Phase"] = role if gi == 0 else ""
                        gr["Title"] = g_title_s if gi == 0 else ""
                    td_by_role.setdefault(role, []).extend(raw_td)

        td_cfg = (teardown_items[-1].get("config") or {}) if teardown_items else {}
        td_mode = str(td_cfg.get("teardown_mode") or "97_only").strip().lower()
        if "97:PWROFF" in td_by_role:
            steps.extend(td_by_role["97:PWROFF"])
        if "97" in td_by_role:
            td97_steps = [dict(r) for r in td_by_role["97"]]
        else:
            raw97 = [dict(r) for r in (blk_map.get("BLK_PHASE97_TEARDOWN", {}).get("steps") or [])]
            uses_powerswitch = bool(td_cfg.get("include_powerswitch_off")) or any(
                str(r.get("Instrument") or "").strip().upper() == "POWERSWITCH"
                or any(tok in str(r.get("Switch") or "").strip().upper() for tok in ("IPOWER", "IPRO800"))
                for r in steps
            )
            uses_uartf = (
                bool(td_cfg.get("include_fixture_up"))
                or any(str(rel.get("alias") or "").strip().lower() == "uartf" for rel in fixture_releases)
                or any(
                    any(k in str(r.get("Send") or "").strip().lower() for k in ("uartf@", ':connect,"uartf"', ':disconnect,"uartf"'))
                    for r in steps
                )
            )
            uses_uart = bool(td_cfg.get("include_uart_disconnect")) or any(
                any(k in str(r.get("Send") or "").strip().lower() for k in ("uart@", ':connect,"uart"', ':addattribute,"uart"'))
                for r in steps
            )
            td97_steps = []
            for r in raw97:
                s_low = str(r.get("Send") or "").strip().lower()
                inst_up = str(r.get("Instrument") or "").strip().upper()
                if not uses_powerswitch and (
                    inst_up == "POWERSWITCH"
                    or s_low in (":obtaindevice", ':dev.switchoff,"1"', ":releasedevice")
                ):
                    continue
                if not uses_uartf and (s_low.startswith("uartf@") or s_low == ':disconnect,"uartf"'):
                    continue
                if not uses_uart and s_low == ':disconnect,"uart"':
                    continue
                td97_steps.append(r)

        for rel in fixture_releases:
            rel_al = rel["alias"]
            rel_send = rel["send"]
            rel_rep = rel["reply"]
            prefix_low = f"{rel_al.lower()}@"
            matched_idx = next(
                (i for i, r in enumerate(td97_steps) if str(r.get("Send") or "").strip().lower().startswith(prefix_low)),
                -1
            )
            if matched_idx >= 0:
                td97_steps[matched_idx]["Send"] = rel_send
                td97_steps[matched_idx]["Reply"] = rel_rep
            else:
                ins_at = next(
                    (i for i, r in enumerate(td97_steps) if str(r.get("Send") or "").strip().lower() == ':disconnect,"uart"'),
                    len(td97_steps)
                )
                new_rows = [
                    _step(send=rel_send, reply=rel_rep, exec_mode="3",
                          description=f"Fixture#-#Release {rel_al}", test_id="OTFX157"),
                ]
                has_disc = any(
                    str(r.get("Send") or "").strip().lower() == f':disconnect,"{rel_al.lower()}"'
                    for r in td97_steps
                )
                if not has_disc:
                    new_rows.append(_step(
                        send=f':Disconnect,"{rel_al}"', reply="0", exec_mode="3",
                        description=f"Fixture#-#Disconnect {rel_al}", test_id="B7PL025"
                    ))
                for offset, nr in enumerate(new_rows):
                    td97_steps.insert(ins_at + offset, nr)

        if "97" not in td_by_role:
            if not td97_steps:
                td97_steps.append(_step(
                    phase="97", title="1,End Test Safe Teardown,1",
                    send=":CloseMessage", reply="0", exec_mode="3",
                    description="PC#-#Close Prompt Message", test_id="B7PL025"
                ))
            else:
                for ti, tr in enumerate(td97_steps):
                    tr["Phase"] = "97" if ti == 0 else ""
                    tr["Title"] = "1,End Test Safe Teardown,1" if ti == 0 else ""

        if td_cfg.get("include_autlabs"):
            g_scr.setdefault("AULAB", "1")
            g_set.setdefault("AL_Alias", "Tester1")
            _ensure_dut_connection(ws, "autLabs", lambda _sl: '"DLL:AutLabs.dll","autLabs","*$(AL_Alias),ON,ON"')
            if td97_steps:
                td97_steps.append(_step(send=':autLabs.Metric2,"*(ISN)","1","*(#cfName#)","*$(stringUpload)"', reply="0", waiting="20000", exec_mode="*$(AULAB)", description="PC#-#Update Metric Result", test_id="B7PL025"))
                td97_steps.append(_step(send=":autLabs.Idle", reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Idle", test_id="B7PL025"))

        steps.extend(td97_steps)

        if "98" in td_by_role or "99" in td_by_role:
            if "98" in td_by_role:
                steps.extend(td_by_role["98"])
            if "99" in td_by_role:
                steps.extend(td_by_role["99"])
        elif td_mode == "97_98_99":
            branch_rows = [dict(r) for r in (blk_map.get("BLK_PHASE98_99_BRANCH_TEARDOWN", {}).get("steps") or [])]
            if td_cfg.get("include_autlabs") or td_cfg.get("include_robot"):
                p98_idx = next((i for i, r in enumerate(branch_rows) if str(r.get("Phase") or "").strip() == "98"), -1)
                p99_idx = next((i for i, r in enumerate(branch_rows) if str(r.get("Phase") or "").strip() == "99"), -1)
                p98_base = branch_rows[p98_idx:p99_idx] if (p98_idx >= 0 and p99_idx > p98_idx) else [_step(phase="98", title="1,PASS", send=':Delay,"50"', reply="0", exec_mode="0", description="PC#-#WaitBoot", test_id="B7PL025")]
                p99_base = branch_rows[p99_idx:] if p99_idx >= 0 else [_step(phase="99", title="1,FAIL", send=':Delay,"50"', reply="0", exec_mode="0", description="PC#-#WaitBoot", test_id="B7PL025")]
                p98_base[0]["Title"] = "1,Test Pass"
                p99_base[0]["Title"] = "1,Test Fail"
                if td_cfg.get("include_autlabs"):
                    p98_base.extend([
                        _step(send=':autLabs.Log,"*(ISN)","1","","info","PASS"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Log PASS", test_id="B7PL025"),
                        _step(send=':autLabs.UnitOut,"*(ISN)","1","PASS"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs UnitOut PASS", test_id="B7PL025"),
                        _step(send=':autLabs.UnLoad,"*(#sfResult#)"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Unload", test_id="B7PL025"),
                    ])
                    p99_base.extend([
                        _step(send=':autLabs.Log,"*(ISN)","1","*(#ErrItem#)","error","FAIL"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Log FAIL", test_id="B7PL025"),
                        _step(send=':autLabs.UnitOut,"*(ISN)","1","FAIL"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs UnitOut FAIL", test_id="B7PL025"),
                        _step(send=':autLabs.UnLoad,"*(#sfResult#)","*$(skipErrName)"', reply="0", exec_mode="*$(AULAB)", description="PC#-#AutLabs Unload", test_id="B7PL025"),
                    ])
                if td_cfg.get("include_robot"):
                    g_scr.setdefault("FStatusTimeOut", "60000")
                    g_set.setdefault("RobotIP_1", "192.168.127.106")
                    _ensure_dut_connection(ws, "Robot", lambda sl: f'"DLL:RobotClient.dll","Robot","*$(RobotIP_1),192.168.127.100,20000,*$(SLOTNO_{sl}),10000,0,0"')
                    for b_arr, cmd_rb in ((p98_base, ":Robot.TestPass"), (p99_base, ":Robot.TestFail")):
                        b_arr.extend([
                            _step(send=cmd_rb, reply="0", exec_mode="3", description=f"Robot#-#{cmd_rb}", test_id="B7PL025"),
                            _step(send=':Robot.FOpenQuery,"*$(FStatusTimeOut)"', reply="0", ref="return", exec_mode="3", description="Robot#-#FOpenQuery", test_id="B7PL025"),
                            _step(send=':Robot.FStatusQuery,"*$(FStatusTimeOut)"', reply="0", ref="return", exec_mode="0", description="Robot#-#FStatusQuery", test_id="B7PL025"),
                            _step(send=':Robot.FStatus,"1"', reply="0", ref="return", exec_mode="0", description="Robot#-#FStatus Unload", test_id="B7PL025"),
                            _step(send=':Robot.Disconnect,"10000"', reply="0", ref="return", exec_mode="3", description="Robot#-#Disconnect", test_id="B7PL025"),
                        ])
                branch_rows = p98_base + p99_base
            steps.extend(branch_rows)

    ws["stations"] = {station_name: steps}

    # Replace deferred instrument placeholders with real instrument blocks in-place
    for placeholder_id, marker_ph, icfg in deferred_inst_blocks:
        cur_steps = ws["stations"][station_name]
        p_idx = next((i for i, r in enumerate(cur_steps) if r.get("Title") == placeholder_id), -1)
        if p_idx < 0:
            continue
        # Remove placeholder and find insertion index (block index just before p_idx)
        cur_steps.pop(p_idx)
        inst_type = str(icfg.get("inst_mode") or "catalog").strip().lower()
        # Find block index after which to insert
        from core.script_doctor import _build_title_blocks
        blks = _build_title_blocks(cur_steps)
        after_blk = -1
        for bi, blk in enumerate(blks):
            if blk["steps"][-1]["global_idx"] < p_idx:
                after_blk = bi
        before_inst_len = len(cur_steps)
        if inst_type == "multi_queue" and isinstance(icfg.get("inst_queue"), list) and icfg.get("inst_queue"):
            cur_after = after_blk
            for q_it in icfg["inst_queue"]:
                if not isinstance(q_it, dict):
                    continue
                if isinstance(q_it.get("ni6009_block"), dict):
                    nb = q_it["ni6009_block"]
                    insert_ni6009_block(
                        ws, station_name,
                        mode=nb.get("mode", "RSE"),
                        sample_ms=str(nb.get("sample_ms", "1000")),
                        dev_id=str(nb.get("dev_id", "Dev1")),
                        title_name=str(nb.get("title_name") or q_it.get("title_name") or "Measure Voltage Test"),
                        channels=nb.get("channels") or [],
                        after_block_idx=cur_after,
                    )
                elif isinstance(q_it.get("rf_block"), dict):
                    rb = q_it["rf_block"]
                    insert_rf_iqxel_block(
                        ws, station_name,
                        inst_name=str(rb.get("inst_name") or q_it.get("inst_name") or "InstIQApiA"),
                        title_name=str(rb.get("title_name") or q_it.get("title_name") or "WIFI RF Test"),
                        settings_str=str(rb.get("settings_str") or ""),
                        tx_tests=rb.get("tx_tests") or [],
                        rx_tests=rb.get("rx_tests") or [],
                        bt_tx_tests=rb.get("bt_tx_tests") or [],
                        bt_rx_tests=rb.get("bt_rx_tests") or [],
                        lte_tests=rb.get("lte_tests") or [],
                        after_block_idx=cur_after,
                    )
                else:
                    q_inst = str(q_it.get("inst_name") or "PPH1503").strip() or "PPH1503"
                    insert_instrument_title_block(
                        ws, station_name, q_inst,
                        str(q_it.get("title_name") or f"{q_inst} Test").strip(),
                        after_block_idx=cur_after,
                        dl_val=str(q_it.get("dl_val") or "").strip(),
                        ul_val=str(q_it.get("ul_val") or "").strip(),
                        custom_steps=q_it.get("custom_steps"),
                        globals_patch=q_it.get("globals_patch"),
                    )
                cur_after += 1
        elif inst_type == "ni6009":
            channels = icfg.get("channels") or [
                {"ch": 0, "name": "VCC_5V", "dl": "4.75", "ul": "5.25"},
                {"ch": 1, "name": "VCC_3V3", "dl": "3.15", "ul": "3.45"},
            ]
            insert_ni6009_block(
                ws, station_name,
                mode=icfg.get("mode", "RSE"),
                sample_ms=str(icfg.get("sample_ms", "1000")),
                dev_id=str(icfg.get("dev_id", "Dev1")),
                title_name=str(icfg.get("title_name") or "Measure Voltage Test"),
                channels=channels,
                after_block_idx=after_blk,
            )
        elif inst_type == "rf":
            rf_eng = str(icfg.get("rf_engine") or "iqxel").strip().lower()
            if rf_eng == "mt7682_xelm8":
                insert_rf_mt7682_block(
                    ws, station_name,
                    inst_name=str(icfg.get("inst_name") or "XelM8-A"),
                    title_name=str(icfg.get("title_name") or "MT7682 WIFI RF Test"),
                    settings_str=str(icfg.get("settings_str") or ""),
                    tx_tests=icfg.get("tx_tests") or [],
                    rx_tests=icfg.get("rx_tests") or [],
                    include_tx_cal=bool(icfg.get("include_tx_cal", True)),
                    include_tx_pl=bool(icfg.get("include_tx_pl", False)),
                    tx_index=str(icfg.get("tx_index") or "21"),
                    xta_index=str(icfg.get("xta_index") or "1E"),
                    of_data=str(icfg.get("of_data") or "D5"),
                    use_slot_switch=bool(icfg.get("use_slot_switch", True)),
                    after_block_idx=after_blk,
                )
                if icfg.get("bt_tx_tests") or icfg.get("bt_rx_tests"):
                    insert_rf_iqxel_block(
                        ws, station_name,
                        inst_name=str(icfg.get("inst_name") or "XelM8-A"),
                        title_name=str(icfg.get("title_name") or "BT RF Test"),
                        settings_str=str(icfg.get("settings_str") or ""),
                        tx_tests=[], rx_tests=[],
                        bt_tx_tests=icfg.get("bt_tx_tests") or [],
                        bt_rx_tests=icfg.get("bt_rx_tests") or [],
                        after_block_idx=after_blk,
                    )
            elif rf_eng == "subg_fc6000":
                insert_rf_subg_block(
                    ws, station_name,
                    inst_name=str(icfg.get("inst_name") or "FC6000"),
                    title_name=str(icfg.get("title_name") or "Sub-G_Cal"),
                    freq_dl=str(icfg.get("freq_dl") or icfg.get("dl_val") or "433.4200"),
                    freq_ul=str(icfg.get("freq_ul") or icfg.get("ul_val") or "434.4200"),
                    pwr_dl=str(icfg.get("pwr_dl") or "-20"),
                    pwr_ul=str(icfg.get("pwr_ul") or "20"),
                    use_slot_switch=bool(icfg.get("use_slot_switch", False)),
                    after_block_idx=after_blk,
                )
            else:
                insert_rf_iqxel_block(
                    ws, station_name,
                    inst_name=str(icfg.get("inst_name") or "InstIQApiA"),
                    title_name=str(icfg.get("title_name") or "WIFI RF Test"),
                    settings_str=str(icfg.get("settings_str") or ""),
                    tx_tests=icfg.get("tx_tests") or [],
                    rx_tests=icfg.get("rx_tests") or [],
                    bt_tx_tests=icfg.get("bt_tx_tests") or [],
                    bt_rx_tests=icfg.get("bt_rx_tests") or [],
                    lte_tests=icfg.get("lte_tests") or [],
                    after_block_idx=after_blk,
                )
        else:
            inst_nm = str(icfg.get("inst_name") or "PPH1503").strip() or "PPH1503"
            c_steps = icfg.get("custom_steps")
            g_patch = icfg.get("globals_patch")
            if not c_steps:
                low_nm = inst_nm.lower()
                dl_s = str(icfg.get("dl_val") or "").strip()
                ul_s = str(icfg.get("ul_val") or "").strip()
                if "feasa" in low_nm:
                    f_drv = str(icfg.get("driver_mode") or "analyser").strip().lower()
                    raw_leds = icfg.get("led_items")
                    if isinstance(raw_leds, list) and len(raw_leds) > 0:
                        led_list = []
                        for li, l_it in enumerate(raw_leds):
                            if not isinstance(l_it, dict):
                                continue
                            led_list.append({
                                "ch": str(l_it.get("ch") or l_it.get("led_ch") or f"{li + 1:02d}").strip().zfill(2),
                                "label": str(l_it.get("label") or f"Ch{li + 1:02d}").strip(),
                                "w_dl": str(l_it.get("wave_dl") or l_it.get("dl") or dl_s or "515").strip() or "515",
                                "w_ul": str(l_it.get("wave_ul") or l_it.get("ul") or ul_s or "535").strip() or "535",
                                "i_dl": str(l_it.get("int_min") or l_it.get("led_int_min") or icfg.get("led_int_min") or "1000").strip() or "1000",
                                "i_ul": str(l_it.get("int_max") or l_it.get("led_int_max") or icfg.get("led_int_max") or "99999").strip() or "99999",
                            })
                    else:
                        led_list = []
                    if not led_list:
                        led_list = [{
                            "ch": str(icfg.get("led_ch") or icfg.get("channel") or "01").strip() or "01",
                            "label": "LED",
                            "w_dl": str(icfg.get("wave_dl") or dl_s or "515").strip() or "515",
                            "w_ul": str(icfg.get("wave_ul") or ul_s or "535").strip() or "535",
                            "i_dl": str(icfg.get("led_int_min") or icfg.get("int_dl") or "1000").strip() or "1000",
                            "i_ul": str(icfg.get("led_int_max") or icfg.get("int_ul") or "99999").strip() or "99999",
                        }]
                    if f_drv == "devuart":
                        c_steps = [
                            {"Send": f':ObtainSubDevice,"{inst_nm}"', "ExecMode": "0", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": ':sDev.Send,"capture2,1"', "ExecMode": "1", "Description": "LED#-#Feasa Capture", "TestID": "IOLE015"},
                            {"Send": ':Delay,"1500"', "ExecMode": "0", "Description": "PC#-#Wait Capture Stable", "TestID": "B7PL025"},
                        ]
                        for li, ld in enumerate(led_list):
                            sfx = f"_{li + 1}" if len(led_list) > 1 else ""
                            wv = f"LED_Wave{sfx}"
                            iv = f"LED_Int{sfx}"
                            c_steps.append({"Send": f':sDev.Send,"getwavelength{ld["ch"]},1"', "Ref": f"${wv}", "Validation": f"({wv},%f,{ld['w_dl']},{ld['w_ul']});", "ExecMode": "2:0", "Description": f"LED#-#Ch{ld['ch']} {ld['label']} Wavelength ({ld['w_dl']}~{ld['w_ul']}nm)", "TestID": "IOLE015"})
                            c_steps.append({"Send": f':sDev.Send,"getintensity{ld["ch"]},1"', "Ref": f"${iv}", "Validation": f"({iv},%d,{ld['i_dl']},{ld['i_ul']});", "ExecMode": "2:0", "Description": f"LED#-#Ch{ld['ch']} {ld['label']} Intensity ({ld['i_dl']}~{ld['i_ul']})", "TestID": "IOLE015"})
                        c_steps.append({"Send": ":ReleaseSubDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"})
                    else:
                        c_steps = [{"Send": ":ObtainDevice", "ExecMode": "0", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "BRME027"}]
                        for li, ld in enumerate(led_list):
                            sfx = f"_{li + 1}" if len(led_list) > 1 else ""
                            wv = f"LED_Wave{sfx}"
                            iv = f"LED_Int{sfx}"
                            c_steps.append({
                                "Send": f':Dev.CaptureAndRead,"{ld["ch"]}"',
                                "Ref": f"${wv};\n${iv}",
                                "Validation": f"({wv},%f,{ld['w_dl']},{ld['w_ul']});\n({iv},%f,{ld['i_dl']},{ld['i_ul']})",
                                "ExecMode": "2:0",
                                "Description": f"LED#-#Ch{ld['ch']} {ld['label']} ({ld['w_dl']}~{ld['w_ul']}nm)",
                                "TestID": "IOLE015",
                            })
                        c_steps.append({"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "BRME027"})
                elif any(k in low_nm for k in ("pph1503", "pss1503", "ps2005", "ipower", "ipro", "chroma615")):
                    p_act = str(icfg.get("pwr_action") or "mscurr").strip().lower()
                    p_ch = str(icfg.get("pwr_ch") or "1").strip() or "1"
                    p_volt = str(icfg.get("pwr_volt") or "12").strip() or "12"
                    p_wait = str(icfg.get("pwr_wait_ms") or "500").strip() or "500"
                    sample_cnt = str(icfg.get("pwr_sample_cnt") or "").strip()
                    is_pph = "pph1503" in low_nm
                    is_pss = "pss1503" in low_nm
                    is_ps2005 = "ps2005" in low_nm
                    p_curr = str(icfg.get("pwr_curr") or ("4" if is_ps2005 else "2")).strip() or ("4" if is_ps2005 else "2")
                    use_slot_sw = bool(icfg.get("use_slot_switch", False)) and (is_pss or is_ps2005)
                    base_psu = inst_nm.split("-")[0]
                    psu_sw = f"{base_psu}-{{1}}" if use_slot_sw else inst_nm
                    if use_slot_sw:
                        slot_name = f"{base_psu}-1"
                        if not any(str(ir.get("Name") or "").strip().lower() == slot_name.lower() for ir in ws.get("instruments", [])):
                            tpl = next((dict(ir) for ir in ws.get("instruments", []) if str(ir.get("Name") or "").strip().lower() == base_psu.lower()), None)
                            if tpl:
                                tpl["Name"] = slot_name
                                tpl["Mount"] = station_name
                                ws.setdefault("instruments", []).append(tpl)
                    psu_inst_on = "SON" if (is_pss or is_ps2005) else "SetON"
                    psu_inst_off = "OnOff" if is_pss else ("OUTONOFF" if is_pph else "OnOff")
                    off_cmd = ':Dev.OUTONOFF,"OFF"' if is_pph else (':Dev.OutOnOff,"OFF"' if (is_pss or is_ps2005) else f':Dev.SwitchOFF,"{p_ch}"')
                    on_cmd_tog = ':Dev.OUTONOFF,"ON"' if is_pph else (':Dev.OutOnOff,"ON"' if (is_pss or is_ps2005) else f':Dev.SwitchON,"{p_ch}"')
                    raw_psu_items = icfg.get("psu_items")
                    c_steps = [{"Instrument": psu_inst_off if p_act == "off" else psu_inst_on, "Switch": psu_sw, "Send": ":ObtainDevice", "Reply": "0", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"}]
                    if isinstance(raw_psu_items, list) and len(raw_psu_items) > 0 and (p_act == "multi" or bool(icfg.get("psu_multi_enabled"))):
                        v_cnt = 0
                        i_cnt = 0
                        for p_it in raw_psu_items:
                            if not isinstance(p_it, dict):
                                continue
                            pcmd = str(p_it.get("cmd") or "mscurr").strip().lower()
                            if pcmd == "seton":
                                pv = str(p_it.get("volt") or p_volt or "12").strip() or "12"
                                pc = str(p_it.get("curr") or p_curr or "4").strip() or "4"
                                pw = str(p_it.get("wait_ms") if p_it.get("wait_ms") is not None else p_wait).strip()
                                _register_ini_tokens(pv, g_set, "12")
                                set_c = f':Dev.SetON,"{pv}","{pc}"' if (is_pph or is_pss or is_ps2005) else f':Dev.SwitchON,"{p_ch}"'
                                c_steps.append({"Send": set_c, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#Set {pv}V/{pc}A ON"})
                                if pw and pw != "0":
                                    c_steps.append({"Send": f':Delay,"{pw}"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#Stabilize Power"})
                            elif pcmd == "delay":
                                pw = str(p_it.get("wait_ms") or "500").strip() or "500"
                                c_steps.append({"Send": f':Delay,"{pw}"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#Delay"})
                            elif pcmd == "off":
                                c_steps.append({"Send": off_cmd, "Reply": "0", "ExecMode": "3", "Description": f"Power#-#{inst_nm} OFF"})
                            elif pcmd in ("msvolt", "mvolt"):
                                v_cnt += 1
                                v_nm = _safe_var(p_it.get("name") or ("gVolt" if v_cnt == 1 else f"gVolt_{v_cnt}"), f"gVolt_{v_cnt}")
                                v_dl = str(p_it.get("dl") if p_it.get("dl") is not None else "11.4").strip() or "11.4"
                                v_ul = str(p_it.get("ul") if p_it.get("ul") is not None else "12.6").strip() or "12.6"
                                v_cmd = ':Dev.MVolt' if (is_pph and pcmd == 'mvolt') else ':Dev.MSVolt'
                                c_steps.append({"Send": v_cmd, "Reply": "0", "Ref": f"${v_nm}", "Validation": f"({v_nm},%f,{v_dl},{v_ul});", "ExecMode": "2:0", "Description": f"Power#-#Measure Voltage {v_nm} ({v_dl}~{v_ul}V)"})
                            else:
                                i_cnt += 1
                                c_nm = _safe_var(p_it.get("name") or ("gCurr" if i_cnt == 1 else f"gCurr_{i_cnt}"), f"gCurr_{i_cnt}")
                                c_dl = str(p_it.get("dl") if p_it.get("dl") is not None else (dl_s or "0.15")).strip() or "0.15"
                                c_ul = str(p_it.get("ul") if p_it.get("ul") is not None else (ul_s or "2.0")).strip() or "2.0"
                                c_cnt = str(p_it.get("cnt") or "").strip()
                                mb = ':Dev.MSCurr' if (is_ps2005 or is_pss) else (':Dev.MCurr' if (is_pph and p_act == 'mcurr') else (':Dev.MSCurr' if is_pph else f':Dev.Measure,"{p_ch}"'))
                                mc = f"{mb},{c_cnt}" if (c_cnt and mb in (':Dev.MSCurr', ':Dev.MCurr')) else mb
                                c_steps.append({"Send": mc, "Reply": "0", "Ref": f"${c_nm}", "Validation": f"({c_nm},%f,{c_dl},{c_ul});", "ExecMode": "2:0", "Description": f"Power#-#Measure Current {c_nm} ({c_dl}~{c_ul})"})
                    elif p_act == "cycle":
                        c_steps.extend([
                            {"Send": off_cmd, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#{inst_nm} OFF"},
                            {"Send": f':Delay,"{p_wait}"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#Wait Power Discharge"},
                            {"Send": on_cmd_tog, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#{inst_nm} ON"},
                        ])
                    elif p_act == "off":
                        c_steps.append({"Send": off_cmd, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#{inst_nm} Power OFF"})
                    elif p_act == "msvolt":
                        v_dl = dl_s or "11.4"
                        v_ul = ul_s or "12.6"
                        _register_ini_tokens(p_volt, g_set, "12")
                        set_on = f':Dev.SetON,"{p_volt}","{p_curr}"' if (is_pph or is_pss or is_ps2005) else f':Dev.SwitchON,"{p_ch}"'
                        c_steps.extend([
                            {"Send": set_on, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#Set {p_volt}V ON"},
                            {"Send": f':Delay,"{p_wait}"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#Stabilize Voltage"},
                            {"Send": ':Dev.MSVolt', "Reply": "0", "Ref": "$gVolt", "Validation": f"(gVolt,%f,{v_dl},{v_ul});", "ExecMode": "2:0", "Description": f"Power#-#Check Voltage ({v_dl}~{v_ul}V)"},
                        ])
                        if bool(icfg.get("pwr_auto_off", False)):
                            c_steps.append({"Send": off_cmd, "Reply": "0", "ExecMode": "3", "Description": "Power#-#Auto OFF after Voltage Check"})
                    elif p_act in ("mcurr", "mscurr"):
                        m_dl = dl_s or "0.15"
                        m_ul = ul_s or "2.0"
                        _register_ini_tokens(p_volt, g_set, "12")
                        meas_base = ':Dev.MSCurr' if (p_act == "mscurr" or is_ps2005 or is_pss) else (':Dev.MCurr' if is_pph else f':Dev.Measure,"{p_ch}"')
                        meas_cmd = f"{meas_base},{sample_cnt}" if (sample_cnt and meas_base == ':Dev.MSCurr') else meas_base
                        set_on = f':Dev.SetON,"{p_volt}","{p_curr}"' if (is_pph or is_pss or is_ps2005) else f':Dev.SwitchON,"{p_ch}"'
                        c_steps.extend([
                            {"Send": set_on, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#Set {p_volt}V ON"},
                            {"Send": f':Delay,"{p_wait}"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#Stabilize Current"},
                            {"Send": meas_cmd, "Reply": "0", "Ref": "$gCurr", "Validation": f"(gCurr,%f,{m_dl},{m_ul});", "ExecMode": "2:0", "Description": f"Power#-#Check Current ({m_dl}~{m_ul})"},
                        ])
                        if bool(icfg.get("pwr_auto_off", False)):
                            c_steps.append({"Send": off_cmd, "Reply": "0", "ExecMode": "3", "Description": "Power#-#Auto OFF after Current Check"})
                    else:
                        _register_ini_tokens(p_volt, g_set, "12")
                        on_cmd = f':Dev.SetON,"{p_volt}","{p_curr}"' if (is_pph or is_pss or is_ps2005) else f':Dev.SwitchON,"{p_ch}"'
                        c_steps.append({"Send": on_cmd, "Reply": "0", "ExecMode": "1", "Description": f"Power#-#{inst_nm} Power ON"})
                    c_steps.append({"Send": ":ReleaseDevice", "Reply": "0", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"})
                elif any(k in low_nm for k in ("u2004a", "e4418b")):
                    pm_fn = "txPWR" if "u2004a" in low_nm else "RFPWR"
                    raw_pms = icfg.get("pm_items")
                    pm_list = []
                    if isinstance(raw_pms, list) and len(raw_pms) > 0:
                        for pi_idx, p_it in enumerate(raw_pms):
                            if not isinstance(p_it, dict):
                                continue
                            pm_list.append({
                                "freq": str(p_it.get("freq") or "2437").strip() or "2437",
                                "loss": str(p_it.get("loss") or "0.5").strip() or "0.5",
                                "dl": str(p_it.get("dl") or dl_s or "12.0").strip() or "12.0",
                                "ul": str(p_it.get("ul") or ul_s or "18.0").strip() or "18.0",
                            })
                    if not pm_list:
                        pm_list = [{
                            "freq": str(icfg.get("pm_freq") or "2437").strip() or "2437",
                            "loss": str(icfg.get("pm_loss") or "0.5").strip() or "0.5",
                            "dl": dl_s or "12.0",
                            "ul": ul_s or "18.0",
                        }]
                    c_steps = [{"Instrument": "PMeter", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"}]
                    for pi_idx, pm in enumerate(pm_list):
                        vname = "gRfPwr" if len(pm_list) == 1 else f"gRfPwr_{pi_idx + 1}"
                        c_steps.append({
                            "Send": f':Dev.{pm_fn},"{pm["freq"]}","{pm["loss"]}"',
                            "Ref": f"${vname}",
                            "Validation": f"({vname},%f,{pm['dl']},{pm['ul']})",
                            "ExecMode": "2:0",
                            "Description": f"RF#-#Power Meter {pm['freq']}MHz ({pm['dl']}~{pm['ul']}dBm)",
                            "TestID": "WFOT036",
                        })
                    c_steps.append({"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"})
                elif "san9000" in low_nm:
                    sa_mode = str(icfg.get("sa_mode") or "RFPWR").strip().upper()
                    sa_freq = str(icfg.get("sa_freq") or "2437").strip() or "2437"
                    sa_span = str(icfg.get("sa_span") or "20").strip() or "20"
                    sa_dl = dl_s or ("-10" if sa_mode == "RFPWR" else "2436.95")
                    sa_ul = ul_s or ("25" if sa_mode == "RFPWR" else "2437.05")
                    c_steps = [
                        {"Instrument": "SA", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                        {"Send": f':Dev.{sa_mode},"{sa_freq}","{sa_span}"', "Ref": "$gSaVal", "Validation": f"(gSaVal,%f,{sa_dl},{sa_ul})", "ExecMode": "2:0", "Description": f"RF#-#SA {sa_mode} {sa_freq}MHz ({sa_dl}~{sa_ul})", "TestID": "WFOT036"},
                        {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                    ]
                elif "osp120" in low_nm:
                    sw_port = str(icfg.get("rf_sw_port") or "1").strip() or "1"
                    sw_freq = str(icfg.get("osp_freq") or "2441").strip() or "2441"
                    o_dl = dl_s or "-60"
                    o_ul = ul_s or "25"
                    c_steps = [
                        {"Instrument": "NFT", "Switch": f'{inst_nm},"9:1-{sw_port},1"', "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                        {"Send": f':Dev.Power,"{sw_port}","{sw_freq}"', "Ref": "$gNftPwr", "Validation": f"(gNftPwr,%f,{o_dl},{o_ul})", "ExecMode": "2:0", "Description": f"RF#-#OSP120 Ch{sw_port} {sw_freq}MHz ({o_dl}~{o_ul})", "TestID": "WFOT036"},
                        {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                    ]
                elif "keithley2302" in low_nm:
                    p_act = str(icfg.get("pwr_action") or "mcurr").strip().lower()
                    p_volt = str(icfg.get("pwr_volt") or "2.85").strip() or "2.85"
                    p_curr = str(icfg.get("pwr_curr") or "3").strip() or "3"
                    m_dl = dl_s or "50"
                    m_ul = ul_s or "800"
                    if p_act == "off":
                        c_steps = [
                            {"Instrument": "DC", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": ':Dev.Send,"*RST"', "ExecMode": "1", "Description": f"Power#-#{inst_nm} Reset", "TestID": "BRME027"},
                            {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                        ]
                    else:
                        c_steps = [
                            {"Instrument": "DC", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": f':Dev.Send,":VOLT {p_volt};:CURR {p_curr};:OUTP ON;"', "ExecMode": "1", "Description": f"Power#-#{inst_nm} {p_volt}V/{p_curr}A ON", "TestID": "BRME027"},
                            {"Send": ':Dev.MSCURR,"DC"', "Ref": "$gCurr", "Validation": f"(gCurr,%f,{m_dl},{m_ul})", "ExecMode": "2:0", "Description": f"Power#-#Check DC Current ({m_dl}~{m_ul})", "TestID": "BRME027"},
                            {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                        ]
                elif "fm480" in low_nm:
                    f_timeout = str(icfg.get("fm_timeout") or "60000").strip() or "60000"
                    f_len = str(icfg.get("fm_len") or "15").strip() or "15"
                    c_steps = [
                        {"Instrument": "FSCAN", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                        {"Send": f':Dev.FSCAN,"{f_timeout}","{f_len}"', "Ref": "$gFscan", "ExecMode": "2:0", "Description": f"Scanner#-#{inst_nm} Trigger ({f_len} chars)", "TestID": "OTFX082"},
                        {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                    ]
                elif "qrdecode" in low_nm:
                    qr_path = str(icfg.get("qr_img_path") or r"D:\362CVA\QRcode1.jpg").strip()
                    c_steps = [
                        {"Instrument": "QRCode", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                        {"Send": f':Dev.DECQR,"{qr_path}"', "Ref": "$gQrStr", "ExecMode": "2:0", "Description": f"Cam#-#Decode QR Code", "TestID": "VSCH026"},
                        {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                    ]
                elif "scptds" in low_nm:
                    raw_scopes = icfg.get("scope_items")
                    sc_list = []
                    if isinstance(raw_scopes, list) and len(raw_scopes) > 0:
                        for s_it in raw_scopes:
                            if not isinstance(s_it, dict):
                                continue
                            sc_list.append({
                                "ch": str(s_it.get("ch") or "CH1").strip() or "CH1",
                                "func": str(s_it.get("func") or "PK2PK").strip().upper(),
                                "dl": str(s_it.get("dl") or dl_s or "3.0").strip() or "3.0",
                                "ul": str(s_it.get("ul") or ul_s or "3.6").strip() or "3.6",
                            })
                    if not sc_list:
                        sc_list = [{
                            "ch": str(icfg.get("scope_ch") or "CH1").strip() or "CH1",
                            "func": str(icfg.get("scope_func") or "PK2PK").strip().upper(),
                            "dl": dl_s or "3.0",
                            "ul": ul_s or "3.6",
                        }]
                    c_steps = [{"Instrument": "Scope", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"}]
                    for si_idx, sc_it in enumerate(sc_list):
                        sv = "gScopeVal" if len(sc_list) == 1 else f"gScopeVal_{si_idx + 1}"
                        c_steps.append({"Send": f':Dev.{sc_it["func"]},"{sc_it["ch"]}"', "Ref": f"${sv}", "Validation": f"({sv},%f,{sc_it['dl']},{sc_it['ul']})", "ExecMode": "2:0", "Description": f"Scope#-#{sc_it['ch']} {sc_it['func']} ({sc_it['dl']}~{sc_it['ul']})", "TestID": "IOMD100"})
                    c_steps.append({"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"})
                elif any(k in low_nm for k in ("chroma6310", "keithley2380")):
                    el_mode = str(icfg.get("eload_mode") or "CC").strip().upper()
                    el_val = str(icfg.get("eload_val") or "1.0").strip() or "1.0"
                    el_dl = dl_s or "0.9"
                    el_ul = ul_s or "1.1"
                    el_fn = "DCLoad" if "chroma6310" in low_nm else "E-Load"
                    c_steps = [
                        {"Instrument": el_fn, "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                        {"Send": f':Dev.{el_fn},"{el_mode}","{el_val}"', "Ref": "$gLoadVal", "Validation": f"(gLoadVal,%f,{el_dl},{el_ul})", "ExecMode": "2:0", "Description": f"Power#-#Load {el_mode} {el_val} ({el_dl}~{el_ul})", "TestID": "BRME027"},
                        {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                    ]
                elif any(k in low_nm for k in ("ni4461", "hxtaudio", "sau3751")):
                    au_freq = str(icfg.get("audio_freq") or "1000").strip() or "1000"
                    au_dl = dl_s or "60.0"
                    au_ul = ul_s or "100.0"
                    au_fn = "Audio" if ("ni4461" in low_nm or "hxtaudio" in low_nm) else "RFPWR"
                    c_steps = [
                        {"Instrument": "Audio", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                        {"Send": f':Dev.{au_fn},"{au_freq}"', "Ref": "$gAudioVal", "Validation": f"(gAudioVal,%f,{au_dl},{au_ul})", "ExecMode": "2:0", "Description": f"Audio#-#{inst_nm} {au_freq}Hz ({au_dl}~{au_ul})", "TestID": "ADOT009"},
                        {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                    ]
                elif any(k in low_nm for k in ("agilent34401", "keithley2700", "mda2700", "daq970a", "gdm")):
                    def_ch = "101" if ("mda2700" in low_nm or "keithley2700" in low_nm) else "1"
                    def_fn = "MSVOLT" if "agilent34401" in low_nm else "DCV"
                    raw_dmm = icfg.get("dmm_items")
                    d_list = []
                    if isinstance(raw_dmm, list) and len(raw_dmm) > 0:
                        for d_it in raw_dmm:
                            if not isinstance(d_it, dict):
                                continue
                            d_list.append({
                                "func": str(d_it.get("func") or def_fn).strip().upper(),
                                "ch": str(d_it.get("ch") or def_ch).strip() or def_ch,
                                "name": str(d_it.get("name") or "").strip(),
                                "dl": str(d_it.get("dl") if d_it.get("dl") is not None else (dl_s or "3.15")).strip() or "3.15",
                                "ul": str(d_it.get("ul") if d_it.get("ul") is not None else (ul_s or "3.45")).strip() or "3.45",
                            })
                    if not d_list:
                        d_list = [{
                            "func": str(icfg.get("dmm_func") or def_fn).strip().upper(),
                            "ch": str(icfg.get("dmm_ch") or def_ch).strip() or def_ch,
                            "name": "",
                            "dl": dl_s or "3.15",
                            "ul": ul_s or "3.45",
                        }]
                    if "mda2700" in low_nm or "keithley2700" in low_nm:
                        first_fn = d_list[0]["func"]
                        hdr_inst = "AC" if first_fn in ("AC", "ACV") else "DC"
                        c_steps = [{"Instrument": hdr_inst, "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"}]
                        for di_idx, dm in enumerate(d_list):
                            v_nm = _safe_var(dm["name"] or ("gDmmVal" if len(d_list) == 1 else f"gDmm_{dm['func']}_{di_idx + 1}"), f"gDmmVal_{di_idx + 1}")
                            if dm["func"] in ("AC", "ACV"):
                                mda_cmd = f':Dev.AC,"{dm["ch"]},2000,1"'
                                step_tag = "AC"
                            else:
                                mda_cmd = f':Dev.DC,"{dm["ch"]}-150,0,1"'
                                step_tag = "DC"
                            c_steps.append({
                                "Send": mda_cmd,
                                "Ref": f"${v_nm}",
                                "Validation": f"({v_nm},%f,{dm['dl']},{dm['ul']})",
                                "ExecMode": "2:0",
                                "Description": f"DMM#-#{step_tag} Ch{dm['ch']} ({dm['dl']}~{dm['ul']})",
                            })
                        c_steps.append({"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"})
                    elif "agilent34401" in low_nm and (bool(icfg.get("dmm_verified")) or any(dm["func"] in ("MSVOLT", "MSCURR", "MSRES", "MSFREQ", "DCI", "RES", "FREQ", "ACV") for dm in d_list)):
                        c_steps = [{"Instrument": "DC", "Switch": inst_nm, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"}]
                        for di_idx, dm in enumerate(d_list):
                            fn = dm["func"]
                            if fn in ("DCI", "MSCURR"):
                                ag_cmd = ':Dev.MSCurr,"DC"'
                            elif fn in ("RES", "MSRES"):
                                ag_cmd = ":Dev.MSRes"
                            elif fn in ("FREQ", "MSFREQ"):
                                ag_cmd = ":Dev.MSFreq"
                            elif fn == "ACV":
                                ag_cmd = ':Dev.MSVolt,"AC"'
                            else:
                                ag_cmd = ':Dev.MSVolt,"DC"'
                            v_nm = _safe_var(dm["name"] or ("gDmmVal" if len(d_list) == 1 else f"gDmm_{fn}_{di_idx + 1}"), f"gDmmVal_{di_idx + 1}")
                            c_steps.append({
                                "Send": ag_cmd,
                                "Ref": f"${v_nm}",
                                "Validation": f"({v_nm},%f,{dm['dl']},{dm['ul']})",
                                "ExecMode": "2:0",
                                "Description": f"DMM#-#{ag_cmd} ({dm['dl']}~{dm['ul']})",
                            })
                        c_steps.append({"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"})
                    else:
                        c_steps = [{"Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"}]
                        for di_idx, dm in enumerate(d_list):
                            v_nm = _safe_var(dm["name"] or ("gDmmVal" if len(d_list) == 1 else f"gDmm_{dm['func']}_{di_idx + 1}"), f"gDmmVal_{di_idx + 1}")
                            c_steps.append({
                                "Send": f':Dev.Measure,"{dm["ch"]}"',
                                "Ref": f"${v_nm}",
                                "Validation": f"({v_nm},%f,{dm['dl']},{dm['ul']})",
                                "ExecMode": "2:0",
                                "Description": f"DMM#-#{dm['func']} Ch{dm['ch']} ({dm['dl']}~{dm['ul']})",
                            })
                        c_steps.append({"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"})
                elif "dio6509" in low_nm:
                    d_pin = str(icfg.get("dio_pin") or "P0.0").strip() or "P0.0"
                    d_act = str(icfg.get("dio_action") or "high").strip().lower()
                    if d_act == "read":
                        c_steps = [
                            {"Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"},
                            {"Send": f':Dev.DI_Read,"{d_pin}"', "Ref": "$gDioState", "Validation": f"(gDioState,%d,{dl_s or '1'},{ul_s or '1'})", "ExecMode": "2:0", "Description": f"DIO#-#Read {d_pin}"},
                            {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"},
                        ]
                    else:
                        lvl = "1" if d_act == "high" else "0"
                        c_steps = [
                            {"Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"},
                            {"Send": f':Dev.DO_Write,"{d_pin}","{lvl}"', "ExecMode": "1", "Description": f"DIO#-#Set {d_pin} = {lvl}"},
                            {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"},
                        ]
                elif any(k in low_nm for k in ("devuart", "scpicontroller", "transmitter", "vnxrfsw")):
                    if "vnxrfsw" in low_nm and not icfg.get("subdev_cmd"):
                        sw_p = str(icfg.get("rf_sw_port") or "1").strip() or "1"
                        c_steps = [
                            {"Send": f':ObtainSubDevice,"{inst_nm}"', "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": ":sDev.gInfo", "ExecMode": "1", "Description": f"RF#-#Get {inst_nm} Info", "TestID": "B7PL025"},
                            {"Send": f':sDev.setSwitch,"1","{sw_p}"', "ExecMode": "1", "Description": f"RF#-#{inst_nm} Switch Port {sw_p}", "TestID": "B7PL025"},
                            {"Send": ":ReleaseSubDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                        ]
                    else:
                        s_cmd = str(icfg.get("subdev_cmd") or (':sDev.Announce,"SAT{1},start"' if "devuart" in low_nm else (':sDev.TCP_Transfer,"PING"' if "transmitter" in low_nm else (':sDev.setSwitch,"1","1"' if "vnxrfsw" in low_nm else ':Dev.Query,"READ?"')))).strip()
                        c_steps = [
                            {"Send": f':ObtainSubDevice,"{inst_nm}"', "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}"},
                            {"Send": s_cmd, "ExecMode": "1", "Description": f"SubDev#-#{inst_nm} Command"},
                            {"Send": ":ReleaseSubDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}"},
                        ]
                elif "fc6000" in low_nm:
                    fc_mode = str(icfg.get("fc_mode") or "fcrg").strip().lower()
                    fc_use_sw = bool(icfg.get("use_slot_switch", False))
                    fc_sw = "FC6000-{1}" if fc_use_sw else inst_nm
                    if fc_use_sw and not any(str(ir.get("Name") or "").strip().lower() == "fc6000-1" for ir in ws.get("instruments", [])):
                        tpl_fc = next((dict(ir) for ir in ws.get("instruments", []) if str(ir.get("Name") or "").strip().lower() == "fc6000"), None)
                        if tpl_fc:
                            tpl_fc["Name"] = "FC6000-1"
                            tpl_fc["Mount"] = station_name
                            ws.setdefault("instruments", []).append(tpl_fc)
                    if fc_mode == "rst":
                        c_steps = [
                            {"Instrument": "Rst", "Switch": fc_sw, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": ":Dev.Rst", "ExecMode": "1", "Description": f"FIX#-#Reset_{inst_nm}", "TestID": "B7PL025"},
                            {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                        ]
                    else:
                        f_dl = str(dl_s or "433.4200").strip()
                        f_ul = str(ul_s or "434.4200").strip()
                        p_dl = str(icfg.get("pwr_dl") or "-20").strip()
                        p_ul = str(icfg.get("pwr_ul") or "20").strip()
                        c_steps = [
                            {"Instrument": "FcRG", "Switch": fc_sw, "Send": ":ObtainDevice", "ExecMode": "1", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": ":Dev.GSN", "Ref": "$fcSN", "ExecMode": "1", "Description": f"RF#-#Get {inst_nm} SN", "TestID": "B7PL025"},
                            {"Send": ':Dev.CHECK,"FCPM-6000RC,1,500"', "ExecMode": "1", "Description": f"RF#-#Check {inst_nm} Ready", "TestID": "B7PL025"},
                            {"Send": ":Dev.rFRPW", "Ref": "$sg_Freq;\n$sg_PWR;", "Validation": f"(sg_Freq,%f,{f_dl},{f_ul});\n(sg_PWR,%f,{p_dl},{p_ul});", "ExecMode": "2:1", "Description": f"RF#-#Sub-G Freq ({f_dl}~{f_ul}) & Power", "TestID": "WFOT036"},
                            {"Send": ":ReleaseDevice", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"},
                        ]
                elif low_nm == "rst" or low_nm.startswith("rst"):
                    rst_drv = str(icfg.get("rst_driver_mode") or "subdev").strip().lower()
                    raw_rsts = icfg.get("rst_items")
                    rst_list = []
                    if isinstance(raw_rsts, list) and len(raw_rsts) > 0:
                        for ri_idx, r_it in enumerate(raw_rsts):
                            if not isinstance(r_it, dict):
                                continue
                            rst_list.append({
                                "ts_phase": str(r_it.get("ts_phase") or ("SPK" if rst_drv == "main" else "RECMIC")).strip() or "SPK",
                                "return_item": str(r_it.get("return_item") or "Freqresp -SPK-in1,0").strip() or "Freqresp -SPK-in1,0",
                                "ret_var": _safe_var(r_it.get("ret_var") or f"TS_SPL_{ri_idx + 1}", f"TS_SPL_{ri_idx + 1}"),
                                "dl": str(r_it.get("dl") if r_it.get("dl") is not None else ("50.0" if rst_drv == "subdev" else "")).strip(),
                                "ul": str(r_it.get("ul") if r_it.get("ul") is not None else ("105.0" if rst_drv == "subdev" else "")).strip(),
                            })
                    if not rst_list:
                        rst_list = [{
                            "ts_phase": str(icfg.get("ts_phase") or ("SPK" if rst_drv == "main" else "RECMIC")).strip() or "RECMIC",
                            "return_item": str(icfg.get("return_item") or "Freqresp -SPK-in1,0").strip() or "Freqresp -SPK-in1,0",
                            "ret_var": _safe_var(icfg.get("ret_var") or "TS_SPL", "TS_SPL"),
                            "dl": str(icfg.get("dl_val") or icfg.get("dl") or ("50.0" if rst_drv == "subdev" else "")).strip(),
                            "ul": str(icfg.get("ul_val") or icfg.get("ul") or ("105.0" if rst_drv == "subdev" else "")).strip(),
                        }]
                    ts_phase = rst_list[0]["ts_phase"]
                    ret_var = rst_list[0]["ret_var"]
                    r_dl = rst_list[0]["dl"]
                    r_ul = rst_list[0]["ul"]
                    g_scr["TS_Phase"] = ts_phase
                    g_patch = dict(g_patch or {})
                    g_patch.setdefault("Scripts", {})["TS_Phase"] = ts_phase
                    if rst_drv == "main":
                        g_scr.setdefault("exePath", ".")
                        g_patch.setdefault("Scripts", {}).setdefault("exePath", ".")
                        _ensure_dut_connection(ws, "Func", lambda _sl: '"DLL:Function0712.dll","Func","function"')
                        for ir in ws.get("instruments", []):
                            if str(ir.get("Name") or "").strip().upper() == inst_nm.upper():
                                ir["Sub"] = ""
                        if not any(str(ir.get("Name") or "").strip().upper() == inst_nm.upper() for ir in ws.get("instruments", [])):
                            ws.setdefault("instruments", []).append({
                                "Mount": station_name, "Name": inst_nm, "Sub": "", "ControlDLL": "RST.dll",
                                "Settings": "C:\\TrustSystem13.0\\TrustSystem13.0.exe,TS 144011,Engineer,Engineer",
                                "Functions": "RST", "Version": "1.0.0.2", "Switch": "", "Desc": "Acoustic TrustSystem RST"
                            })
                        c_steps = [
                            {"Instrument": "RST", "Switch": inst_nm, "Send": ":ObtainDevice", "Reply": "0", "ExecMode": "0", "Description": f"PC#-#Obtain {inst_nm}", "TestID": "B7PL025"},
                            {"Send": ':Dev.SN_Number,"*(ISN)"', "Reply": "1", "ExecMode": "0", "Description": "PC#-#TrustSystem SN_Number", "TestID": "ADOT009"},
                        ]
                        for ri_idx, rm in enumerate(rst_list):
                            goto_arg = "*$(TS_Phase),2000" if len(rst_list) == 1 else f"{rm['ts_phase']},2000"
                            rv = rm["ret_var"]
                            r_val_s = f"({rv},%f,{rm['dl']},{rm['ul']});" if (rm["dl"] or rm["ul"]) else ""
                            c_steps.extend([
                                {"Send": f':Dev.Goto,"{goto_arg}"', "Reply": "1", "ExecMode": "0", "Description": f"TS#-#TrustSystem Goto ({rm['ts_phase']})", "TestID": "ADOT009"},
                                {"Send": ':Dev.TSCommand,"Start,5000"', "Reply": "1", "ExecMode": "0", "Description": f"TS#-#Start TrustSystem ({rm['ts_phase']})", "TestID": "ADOT009"},
                                {"Send": ':Func.ChkFileExit,"*$(exePath)\\ReturnData.txt","10000"', "Reply": "0", "ExecMode": "1", "Description": "TS#-#Check ReturnData.txt", "TestID": "B7PL025"},
                                {"Send": ':Dev.TSEnd,"10000"', "Reply": "1", "ExecMode": "0", "Description": "TS#-#Wait TrustSystem Test End", "TestID": "ADOT009"},
                                {"Send": f':Dev.ReturnData,"{rm["return_item"]}"', "Reply": "1", "Ref": f"${rv}" if rv else "", "Validation": r_val_s, "ExecMode": "1", "Description": f"TS#-#ReturnData {rm['return_item']}", "TestID": "IOSP126"},
                            ])
                        c_steps.append({"Send": ":ReleaseDevice", "Reply": "0", "ExecMode": "3", "Description": f"PC#-#Release {inst_nm}", "TestID": "B7PL025"})
                    else:
                        parse_tool = str(icfg.get("parse_tool") or "TrustSystem_Return_Tool.exe").strip() or "TrustSystem_Return_Tool.exe"
                        c_steps = [{"Send": ':ObtainSubDevice,"RST"', "ExecMode": "1", "Description": "PC#-#Obtain TrustSystem SubDevice RST", "TestID": "B7PL025"}]
                        for ri_idx, rm in enumerate(rst_list):
                            goto_arg = "*$(TS_Phase),2000" if len(rst_list) == 1 else f"{rm['ts_phase']},2000"
                            rv = rm["ret_var"]
                            dl_i = rm["dl"] or "50.0"
                            ul_i = rm["ul"] or "105.0"
                            c_steps.extend([
                                {"Send": ':Utility.DFile,"ReturnData.txt"', "ExecMode": "1", "Description": "PC#-#Clear ReturnData.txt", "TestID": "B7PL025"},
                                {"Send": f':sDev.Goto,"{goto_arg}"', "ExecMode": "1", "Description": f"Audio#-#Switch TrustSystem Phase ({rm['ts_phase']})", "TestID": "ADOT009"},
                                {"Send": ':sDev.TSCommand,"Start,5000"', "ExecMode": "2:0", "Description": f"Audio#-#Start TrustSystem Analysis ({rm['ts_phase']})", "TestID": "ADOT009"},
                                {"Send": ':sDev.TSEnd,"10000"', "ExecMode": "2:0", "Description": "Audio#-#Wait TrustSystem Complete", "TestID": "ADOT009"},
                                {"Send": f':Utility.CMD,"{parse_tool}","ReturnData.txt","on"', "Ref": f"${rv}", "Validation": f"({rv},%f,{dl_i},{ul_i})", "Waiting": "5000", "ExecMode": "2:0", "Description": f"Audio#-#Parse {rv} ({dl_i}~{ul_i})", "TestID": "IOSP126"},
                            ])
                        c_steps.append({"Send": ":ReleaseSubDevice", "ExecMode": "3", "Description": "PC#-#Release TrustSystem SubDevice RST", "TestID": "B7PL025"})
            insert_instrument_title_block(
                ws, station_name, inst_nm,
                str(icfg.get("title_name") or f"{inst_nm} Test").strip(),
                after_block_idx=after_blk,
                dl_val=str(icfg.get("dl_val") or "").strip(),
                ul_val=str(icfg.get("ul_val") or "").strip(),
                custom_steps=c_steps,
                globals_patch=g_patch,
            )

        inst_role = str(icfg.get("phase_role") or "").strip()
        if inst_role in ("0", "-1", "same"):
            after_steps = ws["stations"][station_name]
            added_n = len(after_steps) - before_inst_len
            base_pos = 0 if after_blk < 0 else (blks[after_blk]["steps"][-1]["global_idx"] + 1)
            if added_n > 0:
                after_steps[base_pos]["Phase"] = "" if inst_role == "same" else inst_role
        if icfg.get("test_id"):
            after_steps = ws["stations"][station_name]
            added_n = len(after_steps) - before_inst_len
            base_pos = 0 if after_blk < 0 else (blks[after_blk]["steps"][-1]["global_idx"] + 1)
            if added_n > 0:
                _apply_custom_test_id(after_steps[base_pos:base_pos + added_n], icfg.get("test_id"))
        if icfg.get("exec_mode"):
            after_steps = ws["stations"][station_name]
            added_n = len(after_steps) - before_inst_len
            base_pos = 0 if after_blk < 0 else (blks[after_blk]["steps"][-1]["global_idx"] + 1)
            if added_n > 0:
                _apply_custom_exec_mode(after_steps[base_pos:base_pos + added_n], icfg.get("exec_mode"), g_scr=g_scr, g_set=g_set)

        if icfg.get("post_delay_enabled"):
            try:
                sec = float(icfg.get("post_delay_sec") if icfg.get("post_delay_sec") is not None else 0.5)
            except (ValueError, TypeError):
                sec = 0.5
            if sec > 0:
                ms_val = max(1, int(round(sec * 1000)))
                after_steps = ws["stations"][station_name]
                added_n = len(after_steps) - before_inst_len
                base_pos = 0 if after_blk < 0 else (blks[after_blk]["steps"][-1]["global_idx"] + 1)
                delay_insert_pos = min(len(after_steps), max(0, base_pos + max(0, added_n)))
                after_steps.insert(delay_insert_pos, _step(
                    send=f':Delay,"{ms_val}"',
                    reply="0",
                    exec_mode="0",
                    description=f"PC#-#Post-Block Delay ({sec:g}s)",
                    test_id="B7PL025",
                ))

    # Re-sequence contiguous Phases (preserving 0, -1, 97:PWROFF, 97, 98, 99)
    final_steps = ws["stations"][station_name]
    cur_p = 0
    seen_zero = False
    for st_row in final_steps:
        p_raw = str(st_row.get("Phase") or "").strip()
        if p_raw == "":
            continue
        p_head = p_raw.split(":")[0].strip()
        try:
            p_int = int(p_head)
            if p_int >= 95 or p_int < 0:
                continue
            if p_int == 0:
                seen_zero = True
                if cur_p == 0:
                    cur_p = 1
                continue
            if not seen_zero:
                seen_zero = True
                if cur_p == 0:
                    cur_p = 1
            st_row["Phase"] = str(cur_p)
            cur_p += 1
        except ValueError:
            pass

    return ws, extracted_sku_cfg
