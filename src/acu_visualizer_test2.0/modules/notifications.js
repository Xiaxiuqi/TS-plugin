// ACU Visualizer 2.0 通知 Toast 模块

import { getCore, getParentWindow } from '../core/bridge.js';
import { acuButtonIconLabel } from '../core/constants.js';
import { escapeCellHtml } from './search.js';
import { applyThemeState } from './theme.js';

export const NOTIFICATION_SPACING = 8;
export const notificationQueue = [];

const VALID_TOAST_TYPES = new Set(['success', 'error', 'warning', 'info']);

function ensureToastStack($) {
  let $stack = $('.acu-toast-stack').first();
  if (!$stack.length) {
    $stack = $('<div class="acu-plugin-scope acu-toast-stack" aria-live="polite"></div>');
    $('body').append($stack);
  }
  return $stack;
}

export function showNotification(message, type = 'success', core = getCore(), { allowHtml = false } = {}) {
  const resolvedCore = core || getCore();
  const { $ } = resolvedCore;
  if (!$) return;

  const safeType = VALID_TOAST_TYPES.has(type) ? type : 'info';
  const contentHtml = allowHtml ? String(message ?? '') : escapeCellHtml(message);
  const $stack = ensureToastStack($);
  applyThemeState(resolvedCore);

  const $notification = $(`
    <div class="acu-notification acu-toast ${safeType}">
      <span class="acu-toast-dot"></span>
      <span class="acu-toast-text">${contentHtml}</span>
    </div>
  `);

  $stack.append($notification);
  notificationQueue.push($notification);

  setTimeout(() => {
    removeNotification($notification, resolvedCore);
  }, 2600);
}

export function updateNotificationPositions() {
  // Toast 队列由 .acu-toast-stack flex 布局自动排列，无需手动计算 top 偏移。
}

export function removeNotification(notification, core = getCore()) {
  if (!notification) return;
  const { $ } = core || getCore();

  notification.addClass('is-leaving');
  setTimeout(() => {
    try {
      notification.remove?.();
    } catch (_ignored) {
      try {
        $(notification).remove();
      } catch (_ignored2) {
        // 忽略清理异常
      }
    }

    const index = notificationQueue.indexOf(notification);
    if (index > -1) {
      notificationQueue.splice(index, 1);
    }
  }, 260);
}

export function clearNotifications(core = getCore()) {
  const { $ } = core || getCore();
  notificationQueue.forEach(notification => {
    try {
      notification.remove?.();
    } catch (error) {
      try {
        $(notification).remove();
      } catch (_ignored) {
        // 忽略 destroy 阶段的兜底清理失败，避免影响后续清理。
      }
    }
  });
  notificationQueue.length = 0;
  try {
    $?.('.acu-toast-stack')?.remove?.();
  } catch (_ignored) {
    // 忽略栈容器清理异常
  }
}

export function showLoadSuccessNotification() {
  const now = Date.now();
  const hostWindow = getParentWindow();
  if (
    hostWindow.__ACU_VISUALIZER_TEST_LAST_LOAD_NOTIFICATION_AT__ &&
    now - hostWindow.__ACU_VISUALIZER_TEST_LAST_LOAD_NOTIFICATION_AT__ < 5000
  ) {
    return;
  }
  hostWindow.__ACU_VISUALIZER_TEST_LAST_LOAD_NOTIFICATION_AT__ = now;
  console.log('[ACU] 正在触发加载成功通知...');
  showNotification(acuButtonIconLabel('check', '表格数据已成功加载'), 'success', getCore(), { allowHtml: true });
}
