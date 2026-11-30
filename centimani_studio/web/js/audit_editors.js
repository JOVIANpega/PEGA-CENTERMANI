// 4-Card Horizontal Accordion Hub + Dedicated Full-Page Editors (Build v0.6.2)
// Layer 1 (Hub): 4 Horizontal Accordion Cards (01 System.ini | 02 Global.ini | 03 Excel Station & ISN | 04 Excel Instrument Mount)
// Layer 2 (Full-Page): Clicking any card opens a clean full-width dedicated editor page with [⬅ 返回 4 格設定入口] and a single clear Save/Export action.

let AUDIT_GLOBAL_TAB = 'hub'; // 'hub' | 'system' | 'global' | 'station_isn' | 'inst_com'

const SFIS_FACTORY_PRESETS = [
  {
    id: 'PXD_DEFAULT',
    label: '🇹🇼 台灣 / PXD 通用域名 (pxd-sftsp-n3.sfis.pegatroncorp.com)',
    weblink: 'http://pxd-sftsp-n3.sfis.pegatroncorp.com/SFISWebService/SFISTSPWebService.asmx',
    site: 'DC'
  },
  {
    id: 'PTB_BATAM',
    label: '🇮🇩 巴淡廠 PTB (10.176.33.13/...,2,ErrorMapping.el)',
    weblink: 'http://10.176.33.13/SFISWebService/SFISTSPWebService.asmx,2,ErrorMapping.el',
    alt_weblink: 'http://10.176.33.13/SFISWebService/SFISTSPWebService.asmx,2',
    site: 'PTB'
  },
  {
    id: 'PCQ_CHONGQING',
    label: '🇨🇳 重慶廠 PCQ (172.18.125.49/...,2,ErrorMapping.el)',
    weblink: 'http://172.18.125.49/SFISWebService/SFISTSPWebService.asmx,2,ErrorMapping.el',
    alt_weblink: 'http://172.18.125.49/SFISWebService/SFISTSPWebService.asmx,2',
    site: 'PCQ'
  },
  {
    id: 'PSZ_SUZHOU_1',
    label: '🇨🇳 蘇州廠-1 PSZ (172.24.248.17/...,2,ErrorMapping.el)',
    weblink: 'http://172.24.248.17/SFISWebService/SFISTSPWebService.asmx,2,ErrorMapping.el',
    alt_weblink: 'http://172.24.248.17/SFISWebService/SFISTSPWebService.asmx,2',
    site: 'PSZ'
  },
  {
    id: 'PSZ_SUZHOU_2',
    label: '🇨🇳 蘇州廠-2 PSZ (172.24.255.113/...,2,ErrorMapping.el)',
    weblink: 'http://172.24.255.113/SFISWebService/SFISTSPWebService.asmx,2,ErrorMapping.el',
    alt_weblink: 'http://172.24.255.113/SFISWebService/SFISTSPWebService.asmx,2',
    site: 'PSZ'
  },
  {
    id: 'PSZ_SUZHOU_LOT5',
    label: '🇨🇳 蘇州廠 Lot5 PSZ (172.24.248.15/...,2,ErrorMapping.el)',
    weblink: 'http://172.24.248.15/SFISWebService/SFISTSPWebService.asmx,2,ErrorMapping.el',
    alt_weblink: 'http://172.24.248.15/SFISWebService/SFISTSPWebService.asmx,2',
    site: 'PSZ'
  }
];

const DEFAULT_SYSTEM_INI_TEMPLATE = {
  SFIS_Enable: '0',
  SFIS_LinkIPLAS: '0',
  SFIS_TSP: 'PEGA,2',
  SFIS_WebLink: 'http://pxd-sftsp-n3.sfis.pegatroncorp.com/SFISWebService/SFISTSPWebService.asmx',
  iPLAS_Enable: '0',
  iPLAS_Site: 'DC',
  iPLAS_ProjectName: 'PEGA_PROJECT',
  DebugMode: '1',
  RetryCount: '3',
  CSVReport_Enable: '1',
  IpFinder_Enable: '0'
};

function _normalizeSystemIni(ws) {
  if (!ws) return {};
  ws.system_ini = ws.system_ini || {};
  const proj = ws.project_name || 'PEGA_PROJECT';
  const defaults = Object.assign({}, DEFAULT_SYSTEM_INI_TEMPLATE, {
    SFIS_TSP: (proj.slice(0, 6) || 'PEGA') + ',2',
    iPLAS_ProjectName: proj
  });
  Object.keys(defaults).forEach(k => {
    if (ws.system_ini[k] === undefined || ws.system_ini[k] === null) {
      ws.system_ini[k] = defaults[k];
    } else {
      ws.system_ini[k] = String(ws.system_ini[k]);
    }
  });
  return ws.system_ini;
}

function snapshotOriginalInis(ws) {
  if (!ws) return;
  _normalizeSystemIni(ws);
  STATE.origGlobalIni = JSON.parse(JSON.stringify(ws.global_ini || { Settings: {}, Scripts: {} }));
  STATE.origSystemIni = JSON.parse(JSON.stringify(ws.system_ini || {}));
  STATE.iniSessionBeforeTexts = null;
  STATE.iniPostSaveDiffState = null;
  STATE.lastIsnLen = null;
  STATE.lastIsnPat = null;
}

function _ensureIniSnapshots(ws) {
  if (!ws) return;
  _normalizeSystemIni(ws);
  if (!STATE.origGlobalIni) {
    STATE.origGlobalIni = JSON.parse(JSON.stringify(ws.global_ini || { Settings: {}, Scripts: {} }));
  }
  if (!STATE.origSystemIni) {
    STATE.origSystemIni = JSON.parse(JSON.stringify(ws.system_ini || {}));
  }
}

function _getSystemIniSection(key) {
  if (/^SFIS_/i.test(key)) return 'SFIS';
  if (/^iPLAS_/i.test(key)) return 'iPLAS';
  if (/^CSVReport_/i.test(key)) return 'CSVReport';
  if (/^IpFinder_/i.test(key)) return 'IpFinder';
  return 'System';
}

function _describeSystemKey(k) {
  const map = {
    SFIS_Enable: 'SFIS 產線過站總開關',
    SFIS_LinkIPLAS: 'SFIS 連動上傳 iPLAS',
    SFIS_TSP: 'SFIS 站別與路由代碼',
    SFIS_WebLink: 'SFIS 廠區伺服器網址',
    iPLAS_Enable: 'iPLAS 數據上傳開關',
    iPLAS_Site: 'iPLAS 廠區代碼',
    iPLAS_ProjectName: 'iPLAS 專案名稱',
    DebugMode: '除錯模式 (1=免簽章調試, 0=正式量產)',
    DeviceSemaphore: '共用儀器信號量 (1=跨槽互斥, 0=多槽併發靠 SubDev 同步)',
    RobotMode: '機械手臂連動開關 (1=啟用自動手臂, 0=手動測試)',
    IndividualScanBarCode: '各槽獨立掃碼開關 (1=獨立掃描)',
    RetryCount: '測項失敗自動重測次數',
    CSVReport_Enable: '自動產出 CSV 報表',
    IpFinder_Enable: 'IpFinder 自動搜尋開關',
    TestItemCodeFile: '官方測項代碼表檔名'
  };
  return map[k] || 'System.ini 系統參數';
}

function _describeGlobalVar(k) {
  if (/^PCIP_/i.test(k)) return '電腦端網卡 IP';
  if (/^DUTIP_/i.test(k)) return '待測物 DUT 連線 IP';
  if (/^GoldenIP/i.test(k)) return 'Golden 伺服器 IP';
  if (/^DUT_UR/i.test(k)) return '待測物 UART COM Port';
  if (/^PCUART_fixture/i.test(k)) return '氣動治具控制 COM Port';
  if (/^PCUART/i.test(k)) return '電腦端序列埠 COM Port';
  if (/^DAQ_|^NI6008/i.test(k)) return 'NI-6008/6009 電壓卡代號';
  if (/^LED_AZ/i.test(k)) return 'FeasaLED 分析儀 COM Port';
  if (/^LED_Light/i.test(k)) return 'FeasaLED 光纖通道號';
  if (/^DUT_Login/i.test(k)) return 'SSH / Console 登入帳號';
  if (/^LOAD_/i.test(k)) return '多槽位啟用開關 (true/false)';
  if (/^DEVID_/i.test(k)) return 'SFIS 機台設備編號';
  if (/^FW_VERSION|^MFG_WIFI/i.test(k)) return '目標韌體版本號';
  if (/^sfisSKU|^Product_SKU/i.test(k)) return '機種 SKU 料號';
  if (/^Boot_Delay/i.test(k)) return '開機等待延遲 (ms)';
  if (/^TitleStatus$/i.test(k)) return 'Title 執行旗標 (0=執行, 2=略過)';
  if (/^DelayTimeExe$/i.test(k)) return 'Delay 執行開關 (1=執行, 6=略過)';
  if (/^AULAB$/i.test(k)) return 'AutLabs 上報開關 (1=啟用, 6=略過)';
  if (/^(SPT|LOCKTEST|RL|Debug_MAC|Debug_UUID|LEDOff_Verify)$/i.test(k)) return '測項段開關旗標';
  return '腳本自訂變數';
}

function _collectIniDiffEntries(origObj, currObj, fileLabel) {
  const entries = [];
  if (fileLabel === 'System.ini') {
    const oFlat = origObj || {};
    const cFlat = currObj || {};
    const keys = Array.from(new Set([...Object.keys(oFlat), ...Object.keys(cFlat)]));
    keys.forEach(k => {
      if (typeof cFlat[k] === 'object' && cFlat[k] !== null) return;
      const oldVal = oFlat[k] !== undefined ? String(oFlat[k]) : null;
      const newVal = cFlat[k] !== undefined ? String(cFlat[k]) : null;
      const isAdded = (oldVal === null && newVal !== null);
      const isModified = (oldVal !== null && newVal !== null && oldVal !== newVal);
      const isChanged = isAdded || isModified;
      entries.push({
        file: 'System.ini',
        section: _getSystemIniSection(k),
        key: k,
        desc: _describeSystemKey(k),
        oldVal: oldVal === null ? '(新增)' : oldVal,
        newVal: newVal === null ? '' : newVal,
        isAdded,
        isModified,
        isChanged
      });
    });
  } else {
    const sections = Array.from(new Set([
      ...Object.keys(origObj || {}),
      ...Object.keys(currObj || {})
    ]));
    sections.forEach(sec => {
      const oSec = (origObj && origObj[sec]) || {};
      const cSec = (currObj && currObj[sec]) || {};
      if (typeof oSec !== 'object' || typeof cSec !== 'object') return;
      const keys = Array.from(new Set([...Object.keys(oSec), ...Object.keys(cSec)]));
      keys.forEach(k => {
        const oldVal = oSec[k] !== undefined ? String(oSec[k]) : null;
        const newVal = cSec[k] !== undefined ? String(cSec[k]) : null;
        const isAdded = (oldVal === null && newVal !== null);
        const isModified = (oldVal !== null && newVal !== null && oldVal !== newVal);
        const isChanged = isAdded || isModified;
        entries.push({
          file: 'Global.ini',
          section: sec,
          key: k,
          desc: _describeGlobalVar(k),
          oldVal: oldVal === null ? '(新增)' : oldVal,
          newVal: newVal === null ? '' : newVal,
          isAdded,
          isModified,
          isChanged
        });
      });
    });
  }
  return entries;
}

function _explainChangeByAi(e, ws) {
  const k = e.key;
  const nv = String(e.newVal).trim();
  const ov = String(e.oldVal).trim();
  if (k === 'SFIS_WebLink') {
    const matched = SFIS_FACTORY_PRESETS.find(p => p.weblink === nv || p.alt_weblink === nv);
    return `${_escAttr(e.desc)}：由 <code>${_escAttr(ov)}</code> ➔ 改為 <b>${matched ? matched.label : _escAttr(nv)}</b>`;
  }
  return `${_escAttr(e.desc)} (<code>${_escAttr(k)}</code>)：原本 <span style="color:#B91C1C;text-decoration:line-through;">${_escAttr(ov)}</span> ➔ 改為 <b style="color:#15803D;">${_escAttr(nv)}</b>`;
}

function _validateIniCorrectness(ws, allChanged) {
  const issues = [];
  const sys = (ws && ws.system_ini) || {};
  const gSet = (ws && ws.global_ini && ws.global_ini.Settings) || {};

  const curWebLink = String(sys.SFIS_WebLink || '').trim();
  const curSite = String(sys.iPLAS_Site || '').trim().toUpperCase();
  const matchedFactory = SFIS_FACTORY_PRESETS.find(p => p.weblink === curWebLink || p.alt_weblink === curWebLink);
  if (matchedFactory && matchedFactory.site !== curSite) {
    issues.push({
      level: 'warn',
      msg: `廠區代號提醒：SFIS 網址已選為 <b>${matchedFactory.label}</b>，建議將 <code>iPLAS_Site</code> 同步設為 <code>${matchedFactory.site}</code>（目前為 <code>${_escAttr(curSite)}</code>）。`,
      fixJs: `setSystemIniValueLive('iPLAS_Site', '${matchedFactory.site}', true)`,
      fixLabel: `🔧 同步設為 ${matchedFactory.site}`
    });
  }

  const sfisUrlChanged = allChanged.some(e => e.key === 'SFIS_WebLink' || e.key === 'SFIS_TSP');
  if (sfisUrlChanged && String(sys.SFIS_Enable).trim() === '0') {
    issues.push({
      level: 'warn',
      msg: `您修改了 SFIS 廠區網址或站別碼，但 <code>SFIS_Enable</code> 目前未打勾（關閉中），若要正式過站請勾選開啟。`,
      fixJs: `setSystemIniValueLive('SFIS_Enable', '1', true)`,
      fixLabel: `🔧 勾選開啟 SFIS_Enable`
    });
  }

  const dutIp = String(gSet.DUTIP_1 || '').trim();
  const pcIp = String(gSet.PCIP_1 || '').trim();
  const mDut = dutIp.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.(\d{1,3})$/);
  const mPc = pcIp.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.(\d{1,3})$/);
  if (mDut && mPc && mDut[1] !== mPc[1]) {
    const fixHost = mDut[2] === '100' ? '101' : '100';
    issues.push({
      level: 'warn',
      msg: `網段不同提醒：待測物 <code>DUTIP_1 (${_escAttr(dutIp)})</code> 與電腦 <code>PCIP_1 (${_escAttr(pcIp)})</code> 前三碼不同網段。`,
      fixJs: `setGlobalIniValueLive('Settings', 'PCIP_1', '${mDut[1]}.${fixHost}', true)`,
      fixLabel: `🔧 同步電腦 IP 為 ${mDut[1]}.${fixHost}`
    });
  }
  return issues;
}

function _recordPendingIniNotice(summaryText) {
  STATE.pendingInserts = STATE.pendingInserts || [];
  const existing = STATE.pendingInserts.find(p => p.inst === 'INI 設定微調');
  if (existing) {
    existing.summary = summaryText;
  } else {
    STATE.pendingInserts.push({
      sheet: 'Global.ini / System.ini',
      inst: 'INI 設定微調',
      summary: summaryText
    });
  }
  if (typeof updatePendingBar === 'function') updatePendingBar();
}

