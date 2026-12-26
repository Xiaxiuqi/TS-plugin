// ACU Visualizer 测试版表格渲染模块
// 来源：public/acu_visualizer/acu_visualizer-test.js 中 generateTableHTML()、renderDataTable()、smartUpdateTable()、insertTableAfterLatestAIMessage()、bindTableEvents()。
// 迁移原则：保留原 DOM class、data 属性、分页/搜索/高亮组合逻辑，不夹带优化。

import { getCore } from '../core/bridge.js';
import { acuButtonIconLabel, acuSvgIcon } from '../core/constants.js';
import { removeWithEvents } from '../core/dom-cleanup.js';
import { state } from '../core/state.js';
import {
  getConfig,
  getCurrentPageForTable,
  loadSnapshot,
  normalizeConfig,
} from '../core/storage.js';
import {
  applyThemeState,
  getInnerScrollPositionState,
  getPluginEffectiveTheme,
  getTableExpandedState,
  saveInnerScrollPositionState,
} from './theme.js';
import {
  generateDataHash,
  generateDiffMap,
  isCellDBUpdated,
  isCellUserEdited,
} from './diff-highlighting.js';
import { generatePaginationHTML, PAGE_SIZE } from './pagination.js';
import { getOriginalRowIndex, initializeRowMapping } from './row-sort.js';
import { escapeCellHtml, filterRowDisplayIndices, generateSearchToolbarHTML, highlightSearchMatches } from './search.js';
import { cleanupRuntimeState } from './state-cleanup.js';
import { getSafeTableId, getTableData, processJsonData } from './table-data.js';
import { getOrderedTableNames } from './table-sort.js';
import { generateTabButtonHTML, getActiveTabState } from './tabs.js';

function generateEditableCellHTML(tableData, tableName, originalIndex, colIndex, cell, extraClass = '', extraAttrs = '') {
  const formattedContent = highlightSearchMatches(cell || '', state.search.currentSearchTerm);
  let highlightClass = '';
  if (isCellUserEdited(tableName, originalIndex, colIndex, state.currentUserEditMap))
    highlightClass = 'acu-highlight-user-edit';
  else if (isCellDBUpdated(tableName, originalIndex, colIndex, state.currentDiffMap))
    highlightClass = 'acu-highlight-changed';

  const deleteKey = `${tableName}-row-${originalIndex}`;
  const isPendingDelete = state.pendingDeletes.has(deleteKey);
  const columnName = tableData.headers[colIndex] || '';
  const cellClass = isPendingDelete
    ? `acu-editable-cell ${extraClass}`.trim()
    : `acu-editable-cell ${highlightClass} ${extraClass}`.trim();
  const escapedTableKey = escapeCellHtml(tableData.key);
  const escapedTableName = escapeCellHtml(tableName);
  const escapedColumnName = escapeCellHtml(columnName);
  return `<td class="${cellClass}" data-table-key="${escapedTableKey}" data-table-name="${escapedTableName}" data-row="${originalIndex}" data-col="${colIndex}" data-col-name="${escapedColumnName}"${extraAttrs}>${formattedContent}</td>`;
}

