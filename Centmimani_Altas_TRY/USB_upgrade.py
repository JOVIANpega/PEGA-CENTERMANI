"""USB_upgrade.py - drive SigmaStar "USB Factory Tool" to flash a USB Mass Storage device.

Flow: launch/attach tool -> set firmware -> Mode=Manual -> select "USB Mass Storage Device"
in the USB tree -> Start -> wait 100% -> close "USB upgrade completed!" -> print PASS.

Settings come from USB_upgrade.json (next to this program, created if missing):
    {"tool_path": "D:\\...\\exe\\USB_Factory_Tool_1.0.0.13.exe",
     "image_path": "D:\\...\\exe\\USBImage_xxx_Signed.bin"}
Optional keys (see DEFAULT_CONFIG): mode, device_text, port, wait_device_sec,
upgrade_timeout_sec, success_text, dismiss_windows_popups, dismiss_during_upgrade, dismiss_after_pass_sec, minimize_on_pass,
windows_popup_titles,
main_title, control_ids. Relative paths are relative to the JSON file's folder.
Command-line options override the JSON values.

Usage:
    py -3.11 USB_upgrade.py [firmware.bin] [--config X.json] [--port 1-4-2] [--timeout 600]
Exit code: 0 = PASS, 1 = FAIL.
"""
import argparse
import json
import locale
import os
import re
import subprocess
import sys
import time
import warnings

warnings.filterwarnings("ignore")  # pywinauto warns when 64-bit Python drives a 32-bit app

import win32api
import win32con
import win32gui
import win32process
from pywinauto import Application, Desktop, findwindows
from pywinauto.controls.hwndwrapper import HwndWrapper

HERE = os.path.dirname(os.path.abspath(sys.executable if getattr(sys, "frozen", False) else __file__))
CONFIG_FILE = os.path.join(HERE, "USB_upgrade.json")

DEFAULT_CONFIG = {
    "tool_path": os.path.join(HERE, "exe", "USB_Factory_Tool_1.0.0.13.exe"),
    "image_path": os.path.join(HERE, "exe", "USBImage_ATLAS_MFG_0.1.023_1_f5bcd0b_Signed.bin"),
    "mode": "Manual",
    "device_text": "USB Mass Storage Device",
    "port": "",
    "wait_device_sec": 60,
    "upgrade_timeout_sec": 600,
    "success_text": "completed",
    "dismiss_windows_popups": True,
    "dismiss_during_upgrade": False,  # False: leave popups open while flashing, close them all after
    "minimize_on_pass": True,
    "dismiss_after_pass_sec": 15,
    "windows_popup_titles": ["Microsoft Windows", "插入磁片", "Insert disk", "Insert Disk",
                             "位置無法使用", "Location is not available"],
    "main_title": r"USB Factory Tool V.*",
    # Control IDs of the main dialog (found with pywinauto inspection)
    "control_ids": {
        "start": 1000, "stop": 1001, "browse": 1002, "list": 1010, "tree": 1016,
        "mode": 1021, "firmware": 1023, "success": 1025, "failure": 1027,
    },
}

CFG = DEFAULT_CONFIG
ID = DEFAULT_CONFIG["control_ids"]

if hasattr(sys.stdout, "reconfigure"):
    if sys.stdout.isatty():
        sys.stdout.reconfigure(errors="replace")
    else:
        # piped to station software: write the system code page (Big5 on zh-TW) that it decodes
        sys.stdout.reconfigure(encoding=locale.getpreferredencoding(False), errors="replace")


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


class UpgradeError(Exception):
    pass


def load_config(path):
    """Read the JSON config over the defaults; write a default file (the two paths) if it does not exist."""
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))
    if not os.path.isfile(path):
        with open(path, "w", encoding="utf-8") as f:
            json.dump({k: DEFAULT_CONFIG[k] for k in ("tool_path", "image_path")}, f, ensure_ascii=False, indent=4)
        log(f"Created default config: {path}")
        return cfg
    try:
        with open(path, encoding="utf-8-sig") as f:
            user = json.load(f)
    except ValueError as e:
        raise UpgradeError(f"Bad JSON in {path}: {e}")
    cfg["control_ids"].update(user.pop("control_ids", {}))
    cfg.update(user)
    log(f"Config: {path}")
    return cfg


def resolve(path, base):
    """Relative paths in the config are relative to the config file's folder."""
    return os.path.abspath(path if os.path.isabs(path) else os.path.join(base, path))


def same_path(a, b):
    return os.path.normcase(os.path.normpath(a)) == os.path.normcase(os.path.normpath(b))


def wait_until(func, timeout, interval=0.3):
    end = time.time() + timeout
    while time.time() < end:
        result = func()
        if result:
            return result
        time.sleep(interval)
    return None


