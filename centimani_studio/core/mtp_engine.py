# -*- coding: utf-8 -*-
"""
Centimani Studio - MTP (Manufacturing Test Plan) Excel Parser & Limit Sync Engine
Supports:
1. Auto-detecting Sheet / Header Row / Columns (Test Item, Lower Limit, Upper Limit, Unit, Description)
   from arbitrary customer or engineer MTP .xlsx workbooks.
2. Generating Builder-compatible skeleton items for 0->1 Create mode.
3. Matching existing 1->N Station Validation & :CheckLimit rows against MTP limits with diff preview & yellow highlight tracking.
"""
import os
import re
from difflib import SequenceMatcher
from openpyxl.utils import get_column_letter

from .excel_engine import _safe_load_workbook, _read_bounded_rows
from .golden_data import search_test_ids


_ITEM_HDR_KEYS = (
    "test item", "item name", "test_item", "item", "measurement", "test name",
    "parameter", "spec item", "測項名稱", "測項", "測試項目", "項目名稱",
)
_DL_HDR_KEYS = (
    "lower limit", "low limit", "min limit", "lower", "lsl", "min", "dl",
    "low_limit", "lower_limit", "fai min", "ev2 min", "下限", "最小值", "規格下限",
)
_UL_HDR_KEYS = (
    "upper limit", "high limit", "max limit", "upper", "usl", "max", "ul",
    "high_limit", "upper_limit", "fai max", "ev2 max", "上限", "最大值", "規格上限",
)
_UNIT_HDR_KEYS = ("unit", "units", "單位")
_DESC_HDR_KEYS = ("description", "desc", "method", "criteria", "remark", "note", "說明", "備註", "測試方法")

_SKIP_SHEET_TOKENS = ("cover", "history", "revision", "changelog", "readme", "index", "summary", "toc", "目錄", "修訂", "封面")


def _clean_num_str(val):
    """Formats numeric or string limit cleanly without IEEE754 float noise; blank / '-' / 'N/A' -> ''."""
    if val is None:
        return ""
    if isinstance(val, bool):
        return ""
    if isinstance(val, int):
        return str(val)
    if isinstance(val, float):
        if val != val:  # NaN
            return ""
        rounded = round(val, 6)
        if rounded == int(rounded):
            return str(int(rounded))
        return f"{rounded:g}"
    s = str(val).strip()
    if not s or s.lower() in ("n/a", "na", "none", "null", "-", "--", "tbd"):
        return ""
    try:
        f = float(s)
        if f != f:
            return ""
        # Preserve original string if cleanly formatted, otherwise trim float noise
        if re.fullmatch(r"[+-]?\d+(?:\.\d+)?", s):
            return s
        r = round(f, 6)
        return str(int(r)) if r == int(r) else f"{r:g}"
    except ValueError:
        return s


def _make_safe_var_name(raw_name, idx=1):
    """Produces a Centimani-safe alphanumeric variable name from an MTP item name."""
    s = str(raw_name or "").strip()
    ascii_toks = re.findall(r"[A-Za-z0-9]+", s)
    if ascii_toks:
        joined = "_".join(ascii_toks)
        if joined[0].isdigit():
            joined = "MTP_" + joined
        return joined[:28]
    return f"MTP_Item_{idx:02d}"


def _score_col_header(hdr_text, keywords):
    hl = re.sub(r"[\s_\-]+", " ", str(hdr_text or "").strip().lower())
    if not hl:
        return 0
    best = 0
    for kw in keywords:
        if hl == kw:
            best = max(best, 100)
        elif kw in hl:
            best = max(best, 60 + len(kw))
    return best


def _guess_mapping_from_headers(headers):
    """Guesses 0-based column indices for item_col, dl_col, ul_col, unit_col, desc_col."""
    mapping = {"item_col": None, "dl_col": None, "ul_col": None, "unit_col": None, "desc_col": None}
    used_cols = set()

    def _pick(key_name, kw_list, allow_reuse=False):
        best_c = None
        best_sc = 0
        for ci, h in enumerate(headers):
            if not allow_reuse and ci in used_cols:
                continue
            sc = _score_col_header(h, kw_list)
            if sc > best_sc:
                best_sc = sc
                best_c = ci
        if best_c is not None and best_sc > 0:
            mapping[key_name] = best_c
            used_cols.add(best_c)

    _pick("dl_col", _DL_HDR_KEYS)
    _pick("ul_col", _UL_HDR_KEYS)
    _pick("item_col", _ITEM_HDR_KEYS)
    _pick("unit_col", _UNIT_HDR_KEYS)
    _pick("desc_col", _DESC_HDR_KEYS)

    # Fallback: if item_col still unset, pick first non-empty text header not already chosen for DL/UL
    if mapping["item_col"] is None:
        for ci, h in enumerate(headers):
            if ci not in used_cols and str(h or "").strip():
                mapping["item_col"] = ci
                break
    return mapping


