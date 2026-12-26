// ACU Visualizer 2.0 单元格与整行编辑模块

import { getCore, getParentWindow, getSillyTavern } from '../core/bridge.js';
import { acuMenuItemContent, acuSvgIcon } from '../core/constants.js';
import {
  attachModalScrollLock,
  autoGrowAllTextareas,
  autoGrowTextarea,
  bindOutsideClickClose,
  isSamePopupTrigger,
  positionPopupMenu,
  removeWithEvents,
  setPopupTrigger,
} from '../core/dom-cleanup.js';
import { recordCellPreviousValue } from './cell-history.js';
import { escapeCellHtml, formatCellHtml } from './search.js';
import { applyThemeState } from './theme.js';

export function createEmptyRow(colCount) {
  const newRow = [];
  for (let i = 0; i < colCount; i++) {
    if (i === 1) {
      newRow.push('1');
    } else {
      newRow.push('');
    }
  }
  return newRow;
}

function setRowPendingDeletionState($, cell, rowIndex, isPending) {
  const $cell = $(cell);
  const $recordCard = $cell.closest('.acu-record-card');
  if ($recordCard.length) {
    $recordCard.toggleClass('pending-deletion', isPending);
    $recordCard.find('.acu-record-val').toggleClass('pending-deletion-cell', isPending);
    return;
  }

  if ($cell.closest('.acu-horizontal-data-table').length) {
    const $table = $cell.closest('.acu-horizontal-data-table');
    const $rowCells = $table.find('.acu-horizontal-data-cell').filter(function () {
      return Number($(this).attr('data-original-index')) === rowIndex;
    });
    $rowCells.toggleClass('pending-deletion-cell', isPending);
    return;
  }

  $cell.closest('tr').toggleClass('pending-deletion', isPending);
}

export function generateCellMenuHTML({ config, isNightMode, isPendingDelete, showSendToInput }) {
  return isPendingDelete
    ? `
      <div class="acu-plugin-scope acu-cell-menu acu-theme-${config.theme} ${isNightMode ? 'night-mode' : ''}">
          <div class="acu-cell-menu-item restore" data-action="restore">${acuMenuItemContent('restore', '恢复整行')}</div>
          <div class="acu-menu-sep"></div>
          <div class="acu-cell-menu-item close" data-action="close">${acuMenuItemContent('close', '关闭菜单')}</div>
      </div>
    `
    : `
      <div class="acu-plugin-scope acu-cell-menu acu-theme-${config.theme} ${isNightMode ? 'night-mode' : ''}">
          <div class="acu-cell-menu-item edit" data-action="edit">${acuMenuItemContent('edit', '编辑')}</div>
          <div class="acu-cell-menu-item edit" data-action="edit-row">${acuMenuItemContent('rowEdit', '编辑整行')}</div>
          <div class="acu-cell-menu-item history" data-action="history">${acuMenuItemContent('history', '历史记录')}</div>
          <div class="acu-cell-menu-item insert" data-action="insert-above">${acuMenuItemContent('plus', '在上方插入新行')}</div>
          <div class="acu-cell-menu-item insert" data-action="insert">${acuMenuItemContent('plus', '在下方插入新行')}</div>
          ${showSendToInput ? `<div class="acu-cell-menu-item sendToInput" data-action="sendToInput">${acuMenuItemContent('send', '发送至输入框')}</div>` : ''}
          <div class="acu-menu-sep"></div>
          <div class="acu-cell-menu-item delete" data-action="delete">${acuMenuItemContent('trash', '删除整行')}</div>
          <div class="acu-cell-menu-item close" data-action="close">${acuMenuItemContent('close', '关闭菜单')}</div>
      </div>
    `;
}