# ---------------------------------------------------------------- tool start / attach
def patch_config_ini(exe, firmware):
    ini = os.path.join(os.path.dirname(exe), "config.ini")
    if not os.path.isfile(ini):
        return
    with open(ini, encoding="mbcs", errors="replace") as f:
        text = f.read()
    new = re.sub(r"(?im)^binFileName=.*$", lambda m: "binFileName=" + firmware, text, count=1)
    if new != text:
        with open(ini, "w", encoding="mbcs") as f:
            f.write(new)
        log(f"config.ini binFileName -> {firmware}")


def connect_or_launch(exe, firmware):
    title = CFG["main_title"]
    try:
        app = Application(backend="win32").connect(title_re=title, class_name="#32770", timeout=1)
        log("Attached to running USB Factory Tool")
    except Exception:
        if not os.path.isfile(exe):
            raise UpgradeError(f"Tool not found: {exe}")
        patch_config_ini(exe, firmware)
        log(f"Launching {exe}")
        # Detach the tool from this process: the packaged exe (PyInstaller onefile) kills its
        # job's processes when it exits, which would close the tool right after PASS.
        flags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
        try:
            subprocess.Popen([exe], cwd=os.path.dirname(exe), close_fds=True,
                             creationflags=flags | subprocess.CREATE_BREAKAWAY_FROM_JOB)
        except OSError:  # job does not allow breakaway
            subprocess.Popen([exe], cwd=os.path.dirname(exe), close_fds=True, creationflags=flags)
        app = Application(backend="win32").connect(title_re=title, class_name="#32770", timeout=30)
    win = app.window(title_re=title, class_name="#32770")
    win.wait("exists ready", timeout=30)
    if win.is_minimized():
        win.restore()
    return app, win


# ---------------------------------------------------------------- firmware / mode / device
def find_file_dialog(pid, main_hwnd):
    for h in findwindows.find_windows(process=pid, class_name="#32770", top_level_only=True, visible_only=True):
        if h != main_hwnd:
            return HwndWrapper(h)
    return None


def set_firmware(app, win, firmware):
    fw_edit = win.child_window(control_id=ID["firmware"], class_name="Edit").wrapper_object()
    if same_path(fw_edit.window_text(), firmware):
        log(f"Firmware already selected: {firmware}")
        return
    log("Selecting firmware through the '...' dialog")
    win.child_window(control_id=ID["browse"], class_name="Button").wrapper_object().click()
    dlg = wait_until(lambda: find_file_dialog(app.process, win.handle), 10)
    if not dlg:
        raise UpgradeError("File dialog did not open")
    # File name box: Edit inside ComboBoxEx32(1148) on the Vista dialog, Edit(1148) on the old one
    name_edit = None
    for c in dlg.descendants():
        if c.class_name() == "Edit" and (c.control_id() == 1148 or c.parent().parent().control_id() == 1148):
            name_edit = c
            break
    if name_edit is None:
        raise UpgradeError("File name box not found in file dialog")
    name_edit.set_edit_text(firmware)
    dlg.send_message(win32con.WM_COMMAND, win32con.IDOK, 0)
    if not wait_until(lambda: not win32gui.IsWindow(dlg.handle), 5):
        raise UpgradeError("File dialog did not accept the firmware path")
    if not wait_until(lambda: same_path(fw_edit.window_text(), firmware), 5):
        raise UpgradeError(f"Firmware field shows '{fw_edit.window_text()}'")
    log(f"Firmware: {firmware}")


def set_mode(win, mode):
    combo = win.child_window(control_id=ID["mode"], class_name="ComboBox").wrapper_object()
    if combo.selected_text() != mode:
        combo.select(mode)  # also notifies the dialog with CBN_SELCHANGE
    if combo.selected_text() != mode:
        raise UpgradeError(f"Could not set Mode to {mode}")
    log(f"Mode: {mode}")


def find_device(win, port=None):
    tree = win.child_window(control_id=ID["tree"], class_name="SysTreeView32").wrapper_object()

    def walk(item):
        text = item.text()
        if CFG["device_text"] in text:
            m = re.search(r"\[Port:([\d-]+)\]", text)
            dev_id = m.group(1) if m else None
            if not port or dev_id == port:
                return item, dev_id, text
        for child in item.children():
            found = walk(child)
            if found:
                return found
        return None

    for root in tree.roots():
        found = walk(root)
        if found:
            return found
    return None