function applySfisFactoryPreset(presetId) {
  if (!STATE.workspace) return;
  _ensureIniSnapshots(STATE.workspace);
  const p = SFIS_FACTORY_PRESETS.find(x => x.id === presetId);
  if (!p) return;
  const sys = STATE.workspace.system_ini;
  sys.SFIS_WebLink = p.weblink;
  sys.iPLAS_Site = p.site;
  _recordPendingIniNotice(`切換廠區為 ${p.label}`);
  renderGlobalEditorPanel();
}

function applyAiPresetBundle(presetType) {
  if (!STATE.workspace) return;
  _ensureIniSnapshots(STATE.workspace);
  const sys = STATE.workspace.system_ini;
  const gSet = (STATE.workspace.global_ini && STATE.workspace.global_ini.Settings) || {};

  if (presetType === 'mp_sfis_on') {
    sys.SFIS_Enable = '1';
    sys.SFIS_LinkIPLAS = '1';
    sys.iPLAS_Enable = '1';
    sys.DebugMode = '0';
  } else if (presetType === 'eng_offline') {
    sys.SFIS_Enable = '0';
    sys.SFIS_LinkIPLAS = '0';
    sys.iPLAS_Enable = '0';
    sys.DebugMode = '1';
  } else if (presetType === 'sync_pc_ip') {
    const dutIp = String(gSet.DUTIP_1 || '').trim();
    const m = dutIp.match(/^(\d+\.\d+\.\d+)\.(\d+)$/);
    if (m) {
      gSet.PCIP_1 = `${m[1]}.${m[2] === '100' ? '101' : '100'}`;
    }
  }
  _recordPendingIniNotice('套用模式快捷設定');
  renderGlobalEditorPanel();
}

function setSystemIniValueLive(key, val, rerender = true) {
  if (!STATE.workspace) return;
  _ensureIniSnapshots(STATE.workspace);
  STATE.workspace.system_ini[key] = String(val);
  _recordPendingIniNotice(`System.ini: ${key}=${val}`);
  if (rerender) renderGlobalEditorPanel();
}

function setGlobalIniValueLive(sec, key, val, rerender = true) {
  if (!STATE.workspace) return;
  _ensureIniSnapshots(STATE.workspace);
  STATE.workspace.global_ini = STATE.workspace.global_ini || { Settings: {}, Scripts: {} };
  STATE.workspace.global_ini[sec] = STATE.workspace.global_ini[sec] || {};
  STATE.workspace.global_ini[sec][key] = String(val);
  _recordPendingIniNotice(`Global.ini [${sec}] ${key}=${val}`);
  if (rerender) renderGlobalEditorPanel();
}

function revertSingleIniKey(fileLabel, sec, key) {
  if (!STATE.workspace) return;
  _ensureIniSnapshots(STATE.workspace);
  if (fileLabel === 'System.ini') {
    if (STATE.origSystemIni && STATE.origSystemIni[key] !== undefined) {
      STATE.workspace.system_ini[key] = STATE.origSystemIni[key];
    }
  } else {
    if (STATE.origGlobalIni && STATE.origGlobalIni[sec] && STATE.origGlobalIni[sec][key] !== undefined) {
      STATE.workspace.global_ini[sec][key] = STATE.origGlobalIni[sec][key];
    } else if (STATE.workspace.global_ini && STATE.workspace.global_ini[sec]) {
      delete STATE.workspace.global_ini[sec][key];
    }
  }
  renderGlobalEditorPanel();
}

function revertAllIniChanges() {
  if (!STATE.workspace) return;
  _ensureIniSnapshots(STATE.workspace);
  STATE.workspace.global_ini = JSON.parse(JSON.stringify(STATE.origGlobalIni));
  STATE.workspace.system_ini = JSON.parse(JSON.stringify(STATE.origSystemIni));
  renderGlobalEditorPanel();
}

// Keep compatibility helpers for E2E verifier
function _renderIniStage1EditHtml(ws, usedVars) { return _renderSystemIniFullPageHtml(ws); }
function _renderIniStage2ReviewHtml(ws) { return _renderSystemIniFullPageHtml(ws); }

function _setActiveHubCard(key) {
  ['system', 'global', 'flow', 'jump', 'station_isn', 'tic'].forEach(k => {
    const el = document.getElementById('globalHubCard_' + k);
    if (el) el.classList.toggle('active', k === key);
  });
}

