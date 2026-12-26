// ACU Visualizer 2.0 快捷选项弹窗模块

import { getCore, getSillyTavern } from '../core/bridge.js';
import { acuSvgIcon, THEMES } from '../core/constants.js';
import { attachModalScrollLock, removeWithEvents } from '../core/dom-cleanup.js';
import { applyThemeState } from './theme.js';

export function getShortcutThemeClass($container) {
  return THEMES.map(t => `acu-theme-${t.id}`).find(c => $container.hasClass(c)) || 'acu-theme-dark';
}

export function getShortcutSettings(api, readDbSettings) {
  let autoUpdateThreshold = '';
  let autoUpdateFrequency = '';
  let updateBatchSize = '';
  let skipUpdateFloors = '';

  if (api && typeof api.getUpdateConfigParams === 'function') {
    const apiSettings = api.getUpdateConfigParams();
    autoUpdateThreshold = apiSettings?.autoUpdateThreshold ?? '';
    autoUpdateFrequency = apiSettings?.autoUpdateFrequency ?? '';
    updateBatchSize = apiSettings?.updateBatchSize ?? '';
    skipUpdateFloors = apiSettings?.skipUpdateFloors ?? apiSettings?.skipUpdateMessages ?? '';
  } else if (api && typeof api.getSettings === 'function') {
    const apiSettings = api.getSettings();
    autoUpdateThreshold = apiSettings?.autoUpdateThreshold ?? '';
    autoUpdateFrequency = apiSettings?.autoUpdateFrequency ?? '';
    updateBatchSize = apiSettings?.updateBatchSize ?? '';
    skipUpdateFloors = apiSettings?.skipUpdateFloors ?? '';
  } else if (typeof readDbSettings === 'function') {
    const { settings } = readDbSettings();
    autoUpdateThreshold = settings?.autoUpdateThreshold ?? '';
    autoUpdateFrequency = settings?.autoUpdateFrequency ?? '';
    updateBatchSize = settings?.updateBatchSize ?? '';
    skipUpdateFloors = settings?.skipUpdateFloors ?? '';
  }

  return { autoUpdateThreshold, autoUpdateFrequency, updateBatchSize, skipUpdateFloors };
}

export function getAiLayerCountFromSillyTavern() {
  try {
    const ST = getSillyTavern();
    const chat = ST && ST.chat ? ST.chat : [];
    return chat.filter(m => m && !m.is_user).length;
  } catch (e) {
    return 0;
  }
}

export function generateShortcutDialogHTML({ themeClass, isNightMode, aiLayers, settings }) {
  return `
    <div class="acu-plugin-scope acu-shortcut-lite-overlay ${themeClass} ${isNightMode ? 'night-mode' : ''}">
      <div class="acu-shortcut-lite-dialog acu-modal-card is-modal is-narrow">
        <div class="acu-modal-head acu-shortcut-lite-header">
          <h3 class="acu-modal-title acu-shortcut-lite-title">${acuSvgIcon('sliders')}<span>快捷选项</span></h3>
          <button type="button" class="acu-ico-btn acu-shortcut-lite-close" title="关闭">${acuSvgIcon('close')}</button>
        </div>
        <div class="acu-modal-body acu-shortcut-lite-body">
          <div class="acu-callout acu-shortcut-lite-info">
            ${acuSvgIcon('history')}
            <span>当前上下文总层数（仅 AI 楼层）：<strong>${aiLayers}</strong> 层</span>
          </div>
          <div class="acu-sc-grid acu-shortcut-lite-config-grid">
            <div class="acu-field-group acu-shortcut-lite-field">
              <label class="acu-field-label" for="acu-sc-autoUpdateThreshold"><span>AI读取上下文层数</span></label>
              <input type="number" class="acu-num-input" id="acu-sc-autoUpdateThreshold" min="0" step="1" value="${settings.autoUpdateThreshold}" />
            </div>
            <div class="acu-field-group acu-shortcut-lite-field">
              <label class="acu-field-label" for="acu-sc-autoUpdateFrequency"><span>每 N 层自动更新一次</span></label>
              <input type="number" class="acu-num-input" id="acu-sc-autoUpdateFrequency" min="1" step="1" value="${settings.autoUpdateFrequency}" />
            </div>
            <div class="acu-field-group acu-shortcut-lite-field">
              <label class="acu-field-label" for="acu-sc-updateBatchSize"><span>每批次更新楼层数</span></label>
              <input type="number" class="acu-num-input" id="acu-sc-updateBatchSize" min="1" step="1" value="${settings.updateBatchSize}" />
            </div>
            <div class="acu-field-group acu-shortcut-lite-field">
              <label class="acu-field-label" for="acu-sc-skipUpdateFloors"><span>保留 X 层楼不更新</span></label>
              <input type="number" class="acu-num-input" id="acu-sc-skipUpdateFloors" min="0" step="1" value="${settings.skipUpdateFloors}" />
            </div>
          </div>
          <div class="acu-sc-btns acu-shortcut-lite-btns">
            <button type="button" class="acu-btn acu-btn-primary acu-shortcut-lite-btn" id="acu-sc-save">保存配置</button>
            <button type="button" class="acu-btn acu-shortcut-lite-btn" id="acu-sc-update">立即手动更新</button>
          </div>
          <button type="button" class="acu-btn acu-btn-accent-soft acu-sc-full-btn acu-shortcut-lite-btn accent" id="acu-sc-open-visualizer">${acuSvgIcon('table')}<span>打开可视化编辑器</span></button>
        </div>
      </div>
    </div>
  `;
}

