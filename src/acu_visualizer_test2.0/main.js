// ACU Visualizer 测试版模块化入口
// 来源：public/acu_visualizer/acu_visualizer-test.js 尾部 IIFE 初始化结构。
// 迁移原则：仅组装测试版生命周期入口，不接入正式插件，不夹带优化。

import { getCore, getParentWindow } from './core/bridge.js';
import { acuMenuItemContent } from './core/constants.js';
import {
  bindOutsideClickClose,
  isSamePopupTrigger,
  positionPopupMenu,
  removeWithEvents,
  setPopupTrigger,
} from './core/dom-cleanup.js';
import { initAcuVisualizerTest } from './core/lifecycle.js';
import { state } from './core/state.js';
import { getConfig, getCurrentPageForTable, savePaginationState } from './core/storage.js';
import { showCellMenu } from './modules/cell-editor.js';
import { showHistoryMenu } from './modules/cell-history.js';
import { saveDataToDatabase } from './modules/database-sync.js';
import { clearAllTabUpdates } from './modules/diff-highlighting.js';
import { clearNotifications, showLoadSuccessNotification, showNotification } from './modules/notifications.js';
import { bindPaginationEvents, refreshTableSection } from './modules/pagination.js';
import { bindRowDragEvents } from './modules/row-sort.js';
import { bindSearchEvents } from './modules/search.js';
import { showSettingsDialog } from './modules/settings-dialog.js';
import { openShortcutDialog } from './modules/shortcut-dialog.js';
import { cleanupRuntimeState, getRuntimeStateStats } from './modules/state-cleanup.js';
import { getSafeTableId, getTableData, processJsonData } from './modules/table-data.js';
import {
  bindTableEvents,
  checkAndUpdateTablePosition,
  insertTableAfterLatestAIMessage,
  performRefreshTable,
  getTableViewState,
  renderDataTable,
  smartUpdateTable,
} from './modules/table-renderer.js';
import { cancelOrderEditing, saveTableOrderFromUI, showOrderMenu } from './modules/table-sort.js';
import { bindTabClickEvents } from './modules/tabs.js';
import {
  applyThemeState,
  getInnerScrollPositionState,
  observeHostThemeChanges,
  refreshOpenThemeMenuSwatches,
  saveInnerScrollPositionState,
  saveTableExpandedState,
  showThemeMenu,
  toggleNightMode,
} from './modules/theme.js';