def select_device(win, port, wait):
    log(f"Waiting for '{CFG['device_text']}'" + (f" on port {port}" if port else "") + " in USB tree")
    found = wait_until(lambda: find_device(win, port), wait, 1)
    if not found:
        raise UpgradeError(f"No '{CFG['device_text']}' found in USB tree")
    item, dev_id, text = found
    item.ensure_visible()
    try:
        win.set_focus()
        item.click_input(where="text")
    except Exception:
        pass
    if not item.is_selected():
        item.select()
    if not item.is_selected():
        raise UpgradeError(f"Could not select '{text}'")
    log(f"Selected device: {text.strip()}")
    return dev_id


# ---------------------------------------------------------------- popups
def process_name(pid):
    h = win32api.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
    try:
        return os.path.basename(win32process.GetModuleFileNameEx(h, 0)).lower()
    finally:
        win32api.CloseHandle(h)


def dismiss_windows_popups():
    """Close Explorer's 'format disk' / 'insert disk' / 'location is not available' prompts that
    appear while the device re-enumerates. Uses WM_CLOSE, which is the Cancel/OK action - it never
    presses the Format button."""
    titles = tuple(CFG["windows_popup_titles"])
    closed = 0
    for w in Desktop(backend="win32").windows(class_name="#32770", visible_only=True):
        try:
            title = w.window_text()
            if not title.startswith(titles):
                continue
            if process_name(w.process_id()) != "explorer.exe":
                continue
            w.close()
            closed += 1
            log(f"Dismissed Windows popup: {title}")
        except Exception:
            pass
    return closed


def popup_text(dlg):
    texts = [c.window_text() for c in dlg.children() if c.class_name() == "Static" and c.window_text()]
    return " ".join(texts).strip() or dlg.window_text()


def close_popup(dlg):
    buttons = [c for c in dlg.children() if c.class_name() == "Button"]
    try:
        if buttons:
            buttons[0].click()  # 確定 / OK
        if not wait_until(lambda: not win32gui.IsWindow(dlg.handle), 2):
            dlg.close()
    except Exception:
        pass


# ---------------------------------------------------------------- run
def read_counter(win, name):
    try:
        return int(win.child_window(control_id=ID[name], class_name="Static").window_text())
    except Exception:
        return 0


def read_row(win, dev_id):
    lv = win.child_window(control_id=ID["list"], class_name="SysListView32").wrapper_object()
    for i in range(lv.item_count()):
        row = [lv.get_item(i, j).text() for j in range(lv.column_count())]
        if row and row[0] == dev_id:
            return row  # ID, Connection, Step, Progress, result
    return None


def click_start(win):
    start = win.child_window(control_id=ID["start"], class_name="Button").wrapper_object()
    stop = win.child_window(control_id=ID["stop"], class_name="Button").wrapper_object()
    if not wait_until(start.is_enabled, 5):
        raise UpgradeError("Start button is disabled")
    start.click()
    if not wait_until(lambda: not start.is_enabled() or stop.is_enabled(), 3):
        start.click_input()
        if not wait_until(lambda: not start.is_enabled() or stop.is_enabled(), 3):
            raise UpgradeError("Upgrade did not start")
    log("Start pressed")


def monitor(app, win, dev_id, timeout, dismiss):
    fail0 = read_counter(win, "failure")
    last = None
    end = time.time() + timeout
    while time.time() < end:
        if dismiss:
            dismiss_windows_popups()

        popup = find_file_dialog(app.process, win.handle)
        if popup:
            text = popup_text(popup)
            log(f"Tool popup: {text}")
            close_popup(popup)
            return CFG["success_text"].lower() in text.lower(), text

        try:
            row = read_row(win, dev_id)
        except Exception:
            row = None
        if row and row != last:
            log("  ".join(f"{k}={v}" for k, v in zip(("id", "conn", "step", "progress", "result"), row)))
            last = row

        if read_counter(win, "failure") > fail0:
            # give the tool a moment to show its own message, then report
            popup = wait_until(lambda: find_file_dialog(app.process, win.handle), 3)
            text = popup_text(popup) if popup else "Failure counter increased"
            if popup:
                close_popup(popup)
            return False, text
        time.sleep(0.5)
    return False, f"Timeout after {timeout}s"


def minimize_tool(win, prev_hwnd):
    """Minimize the tool and give the foreground back to the window that had it before the run."""
    try:
        if not win.exists(timeout=1):
            log("USB Factory Tool window is already closed")
            return
        win.minimize()
        log("USB Factory Tool minimized")
        if prev_hwnd and prev_hwnd != win.handle and win32gui.IsWindow(prev_hwnd):
            win32gui.SetForegroundWindow(prev_hwnd)
    except Exception as e:
        log(f"Warning: could not minimize USB Factory Tool: {e!r}")