function _renderBackToHubBar(titleHtml, themeBg, themeBorder, rightHtml = '') {
  return `
    <div style="background:${themeBg}; border:1.5px solid ${themeBorder}; border-radius:8px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
        <button onclick="switchGlobalEditorTab('hub')" class="btn" style="padding:7px 15px; font-size:0.9rem; background:#1E293B; color:#FFFFFF; border:none; border-radius:7px; font-weight:900; box-shadow:0 2px 6px rgba(15,23,42,0.2); cursor:pointer;">
          ⬅ 返回編修主入口
        </button>
        <div style="font-weight:900; font-size:1.03rem; color:#0F172A; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${titleHtml}
        </div>
      </div>
      ${rightHtml ? `<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">${rightHtml}</div>` : ''}
    </div>
  `;
}

function _buildChangeConfirmBoxHtml(entries, ws) {
  const changed = entries.filter(e => e.isChanged);
  const issues = _validateIniCorrectness(ws, changed);
  if (changed.length === 0) {
    return '';
  }
  const listHtml = changed.map((e, idx) => `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:5px 10px; background:#FFFFFF; border:1px solid #FDE047; border-radius:5px;">
      <div style="font-size:0.83rem; color:#0F172A;">
        <b style="color:#854D0E;">#${idx + 1} [${_escAttr(e.file)}]</b> ${_explainChangeByAi(e, ws)}
      </div>
      <button onclick="revertSingleIniKey('${_escAttr(e.file)}','${_escAttr(e.section)}','${_escAttr(e.key)}')" class="btn" style="padding:2px 8px; font-size:0.85rem; background:#F8FAFC; color:#B91C1C; border:1px solid #FCA5A5; font-weight:700;">↩ 還原此項</button>
    </div>
  `).join('');

  const issueHtml = issues.map(iss => `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:6px 10px; background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:6px; margin-top:4px;">
      <span style="font-size:0.83rem; color:#92400E; font-weight:700;">⚠️ ${iss.msg}</span>
      ${iss.fixJs ? `<button onclick="${iss.fixJs}" class="btn" style="padding:3px 10px; font-size:0.8rem; background:#16A34A; color:#FFF; border:none; font-weight:800;">${iss.fixLabel}</button>` : ''}
    </div>
  `).join('');

  return `
    <div style="background:#FEF9C3; border:2px solid #EAB308; border-radius:8px; padding:10px 14px; display:flex; flex-direction:column; gap:6px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span style="font-weight:900; font-size:0.9rem; color:#713F12;">📝 本次已修改項目確認（共 ${changed.length} 處變更）：</span>
        <button onclick="revertAllIniChanges()" class="btn" style="padding:3px 10px; font-size:0.8rem; background:#FFFFFF; color:#B91C1C; border:1px solid #FCA5A5; font-weight:800;">↩ 全部取消還原</button>
      </div>
      ${listHtml}
      ${issueHtml}
    </div>
  `;
}

// =========================================================================
// 第一層：【6 張水平功能卡片入口頁】（完全仿照首頁 .acc-row / .acc-card）
// =========================================================================
function _renderGlobalHubAccordionHtml(ws, usedVars, usedInstRefs) {
  const sys = ws.system_ini || {};
  const gSet = (ws.global_ini && ws.global_ini.Settings) || {};
  const gScr = (ws.global_ini && ws.global_ini.Scripts) || {};
  const duts = ws.duts || [];
  const insts = ws.instruments || [];
  const stationKeys = Object.keys(ws.stations || {});
  const selEl = document.getElementById('editorSheetSel');
  const curStation = (selEl && selEl.value && ws.stations && ws.stations[selEl.value])
    ? selEl.value
    : ((STATE && STATE.activeSheetFilter && STATE.activeSheetFilter !== 'ALL' && ws.stations && ws.stations[STATE.activeSheetFilter])
        ? STATE.activeSheetFilter
        : (stationKeys[0] || ''));
  const curSteps = (curStation && ws.stations && ws.stations[curStation]) ? ws.stations[curStation] : [];
  const curPhases = new Set(curSteps.map(s => String(s.Phase || '').trim()).filter(Boolean)).size;

  const sModCount = _collectIniDiffEntries(STATE.origSystemIni, ws.system_ini, 'System.ini').filter(e => e.isChanged).length;
  const gModCount = _collectIniDiffEntries(STATE.origGlobalIni, ws.global_ini, 'Global.ini').filter(e => e.isChanged).length;

  const activeInstCount = insts.filter(inst => {
    const m = String(inst['Mount'] || '').trim();
    const nm = String(inst['Name'] || '').trim().toLowerCase();
    const fns = String(inst['Functions'] || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    return Boolean(m) || usedInstRefs.has(nm) || fns.some(f => usedInstRefs.has(f));
  }).length;

  let curIsnLen = '15';
  let curIsnBadge = '15 碼';
  if (duts.length > 0) {
    const k0 = _findKeyByPrefix(duts[0], 'ScanBarcode', 'ScanBarcode( {Name,Lengh,Pattern} )');
    const sb0 = _parseScanBarcode(duts[0][k0]);
    if (sb0.empty) {
      curIsnLen = '';
      curIsnBadge = '免掃條碼';
    } else if (sb0.simple) {
      curIsnLen = sb0.len;
      curIsnBadge = sb0.len ? (sb0.len.includes('*$(') ? sb0.len : `${sb0.len} 碼`) : '不限碼數';
    }
  }

  const matchedFactory = SFIS_FACTORY_PRESETS.find(fp => fp.weblink === String(sys.SFIS_WebLink || '').trim() || fp.alt_weblink === String(sys.SFIS_WebLink || '').trim());
  const factoryShort = matchedFactory ? matchedFactory.site : (sys.iPLAS_Site || 'DC');

  const stationOptsHtml = stationKeys.map(n => `<option value="${_escAttr(n)}" ${n === curStation ? 'selected' : ''}>${_escAttr(n)}</option>`).join('');
  const canDiff = stationKeys.length >= 2;
  const dutPortShort = _escAttr(gSet.DUT_UR1 || gSet.PCUART_1 || 'COM4');
  const fixPortShort = _escAttr(gSet.PCUART_fixture_1 || gSet.PCUART_fixture || 'COM8');

  const totalIniMod = sModCount + gModCount;
  return `
    <div style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div>
        <div style="font-weight:900; font-size:1.05rem; color:#0F172A;">🧭 腳本編修功能總覽（點選任一卡片進入修改）</div>
        <div style="font-size:0.83rem; color:#64748B;">所有設定已整併為 6 張寬版功能卡；右側選擇要調整流程與跳轉的目標測試站。</div>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:5px 10px;">
        <span style="font-size:0.86rem; font-weight:800; color:#1E293B;">🔍 編輯／檢視站別：</span>
        <select id="editorSheetSel" onchange="onEditorSheetChange()" style="padding:4px 9px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.88rem; font-weight:800; color:#0F172A; background:#FFFFFF;">${stationOptsHtml}</select>
        <button type="button" onclick="openStationDiffModal()" ${canDiff ? '' : 'disabled'} class="btn"
          data-pop-tip="${canDiff ? '並排比較同一份 Excel 內兩個測試站分頁（例如產線站 vs 台北除錯站，或不同版本站別），快速找出增減步驟與上下限差異' : '目前這份 Excel 只有 1 個測試站，需至少 2 個測試站分頁才能並排比對差異'}"
          style="padding:4px 11px; font-size:0.83rem; background:#FFFFFF; color:${canDiff ? '#0F172A' : '#94A3B8'}; border:1px solid ${canDiff ? '#94A3B8' : '#E2E8F0'}; font-weight:800; cursor:${canDiff ? 'pointer' : 'not-allowed'};">
          🔍 比對兩張站別差異
        </button>
      </div>
    </div>

    <div class="hub-grid-3x2">
      <!-- 01 INI 環境設定（合併 System.ini + Global.ini） -->
      <div id="globalHubCard_system" class="hub-grid-card" data-theme="blue" onclick="switchGlobalEditorTab('system')">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span class="mono" style="font-size:0.78rem; font-weight:800; color:#1E40AF;">01 / INI 環境</span>
            ${totalIniMod > 0 ? `<span style="background:#FEF08A; color:#854D0E; padding:1px 7px; border-radius:999px; font-size:0.83rem; font-weight:800;">已改 ${totalIniMod} 項</span>` : `<span class="mono" style="font-size:0.83rem; font-weight:700; color:#1E3A8A; background:rgba(37,99,235,0.1); padding:1px 7px; border-radius:999px;">Debug=${_escAttr(sys.DebugMode || '1')} · ${dutPortShort}</span>`}
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="font-size:1.35rem;">⚙️</span>
            <span style="font-size:1.05rem; font-weight:900; color:#0F172A;">環境與埠號 (INI 設定)</span>
          </div>
          <div style="font-size:0.83rem; color:#475569; line-height:1.45;">
            Debug / SFIS / 廠區 · DUT ${dutPortShort} / 治具 ${fixPortShort}
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" onclick="event.stopPropagation(); switchGlobalEditorTab('system');" class="btn" style="flex:1; padding:6px 10px; font-size:0.82rem; background:#334155; color:#FFFFFF; border:none; font-weight:800;">🏭 修改 System.ini${sModCount > 0 ? ` (${sModCount})` : ''}</button>
          <button type="button" onclick="event.stopPropagation(); switchGlobalEditorTab('global');" class="btn btn-primary-blue" style="flex:1; padding:6px 10px; font-size:0.82rem; font-weight:800;">🔌 修改 Global.ini${gModCount > 0 ? ` (${gModCount})` : ''}</button>
        </div>
      </div>

      <!-- 02 測項順序與停用 -->
      <div id="globalHubCard_flow" class="hub-grid-card" data-theme="amber" onclick="openBlockSorterModal()">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span class="mono" style="font-size:0.78rem; font-weight:800; color:#B45309;">02 / FLOW SORT</span>
            <span class="mono" style="font-size:0.83rem; font-weight:700; color:#92400E; background:rgba(217,119,6,0.12); padding:1px 7px; border-radius:999px;">${_escAttr(curStation || '-')} · ${curPhases} Phase / ${curSteps.length} 步</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="font-size:1.35rem;">🧩</span>
            <span style="font-size:1.05rem; font-weight:900; color:#0F172A;">測項順序與停用</span>
          </div>
          <div style="font-size:0.83rem; color:#475569; line-height:1.45;">
            拖拉重排 Phase（保留 Phase 0）、順編或設 -1 暫停
          </div>
        </div>
        <button type="button" onclick="event.stopPropagation(); openBlockSorterModal();" class="btn btn-jump" style="width:100%; padding:6px 12px; font-size:0.85rem; font-weight:800;">🧩 進入順序編排</button>
      </div>

      <!-- 03 跳轉、重試與多 SKU 分流 -->
      <div id="globalHubCard_jump" class="hub-grid-card" data-theme="indigo" onclick="openJumpEditorModal()">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span class="mono" style="font-size:0.78rem; font-weight:800; color:#4338CA;">03 / JUMP &amp; SKU</span>
            <span class="mono" style="font-size:0.83rem; font-weight:700; color:#3730A3; background:rgba(99,102,241,0.12); padding:1px 7px; border-radius:999px;">${_escAttr(curStation || '-')} · 4:P,F / SKU</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="font-size:1.35rem;">🔀</span>
            <span style="font-size:1.05rem; font-weight:900; color:#0F172A;">跳轉與多 SKU 分流</span>
          </div>
          <div style="font-size:0.83rem; color:#475569; line-height:1.45;">
            設定失敗重試 (2:XX)、分支跳轉或整站多 SKU 上下限分流
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" onclick="event.stopPropagation(); openJumpEditorModal();" class="btn" style="flex:1; padding:6px 10px; font-size:0.82rem; background:#6D28D9; color:#FFFFFF; border:none; font-weight:800;">🔀 進入跳轉規則</button>
          <button id="btnEditorTplSkuWizard" type="button" onclick="event.stopPropagation(); openTemplateSkuWizard('edit');" class="btn" data-pop-tip="設定多 SKU 分支條件、上下限與共用指令" style="flex:1; padding:6px 10px; font-size:0.82rem; background:#FFFFFF; color:#3730A3; border:1.5px solid #818CF8; font-weight:800;">🎯 進入多 SKU 分流</button>
        </div>
      </div>

      <!-- 04 站別、條碼與儀器 -->
      <div id="globalHubCard_station_isn" class="hub-grid-card" data-theme="green" onclick="switchGlobalEditorTab('station_isn')">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span class="mono" style="font-size:0.78rem; font-weight:800; color:#15803D;">04 / STATION &amp; INST</span>
            <span class="mono" style="font-size:0.83rem; font-weight:700; color:#166534; background:rgba(22,163,74,0.12); padding:1px 7px; border-radius:999px;">${stationKeys.length} 站 · ${_escAttr(curIsnBadge)} · ${activeInstCount} 儀器</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="font-size:1.35rem;">📋</span>
            <span style="font-size:1.05rem; font-weight:900; color:#0F172A;">站別、條碼與儀器</span>
          </div>
          <div style="font-size:0.83rem; color:#475569; line-height:1.45;">
            啟閉測試站、調整 ISN 條碼位數與掛載外部儀器
          </div>
        </div>
        <button type="button" onclick="event.stopPropagation(); switchGlobalEditorTab('station_isn');" class="btn btn-primary-green" style="width:100%; padding:6px 12px; font-size:0.85rem; font-weight:800;">📋 設定站別與儀器</button>
      </div>

      <!-- 05 跨檔案複製整張 Sheet -->
      <div id="globalHubCard_copy_sheet" class="hub-grid-card" data-theme="gold" onclick="openCopySheetModal()">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span class="mono" style="font-size:0.78rem; font-weight:800; color:#A16207;">05 / COPY SHEET</span>
            <span class="mono" style="font-size:0.83rem; font-weight:700; color:#854D0E; background:rgba(234,179,8,0.18); padding:1px 7px; border-radius:999px;">目前共 ${stationKeys.length} 站</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="font-size:1.35rem;">📋</span>
            <span style="font-size:1.05rem; font-weight:900; color:#0F172A;">跨檔案複製整張 Sheet</span>
          </div>
          <div style="font-size:0.83rem; color:#475569; line-height:1.45;">
            保留原格式欄寬與 Marco 子表，從其他 Excel 複製測站到此檔
          </div>
        </div>
        <button type="button" onclick="event.stopPropagation(); openCopySheetModal();" class="btn" style="width:100%; padding:6px 12px; font-size:0.85rem; background:#FEF3C7; color:#92400E; border:1.5px solid #F59E0B; font-weight:800;">📋 進入跨檔複製</button>
      </div>

      <!-- 06 錯誤碼 / TestID -->
      <div id="globalHubCard_tic" class="hub-grid-card" data-theme="purple" onclick="if(typeof openTicFromEdit==='function') openTicFromEdit();">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <span class="mono" style="font-size:0.78rem; font-weight:800; color:#7E22CE;">06 / ERROR CODE</span>
            <span class="mono" style="font-size:0.83rem; font-weight:700; color:#6B21A8; background:rgba(168,85,247,0.12); padding:1px 7px; border-radius:999px;">Test Item Code V2.04</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
            <span style="font-size:1.35rem;">🏷️</span>
            <span style="font-size:1.05rem; font-weight:900; color:#0F172A;">錯誤碼 / TestID</span>
          </div>
          <div style="font-size:0.83rem; color:#475569; line-height:1.45;">
            搜尋官方 7 碼代碼，批次檢查並回填缺漏 TestID
          </div>
        </div>
        <button type="button" onclick="event.stopPropagation(); if(typeof openTicFromEdit==='function') openTicFromEdit();" class="btn" style="width:100%; padding:6px 12px; font-size:0.85rem; background:#7C3AED; color:#FFFFFF; border:none; font-weight:800;">🏷️ 進入 TestID 查詢與回填</button>
      </div>
    </div>
  `;
}

// =========================================================================
// 第二層 A：全頁面修改 System.ini
// =========================================================================
function _renderSystemIniFullPageHtml(ws) {
  const sys = ws.system_ini || {};
  const origSys = STATE.origSystemIni || {};
  const sEntries = _collectIniDiffEntries(STATE.origSystemIni, ws.system_ini, 'System.ini');
  const sChangedCount = sEntries.filter(e => e.isChanged).length;

  const mkSysCheckbox = (key, title, subHint, onVal = '1', offVal = '0') => {
    const cur = String(sys[key] !== undefined ? sys[key] : offVal).trim();
    const orig = String(origSys[key] !== undefined ? origSys[key] : cur).trim();
    const checked = (cur === onVal);
    const isMod = (cur !== orig);
    return `
      <label style="cursor:pointer; display:flex; align-items:flex-start; gap:8px; padding:10px 12px; border-radius:7px; border:1.5px solid ${isMod ? '#EAB308' : (checked ? '#86EFAC' : '#CBD5E1')}; background:${isMod ? '#FEF9C3' : (checked ? '#F0FDF4' : '#F8FAFC')}; user-select:none;">
        <input type="checkbox" ${checked ? 'checked' : ''}
          onchange="setSystemIniValueLive('${key}', this.checked ? '${onVal}' : '${offVal}', true)"
          style="width:18px; height:18px; margin-top:2px; cursor:pointer; accent-color:#16A34A;">
        <div style="flex:1; min-width:0;">
          <div style="font-weight:800; font-size:0.9rem; color:#0F172A; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span>${title}</span>
            <span class="mono" style="font-size:0.85rem; color:${checked ? '#15803D' : '#64748B'};">(${key}=${cur})</span>
            ${isMod ? `<span style="background:#FEF08A; color:#854D0E; border:1px solid #FACC15; font-size:0.82rem; padding:0 5px; border-radius:4px;">原本: ${_escAttr(orig)}</span>` : ''}
          </div>
          <div style="font-size:0.8rem; color:#475569; margin-top:3px;">${subHint}</div>
        </div>
      </label>
    `;
  };

  const mkSysText = (sec, key, label, widthPx = 135) => {
    const cur = String(sys[key] !== undefined ? sys[key] : '').trim();
    const orig = String(origSys[key] !== undefined ? origSys[key] : cur).trim();
    const isMod = (cur !== orig);
    return `
      <div style="background:${isMod ? '#FEF9C3' : '#F8FAFC'}; border:1.5px solid ${isMod ? '#EAB308' : '#CBD5E1'}; border-radius:7px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-weight:800; font-size:0.83rem; color:#0F172A;">
            ${label}
            ${isMod ? `<span style="background:#FEE2E2; color:#B91C1C; font-size:0.82rem; padding:0 5px; border-radius:4px; text-decoration:line-through; margin-left:4px;">原本: ${_escAttr(orig)}</span>` : ''}
          </div>
          <div class="mono" style="font-size:0.82rem; color:#5B21B6;">[${sec}] ${key}</div>
        </div>
        <input value="${_escAttr(cur)}" onchange="setSystemIniValueLive('${_escAttr(key)}', this.value, true)" class="mono"
          style="width:${widthPx}px; padding:5px 8px; font-size:0.87rem; font-weight:${isMod ? '800' : '600'}; border-radius:5px; border:1.5px solid ${isMod ? '#16A34A' : '#94A3B8'}; background:${isMod ? '#DCFCE7' : '#FFFFFF'}; color:#0F172A;">
      </div>
    `;
  };

  const curWebLink = String(sys.SFIS_WebLink || '').trim();
  const origWebLink = String(origSys.SFIS_WebLink !== undefined ? origSys.SFIS_WebLink : curWebLink).trim();
  const webLinkMod = (curWebLink !== origWebLink);
  const matchedFactory = SFIS_FACTORY_PRESETS.find(fp => fp.weblink === curWebLink || fp.alt_weblink === curWebLink);

  const curRetry = String(sys.RetryCount !== undefined ? sys.RetryCount : '3').trim();
  const origRetry = String(origSys.RetryCount !== undefined ? origSys.RetryCount : curRetry).trim();
  const retryMod = (curRetry !== origRetry);

  const curSite = String(sys.iPLAS_Site !== undefined ? sys.iPLAS_Site : 'DC').trim();
  const origSite = String(origSys.iPLAS_Site !== undefined ? origSys.iPLAS_Site : curSite).trim();
  const siteMod = (curSite !== origSite);
  const advSysMod = siteMod || ['DeviceSemaphore', 'RobotMode', 'CSVReport_Enable', 'IpFinder_Enable', 'TestItemCodeFile'].some(k =>
    String(sys[k] !== undefined ? sys[k] : '') !== String(origSys[k] !== undefined ? origSys[k] : (sys[k] !== undefined ? sys[k] : ''))
  );
  const siteOptions = ['DC', 'PTB', 'PSZ', 'PCQ', 'PVN', 'PMX'];
  if (curSite && !siteOptions.includes(curSite)) siteOptions.unshift(curSite);

  const advChanged = ['SFIS_TSP', 'iPLAS_ProjectName', 'iPLAS_Site', 'RetryCount'].some(k =>
    String(sys[k] !== undefined ? sys[k] : '') !== String(origSys[k] !== undefined ? origSys[k] : (sys[k] !== undefined ? sys[k] : ''))
  );

  return `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <!-- 頂部醒目返回導覽列 -->
      ${_renderBackToHubBar(
        `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
           <span style="padding:4px 10px; border-radius:6px; background:#334155; color:#FFFFFF; font-size:0.85rem; font-weight:800;">🏭 System.ini (過站/廠區)</span>
           <button type="button" onclick="switchGlobalEditorTab('global')" class="btn" style="padding:4px 10px; font-size:0.84rem; background:#FFFFFF; color:#1E40AF; border:1.5px solid #93C5FD; font-weight:800;">🔌 切換至 Global.ini</button>
           ${sChangedCount > 0 ? `<span style="background:#FEF08A; color:#854D0E; border:1px solid #EAB308; padding:2px 8px; border-radius:999px; font-size:0.8rem; font-weight:800;">已改 ${sChangedCount} 項</span>` : ''}
         </div>`,
        '#F1F5F9',
        '#CBD5E1',
        `
          <button onclick="applyAiPresetBundle('eng_offline')" class="btn" style="padding:5px 11px; font-size:0.8rem; background:#FFFFFF; color:#4C1D95; border:1px solid #A78BFA; font-weight:700;">🛠️ 工程調試 (Debug=1)</button>
          <button onclick="applyAiPresetBundle('mp_sfis_on')" class="btn" style="padding:5px 11px; font-size:0.8rem; background:#6D28D9; color:#FFFFFF; border:none; font-weight:700;">🏭 正式量產 (Debug=0)</button>
        `
      )}

      <!-- 1. 核心開關（4 個乾淨 Checkbox） -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
        ${mkSysCheckbox('DebugMode', '工程除錯模式', '勾選=免驗簽章調試；取消=正式量產')}
        ${mkSysCheckbox('SFIS_Enable', 'SFIS 產線過站', '勾選=開啟 SFIS 路由檢查與過站')}
        ${mkSysCheckbox('iPLAS_Enable', 'iPLAS 數據上傳', '勾選=測試後自動打包上傳 Log')}
        ${mkSysCheckbox('SFIS_LinkIPLAS', 'SFIS 連動 iPLAS', '勾選=SFIS 過站時同步連動 iPLAS')}
      </div>

      <!-- 2. 出廠廠區（簡潔下拉，手動網址收在摺疊區） -->
      <div style="background:${webLinkMod ? '#FEF9C3' : '#F8FAFC'}; border:1.5px solid ${webLinkMod ? '#EAB308' : '#CBD5E1'}; border-radius:8px; padding:10px 14px; display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-weight:800; font-size:0.9rem; color:#0F172A;">
            🏭 出廠廠區設定
            ${webLinkMod ? `<span style="background:#FEF08A; color:#854D0E; font-size:0.82rem; padding:1px 6px; border-radius:4px; margin-left:6px;">已變更廠區</span>` : ''}
          </div>
          <select onchange="if(this.value) applySfisFactoryPreset(this.value)" style="flex:1; max-width:460px; padding:6px 10px; font-size:0.87rem; font-weight:800; border-radius:6px; border:1.5px solid #6D28D9; background:#F5F3FF; color:#4C1D95; cursor:pointer;">
            <option value="" ${!matchedFactory ? 'selected' : ''}>✏️ 自訂廠區網址...</option>
            ${SFIS_FACTORY_PRESETS.map(fp => `<option value="${fp.id}" ${(matchedFactory && matchedFactory.id === fp.id) ? 'selected' : ''}>${_escAttr(fp.label)}</option>`).join('')}
          </select>
        </div>
        <details ${!matchedFactory ? 'open' : ''} style="font-size:0.8rem; color:#475569;">
          <summary style="cursor:pointer; font-weight:700; color:#64748B;">🔗 檢視或手動修改伺服器網址 (<span class="mono">SFIS_WebLink</span>)</summary>
          <input value="${_escAttr(curWebLink)}" onchange="setSystemIniValueLive('SFIS_WebLink', this.value, true)" class="mono"
            style="width:100%; box-sizing:border-box; margin-top:6px; padding:6px 10px; font-size:0.83rem; font-weight:${webLinkMod ? '800' : '500'}; border-radius:5px; border:1.5px solid ${webLinkMod ? '#16A34A' : '#94A3B8'}; background:${webLinkMod ? '#DCFCE7' : '#FFFFFF'}; color:#0F172A;">
        </details>
      </div>

      <!-- 3. 常用站別路由、專案名與重測次數（直接顯示） -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
        ${mkSysText('SFIS', 'SFIS_TSP', 'SFIS 站別路由碼', 120)}
        ${mkSysText('iPLAS', 'iPLAS_ProjectName', '專案名稱 (Project)', 130)}
        <div style="background:${retryMod ? '#FEF9C3' : '#F8FAFC'}; border:1.5px solid ${retryMod ? '#EAB308' : '#CBD5E1'}; border-radius:7px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <div style="font-weight:800; font-size:0.83rem; color:#0F172A;">失敗重測次數 ${retryMod ? `<span style="background:#FEF08A;color:#854D0E;font-size:0.82rem;padding:0 5px;border-radius:999px;">原:${_escAttr(origRetry)}</span>` : ''}</div>
            <div class="mono" style="font-size:0.82rem; color:#5B21B6;">[System] RetryCount</div>
          </div>
          <select onchange="setSystemIniValueLive('RetryCount', this.value, true)" class="mono"
            style="width:95px; padding:5px 8px; font-size:0.87rem; font-weight:800; border-radius:5px; border:1.5px solid ${retryMod ? '#16A34A' : '#94A3B8'}; background:${retryMod ? '#DCFCE7' : '#FFFFFF'}; cursor:pointer;">
            ${['0', '1', '2', '3', '4', '5'].map(r => `<option value="${r}" ${r === curRetry ? 'selected' : ''}>${r} 次</option>`).join('')}
          </select>
        </div>
      </div>

      <!-- 4. 說明書細項分類摺疊引導區（平時免動，需要改細項再點開） -->
      <details ${advSysMod ? 'open' : ''} style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 14px;">
        <summary style="cursor:pointer; font-weight:800; font-size:0.87rem; color:#334155;">
          📖 進階細項：iPLAS 廠區代碼、CSV 報表與測試代碼表設定（點此依說明書分類微調）
        </summary>
        <div style="font-size:0.8rem; color:#64748B; margin:6px 0 10px 0;">
          💡 說明書補充：一般只需在上方切換「出廠廠區」與「重測次數」；若需單獨調整 iPLAS 廠區簡碼、關閉 CSV 報表或指定 TestItemCode 檔名，可在此修改。
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:10px;">
          <div style="background:${siteMod ? '#FEF9C3' : '#FFFFFF'}; border:1.5px solid ${siteMod ? '#EAB308' : '#CBD5E1'}; border-radius:7px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div>
              <div style="font-weight:800; font-size:0.83rem; color:#0F172A;">iPLAS 廠區代碼 ${siteMod ? `<span style="background:#FEF08A;color:#854D0E;font-size:0.82rem;padding:0 5px;border-radius:999px;">原:${_escAttr(origSite)}</span>` : ''}</div>
              <div class="mono" style="font-size:0.82rem; color:#5B21B6;">[iPLAS] iPLAS_Site</div>
            </div>
            <select onchange="setSystemIniValueLive('iPLAS_Site', this.value, true)" class="mono"
              style="width:95px; padding:5px 8px; font-size:0.87rem; font-weight:800; border-radius:5px; border:1.5px solid ${siteMod ? '#16A34A' : '#94A3B8'}; background:${siteMod ? '#DCFCE7' : '#FFFFFF'}; cursor:pointer;">
              ${siteOptions.map(s => `<option value="${_escAttr(s)}" ${s === curSite ? 'selected' : ''}>${_escAttr(s)}</option>`).join('')}
            </select>
          </div>
          ${mkSysCheckbox('DeviceSemaphore', '多槽共用儀器鎖定 (DeviceSemaphore=1)', '勾選(1)=跨槽互斥鎖定；取消(0)=多槽併發不鎖（如 DevUart Sub=1）', '1', '0')}
          ${mkSysCheckbox('RobotMode', '機械手臂自動模式 (RobotMode=1)', '勾選(1)=產線機械手臂連動；取消(0)=手動單站操作', '1', '0')}
          ${sys.CSVReport_Enable !== undefined ? mkSysCheckbox('CSVReport_Enable', '自動產出 CSV 報表', '勾選=每次測試自動產生 CSV 數據檔') : ''}
          ${sys.IpFinder_Enable !== undefined ? mkSysCheckbox('IpFinder_Enable', 'IpFinder 自動搜尋', '勾選=自動掃描區域網路待測物 IP') : ''}
          ${sys.TestItemCodeFile !== undefined ? mkSysText('System', 'TestItemCodeFile', '官方測項代碼表檔名', 165) : ''}
        </div>
      </details>

      ${_buildChangeConfirmBoxHtml(sEntries, ws)}
      ${_renderIniSaveBarHtml('system')}
    </div>
  `;
}

// =========================================================================
// 第二層 B：全頁面修改 Global.ini
// =========================================================================
function _renderGlobalIniFullPageHtml(ws, usedVars) {
  const gSet = (ws.global_ini && ws.global_ini.Settings) || {};
  const gScr = (ws.global_ini && ws.global_ini.Scripts) || {};
  const origSet = (STATE.origGlobalIni && STATE.origGlobalIni.Settings) || {};
  const origScr = (STATE.origGlobalIni && STATE.origGlobalIni.Scripts) || {};
  const gEntries = _collectIniDiffEntries(STATE.origGlobalIni, ws.global_ini, 'Global.ini');
  const gChangedCount = gEntries.filter(e => e.isChanged).length;

  const mkLoadSlotCheckbox = (slotIdx) => {
    const key = `LOAD_${slotIdx}`;
    const cur = String(gSet[key] !== undefined ? gSet[key] : (slotIdx === 1 ? 'true' : 'false')).trim().toLowerCase();
    const orig = String(origSet[key] !== undefined ? origSet[key] : cur).trim().toLowerCase();
    const checked = (cur === 'true' || cur === '1');
    const isMod = (cur !== orig);
    return `
      <label style="cursor:pointer; display:inline-flex; align-items:center; gap:6px; padding:6px 14px; border-radius:999px; border:1.5px solid ${isMod ? '#EAB308' : (checked ? '#2563EB' : '#CBD5E1')}; background:${isMod ? '#FEF9C3' : (checked ? '#DBEAFE' : '#FFFFFF')}; font-weight:800; font-size:0.87rem; color:${checked ? '#1E3A8A' : '#64748B'}; user-select:none;">
        <input type="checkbox" ${checked ? 'checked' : ''}
          onchange="setGlobalIniValueLive('Settings', '${key}', this.checked ? 'true' : 'false', true)"
          style="width:16px; height:16px; cursor:pointer; accent-color:#2563EB;">
        <span>${slotIdx} 號槽 ${checked ? '啟用' : '停用'}</span>
        ${isMod ? `<span style="background:#FDE047; color:#854D0E; font-size:0.8rem; padding:0 5px; border-radius:999px;">已改</span>` : ''}
      </label>
    `;
  };

  const mkComSelectField = (key, label) => {
    let actualKey = key;
    if (key === 'PCUART_fixture_1' && gSet['PCUART_fixture'] !== undefined && gSet['PCUART_fixture_1'] === undefined) {
      actualKey = 'PCUART_fixture';
    }
    const cur = String(gSet[actualKey] !== undefined ? gSet[actualKey] : 'COM1').trim();
    const orig = String(origSet[actualKey] !== undefined ? origSet[actualKey] : cur).trim();
    const isMod = (cur !== orig);
    const comList = [];
    for (let c = 1; c <= 30; c++) comList.push(`COM${c}`);
    if (cur && !comList.includes(cur.toUpperCase())) comList.unshift(cur);
    const opts = comList.map(c => `<option value="${_escAttr(c)}" ${c.toUpperCase() === cur.toUpperCase() ? 'selected' : ''}>${_escAttr(c)}</option>`).join('');
    return `
      <div style="background:${isMod ? '#FEF9C3' : '#F8FAFC'}; border:1.5px solid ${isMod ? '#EAB308' : '#CBD5E1'}; border-radius:7px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-weight:800; font-size:0.83rem; color:#0F172A;">
            ${label}
            ${isMod ? `<span style="background:#FEE2E2; color:#B91C1C; font-size:0.82rem; padding:1px 5px; border-radius:4px; text-decoration:line-through; margin-left:4px;">原本: ${_escAttr(orig)}</span>` : ''}
          </div>
          <div class="mono" style="font-size:0.82rem; color:#1E40AF;">[Settings] ${actualKey}</div>
        </div>
        <select onchange="setGlobalIniValueLive('Settings', '${actualKey}', this.value, true)" class="mono"
          style="width:110px; padding:5px 8px; font-size:0.87rem; font-weight:800; border-radius:5px; border:1.5px solid ${isMod ? '#16A34A' : '#94A3B8'}; background:${isMod ? '#DCFCE7' : '#FFFFFF'}; color:#0F172A; cursor:pointer;">
          ${opts}
        </select>
      </div>
    `;
  };

  const mkDaqSelectField = (key, label) => {
    const cur = String(gSet[key] !== undefined ? gSet[key] : 'Dev1').trim();
    const orig = String(origSet[key] !== undefined ? origSet[key] : cur).trim();
    const isMod = (cur !== orig);
    const devs = ['Dev1', 'Dev2', 'Dev3', 'Dev4'];
    if (cur && !devs.includes(cur)) devs.unshift(cur);
    const opts = devs.map(d => `<option value="${_escAttr(d)}" ${d === cur ? 'selected' : ''}>${_escAttr(d)}</option>`).join('');
    return `
      <div style="background:${isMod ? '#FEF9C3' : '#F8FAFC'}; border:1.5px solid ${isMod ? '#EAB308' : '#CBD5E1'}; border-radius:7px; padding:8px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div>
          <div style="font-weight:800; font-size:0.83rem; color:#0F172A;">
            ${label}
            ${isMod ? `<span style="background:#FEE2E2; color:#B91C1C; font-size:0.82rem; padding:1px 5px; border-radius:4px; text-decoration:line-through; margin-left:4px;">原本: ${_escAttr(orig)}</span>` : ''}
          </div>
          <div class="mono" style="font-size:0.82rem; color:#1E40AF;">[Settings] ${key}</div>
        </div>
        <select onchange="setGlobalIniValueLive('Settings', '${key}', this.value, true)" class="mono"
          style="width:110px; padding:5px 8px; font-size:0.87rem; font-weight:800; border-radius:5px; border:1.5px solid ${isMod ? '#16A34A' : '#94A3B8'}; background:${isMod ? '#DCFCE7' : '#FFFFFF'}; color:#0F172A; cursor:pointer;">
          ${opts}
        </select>
      </div>
    `;
  };

  const mkGlobalText = (sec, key, label, widthPx = 155) => {
    const curObj = sec === 'Scripts' ? gScr : gSet;
    const origObj = sec === 'Scripts' ? origScr : origSet;
    const cur = String(curObj[key] !== undefined ? curObj[key] : '').trim();
    const orig = String(origObj[key] !== undefined ? origObj[key] : cur).trim();
    const isMod = (cur !== orig);
    return `
      <div style="background:${isMod ? '#FEFCE8' : '#F8FAFC'}; border:1.5px solid ${isMod ? '#EAB308' : '#CBD5E1'}; border-radius:8px; padding:9px 12px; display:flex; flex-direction:column; gap:6px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span style="font-weight:800; font-size:0.87rem; color:#0F172A;">${label}</span>
          ${isMod
            ? `<span style="background:#FEF08A; color:#854D0E; font-size:0.82rem; font-weight:700; padding:1px 6px; border-radius:999px; white-space:nowrap;" title="原本值: ${_escAttr(orig)}">已修改 (原: ${_escAttr(orig)})</span>`
            : `<span class="mono" style="font-size:0.82rem; color:#64748B;">${_escAttr(key)}</span>`
          }
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <input value="${_escAttr(cur)}" onchange="setGlobalIniValueLive('${_escAttr(sec)}', '${_escAttr(key)}', this.value, true)" class="mono"
            style="flex:1; min-width:0; padding:5px 9px; font-size:0.87rem; font-weight:${isMod ? '800' : '600'}; border-radius:6px; border:1.5px solid ${isMod ? '#16A34A' : '#94A3B8'}; background:${isMod ? '#DCFCE7' : '#FFFFFF'}; color:#0F172A;">
        </div>
      </div>
    `;
  };

  const coreScriptKeys = Object.keys(gScr).filter(k => /^(FW_VERSION|MFG_WIFI|sfisSKU|Product_SKU|TitleStatus|DelayTimeExe|AULAB|RL|SPT|LOCKTEST|Debug_MAC|Debug_UUID|LEDOff_Verify)$/i.test(k)).slice(0, 6);
  const otherScriptKeys = Object.keys(gScr).filter(k => !coreScriptKeys.includes(k) && (usedVars.has(k) || !/^[A-Z]/.test(k))).slice(0, 6);
  const dutUrKey = gSet['DUT_UR1'] !== undefined ? 'DUT_UR1' : (gSet['PCUART_1'] !== undefined ? 'PCUART_1' : 'DUT_UR1');

  const shownSettingsKeys = new Set([
    'LOAD_1', 'LOAD_2', 'LOAD_3', 'LOAD_4',
    'DUT_UR1', 'PCUART_1', 'PCUART_fixture', 'PCUART_fixture_1', 'LED_AZ1', 'DAQ_1',
    'PCIP_1', 'DUTIP_1', 'DEVID_1', 'DUT_Login'
  ]);
  const auxComChanged = ['LED_AZ1', 'DAQ_1'].some(k =>
    gSet[k] !== undefined && String(gSet[k]) !== String(origSet[k] !== undefined ? origSet[k] : gSet[k])
  );
  const extraEntries = gEntries.filter(e =>
    !(e.section === 'Settings' && shownSettingsKeys.has(e.key)) &&
    !(e.section === 'Scripts' && coreScriptKeys.includes(e.key))
  );

  return `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <!-- 頂部醒目返回導覽列 -->
      ${_renderBackToHubBar(
        `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
           <button type="button" onclick="switchGlobalEditorTab('system')" class="btn" style="padding:4px 10px; font-size:0.84rem; background:#FFFFFF; color:#334155; border:1.5px solid #CBD5E1; font-weight:800;">🏭 切換至 System.ini</button>
           <span style="padding:4px 10px; border-radius:6px; background:#1D4ED8; color:#FFFFFF; font-size:0.85rem; font-weight:800;">🔌 Global.ini (通訊/變數)</span>
           ${gChangedCount > 0 ? `<span style="background:#FEF08A; color:#854D0E; border:1px solid #EAB308; padding:2px 8px; border-radius:999px; font-size:0.8rem; font-weight:800;">已改 ${gChangedCount} 項</span>` : ''}
         </div>`,
        '#EFF6FF',
        '#93C5FD',
        `
          <button onclick="applyAiPresetBundle('sync_pc_ip')" class="btn" style="padding:5px 11px; font-size:0.8rem; background:#FFFFFF; color:#1E40AF; border:1px solid #60A5FA; font-weight:700;">🔗 同步電腦 PCIP_1 同網段</button>
          <button onclick="openCommModal()" class="btn" style="padding:5px 11px; font-size:0.8rem; background:#FFFFFF; color:#0369A1; border:1px solid #38BDF8; font-weight:700;">🔄 測站 UART@ 批次轉 SSH@</button>
          <button onclick="addGlobalIniVar()" class="btn" style="padding:5px 11px; font-size:0.8rem; background:#FFFFFF; color:#334155; border:1px solid #94A3B8; font-weight:700;">+ 新增自訂變數</button>
        `
      )}

      <!-- 1. 測試槽位開關 -->
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; padding:8px 12px;">
        <span style="font-weight:800; font-size:0.87rem; color:#334155;">🗂️ 測試槽位開關：</span>
        ${mkLoadSlotCheckbox(1)}
        ${mkLoadSlotCheckbox(2)}
        ${mkLoadSlotCheckbox(3)}
        ${mkLoadSlotCheckbox(4)}
      </div>

      <!-- 2. 最常改的核心通訊與版號：DUT/PC IP + 常用雙 COM + 機台號 + 版號 -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:10px;">
        ${mkGlobalText('Settings', 'DUTIP_1', '待測物連線 IP', 140)}
        ${mkGlobalText('Settings', 'PCIP_1', '電腦端網卡 IP', 140)}
        ${mkComSelectField(dutUrKey, `待測物序列埠 (${dutUrKey})`)}
        ${mkComSelectField('PCUART_fixture_1', '氣動治具控制埠')}
        ${mkGlobalText('Settings', 'DEVID_1', 'SFIS 機台編號', 125)}
        ${coreScriptKeys.map(k => mkGlobalText('Scripts', k, _describeGlobalVar(k), 150)).join('')}
      </div>

      <!-- 3. 進階摺疊 1：專用儀器埠 (FeasaLED / NI 電壓卡) -->
      <details ${auxComChanged ? 'open' : ''} style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 14px;">
        <summary style="cursor:pointer; font-weight:800; font-size:0.87rem; color:#1E3A8A;">
          🎛️ 進階：光學與電壓卡硬體埠設定（FeasaLED / NI-6008 電壓卡，平時免動）
        </summary>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:10px; margin-top:10px;">
          ${mkComSelectField('LED_AZ1', 'FeasaLED 分析儀埠')}
          ${mkDaqSelectField('DAQ_1', 'NI-6008/6009 電壓卡')}
        </div>
      </details>

      <!-- 4. 進階摺疊 2：腳本自訂變數與其餘參數（含關鍵字搜尋） -->
      ${(otherScriptKeys.length > 0 || extraEntries.length > 0) ? `
        <details style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 14px;">
          <summary style="cursor:pointer; font-weight:700; font-size:0.83rem; color:#64748B;">
            📦 進階：腳本自訂變數與其餘參數（共 ${extraEntries.length} 項，點開可用關鍵字快速過濾）
          </summary>
          <div style="margin-top:8px; display:flex; align-items:center; gap:8px;">
            <input type="text" id="globalExtraFilterInput" placeholder="🔍 輸入變數名稱或關鍵字過濾（例如：Boot、SKU、capacity）..."
              oninput="filterGlobalExtraVars(this.value)"
              style="flex:1; max-width:420px; padding:6px 10px; border:1.5px solid #94A3B8; border-radius:6px; font-size:0.83rem;">
          </div>
          <div id="globalExtraVarsGrid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(250px, 1fr)); gap:8px; margin-top:10px;">
            ${extraEntries.map(e => `<div class="global-extra-var-item" data-search="${_escAttr((e.key + ' ' + e.desc).toLowerCase())}">${mkGlobalText(e.section, e.key, e.desc, 130)}</div>`).join('')}
          </div>
        </details>
      ` : ''}

      ${_buildChangeConfirmBoxHtml(gEntries, ws)}
      ${_renderIniSaveBarHtml('global')}
    </div>
  `;
}

// =========================================================================
// 第二層 C：全頁面修改 Excel 站別與 ISN 條碼 (範例 B)
// =========================================================================
function _renderStationIsnFullPageHtml(ws, usedInstRefs) {
  const duts = ws.duts || [];
  let topIsnLen = STATE.lastIsnLen || '15';
  let topIsnPat = STATE.lastIsnPat || '[0-9]';
  let topIsnEmpty = false;
  if (duts.length > 0) {
    const k0 = _findKeyByPrefix(duts[0], 'ScanBarcode', 'ScanBarcode( {Name,Lengh,Pattern} )');
    const sb0 = _parseScanBarcode(duts[0][k0]);
    if (sb0.empty) {
      topIsnEmpty = true;
    } else if (sb0.simple) {
      topIsnLen = sb0.len;
      topIsnPat = sb0.pat;
      STATE.lastIsnLen = topIsnLen;
      STATE.lastIsnPat = topIsnPat;
    }
  }

  const rowsHtml = duts.map((d, i) => {
    const scanKey = _findKeyByPrefix(d, 'ScanBarcode', 'ScanBarcode( {Name,Lengh,Pattern} )');
    const loadVal = String(d['Load'] || '').trim();
    const isEnabled = loadVal !== '' && loadVal.toLowerCase() !== 'false' && loadVal !== '0';
    const sb = _parseScanBarcode(d[scanKey]);
    const patPresets = ['[0-9]', '[0-9A-Z]', '[0-9A-F]', '[0-9A-Za-z]', ''];
    const sbHtml = sb.empty ? `
      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
        <span style="background:#F1F5F9; color:#475569; border:1px solid #CBD5E1; border-radius:4px; padding:3px 8px; font-size:0.79rem; font-weight:700;">⚪ 免掃條碼 (留空)</span>
        <button type="button" onclick="_toggleDutScanBlank(${i},'${_escAttr(scanKey)}',true)" class="btn" style="padding:3px 8px; font-size:0.85rem; background:#EFF6FF; color:#1D4ED8; border:1px solid #93C5FD; font-weight:700;">＋ 啟用掃碼</button>
      </div>
    ` : (sb.simple ? `
      <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
        <input value="${_escAttr(sb.name)}" oninput="_updateScanBarcodeField(${i},'${_escAttr(scanKey)}','name',this.value,false)" onchange="_updateScanBarcodeField(${i},'${_escAttr(scanKey)}','name',this.value,true)" class="mono" style="width:62px;padding:4px;font-size:0.8rem;" title="條碼名稱 (例 ISN / QRISN)">
        <input value="${_escAttr(sb.len)}" placeholder="留空或數" oninput="_updateScanBarcodeField(${i},'${_escAttr(scanKey)}','len',this.value,false)" onchange="_updateScanBarcodeField(${i},'${_escAttr(scanKey)}','len',this.value,true)" class="mono" style="width:68px;padding:4px;font-size:0.82rem;font-weight:800;color:#1E3A8A;background:#FEF9C3;border:1.5px solid #EAB308;border-radius:4px;" title="條碼位數 (支援數字、*$(VAR) 或留空)"> 碼
        <select onchange="if(this.value!=='__CUSTOM__'){_updateScanBarcodeField(${i},'${_escAttr(scanKey)}','pat',this.value,true);}" class="mono" style="padding:4px;font-size:0.8rem;">
          <option value="[0-9]" ${sb.pat==='[0-9]'?'selected':''}>純數字 [0-9]</option>
          <option value="[0-9A-Z]" ${sb.pat==='[0-9A-Z]'?'selected':''}>大寫英數 [0-9A-Z]</option>
          <option value="[0-9A-F]" ${sb.pat==='[0-9A-F]'?'selected':''}>Hex [0-9A-F]</option>
          <option value="[0-9A-Za-z]" ${sb.pat==='[0-9A-Za-z]'?'selected':''}>大小寫 [0-9A-Za-z]</option>
          <option value="" ${sb.pat===''?'selected':''}>(不限字元/留空)</option>
          ${!patPresets.includes(sb.pat) ? `<option value="__CUSTOM__" selected>自訂 (${_escAttr(sb.pat)})</option>` : ''}
        </select>
        <button type="button" onclick="_toggleDutScanBlank(${i},'${_escAttr(scanKey)}',false)" class="btn" style="padding:3px 7px; font-size:0.84rem; background:#F8FAFC; color:#64748B; border:1px solid #CBD5E1;" title="清空條碼規則（改為免掃）">免掃</button>
      </div>
    ` : `<input value="${_escAttr(sb.raw)}" onchange="STATE.workspace.duts[${i}]['${_escAttr(scanKey)}']=this.value" class="mono" style="width:100%;padding:4px;font-size:0.8rem;box-sizing:border-box;">`);

    return `
      <tr>
        <td style="text-align:center;">
          <button onclick="toggleDutLoadState(${i})" class="btn" style="padding:4px 12px; font-size:0.8rem; font-weight:700; ${isEnabled ? 'background:#DCFCE7;color:#166534;border-color:#4ADE80;' : 'background:#F1F5F9;color:#64748B;border-color:#CBD5E1;'}">
            ${isEnabled ? '🟢 啟用' : '⚪ 停用'}
          </button>
        </td>
        <td><input value="${_escAttr(d['Station']||'')}" onchange="onDutStationInputChange(${i}, this.value)" class="mono" style="width:155px;padding:4px;font-size:0.83rem;" title="格式為「工作表名稱,槽位」，更改名稱可自動建立對應工作表"></td>
        <td><input value="${_escAttr(d['DUT Name']||'')}" onchange="STATE.workspace.duts[${i}]['DUT Name']=this.value" class="mono" style="width:170px;padding:4px;font-size:0.83rem;"></td>
        <td>${sbHtml}</td>
        <td><input value="${_escAttr(d['SFIS_DeviceID']||'')}" onchange="STATE.workspace.duts[${i}]['SFIS_DeviceID']=this.value" class="mono" style="width:105px;padding:4px;font-size:0.83rem;"></td>
        <td><button class="btn" style="padding:3px 8px;font-size:0.8rem;" onclick="STATE.workspace.duts.splice(${i},1);renderGlobalEditorPanel();">✕</button></td>
      </tr>
    `;
  }).join('');

  // 進階摺疊區：各測試站掛載的外部儀器與連線設定（白話版）
  const insts = ws.instruments || [];
  const stationNames = Object.keys(ws.stations || {});
  const instRefs = usedInstRefs || new Set();
  const isInstUsed = (inst) => {
    const m = String(inst['Mount'] || '').trim();
    const nm = String(inst['Name'] || '').trim().toLowerCase();
    const fns = String(inst['Functions'] || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    return Boolean(m) || instRefs.has(nm) || fns.some(f => instRefs.has(f));
  };
  const activeInsts = [];
  const idleInsts = [];
  insts.forEach((inst, idx) => {
    if (isInstUsed(inst)) activeInsts.push({ inst, idx });
    else idleInsts.push({ inst, idx });
  });

  const renderPlainInstRow = ({ inst, idx }) => {
    const curMounted = String(inst['Mount'] || '').split(',').map(x => x.trim()).filter(Boolean);
    const checksHtml = stationNames.map(sn => {
      const isChecked = curMounted.includes(sn);
      return `
        <label style="display:inline-flex; align-items:center; gap:4px; padding:2px 7px; border-radius:4px; border:1px solid ${isChecked ? '#4ADE80' : '#CBD5E1'}; background:${isChecked ? '#DCFCE7' : '#FFFFFF'}; cursor:pointer; font-size:0.8rem; font-weight:${isChecked ? '800' : '500'}; color:${isChecked ? '#14532D' : '#475569'};">
          <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleInstMountStation(${idx}, '${_escAttr(sn)}', this.checked)" style="cursor:pointer; accent-color:#16A34A;">
          <span>${_escAttr(sn)}</span>
        </label>
      `;
    }).join('');
    return `
      <tr>
        <td>
          <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
            ${checksHtml || '<span style="color:#94A3B8;font-size:0.8rem;">尚無測試站</span>'}
          </div>
        </td>
        <td class="mono" style="font-weight:700;">${_escAttr(inst['Name']||'')} ${String(inst['Sub']||'').trim()==='1'?'<span style="background:#DBEAFE;color:#1E40AF;font-size:0.8rem;padding:1px 5px;border-radius:4px;">Sub=1</span>':''}</td>
        <td><input value="${_escAttr(inst['Settings']||'')}" onchange="STATE.workspace.instruments[${idx}]['Settings']=this.value" class="mono" style="width:225px;padding:4px;font-size:0.8rem;" placeholder="例：192.168.100.254 或 COM Port"></td>
        <td><input value="${_escAttr(inst['Sub']||'')}" onchange="STATE.workspace.instruments[${idx}]['Sub']=this.value" class="mono" style="width:42px;padding:4px;font-size:0.8rem;text-align:center;" placeholder="空/1" title="填 1 表示共用子設備 (:ObtainSubDevice)"></td>
        <td><input value="${_escAttr(inst['Switch']||'')}" onchange="STATE.workspace.instruments[${idx}]['Switch']=this.value" class="mono" style="width:105px;padding:4px;font-size:0.8rem;" placeholder="Switch"></td>
        <td class="mono" style="font-size:0.8rem;color:#475569;">${_escAttr(inst['Functions']||'')}</td>
        <td><input value="${_escAttr(inst['Version']||'')}" onchange="STATE.workspace.instruments[${idx}]['Version']=this.value" class="mono" style="width:72px;padding:4px;font-size:0.8rem;"></td>
      </tr>
    `;
  };

  return `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <!-- 頂部醒目返回導覽列 -->
      ${_renderBackToHubBar(
        `<span>📋 05 / Excel 站別開關、新增測試站與 ISN 條碼設定</span>`,
        '#F0FDF4',
        '#86EFAC',
        `<button onclick="addNewDutRow()" class="btn btn-primary-green" style="padding:6px 14px; font-size:0.87rem; font-weight:800;">+ 新增測試站 (同時建立 Excel 工作表)</button>`
      )}

      <!-- 統一批量設定列 -->
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:#EFF6FF; border:1px solid #93C5FD; border-radius:8px; padding:10px 14px;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size:0.87rem;">
          <span style="font-weight:800; color:#1E3A8A;">🔢 統一設定所有站別 ISN 條碼（目前 ${topIsnEmpty ? '<span style="color:#64748B;">免掃條碼</span>' : `<span style="color:#DC2626;font-size:1rem;">${_escAttr(topIsnLen)}</span> 碼`}）：</span>
          <label>位數 <input id="geIsnLen" type="number" min="1" max="64" value="${_escAttr(topIsnLen)}" oninput="batchApplyDutIsn(false)" class="mono" style="width:62px;padding:4px 7px;font-weight:800;color:#1E3A8A;"></label>
          <label>規則 <select id="geIsnPat" class="mono" style="padding:4px 7px;">
            <option value="[0-9]" ${topIsnPat==='[0-9]'?'selected':''}>[0-9]（純數字）</option>
            <option value="[0-9A-Z]" ${topIsnPat==='[0-9A-Z]'?'selected':''}>[0-9A-Z]（大寫英數字）</option>
            <option value="[0-9A-Za-z]" ${topIsnPat==='[0-9A-Za-z]'?'selected':''}>[0-9A-Za-z]（大小寫英數字）</option>
          </select></label>
          <button onclick="applyGlobalEditorAndReaudit()" class="btn btn-primary-blue" style="padding:5px 16px; font-size:0.87rem; font-weight:800;">
            ✔ 套用設定並更新體檢
          </button>
        </div>
      </div>

      <!-- 全寬表格 -->
      <div style="overflow:auto; max-height:420px; border:1px solid #CBD5E1; border-radius:8px;">
        <table class="meas-table" style="margin:0;">
          <thead><tr><th>測試開關</th><th>站別工作表 (Station,槽位)</th><th>DUT 名稱</th><th>條碼規則 (名稱 / 位數 / 格式)</th><th>SFIS 機台碼</th><th>刪</th></tr></thead>
          <tbody>${rowsHtml || '<tr><td colspan="6" style="text-align:center;color:#64748B;padding:20px;">此工作簿沒有 DUTs 資料</td></tr>'}</tbody>
        </table>
      </div>

      <!-- 進階折疊：各測試站掛載的外部儀器與連線設定（白話版） -->
      <details style="background:#FFFBEB; border:1.5px solid #FCD34D; border-radius:8px; padding:10px 14px;">
        <summary style="cursor:pointer; font-weight:800; font-size:0.9rem; color:#78350F;">
          🔧 進階：各測試站掛載的外部儀器與連線設定（使用中 ${activeInsts.length} 台，點此展開微調）
        </summary>
        <div style="margin-top:10px; display:flex; flex-direction:column; gap:10px;">
          <div style="font-size:0.85rem; color:#92400E; background:#FEF3C7; padding:6px 10px; border-radius:6px;">
            💡 <b>用處說明：</b>決定哪些外部儀器（如電源供應器、RF 分析儀、治具控制器）要在哪些測試站啟動與連線。不確定時保持預設即可。
          </div>
          <div style="overflow:auto; max-height:320px; border:1px solid #FDE68A; border-radius:6px; background:#FFFFFF;">
            <table class="meas-table" style="margin:0;">
              <thead><tr><th>啟用站別 (打勾掛載)</th><th>儀器名稱</th><th>連線位址 (IP / COM / Port)</th><th>Sub</th><th>Switch</th><th>功能</th><th>驅動版本</th></tr></thead>
              <tbody>${activeInsts.map(renderPlainInstRow).join('') || '<tr><td colspan="7" style="text-align:center;color:#64748B;padding:14px;">目前測站尚無掛載使用中之儀器</td></tr>'}</tbody>
            </table>
          </div>
          ${idleInsts.length > 0 ? `
            <details style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:6px 10px;">
              <summary style="cursor:pointer; font-weight:700; font-size:0.8rem; color:#475569;">📦 展開其餘未掛載的型錄儀器（共 ${idleInsts.length} 台）</summary>
              <div style="overflow:auto; max-height:260px; margin-top:6px;">
                <table class="meas-table" style="margin:0;">
                  <thead><tr><th>啟用站別 (打勾掛載)</th><th>儀器名稱</th><th>連線位址 (IP / COM / Port)</th><th>Sub</th><th>Switch</th><th>功能</th><th>驅動版本</th></tr></thead>
                  <tbody>${idleInsts.map(renderPlainInstRow).join('')}</tbody>
                </table>
              </div>
            </details>
          ` : ''}
        </div>
      </details>
    </div>
  `;
}

// =========================================================================
// 第二層 D：全頁面修改 Excel 儀器掛載表
// =========================================================================
function _renderInstMountFullPageHtml(ws, usedInstRefs) {
  const insts = ws.instruments || [];
  const stationNames = Object.keys(ws.stations || {});
  const isInstUsed = (inst) => {
    const m = String(inst['Mount'] || '').trim();
    const nm = String(inst['Name'] || '').trim().toLowerCase();
    const fns = String(inst['Functions'] || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    return Boolean(m) || usedInstRefs.has(nm) || fns.some(f => usedInstRefs.has(f));
  };
  const activeInsts = [];
  const idleInsts = [];
  insts.forEach((inst, i) => {
    if (isInstUsed(inst)) activeInsts.push({ inst, i });
    else idleInsts.push({ inst, i });
  });

  const renderInstRow = ({ inst, i }) => `
    <tr>
      <td>
        <div style="display:flex; gap:4px; align-items:center;">
          <input value="${_escAttr(inst['Mount']||'')}" onchange="STATE.workspace.instruments[${i}]['Mount']=this.value" class="mono" style="width:145px;padding:4px;font-size:0.8rem;" placeholder="站名">
          <select onchange="appendMountStation(${i}, this.value); this.value='';" style="padding:3px;font-size:0.85rem;max-width:90px;">
            <option value="">+站別</option>
            ${stationNames.map(sn => `<option value="${_escAttr(sn)}">${sn}</option>`).join('')}
          </select>
        </div>
      </td>
      <td class="mono" style="font-weight:700;">${_escAttr(inst['Name']||'')}</td>
      <td><input value="${_escAttr(inst['Sub']||'')}" onchange="STATE.workspace.instruments[${i}]['Sub']=this.value" class="mono" style="width:45px;padding:4px;font-size:0.8rem;text-align:center;" placeholder="空/1"></td>
      <td><input value="${_escAttr(inst['Settings']||'')}" onchange="STATE.workspace.instruments[${i}]['Settings']=this.value" class="mono" style="width:230px;padding:4px;font-size:0.8rem;"></td>
      <td><input value="${_escAttr(inst['Switch']||'')}" onchange="STATE.workspace.instruments[${i}]['Switch']=this.value" class="mono" style="width:110px;padding:4px;font-size:0.8rem;" placeholder="Switch"></td>
      <td class="mono" style="font-size:0.8rem;">${_escAttr(inst['Functions']||'')}</td>
      <td><input value="${_escAttr(inst['Version']||'')}" onchange="STATE.workspace.instruments[${i}]['Version']=this.value" class="mono" style="width:76px;padding:4px;font-size:0.8rem;"></td>
    </tr>
  `;

  return `
    <div style="display:flex; flex-direction:column; gap:12px;">
      <div style="background:#FFFBEB; border:1.5px solid #FCD34D; border-radius:8px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <button onclick="switchGlobalEditorTab('hub')" class="btn" style="padding:5px 12px; font-size:0.87rem; background:#FFFFFF; color:#1E293B; border:1.5px solid #94A3B8; font-weight:800;">
            ⬅ 返回編修主入口
          </button>
          <span style="font-weight:900; font-size:1.03rem; color:#78350F;">🎛️ 04-B / Excel 儀器掛載表 (Instrument 工作表 — 使用中 ${activeInsts.length} 台)</span>
        </div>
        <button onclick="applyGlobalEditorAndReaudit()" class="btn btn-primary-blue" style="padding:5px 14px; font-size:0.87rem; font-weight:800;">
          ✔ 套用設定並更新體檢
        </button>
      </div>

      <div style="overflow:auto; max-height:420px; display:flex; flex-direction:column; gap:10px;">
        <table class="meas-table">
          <thead><tr><th>Mount (掛載站別)</th><th>儀器名稱</th><th>Sub</th><th>Settings (IP / COM / GPIB)</th><th>Switch</th><th>Functions</th><th>Version</th></tr></thead>
          <tbody>${activeInsts.map(renderInstRow).join('') || '<tr><td colspan="7" style="text-align:center;color:#64748B;padding:20px;">目前測站尚無掛載使用中之儀器</td></tr>'}</tbody>
        </table>
        ${idleInsts.length > 0 ? `
          <details style="background:#F8FAFC; border:1px solid #CBD5E1; border-radius:6px; padding:8px 12px;">
            <summary style="cursor:pointer; font-weight:700; font-size:0.83rem; color:#475569;">📦 展開其餘未掛載的型錄儀器（共 ${idleInsts.length} 台）</summary>
            <table class="meas-table" style="margin-top:6px;">
              <thead><tr><th>Mount</th><th>儀器名稱</th><th>Sub</th><th>Settings</th><th>Switch</th><th>Functions</th><th>Version</th></tr></thead>
              <tbody>${idleInsts.map(renderInstRow).join('')}</tbody>
            </table>
          </details>
        ` : ''}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-top:4px; border-top:1px solid #E2E8F0;">
        <button onclick="switchGlobalEditorTab('hub')" class="btn" style="padding:7px 16px; font-size:0.9rem; background:#1E293B; color:#FFFFFF; border:none; border-radius:7px; font-weight:800;">⬅ 返回編修主入口</button>
        <button onclick="applyGlobalEditorAndReaudit()" class="btn btn-primary-green" style="padding:8px 20px; font-size:0.93rem; font-weight:900;">
          ✔ 套用設定並記憶修改
        </button>
      </div>
    </div>
  `;
}

function _renderIniSaveBarHtml(targetMode) {
  const autoOpen = (STATE.iniAutoPopupNotepad !== false);
  const labelFile = targetMode === 'system' ? 'System.ini' : 'Global.ini';
  const hasDiff = !!STATE.iniPostSaveDiffState;
  const diffHtml = hasDiff ? _renderIniPostSaveDiffHtml() : '';
  return `
    <div id="iniSaveResultBanner" style="display:${hasDiff ? 'block' : 'none'}; margin-top:4px;">${diffHtml}</div>

    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-top:8px; border-top:1px solid #E2E8F0;">
      <label style="display:inline-flex; align-items:center; gap:7px; cursor:pointer; font-size:0.86rem; font-weight:700; color:#334155; user-select:none;">
        <input type="checkbox" ${autoOpen ? 'checked' : ''} onchange="STATE.iniAutoPopupNotepad=this.checked; renderGlobalEditorPanel();" style="width:16px; height:16px; accent-color:#16A34A; cursor:pointer;">
        <span>存檔後自動彈出 ${labelFile} 記事本 (Notepad)</span>
      </label>
      <button onclick="saveAndOpenModifiedIni('${targetMode}')" class="btn btn-primary-green" style="padding:9px 24px; font-size:0.97rem; font-weight:900; box-shadow:0 3px 10px rgba(22,163,74,0.3);">
        ${autoOpen ? `💾 存檔並直接彈出 ${labelFile} 記事本` : `💾 存檔 ${labelFile} 並顯示紅框比對`}
      </button>
    </div>
  `;
}

function _buildCompactDiffRows(rows) {
  const n = rows.length;
  const keep = new Array(n).fill(false);
  rows.forEach((r, idx) => {
    if (r.tier === 'user_red' || r.tier === 'auto_blue') {
      for (let k = Math.max(0, idx - 1); k <= Math.min(n - 1, idx + 1); k++) keep[k] = true;
      // Keep the nearest [Section] header above this change
      for (let k = idx; k >= 0; k--) {
        if ((rows[k].new_line || rows[k].old_line || '').trim().startsWith('[')) {
          keep[k] = true;
          break;
        }
      }
    }
  });
  const out = [];
  let skipCount = 0;
  for (let i = 0; i < n; i++) {
    if (keep[i]) {
      if (skipCount > 0) {
        out.push({ op: 'ellipsis', skipped: skipCount });
        skipCount = 0;
      }
      out.push(rows[i]);
    } else {
      skipCount += 1;
    }
  }
  if (skipCount > 0) out.push({ op: 'ellipsis', skipped: skipCount });
  return out;
}

function _renderIniPostSaveDiffHtml() {
  const st = STATE.iniPostSaveDiffState;
  if (!st || !st.data || !st.data.ini_diffs) return '';
  const data = st.data;
  const activeKey = st.activeFile === 'global' ? 'global' : 'system';
  const sysDiff = data.ini_diffs.system || {};
  const glbDiff = data.ini_diffs.global || {};
  const curDiff = activeKey === 'global' ? glbDiff : sysDiff;
  const rowsAll = curDiff.rows || [];
  const showFull = !!st.showFull;
  const hasAnyDiff = (curDiff.user_diff_count || 0) > 0 || (curDiff.auto_diff_count || 0) > 0;
  const visibleRows = (!showFull && hasAnyDiff) ? _buildCompactDiffRows(rowsAll) : (showFull ? rowsAll : rowsAll.slice(0, 12));

  const sysCnt = sysDiff.user_diff_count || 0;
  const glbCnt = glbDiff.user_diff_count || 0;
  const fileLabel = activeKey === 'global' ? 'Global.ini' : 'System.ini';

  const rowHtml = visibleRows.map((r, rIdx) => {
    if (r.op === 'ellipsis') {
      return `
        <tr>
          <td colspan="4" style="text-align:center; padding:5px 8px; background:#F8FAFC; color:#64748B; font-size:0.78rem; border-top:1px dashed #CBD5E1; border-bottom:1px dashed #CBD5E1;">
            ⋯ 略過 ${r.skipped} 行未異動設定（點上方「展開全文對照」可檢視完整檔案） ⋯
          </td>
        </tr>
      `;
    }
    const isRed = (r.tier === 'user_red');
    const isBlue = (r.tier === 'auto_blue');
    const rowCls = isRed ? 'ini-red-diff-row' : (isBlue ? 'ini-blue-diff-row' : '');
    const oldBg = isRed ? '#FEF2F2' : (isBlue ? '#EFF6FF' : '#FFFFFF');
    const newBg = isRed ? '#FFF1F2' : (isBlue ? '#EFF6FF' : '#FFFFFF');
    const boxStyleL = isRed
      ? 'border-top:2px solid #DC2626; border-bottom:2px solid #DC2626; border-left:2px solid #DC2626;'
      : (isBlue ? 'border-top:1.5px solid #3B82F6; border-bottom:1.5px solid #3B82F6; border-left:1.5px solid #3B82F6;' : 'border-bottom:1px solid #F1F5F9;');
    const boxStyleR = isRed
      ? 'border-top:2px solid #DC2626; border-bottom:2px solid #DC2626; border-right:2px solid #DC2626;'
      : (isBlue ? 'border-top:1.5px solid #3B82F6; border-bottom:1.5px solid #3B82F6; border-right:1.5px solid #3B82F6;' : 'border-bottom:1px solid #F1F5F9;');

    const badgeL = isRed
      ? `<span style="display:inline-block; background:#FEE2E2; color:#991B1B; font-size:0.72rem; font-weight:900; padding:0 5px; border-radius:4px; margin-right:5px;">原本</span>`
      : (isBlue ? `<span style="display:inline-block; background:#DBEAFE; color:#1E40AF; font-size:0.72rem; font-weight:800; padding:0 5px; border-radius:4px; margin-right:5px;">原系統</span>` : '');
    const badgeR = isRed
      ? `<span style="display:inline-block; background:#DC2626; color:#FFFFFF; font-size:0.72rem; font-weight:900; padding:0 5px; border-radius:4px; margin-right:5px;">紅框修改</span>`
      : (isBlue ? `<span style="display:inline-block; background:#2563EB; color:#FFFFFF; font-size:0.72rem; font-weight:800; padding:0 5px; border-radius:4px; margin-right:5px;">系統連動</span>` : '');

    const oldTxtColor = isRed ? '#991B1B' : (isBlue ? '#1E3A8A' : '#64748B');
    const newTxtColor = isRed ? '#0F172A' : (isBlue ? '#1E3A8A' : '#475569');
    const oldWeight = isRed ? 'font-weight:700;' : '';
    const newWeight = isRed ? 'font-weight:900;' : '';

    return `
      <tr class="${rowCls}" data-diff-idx="${rIdx}">
        <td class="mono" style="width:38px; text-align:right; padding:4px 6px; font-size:0.76rem; color:#94A3B8; background:${oldBg}; ${boxStyleL}">${r.old_no || ''}</td>
        <td class="mono" style="width:48%; padding:4px 8px; font-size:0.81rem; color:${oldTxtColor}; background:${oldBg}; ${oldWeight} word-break:break-all; border-right:1px solid #CBD5E1; ${isRed ? 'border-top:2px solid #DC2626; border-bottom:2px solid #DC2626;' : (isBlue ? 'border-top:1.5px solid #3B82F6; border-bottom:1.5px solid #3B82F6;' : 'border-bottom:1px solid #F1F5F9;')}">${badgeL}${r.old_line ? _escAttr(r.old_line) : '<span style="color:#94A3B8; font-style:italic;">(原本無此行)</span>'}</td>
        <td class="mono" style="width:38px; text-align:right; padding:4px 6px; font-size:0.76rem; color:#94A3B8; background:${newBg}; border-bottom:1px solid #F1F5F9; ${isRed ? 'border-top:2px solid #DC2626; border-bottom:2px solid #DC2626;' : (isBlue ? 'border-top:1.5px solid #3B82F6; border-bottom:1.5px solid #3B82F6;' : '')}">${r.new_no || ''}</td>
        <td class="mono" style="width:48%; padding:4px 8px; font-size:0.81rem; color:${newTxtColor}; background:${newBg}; ${newWeight} word-break:break-all; ${boxStyleR}">${badgeR}${r.new_line ? _escAttr(r.new_line) : '<span style="color:#94A3B8; font-style:italic;">(已移除)</span>'}</td>
      </tr>
    `;
  }).join('');

  return `
    <div style="background:#FFFFFF; border:2px solid #16A34A; border-radius:10px; overflow:hidden; box-shadow:0 4px 14px rgba(15,23,42,0.08);">
      <div style="background:#DCFCE7; border-bottom:1.5px solid #86EFAC; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div>
          <div style="font-weight:900; color:#14532D; font-size:0.94rem;">
            ${data.open_notepad ? '✅ 已成功寫入硬碟並彈出記事本！以下為存檔前後紅框對照：' : '✅ 已成功寫入硬碟！以下為存檔前後紅框對照：'}
          </div>
          <div class="mono" style="font-size:0.78rem; color:#166534; margin-top:2px; word-break:break-all;">
            目前檢視：<b>${fileLabel}</b> (${_escAttr(curDiff.file_path || '')})
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          ${curDiff.created_from_template ? '<span style="background:#DBEAFE; color:#1E40AF; border:1px solid #60A5FA; font-size:0.77rem; font-weight:800; padding:3px 9px; border-radius:999px;">🆕 原目錄無現成 INI，已依標準範本自動建立並對照修改處</span>' : ''}
          <button type="button" class="btn" style="padding:4px 10px; font-size:0.8rem; font-weight:800; background:${activeKey === 'system' ? '#0F172A' : '#FFFFFF'}; color:${activeKey === 'system' ? '#FFFFFF' : '#334155'}; border:1px solid #94A3B8;" onclick="switchIniPostSaveFile('system')">
            System.ini ${sysCnt > 0 ? `(${sysCnt} 處紅框)` : '(無手動異動)'}
          </button>
          <button type="button" class="btn" style="padding:4px 10px; font-size:0.8rem; font-weight:800; background:${activeKey === 'global' ? '#0F172A' : '#FFFFFF'}; color:${activeKey === 'global' ? '#FFFFFF' : '#334155'}; border:1px solid #94A3B8;" onclick="switchIniPostSaveFile('global')">
            Global.ini ${glbCnt > 0 ? `(${glbCnt} 處紅框)` : '(無手動異動)'}
          </button>
        </div>
      </div>

      <div style="background:#F8FAFC; border-bottom:1px solid #E2E8F0; padding:7px 12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; font-size:0.8rem;">
          <span style="display:inline-flex; align-items:center; gap:4px; background:#FEF2F2; color:#991B1B; border:1.5px solid #DC2626; padding:2px 8px; border-radius:5px; font-weight:900;">
            紅框：手動修改 (${curDiff.user_diff_count || 0})
          </span>
          <span style="display:inline-flex; align-items:center; gap:4px; background:#EFF6FF; color:#1E40AF; border:1px solid #3B82F6; padding:2px 8px; border-radius:5px; font-weight:800;">
            藍框：系統連動 / Checksum (${curDiff.auto_diff_count || 0})
          </span>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${hasAnyDiff ? `
            <button type="button" class="btn" style="padding:4px 10px; font-size:0.8rem; font-weight:800; background:#FFFFFF; border:1px solid #94A3B8; color:#0F172A;" onclick="toggleIniPostSaveFullView()">
              ${showFull ? '🔍 只看紅框變更' : `📄 展開全文對照 (${curDiff.total_lines || rowsAll.length} 行)`}
            </button>
          ` : ''}
          ${(curDiff.user_diff_count || 0) > 0 ? `
            <button type="button" class="btn" style="padding:4px 10px; font-size:0.8rem; font-weight:800; background:#FEF2F2; border:1px solid #EF4444; color:#991B1B;" onclick="jumpNextIniRedDiff()">
              ⬇ 跳至下一處紅框
            </button>
          ` : ''}
          <button type="button" class="btn" style="padding:4px 10px; font-size:0.8rem; font-weight:800; background:#FFFFFF; border:1px solid #94A3B8; color:#334155;" onclick="reopenSavedIniNotepad('${activeKey}')">
            📝 開啟記事本
          </button>
          ${(sysCnt > 0 || glbCnt > 0) ? `
            <button type="button" class="btn" style="padding:4px 10px; font-size:0.8rem; font-weight:800; background:#FFFBEB; border:1px solid #F59E0B; color:#92400E;" onclick="restoreIniBeforeSave()">
              ↩️ 還原修改前並重存
            </button>
          ` : ''}
          <button type="button" class="btn" style="padding:4px 8px; font-size:0.8rem; background:#F1F5F9; border:1px solid #CBD5E1; color:#475569;" onclick="closeIniPostSaveDiff()" title="收合比對區">✕</button>
        </div>
      </div>

      ${!hasAnyDiff ? `
        <div style="padding:14px; text-align:center; font-size:0.88rem; font-weight:800; color:#15803D; background:#F0FDF4;">
          ✅ 此份 ${fileLabel} 內容與修改前完全一致（0 處差異）
        </div>
      ` : `
        <div id="iniPostSaveDiffScroll" style="max-height:360px; overflow:auto; background:#FFFFFF;">
          <table style="width:100%; border-collapse:collapse; table-layout:fixed;">
            <thead style="position:sticky; top:0; z-index:2; background:#1E293B; color:#F8FAFC; font-size:0.79rem;">
              <tr>
                <th style="width:38px; padding:6px 4px; text-align:right; color:#94A3B8;">#</th>
                <th style="width:48%; padding:6px 8px; text-align:left; border-right:1px solid #475569;">📄 修改前（原始 ${fileLabel}）</th>
                <th style="width:38px; padding:6px 4px; text-align:right; color:#94A3B8;">#</th>
                <th style="width:48%; padding:6px 8px; text-align:left;">📄 修改後（已寫入硬碟之 ${fileLabel}）</th>
              </tr>
            </thead>
            <tbody>
              ${rowHtml}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

function toggleIniPostSaveFullView() {
  if (!STATE.iniPostSaveDiffState) return;
  STATE.iniPostSaveDiffState.showFull = !STATE.iniPostSaveDiffState.showFull;
  const banner = document.getElementById('iniSaveResultBanner');
  if (banner) banner.innerHTML = _renderIniPostSaveDiffHtml();
}

function switchIniPostSaveFile(fileKey) {
  if (!STATE.iniPostSaveDiffState) return;
  STATE.iniPostSaveDiffState.activeFile = (fileKey === 'global' ? 'global' : 'system');
  STATE.iniPostSaveDiffState.focusIdx = 0;
  const banner = document.getElementById('iniSaveResultBanner');
  if (banner) banner.innerHTML = _renderIniPostSaveDiffHtml();
}

function jumpNextIniRedDiff() {
  if (!STATE.iniPostSaveDiffState) return;
  const rows = Array.from(document.querySelectorAll('#iniPostSaveDiffScroll tr.ini-red-diff-row'));
  if (!rows.length) return;
  const idx = (STATE.iniPostSaveDiffState.focusIdx || 0) % rows.length;
  rows[idx].scrollIntoView({ behavior: 'smooth', block: 'center' });
  STATE.iniPostSaveDiffState.focusIdx = (idx + 1) % rows.length;
}

function closeIniPostSaveDiff() {
  STATE.iniPostSaveDiffState = null;
  const banner = document.getElementById('iniSaveResultBanner');
  if (banner) {
    banner.style.display = 'none';
    banner.innerHTML = '';
  }
}

async function reopenSavedIniNotepad(fileKey) {
  if (!STATE.workspace) return;
  await fetch('/api/save_and_open_ini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      file_path: STATE.selectedPath || '',
      workspace: STATE.workspace,
      open_target: fileKey === 'global' ? 'global' : 'system',
      open_notepad: true
    })
  });
}

async function restoreIniBeforeSave() {
  if (!STATE.iniPostSaveDiffState || !STATE.iniPostSaveDiffState.data || !STATE.iniPostSaveDiffState.data.ini_diffs) return;
  const diffs = STATE.iniPostSaveDiffState.data.ini_diffs;
  const restores = [];
  if (diffs.system && diffs.system.file_path && diffs.system.before_text !== undefined) {
    restores.push({ file_path: diffs.system.file_path, content: diffs.system.before_text });
  }
  if (diffs.global && diffs.global.file_path && diffs.global.before_text !== undefined) {
    restores.push({ file_path: diffs.global.file_path, content: diffs.global.before_text });
  }
  if (!restores.length) return;

  const res = await fetch('/api/restore_ini_text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restores })
  });
  const ret = await res.json();
  if (ret.status !== 'ok') {
    alert(ret.message || '還原 INI 失敗');
    return;
  }
  revertAllIniChanges();
  STATE.iniPostSaveDiffState = null;
  const banner = document.getElementById('iniSaveResultBanner');
  if (banner) {
    banner.style.display = 'block';
    banner.innerHTML = `<div style="background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:8px; padding:10px 14px; font-weight:800; color:#92400E;">↩️ 已將修改還原為原始設定並寫回硬碟！</div>`;
  }
}

async function saveAndOpenModifiedIni(targetMode) {
  if (!STATE.workspace) {
    alert('請先載入腳本！');
    return;
  }
  _ensureIniSnapshots(STATE.workspace);
  const gEntries = _collectIniDiffEntries(STATE.origGlobalIni, STATE.workspace.global_ini, 'Global.ini');
  const sEntries = _collectIniDiffEntries(STATE.origSystemIni, STATE.workspace.system_ini, 'System.ini');
  const userChangedSysKeys = sEntries.filter(e => e.isChanged).map(e => e.key);
  const userChangedGlbKeys = gEntries.filter(e => e.isChanged).map(e => e.key);
  const gChanged = userChangedGlbKeys.length;
  const sChanged = userChangedSysKeys.length;

  let openTarget = targetMode || 'auto';
  if (openTarget === 'auto') {
    if (gChanged > 0 && sChanged > 0) openTarget = 'both';
    else if (sChanged > 0 && gChanged === 0) openTarget = 'system';
    else openTarget = 'global';
  }
  const openNotepad = (STATE.iniAutoPopupNotepad !== false);

  const runSaveIni = async () => {
    const bodyObj = {
      file_path: STATE.selectedPath || '',
      workspace: STATE.workspace,
      open_target: openTarget,
      open_notepad: openNotepad,
      orig_system_ini: STATE.origSystemIni,
      orig_global_ini: STATE.origGlobalIni,
      user_changed_system_keys: userChangedSysKeys,
      user_changed_global_keys: userChangedGlbKeys
    };
    if (STATE.iniSessionBeforeTexts) {
      bodyObj.session_before_system_text = STATE.iniSessionBeforeTexts.system;
      bodyObj.session_before_global_text = STATE.iniSessionBeforeTexts.global;
    }
    const res = await fetch('/api/save_and_open_ini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyObj)
    });
    return await res.json();
  };

  const data = (typeof withLoadingTimer === 'function')
    ? await withLoadingTimer(
        openNotepad ? '正在寫入 INI 設定檔並喚醒開啟記事本視窗' : '正在寫入 INI 設定檔並產生前後紅框比對',
        runSaveIni,
        1100,
        openNotepad
          ? '正在同步更新 Global.ini 與 System.ini 並將記事本 (Notepad) 拉至桌面最上層...'
          : '正在同步更新 Global.ini 與 System.ini 並對比修改前後內容...'
      )
    : await runSaveIni();

  if (data.status !== 'ok') {
    alert(data.message || '儲存 INI 失敗');
    return;
  }
  if (!STATE.iniSessionBeforeTexts && data.ini_diffs) {
    STATE.iniSessionBeforeTexts = {
      system: (data.ini_diffs.system && data.ini_diffs.system.before_text) || '',
      global: (data.ini_diffs.global && data.ini_diffs.global.before_text) || ''
    };
  }
  const preferFile = (targetMode === 'system' || (targetMode !== 'global' && sChanged > 0 && gChanged === 0)) ? 'system' : 'global';
  STATE.iniPostSaveDiffState = {
    activeFile: preferFile,
    showFull: false,
    focusIdx: 0,
    data
  };
  const banner = document.getElementById('iniSaveResultBanner');
  if (banner) {
    banner.style.display = 'block';
    banner.innerHTML = _renderIniPostSaveDiffHtml();
    banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function toggleGlobalEditorPanel(forceTab) {
  const box = document.getElementById('auditGlobalEditor');
  if (!box || !STATE.workspace) return;
  if (forceTab) {
    // Map legacy 'ini_diff' to 'hub'
    AUDIT_GLOBAL_TAB = (forceTab === 'ini_diff') ? 'hub' : forceTab;
    box.style.display = 'block';
    renderGlobalEditorPanel();
    return;
  }
  const willShow = (box.style.display === 'none' || !box.style.display);
  box.style.display = willShow ? 'block' : 'none';
  if (willShow) renderGlobalEditorPanel();
}

function switchGlobalEditorTab(tab) {
  AUDIT_GLOBAL_TAB = (tab === 'ini_diff') ? 'hub' : tab;
  renderGlobalEditorPanel();
}

function _findKeyByPrefix(obj, prefix, fallback) {
  if (!obj) return fallback;
  const k = Object.keys(obj).find(x => x.toLowerCase().startsWith(prefix.toLowerCase()));
  return k || fallback;
}

function _escAttr(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function _collectUsedVarsAndInstruments(ws) {
  const usedVars = new Set();
  const usedInstRefs = new Set();
  const reVar = /\*\$\(([^)]+)\)/g;

  const scanText = (txt) => {
    if (!txt) return;
    let m;
    while ((m = reVar.exec(String(txt))) !== null) {
      usedVars.add(m[1].trim());
    }
  };

  (ws.duts || []).forEach(d => Object.values(d).forEach(scanText));
  (ws.instruments || []).forEach(inst => Object.values(inst).forEach(scanText));
  Object.values(ws.stations || {}).forEach(steps => {
    steps.forEach(s => {
      Object.values(s).forEach(scanText);
      const instCol = String(s.Instrument || '').trim();
      if (instCol) usedInstRefs.add(instCol.toLowerCase());
    });
  });
  return { usedVars, usedInstRefs };
}

function _parseScanBarcode(raw) {
  const s = String(raw || '').trim();
  if (!s) return { simple: true, empty: true, name: 'ISN', len: '', pat: '' };
  if (s.includes(';')) return { simple: false, empty: false, raw: s };
  const m = s.match(/^\{\s*([^,}]*)\s*,\s*([^,}]*)\s*,\s*([^}]*?)\s*\}$/);
  if (!m) return { simple: false, empty: false, raw: s };
  return { simple: true, empty: false, name: (m[1] || 'ISN').trim(), len: m[2].trim(), pat: m[3].trim() };
}

window._toggleDutScanBlank = function (dutIdx, scanKey, enable) {
  const d = STATE.workspace && STATE.workspace.duts && STATE.workspace.duts[dutIdx];
  if (!d) return;
  if (enable) {
    const defLen = (STATE && STATE.lastIsnLen) ? String(STATE.lastIsnLen) : '15';
    const defPat = (STATE && STATE.lastIsnPat) ? String(STATE.lastIsnPat) : '[0-9A-Z]';
    d[scanKey] = `{ ISN,${defLen},${defPat} }`;
  } else {
    d[scanKey] = '';
  }
  _recordPendingIniNotice(`Excel DUTs 第 ${dutIdx + 1} 列條碼規則已更新為: ${d[scanKey] || '(免掃條碼/留空)'}`);
  renderGlobalEditorPanel();
};

function _updateScanBarcodeField(dutIdx, scanKey, field, val, rerender = false) {
  const d = STATE.workspace.duts[dutIdx];
  if (!d) return;
  const parsed = _parseScanBarcode(d[scanKey]);
  if (!parsed.simple || parsed.empty) return;
  parsed[field] = String(val).trim();
  d[scanKey] = `{ ${parsed.name},${parsed.len},${parsed.pat} }`;
  if (field === 'len') {
    STATE.lastIsnLen = parsed.len;
    const topLenEl = document.getElementById('geIsnLen');
    if (topLenEl && topLenEl.value !== parsed.len) topLenEl.value = parsed.len;
  } else if (field === 'pat') {
    STATE.lastIsnPat = parsed.pat;
    const topPatEl = document.getElementById('geIsnPat');
    if (topPatEl && topPatEl.value !== parsed.pat) topPatEl.value = parsed.pat;
  }
  _recordPendingIniNotice(`Excel DUTs 條碼規則已改為: ${d[scanKey]}`);
  if (rerender) renderGlobalEditorPanel();
}

function _parseConn1(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]*)"$/);
  if (!m) return { structured: false, raw: s };
  const parts = m[3].split(',');
  if (m[1].toUpperCase() === 'UDP' && parts.length >= 3) {
    return { structured: true, proto: m[1], cname: m[2], pcIp: parts[0], dutIp: parts[1], port: parts[2], rest: parts.slice(3) };
  }
  return { structured: false, raw: s };
}

function _updateConn1Field(dutIdx, connKey, field, val) {
  const d = STATE.workspace.duts[dutIdx];
  const p = _parseConn1(d[connKey]);
  if (!p.structured) return;
  p[field] = val;
  const connStr = [p.pcIp, p.dutIp, p.port, ...p.rest].join(',');
  d[connKey] = `"${p.proto}","${p.cname}","${connStr}"`;
}

function renderGlobalEditorPanel() {
  const box = document.getElementById('auditGlobalEditor');
  if (!box || !STATE.workspace) return;
  const ws = STATE.workspace;
  _ensureIniSnapshots(ws);
  const { usedVars, usedInstRefs } = _collectUsedVarsAndInstruments(ws);

  let innerHtml = '';
  if (AUDIT_GLOBAL_TAB === 'system') {
    innerHtml = _renderSystemIniFullPageHtml(ws);
  } else if (AUDIT_GLOBAL_TAB === 'global') {
    innerHtml = _renderGlobalIniFullPageHtml(ws, usedVars);
  } else if (AUDIT_GLOBAL_TAB === 'station_isn') {
    innerHtml = _renderStationIsnFullPageHtml(ws, usedInstRefs);
  } else if (AUDIT_GLOBAL_TAB === 'inst_com') {
    innerHtml = _renderInstMountFullPageHtml(ws, usedInstRefs);
  } else {
    innerHtml = _renderGlobalHubAccordionHtml(ws, usedVars, usedInstRefs);
  }

  box.innerHTML = `
    <div style="background:#FFFFFF; border:1.5px solid #3B82F6; border-radius:10px; padding:14px 16px; margin-bottom:12px; box-shadow:0 4px 14px rgba(15,23,42,0.06);">
      ${innerHtml}
    </div>
  `;

  const fBar = document.getElementById('editorFileBar');
  if (fBar && STATE && STATE.workspace && Object.keys(STATE.workspace.stations || {}).length > 0) {
    fBar.style.display = (AUDIT_GLOBAL_TAB === 'hub') ? 'flex' : 'none';
  }
  const pBar = document.getElementById('pendingChangesBar');
  if (pBar) {
    const hasPend = (STATE && Array.isArray(STATE.pendingInserts) && STATE.pendingInserts.length > 0);
    pBar.style.display = (AUDIT_GLOBAL_TAB === 'hub' && hasPend) ? 'block' : 'none';
  }
  const expBar = document.getElementById('editorExportBar');
  if (expBar) {
    expBar.style.display = (AUDIT_GLOBAL_TAB === 'hub') ? 'flex' : 'none';
  }
}

function toggleDutLoadState(idx) {
  const d = STATE.workspace.duts[idx];
  const cur = String(d['Load'] || '').trim();
  const isEnabled = cur !== '' && cur.toLowerCase() !== 'false' && cur !== '0';
  d['Load'] = isEnabled ? 'false' : '*(Load_1)';
  renderGlobalEditorPanel();
}

function _ensureStationSheetExists(stName) {
  if (!STATE.workspace || !stName) return;
  const cleanName = String(stName).split(',')[0].trim();
  if (!cleanName || cleanName.startsWith('*$(')) return;
  STATE.workspace.stations = STATE.workspace.stations || {};
  if (!STATE.workspace.stations[cleanName]) {
    STATE.workspace.stations[cleanName] = [
      { Index: '000', Phase: '0', Title: '0,PreTest Check Route,3', Marco: '', Instrument: '', Switch: '', Send: ':SFIS.CheckRoute', Reply: '0', EndPrompt: '', Ref: '', Validation: '', Prompt: '', Waiting: '', ExecMode: '8', Description: 'SFIS#-#Check Route', TestID: 'CACK088' },
      { Index: '001', Phase: '1', Title: `0,${cleanName} Init Step,3`, Marco: '', Instrument: '', Switch: '', Send: ':Delay,"200"', Reply: '0', EndPrompt: '', Ref: '', Validation: '', Prompt: '', Waiting: '', ExecMode: '0', Description: `PC#-#${cleanName} Initial Delay`, TestID: 'OTFX054' },
      { Index: '002', Phase: '97', Title: '1,End Test Safe Teardown,1', Marco: '', Instrument: '', Switch: '', Send: ':Disconnect,"UART"', Reply: '0', EndPrompt: '', Ref: '', Validation: '', Prompt: '', Waiting: '', ExecMode: '3', Description: 'PC#-#Disconnect DUT UART', TestID: 'B7PL025' }
    ];
    STATE.pendingInserts = STATE.pendingInserts || [];
    if (!STATE.pendingInserts.some(p => p.sheet === cleanName && p.inst === '新增測試站')) {
      STATE.pendingInserts.push({
        sheet: cleanName,
        inst: '新增測試站',
        summary: `已建立新工作表 [${cleanName}]（匯出 *_FIXED.xlsx 時將自動產生此 Excel 分頁）`
      });
    }
    if (typeof syncEditorView === 'function') syncEditorView();
    if (typeof updatePendingBar === 'function') updatePendingBar();
  }
}

