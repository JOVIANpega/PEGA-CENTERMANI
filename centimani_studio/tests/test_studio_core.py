# -*- coding: utf-8 -*-
"""
Automated regression tests for Centimani Studio core engines:
- golden_data (mother template + STANDARD_BLOCKS)
- script_doctor (NI-6009, FeasaLED, IQxel RF, UART->SSH, auto_fix)
- excel_engine (in-place patch preserving Mount + Marco + clean audit)
- ini_engine (System.ini SFIS/iPLAS & Global.ini COM/IP)
"""
import os
import sys
import tempfile
import shutil
import unittest
import openpyxl

STUDIO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if STUDIO_DIR not in sys.path:
    sys.path.insert(0, STUDIO_DIR)

from core.golden_data import get_golden_mother, STANDARD_BLOCKS
from core.script_doctor import (
    audit_workspace,
    auto_fix_workspace,
    insert_ni6009_block,
    insert_instrument_title_block,
    insert_rf_iqxel_block,
    update_comm_settings,
)
from core.excel_engine import export_workspace_to_excel, import_excel_to_workspace
from core.ini_engine import sync_and_generate_inis


class TestCentimaniStudioCore(unittest.TestCase):
    def setUp(self):
        self.tmp_dir = tempfile.mkdtemp(prefix="centimani_test_")

    def tearDown(self):
        shutil.rmtree(self.tmp_dir, ignore_errors=True)

    def test_golden_mother_and_blocks_clean(self):
        gm = get_golden_mother()
        self.assertIn("stations", gm)
        self.assertIn("instruments", gm)
        block_ids = [b["block_id"] for b in STANDARD_BLOCKS]
        self.assertIn("BLK_VOLT_NI6008_BATCH", block_ids)
        self.assertNotIn("BLK_VOLT_DIFF_SINGLE", block_ids)
        for b in STANDARD_BLOCKS:
            text = (b.get("name", "") + b.get("description", "")).upper()
            for proj in ("VALO360", "MU310", "KANGAROO"):
                self.assertNotIn(proj, text)

    def test_ni6009_insert_export_and_mount_sync(self):
        ws = get_golden_mother()
        st = list(ws["stations"].keys())[0]
        added = insert_ni6009_block(
            ws, st, mode="RSE", sample_ms="1000", dev_id="Dev1",
            title_name="Measure Voltage Test",
            channels=[{"ch": 0, "name": "VCC_5V", "dl": "4.75", "ul": "5.25"}]
        )
        self.assertGreaterEqual(added, 5)
        auto_fix_workspace(ws)
        out_xlsx = os.path.join(self.tmp_dir, "TestFlow.xlsx")
        export_workspace_to_excel(ws, out_xlsx)

        # Now test in-place patch mode preserves Instrument Mount
        ws_in = import_excel_to_workspace(out_xlsx)
        insert_ni6009_block(
            ws_in, st, mode="DIFF", sample_ms="1000", dev_id="Dev1",
            title_name="Measure 12V DIFF",
            channels=[{"ch": 1, "name": "VCC_12V", "dl": "11.40", "ul": "12.60"}]
        )
        auto_fix_workspace(ws_in)
        out_fixed = os.path.join(self.tmp_dir, "TestFlow_FIXED.xlsx")
        export_workspace_to_excel(ws_in, out_fixed)

        wb = openpyxl.load_workbook(out_fixed)
        ni_rows = [[c.value for c in r[:2]] for r in wb["Instrument"].iter_rows() if r[1].value == "NI6008"]
        wb.close()
        self.assertEqual(len(ni_rows), 1)
        self.assertIn(st, str(ni_rows[0][0] or ""))

        ws_re = import_excel_to_workspace(out_fixed)
        rep = audit_workspace(ws_re)
        self.assertEqual(rep["error_count"], 0)

    def test_feasa_led_custom_steps(self):
        ws = get_golden_mother()
        st = list(ws["stations"].keys())[0]
        added = insert_instrument_title_block(
            ws, st, "FeasaLED", "Check Green LED",
            custom_steps=[
                {"Instrument": "LED_Test", "Send": ":ObtainDevice", "ExecMode": "0", "Description": "LED#-#Obtain"},
                {"Instrument": "LED_Test", "Send": ':Dev.CaptureAndRead,"01"', "Ref": "$LED_Wave;\n$LED_Int", "Validation": "(LED_Wave,%f,515,535);\n(LED_Int,%f,1000,99999)", "ExecMode": "2:0", "Description": "LED#-#Check"},
                {"Instrument": "LED_Test", "Send": ":ReleaseDevice", "ExecMode": "3", "Description": "LED#-#Release"},
            ],
            globals_patch={"Settings": {"LED_AZ1": "COM17", "LED_Light1": "01"}}
        )
        self.assertEqual(added, 3)
        auto_fix_workspace(ws)
        rep = audit_workspace(ws)
        self.assertEqual(rep["error_count"], 0)
        self.assertEqual(ws["global_ini"]["Settings"].get("LED_AZ1"), "COM17")

    def test_rf_iqxel_block_and_marcos(self):
        ws = get_golden_mother()
        st = list(ws["stations"].keys())[0]
        added = insert_rf_iqxel_block(
            ws, st, "InstIQApiA", "WIFI RF Test",
            settings_str="192.168.100.254,1,2,1,60000,PathLoss.ini",
            tx_tests=[{"channel": "6", "bw": "20", "mcs": "7", "antenna": "1", "target_pwr": "15", "pwr_min": "13", "pwr_max": "17", "evm_min": "-50", "evm_max": "-28"}],
            rx_tests=[{"channel": "6", "bw": "20", "mcs": "7", "antenna": "1", "rx_level": "-59"}]
        )
        self.assertEqual(added, 2)
        self.assertIn("WIFI Tx MCS", ws["marcos"])
        self.assertIn("WIFI Rx MCS", ws["marcos"])
        self.assertEqual(len(ws["marcos"]["WIFI Tx MCS"]), 21)
        self.assertEqual(len(ws["marcos"]["WIFI Rx MCS"]), 22)
        auto_fix_workspace(ws)
        rep = audit_workspace(ws)
        self.assertEqual(rep["error_count"], 0)

    def test_sfis_iplas_and_comm_settings(self):
        ws = get_golden_mother()
        st = list(ws["stations"].keys())[0]
        ws["stations"][st].append({
            "Index": "001", "Phase": "1", "Title": "0,UART Test,3", "Marco": "",
            "Instrument": "", "Switch": "", "Send": ':Connect,"UART"', "Reply": "0",
            "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "",
            "Waiting": "", "ExecMode": "1", "Description": "Open UART", "TestID": "B7PL025"
        })
        ws["stations"][st].append({
            "Index": "002", "Phase": "", "Title": "", "Marco": "",
            "Instrument": "", "Switch": "", "Send": "UART@cat /etc/version", "Reply": "@#",
            "EndPrompt": "", "Ref": "", "Validation": "", "Prompt": "",
            "Waiting": "", "ExecMode": "1", "Description": "Read FW", "TestID": "VSCH026"
        })
        ws["system_ini"] = {
            "SFIS_Enable": "1",
            "SFIS_WebLink": "http://172.18.125.49/SFISWebService/SFISTSPWebService.asmx,2",
            "iPLAS_Enable": "1",
            "iPLAS_Site": "PCQ",
        }
        conv = update_comm_settings(ws, dut_ur1="COM9", dut_ip1="192.168.50.10", convert_uart_to_ssh=True, target_sheet=st)
        self.assertEqual(conv, 2)
        sys_ini, glb_ini = sync_and_generate_inis(ws, "TestFlow.xlsx", self.tmp_dir)
        with open(sys_ini, encoding="utf-8") as f_sys:
            sys_txt = f_sys.read()
        with open(glb_ini, encoding="utf-8") as f_glb:
            glb_txt = f_glb.read()
        self.assertIn("SFIS_Enable=1", sys_txt)
        self.assertIn("172.18.125.49", sys_txt)
        self.assertIn("iPLAS_Site=PCQ", sys_txt)
        self.assertIn("DUT_UR1=COM9", glb_txt)
        self.assertIn("DUTIP_1=192.168.50.10", glb_txt)

    def test_marco_import_inplace_export_and_dry_run(self):
        from desktop_app import convert_workspace_to_dry_run
        from core.golden_data import get_active_tic_info
        ws = get_golden_mother()
        st = list(ws["stations"].keys())[0]
        auto_fix_workspace(ws)
        base_xlsx = os.path.join(self.tmp_dir, "BaseNoMarco.xlsx")
        export_workspace_to_excel(ws, base_xlsx)

        # Import existing Excel and insert RF IQxel block (which adds Marco sheets in-place)
        ws_in = import_excel_to_workspace(base_xlsx)
        insert_rf_iqxel_block(
            ws_in, st, "InstIQApiA", "WIFI RF Test",
            tx_tests=[{"channel": "6", "bw": "20", "mcs": "7", "antenna": "1", "target_pwr": "15", "pwr_min": "13", "pwr_max": "17", "evm_min": "-50", "evm_max": "-28"}],
            rx_tests=[{"channel": "6", "bw": "20", "mcs": "7", "antenna": "1", "rx_level": "-59"}]
        )
        auto_fix_workspace(ws_in)
        fixed_xlsx = os.path.join(self.tmp_dir, "BaseWithMarco_FIXED.xlsx")
        export_workspace_to_excel(ws_in, fixed_xlsx)

        # Re-import and verify Marco sheets are parsed as list of dicts and work with Dry-Run
        ws_re = import_excel_to_workspace(fixed_xlsx)
        self.assertIn("WIFI Tx MCS", ws_re["marcos"])
        self.assertIsInstance(ws_re["marcos"]["WIFI Tx MCS"], list)
        self.assertEqual(len(ws_re["marcos"]["WIFI Tx MCS"]), 21)

        dry_ws = convert_workspace_to_dry_run(ws_re)
        self.assertEqual(dry_ws["marcos"]["WIFI Tx MCS"][0]["ExecMode"], "0")

        tic_info = get_active_tic_info()
        self.assertGreater(tic_info["count"], 5000)

    def test_phase_order_detection_and_block_sorter(self):
        from core.block_sorter import (
            extract_station_blocks,
            reorder_station_blocks,
        )
        ws = get_golden_mother()
        st = "MB"
        ws["stations"][st] = [
            {"Index": "001", "Phase": "2", "Title": "Load", "Send": ':SetVal,"$sEth_MAC","AABBCC"', "Ref": "", "Validation": "", "ExecMode": "0", "Description": "Set MAC", "TestID": "B7PL025"},
            {"Index": "002", "Phase": "3", "Title": "WaitBoot", "Send": ':Delay,"3000"', "Ref": "", "Validation": "", "ExecMode": "0", "Description": "Wait", "TestID": "B7PL025"},
            {"Index": "003", "Phase": "12", "Title": "Software reboot", "Send": 'LAN@@reboot', "Ref": "", "Validation": "", "ExecMode": "0", "Description": "Reboot", "TestID": "B7PL025"},
            {"Index": "004", "Phase": "", "Title": "", "Send": ':Delay,"1000"', "Ref": "", "Validation": "", "ExecMode": "0", "Description": "Substep", "TestID": "B7PL025"},
            {"Index": "005", "Phase": "4", "Title": "CheckVersion", "Send": ':Compare,"$sEth_MAC"', "Ref": "", "Validation": "", "ExecMode": "0", "Description": "Use MAC", "TestID": "B7PL025"},
            {"Index": "006", "Phase": "97", "Title": "Teardown", "Send": ':Disconnect,"LAN"', "Ref": "", "Validation": "", "ExecMode": "3", "Description": "End", "TestID": "B7PL025"},
        ]
        rep = audit_workspace(ws)
        issues = rep.get("phase_order_issues", [])
        self.assertEqual(len(issues), 1)
        self.assertEqual(issues[0]["title"], "CheckVersion")
        self.assertIn("倒退", issues[0]["reason"])

        # Reorder so Software reboot (idx 2) goes after CheckVersion (idx 3), and auto-renumber Phase
        res = reorder_station_blocks(ws, st, [0, 1, 3, 2, 4], auto_renumber_phase=True)
        self.assertEqual(res["dep_warnings"], [])
        rep_after = audit_workspace(ws)
        self.assertEqual(rep_after.get("phase_order_issues", []), [])
        phases_after = [r["Phase"] for r in ws["stations"][st] if r["Phase"]]
        self.assertEqual(phases_after, ["1", "2", "3", "4", "97"])

        # Now test variable dependency warning if producer (Load, now idx 0) is moved after consumer (CheckVersion, now idx 2)
        res_bad = reorder_station_blocks(ws, st, [1, 2, 0, 3, 4], auto_renumber_phase=True)
        self.assertEqual(len(res_bad["dep_warnings"]), 1)
        self.assertIn("$sEth_MAC", res_bad["dep_warnings"][0])


        # Test active_sheet setting and light-blue Phase highlight in export_workspace_to_excel
        import openpyxl, tempfile
        with tempfile.TemporaryDirectory() as tmp_dir:
            out_test_xlsx = os.path.join(tmp_dir, "test_active_sheet.xlsx")
            export_workspace_to_excel(ws, out_test_xlsx, active_sheet="MB")
            wb_check = openpyxl.load_workbook(out_test_xlsx)
            self.assertEqual(wb_check.active.title, "MB")
            self.assertTrue(wb_check["MB"].views.sheetView[0].tabSelected)
            self.assertFalse(wb_check["Properties"].views.sheetView[0].tabSelected)
            # Reordered Phase blocks (rows 4, 5, 6 in Excel) should have lighter pastel-blue fill (E8F4FD)
            fill_r4 = wb_check["MB"].cell(row=4, column=2).fill.start_color.rgb
            self.assertIn("E8F4FD", str(fill_r4))
            wb_check.close()

    def test_layer1_npoi_traps_acoustic_rst_and_ver165(self):
        import zipfile
        from core.golden_data import UTILITY_VER165_APIS, analyze_workspace_test_ids

        ws = get_golden_mother(project_name="ACOUSTIC99", station_name="ACOUSTIC_TEST")
        st = "ACOUSTIC_TEST"

        # 1. Insert Acoustic RST.dll SubDevice block and verify 0 Error / 0 Warning
        added = insert_instrument_title_block(ws, st, "RST", "MIC_SPL_Test", dl_val="55.0", ul_val="95.0")
        self.assertGreaterEqual(added, 6)
        sends = [r.get("Send", "") for r in ws["stations"][st]]
        self.assertTrue(any(':ObtainSubDevice,"RST"' in s for s in sends))
        self.assertTrue(any(":sDev.Goto" in s for s in sends))
        self.assertTrue(any(':sDev.TSCommand,"Start,5000"' in s for s in sends))
        self.assertTrue(any(':sDev.TSEnd,"10000"' in s for s in sends))
        self.assertTrue(any(":ReleaseSubDevice" in s for s in sends))

        auto_fix_workspace(ws)
        rep_rst = audit_workspace(ws)
        self.assertEqual(rep_rst["error_count"], 0)
        self.assertEqual(rep_rst["warning_count"], 0)

        # 2. Export and check NPOI compliance (sharedStrings.xml present, 0 inlineStr, all Station cells str + '@')
        ws["stations"][st][1]["Reply"] = "@0.0.0.14a"
        out_xlsx = os.path.join(self.tmp_dir, "Acoustic_RST.xlsx")
        export_workspace_to_excel(ws, out_xlsx, active_sheet=st)
        with zipfile.ZipFile(out_xlsx, "r") as z:
            self.assertIn("xl/sharedStrings.xml", z.namelist())
            for nm in z.namelist():
                if nm.startswith("xl/worksheets/sheet") and nm.endswith(".xml"):
                    self.assertNotIn(b't="inlineStr"', z.read(nm))
        wb = openpyxl.load_workbook(out_xlsx)
        ws_xl = wb[st]
        for r in range(2, ws_xl.max_row + 1):
            for c in range(1, 17):
                cell = ws_xl.cell(row=r, column=c)
                if cell.value is not None:
                    self.assertIsInstance(cell.value, str)
                    self.assertEqual(cell.number_format, "@")
        wb.close()

        # 3. Verify 3 new Script Doctor field-trap checks (A1 Index_NNN, redundant :CheckLimit SPC CSV trap, loose @# trap)
        ws_trap = get_golden_mother(project_name="TRAP99", station_name="TRAP_ST")
        ws_trap["_station_headers_a1"] = {"TRAP_ST": "-01"}
        ws_trap["stations"]["TRAP_ST"] = [
            {"Index": "000", "Phase": "0", "Title": "0,Init,1", "Send": ':ShowISN,"10"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#ISN", "TestID": "B7PL025"},
            {"Index": "001", "Phase": "", "Title": "", "Send": ":SfCheckRoute", "Reply": "0", "ExecMode": "8", "Description": "SFIS#-#Route", "TestID": "B7PL025"},
            {"Index": "002", "Phase": "1", "Title": "0,SPC Trap Test,1", "Send": 'TCP1@diag mic 1', "Reply": "@#", "EndPrompt": "", "Ref": "$MIC_V", "Validation": "(MIC_V,%f,10,90)", "Prompt": "", "ExecMode": "1", "Description": "DUT#-#Mic1", "TestID": "ADOT009"},
            {"Index": "003", "Phase": "", "Title": "", "Send": ':CheckLimit,"*(MIC_V)","10","90","%f"', "Reply": "0", "ExecMode": "1", "Description": "DUT#-#Dup Check", "TestID": "ADOT009"},
            {"Index": "004", "Phase": "", "Title": "", "Send": 'TCP1@wget http://1.2.3.4/fw.bin', "Reply": "@#", "EndPrompt": "", "Prompt": "", "ExecMode": "1", "Description": "DUT#-#Download FW", "TestID": "IPIO01D"},
            {"Index": "005", "Phase": "97", "Title": "1,End,1", "Send": ':Disconnect,"UART"', "Reply": "0", "ExecMode": "3", "Description": "PC#-#End", "TestID": "B7PL025"},
        ]
        rep_trap = audit_workspace(ws_trap)
        err_txt = "\n".join(rep_trap["errors"])
        warn_txt = "\n".join(rep_trap["warnings"])
        self.assertIn("Index_NNN", err_txt)
        self.assertIn("SPC CSV", warn_txt)
        self.assertIn("寬鬆 '@#'", warn_txt)
        auto_fix_workspace(ws_trap)
        self.assertEqual(ws_trap["_station_headers_a1"]["TRAP_ST"], "Index_006")

        # 4. Verify Ver1.65 APIs, INI [Python] + iPLAS v2.0 keys, and OP Visual vs Physical Confirmation TestID rule
        self.assertGreaterEqual(len(UTILITY_VER165_APIS), 15)
        self.assertTrue(any(row.get("Name") == "DAQ970A" for row in ws["instruments"]))
        ini_out = os.path.join(self.tmp_dir, "ini_out")
        sys_p, _ = sync_and_generate_inis(ws, "Acoustic_RST.xlsx", ini_out)
        with open(sys_p, "r", encoding="utf-8") as sf:
            sys_ini_txt = sf.read()
        self.assertIn("[Python]", sys_ini_txt)
        self.assertIn("iPLAS_ConvertErrorCode=", sys_ini_txt)
        self.assertIn("iPLAS_ShowDialog=", sys_ini_txt)

        ws_op = get_golden_mother(project_name="OPCHK", station_name="OP_ST")
        ws_op["stations"]["OP_ST"] = [
            {"Index": "000", "Phase": "1", "Title": "0,OP Checks,1", "Send": ':ShowImageConfirmBox,"Check Red LED","OK"', "Description": "OP#-#Check Red LED", "TestID": "B7PL025"},
            {"Index": "001", "Phase": "", "Title": "", "Send": ':ShowConfirmBox,"Unplug Cable and UART","OK"', "Description": "OP#-#Unplug Cable and UART", "TestID": "B7PL025"},
        ]
        tid_res = analyze_workspace_test_ids(ws_op, target_station="OP_ST")
        rows_by_idx = {r["row_idx"]: r for r in tid_res["all_rows"]}
        self.assertEqual(rows_by_idx[0]["reason_code"], "generic_placeholder")
        self.assertEqual(rows_by_idx[1]["row_status"], "control_skip")

    def test_layer2_mtp_import_and_limit_sync(self):
        from core.mtp_engine import (
            inspect_mtp_excel,
            build_builder_blocks_from_mtp,
            plan_mtp_limit_sync,
            apply_mtp_limit_sync,
        )
        from core.block_builder_engine import build_workspace_from_sequence

        # Build sample MTP Excel with Cover sheet + Acoustic sheet (with IEEE754 float noise and one-sided limits)
        mtp_xlsx = os.path.join(self.tmp_dir, "Sample_MTP_v3.0.xlsx")
        wb = openpyxl.Workbook()
        ws_cov = wb.active
        ws_cov.title = "Cover_History"
        ws_cov.append(["Revision", "Date", "Author"])
        ws_cov.append(["v3.0", "2026-12-01", "Kevin"])

        ws_ac = wb.create_sheet("Acoustic")
        ws_ac.append(["Arlo Ziris MTP Specification"])
        ws_ac.append(["No", "Test Item", "Lower Limit", "Upper Limit", "Unit", "Description"])
        ws_ac.append(["1", "SPK_FR_1600", 96.757000000001, 112.757, "dBSPL", "Speaker 1.6kHz FR"])
        ws_ac.append(["2", "VCC_5V", 4.75, 5.25, "V", "5V Rail Voltage"])
        ws_ac.append(["3", "MIC_THD_1K", None, 3.0, "%", "THD Upper Limit Only"])
        ws_ac.append(["4", "UART Check Prompt", None, None, "", "Manual verification placeholder"])
        wb.save(mtp_xlsx)
        wb.close()

        # 1. Inspect auto-skips Cover_History and detects Acoustic + columns
        info = inspect_mtp_excel(mtp_xlsx)
        self.assertEqual(info["selected_sheet"], "Acoustic")
        self.assertEqual(info["header_row"], 2)
        self.assertEqual(len(info["items"]), 4)
        self.assertEqual(info["items"][0]["dl"], "96.757")
        self.assertEqual(info["items"][2]["dl"], "")
        self.assertEqual(info["items"][2]["ul"], "3")

        # 2. Convert MTP items to 0->1 Builder blocks and compile a real Station sheet
        mtp_blocks = build_builder_blocks_from_mtp(info["items"])
        self.assertEqual(len(mtp_blocks), 4)
        self.assertEqual(mtp_blocks[0]["kind"], "var_check")
        self.assertEqual(mtp_blocks[3]["kind"], "tbd_stub")

        seq = (
            [{"kind": "start", "config": {"project": "MTP100", "station": "ACOUSTIC", "dut_count": 1}}]
            + [{"kind": "isn", "config": {"enable_scan": True, "isn_len": 3}}]
            + [{"kind": "sfis_route", "config": {"sfis_mode": "offline", "use_phase0": True}}]
            + mtp_blocks
            + [{"kind": "teardown", "config": {"teardown_mode": "97_only"}}]
        )
        ws_built = get_golden_mother("MTP100", "ACOUSTIC")
        build_workspace_from_sequence(ws_built, "ACOUSTIC", seq, {"isn_length": 3}, lambda *_a, **_k: [])
        auto_fix_workspace(ws_built)
        rep_built = audit_workspace(ws_built)
        self.assertEqual(rep_built["error_count"], 0)
        sends_built = [r.get("Send", "") for r in ws_built["stations"]["ACOUSTIC"]]
        self.assertTrue(any("SPK_FR_1600" in s and "96.757" in s and "112.757" in s for s in sends_built))

        # 3. 1->N Limit Sync against both Validation and :CheckLimit
        ws_edit = get_golden_mother("EDIT100", "MB")
        ws_edit["stations"]["MB"] = [
            {"Index": "000", "Phase": "0", "Title": "0,Init,1", "Send": ':ShowISN,"10"', "Reply": "0", "ExecMode": "0", "Description": "PC#-#ISN", "TestID": "B7PL025"},
            {"Index": "001", "Phase": "", "Title": "", "Send": ":SfCheckRoute", "Reply": "0", "ExecMode": "8", "Description": "SFIS#-#Route", "TestID": "B7PL025"},
            {"Index": "002", "Phase": "1", "Title": "0,Audio & Power,1", "Send": ':Dev.Measure,"1"', "Ref": "$SPK_FR_1600", "Validation": "(SPK_FR_1600,%f,90.0,105.0)", "ExecMode": "1", "Description": "Audio#-#SPK FR 1600", "TestID": "ADOT001"},
            {"Index": "003", "Phase": "", "Title": "", "Send": ':CheckLimit,"*(VCC_5V)","4.50","5.50","%f"', "Reply": "0", "ExecMode": "1", "Description": "Power#-#Check 5V", "TestID": "BRPW024"},
            {"Index": "004", "Phase": "97", "Title": "1,End,1", "Send": ':Disconnect,"UART"', "Reply": "0", "ExecMode": "3", "Description": "PC#-#End", "TestID": "B7PL025"},
        ]
        plan = plan_mtp_limit_sync(ws_edit, "MB", info["items"])
        self.assertEqual(plan["total_matched"], 2)
        self.assertEqual(plan["changed_count"], 2)
        applied = apply_mtp_limit_sync(ws_edit, "MB", plan["diffs"])
        self.assertEqual(applied, 2)
        self.assertEqual(ws_edit["stations"]["MB"][2]["Validation"], "(SPK_FR_1600,%f,96.757,112.757)")
        self.assertIn('"4.75","5.25"', ws_edit["stations"]["MB"][3]["Send"])
        self.assertEqual(len(ws_edit.get("_modified_cells", [])), 2)

        # 4. Acoustic RST Builder block + Ver1.65 Utility actions
        seq_rst = [
            {"kind": "start", "config": {"project": "ACOU101", "station": "ACOU", "dut_count": 1}},
            {"kind": "isn", "config": {"enable_scan": True, "isn_len": 3}},
            {"kind": "sfis_route", "config": {"sfis_mode": "offline", "use_phase0": True}},
            {"kind": "acoustic_rst", "config": {"title": "MIC 1kHz SPL", "ts_phase": "RECMIC1K", "ret_var": "SPL_1K", "dl": "60.0", "ul": "95.0"}},
            {"kind": "dll_call", "config": {"dll_mode": "utility", "util_action": "imei_chk", "imei_mode": "veyIMEI", "src_expr": "*(ISN)"}},
            {"kind": "dll_call", "config": {"dll_mode": "utility", "util_action": "crc16", "chk_type": "CRC16MBHL", "src_expr": "*(rawData)", "var_name": "gCRC"}},
            {"kind": "teardown", "config": {"teardown_mode": "97_only"}},
        ]
        ws_rst_b = get_golden_mother("ACOU101", "ACOU")
        build_workspace_from_sequence(ws_rst_b, "ACOU", seq_rst, {"isn_length": 3}, lambda *_a, **_k: [])
        auto_fix_workspace(ws_rst_b)
        rep_rst_b = audit_workspace(ws_rst_b)
        self.assertEqual(rep_rst_b["error_count"], 0)
        sends_r = "\n".join(r.get("Send", "") for r in ws_rst_b["stations"]["ACOU"])
        self.assertIn(':ObtainSubDevice,"RST"', sends_r)
        self.assertIn(':Utility.IMEIAPI,"veyIMEI","*(ISN)"', sends_r)
        self.assertIn(':Utility.sChkSum,"CRC16MBHL","*(rawData)"', sends_r)
        self.assertEqual(ws_rst_b["global_ini"]["Scripts"].get("TS_Phase"), "RECMIC1K")

        # 5. [v0.8.102] New blocks (psu_ps2005, telnet_login, feasa_led) + Rule 12 Script Doctor traps
        seq_102 = [
            {"kind": "start", "config": {"project": "ZIRIS102", "station": "RGB", "dut_count": 1}},
            {"kind": "isn", "config": {"enable_scan": True, "isn_len": 3}},
            {"kind": "sfis_route", "config": {"sfis_mode": "offline", "use_phase0": True}},
            {"kind": "psu_ps2005", "config": {"title": "PSU 5V", "voltage": "5", "current": "4", "measure_curr": True, "curr_var": "bootCurr"}},
            {"kind": "telnet_login", "config": {"title": "Telnet Login", "conn_name": "TCP1", "login_user": "root"}},
            {"kind": "feasa_led", "config": {"title": "LED Color", "driver_mode": "devuart", "channel": "01", "wave_dl": "515", "wave_ul": "545"}},
            {"kind": "teardown", "config": {"teardown_mode": "97_only"}},
        ]
        ws_102 = get_golden_mother("ZIRIS102", "RGB")
        build_workspace_from_sequence(ws_102, "RGB", seq_102, {"isn_length": 3}, lambda *_a, **_k: [])
        auto_fix_workspace(ws_102)
        rep_102 = audit_workspace(ws_102)
        self.assertEqual(rep_102["error_count"], 0)
        sends_102 = "\n".join(r.get("Send", "") for r in ws_102["stations"]["RGB"])
        self.assertIn(':sDev.SetON,"5","4"', sends_102)
        self.assertIn("TCP1@root\\r\\n", sends_102)
        self.assertIn(':sDev.Send,"getwavelength01,1"', sends_102)
        self.assertEqual(ws_102["global_ini"]["Settings"].get("GPIB2005"), "GPIB0::4::INSTR")

        # Rule 12 traps: getallwavelength, DevUart :sDev.Sent mismatch, relative Utility.CMD without {0}, SSH ISP@ on TCP-only DUT
        ws_r12 = get_golden_mother("R12TRAP", "ZST")
        ws_r12["duts"] = [{
            "DUT Name": "R12TRAP$ZST", "Station": "ZST,1",
            "Connection1 (Type,Name,ConnectString)": '"TCP","TCP1","*$(PCIP_1),*$(DUTIP_1),23,60000,10000"',
        }]
        ws_r12["instruments"] = [
            {"Mount": "ZST", "Name": "DevUart", "Sub": "1", "ControlDLL": "DevUart.dll", "Functions": "DevUart", "Settings": "*$(FEASA_COM),57600", "Version": "1.0.0.0"}
        ]
        ws_r12["stations"]["ZST"] = [
            {"Index": "000", "Phase": "0", "Title": "0,Init,1", "Send": ':ShowISN,"10"', "Reply": "0", "ExecMode": "0", "TestID": "B7PL025"},
            {"Index": "001", "Phase": "", "Title": "", "Send": ":SfCheckRoute", "Reply": "0", "ExecMode": "8", "TestID": "B7PL025"},
            {"Index": "002", "Phase": "1", "Title": "0,Traps,1", "Send": 'ISP@cat /etc/ver', "Reply": "@#", "ExecMode": "1", "TestID": "IOET17N"},
            {"Index": "003", "Phase": "", "Title": "", "Send": ':sDev.Sent,"getallwavelength,1"', "Reply": "@", "ExecMode": "1", "TestID": "IOLE015"},
            {"Index": "004", "Phase": "", "Title": "", "Send": ':Utility.CMD,".\\Tools\\parse.exe","out.txt","on"', "Reply": "0", "ExecMode": "1", "TestID": "B7PL025"},
            {"Index": "005", "Phase": "97", "Title": "1,End,1", "Send": ':Disconnect,"TCP1"', "Reply": "0", "ExecMode": "3", "TestID": "B7PL025"},
        ]
        rep_r12 = audit_workspace(ws_r12)
        err_r12 = "\n".join(rep_r12["errors"])
        warn_r12 = "\n".join(rep_r12["warnings"])
        self.assertIn("Telnet", err_r12)
        self.assertIn("getallwavelength", warn_r12)
        self.assertIn(":sDev.Sent", warn_r12)
        self.assertIn("{0}", warn_r12)


if __name__ == "__main__":
    unittest.main()
