// Centimani Studio - Layer 2: MTP Excel Importer (0->1 Skeleton) & Limit Sync (1->N Edit)
(function () {
  const MTP_STATE = {
    mode: 'create', // 'create' | 'sync'
    filePath: '',
    fileName: '',
    sheets: [],
    selectedSheet: '',
    headerRow: 1,
    columns: [],
    mapping: { item_col: 0, dl_col: -1, ul_col: -1, unit_col: -1, desc_col: -1 },
    items: [],
    selectedItemIndices: new Set(),
    syncPlan: null,
    selectedDiffIds: new Set(),
    busy: false,
    errorMsg: '',
    statusMsg: ''
  };

  function _esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function _getActiveEditStation() {
    const sel = document.getElementById('editorSheetSel');
    if (sel && sel.value) return sel.value;
    const sts = (window.STATE && window.STATE.workspace && window.STATE.workspace.stations) || {};
    return Object.keys(sts)[0] || 'MB';
  }

  function _colIdxVal(v) {
    return (v === null || v === undefined || v === '') ? -1 : Number(v);
  }

  window.openMtpWizardModal = function (mode = 'create') {
    MTP_STATE.mode = (mode === 'sync') ? 'sync' : 'create';
    MTP_STATE.errorMsg = '';
    MTP_STATE.statusMsg = '';
    MTP_STATE.syncPlan = null;
    const modal = document.getElementById('mtpWizardModal');
    if (!modal) return;
    modal.classList.add('open');
    _renderMtpModal();
  };

  window.closeMtpWizardModal = function () {
    const modal = document.getElementById('mtpWizardModal');
    if (modal) modal.classList.remove('open');
  };

  window.mtpPickNativeFile = async function () {
    MTP_STATE.errorMsg = '';
    try {
      const res = await fetch('/api/pick_file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path_only: true,
          title: '選擇產品 MTP (Manufacturing Test Plan) Excel 檔案 (*.xlsx)'
        })
      });
      const d = await res.json();
      if (d.status === 'cancel') return;
      if (d.status !== 'ok' || !d.file_path) {
        MTP_STATE.errorMsg = d.message || '選取 MTP 檔案失敗';
        _renderMtpModal();
        return;
      }
      await _inspectPath(d.file_path, '', null, null);
    } catch (err) {
      MTP_STATE.errorMsg = '讀取本機 MTP 檔案失敗：' + err;
      _renderMtpModal();
    }
  };

  window.mtpHandleFileInput = async function (inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    MTP_STATE.busy = true;
    MTP_STATE.errorMsg = '';
    _renderMtpModal();
    try {
      const fd = new FormData();
      fd.append('mtp_file', file);
      const res = await fetch('/api/mtp/upload', { method: 'POST', body: fd });
      const d = await res.json();
      if (d.status !== 'ok') {
        MTP_STATE.errorMsg = d.message || '解析上傳的 MTP Excel 失敗';
      } else {
        await _applyInspectResult(d);
      }
    } catch (err) {
      MTP_STATE.errorMsg = '上傳 MTP Excel 失敗：' + err;
    } finally {
      MTP_STATE.busy = false;
      if (inputEl) inputEl.value = '';
      _renderMtpModal();
    }
  };

  async function _inspectPath(filePath, sheetName, headerRow, mapping) {
    MTP_STATE.busy = true;
    MTP_STATE.errorMsg = '';
    MTP_STATE.statusMsg = '';
    _renderMtpModal();
    try {
      const res = await fetch('/api/mtp/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: filePath,
          sheet_name: sheetName || '',
          header_row: headerRow || null,
          mapping: mapping || null
        })
      });
      const d = await res.json();
      if (d.status !== 'ok') {
        MTP_STATE.errorMsg = d.message || '解析 MTP 欄位失敗';
      } else {
        await _applyInspectResult(d);
      }
    } catch (err) {
      MTP_STATE.errorMsg = '解析 MTP 失敗：' + err;
    } finally {
      MTP_STATE.busy = false;
      _renderMtpModal();
    }
  }

  async function _applyInspectResult(d) {
    MTP_STATE.filePath = d.file_path || '';
    MTP_STATE.fileName = d.file_name || '';
    MTP_STATE.sheets = d.sheets || [];
    MTP_STATE.selectedSheet = d.selected_sheet || '';
    MTP_STATE.headerRow = Number(d.header_row) || 1;
    MTP_STATE.columns = d.columns || [];
    const gm = d.guessed_mapping || {};
    MTP_STATE.mapping = {
      item_col: _colIdxVal(gm.item_col),
      dl_col: _colIdxVal(gm.dl_col),
      ul_col: _colIdxVal(gm.ul_col),
      unit_col: _colIdxVal(gm.unit_col),
      desc_col: _colIdxVal(gm.desc_col)
    };
    MTP_STATE.items = d.items || [];
    MTP_STATE.selectedItemIndices = new Set(MTP_STATE.items.map(it => it.idx));
    if (MTP_STATE.mode === 'sync') {
      await _refreshSyncPreview();
    }
  }

  async function _refreshSyncPreview() {
    if (!MTP_STATE.filePath || !window.STATE || !window.STATE.workspace) return;
    const stName = _getActiveEditStation();
    const res = await fetch('/api/mtp/preview_sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspace: window.STATE.workspace,
        station_name: stName,
        file_path: MTP_STATE.filePath,
        sheet_name: MTP_STATE.selectedSheet,
        header_row: MTP_STATE.headerRow,
        mapping: _payloadMapping()
      })
    });
    const d = await res.json();
    if (d.status === 'ok') {
      MTP_STATE.syncPlan = d;
      MTP_STATE.selectedDiffIds = new Set(
        (d.diffs || []).filter(df => df.changed).map(df => df.diff_id)
      );
    } else {
      MTP_STATE.errorMsg = d.message || '比對 Limit 失敗';
    }
  }

  function _payloadMapping() {
    const clean = {};
    ['item_col', 'dl_col', 'ul_col', 'unit_col', 'desc_col'].forEach(k => {
      const v = Number(MTP_STATE.mapping[k]);
      clean[k] = (Number.isFinite(v) && v >= 0) ? v : null;
    });
    return clean;
  }

  window.mtpReloadSheetOrHeader = async function () {
    if (!MTP_STATE.filePath) return;
    const shSel = document.getElementById('mtpSheetSel');
    const hdrInp = document.getElementById('mtpHdrRowInp');
    const nextSheet = shSel ? shSel.value : MTP_STATE.selectedSheet;
    const sheetChanged = (nextSheet !== MTP_STATE.selectedSheet);
    const nextHdr = hdrInp ? Math.max(1, parseInt(hdrInp.value || '1', 10) || 1) : MTP_STATE.headerRow;
    const hdrChanged = (nextHdr !== MTP_STATE.headerRow);
    // Re-guess columns automatically when switching sheet or header row
    await _inspectPath(
      MTP_STATE.filePath,
      nextSheet,
      sheetChanged ? null : nextHdr,
      (sheetChanged || hdrChanged) ? null : _payloadMapping()
    );
  };

  window.mtpOnMappingChange = async function (fieldKey, rawVal) {
    if (!MTP_STATE.filePath) return;
    MTP_STATE.mapping[fieldKey] = parseInt(rawVal, 10);
    await _inspectPath(
      MTP_STATE.filePath,
      MTP_STATE.selectedSheet,
      MTP_STATE.headerRow,
      _payloadMapping()
    );
  };

  window.mtpToggleAllCreateItems = function (checked) {
    if (checked) {
      MTP_STATE.selectedItemIndices = new Set(MTP_STATE.items.map(it => it.idx));
    } else {
      MTP_STATE.selectedItemIndices.clear();
    }
    _renderMtpModal();
  };

  window.mtpToggleCreateItem = function (idx, checked) {
    if (checked) MTP_STATE.selectedItemIndices.add(idx);
    else MTP_STATE.selectedItemIndices.delete(idx);
    const cntEl = document.getElementById('mtpSelCountBadge');
    if (cntEl) cntEl.textContent = `已選 ${MTP_STATE.selectedItemIndices.size} / ${MTP_STATE.items.length} 項`;
  };

  window.mtpToggleAllDiffs = function (checked) {
    const diffs = (MTP_STATE.syncPlan && MTP_STATE.syncPlan.diffs) || [];
    if (checked) {
      MTP_STATE.selectedDiffIds = new Set(diffs.filter(d => d.changed).map(d => d.diff_id));
    } else {
      MTP_STATE.selectedDiffIds.clear();
    }
    _renderMtpModal();
  };

  window.mtpToggleDiffItem = function (diffId, checked) {
    if (checked) MTP_STATE.selectedDiffIds.add(diffId);
    else MTP_STATE.selectedDiffIds.delete(diffId);
  };

  window.mtpApplyBuildBlocks = async function () {
    if (!MTP_STATE.filePath) return;
    const chosen = Array.from(MTP_STATE.selectedItemIndices);
    if (chosen.length === 0) {
      alert('請至少勾選一項 MTP 測項。');
      return;
    }
    MTP_STATE.busy = true;
    _renderMtpModal();
    try {
      const res = await fetch('/api/mtp/build_blocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          file_path: MTP_STATE.filePath,
          sheet_name: MTP_STATE.selectedSheet,
          header_row: MTP_STATE.headerRow,
          mapping: _payloadMapping(),
          selected_indices: chosen
        })
      });
      const d = await res.json();
      if (d.status !== 'ok') {
        MTP_STATE.errorMsg = d.message || '轉換積木失敗';
        _renderMtpModal();
        return;
      }
      if (typeof window.bbInsertImportedMtpBlocks === 'function') {
        window.bbInsertImportedMtpBlocks(d.builder_blocks || [], MTP_STATE.selectedSheet);
      }
      closeMtpWizardModal();
    } catch (err) {
      MTP_STATE.errorMsg = '轉換 MTP 積木時發生錯誤：' + err;
      _renderMtpModal();
    } finally {
      MTP_STATE.busy = false;
    }
  };

  window.mtpApplyLimitSync = async function () {
    const plan = MTP_STATE.syncPlan;
    if (!plan || !window.STATE || !window.STATE.workspace) return;
    const updates = (plan.diffs || []).filter(df => MTP_STATE.selectedDiffIds.has(df.diff_id));
    if (updates.length === 0) {
      alert('請至少勾選一筆要更新的 Limit 項目。');
      return;
    }
    MTP_STATE.busy = true;
    _renderMtpModal();
    try {
      const stName = _getActiveEditStation();
      const res = await fetch('/api/mtp/apply_sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: window.STATE.workspace,
          station_name: stName,
          updates
        })
      });
      const d = await res.json();
      if (d.status !== 'ok') {
        MTP_STATE.errorMsg = d.message || '套用 Limit 更新失敗';
        _renderMtpModal();
        return;
      }
      window.STATE.workspace = d.workspace;
      window.STATE.report = d.report;
      if (typeof renderAuditResults === 'function') renderAuditResults();
      closeMtpWizardModal();
      alert(`已完成「${stName}」共 ${d.applied_count} 處 MTP Limit 同步（修改格將在匯出時以亮黃色標註），請於編輯中心匯出寫入 *_FIXED.xlsx。`);
    } catch (err) {
      MTP_STATE.errorMsg = '套用 Limit 同步失敗：' + err;
      _renderMtpModal();
    } finally {
      MTP_STATE.busy = false;
    }
  };

  function _colOptionsHtml(selectedIdx, allowNone) {
    const opts = [];
    if (allowNone) {
      opts.push(`<option value="-1" ${selectedIdx < 0 ? 'selected' : ''}>(不使用 / 無此欄)</option>`);
    }
    MTP_STATE.columns.forEach(c => {
      opts.push(`<option value="${c.idx}" ${Number(selectedIdx) === Number(c.idx) ? 'selected' : ''}>${_esc(c.col_letter)} 欄：${_esc(c.name)}</option>`);
    });
    return opts.join('');
  }

  function _renderMtpModal() {
    const modal = document.getElementById('mtpWizardModal');
    if (!modal) return;
    const isSync = (MTP_STATE.mode === 'sync');
    const stName = isSync ? _getActiveEditStation() : '';
    const hdrTitle = isSync
      ? `📏 匯入 MTP Excel 同步 Limit — 目標站別：${_esc(stName)}`
      : '📄 匯入 MTP Excel 長測試骨架 (0 → 1 積木產生)';

    let bodyHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px; padding:10px 12px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary-blue" onclick="mtpPickNativeFile()" style="padding:6px 12px; font-weight:800;">
            📂 選擇 MTP Excel 檔案
          </button>
          <label class="btn" style="padding:6px 12px; font-weight:800; cursor:pointer; background:#FFFFFF; border:1.5px solid #94A3B8; color:#0F172A;">
            📤 瀏覽器上傳 (.xlsx)
            <input type="file" accept=".xlsx,.xlsm" style="display:none;" onchange="mtpHandleFileInput(this)">
          </label>
          <span class="mono" style="font-size:0.86rem; font-weight:800; color:${MTP_STATE.filePath ? '#0F172A' : '#64748B'};">
            ${MTP_STATE.filePath ? _esc(MTP_STATE.fileName) : '尚未載入 MTP Excel（支援客戶標準 MTP 或工程師自建 Limit 總表）'}
          </span>
        </div>
        ${MTP_STATE.busy ? '<span style="font-weight:800; color:#2563EB;">⏳ 正在解析 MTP...</span>' : ''}
      </div>
    `;

    if (MTP_STATE.errorMsg) {
      bodyHtml += `
        <div style="background:#FEE2E2; border:1.5px solid #EF4444; color:#7F1D1D; border-radius:7px; padding:8px 12px; font-weight:700;">
          ⚠️ ${_esc(MTP_STATE.errorMsg)}
        </div>
      `;
    }

    if (MTP_STATE.filePath) {
      bodyHtml += `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:8px; background:#EFF6FF; border:1px solid #BFDBFE; border-radius:8px; padding:10px 12px;">
          <label style="font-size:0.82rem; font-weight:800; color:#1E3A8A;">MTP 分頁 (Sheet)
            <select id="mtpSheetSel" onchange="mtpReloadSheetOrHeader()" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #93C5FD; border-radius:5px; font-weight:700; background:#FFFFFF;">
              ${MTP_STATE.sheets.map(sn => `<option value="${_esc(sn)}" ${sn === MTP_STATE.selectedSheet ? 'selected' : ''}>${_esc(sn)}</option>`).join('')}
            </select>
          </label>
          <label style="font-size:0.82rem; font-weight:800; color:#1E3A8A;">標題列號 (Header Row)
            <input id="mtpHdrRowInp" type="number" min="1" max="50" value="${MTP_STATE.headerRow}" onchange="mtpReloadSheetOrHeader()" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #93C5FD; border-radius:5px; font-weight:700; box-sizing:border-box;">
          </label>
          <label style="font-size:0.82rem; font-weight:800; color:#1E3A8A;">測項名稱欄
            <select onchange="mtpOnMappingChange('item_col', this.value)" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #93C5FD; border-radius:5px; font-weight:700; background:#FFFFFF;">
              ${_colOptionsHtml(MTP_STATE.mapping.item_col, false)}
            </select>
          </label>
          <label style="font-size:0.82rem; font-weight:800; color:#1E3A8A;">下限欄 (DL / Min)
            <select onchange="mtpOnMappingChange('dl_col', this.value)" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #93C5FD; border-radius:5px; font-weight:700; background:#FFFFFF;">
              ${_colOptionsHtml(MTP_STATE.mapping.dl_col, true)}
            </select>
          </label>
          <label style="font-size:0.82rem; font-weight:800; color:#1E3A8A;">上限欄 (UL / Max)
            <select onchange="mtpOnMappingChange('ul_col', this.value)" style="width:100%; margin-top:3px; padding:5px 7px; border:1px solid #93C5FD; border-radius:5px; font-weight:700; background:#FFFFFF;">
              ${_colOptionsHtml(MTP_STATE.mapping.ul_col, true)}
            </select>
          </label>
        </div>
      `;

      if (!isSync) {
        const items = MTP_STATE.items || [];
        bodyHtml += `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span id="mtpSelCountBadge" style="font-weight:900; color:#0F172A;">已選 ${MTP_STATE.selectedItemIndices.size} / ${items.length} 項（有 DL/UL 轉 CheckLimit 積木，無規格轉佔位積木）</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn" onclick="mtpToggleAllCreateItems(true)" style="padding:3px 10px; font-size:0.82rem;">全選</button>
              <button type="button" class="btn" onclick="mtpToggleAllCreateItems(false)" style="padding:3px 10px; font-size:0.82rem;">全不選</button>
            </div>
          </div>
          <div style="max-height:330px; overflow:auto; border:1px solid #CBD5E1; border-radius:8px;">
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem;">
              <thead style="position:sticky; top:0; background:#1E293B; color:#FFFFFF;">
                <tr>
                  <th style="padding:6px 8px; width:36px;">選</th>
                  <th style="padding:6px 8px; text-align:left;">MTP 測項名稱</th>
                  <th style="padding:6px 8px; text-align:left;">建議變數名</th>
                  <th style="padding:6px 8px; text-align:center;">下限 (DL)</th>
                  <th style="padding:6px 8px; text-align:center;">上限 (UL)</th>
                  <th style="padding:6px 8px; text-align:center;">單位</th>
                  <th style="padding:6px 8px; text-align:center;">推薦 TestID</th>
                </tr>
              </thead>
              <tbody>
                ${items.length === 0 ? '<tr><td colspan="7" style="text-align:center; padding:18px; color:#64748B;">未偵測到有效測項列，請嘗試調整上方的「標題列號」或「欄位對應」。</td></tr>' : items.map(it => {
                  const chk = MTP_STATE.selectedItemIndices.has(it.idx) ? 'checked' : '';
                  return `
                    <tr style="border-bottom:1px solid #E2E8F0; background:${it.has_limit ? '#FFFFFF' : '#F8FAFC'};">
                      <td style="padding:5px 8px; text-align:center;"><input type="checkbox" ${chk} onchange="mtpToggleCreateItem(${it.idx}, this.checked)"></td>
                      <td style="padding:5px 8px; font-weight:700; color:#0F172A;">${_esc(it.item_name)}</td>
                      <td class="mono" style="padding:5px 8px; color:#1D4ED8;">${_esc(it.var_name)}</td>
                      <td class="mono" style="padding:5px 8px; text-align:center;">${_esc(it.dl || '-')}</td>
                      <td class="mono" style="padding:5px 8px; text-align:center;">${_esc(it.ul || '-')}</td>
                      <td style="padding:5px 8px; text-align:center; color:#475569;">${_esc(it.unit || '-')}</td>
                      <td class="mono" style="padding:5px 8px; text-align:center; font-weight:800; color:#6D28D9;">${_esc(it.test_id)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      } else {
        const plan = MTP_STATE.syncPlan || { total_matched: 0, changed_count: 0, diffs: [] };
        const diffs = plan.diffs || [];
        bodyHtml += `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-weight:900; color:#0F172A;">站別 [${_esc(stName)}] 共配對到 ${plan.total_matched} 筆 Limit（其中 <span style="color:#DC2626;">${plan.changed_count}</span> 筆與 MTP 不同）</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn" onclick="mtpToggleAllDiffs(true)" style="padding:3px 10px; font-size:0.82rem;">全選有變更項</button>
              <button type="button" class="btn" onclick="mtpToggleAllDiffs(false)" style="padding:3px 10px; font-size:0.82rem;">全不選</button>
            </div>
          </div>
          <div style="max-height:330px; overflow:auto; border:1px solid #CBD5E1; border-radius:8px;">
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem;">
              <thead style="position:sticky; top:0; background:#1E293B; color:#FFFFFF;">
                <tr>
                  <th style="padding:6px 8px; width:36px;">套</th>
                  <th style="padding:6px 8px; text-align:center;">Excel列</th>
                  <th style="padding:6px 8px; text-align:left;">腳本變數 / 欄位</th>
                  <th style="padding:6px 8px; text-align:left;">配對 MTP 測項</th>
                  <th style="padding:6px 8px; text-align:center;">原本 DL ~ UL</th>
                  <th style="padding:6px 8px; text-align:center;">MTP 新 DL ~ UL</th>
                  <th style="padding:6px 8px; text-align:center;">狀態</th>
                </tr>
              </thead>
              <tbody>
                ${diffs.length === 0 ? '<tr><td colspan="7" style="text-align:center; padding:18px; color:#64748B;">尚未在目前測試站配對到相同變數或測項名稱，請確認已選擇正確 MTP 分頁與上下限欄位。</td></tr>' : diffs.map(df => {
                  const chk = MTP_STATE.selectedDiffIds.has(df.diff_id) ? 'checked' : '';
                  const bg = df.changed ? '#FFFBEB' : '#FFFFFF';
                  return `
                    <tr style="border-bottom:1px solid #E2E8F0; background:${bg};">
                      <td style="padding:5px 8px; text-align:center;"><input type="checkbox" ${chk} onchange="mtpToggleDiffItem('${_esc(df.diff_id)}', this.checked)"></td>
                      <td class="mono" style="padding:5px 8px; text-align:center;">R${df.excel_row}</td>
                      <td class="mono" style="padding:5px 8px; font-weight:700; color:#0F172A;">${_esc(df.var_name)} <span style="font-size:0.75rem; color:#64748B;">(${_esc(df.target_field)})</span></td>
                      <td style="padding:5px 8px; color:#334155;">${_esc(df.mtp_item_name)}</td>
                      <td class="mono" style="padding:5px 8px; text-align:center; color:#475569;">${_esc(df.old_dl)} ~ ${_esc(df.old_ul)}</td>
                      <td class="mono" style="padding:5px 8px; text-align:center; font-weight:900; color:${df.changed ? '#B91C1C' : '#15803D'};">${_esc(df.new_dl)} ~ ${_esc(df.new_ul)}</td>
                      <td style="padding:5px 8px; text-align:center; font-weight:800; color:${df.changed ? '#D97706' : '#16A34A'};">${df.changed ? '有變更' : '一致'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    const actionBtnHtml = MTP_STATE.filePath
      ? (isSync
          ? `<button id="btnMtpConfirmSync" type="button" onclick="mtpApplyLimitSync()" class="btn btn-primary-green" style="font-weight:900;">✅ 套用勾選之 Limit 更新</button>`
          : `<button id="btnMtpConfirmCreate" type="button" onclick="mtpApplyBuildBlocks()" class="btn btn-primary-green" style="font-weight:900;">✅ 轉為積木並插入流程</button>`)
      : '';

    modal.innerHTML = `
      <div class="modal-panel" style="max-width:960px; width:95%;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:#1E293B; color:#FFFFFF;">
          <div style="font-weight:800; font-size:1rem;">${hdrTitle}</div>
          <button type="button" onclick="closeMtpWizardModal()" class="btn btn-modal-close" style="padding:4px 12px; font-size:0.84rem;">✕ 關閉</button>
        </div>
        <div style="padding:14px 16px; display:flex; flex-direction:column; gap:12px; font-size:calc(var(--app-font-size, 15px) * 0.94);">
          ${bodyHtml}
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px; padding:10px 16px; background:#F1F5F9; border-top:1px solid #CBD5E1;">
          <button type="button" onclick="closeMtpWizardModal()" class="btn" style="background:#FFFFFF; color:#334155; border:1px solid #94A3B8;">取消關閉</button>
          ${actionBtnHtml}
        </div>
      </div>
    `;
  }
})();