export async function openShortcutDialog(deps = {}) {
  const core = deps.core || getCore();
  const { $ } = core;
  const api = deps.api || core.getDB();
  if (!api) {
    deps.showNotification?.('未检测到数据库 (AutoCardUpdaterAPI)', 'error');
    return;
  }

  const $container = $('.acu-table-container');
  const isNightMode = $container.hasClass('night-mode');
  const themeClass = getShortcutThemeClass($container);

  deps.injectShortcutDialogStylesOnce?.();
  if ($('.acu-shortcut-lite-overlay').length) return;

  const aiLayers = deps.getAiLayerCount ? deps.getAiLayerCount() : getAiLayerCountFromSillyTavern();
  const settings = getShortcutSettings(api, deps.readDbSettings);
  const $overlay = $(generateShortcutDialogHTML({ themeClass, isNightMode, aiLayers, settings }));
  $('body').append($overlay);
  applyThemeState(core);
  attachModalScrollLock($overlay);

  const close = () => removeWithEvents($overlay);

  const el = $overlay[0];
  const ownerDoc = el?.ownerDocument || document;
  const escHandler = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };
  ownerDoc.addEventListener('keydown', escHandler);
  if (el) {
    el.__acuKeydownCleanup = () => ownerDoc.removeEventListener('keydown', escHandler);
  }

  $overlay.find('.acu-shortcut-lite-close').on('click.acu', close);

  let shortcutMouseDownOnBg = false;
  $overlay
    .on('mousedown.acu', function (e) {
      shortcutMouseDownOnBg = $(e.target).hasClass('acu-shortcut-lite-overlay');
    })
    .on('mouseup.acu', function (e) {
      if (shortcutMouseDownOnBg && $(e.target).hasClass('acu-shortcut-lite-overlay')) close();
      shortcutMouseDownOnBg = false;
    });

  const saveSettingsFromUi = () => {
    const autoUpdateThreshold = parseInt(String($('#acu-sc-autoUpdateThreshold').val() || '0'), 10);
    const autoUpdateFrequency = parseInt(String($('#acu-sc-autoUpdateFrequency').val() || '1'), 10);
    const updateBatchSize = parseInt(String($('#acu-sc-updateBatchSize').val() || '1'), 10);
    const skipUpdateFloors = parseInt(String($('#acu-sc-skipUpdateFloors').val() || '0'), 10);

    if (api && typeof api.setUpdateConfigParams === 'function') {
      const ok = api.setUpdateConfigParams({
        autoUpdateThreshold,
        autoUpdateFrequency,
        updateBatchSize,
        skipUpdateFloors,
      });
      if (ok) {
        deps.showNotification?.('配置已保存', 'success');
        return true;
      }
    }

    if (api && typeof api.updateSettings === 'function') {
      const ok = api.updateSettings({ autoUpdateThreshold, autoUpdateFrequency, updateBatchSize, skipUpdateFloors });
      if (ok) {
        deps.showNotification?.('配置已保存', 'success');
        return true;
      }
    }

    if (typeof deps.readDbSettings === 'function' && typeof deps.writeDbSettings === 'function') {
      const { key, settings: storedSettings } = deps.readDbSettings();
      const next = { ...(storedSettings || {}) };
      next.autoUpdateThreshold = autoUpdateThreshold;
      next.autoUpdateFrequency = autoUpdateFrequency;
      next.updateBatchSize = updateBatchSize;
      next.skipUpdateFloors = skipUpdateFloors;
      deps.writeDbSettings(key, next);
      deps.showNotification?.('配置已保存（回退模式）', 'success');
      return true;
    }

    return false;
  };

  $overlay.find('#acu-sc-save').on('click.acu', () => saveSettingsFromUi());
  $overlay.find('#acu-sc-update').on('click.acu', async () => {
    try {
      if (typeof api.manualUpdate === 'function') {
        const ok = await api.manualUpdate();
        deps.showNotification?.(
          ok !== false ? '手动更新已完成' : '手动更新失败或被终止',
          ok !== false ? 'success' : 'error',
        );
      } else {
        deps.showNotification?.('正在触发手动更新...', 'info');
        const ok = await api.triggerUpdate();
        deps.showNotification?.(
          ok !== false ? '手动更新已完成' : '手动更新失败或被终止',
          ok !== false ? 'success' : 'error',
        );
      }
      deps.smartUpdateTable?.(true);
    } catch (e) {
      deps.showNotification?.('手动更新出错: ' + (e?.message || e), 'error');
    }
  });
  $overlay.find('#acu-sc-open-visualizer').on('click.acu', () => {
    try {
      api.openVisualizer();
      close();
    } catch (e) {
      deps.showNotification?.('打开可视化编辑器失败', 'error');
    }
  });
}