function renderHorizontalDataTable(tableData, tableName, paginatedDisplayIndices) {
  const visibleHeaderEntries = tableData.headers
    .map((header, index) => ({ header, index }))
    .filter(item => item.index > 0 && item.header);
  if (!visibleHeaderEntries.length) {
    return `<div class="acu-empty-state empty-message">${acuSvgIcon('empty', 'acu-svg-icon acu-empty-icon')}<span>暂无可显示列</span></div>`;
  }

  let html = '<div class="acu-card-grid">';
  if (paginatedDisplayIndices.length === 0) {
    html += '<div class="acu-no-match-cell">没有匹配的结果</div>';
  } else {
    const escapedTableKey = escapeCellHtml(tableData.key);
    const escapedTableName = escapeCellHtml(tableName);
    const draggableAttr = state.flags.isEditingRowOrder ? ' draggable="true"' : '';

    paginatedDisplayIndices.forEach(displayIndex => {
      const originalIndex = getOriginalRowIndex(tableName, displayIndex, state.rowPositionMapping);
      const row = tableData.rows[originalIndex] || [];
      const deleteKey = `${tableName}-row-${originalIndex}`;
      const isPendingDelete = state.pendingDeletes.has(deleteKey);
      const cardClass = isPendingDelete ? 'acu-record-card pending-deletion' : 'acu-record-card';

      html += `<div class="${cardClass}" data-row="${originalIndex}" data-display-index="${displayIndex}" data-original-index="${originalIndex}"${draggableAttr}>`;
      visibleHeaderEntries.forEach(({ header, index }) => {
        const formattedContent = highlightSearchMatches(row[index] || '', state.search.currentSearchTerm);
        let highlightClass = '';
        if (isCellUserEdited(tableName, originalIndex, index, state.currentUserEditMap))
          highlightClass = 'acu-highlight-user-edit';
        else if (isCellDBUpdated(tableName, originalIndex, index, state.currentDiffMap))
          highlightClass = 'acu-highlight-changed';

        const valClass = isPendingDelete
          ? 'acu-record-val acu-editable-cell pending-deletion-cell'
          : `acu-record-val acu-editable-cell ${highlightClass}`.trim();
        const escapedColumnName = escapeCellHtml(header);

        html += '<div class="acu-record-row">';
        html += `<div class="acu-record-key">${escapedColumnName}</div>`;
        html += `<div class="${valClass}" data-table-key="${escapedTableKey}" data-table-name="${escapedTableName}" data-row="${originalIndex}" data-col="${index}" data-col-name="${escapedColumnName}" data-display-index="${displayIndex}" data-original-index="${originalIndex}">${formattedContent}</div>`;
        html += '</div>';
      });
      html += '</div>';
    });
  }
  html += '</div>';
  return html;
}

export function getTableViewState(tableData, tableName, deps = {}) {
  const rows = tableData?.rows || [];
  if (rows.length > 0) initializeRowMapping(tableName, tableData, state.rowPositionMapping);

  const filteredIndices = rows.length > 0
    ? filterRowDisplayIndices(tableData, tableName, {
      getOriginalRowIndex: (name, index) => getOriginalRowIndex(name, index, state.rowPositionMapping),
      searchTerm: state.search.currentSearchTerm,
    })
    : [];
  const filteredTotalCount = filteredIndices.length;
  let currentPage = deps.getCurrentPageForTable
    ? deps.getCurrentPageForTable(tableName)
    : getCurrentPageForTable(tableName);
  const maxPage = Math.max(0, Math.ceil(filteredTotalCount / PAGE_SIZE) - 1);
  if (currentPage > maxPage || currentPage < 0) {
    currentPage = maxPage;
    deps.savePaginationState?.(tableName, currentPage);
  }

  const startIndex = currentPage * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, filteredTotalCount);
  const paginatedDisplayIndices = filteredIndices.slice(startIndex, endIndex);

  return { filteredTotalCount, currentPage, paginatedDisplayIndices };
}

export function renderDataTable(tableData, tableName, deps = {}) {
  if (!tableData.rows || tableData.rows.length === 0) {
    return `<div class="acu-table-body-container acu-table-scroll-body"><div class="acu-empty-state empty-message">${acuSvgIcon('empty', 'acu-svg-icon acu-empty-icon')}<span>暂无数据</span></div></div>`;
  }

  const viewState = deps.tableViewState || getTableViewState(tableData, tableName, deps);
  const { paginatedDisplayIndices } = viewState;

  const config = normalizeConfig(deps.getConfig ? deps.getConfig() : getConfig());
  if (config.horizontalTables.includes(tableName)) {
    return `<div class="acu-table-body-container acu-table-scroll-body">${renderHorizontalDataTable(tableData, tableName, paginatedDisplayIndices)}</div>`;
  }

  const visibleHeaders = tableData.headers
    .map((header, index) => ({ header, index }))
    .filter(item => item.index > 0 && item.header);

  let html = '<div class="data-table-wrapper"><table class="data-table"><thead><tr>';
  visibleHeaders.forEach(({ header }) => {
    html += `<th>${escapeCellHtml(header)}</th>`;
  });
  html += '</tr></thead><tbody>';

  if (paginatedDisplayIndices.length === 0) {
    html += `<tr><td colspan="${Math.max(1, visibleHeaders.length)}" class="acu-no-match-cell">没有匹配的结果</td></tr>`;
  }

  paginatedDisplayIndices.forEach(displayIndex => {
    const originalIndex = getOriginalRowIndex(tableName, displayIndex, state.rowPositionMapping);
    const row = tableData.rows[originalIndex];
    const deleteKey = `${tableName}-row-${originalIndex}`;
    const isPendingDelete = state.pendingDeletes.has(deleteKey);
    const rowClass = isPendingDelete ? 'pending-deletion' : '';
    html += `<tr class="${rowClass}" data-display-index="${displayIndex}" data-original-index="${originalIndex}" ${state.flags.isEditingRowOrder ? 'draggable="true"' : ''}>`;

    row.forEach((cell, index) => {
      if (index > 0) {
        html += generateEditableCellHTML(tableData, tableName, originalIndex, index, cell);
      }
    });
    html += '</tr>';
  });

  html += '</tbody></table></div>';
  return `<div class="acu-table-body-container acu-table-scroll-body">${html}</div>`;
}