export function generateEditDialogHTML({ tableName, columnName = '', cellContent, isNightMode }) {
  const escapedTableName = escapeCellHtml(tableName);
  const escapedColName = escapeCellHtml(columnName);
  const colLabelHtml = escapedColName
    ? `<div class="acu-field-label"><span>列：${escapedColName}</span><span>Ctrl+Enter 保存</span></div>`
    : `<div class="acu-field-label"><span>单元格内容</span><span>Ctrl+Enter 保存</span></div>`;

  return `
    <div class="acu-plugin-scope acu-edit-overlay ${isNightMode ? 'night-mode' : ''}">
      <div class="acu-edit-dialog acu-modal-card is-modal is-narrow">
        <div class="acu-modal-head acu-edit-header">
          <h3 class="acu-modal-title">${acuSvgIcon('edit')}<span>编辑单元格内容 - ${escapedTableName}</span></h3>
          <button type="button" class="acu-ico-btn acu-edit-close" title="关闭">${acuSvgIcon('close')}</button>
        </div>
        <div class="acu-modal-body acu-edit-content">
          <div class="acu-field-group">
            ${colLabelHtml}
            <textarea class="acu-textarea auto-grow acu-edit-textarea" rows="2" placeholder="请输入内容...">${escapeCellHtml(cellContent)}</textarea>
          </div>
        </div>
        <div class="acu-modal-foot acu-edit-buttons">
          <div class="acu-modal-foot-btns">
            <button type="button" class="acu-btn acu-cancel-btn">取消</button>
            <button type="button" class="acu-btn acu-btn-primary acu-save-btn">保存</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function generateRowEditDialogHTML({ tableName, rowFields, isNightMode }) {
  const escapedTableName = escapeCellHtml(tableName);
  const fieldHtml = rowFields
    .map(
      field => `
        <div class="acu-field-group acu-row-edit-field">
          <label class="acu-field-label acu-row-edit-label" for="acu-row-edit-${field.colIndex}"><span>${escapeCellHtml(field.label)}</span></label>
          <textarea id="acu-row-edit-${field.colIndex}" class="acu-textarea auto-grow acu-edit-textarea acu-row-edit-textarea" rows="1" data-col-index="${field.colIndex}" placeholder="请输入内容...">${escapeCellHtml(field.value)}</textarea>
        </div>
      `,
    )
    .join('');

  return `
    <div class="acu-plugin-scope acu-edit-overlay ${isNightMode ? 'night-mode' : ''}">
      <div class="acu-edit-dialog acu-row-edit-dialog acu-modal-card is-modal">
        <div class="acu-modal-head acu-edit-header">
          <h3 class="acu-modal-title">${acuSvgIcon('rowEdit')}<span>编辑整行 - ${escapedTableName}</span></h3>
          <button type="button" class="acu-ico-btn acu-edit-close" title="关闭">${acuSvgIcon('close')}</button>
        </div>
        <div class="acu-modal-body acu-edit-content">
          <div class="acu-row-edit-scroll acu-row-edit-fields">${fieldHtml}</div>
        </div>
        <div class="acu-modal-foot acu-edit-buttons">
          <div class="acu-modal-foot-btns">
            <button type="button" class="acu-btn acu-cancel-btn">取消</button>
            <button type="button" class="acu-btn acu-btn-primary acu-save-btn">保存整行</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindEditOverlayCloseHandlers($editOverlay, $, saveEdit, cancelEdit) {
  $editOverlay.find('.acu-save-btn').on('click.acu', saveEdit);
  $editOverlay.find('.acu-cancel-btn, .acu-edit-close').on('click.acu', cancelEdit);

  let editMouseDownOnBg = false;
  $editOverlay
    .on('mousedown.acu', e => {
      editMouseDownOnBg = $(e.target).hasClass('acu-edit-overlay');
    })
    .on('mouseup.acu', e => {
      if (editMouseDownOnBg && $(e.target).hasClass('acu-edit-overlay')) cancelEdit();
      editMouseDownOnBg = false;
    });

  const el = $editOverlay[0];
  const ownerDoc = el?.ownerDocument || document;
  const escHandler = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  };
  ownerDoc.addEventListener('keydown', escHandler);
  if (el) {
    el.__acuKeydownCleanup = () => ownerDoc.removeEventListener('keydown', escHandler);
  }
}

function bindEditKeyboardShortcuts($inputs, saveEdit, cancelEdit) {
  $inputs.on('input.acu', function () {
    autoGrowTextarea(this);
  });
  $inputs.on('keydown.acu', e => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault();
      saveEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  });
}

