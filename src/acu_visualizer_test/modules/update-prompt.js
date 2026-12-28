// ACU Visualizer 1.x -> 2.0 正式版更新提醒弹窗模块

import { getCore, getParentWindow, getSillyTavern } from '../core/bridge.js';
import { STORAGE_KEYS } from '../core/constants.js';
import { removeWithEvents } from '../core/dom-cleanup.js';

const NEW_IMPORT = "import 'https://ts-plugin.pages.dev/acu_visualizer_2.0/index.js'";
const DISCORD_URL = 'https://discord.com/channels/1134557553011998840/1486958957691015178';
const NEW_SCRIPT_NAME = '兼容性可视化表格2.0';
const SCRIPT_SCOPES = ['global', 'preset', 'character'];

let hasClosedInThisSession = false;

function isPromptDismissed() {
  try {
    return localStorage.getItem(STORAGE_KEYS.V2_UPDATE_DISMISSED) === 'true';
  } catch (e) {
    return false;
  }
}

function setPromptDismissed(dismissed) {
  try {
    if (dismissed) {
      localStorage.setItem(STORAGE_KEYS.V2_UPDATE_DISMISSED, 'true');
    } else {
      localStorage.removeItem(STORAGE_KEYS.V2_UPDATE_DISMISSED);
    }
  } catch (e) {
    console.warn('[ACU] 保存更新弹窗偏好失败:', e);
  }
}

function getScriptHelperApi() {
  const hostWin = getParentWindow();
  const readFn = name => {
    if (typeof globalThis[name] === 'function') return globalThis[name];
    if (typeof window[name] === 'function') return window[name];
    if (hostWin && typeof hostWin[name] === 'function') return hostWin[name];
    if (window.TavernHelper && typeof window.TavernHelper[name] === 'function') return window.TavernHelper[name];
    if (hostWin?.TavernHelper && typeof hostWin.TavernHelper[name] === 'function') {
      return hostWin.TavernHelper[name];
    }
    return null;
  };
  return {
    getScriptId: readFn('getScriptId'),
    getScriptTrees: readFn('getScriptTrees'),
    updateScriptTreesWith: readFn('updateScriptTreesWith'),
  };
}

function findScriptInTrees(trees, predicate) {
  if (!Array.isArray(trees)) return null;
  for (const node of trees) {
    if (!node || typeof node !== 'object') continue;
    if (node.type === 'script' && predicate(node)) {
      return node;
    }
    if (node.type === 'folder' && Array.isArray(node.scripts)) {
      const hit = findScriptInTrees(node.scripts, predicate);
      if (hit) return hit;
    }
  }
  return null;
}

function mapScriptsInTrees(trees, mapper) {
  if (!Array.isArray(trees)) return [];
  return trees.map(node => {
    if (!node || typeof node !== 'object') return node;
    if (node.type === 'script') {
      return mapper(node);
    }
    if (node.type === 'folder' && Array.isArray(node.scripts)) {
      return {
        ...node,
        scripts: mapScriptsInTrees(node.scripts, mapper),
      };
    }
    return node;
  });
}

function locateCurrentScript(api) {
  if (!api.getScriptId || !api.getScriptTrees) return null;
  let currentId = '';
  try {
    currentId = String(api.getScriptId() || '').trim();
  } catch (e) {
    currentId = '';
  }
  if (!currentId) return null;

  for (const scope of SCRIPT_SCOPES) {
    try {
      const trees = api.getScriptTrees({ type: scope });
      const found = findScriptInTrees(trees, script => script.id === currentId);
      if (found) {
        return { scope, scriptId: currentId, script: found };
      }
    } catch (e) {
      // 某些作用域（如未打开角色卡/预设）可能不可用，跳过继续查找
    }
  }
  return null;
}