function onDutStationInputChange(dutIdx, newVal) {
  if (!STATE.workspace || !STATE.workspace.duts[dutIdx]) return;
  STATE.workspace.duts[dutIdx]['Station'] = newVal;
  const sheetName = String(newVal || '').split(',')[0].trim();
  if (sheetName) {
    _ensureStationSheetExists(sheetName);
  }
}

function addNewDutRow() {
  const rawName = prompt('請輸入要新增的測試站工作表名稱（例如 JOVIAN、FT2）：', 'JOVIAN');
  if (rawName === null) return;
  const stName = (rawName.split(',')[0] || '').trim() || `STATION_${(STATE.workspace.duts || []).length + 1}`;
  const duts = STATE.workspace.duts = STATE.workspace.duts || [];
  const sample = duts[0] || {};
  const scanKey = _findKeyByPrefix(sample, 'ScanBarcode', 'ScanBarcode( {Name,Lengh,Pattern} )');
  const connKey = _findKeyByPrefix(sample, 'Connection1', 'Connection1(Type,Name,ConnectString)');
  const proj = (STATE.workspace && STATE.workspace.project_name) || 'PROJ';
  const newRow = {
    'Load': '*(Load_1)',
    'DUT Name': `${proj}$${stName}`,
    'Station': `${stName},${duts.length + 1}`,
    'Parameter': '*(PCIP_1),1',
    'SFIS_DeviceID': '*(DEVID_1)'
  };
  newRow[scanKey] = `{ ISN,${STATE.lastIsnLen || 15},${STATE.lastIsnPat || '[0-9A-Z]'} }`;
  newRow[connKey] = '"UDP","LAN","*(PCIP_1),192.168.100.10,2345,0,10000"';
  duts.push(newRow);
  _ensureStationSheetExists(stName);
  renderGlobalEditorPanel();
}