def _detect_header_row(rows):
    """Scans first 25 rows to locate the best header row (returns 0-based index, mapping)."""
    best_idx = 0
    best_score = -1
    best_map = {"item_col": 0, "dl_col": None, "ul_col": None, "unit_col": None, "desc_col": None}
    for r_i, row in enumerate(rows[:25]):
        strs = [str(c).strip() if c is not None else "" for c in row]
        non_empty = [s for s in strs if s]
        if len(non_empty) < 2:
            continue
        m = _guess_mapping_from_headers(strs)
        score = 0
        if m["item_col"] is not None:
            score += 3
        if m["dl_col"] is not None:
            score += 4
        if m["ul_col"] is not None:
            score += 4
        if m["unit_col"] is not None:
            score += 1
        if m["desc_col"] is not None:
            score += 1
        if score > best_score:
            best_score = score
            best_idx = r_i
            best_map = m
    return best_idx, best_map


def inspect_mtp_excel(xlsx_path, sheet_name="", header_row=None, mapping=None):
    """
    Loads an MTP Excel file, detects sheets, header row, and columns,
    and parses candidate test items with lower/upper limits.
    """
    if not xlsx_path or not os.path.exists(xlsx_path):
        raise FileNotFoundError(f"找不到 MTP Excel 檔案：{xlsx_path}")

    wb = _safe_load_workbook(xlsx_path, data_only=True)
    try:
        sheet_names = list(wb.sheetnames)
        if not sheet_names:
            raise ValueError("MTP Excel 檔案內沒有任何工作表")

        sel_sheet = sheet_name if (sheet_name and sheet_name in sheet_names) else ""
        if not sel_sheet:
            for sn in sheet_names:
                sn_l = sn.lower()
                if not any(tok in sn_l for tok in _SKIP_SHEET_TOKENS):
                    sel_sheet = sn
                    break
            if not sel_sheet:
                sel_sheet = sheet_names[0]

        ws = wb[sel_sheet]
        raw_rows = _read_bounded_rows(ws, max_col=30, max_empty_streak=30, hard_limit=2000)
        if not raw_rows:
            return {
                "file_path": xlsx_path,
                "file_name": os.path.basename(xlsx_path),
                "sheets": sheet_names,
                "selected_sheet": sel_sheet,
                "header_row": 1,
                "columns": [],
                "guessed_mapping": {"item_col": 0, "dl_col": None, "ul_col": None, "unit_col": None, "desc_col": None},
                "items": [],
            }

        det_idx, det_map = _detect_header_row(raw_rows)
        if header_row is not None and int(header_row) >= 1 and (int(header_row) - 1) < len(raw_rows):
            hdr_0 = int(header_row) - 1
            hdr_strs = [str(c).strip() if c is not None else "" for c in raw_rows[hdr_0]]
            det_map = _guess_mapping_from_headers(hdr_strs)
        else:
            hdr_0 = det_idx
            hdr_strs = [str(c).strip() if c is not None else "" for c in raw_rows[hdr_0]]

        eff_map = dict(det_map)
        if isinstance(mapping, dict):
            for k in ("item_col", "dl_col", "ul_col", "unit_col", "desc_col"):
                if k in mapping and mapping[k] not in ("", None, -1, "-1"):
                    eff_map[k] = int(mapping[k])
                elif k in mapping and mapping[k] in ("", None, -1, "-1"):
                    eff_map[k] = None

        max_cols = max((len(r) for r in raw_rows[:hdr_0 + 5]), default=1)
        columns = []
        for ci in range(max_cols):
            cname = hdr_strs[ci] if ci < len(hdr_strs) else ""
            columns.append({
                "idx": ci,
                "col_letter": get_column_letter(ci + 1),
                "name": cname or f"欄 {get_column_letter(ci + 1)}",
            })

        item_col = eff_map.get("item_col")
        dl_col = eff_map.get("dl_col")
        ul_col = eff_map.get("ul_col")
        unit_col = eff_map.get("unit_col")
        desc_col = eff_map.get("desc_col")

        items = []
        seen_vars = {}
        for r_off, row in enumerate(raw_rows[hdr_0 + 1:], start=hdr_0 + 2):
            if item_col is None or item_col >= len(row):
                continue
            item_raw = str(row[item_col] or "").strip() if row[item_col] is not None else ""
            if not item_raw:
                continue
            # Skip repeated header rows inside tables
            if hdr_strs and item_col < len(hdr_strs) and item_raw.lower() == hdr_strs[item_col].lower():
                continue

            dl_val = _clean_num_str(row[dl_col] if (dl_col is not None and dl_col < len(row)) else None)
            ul_val = _clean_num_str(row[ul_col] if (ul_col is not None and ul_col < len(row)) else None)
            unit_val = str(row[unit_col] or "").strip() if (unit_col is not None and unit_col < len(row) and row[unit_col] is not None) else ""
            desc_val = str(row[desc_col] or "").strip() if (desc_col is not None and desc_col < len(row) and row[desc_col] is not None) else ""

            base_var = _make_safe_var_name(item_raw, idx=len(items) + 1)
            cnt = seen_vars.get(base_var, 0) + 1
            seen_vars[base_var] = cnt
            var_name = base_var if cnt == 1 else f"{base_var}_{cnt}"

            # Suggest best TestID using item_raw + desc_val
            q_tid = f"{item_raw} {desc_val}".strip()
            t_hits = search_test_ids(q_tid, limit=1, generic_only=True)
            rec_tid = t_hits[0]["test_id"] if t_hits else "B7PL025"

            # Infer Centimani Validation value type (%d for pure ints, %f otherwise)
            val_type = "%f"
            if dl_val and ul_val and re.fullmatch(r"[+-]?\d+", dl_val) and re.fullmatch(r"[+-]?\d+", ul_val):
                if any(k in item_raw.lower() for k in ("count", "id", "len", "code", "gpio", "channel")):
                    val_type = "%d"

            items.append({
                "idx": len(items),
                "row_num": r_off,
                "item_name": item_raw,
                "var_name": var_name,
                "dl": dl_val,
                "ul": ul_val,
                "has_limit": bool(dl_val != "" or ul_val != ""),
                "unit": unit_val,
                "desc": desc_val,
                "val_type": val_type,
                "test_id": rec_tid,
            })

        return {
            "file_path": xlsx_path,
            "file_name": os.path.basename(xlsx_path),
            "sheets": sheet_names,
            "selected_sheet": sel_sheet,
            "header_row": hdr_0 + 1,
            "columns": columns,
            "guessed_mapping": eff_map,
            "items": items,
        }
    finally:
        wb.close()