def start_popup_cleaner(config_path, seconds):
    """The device reboots after the upgrade, so Explorer prompts can still pop up after PASS.
    Close them from a detached background process, so PASS is reported without waiting."""
    cmd = [sys.executable] if getattr(sys, "frozen", False) else [sys.executable, os.path.abspath(__file__)]
    cmd += ["--config", config_path, "--cleanup-popups", str(seconds)]
    kw = dict(close_fds=True, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    flags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
    try:
        subprocess.Popen(cmd, creationflags=flags | subprocess.CREATE_BREAKAWAY_FROM_JOB, **kw)
    except OSError:  # job does not allow breakaway
        subprocess.Popen(cmd, creationflags=flags, **kw)
    log(f"Closing Windows popups for {seconds}s in background")


def close_leftover_popups():
    """Close every popup left open during the upgrade in one sweep."""
    try:
        n = dismiss_windows_popups()
        log(f"Closed {n} Windows popup(s) left from the upgrade")
    except Exception as e:
        log(f"Warning: could not close Windows popups: {e!r}")


def after_pass(win, prev_hwnd, dismiss, config_path):
    """Clean-up after PASS; nothing here may turn the result into FAIL."""
    try:
        if dismiss:
            close_leftover_popups()
        if CFG["minimize_on_pass"]:
            minimize_tool(win, prev_hwnd)
        if dismiss and CFG["dismiss_after_pass_sec"] > 0:
            start_popup_cleaner(config_path, CFG["dismiss_after_pass_sec"])
    except Exception as e:
        log(f"Warning: after-PASS clean-up failed: {e!r}")


def main():
    global CFG, ID
    ap = argparse.ArgumentParser(description="Flash firmware with SigmaStar USB Factory Tool (Manual mode)")
    ap.add_argument("firmware", nargs="?", help="firmware .bin path (default: 'image_path' in config)")
    ap.add_argument("--config", default=CONFIG_FILE, help="JSON config (default: %(default)s)")
    ap.add_argument("--exe", help="USB Factory Tool exe (overrides 'tool_path')")
    ap.add_argument("--port", help="only flash this tree port, e.g. 1-4-2 (overrides 'port')")
    ap.add_argument("--wait-device", type=int, help="seconds to wait for the device (overrides 'wait_device_sec')")
    ap.add_argument("--timeout", type=int, help="upgrade timeout in seconds (overrides 'upgrade_timeout_sec')")
    ap.add_argument("--no-dismiss", action="store_true", help="leave Windows format/insert-disk popups open")
    ap.add_argument("--dry-run", action="store_true", help="do everything except pressing Start")
    ap.add_argument("--cleanup-popups", type=float, metavar="SEC", help=argparse.SUPPRESS)  # background helper
    args = ap.parse_args()

    if args.cleanup_popups:
        CFG = load_config(os.path.abspath(args.config))
        end = time.time() + args.cleanup_popups
        while time.time() < end:
            dismiss_windows_popups()
            time.sleep(0.5)
        return 0

    prev_hwnd = win32gui.GetForegroundWindow()
    dismiss = False
    try:
        config_path = os.path.abspath(args.config)
        CFG = load_config(config_path)
        ID = CFG["control_ids"]
        base = os.path.dirname(config_path)

        firmware = os.path.abspath(args.firmware) if args.firmware else resolve(CFG["image_path"], base)
        exe = os.path.abspath(args.exe) if args.exe else resolve(CFG["tool_path"], base)
        port = args.port or CFG["port"]
        wait_device = args.wait_device or CFG["wait_device_sec"]
        timeout = args.timeout or CFG["upgrade_timeout_sec"]
        dismiss = CFG["dismiss_windows_popups"] and not args.no_dismiss

        if not os.path.isfile(firmware):
            raise UpgradeError(f"Firmware not found: {firmware}")
        app, win = connect_or_launch(exe, firmware)
        set_firmware(app, win, firmware)
        set_mode(win, CFG["mode"])
        dev_id = select_device(win, port, wait_device)
        if args.dry_run:
            log("Dry run: not pressing Start")
            if CFG["minimize_on_pass"]:
                minimize_tool(win, prev_hwnd)
            return 0
        ok0 = read_counter(win, "success")
        click_start(win)
        ok, text = monitor(app, win, dev_id, timeout, dismiss and CFG["dismiss_during_upgrade"])
        if ok and not wait_until(lambda: read_counter(win, "success") > ok0, 3):
            log("Warning: Successful counter did not increase")
        if not ok:
            raise UpgradeError(text)
    except Exception as e:
        log(f"ERROR: {e}")
        if "rights" in str(e).lower():
            log("USB Factory Tool is running as Administrator: run USB_upgrade as Administrator too, "
                "or close the tool and let USB_upgrade start it")
        if dismiss:
            close_leftover_popups()
        print("FAIL", flush=True)
        return 1
    after_pass(win, prev_hwnd, dismiss, config_path)
    print("PASS", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