function filterGlobalExtraVars(query) {
  const q = String(query || '').trim().toLowerCase();
  document.querySelectorAll('#globalExtraVarsGrid .global-extra-var-item').forEach(el => {
    const hay = el.getAttribute('data-search') || '';
    el.style.display = (!q || hay.includes(q)) ? 'block' : 'none';
  });
}

function appendMountStation(instIdx, stName) {
  if (!stName) return;
  const inst = STATE.workspace.instruments[instIdx];
  const cur = String(inst['Mount'] || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!cur.includes(stName)) cur.push(stName);
  inst['Mount'] = cur.join(',');
  renderGlobalEditorPanel();
}

function toggleInstMountStation(instIdx, stName, isChecked) {
  if (!STATE.workspace || !STATE.workspace.instruments || !STATE.workspace.instruments[instIdx] || !stName) return;
  const inst = STATE.workspace.instruments[instIdx];
  let cur = String(inst['Mount'] || '').split(',').map(x => x.trim()).filter(Boolean);
  if (isChecked) {
    if (!cur.includes(stName)) cur.push(stName);
  } else {
    cur = cur.filter(x => x !== stName);
  }
  inst['Mount'] = cur.join(',');
  _recordPendingIniNotice(`儀器 [${inst['Name'] || ''}] 掛載站別更新為: ${inst['Mount'] || '(未掛載)'}`);
  renderGlobalEditorPanel();
}

