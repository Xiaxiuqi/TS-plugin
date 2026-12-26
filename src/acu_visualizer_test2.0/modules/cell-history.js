// ACU Visualizer 2.0 单元格历史记录弹窗模块

import { getCore, getIsolationKey } from '../core/bridge.js';
import { acuSvgIcon } from '../core/constants.js';
import { attachModalScrollLock, removeWithEvents } from '../core/dom-cleanup.js';
import { getCellHistoryAll, saveCellHistoryAll } from '../core/storage.js';
import { escapeCellHtml, formatCellHtml } from './search.js';
import { applyThemeState } from './theme.js';

export { getCellHistoryAll, saveCellHistoryAll };

export function getCellHistory(tableName, rowIndex, colIndex) {
  const allHistory = getCellHistoryAll();
  const key = `${tableName}-${rowIndex}-${colIndex}`;
  const cellHistory = allHistory[key] || [];
  const currentIsolationKey = getIsolationKey();
  return cellHistory.filter(item => {
    const itemIsolationKey = item.isolationKey || '';
    return itemIsolationKey === currentIsolationKey;
  });
}

export function addCellHistory(tableName, rowIndex, colIndex, value) {
  const allHistory = getCellHistoryAll();
  const key = `${tableName}-${rowIndex}-${colIndex}`;
  let history = allHistory[key] || [];
  const currentIsolationKey = getIsolationKey();

  history = history.filter(item => {
    const itemIsolationKey = item.isolationKey || '';
    return !(itemIsolationKey === currentIsolationKey && item.value === value);
  });

  history.unshift({
    value: value,
    timestamp: Date.now(),
    isolationKey: currentIsolationKey,
  });

  const countByIsolationKey = {};
  history = history.filter(item => {
    const itemIsolationKey = item.isolationKey || '';
    countByIsolationKey[itemIsolationKey] = (countByIsolationKey[itemIsolationKey] || 0) + 1;
    return countByIsolationKey[itemIsolationKey] <= 10;
  });

  allHistory[key] = history;
  saveCellHistoryAll(allHistory);
  return history.filter(item => (item.isolationKey || '') === currentIsolationKey);
}

export function recordCellPreviousValue(tableName, rowIndex, colIndex, previousValue) {
  return addCellHistory(tableName, rowIndex, colIndex, previousValue);
}

export function generateHistoryDialogHTML(history, tableName, { isNightMode = false, theme = 'dark' } = {}) {
  const escapedTableName = escapeCellHtml(tableName).replace(/\n/g, ' ');
  let dialogHtml = `
      <div class="acu-plugin-scope acu-history-overlay ${isNightMode ? 'night-mode' : ''} acu-theme-${theme}">
        <div class="acu-history-dialog acu-modal-card is-modal">
          <div class="acu-modal-head acu-history-header">
            <h3 class="acu-modal-title">${acuSvgIcon('history')}<span>历史记录 - ${escapedTableName}</span></h3>
            <button type="button" class="acu-ico-btn acu-history-close" title="关闭">${acuSvgIcon('close')}</button>
          </div>
          <div class="acu-modal-body acu-history-content">
            <div class="acu-field-label acu-history-info">
              <span>共 ${history.length} 条记录 · 最多保留 10 条</span>
              <span>点击任意一条即可恢复该值</span>
            </div>
            <div class="acu-history-list">`;

  history.forEach((item, idx) => {
    const date = new Date(item.timestamp).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const escapedValue = formatCellHtml(item.value);
    const escapedAttributeValue = escapeCellHtml(item.value);
    dialogHtml += `
            <div class="acu-history-item" data-value="${escapedAttributeValue}" data-index="${idx}">
                <div class="acu-history-item-header">
                    <span class="acu-history-item-number">#${idx + 1}</span>
                    <span class="acu-history-item-date">${date}</span>
                </div>
                <div class="acu-history-item-content">${escapedValue}</div>
            </div>`;
  });

  dialogHtml += `
            </div>
          </div>
          <div class="acu-modal-foot acu-history-footer">
            <div class="acu-modal-foot-btns">
              <button type="button" class="acu-btn acu-history-close-btn">关闭</button>
            </div>
          </div>
        </div>
      </div>`;

  return dialogHtml;
}