export function showCellMenu(event, cell, deps = {}) {
  event?.stopPropagation?.();
  event?.preventDefault?.();

  const core = deps.core || getCore();
  const { $ } = core;
  const $existingCellMenu = $('.acu-cell-menu').not('.acu-order-menu, .acu-refresh-menu');
  const wasSameCell = $existingCellMenu.length > 0 && isSamePopupTrigger($existingCellMenu, cell);

  $('.acu-cell-menu, .acu-order-menu, .acu-theme-menu, .acu-refresh-menu').each(function () {
    removeWithEvents($(this));
  });

  if (wasSameCell) {
    return;
  }

  const tableKey = $(cell).data('table-key');
  const tableName = $(cell).data('table-name');
  const rowIndex = parseInt($(cell).data('row'), 10);
  const colIndex = parseInt($(cell).data('col'), 10);
  const columnName = $(cell).data('col-name') || '';
  const cellContent = $(cell).text().replace(/<br>/g, '\n');
  const isNightMode = $('.acu-table-container').hasClass('night-mode');
  const config = deps.getConfig ? deps.getConfig() : { theme: 'dark' };
  const showSendToInput = columnName.includes('选项');
  const deleteKey = `${tableName}-row-${rowIndex}`;
  const isPendingDelete = deps.pendingDeletes?.has(deleteKey) || false;

  const $menu = $(generateCellMenuHTML({ config, isNightMode, isPendingDelete, showSendToInput }));
  $('body').append($menu);
  applyThemeState(core);
  setPopupTrigger($menu, cell);

  const clickX = event?.clientX ?? 0;
  const clickY = event?.clientY ?? 0;
  positionPopupMenu($menu, clickX, clickY, { minWidth: 168 });
  $menu.data('clickX', clickX);
  $menu.data('clickY', clickY);

  const removeCloseListeners = bindOutsideClickClose(
    $menu,
    () => removeWithEvents($menu),
    deps.schedulerRegistry,
  );

  $menu.find('.acu-cell-menu-item').on('click.acu', function () {
    const action = $(this).data('action');
    if (action === 'history') {
      const simulatedEvent = {
        clientX: $menu.data('clickX'),
        clientY: $menu.data('clickY'),
        pageX: $menu.data('clickX'),
        pageY: $menu.data('clickY'),
      };
      handleCellAction(action, tableKey, tableName, rowIndex, colIndex, cell, cellContent, simulatedEvent, deps);
    } else {
      handleCellAction(action, tableKey, tableName, rowIndex, colIndex, cell, cellContent, null, deps);
    }
    removeCloseListeners();
    removeWithEvents($menu);
  });
}