def build_builder_blocks_from_mtp(mtp_items):
    """
    Converts parsed MTP items into visual Builder stack blocks compatible with create_block_builder.js.
    - Items with limits become `var_check` blocks (pre-populated with title, var_name, dl, ul, val_type, test_id)
      so they compile cleanly into :CheckLimit + TestID in exported TestFlow.xlsx.
    - Items without numeric limits become `tbd_stub` placeholder blocks with Title & Description ready to fill.
    """
    blocks = []
    for it in (mtp_items or []):
        item_name = str(it.get("item_name") or "").strip()
        if not item_name:
            continue
        var_name = str(it.get("var_name") or _make_safe_var_name(item_name)).strip()
        dl = str(it.get("dl") or "").strip()
        ul = str(it.get("ul") or "").strip()
        unit = str(it.get("unit") or "").strip()
        desc = str(it.get("desc") or "").strip()
        val_type = str(it.get("val_type") or "%f").strip()
        test_id = str(it.get("test_id") or "B7PL025").strip() or "B7PL025"

        if dl != "" or ul != "":
            dl_eff = dl if dl != "" else "-99999"
            ul_eff = ul if ul != "" else "99999"
            blocks.append({
                "kind": "var_check",
                "configured": True,
                "config": {
                    "post_delay_enabled": False,
                    "post_delay_sec": "0.5",
                    "title": item_name,
                    "var_name": var_name,
                    "check_mode": "limit",
                    "val_type": val_type,
                    "dl": dl_eff,
                    "ul": ul_eff,
                    "expect_str": "PASS",
                    "use_ini_var": False,
                    "test_id": test_id,
                    "mtp_unit": unit,
                    "mtp_desc": desc,
                },
            })
        else:
            note_parts = [p for p in (f"MTP 測項：{item_name}", f"單位：{unit}" if unit else "", desc) if p]
            blocks.append({
                "kind": "tbd_stub",
                "configured": True,
                "config": {
                    "post_delay_enabled": False,
                    "post_delay_sec": "0.5",
                    "phase_role": "normal",
                    "title": item_name,
                    "note": "｜".join(note_parts),
                    "test_id": test_id,
                },
            })
    return blocks


