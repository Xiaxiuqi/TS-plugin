// ACU Visualizer 2.0 设置弹窗与二级确认弹窗模块

import { getCore } from '../core/bridge.js';
import {
  acuSvgIcon,
  DEFAULT_CLEANUP_SETTINGS,
  DEFAULT_CONFIG,
  STORAGE_KEYS,
  STORAGE_SIZE_LIMIT_MB,
} from '../core/constants.js';
import { attachModalScrollLock, removeWithEvents } from '../core/dom-cleanup.js';
import {
  getCleanupSettings,
  getConfig,
  getStorageAnalysis,
  manualCleanupStorage,
  saveCleanupSettings,
  saveConfig,
} from '../core/storage.js';
import { escapeCellHtml } from './search.js';
import { processJsonData } from './table-data.js';
import { getOrderedTableNames } from './table-sort.js';
import { applyThemeState } from './theme.js';

const FONT_MIN = 10;
const FONT_MAX = 24;

function getSliderPercent(value) {
  const num = Number(value);
  const clamped = Number.isFinite(num) ? Math.min(FONT_MAX, Math.max(FONT_MIN, num)) : 12;
  return `${((clamped - FONT_MIN) / (FONT_MAX - FONT_MIN)) * 100}%`;
}

function bindModalEscape($overlay, onClose) {
  const el = $overlay?.[0];
  const ownerDoc = el?.ownerDocument || document;
  const handler = e => {
    if (e.key !== 'Escape') return;
    // 若二级确认弹窗在上方打开，优先交给确认弹窗处理
    if ($overlay.hasClass('acu-settings-overlay') && ownerDoc.querySelector('.acu-confirm-overlay')) {
      return;
    }
    e.preventDefault();
    onClose();
  };
  ownerDoc.addEventListener('keydown', handler);
  const cleanup = () => {
    ownerDoc.removeEventListener('keydown', handler);
  };
  if (el) {
    el.__acuKeydownCleanup = cleanup;
  }
  return cleanup;
}

export function getStorageItemSize(key) {
  try {
    const value = localStorage.getItem(key);
    if (!value) return '0 KB';
    const size = (value.length + key.length) / 1024;
    return `${size.toFixed(2)} KB`;
  } catch (e) {
    return '0 KB';
  }
}

export function showStatusMessage(message, type = 'info', core = getCore()) {
  const { $ } = core;
  const $status = $('#acu-settings-status');
  $status.text(message).removeClass('ok success error info').addClass(type === 'success' ? 'ok success' : type);
}

export function getTablesForDirectionSettings(deps = {}) {
  const rawData = typeof deps.getTableData === 'function' ? deps.getTableData() : null;
  const tables = typeof deps.processJsonData === 'function' ? deps.processJsonData(rawData) : processJsonData(rawData);
  return tables && typeof tables === 'object' ? getOrderedTableNames(tables) : [];
}

export function generateTableDirectionSettingsHTML(tableNames = [], horizontalTables = []) {
  const selectedTables = new Set(Array.isArray(horizontalTables) ? horizontalTables : []);
  if (!tableNames.length) {
    return '<div class="acu-table-direction-empty">当前未检测到可设置方向的表格。</div>';
  }

  return tableNames
    .map(tableName => {
      const escapedTableName = escapeCellHtml(tableName);
      const isChecked = selectedTables.has(tableName);
      return `
        <label class="acu-check-row acu-table-direction-option">
          <input type="checkbox" class="acu-horizontal-table-checkbox" value="${escapedTableName}" data-table-name="${escapedTableName}" ${isChecked ? 'checked' : ''} />
          <span>${escapedTableName}</span>
          <span class="acu-size-pill acu-direction-pill">${isChecked ? '横向显示' : '常规纵向'}</span>
        </label>
      `;
    })
    .join('');
}