export async function handleCellAction(
  action,
  tableKey,
  tableName,
  rowIndex,
  colIndex,
  cell,
  cellContent,
  event = null,
  deps = {},
) {
  const core = deps.core || getCore();
  const { $ } = core;

  switch (action) {
    case 'history':
      deps.showHistoryMenu?.(event || window.event, cell, tableName, rowIndex, colIndex);
      return;

    case 'edit': {
      const rawData = deps.getTableData?.();
      if (!rawData?.[tableKey]) {
        deps.showNotification?.('无法获取数据库数据，编辑失败', 'error');
        return;
      }
      const isNightMode = $('.acu-table-container').hasClass('night-mode');
      const columnName = $(cell).data('col-name') || '';
      const $editOverlay = $(generateEditDialogHTML({ tableName, columnName, cellContent, isNightMode }));
      $('body').append($editOverlay);
      applyThemeState(core);
      attachModalScrollLock($editOverlay);
      const $textarea = $editOverlay.find('.acu-edit-textarea');
      requestAnimationFrame(() => autoGrowAllTextareas($editOverlay));
      $textarea.focus().select();
      deps.setCellEditing?.(true);

      let isSubmitting = false;
      const saveEdit = async () => {
        if (isSubmitting) return;
        isSubmitting = true;
        const $saveBtn = $editOverlay.find('.acu-save-btn');
        $saveBtn.prop('disabled', true);
        const newContent = $textarea.val();
        const actualRowIndex = rowIndex + 1;
        const row = rawData?.[tableKey]?.content?.[actualRowIndex];
        const canWriteRawData = Array.isArray(row) && row[colIndex] !== undefined;
        const originalValue = canWriteRawData ? row[colIndex] : undefined;

        if (rawData?.[tableKey]?.content) {
          if (canWriteRawData) row[colIndex] = newContent;
        }

        let saveSuccess = false;
        try {
          saveSuccess = await deps.saveDataToDatabase?.(rawData, {
            type: 'cell_edit',
            tableName,
            rowIndex,
            colIndex,
            newValue: newContent,
          });
        } catch (saveErr) {
          console.warn('[ACU] 单元格编辑保存异常:', saveErr);
          saveSuccess = false;
        }

        if (saveSuccess) {
          removeWithEvents($editOverlay);
          deps.setCellEditing?.(false);
          $(cell).html(formatCellHtml(newContent));
          deps.currentUserEditMap?.add(`${tableName}-${rowIndex}-${colIndex}`);
          if (String(cellContent ?? '') !== String(newContent ?? '')) {
            recordCellPreviousValue(tableName, rowIndex, colIndex, cellContent);
          }
          $(cell).addClass('acu-highlight-user-edit');
        } else {
          if (canWriteRawData) row[colIndex] = originalValue;
          isSubmitting = false;
          $saveBtn.prop('disabled', false);
          deps.showNotification?.('保存失败，单元格内容未应用到本地', 'error');
        }
      };

      const cancelEdit = () => {
        removeWithEvents($editOverlay);
        deps.setCellEditing?.(false);
      };

      bindEditOverlayCloseHandlers($editOverlay, $, saveEdit, cancelEdit);
      bindEditKeyboardShortcuts($textarea, saveEdit, cancelEdit);
      break;
    }

    case 'edit-row': {
      const rawData = deps.getTableData?.();
      if (!rawData?.[tableKey]?.content) {
        deps.showNotification?.('无法获取数据库数据，编辑整行失败', 'error');
        return;
      }

      const headers = rawData[tableKey].content[0] || [];
      const actualRowIndex = rowIndex + 1;
      const rowData = rawData[tableKey].content[actualRowIndex];
      if (!Array.isArray(rowData)) {
        deps.showNotification?.('无法获取行数据，编辑整行失败', 'error');
        return;
      }

      const rowFields = rowData
        .map((value, index) => ({
          header: headers[index] || '',
          label: headers[index] || `第${index}列（无表头）`,
          colIndex: index,
          value: value ?? '',
        }))
        .filter(field => field.colIndex > 0);

      if (rowFields.length === 0) {
        deps.showNotification?.('当前行没有可编辑的可见列', 'error');
        return;
      }

      const isNightMode = $('.acu-table-container').hasClass('night-mode');
      const $editOverlay = $(generateRowEditDialogHTML({ tableName, rowFields, isNightMode }));
      $('body').append($editOverlay);
      applyThemeState(core);
      attachModalScrollLock($editOverlay);
      const $textareas = $editOverlay.find('.acu-row-edit-textarea');
      requestAnimationFrame(() => autoGrowAllTextareas($editOverlay));
      $textareas.first().focus().select();
      deps.setCellEditing?.(true);

      let isSubmitting = false;
      const saveEdit = async () => {
        if (isSubmitting) return;
        isSubmitting = true;
        const $saveBtn = $editOverlay.find('.acu-save-btn');
        $saveBtn.prop('disabled', true);

        const rowUpdate = {};
        const newRowValues = new Map();
        const headerCounts = {};
        headers.forEach(header => {
          if (!header) return;
          headerCounts[header] = (headerCounts[header] || 0) + 1;
        });
        let forceBulkFallback = false;

        $textareas.each(function () {
          const fieldColIndex = parseInt($(this).data('col-index'), 10);
          const header = headers[fieldColIndex] || '';
          const newValue = $(this).val();
          newRowValues.set(fieldColIndex, newValue);
          if (!header || headerCounts[header] > 1) {
            forceBulkFallback = true;
            return;
          }
          rowUpdate[header] = newValue;
        });

        const originalRowData = rowData.slice();
        newRowValues.forEach((newValue, fieldColIndex) => {
          rowData[fieldColIndex] = newValue;
        });

        const $row = $(cell).closest('.acu-record-card, tr');
        let saveSuccess = false;
        try {
          saveSuccess = await deps.saveDataToDatabase?.(rawData, {
            type: 'row_edit',
            tableName,
            rowIndex,
            rowData: rowUpdate,
            forceBulkFallback,
          });
        } catch (saveErr) {
          console.warn('[ACU] 整行编辑保存异常:', saveErr);
          saveSuccess = false;
        }

        if (saveSuccess) {
          removeWithEvents($editOverlay);
          deps.setCellEditing?.(false);
          const $rowCells = $row.find('.acu-editable-cell, .acu-record-val');
          $rowCells.each(function () {
            const fieldColIndex = parseInt($(this).data('col'), 10);
            if (!newRowValues.has(fieldColIndex)) return;
            $(this).html(formatCellHtml(newRowValues.get(fieldColIndex)));
          });
          newRowValues.forEach((newValue, fieldColIndex) => {
            deps.currentUserEditMap?.add(`${tableName}-${rowIndex}-${fieldColIndex}`);
          });
          $rowCells.addClass('acu-highlight-user-edit');
        } else {
          rowData.splice(0, rowData.length, ...originalRowData);
          isSubmitting = false;
          $saveBtn.prop('disabled', false);
          deps.showNotification?.('保存失败，整行内容未应用到本地', 'error');
        }
      };

      const cancelEdit = () => {
        removeWithEvents($editOverlay);
        deps.setCellEditing?.(false);
      };

      bindEditOverlayCloseHandlers($editOverlay, $, saveEdit, cancelEdit);
      bindEditKeyboardShortcuts($textareas, saveEdit, cancelEdit);
      break;
    }

    case 'insert-above':
    case 'insert': {
      try {
        const rawData = deps.getTableData?.();
        if (!rawData?.[tableKey]) {
          deps.showNotification?.('无法获取表格数据', 'error');
          return;
        }
        const headers = rawData[tableKey].content[0] || [];
        const newRow = createEmptyRow(headers.length);
        const insertIndex = action === 'insert-above' ? rowIndex + 1 : rowIndex + 2;
        rawData[tableKey].content.splice(insertIndex, 0, newRow);
        const editRowIndex = action === 'insert-above' ? rowIndex : rowIndex + 1;
        deps.currentUserEditMap?.add(`${tableName}-${editRowIndex}-1`);
        const saveSuccess = await deps.saveDataToDatabase?.(rawData);
        if (saveSuccess) {
          deps.showNotification?.(
            action === 'insert-above'
              ? '已成功在上方添加新行（第一列已填入占位符"1"）'
              : '已成功在下方添加新行（第一列已填入占位符"1"）',
            'success',
          );
          deps.smartUpdateTable?.(true);
        }
      } catch (e) {
        console.error('添加新行失败:', e);
        deps.showNotification?.(`添加新行失败：${e?.message || e}`, 'error');
      }
      break;
    }

    case 'delete': {
      const deleteKey = `${tableName}-row-${rowIndex}`;
      deps.pendingDeletes?.add(deleteKey);
      setRowPendingDeletionState($, cell, rowIndex, true);
      deps.updateSaveBtnState?.();
      deps.showNotification?.(`已标记第${rowIndex + 1}行为待删除，点击保存到数据库生效`, 'warning');
      break;
    }

    case 'restore': {
      const restoreKey = `${tableName}-row-${rowIndex}`;
      deps.pendingDeletes?.delete(restoreKey);
      setRowPendingDeletionState($, cell, rowIndex, false);
      deps.updateSaveBtnState?.();
      deps.showNotification?.(`已恢复第${rowIndex + 1}行`, 'success');
      break;
    }

    case 'sendToInput':
      try {
        const textToSend = cellContent || '';
        const hostWindow = getParentWindow();
        const input = hostWindow.document.getElementById('send_textarea');
        if (input) {
          const currentValue = input.value || '';
          const finalValue = currentValue ? `${currentValue}\n${textToSend}` : textToSend;
          input.value = finalValue;

          const host$ = hostWindow.jQuery || window.jQuery;
          if (host$) {
            host$(input).trigger('input').trigger('change');
          } else {
            const HostEvent = hostWindow.Event || Event;
            input.dispatchEvent(new HostEvent('input', { bubbles: true }));
            input.dispatchEvent(new HostEvent('change', { bubbles: true }));
          }

          try {
            const context = getSillyTavern()?.getContext?.();
            if (context) {
              context.input = finalValue;
            }
          } catch {
            // SillyTavern context sync is best-effort; DOM input update already succeeded.
          }

          deps.showNotification?.('已发送至输入框', 'success');
        } else {
          deps.showNotification?.('未找到输入框元素', 'warning');
        }
      } catch (error) {
        console.error('发送至输入框失败:', error);
        deps.showNotification?.('发送失败: ' + error.message, 'error');
      }
      break;
  }
}
