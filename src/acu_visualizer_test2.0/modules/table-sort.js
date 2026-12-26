// ACU Visualizer 测试版表格顺序模块
// 来源：public/acu_visualizer/acu_visualizer-test.js 中表格顺序存储、标签拖拽排序、顺序菜单、保存/取消逻辑。
// 迁移原则：保留原 localStorage key、DOM class、事件命名空间和保存/取消语义，不夹带优化。

import { getCore } from '../core/bridge.js';
import { acuMenuItemContent, STORAGE_KEYS } from '../core/constants.js';
import {
  bindOutsideClickClose,
  isSamePopupTrigger,
  positionPopupMenu,
  removeWithEvents,
  setPopupTrigger,
} from '../core/dom-cleanup.js';
import { state } from '../core/state.js';
import { readJSON, writeJSON } from '../core/storage.js';
import { startRowOrderEditing, stopRowOrderEditing } from './row-sort.js';
import { activateSavedOrFirstTab, bindTabClickEvents } from './tabs.js';
import { applyThemeState } from './theme.js';

let savedOriginalOrder = null;

export function getSavedTableOrder() {
  return readJSON(STORAGE_KEYS.TABLE_ORDER, null);
}

export function saveTableOrder(tableNames) {
  writeJSON(STORAGE_KEYS.TABLE_ORDER, tableNames);
}

export function clearSavedTableOrder() {
  try {
    localStorage.removeItem(STORAGE_KEYS.TABLE_ORDER);
  } catch (e) {
    console.warn('[ACU] 清除表格顺序失败:', e);
  }
}

function getDatabaseOrderedTableNames(tables) {
  return Object.keys(tables)
    .map((name, fallbackIndex) => {
      const table = tables[name];
      const orderNo = typeof table?.orderNo === 'number' && Number.isFinite(table.orderNo) ? table.orderNo : null;
      const dbIndex =
        typeof table?.dbIndex === 'number' && Number.isFinite(table.dbIndex) ? table.dbIndex : fallbackIndex;
      return { name, orderNo, dbIndex, fallbackIndex };
    })
    .sort((a, b) => {
      const aHasOrder = a.orderNo !== null;
      const bHasOrder = b.orderNo !== null;
      if (aHasOrder && bHasOrder) {
        return a.orderNo !== b.orderNo ? a.orderNo - b.orderNo : a.dbIndex - b.dbIndex;
      }
      if (aHasOrder !== bHasOrder) {
        return aHasOrder ? -1 : 1;
      }
      if (a.dbIndex !== b.dbIndex) {
        return a.dbIndex - b.dbIndex;
      }
      return a.fallbackIndex - b.fallbackIndex;
    })
    .map(item => item.name);
}

export function getOrderedTableNames(tables) {
  if (!tables) return [];
  const dbOrderedNames = getDatabaseOrderedTableNames(tables);
  const savedOrder = getSavedTableOrder();
  if (!Array.isArray(savedOrder) || savedOrder.length === 0) return dbOrderedNames;

  const currentNameSet = new Set(dbOrderedNames);
  const orderedNames = [];
  const usedNames = new Set();

  savedOrder.forEach(tableName => {
    if (currentNameSet.has(tableName) && !usedNames.has(tableName)) {
      orderedNames.push(tableName);
      usedNames.add(tableName);
    }
  });

  dbOrderedNames.forEach(tableName => {
    if (!usedNames.has(tableName)) {
      orderedNames.push(tableName);
      usedNames.add(tableName);
    }
  });

  return orderedNames;
}

export function initDragSort(deps = {}) {
  const { $ } = deps.core || getCore();
  const $tabsContainer = $('#acu-tabs-sortable');
  if (!$tabsContainer.length) return;

  const $tabs = $tabsContainer.find('.acu-tab-btn');
  let dragStartIndex = -1;
  const originalOrder = [];

  $tabs.each(function () {
    originalOrder.push($(this).clone(true));
  });

  $tabs.attr('draggable', 'true');
  $tabsContainer.off('.acu-drag');

  $tabsContainer.on('dragstart.acu-drag', '.acu-tab-btn', function (e) {
    if (!state.flags.isEditingOrder) return;
    const $this = $(this);
    dragStartIndex = $tabsContainer.find('.acu-tab-btn').index($this);
    $this.addClass('dragging');
    if (e.originalEvent?.dataTransfer) {
      e.originalEvent.dataTransfer.effectAllowed = 'move';
      e.originalEvent.dataTransfer.setData('text/plain', dragStartIndex);
    }
  });

  $tabsContainer.on('dragend.acu-drag', '.acu-tab-btn', function () {
    $('.acu-tab-btn').removeClass('dragging drag-over');
  });

  $tabsContainer.on('dragover.acu-drag', '.acu-tab-btn', function (e) {
    if (!state.flags.isEditingOrder) return;
    e.preventDefault();
    const $this = $(this);
    if (!$this.hasClass('dragging')) {
      $('.acu-tab-btn').removeClass('drag-over');
      $this.addClass('drag-over');
    }
  });

  $tabsContainer.on('drop.acu-drag', '.acu-tab-btn', function (e) {
    if (!state.flags.isEditingOrder) return;
    e.preventDefault();
    const $dropTarget = $(this);
    const $draggedItem = $tabsContainer.find('.acu-tab-btn.dragging');
    if ($dropTarget.hasClass('dragging') || !$draggedItem.length) return;

    const dragIndex = parseInt(e.originalEvent.dataTransfer.getData('text/plain'));
    const dropIndex = $tabsContainer.find('.acu-tab-btn').index($dropTarget);
    if (dragIndex !== dropIndex) {
      if (dragIndex < dropIndex) {
        $dropTarget.after($draggedItem);
      } else {
        $dropTarget.before($draggedItem);
      }
    }
    $dropTarget.removeClass('drag-over');
  });

  return originalOrder;
}