export function bootstrapAcuVisualizerTest() {
  'use strict';

  const hostWindow = getParentWindow();
  const hostDocument = hostWindow.document || document;

  try {
    const pendingReloadTs = Number(localStorage.getItem('acu_v2_pending_reload') || 0);
    if (pendingReloadTs > 0) {
      localStorage.removeItem('acu_v2_pending_reload');
      if (Date.now() - pendingReloadTs < 15000) {
        const topWin = hostWindow.top || hostWindow;
        topWin.setTimeout(() => topWin.location.reload(), 1200);
        return null;
      }
    }
  } catch (error) {
    console.warn('[ACU 2.0] check pending reload failed:', error);
  }

  try {
    hostWindow.ACUVisualizerTest?.destroy?.();
  } catch (error) {
    console.warn('[ACU TEST] destroy previous instance failed:', error);
  }

  if (hostWindow !== window) {
    try {
      window.ACUVisualizerTest?.destroy?.();
    } catch (error) {
      console.warn('[ACU TEST] destroy previous iframe instance failed:', error);
    }
  }

  const core = getCore();
  const { $ } = core;

  const deps = {};

  const injectStyles = () => {
    hostDocument.getElementById('acu-visualizer-test-style-loader')?.remove();

    const bundledCss = window.__ACU_VISUALIZER_TEST_BUNDLED_CSS__ || hostWindow.__ACU_VISUALIZER_TEST_BUNDLED_CSS__;
    if (typeof bundledCss !== 'string') {
      console.warn('[ACU TEST] 未检测到内联 CSS，跳过样式注入');
      return null;
    }

    const style = hostDocument.createElement('style');
    style.id = 'acu-visualizer-test-style-loader';
    style.dataset.source = 'acu_visualizer_test/bundled';
    style.dataset.version = 'bundled';
    style.textContent = bundledCss;
    hostDocument.head.appendChild(style);
    return style;
  };

  const updateTableContentOnly = () => {
    const rawData = getTableData(core);
    const tables = processJsonData(rawData);
    if (!tables) {
      insertTableAfterLatestAIMessage(deps);
      return;
    }

    Object.keys(tables).forEach(tableName => {
      const $tableSection = $(`#acu-table-${getSafeTableId(tableName)}`);
      refreshTableSection($tableSection, tableName, tables[tableName], deps);
    });
  };

  const bindCellEventsForSection = ($section, tableName) => {
    $section
      .find('.acu-editable-cell, .acu-record-val')
      .off('click.acu')
      .on('click.acu', function (e) {
        showCellMenu(e, this, deps);
      });
    bindSearchEvents($section, { ...deps, updateTableContentOnly });
    bindRowDragEvents($section, tableName, deps);
  };

  const bindAllTableSectionEvents = () => {
    const rawData = getTableData(core);
    const tables = processJsonData(rawData);
    if (!tables) return;

    Object.keys(tables).forEach(tableName => {
      const $section = $(`#acu-table-${getSafeTableId(tableName)}`);
      if (!$section.length) return;
      bindCellEventsForSection($section, tableName);
      bindPaginationEvents($section, tableName, tables[tableName], deps);
    });
  };

  const getLatestAIMessageId = () => {
    const $latestAIMessage = $('.mes:not(.sys):not(.user)').last();
    if ($latestAIMessage.length) {
      return (
        $latestAIMessage.attr('data-mid') ||
        $latestAIMessage.attr('id') ||
        $latestAIMessage.find('.mes_text').text().substring(0, 50) + Date.now()
      );
    }
    return '';
  };

  const getActiveScrollContainer = () => {
    const $activeScrollBody = $('.acu-table-section.active .acu-table-scroll-body').first();
    if ($activeScrollBody.length) return $activeScrollBody;
    return $('.acu-scroll-container').first();
  };

  const saveCurrentScrollPosition = () => {
    const $contentArea = getActiveScrollContainer();
    if ($contentArea.length) {
      const scrollTop = $contentArea.scrollTop();
      saveInnerScrollPositionState(scrollTop);
      state.scroll.currentTableScrollTop = scrollTop;
    }
  };

  const resetScrollPositionToTop = () => {
    const $contentArea = getActiveScrollContainer();
    if ($contentArea.length) {
      $contentArea.scrollTop(0);
      state.scroll.currentTableScrollTop = 0;
      saveInnerScrollPositionState(0);
    }
  };

  const applySavedScrollPositionImmediately = () => {
    const $contentArea = getActiveScrollContainer();
    if ($contentArea.length) $contentArea.scrollTop(state.scroll.currentTableScrollTop);
  };

  const showRefreshMenu = event => {
    event?.stopPropagation?.();
    event?.preventDefault?.();

    const triggerEl = event?.currentTarget || event?.target || null;
    const $existing = $('.acu-refresh-menu');
    const wasSameTrigger = $existing.length > 0 && isSamePopupTrigger($existing, triggerEl);

    $('.acu-refresh-menu, .acu-theme-menu, .acu-cell-menu, .acu-order-menu').each(function () {
      removeWithEvents($(this));
    });

    if (wasSameTrigger) {
      return;
    }

    const config = getConfig();
    const isNightMode = $('.acu-table-container').hasClass('night-mode');
    const menuHtml = `
      <div class="acu-plugin-scope acu-cell-menu acu-refresh-menu acu-theme-${config.theme} ${isNightMode ? 'night-mode' : ''}">
        <div class="acu-cell-menu-item" data-action="refresh">${acuMenuItemContent('refresh', '刷新表格')}</div>
        <div class="acu-cell-menu-item" data-action="shortcut">${acuMenuItemContent('sliders', '快捷选项')}</div>
        <div class="acu-menu-sep"></div>
        <div class="acu-cell-menu-item close" data-action="close">${acuMenuItemContent('close', '关闭菜单')}</div>
      </div>
    `;

    const $menu = $(menuHtml);
    $('body').append($menu);
    applyThemeState(core);
    setPopupTrigger($menu, triggerEl);
    positionPopupMenu($menu, triggerEl || event?.clientX || 0, event?.clientY || 0, { minWidth: 168 });

    const removeCloseListeners = bindOutsideClickClose(
      $menu,
      () => removeWithEvents($menu),
      deps.schedulerRegistry,
    );

    $menu.find('.acu-cell-menu-item').on('click.acu', async function () {
      const action = $(this).data('action');
      removeCloseListeners();
      removeWithEvents($menu);
      if (action === 'refresh') performRefreshTable(deps);
      if (action === 'shortcut') await openShortcutDialog(deps);
    });
  };

  const bindExpandCollapseEvents = () => {
    $('.acu-table-container details')
      .off('toggle.acu')
      .on('toggle.acu', function () {
        const isOpen = $(this).attr('open') !== undefined;
        saveTableExpandedState(isOpen);
        $(this)
          .find('.acu-expand-hint')
          .text(isOpen ? '点击收起' : '点击展开');
      });
  };

  const updateSaveBtnState = () => {
    const $btn = $('#acu-save-db-btn-main');
    if (state.pendingDeletes.size > 0) $btn.addClass('has-pending-deletes');
    else $btn.removeClass('has-pending-deletes');
  };

  Object.assign(deps, {
    core,
    flags: state.flags,
    drag: state.drag,
    currentUserEditMap: state.currentUserEditMap,
    pendingDeletes: state.pendingDeletes,
    rowPositionMapping: state.rowPositionMapping,
    getConfig,
    getCurrentPageForTable,
    savePaginationState,
    getInnerScrollPositionState,
    getTableData: () => getTableData(core),
    processJsonData,
    getSafeTableId,
    getTableViewState: (tableData, tableName) => getTableViewState(tableData, tableName, deps),
    renderDataTable: (tableData, tableName, extraDeps = {}) => renderDataTable(tableData, tableName, { ...deps, ...extraDeps }),
    bindCellEventsForSection,
    bindPaginationEvents: ($section, tableName, tableData) =>
      bindPaginationEvents($section, tableName, tableData, deps),
    bindRowDragEvents: ($section, tableName) => bindRowDragEvents($section, tableName, deps),
    bindTabClickEvents: () =>
      bindTabClickEvents({
        ...deps,
        isEditingOrder: () => state.flags.isEditingOrder,
        resetScrollPositionToTop,
      }),
    bindExpandCollapseEvents,
    bindAllTableSectionEvents,
    bindTableEvents: () => {
      bindTableEvents(deps);
      bindAllTableSectionEvents();
    },
    insertTableAfterLatestAIMessage: () => insertTableAfterLatestAIMessage(deps),
    updateTableContentOnly,
    smartUpdateTable: forceFullUpdate => smartUpdateTable(forceFullUpdate, deps),
    saveDataToDatabase: (data, updateContext = null) => saveDataToDatabase(data, updateContext, deps),
    showNotification: (message, type) => showNotification(message, type, core),
    showLoadSuccessNotification,
    showCellMenu: (e, cell) => showCellMenu(e, cell, deps),
    showHistoryMenu: (e, cell, tableName, rowIndex, colIndex) =>
      showHistoryMenu(e, cell, tableName, rowIndex, colIndex, deps),
    showSettingsDialog: () => showSettingsDialog(deps),
    showOrderMenu: e => showOrderMenu(e, deps),
    saveTableOrderFromUI: () => saveTableOrderFromUI(deps),
    cancelOrderEditing: () => cancelOrderEditing(deps),
    showThemeMenu: e => showThemeMenu(e, deps),
    toggleNightMode: () => toggleNightMode(core),
    showRefreshMenu: e => showRefreshMenu(e),
    resetScrollPositionToTop,
    saveCurrentScrollPosition,
    applySavedScrollPositionImmediately,
    getLatestAIMessageId,
    cleanupRuntimeState: tableData => cleanupRuntimeState(tableData, state),
    getRuntimeStateStats: () => getRuntimeStateStats(state),
    checkAndUpdateTablePosition: () => checkAndUpdateTablePosition(deps),
    clearAllTabUpdates,
    updateSaveBtnState,
    setCellEditing: value => {
      state.flags.isCellEditing = !!value;
    },
    addStyles: () => injectStyles(),
  });

  const lifecycle = initAcuVisualizerTest(deps);

  observeHostThemeChanges(() => {
    if ($('.acu-table-container').length === 0) {
      checkAndUpdateTablePosition(deps);
    }
    applyThemeState(core);
    refreshOpenThemeMenuSwatches(core);
  }, lifecycle.registry);

  const destroyRuntime = () => {
    lifecycle.destroy();

    try {
      core.$?.('.acu-notification, #acu-visualizer-test-style-loader')?.off?.('.acu')?.remove?.();
      core.$?.(hostDocument)?.off?.('.acu');
      core.$?.(hostWindow)?.off?.('.acu');
      if (hostWindow !== window) {
        core.$?.(document)?.off?.('.acu');
        core.$?.(window)?.off?.('.acu');
      }
    } catch (error) {
      console.warn('[ACU TEST] destroy jQuery cleanup failed:', error);
    }

    try {
      clearNotifications(core);
    } catch (error) {
      console.warn('[ACU TEST] destroy notification cleanup failed:', error);
    }

    try {
      cleanupRuntimeState(getTableData(core), state);
    } catch (error) {
      console.warn('[ACU TEST] destroy runtime state cleanup failed:', error);
    }
    state.pendingDeletes.clear();
    state.currentUserEditMap.clear();
    state.currentDiffMap.clear();
  };

  const api = hostWindow.ACUVisualizerTest || {};
  api.version = '10.1.0';
  api.lifecycle = lifecycle;
  api.deps = deps;
  api.destroy = destroyRuntime;
  hostWindow.ACUVisualizerTest = api;
  window.ACUVisualizerTest = api;

  return api;
}