export function generateSettingsDialogHTML({ config, cleanupSettings, storageAnalysis, isNightMode, tableNames = [] }) {
  const cleanableKb = storageAnalysis.nonCriticalItems.reduce((sum, item) => {
    const size = parseFloat(item.size);
    return sum + (Number.isNaN(size) ? 0 : size);
  }, 0);
  const cleanableDisplay = cleanableKb >= 1024 ? `${(cleanableKb / 1024).toFixed(2)} MB` : `${cleanableKb.toFixed(0)} KB`;
  const usedPct = Math.min(100, (storageAnalysis.totalSize / STORAGE_SIZE_LIMIT_MB) * 100);

  return `
    <div class="acu-plugin-scope acu-settings-overlay ${isNightMode ? 'night-mode' : ''}">
      <div class="acu-settings-dialog acu-modal-card is-modal acu-theme-${config.theme}">
        <div class="acu-modal-head acu-settings-header">
          <h3 class="acu-modal-title">${acuSvgIcon('cog')}<span>ACU 设置</span></h3>
          <button type="button" class="acu-ico-btn acu-settings-close" title="关闭">${acuSvgIcon('close')}</button>
        </div>

        <div class="acu-modal-body acu-settings-content">
          <div class="acu-seg-tabs acu-settings-tabs">
            <button type="button" class="acu-seg-tab acu-settings-tab active" data-tab="storage">${acuSvgIcon('database')}<span>存储管理</span></button>
            <button type="button" class="acu-seg-tab acu-settings-tab" data-tab="table">${acuSvgIcon('table')}<span>表格设置</span></button>
            <button type="button" class="acu-seg-tab acu-settings-tab" data-tab="advanced">${acuSvgIcon('sliders')}<span>高级选项</span></button>
          </div>

          <div class="acu-tab-panel acu-settings-tab-content active" id="storage-tab">
            <div class="acu-panel-section">
              <div class="acu-section-caption">
                <span>浏览器本地存储使用</span>
                <span class="acu-size-pill" id="acu-storage-pct-pill">${usedPct.toFixed(1)}%</span>
              </div>
              <div class="acu-meter-track">
                <div class="acu-meter-fill acu-storage-bar-fill" style="width: ${usedPct.toFixed(1)}%;"></div>
              </div>
              <div class="acu-meter-stats acu-storage-stats">
                <span id="acu-storage-used-text">已使用 ${storageAnalysis.totalSize} MB / ${STORAGE_SIZE_LIMIT_MB}.00 MB</span>
                <span>可清理约 <span class="acu-cleanable">${cleanableDisplay}</span></span>
              </div>
            </div>

            <div class="acu-callout warn">
              ${acuSvgIcon('alert')}
              <span>重要：清理前请先确认当前数据库模板已完成备份，已保存的表格主题、昼夜与标签顺序默认受保护。</span>
            </div>

            <div class="acu-panel-section">
              <div class="acu-section-caption"><span>可清理项目</span></div>
              <div class="acu-check-list">
                <label class="acu-check-row">
                  <input type="checkbox" id="clearSnapshots" ${cleanupSettings.clearSnapshots ? 'checked' : ''} />
                  <span>页面数据快照（Snapshots）</span>
                  <span class="acu-size-pill" data-size-key="${STORAGE_KEYS.LAST_SNAPSHOT}">${getStorageItemSize(STORAGE_KEYS.LAST_SNAPSHOT)}</span>
                </label>
                <label class="acu-check-row">
                  <input type="checkbox" id="clearHistory" ${cleanupSettings.clearHistory ? 'checked' : ''} />
                  <span>单元格历史记录（History）</span>
                  <span class="acu-size-pill" data-size-key="${STORAGE_KEYS.CELL_HISTORY}">${getStorageItemSize(STORAGE_KEYS.CELL_HISTORY)}</span>
                </label>
                <label class="acu-check-row">
                  <input type="checkbox" id="clearScrollPositions" ${cleanupSettings.clearScrollPositions ? 'checked' : ''} />
                  <span>表格滚动位置缓存</span>
                  <span class="acu-size-pill" data-size-key="${STORAGE_KEYS.INNER_SCROLL_POSITION}">${getStorageItemSize(STORAGE_KEYS.INNER_SCROLL_POSITION)}</span>
                </label>
                <label class="acu-check-row">
                  <input type="checkbox" id="clearPagination" ${cleanupSettings.clearPagination ? 'checked' : ''} />
                  <span>表格分页页码记录</span>
                  <span class="acu-size-pill" data-size-key="${STORAGE_KEYS.PAGINATION}">${getStorageItemSize(STORAGE_KEYS.PAGINATION)}</span>
                </label>
                <label class="acu-check-row">
                  <input type="checkbox" id="clearTabStatus" ${cleanupSettings.clearTabStatus ? 'checked' : ''} />
                  <span>表格更新脉冲标记</span>
                  <span class="acu-size-pill" data-size-key="${STORAGE_KEYS.TAB_STATUS}">${getStorageItemSize(STORAGE_KEYS.TAB_STATUS)}</span>
                </label>
              </div>
            </div>

            <div class="acu-panel-section">
              <div class="acu-section-caption"><span>受保护配置（不会在清理中删除）</span></div>
              <div class="acu-check-list">
                <div class="acu-check-row disabled">
                  <input type="checkbox" checked disabled />
                  <span>昼夜模式与 #chat 适配状态</span>
                  <span class="acu-size-pill protected">${acuSvgIcon('lock')} 受保护</span>
                </div>
                <div class="acu-check-row disabled">
                  <input type="checkbox" checked disabled />
                  <span>外观风格与主题重点色配置</span>
                  <span class="acu-size-pill protected">${acuSvgIcon('lock')} 受保护</span>
                </div>
                <div class="acu-check-row disabled">
                  <input type="checkbox" checked disabled />
                  <span>自定义标签与表格顺序</span>
                  <span class="acu-size-pill protected">${acuSvgIcon('lock')} 受保护</span>
                </div>
              </div>
            </div>

            <div class="acu-cleanup-actions">
              <button type="button" class="acu-btn" id="acu-analyze-storage">${acuSvgIcon('refresh')}<span>重新分析存储</span></button>
              <button type="button" class="acu-btn acu-btn-danger" id="acu-cleanup-now">${acuSvgIcon('trash')}<span>立即清理选中的项目</span></button>
            </div>
          </div>

          <div class="acu-tab-panel acu-settings-tab-content" id="table-tab">
            <div class="acu-panel-section">
              <div class="acu-section-caption"><span>字体大小实时调节</span></div>
              <div class="acu-slider-row">
                <label for="columnHeaderFontSize">列名字体大小</label>
                <input type="range" id="columnHeaderFontSize" min="${FONT_MIN}" max="${FONT_MAX}" step="1" value="${config.columnHeaderFontSize}" style="--slider-pct: ${getSliderPercent(config.columnHeaderFontSize)};" />
                <output id="columnHeaderFontSizeValue" class="acu-px-badge">${config.columnHeaderFontSize}px</output>
              </div>
              <div class="acu-slider-row">
                <label for="tabFontSize">标签字体大小</label>
                <input type="range" id="tabFontSize" min="${FONT_MIN}" max="${FONT_MAX}" step="1" value="${config.tabFontSize}" style="--slider-pct: ${getSliderPercent(config.tabFontSize)};" />
                <output id="tabFontSizeValue" class="acu-px-badge">${config.tabFontSize}px</output>
              </div>
              <div class="acu-slider-row">
                <label for="tableDataFontSize">数据字体大小</label>
                <input type="range" id="tableDataFontSize" min="${FONT_MIN}" max="${FONT_MAX}" step="1" value="${config.tableDataFontSize}" style="--slider-pct: ${getSliderPercent(config.tableDataFontSize)};" />
                <output id="tableDataFontSizeValue" class="acu-px-badge">${config.tableDataFontSize}px</output>
              </div>
            </div>

            <div class="acu-panel-section">
              <div class="acu-section-caption"><span>单表横向显示设置（按表单独切换）</span></div>
              <div class="acu-check-list acu-table-direction-list">
                ${generateTableDirectionSettingsHTML(tableNames, config.horizontalTables)}
              </div>
            </div>
          </div>

          <div class="acu-tab-panel acu-settings-tab-content" id="advanced-tab">
            <div class="acu-panel-section">
              <div class="acu-section-caption"><span>运行策略</span></div>
              <div class="acu-check-list">
                <label class="acu-check-row">
                  <input type="checkbox" id="autoCleanup" ${config.autoCleanup ? 'checked' : ''} />
                  <span>自动清理冗余存储缓存</span>
                </label>
                <label class="acu-check-row">
                  <input type="checkbox" id="keepSnapshots" ${config.keepSnapshots ? 'checked' : ''} />
                  <span>保留页面数据快照用于回溯对比</span>
                </label>
                <label class="acu-check-row">
                  <input type="checkbox" id="debugMode" />
                  <span>调试模式（在控制台输出详细日志）</span>
                </label>
              </div>
            </div>

            <div class="acu-panel-section">
              <div class="acu-section-caption"><span>存储明细概览</span></div>
              <div class="acu-check-list">
                ${storageAnalysis.criticalItems
                  .map(
                    item => `
                      <div class="acu-check-row disabled">
                        <span>${escapeCellHtml(item.description)}</span>
                        <span class="acu-size-pill">${escapeCellHtml(item.size)}</span>
                      </div>
                    `,
                  )
                  .join('')}
                ${storageAnalysis.nonCriticalItems
                  .map(
                    item => `
                      <div class="acu-check-row disabled">
                        <span>${escapeCellHtml(item.description)}</span>
                        <span class="acu-size-pill">${escapeCellHtml(item.size)}</span>
                      </div>
                    `,
                  )
                  .join('')}
              </div>
            </div>

            <div class="acu-advanced-actions">
              <button type="button" class="acu-btn" id="acu-reset-settings">${acuSvgIcon('restore')}<span>重置为默认设置</span></button>
              <button type="button" class="acu-btn acu-btn-danger-soft" id="acu-clear-all">${acuSvgIcon('trash')}<span>清理所有非关键数据</span></button>
            </div>
          </div>
        </div>

        <div class="acu-modal-foot acu-settings-footer">
          <span class="acu-status-text ok acu-settings-status" id="acu-settings-status">设置已就绪（实时预览生效）</span>
          <div class="acu-modal-foot-btns acu-settings-buttons">
            <button type="button" class="acu-btn" id="acu-settings-cancel">取消</button>
            <button type="button" class="acu-btn acu-btn-primary" id="acu-settings-save">保存设置</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function showSettingsDialog(deps = {}) {
  const core = deps.core || getCore();
  const { $ } = core;
  $('.acu-settings-overlay').each(function () {
    removeWithEvents($(this));
  });
  const config = getConfig();
  const cleanupSettings = getCleanupSettings();
  const storageAnalysis = getStorageAnalysis();
  const isNightMode = $('.acu-table-container').hasClass('night-mode');
  const tableNames = getTablesForDirectionSettings(deps);

  const $overlay = $(generateSettingsDialogHTML({ config, cleanupSettings, storageAnalysis, isNightMode, tableNames }));
  $('body').append($overlay);
  applyThemeState(core);
  attachModalScrollLock($overlay);
  bindSettingsDialogEvents({ ...deps, core, $overlay });
}

export function bindSettingsDialogEvents(deps = {}) {
  const core = deps.core || getCore();
  const { $ } = core;
  const $overlay = deps.$overlay || $('.acu-settings-overlay').last();
  const initialConfig = getConfig();

  const applyFontSizePreview = config => {
    $('.acu-table-container').css({
      '--acu-column-header-font-size': `${config.columnHeaderFontSize}px`,
      '--acu-tab-font-size': `${config.tabFontSize}px`,
      '--acu-table-data-font-size': `${config.tableDataFontSize}px`,
    });
  };

  const closeSettingsDialog = ({ restorePreview = true } = {}) => {
    if (restorePreview) applyFontSizePreview(initialConfig);
    removeWithEvents($overlay);
  };

  bindModalEscape($overlay, () => closeSettingsDialog());

  let mouseDownOnBackdrop = false;
  $overlay
    .on('mousedown.acu', e => {
      mouseDownOnBackdrop = $(e.target).hasClass('acu-settings-overlay');
    })
    .on('mouseup.acu', e => {
      if (mouseDownOnBackdrop && $(e.target).hasClass('acu-settings-overlay')) {
        closeSettingsDialog();
      }
      mouseDownOnBackdrop = false;
    });

  $overlay.find('.acu-settings-close, #acu-settings-cancel').on('click.acu', () => closeSettingsDialog());

  $overlay.find('.acu-settings-tab').on('click.acu', function () {
    const tabId = $(this).data('tab');
    $overlay.find('.acu-settings-tab').removeClass('active');
    $(this).addClass('active');
    $overlay.find('.acu-settings-tab-content').removeClass('active');
    $overlay.find(`#${tabId}-tab`).addClass('active');
  });

  $overlay.find('.acu-slider-row input[type="range"]').on('input.acu', function () {
    const value = Number($(this).val());
    this.style.setProperty('--slider-pct', getSliderPercent(value));
    $overlay.find(`#${this.id}Value`).text(`${value}px`);
    applyFontSizePreview({
      columnHeaderFontSize: Number($overlay.find('#columnHeaderFontSize').val()),
      tabFontSize: Number($overlay.find('#tabFontSize').val()),
      tableDataFontSize: Number($overlay.find('#tableDataFontSize').val()),
    });
  });

  $overlay.find('.acu-horizontal-table-checkbox').on('change.acu', function () {
    const $pill = $(this).closest('.acu-check-row').find('.acu-direction-pill');
    $pill.text($(this).is(':checked') ? '横向显示' : '常规纵向');
  });

  $overlay.find('#acu-analyze-storage').on('click.acu', function () {
    const analysis = getStorageAnalysis();
    const cleanableKb = analysis.nonCriticalItems.reduce((sum, item) => sum + (parseFloat(item.size) || 0), 0);
    const cleanableDisplay = cleanableKb >= 1024 ? `${(cleanableKb / 1024).toFixed(2)} MB` : `${cleanableKb.toFixed(0)} KB`;
    const usedPct = Math.min(100, (analysis.totalSize / STORAGE_SIZE_LIMIT_MB) * 100);

    $overlay.find('#acu-storage-pct-pill').text(`${usedPct.toFixed(1)}%`);
    $overlay.find('.acu-storage-bar-fill').css('width', `${usedPct.toFixed(1)}%`);
    $overlay.find('#acu-storage-used-text').text(`已使用 ${analysis.totalSize} MB / ${STORAGE_SIZE_LIMIT_MB}.00 MB`);
    $overlay.find('.acu-cleanable').text(cleanableDisplay);
    $overlay.find('[data-size-key]').each(function () {
      const key = $(this).data('size-key');
      if (key) $(this).text(getStorageItemSize(key));
    });
    showStatusMessage('存储分析完成', 'success', core);
  });

  $overlay.find('#acu-cleanup-now').on('click.acu', async function () {
    const cleanupSettings = collectCleanupSettings($);
    if (!Object.values(cleanupSettings).some(v => v)) {
      showStatusMessage('请至少选择一个清理项目', 'error', core);
      return;
    }
    const confirmed = await showCleanupConfirmation(cleanupSettings, core);
    if (!confirmed) {
      showStatusMessage('清理已取消', 'info', core);
      return;
    }
    const result = manualCleanupStorage(cleanupSettings, { getTableData: deps.getTableData });
    if (result.success) {
      showStatusMessage(`清理完成！节省了 ${result.savedSpace} MB 空间`, 'success', core);
      $overlay.find('#acu-analyze-storage').trigger('click');
      saveCleanupSettings(cleanupSettings);
      if (cleanupSettings.clearHistory || cleanupSettings.clearSnapshots) {
        deps.forceRefreshAfterCleanup?.();
      }
    } else {
      showStatusMessage(`清理失败: ${result.error}`, 'error', core);
    }
  });

  $overlay.find('#acu-clear-all').on('click.acu', async function () {
    const cleanupSettings = {
      clearSnapshots: true,
      clearHistory: true,
      clearScrollPositions: true,
      clearPagination: true,
      clearTabStatus: true,
    };
    const confirmed = await showCleanupConfirmation(cleanupSettings, core);
    if (!confirmed) {
      showStatusMessage('已取消清理', 'info', core);
      return;
    }
    const result = manualCleanupStorage(cleanupSettings, { getTableData: deps.getTableData });
    if (result.success) {
      showStatusMessage(`已清理所有非关键数据！节省了 ${result.savedSpace} MB 空间`, 'success', core);
      $overlay.find('#acu-analyze-storage').trigger('click');
      saveCleanupSettings(cleanupSettings);
      deps.forceRefreshAfterCleanup?.();
    } else {
      showStatusMessage(`清理失败: ${result.error}`, 'error', core);
    }
  });

  $overlay.find('#acu-reset-settings').on('click.acu', async function () {
    const confirmed = await showConfirmDialog({
      title: '确认重置默认设置',
      message: '此操作将重置字号、横向表配置与自动清理开关为默认值，操作不可撤销。',
      confirmText: '确认重置',
      core,
    });
    if (!confirmed) {
      showStatusMessage('已取消重置', 'info', core);
      return;
    }
    saveConfig(DEFAULT_CONFIG);
    saveCleanupSettings(DEFAULT_CLEANUP_SETTINGS);
    applyFontSizePreview(DEFAULT_CONFIG);
    applyThemeState(core);
    closeSettingsDialog({ restorePreview: false });
    setTimeout(() => {
      showSettingsDialog(deps);
      showStatusMessage('设置已重置为默认值', 'success', core);
    }, 100);
  });

  $overlay.find('#acu-settings-save').on('click.acu', function () {
    const config = getConfig();
    const newConfig = {
      ...config,
      autoCleanup: $overlay.find('#autoCleanup').is(':checked'),
      keepSnapshots: $overlay.find('#keepSnapshots').is(':checked'),
      horizontalTables: collectHorizontalTables($),
      columnHeaderFontSize: Number($overlay.find('#columnHeaderFontSize').val()),
      tabFontSize: Number($overlay.find('#tabFontSize').val()),
      tableDataFontSize: Number($overlay.find('#tableDataFontSize').val()),
    };
    saveConfig(newConfig);
    saveCleanupSettings(collectCleanupSettings($));
    applyThemeState(core);
    if (typeof deps.updateTableContentOnly === 'function') {
      deps.updateTableContentOnly();
    } else if (typeof deps.insertTableAfterLatestAIMessage === 'function') {
      deps.insertTableAfterLatestAIMessage();
    }
    showStatusMessage('设置已保存', 'success', core);
    setTimeout(() => closeSettingsDialog({ restorePreview: false }), 800);
  });
}