export function generateTableHTML(deps = {}) {
  const rawData = deps.getTableData ? deps.getTableData() : getTableData();
  const tables = deps.processJsonData ? deps.processJsonData(rawData) : deps.tables || processJsonData(rawData);
  const isExpanded = deps.getTableExpandedState ? deps.getTableExpandedState() : getTableExpandedState();
  const effectiveTheme = getPluginEffectiveTheme();
  const isNightMode = deps.getNightModeState ? deps.getNightModeState() : effectiveTheme.isDark;
  const activeTab = deps.getActiveTabState ? deps.getActiveTabState() : getActiveTabState();
  const config = normalizeConfig(deps.getConfig ? deps.getConfig() : getConfig());

  if (rawData) state.currentDiffMap = generateDiffMap(rawData);
  const orderedTableNames = tables ? getOrderedTableNames(tables) : [];
  if (rawData) cleanupRuntimeState(rawData, state);
  const validActiveTab = activeTab && orderedTableNames.includes(activeTab) ? activeTab : null;

  const overrideClass =
    effectiveTheme.modeOverride === 'night'
      ? 'acu-night-override'
      : effectiveTheme.modeOverride === 'day'
        ? 'acu-day-override'
        : '';

  let html = `
        <div class="acu-table-container acu-plugin-scope acu-theme-${config.theme} acu-layout-${config.layoutStyle} ${isNightMode ? 'night-mode' : ''} ${overrideClass} ${state.flags.isEditingOrder ? 'editing-order' : ''} ${state.flags.isEditingRowOrder ? 'editing-row-order' : ''}" style="--acu-column-header-font-size: ${config.columnHeaderFontSize}px; --acu-tab-font-size: ${config.tabFontSize}px; --acu-table-data-font-size: ${config.tableDataFontSize}px;">
            <details ${isExpanded ? 'open' : ''}>
                <summary>
                    <div class="acu-summary-title">
                        ${acuSvgIcon('table', 'acu-svg-icon acu-title-icon')}
                        <span>数据表格</span>
                        <span class="acu-summary-meta">${tables ? `${orderedTableNames.length} 个表格 · ` : ''}v2.0</span>
                    </div>
                    <div class="acu-summary-right">
                        <span class="acu-expand-hint">${isExpanded ? '点击收起' : '点击展开'}</span>
                        <button class="acu-mode-toggle acu-ico-btn" title="切换表格昼夜模式" type="button">${acuSvgIcon('moon')}</button>
                    </div>
                </summary>
                <div class="acu-content-wrapper">
                    <div class="acu-tabs-header">
                        <div class="acu-toolbar-left">
                            <button type="button" class="acu-order-edit-btn">${acuSvgIcon('edit')}<span>顺序</span></button>
                            <button type="button" class="acu-theme-btn acu-ico-btn" id="acu-theme-btn" title="主题设置">${acuSvgIcon('palette')}</button>
                        </div>
                        <div class="acu-toolbar-right">
                            <div class="acu-toolbar-right-icons">
                                <button type="button" class="acu-settings-btn-header acu-ico-btn" id="acu-settings-btn-main" title="系统设置">${acuSvgIcon('cog')}</button>
                                <button type="button" class="acu-refresh-btn-header acu-ico-btn" id="acu-refresh-btn-main" title="刷新菜单">${acuSvgIcon('refresh')}</button>
                            </div>
                            <button type="button" class="acu-save-db-btn-header" id="acu-save-db-btn-main" ${!tables ? 'disabled' : ''}>${acuSvgIcon('save')}<span>保存</span></button>
                        </div>
                    </div>
                    <div class="acu-order-controls acu-order-bar ${state.flags.isEditingOrder ? 'visible' : ''}" id="acu-order-controls">
                        <span class="acu-order-bar-info">${acuSvgIcon('tabs')}<span>标签排序编辑中 · 拖拽下方标签调整顺序</span></span>
                        <div class="acu-order-bar-actions">
                            <button type="button" class="acu-save-order-btn">${acuSvgIcon('check')}<span>保存顺序</span></button>
                            <button type="button" class="acu-cancel-order-btn">${acuSvgIcon('close')}<span>取消</span></button>
                        </div>
                    </div>
                    <div class="acu-order-controls acu-order-bar acu-row-order-controls ${state.flags.isEditingRowOrder ? 'visible' : ''}" id="acu-row-order-controls">
                        <span class="acu-order-bar-info">${acuSvgIcon('rows')}<span>行内容排序编辑中 · 拖拽调整位置</span></span>
                        <div class="acu-order-bar-actions">
                            <button type="button" class="acu-save-order-btn acu-finish-row-order-btn">${acuSvgIcon('check')}<span>完成排序</span></button>
                        </div>
                    </div>`;

  if (tables) {
    html += `<div class="acu-tabs-container" id="acu-tabs-sortable">`;
    orderedTableNames.forEach(tableName => {
      const tableData = tables[tableName];
      const safeId = deps.getSafeTableId ? deps.getSafeTableId(tableName) : getSafeTableId(tableName);
      const rowCount = tableData.rows ? tableData.rows.length : 0;
      html += generateTabButtonHTML(tableName, { safeId, rowCount, activeTab: validActiveTab });
    });
    html += `</div><div class="table-content-area acu-scroll-container">`;
    orderedTableNames.forEach(tableName => {
      const tableData = tables[tableName];
      const safeId = deps.getSafeTableId ? deps.getSafeTableId(tableName) : getSafeTableId(tableName);
      const isActive = validActiveTab === tableName ? 'active' : '';
      const tableViewState = getTableViewState(tableData, tableName, deps);
      const paginationHtml = generatePaginationHTML(tableName, tableViewState.filteredTotalCount, tableViewState.currentPage);
      const escapedSafeId = escapeCellHtml(safeId);
      const escapedTableName = escapeCellHtml(tableName);
      const rowCount = tableData.rows ? tableData.rows.length : 0;
      const tableHtml = renderDataTable(tableData, tableName, { ...deps, tableViewState });
      html += `
        <section class="acu-table-section ${isActive}" id="acu-table-${escapedSafeId}">
          <div class="acu-table-box">
            <div class="section-title acu-section-header-row">
              <div class="acu-title-left-text acu-section-name-box">${escapedTableName} <span class="acu-row-count">(${rowCount}行)</span></div>
              <div class="acu-section-pager-box">${paginationHtml}</div>
              ${generateSearchToolbarHTML()}
            </div>
            ${tableHtml}
          </div>
        </section>`;
    });
    html += `</div>`;
  } else {
    html += `<div class="table-content-area acu-scroll-container"><div class="acu-empty-state empty-message">${acuSvgIcon('empty', 'acu-svg-icon acu-empty-icon')}<span>无数据，请先进行对话或检查数据库连接</span></div></div>`;
  }

  html += `</div></details></div>`;
  return html;
}

