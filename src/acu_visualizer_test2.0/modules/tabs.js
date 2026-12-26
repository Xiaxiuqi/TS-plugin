// ACU Visualizer 测试版标签页模块
// 来源：public/acu_visualizer/acu_visualizer-test.js 中 active tab 状态、tab HTML、徽章更新和点击切换逻辑。
// 迁移原则：保留原 class、data 属性、active/has-updates 行为，不夹带优化。

import { getCore } from '../core/bridge.js';
import { STORAGE_KEYS } from '../core/constants.js';
import { readJSON, writeJSON } from '../core/storage.js';
import { markTabAsSeen, shouldShowBadge } from './diff-highlighting.js';
import { refreshTableSection } from './pagination.js';
import { escapeCellHtml } from './search.js';

export function getActiveTabState() {
  return readJSON(STORAGE_KEYS.ACTIVE_TAB, null);
}

export function saveActiveTabState(tableName) {
  writeJSON(STORAGE_KEYS.ACTIVE_TAB, tableName);
}

export function generateTabButtonHTML(tableName, { safeId, rowCount = 0, activeTab = null } = {}) {
  const isActive = activeTab === tableName ? 'active' : '';
  const shouldShowUpdateBadge = shouldShowBadge(tableName);
  const hasUpdateClass = shouldShowUpdateBadge ? 'has-updates' : '';
  const escapedSafeId = escapeCellHtml(safeId);
  const escapedTableName = escapeCellHtml(tableName);

  let html = `
                    <button type="button" class="acu-tab-btn ${isActive} ${hasUpdateClass}" data-table-id="${escapedSafeId}" data-table-name="${escapedTableName}">
                        <span class="acu-tab-name">${escapedTableName}</span>
                        <span class="acu-tab-count">${rowCount}</span>`;

  if (shouldShowUpdateBadge) {
    html += `<span class="acu-update-badge"></span>`;
  }

  html += `
                    </button>`;
  return html;
}

export function updateTabBadges(core = getCore()) {
  const { $ } = core;

  $('.acu-tab-btn').each(function () {
    const $tab = $(this);
    const tableName = $tab.data('table-name');

    if (tableName && shouldShowBadge(tableName)) {
      if (!$tab.find('.acu-update-badge').length) {
        $tab.append('<span class="acu-update-badge"></span>');
      }
      $tab.addClass('has-updates');
    } else {
      $tab.find('.acu-update-badge').remove();
      $tab.removeClass('has-updates');
    }
  });
}

export function clearTabBadgeOnClick(tableName) {
  markTabAsSeen(tableName);
  updateTabBadges();
}

export function activateSavedOrFirstTab(core = getCore()) {
  const { $ } = core;
  const savedActiveTab = getActiveTabState();

  if (savedActiveTab) {
    const $savedTab = $('.acu-tab-btn').filter((_, tab) => $(tab).data('table-name') === savedActiveTab);
    if ($savedTab.length) {
      $savedTab.trigger('click.acu');
      return;
    }
  }

  if ($('.acu-tab-btn').length > 0 && $('.acu-tab-btn.active').length === 0) {
    $('.acu-tab-btn').first().trigger('click.acu');
  }
}

export function bindTabClickEvents({
  isEditingOrder = () => false,
  resetScrollPositionToTop,
  getTableData,
  processJsonData,
  getSafeTableId,
  getTableViewState,
  renderDataTable,
  bindCellEventsForSection,
  bindPaginationEvents,
  bindRowDragEvents,
  core = getCore(),
} = {}) {
  const { $ } = core;

  $('.acu-tab-btn')
    .off('click.acu')
    .on('click.acu', function () {
      if (isEditingOrder()) return;

      const tableId = $(this).data('table-id');
      const tableName = $(this).data('table-name');

      $('.acu-tab-btn').removeClass('active');
      $(this).addClass('active');
      $('.acu-table-section').removeClass('active');
      $(`#acu-table-${tableId}`).addClass('active');

      if (typeof resetScrollPositionToTop === 'function') {
        resetScrollPositionToTop();
      }

      saveActiveTabState(tableName);
      clearTabBadgeOnClick(tableName);

      if (typeof getTableData === 'function' && typeof processJsonData === 'function' && typeof renderDataTable === 'function') {
        const rawData = getTableData();
        const tables = processJsonData(rawData);
        if (tables && tables[tableName]) {
          refreshTableSection($(`#acu-table-${tableId}`), tableName, tables[tableName], {
            getSafeTableId,
            getTableViewState,
            renderDataTable,
            bindCellEventsForSection,
            bindPaginationEvents,
            bindRowDragEvents,
            core,
          });
        }
      }
    });
}