def _norm_tokens(text):
    return [t for t in re.findall(r"[a-z0-9]+|[\u4e00-\u9fff]+", str(text or "").lower()) if len(t) >= 2]


def _match_mtp_item(row_var, row_desc, row_title, mtp_items):
    """Finds the best matching MTP item for a Station row's variable/description/title."""
    rv_norm = re.sub(r"[^a-z0-9]", "", str(row_var or "").lower())
    rd_clean = re.sub(r"^(?:dut|pc|op|dmm|led|audio)#-#", "", str(row_desc or ""), flags=re.I).strip()
    row_blob = f"{row_var} {rd_clean} {row_title}".strip().lower()
    row_toks = set(_norm_tokens(row_blob))

    best_item = None
    best_score = 0
    for it in mtp_items:
        if not (it.get("dl") != "" or it.get("ul") != ""):
            continue
        iname = str(it.get("item_name") or "").strip()
        ivar = str(it.get("var_name") or "").strip()
        iv_norm = re.sub(r"[^a-z0-9]", "", ivar.lower())
        in_norm = re.sub(r"[^a-z0-9]", "", iname.lower())

        score = 0
        if rv_norm and (rv_norm == iv_norm or rv_norm == in_norm):
            score = 100
        else:
            m_toks = set(_norm_tokens(f"{iname} {ivar}"))
            if row_toks and m_toks:
                inter = row_toks & m_toks
                if inter:
                    jaccard = len(inter) / max(1, len(m_toks))
                    score = int(round(jaccard * 78))
                    if rv_norm and rv_norm in in_norm:
                        score = max(score, 85)
            seq = int(round(SequenceMatcher(None, (rd_clean or row_var).lower(), iname.lower()).ratio() * 65))
            score = max(score, seq)

        if score > best_score:
            best_score = score
            best_item = it

    return (best_item, best_score) if best_score >= 52 else (None, 0)


def plan_mtp_limit_sync(workspace, station_name, mtp_items):
    """
    Matches existing Station Sheet Validation / :CheckLimit rows against parsed MTP limits.
    Returns diff rows showing current (DL, UL) vs MTP (DL, UL) and whether values changed.
    """
    steps = (workspace or {}).get("stations", {}).get(station_name) or []
    diffs = []
    cur_title = ""

    for r_idx, step in enumerate(steps):
        if str(step.get("Title") or "").strip():
            cur_title = str(step.get("Title") or "").strip()
        s_send = str(step.get("Send") or "").strip()
        s_val = str(step.get("Validation") or "").strip()
        s_desc = str(step.get("Description") or "").strip()
        s_mode = str(step.get("ExecMode") or "").strip()
        if s_mode == "6":
            continue

        # 1) Check Validation column: (Var,%f,DL,UL) or multi-line
        if s_val and not s_send.lower().startswith(":checklimit"):
            m_vals = list(re.finditer(r"\(\s*([A-Za-z0-9_]+)\s*,\s*(%[a-zA-Z0-9]+)\s*,\s*([^,)]*)\s*,\s*([^)]*)\s*\)", s_val))
            for mv in m_vals:
                vname, vfmt, old_dl, old_ul = mv.group(1).strip(), mv.group(2).strip(), mv.group(3).strip(), mv.group(4).strip()
                if vfmt.lower() in ("%s", "%len"):
                    continue
                matched, sc = _match_mtp_item(vname, s_desc, cur_title, mtp_items)
                if not matched:
                    continue
                new_dl = matched["dl"] if matched["dl"] != "" else (old_dl or "-99999")
                new_ul = matched["ul"] if matched["ul"] != "" else (old_ul or "99999")
                changed = (new_dl != old_dl or new_ul != old_ul)
                diffs.append({
                    "diff_id": f"val_{r_idx}_{vname}",
                    "row_idx": r_idx,
                    "excel_row": r_idx + 2,
                    "title": cur_title,
                    "description": s_desc,
                    "target_field": "Validation",
                    "var_name": vname,
                    "val_fmt": vfmt,
                    "mtp_item_name": matched["item_name"],
                    "match_score": sc,
                    "old_dl": old_dl,
                    "old_ul": old_ul,
                    "new_dl": new_dl,
                    "new_ul": new_ul,
                    "changed": changed,
                })

        # 2) Check :CheckLimit,"*(Var)","DL","UL","%f"
        m_cl = re.match(
            r'^(:CheckLimit\s*,\s*"\*\(([^)]+)\)"\s*,\s*")([^"]*)("\s*,\s*")([^"]*)("\s*,\s*"[^"]*"\s*)$',
            s_send,
            re.I,
        )
        if m_cl:
            vname = m_cl.group(2).strip()
            old_dl = m_cl.group(3).strip()
            old_ul = m_cl.group(5).strip()
            matched, sc = _match_mtp_item(vname, s_desc, cur_title, mtp_items)
            if matched:
                new_dl = matched["dl"] if matched["dl"] != "" else (old_dl or "-99999")
                new_ul = matched["ul"] if matched["ul"] != "" else (old_ul or "99999")
                changed = (new_dl != old_dl or new_ul != old_ul)
                diffs.append({
                    "diff_id": f"cl_{r_idx}_{vname}",
                    "row_idx": r_idx,
                    "excel_row": r_idx + 2,
                    "title": cur_title,
                    "description": s_desc,
                    "target_field": "Send",
                    "var_name": vname,
                    "val_fmt": "%f",
                    "mtp_item_name": matched["item_name"],
                    "match_score": sc,
                    "old_dl": old_dl,
                    "old_ul": old_ul,
                    "new_dl": new_dl,
                    "new_ul": new_ul,
                    "changed": changed,
                })

    return {
        "station": station_name,
        "total_matched": len(diffs),
        "changed_count": sum(1 for d in diffs if d["changed"]),
        "diffs": diffs,
    }