function buildUpdatedInfo(originalInfo, { oldContentToBackup = '' } = {}) {
  let info = typeof originalInfo === 'string' ? originalInfo.trim() : '';
  const trimmedOld = String(oldContentToBackup || '').trim();
  if (trimmedOld && !info.includes('【旧版：')) {
    const backupLine = `【旧版：${trimmedOld}】`;
    info = info ? `${info}\n${backupLine}` : backupLine;
  }
  const discordLine = `Discord主贴：${DISCORD_URL}`;
  if (!info.includes(DISCORD_URL)) {
    info = info ? `${info}\n${discordLine}` : discordLine;
  }
  return info;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function closeUpdateModal($container) {
  const $overlay = $container.find('.acu-v2-update-overlay');
  if ($overlay.length) {
    removeWithEvents($overlay);
  }
  $container.removeClass('acu-has-update-modal');
}

export function maybeShowV2UpdatePrompt(deps = {}) {
  if (hasClosedInThisSession || isPromptDismissed()) return;

  const { $ } = deps.core || getCore();
  if (!$) return;

  const $container = $('.acu-table-container').first();
  if ($container.length === 0) return;
  if ($container.find('.acu-v2-update-overlay').length > 0) return;

  $container.addClass('acu-has-update-modal');

  const modalHtml = `
    <div class="acu-v2-update-overlay" role="dialog" aria-modal="true" aria-labelledby="acu-v2-update-title">
      <div class="acu-v2-update-card">
        <div class="acu-v2-update-header">
          <div class="acu-v2-update-title-wrap">
            <span class="acu-v2-update-badge">2.0 正式版</span>
            <h3 class="acu-v2-update-title" id="acu-v2-update-title">发现新版本 · 兼容性可视化表格 2.0</h3>
          </div>
          <button type="button" class="acu-v2-update-close" data-action="close" title="关闭" aria-label="关闭">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="acu-v2-update-body">
          <p class="acu-v2-update-desc">兼容性可视化表格2.0正式版已发布，带来全新界面UI、兼容酒馆主题多配色、卡片视图与交互优化。请选择升级方式：</p>

          <div class="acu-v2-update-options">
            <div class="acu-v2-option-item">
              <button type="button" class="acu-v2-btn acu-v2-btn-primary" data-action="replace">
                直接替换当前版本
              </button>
              <p class="acu-v2-option-note">将旧版内容备份至「作者备注」（【旧版：原脚本内容】），替换脚本为 2.0 正式版并自动刷新页面。随时可以使用作者备注中的旧版地址替换回新版以退回当前版本（或前往discord主贴查看标注信息）</p>
            </div>

            <div class="acu-v2-option-item">
              <button type="button" class="acu-v2-btn acu-v2-btn-secondary" data-action="add-new">
                保留旧版，新增 2.0 脚本
              </button>
              <p class="acu-v2-option-note">在酒馆助手新增「兼容性可视化表格2.0」（默认未启用），保留当前脚本不变。</p>
            </div>
          </div>

          <div class="acu-v2-update-status" style="display: none;"></div>
        </div>

        <div class="acu-v2-update-footer">
          <label class="acu-v2-dismiss-label">
            <input type="checkbox" class="acu-v2-dismiss-checkbox" />
            <span>不再显示此更新提醒</span>
          </label>
          <button type="button" class="acu-v2-btn acu-v2-btn-ghost" data-action="skip">暂不升级</button>
        </div>
      </div>
    </div>
  `;

  $container.append(modalHtml);
  const $overlay = $container.find('.acu-v2-update-overlay');
  const $status = $overlay.find('.acu-v2-update-status');
  const $checkbox = $overlay.find('.acu-v2-dismiss-checkbox');

  const persistCheckboxIfNeeded = () => {
    if ($checkbox.is(':checked')) {
      setPromptDismissed(true);
    }
  };

  $checkbox.on('change.acuV2', function () {
    setPromptDismissed($(this).is(':checked'));
  });

  $overlay.on('click.acuV2', '[data-action="close"], [data-action="skip"]', e => {
    e.stopPropagation();
    hasClosedInThisSession = true;
    persistCheckboxIfNeeded();
    closeUpdateModal($container);
  });

  const setButtonsBusy = busy => {
    $overlay.find('.acu-v2-btn').prop('disabled', busy);
  };

  const showResultState = (messageHtml, { showConfirmClose = true } = {}) => {
    $overlay.find('.acu-v2-update-options').hide();
    $status.html(messageHtml).show();
    if (showConfirmClose) {
      $overlay.find('[data-action="skip"]').text('知道了').prop('disabled', false);
    }
  };

  // 1. 直接替换当前版本并自动刷新
  $overlay.on('click.acuV2', '[data-action="replace"]', async e => {
    e.stopPropagation();
    persistCheckboxIfNeeded();
    const api = getScriptHelperApi();
    const located = locateCurrentScript(api);

    if (!api.updateScriptTreesWith || !located) {
      showResultState(`
        <div class="acu-v2-result-box">
          <p><strong>未能自动定位当前脚本</strong>，请打开酒馆助手手动将脚本内容替换为：</p>
          <code class="acu-v2-code">${escapeHtml(NEW_IMPORT)}</code>
          <p class="acu-v2-result-sub">Discord 主贴：<a href="${escapeHtml(DISCORD_URL)}" target="_blank" rel="noopener noreferrer">${escapeHtml(DISCORD_URL)}</a></p>
        </div>
      `);
      return;
    }

    setButtonsBusy(true);
    $status.html('<p class="acu-v2-result-sub">正在备份旧版地址并写入 2.0 正式版...</p>').show();

    const hostWin = getParentWindow();
    const topWin = hostWin.top || hostWin;
    const reloadTopWindow = topWin.Function.prototype.bind.call(topWin.location.reload, topWin.location);

    const isUpdatedInTrees = () => {
      try {
        const trees = api.getScriptTrees({ type: located.scope });
        const current = findScriptInTrees(trees, script => script.id === located.scriptId);
        return Boolean(current && typeof current.content === 'string' && current.content.trim() === NEW_IMPORT);
      } catch (err) {
        return false;
      }
    };

    try {
      await Promise.resolve(
        api.updateScriptTreesWith(
          trees =>
            mapScriptsInTrees(trees, script => {
              if (script.id !== located.scriptId) return script;
              const oldContent = typeof script.content === 'string' ? script.content.trim() : '';
              return {
                ...script,
                content: NEW_IMPORT,
                info: buildUpdatedInfo(script.info, { oldContentToBackup: oldContent }),
              };
            }),
          { type: located.scope },
        ),
      );

      // 轮询校验确实已写入新版内容，未确认前绝不刷新
      let verified = isUpdatedInTrees();
      if (!verified) {
        const deadline = Date.now() + 5000;
        while (!verified && Date.now() < deadline) {
          await new Promise(resolve => setTimeout(resolve, 250));
          verified = isUpdatedInTrees();
        }
      }

      if (!verified) {
        setButtonsBusy(false);
        showResultState(`
          <div class="acu-v2-result-box">
            <p><strong>未检测到脚本内容成功替换为 2.0</strong>，已取消自动刷新。请手动将脚本内容替换为：</p>
            <code class="acu-v2-code">${escapeHtml(NEW_IMPORT)}</code>
            <p class="acu-v2-result-sub">Discord 主贴：<a href="${escapeHtml(DISCORD_URL)}" target="_blank" rel="noopener noreferrer">${escapeHtml(DISCORD_URL)}</a></p>
          </div>
        `);
        return;
      }

      // 确认已替换为新版后，尝试立即刷盘酒馆设置再延时刷新
      try {
        const stCtx = getSillyTavern()?.getContext?.();
        if (typeof stCtx?.saveSettingsDebounced?.flush === 'function') {
          await Promise.resolve(stCtx.saveSettingsDebounced.flush());
        } else if (typeof stCtx?.saveSettings === 'function') {
          await Promise.resolve(stCtx.saveSettings());
        }
      } catch (saveErr) {
        console.warn('[ACU] flush saveSettings 跳过:', saveErr);
      }

      $status.html('<p class="acu-v2-result-sub">已确认替换为 2.0 正式版，正在保存并刷新页面...</p>').show();
      topWin.setTimeout(reloadTopWindow, 1500);
    } catch (error) {
      console.error('[ACU] 替换脚本失败:', error);
      setButtonsBusy(false);
      showResultState(`
        <div class="acu-v2-result-box">
          <p><strong>自动替换失败</strong>，请手动将脚本内容替换为：</p>
          <code class="acu-v2-code">${escapeHtml(NEW_IMPORT)}</code>
          <p class="acu-v2-result-sub">旧版备份参考：<code>${escapeHtml(located.script.content || '')}</code></p>
        </div>
      `);
    }
  });

  // 2. 保留旧版，新增 2.0 脚本
  $overlay.on('click.acuV2', '[data-action="add-new"]', async e => {
    e.stopPropagation();
    persistCheckboxIfNeeded();
    const api = getScriptHelperApi();
    const located = locateCurrentScript(api);
    const targetScope = located?.scope || 'global';

    if (!api.updateScriptTreesWith) {
      showResultState(`
        <div class="acu-v2-result-box">
          <p><strong>当前环境不支持自动写入脚本树</strong>，请手动在酒馆助手新增脚本「${NEW_SCRIPT_NAME}」，内容填写：</p>
          <code class="acu-v2-code">${escapeHtml(NEW_IMPORT)}</code>
        </div>
      `);
      return;
    }

    setButtonsBusy(true);
    try {
      let alreadyExisted = false;
      await Promise.resolve(
        api.updateScriptTreesWith(
          trees => {
            const list = Array.isArray(trees) ? trees : [];
            const updated = located
              ? mapScriptsInTrees(list, script => {
                  if (script.id !== located.scriptId) return script;
                  return {
                    ...script,
                    info: buildUpdatedInfo(script.info),
                  };
                })
              : list;

            const existing = findScriptInTrees(updated, script => script.name === NEW_SCRIPT_NAME);
            if (existing) {
              alreadyExisted = true;
              return updated;
            }

            const newId =
              typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                ? crypto.randomUUID()
                : `acu-v2-${Date.now()}`;

            return [
              ...updated,
              {
                type: 'script',
                enabled: false,
                name: NEW_SCRIPT_NAME,
                id: newId,
                content: NEW_IMPORT,
                info: `Discord主贴：${DISCORD_URL}`,
                button: { enabled: false, buttons: [] },
                data: {},
              },
            ];
          },
          { type: targetScope },
        ),
      );

      showResultState(`
        <div class="acu-v2-result-box">
          <p>${
            alreadyExisted
              ? `酒馆助手中已存在脚本「<strong>${NEW_SCRIPT_NAME}</strong>」（已保留当前旧版并在作者备注补充 Discord 主贴地址）。`
              : `已在酒馆助手新增脚本「<strong>${NEW_SCRIPT_NAME}</strong>」（默认未启用）。`
          }</p>
          <p class="acu-v2-result-sub">请前往酒馆助手关闭当前旧版脚本、开启「${NEW_SCRIPT_NAME}」后刷新页面即可体验。</p>
          <p class="acu-v2-result-sub">Discord 主贴：<a href="${escapeHtml(DISCORD_URL)}" target="_blank" rel="noopener noreferrer">${escapeHtml(DISCORD_URL)}</a></p>
        </div>
      `);
    } catch (error) {
      console.error('[ACU] 新增 2.0 脚本失败:', error);
      setButtonsBusy(false);
      showResultState(`
        <div class="acu-v2-result-box">
          <p><strong>自动新增脚本失败</strong>，请手动在酒馆助手新增脚本「${NEW_SCRIPT_NAME}」，内容填写：</p>
          <code class="acu-v2-code">${escapeHtml(NEW_IMPORT)}</code>
        </div>
      `);
    }
  });
}