function addGlobalIniVar() {
  const sec = prompt('請輸入區段名稱（Settings 或 Scripts）：', 'Settings');
  if (!sec || !['Settings', 'Scripts'].includes(sec.trim())) return;
  const k = prompt('請輸入變數名稱（例如 DUT_UR1 或 FW_VERSION）：', '');
  if (!k || !k.trim()) return;
  const v = prompt(`請輸入 ${k.trim()} 的設定值：`, '');
  if (v === null) return;
  setGlobalIniValueLive(sec.trim(), k.trim(), v, true);
}

function batchApplyDutIsn(rerender = true) {
  const lenEl = document.getElementById('geIsnLen');
  const patEl = document.getElementById('geIsnPat');
  const rawLen = lenEl ? lenEl.value.trim() : '';
  if (!rawLen) return;
  const len = Math.max(1, parseInt(rawLen, 10) || 15);
  const pat = (patEl && patEl.value) || STATE.lastIsnPat || '[0-9]';
  STATE.lastIsnLen = String(len);
  STATE.lastIsnPat = pat;
  const rule = `{ ISN,${len},${pat} }`;
  (STATE.workspace.duts || []).forEach(d => {
    const scanKey = _findKeyByPrefix(d, 'ScanBarcode', 'ScanBarcode( {Name,Lengh,Pattern} )');
    d[scanKey] = rule;
  });
  _recordPendingIniNotice(`已將所有站別 ISN 條碼設為 ${len} 碼 (${rule})`);
  if (rerender) renderGlobalEditorPanel();
}