export function collectHorizontalTables($) {
  const tableNames = [];
  $('.acu-horizontal-table-checkbox:checked').each(function () {
    const tableName = $(this).data('table-name');
    if (typeof tableName === 'string' && tableName.length > 0) tableNames.push(tableName);
  });
  return tableNames;
}

export function collectCleanupSettings($) {
  return {
    clearSnapshots: $('#clearSnapshots').is(':checked'),
    clearHistory: $('#clearHistory').is(':checked'),
    clearScrollPositions: $('#clearScrollPositions').is(':checked'),
    clearPagination: $('#clearPagination').is(':checked'),
    clearTabStatus: $('#clearTabStatus').is(':checked'),
  };
}

export function showConfirmDialog({
  title = '确认操作',
  message = '',
  items = [],
  confirmText = '确认',
  cancelText = '取消',
  core = getCore(),
} = {}) {
  return new Promise(resolve => {
    const { $ } = core;
    $('.acu-confirm-overlay').each(function () {
      removeWithEvents($(this));
    });

    const config = getConfig();
    const isNightMode = $('.acu-table-container').hasClass('night-mode');
    const itemsHtml =
      Array.isArray(items) && items.length > 0
        ? `<ul class="acu-cleanup-list">${items.map(item => `<li>${escapeCellHtml(item)}</li>`).join('')}</ul>`
        : '';

    const confirmationHtml = `
      <div class="acu-plugin-scope acu-confirm-overlay acu-theme-${config.theme} ${isNightMode ? 'night-mode' : ''}">
        <div class="acu-confirm-dialog acu-modal-card is-modal is-narrow">
          <div class="acu-modal-head acu-confirm-header">
            <h3 class="acu-modal-title">${acuSvgIcon('alert')}<span>${escapeCellHtml(title)}</span></h3>
            <button type="button" class="acu-ico-btn acu-confirm-close" title="关闭">${acuSvgIcon('close')}</button>
          </div>
          <div class="acu-modal-body acu-confirm-content">
            <div class="acu-callout danger">
              ${acuSvgIcon('alert')}
              <span>${escapeCellHtml(message)}</span>
            </div>
            ${itemsHtml}
          </div>
          <div class="acu-modal-foot acu-confirm-buttons">
            <div class="acu-modal-foot-btns">
              <button type="button" class="acu-btn" id="acu-confirm-cancel">${escapeCellHtml(cancelText)}</button>
              <button type="button" class="acu-btn acu-btn-danger" id="acu-confirm-proceed">${escapeCellHtml(confirmText)}</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const $confirmOverlay = $(confirmationHtml);
    $('body').append($confirmOverlay);
    applyThemeState(core);
    attachModalScrollLock($confirmOverlay);

    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      removeWithEvents($confirmOverlay);
      resolve(result);
    };

    bindModalEscape($confirmOverlay, () => finish(false));

    let mouseDownOnBackdrop = false;
    $confirmOverlay
      .on('mousedown.acu', e => {
        mouseDownOnBackdrop = $(e.target).hasClass('acu-confirm-overlay');
      })
      .on('mouseup.acu', e => {
        if (mouseDownOnBackdrop && $(e.target).hasClass('acu-confirm-overlay')) {
          finish(false);
        }
        mouseDownOnBackdrop = false;
      });

    $confirmOverlay.find('.acu-confirm-close, #acu-confirm-cancel').on('click.acu', () => finish(false));
    $confirmOverlay.find('#acu-confirm-proceed').on('click.acu', () => finish(true));
  });
}

export function showCleanupConfirmation(cleanupSettings, core = getCore()) {
  const itemsToClean = [];
  if (cleanupSettings.clearSnapshots) itemsToClean.push(`页面数据快照（${getStorageItemSize(STORAGE_KEYS.LAST_SNAPSHOT)}）`);
  if (cleanupSettings.clearHistory) itemsToClean.push(`单元格历史记录（${getStorageItemSize(STORAGE_KEYS.CELL_HISTORY)}）`);
  if (cleanupSettings.clearScrollPositions) {
    itemsToClean.push(`表格滚动位置缓存（${getStorageItemSize(STORAGE_KEYS.INNER_SCROLL_POSITION)}）`);
  }
  if (cleanupSettings.clearPagination) itemsToClean.push(`表格分页页码记录（${getStorageItemSize(STORAGE_KEYS.PAGINATION)}）`);
  if (cleanupSettings.clearTabStatus) itemsToClean.push(`表格更新脉冲标记（${getStorageItemSize(STORAGE_KEYS.TAB_STATUS)}）`);
  if (itemsToClean.length === 0) {
    return Promise.resolve(false);
  }
  return showConfirmDialog({
    title: '确认清理操作',
    message: '重要：请先确认数据库模板已备份。清理操作将永久删除以下本地缓存数据：',
    items: itemsToClean,
    confirmText: '确定清理',
    cancelText: '取消',
    core,
  });
}