export function smartUpdateTable(forceFullUpdate = false, deps = {}) {
  if (state.flags.isCellEditing) return;
  const { $ } = deps.core || getCore();
  const rawData = deps.getTableData ? deps.getTableData() : getTableData();
  if (!rawData || Object.keys(rawData).filter(key => key !== 'mate').length === 0) {
    deps.insertTableAfterLatestAIMessage?.();
    return;
  }
  const currentHash = generateDataHash(rawData);
  if (currentHash === state.hashes.lastTableDataHash && !forceFullUpdate && !state.flags.isFirstRender) return;
  state.hashes.lastTableDataHash = currentHash;
  if (loadSnapshot() !== null || forceFullUpdate) state.currentDiffMap = generateDiffMap(rawData);
  cleanupRuntimeState(rawData, state);
  deps.saveCurrentScrollPosition?.();
  if ($('.acu-table-container').length > 0 && !forceFullUpdate) deps.updateTableContentOnly?.();
  else deps.insertTableAfterLatestAIMessage?.();
  state.flags.isFirstRender = false;
}

export function insertTableAfterLatestAIMessage(deps = {}) {
  const core = deps.core || getCore();
  const { $ } = core;
  const tableHtml = generateTableHTML(deps);
  $('.acu-table-container').each(function () {
    removeWithEvents($(this));
  });
  const $latestAIMessage = $('.mes:not(.sys):not(.user)').last();
  if ($latestAIMessage.length === 0) {
    const $chatContainer = $('#chat, .chat-container').first();
    if ($chatContainer.length) $chatContainer.append(tableHtml);
    else $('body').append(tableHtml);
  } else {
    $latestAIMessage.after(tableHtml);
  }
  applyThemeState(core);
  deps.bindTableEvents?.();
  deps.updateSaveBtnState?.();
  state.hashes.lastAIMessageId = deps.getLatestAIMessageId?.() || state.hashes.lastAIMessageId;
  state.scroll.currentTableScrollTop = getInnerScrollPositionState();
  setTimeout(() => deps.applySavedScrollPositionImmediately?.(), 50);
  state.flags.isFirstRender = false;
}