def apply_mtp_limit_sync(workspace, station_name, approved_updates):
    """
    Applies user-approved MTP Limit updates onto Station steps and logs modified cells
    for bright-yellow export highlighting.
    """
    steps = (workspace or {}).get("stations", {}).get(station_name) or []
    mod_cells = workspace.setdefault("_modified_cells", [])
    applied = 0

    for upd in (approved_updates or []):
        r_idx = upd.get("row_idx")
        if not isinstance(r_idx, int) or not (0 <= r_idx < len(steps)):
            continue
        step = steps[r_idx]
        t_field = str(upd.get("target_field") or "").strip()
        vname = str(upd.get("var_name") or "").strip()
        new_dl = str(upd.get("new_dl") or "").strip()
        new_ul = str(upd.get("new_ul") or "").strip()
        mtp_nm = str(upd.get("mtp_item_name") or vname).strip()

        if t_field == "Validation":
            old_val = str(step.get("Validation") or "")
            pat = re.compile(
                rf"(\(\s*{re.escape(vname)}\s*,\s*(%[a-zA-Z0-9]+)\s*,\s*)([^,)]*)(\s*,\s*)([^)]*)(\s*\))"
            )
            if pat.search(old_val):
                new_val = pat.sub(rf"\g<1>{new_dl}\g<4>{new_ul}\g<6>", old_val, count=1)
                if new_val != old_val:
                    step["Validation"] = new_val
                    mod_cells.append({
                        "sheet": station_name,
                        "row": r_idx + 2,
                        "col_name": "Validation",
                        "old": old_val,
                        "new": new_val,
                        "note": f"MTP Limit 同步 ({mtp_nm}): {upd.get('old_dl')}~{upd.get('old_ul')} -> {new_dl}~{new_ul}",
                    })
                    applied += 1
        elif t_field == "Send":
            old_send = str(step.get("Send") or "")
            m_cl = re.match(
                r'^(:CheckLimit\s*,\s*"\*\([^)]+\)"\s*,\s*")([^"]*)("\s*,\s*")([^"]*)("\s*,\s*"[^"]*"\s*)$',
                old_send,
                re.I,
            )
            if m_cl:
                new_send = f"{m_cl.group(1)}{new_dl}{m_cl.group(3)}{new_ul}{m_cl.group(5)}"
                if new_send != old_send:
                    step["Send"] = new_send
                    mod_cells.append({
                        "sheet": station_name,
                        "row": r_idx + 2,
                        "col_name": "Send",
                        "old": old_send,
                        "new": new_send,
                        "note": f"MTP Limit 同步 ({mtp_nm}): {upd.get('old_dl')}~{upd.get('old_ul')} -> {new_dl}~{new_ul}",
                    })
                    applied += 1

    return applied