export function showOrderMenu(event, deps = {}) {
  event?.stopPropagation?.();
  event?.preventDefault?.();

  const core = deps.core || getCore();
  const { $ } = core;
  const triggerEl = event?.currentTarget || event?.target || null;

  const $existingMenu = $('.acu-order-menu');
  const wasSameTrigger = $existingMenu.length > 0 && isSamePopupTrigger($existingMenu, triggerEl);

  $('.acu-cell-menu, .acu-order-menu, .acu-theme-menu, .acu-refresh-menu').each(function () {
    removeWithEvents($(this));
  });

  if (wasSameTrigger) {
    return;
  }

  const isNightMode = $('.acu-table-container').hasClass('night-mode');
  const config = deps.getConfig ? deps.getConfig() : { theme: 'dark' };

  const menuHtml = `
      <div class="acu-plugin-scope acu-cell-menu acu-order-menu acu-theme-${config.theme} ${isNightMode ? 'night-mode' : ''}">
          <div class="acu-cell-menu-item" data-action="tab-order">${acuMenuItemContent('tabs', `编辑标签顺序${state.flags.isEditingOrder ? '（开启中）' : ''}`)}</div>
          <div class="acu-cell-menu-item" data-action="row-order">${acuMenuItemContent('rows', `编辑行内容顺序${state.flags.isEditingRowOrder ? '（开启中）' : ''}`)}</div>
          <div class="acu-cell-menu-item" data-action="reset-order">${acuMenuItemContent('restore', '恢复数据库默认顺序')}</div>
          <div class="acu-menu-sep"></div>
          <div class="acu-cell-menu-item close" data-action="close">${acuMenuItemContent('close', '关闭菜单')}</div>
      </div>`;

  const $menu = $(menuHtml);
  $('body').append($menu);
  applyThemeState(core);
  setPopupTrigger($menu, triggerEl);
  positionPopupMenu($menu, triggerEl || event?.clientX || 0, event?.clientY || 0, { minWidth: 188 });

  const removeCloseListeners = bindOutsideClickClose(
    $menu,
    () => removeWithEvents($menu),
    deps.schedulerRegistry,
  );

  $menu.find('.acu-cell-menu-item').on('click.acu', function () {
    const action = $(this).data('action');
    if (action === 'tab-order') {
      if (state.flags.isEditingRowOrder) stopRowOrderEditing(deps);
      if (state.flags.isEditingOrder) saveTableOrderFromUI(deps);
      else startOrderEditing(deps);
    } else if (action === 'row-order') {
      if (state.flags.isEditingOrder) cancelOrderEditing(deps);
      if (state.flags.isEditingRowOrder) stopRowOrderEditing(deps);
      else startRowOrderEditing(deps);
    } else if (action === 'reset-order') {
      if (state.flags.isEditingOrder) cancelOrderEditing(deps);
      if (state.flags.isEditingRowOrder) stopRowOrderEditing(deps);
      clearSavedTableOrder();
      deps.insertTableAfterLatestAIMessage?.();
      deps.showNotification?.('已恢复数据库默认顺序', 'success');
    }
    removeCloseListeners();
    removeWithEvents($menu);
  });
}

export function startOrderEditing(deps = {}) {
  const { $ } = deps.core || getCore();
  state.flags.isEditingOrder = true;
  $('.acu-table-container').addClass('editing-order');
  $('#acu-order-controls').addClass('visible');
  $('.acu-order-edit-btn').css({ opacity: '0.3', 'pointer-events': 'none' });
  savedOriginalOrder = initDragSort(deps);
}

export function saveTableOrderFromUI(deps = {}) {
  const { $ } = deps.core || getCore();
  const $tabs = $('#acu-tabs-sortable').find('.acu-tab-btn');
  const tableNames = [];
  $tabs.each(function () {
    const tableName = $(this).data('table-name');
    if (tableName) tableNames.push(tableName);
  });
  saveTableOrder(tableNames);
  state.flags.isEditingOrder = false;
  $('.acu-table-container').removeClass('editing-order');
  $('#acu-order-controls').removeClass('visible');
  $('.acu-order-edit-btn').css({ opacity: '1', 'pointer-events': 'auto' });
  $('.acu-tab-btn').removeAttr('draggable').off('.acu-drag');
  savedOriginalOrder = null;
  deps.showNotification?.('表格顺序已保存', 'success');
}

export function cancelOrderEditing(deps = {}) {
  const { $ } = deps.core || getCore();
  if (state.flags.isEditingRowOrder) {
    stopRowOrderEditing(deps);
    return;
  }

  if (savedOriginalOrder && savedOriginalOrder.length > 0) {
    const $tabsContainer = $('#acu-tabs-sortable');
    $tabsContainer.empty();
    savedOriginalOrder.forEach($tabClone => {
      $tabsContainer.append($tabClone);
    });
    bindTabClickEvents(deps);
    $('.acu-table-container').removeClass('editing-order');
    activateSavedOrFirstTab(deps.core || getCore());
  }

  state.flags.isEditingOrder = false;
  $('.acu-table-container').removeClass('editing-order');
  $('#acu-order-controls').removeClass('visible');
  $('.acu-order-edit-btn').css({ opacity: '1', 'pointer-events': 'auto' });
  $('.acu-tab-btn').removeAttr('draggable').off('.acu-drag');
  savedOriginalOrder = null;
  deps.showNotification?.('已取消顺序编辑', 'info');
}