export function bindTableEvents(deps = {}) {
  const { $ } = deps.core || getCore();
  deps.bindTabClickEvents?.();
  deps.bindExpandCollapseEvents?.();
  $('.acu-mode-toggle')
    .off('click.acu')
    .on('click.acu', e => {
      e.preventDefault();
      e.stopPropagation();
      deps.toggleNightMode?.();
    });
  $('#acu-theme-btn')
    .off('click.acu')
    .on('click.acu', e => {
      e.stopPropagation();
      deps.showThemeMenu?.(e);
    });
  $('#acu-settings-btn-main')
    .off('click.acu')
    .on('click.acu', e => {
      e.stopPropagation();
      deps.showSettingsDialog?.();
    });
  $('.acu-order-edit-btn').off('click.acu').on('click.acu', deps.showOrderMenu);
  $('.acu-save-order-btn').not('.acu-finish-row-order-btn').off('click.acu').on('click.acu', deps.saveTableOrderFromUI);
  $('.acu-cancel-order-btn, .acu-finish-row-order-btn').off('click.acu').on('click.acu', deps.cancelOrderEditing);
  $('#acu-save-db-btn-main')
    .off('click.acu')
    .on('click.acu', async function () {
      if (state.flags.isSaving) return;
      $(this).prop('disabled', true).html(acuButtonIconLabel('save', '保存中...'));
      const rawData = deps.getTableData ? deps.getTableData() : getTableData();
      if (rawData) {
        const saveSuccess = await deps.saveDataToDatabase?.(rawData);
        $(this).prop('disabled', false).html(acuButtonIconLabel('save', '保存'));
        if (!saveSuccess) deps.showNotification?.('保存失败，请检查数据库连接！', 'error');
      } else {
        $(this).prop('disabled', false).html(acuButtonIconLabel('save', '保存'));
        deps.showNotification?.('无法获取数据，保存失败！', 'error');
      }
    });
  $('#acu-refresh-btn-main')
    .off('click.acu')
    .on('click.acu', e => deps.showRefreshMenu?.(e));
  $('.acu-editable-cell, .acu-record-val')
    .off('click.acu')
    .on('click.acu', function (e) {
      deps.showCellMenu?.(e, this);
    });
  $('.acu-table-scroll-body, .acu-scroll-container')
    .off('scroll.acu')
    .on('scroll.acu', function () {
      state.scroll.currentTableScrollTop = $(this).scrollTop();
      saveInnerScrollPositionState(state.scroll.currentTableScrollTop);
    });
}

export function performRefreshTable(deps = {}) {
  deps.resetScrollPositionToTop?.();
  state.hashes.lastTableDataHash = '';
  state.flags.isFirstRender = true;
  deps.clearAllTabUpdates?.();
  deps.insertTableAfterLatestAIMessage?.();
  deps.showNotification?.('表格已刷新', 'info');
}

export function checkAndUpdateTablePosition(deps = {}) {
  if (state.flags.tablePositionUpdateQueued) return;
  const currentAIMessageId = deps.getLatestAIMessageId?.();
  if (currentAIMessageId && currentAIMessageId !== state.hashes.lastAIMessageId) {
    state.hashes.lastAIMessageId = currentAIMessageId;
    state.flags.tablePositionUpdateQueued = true;
    setTimeout(() => {
      deps.insertTableAfterLatestAIMessage?.();
      state.flags.tablePositionUpdateQueued = false;
    }, 500);
  }
}