function updatePingStepSend(sheetName, idx, newVal) {
  const step = STATE.workspace.stations[sheetName][idx];
  if (!step) return;
  const oldVal = step.Send || '';
  step.Send = newVal;
  STATE.workspace._modified_cells = STATE.workspace._modified_cells || [];
  STATE.workspace._modified_cells.push({
    sheet: sheetName, row: idx + 2, col_name: 'Send',
    old: oldVal, new: newVal, note: '透過全域微調區修改 Ping IP'
  });
}

async function applyGlobalEditorAndReaudit() {
  if (!STATE.workspace) return;
  if (AUDIT_GLOBAL_TAB === 'station_isn') {
    batchApplyDutIsn(false);
  }
  const runReaudit = async () => {
    const res = await fetch('/api/re_audit', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ workspace: STATE.workspace })
    });
    return await res.json();
  };
  const data = (typeof withLoadingTimer === 'function')
    ? await withLoadingTimer('正在套用 Excel 站別 / ISN 條碼設定並重新體檢', runReaudit, 700)
    : await runReaudit();
  if (data.status !== 'ok') {
    alert(data.message || '覆檢失敗');
    return;
  }
  STATE.report = data.report;
  if (data.isn_info) STATE.isnInfo = data.isn_info;
  STATE.pendingInserts = STATE.pendingInserts || [];
  const labelMap = { station_isn: '站別開關與 ISN', inst_com: '儀器掛載表', system: 'System.ini', global: 'Global.ini' };
  STATE.pendingInserts.push({
    sheet: labelMap[AUDIT_GLOBAL_TAB] || '全域設定',
    inst: 'Excel 全域微調',
    summary: `已暫存設定修改（ISN 條碼：${STATE.lastIsnLen || 15} 碼；請於功能總覽底部統一匯出）`
  });
  AUDIT_GLOBAL_TAB = 'hub';
  renderGlobalEditorPanel();
  renderAuditResults();
}