export function showHistoryMenu(event, cell, tableName, rowIndex, colIndex, deps = {}) {
  const core = deps.core || getCore();
  const { $ } = core;
  const history = getCellHistory(tableName, rowIndex, colIndex);

  if (!history || history.length === 0) {
    deps.showNotification?.('暂无历史记录', 'info');
    return;
  }

  $('.acu-history-overlay').each(function () {
    removeWithEvents($(this));
  });

  const isNightMode = $('.acu-table-container').hasClass('night-mode');
  const config = deps.getConfig ? deps.getConfig() : { theme: 'dark' };
  const $dialog = $(generateHistoryDialogHTML(history, tableName, { isNightMode, theme: config.theme }));
  $('body').append($dialog);
  applyThemeState(core);
  attachModalScrollLock($dialog);

  const closeDialog = () => removeWithEvents($dialog);

  const el = $dialog[0];
  const ownerDoc = el?.ownerDocument || document;
  const escHandler = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDialog();
    }
  };
  ownerDoc.addEventListener('keydown', escHandler);
  if (el) {
    el.__acuKeydownCleanup = () => ownerDoc.removeEventListener('keydown', escHandler);
  }

  let isSubmitting = false;
  $dialog.find('.acu-history-item').on('click.acu', async function () {
    if (isSubmitting) return;
    isSubmitting = true;
    $dialog.find('.acu-history-item').css('pointer-events', 'none').attr('aria-disabled', 'true');

    const value = history[parseInt($(this).attr('data-index'), 10)]?.value ?? $(this).attr('data-value');
    const strValue = String(value || '');
    const currentValue = $(cell).text().replace(/<br>/g, '\n');

    const rawData = deps.getTableData?.();
    const tableKey = $(cell).data('table-key');
    const actualRowIndex = rowIndex + 1;
    const row = rawData?.[tableKey]?.content?.[actualRowIndex];
    const canWriteRawData = Array.isArray(row) && row[colIndex] !== undefined;
    const originalValue = canWriteRawData ? row[colIndex] : undefined;
    if (rawData?.[tableKey]?.content) {
      if (canWriteRawData) row[colIndex] = strValue;
    }

    let saveSuccess = false;
    try {
      saveSuccess = await deps.saveDataToDatabase?.(rawData, {
        type: 'cell_edit',
        tableName,
        rowIndex,
        colIndex,
        newValue: strValue,
      });
    } catch (saveErr) {
      console.warn('[ACU] 历史值恢复保存异常:', saveErr);
      saveSuccess = false;
    }

    if (!saveSuccess) {
      if (canWriteRawData) row[colIndex] = originalValue;
      isSubmitting = false;
      $dialog.find('.acu-history-item').css('pointer-events', '').removeAttr('aria-disabled');
      deps.showNotification?.('保存失败，历史值未恢复到本地', 'error');
      return;
    }

    $(cell).html(formatCellHtml(strValue));
    deps.currentUserEditMap?.add(`${tableName}-${rowIndex}-${colIndex}`);
    if (String(currentValue ?? '') !== String(strValue ?? '')) {
      addCellHistory(tableName, rowIndex, colIndex, currentValue);
    }
    closeDialog();
    deps.showNotification?.('已恢复历史值，标记为用户编辑', 'success');
  });

  $dialog.find('.acu-history-close, .acu-history-close-btn').on('click.acu', closeDialog);

  let mouseDownOnBackdrop = false;
  $dialog
    .on('mousedown.acu', e => {
      mouseDownOnBackdrop = $(e.target).hasClass('acu-history-overlay');
    })
    .on('mouseup.acu', e => {
      if (mouseDownOnBackdrop && $(e.target).hasClass('acu-history-overlay')) {
        closeDialog();
      }
      mouseDownOnBackdrop = false;
    });
}