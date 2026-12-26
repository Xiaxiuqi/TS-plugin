// ACU Visualizer 2.0 主题模块
// 宿主 #chat 底色自适应联动 + 独立日夜模式覆盖（仅作用于 .acu-plugin-scope） + 7 套重点色 + 两栏界面风格菜单。

import { getCore, getParentWindow } from '../core/bridge.js';
import { STORAGE_KEYS, THEMES } from '../core/constants.js';
import {
  bindOutsideClickClose,
  isSamePopupTrigger,
  positionPopupMenu,
  removeWithEvents,
  setPopupTrigger,
} from '../core/dom-cleanup.js';
import { state } from '../core/state.js';
import { getConfig, readJSON, saveConfig, writeJSON } from '../core/storage.js';

export const INDEPENDENT_DARK_THEME = Object.freeze({
  chatColor: 'rgba(30, 30, 30, 1)',
  panelColor: 'rgba(38, 38, 38, 1)',
  textColor: 'rgba(205, 205, 205, 1)',
  emColor: 'rgba(150, 150, 158, 1)',
  isDark: true,
});

export const INDEPENDENT_LIGHT_THEME = Object.freeze({
  chatColor: 'rgba(247, 243, 234, 1)',
  panelColor: 'rgba(242, 237, 226, 1)',
  textColor: 'rgba(59, 58, 55, 0.96)',
  emColor: 'rgba(140, 134, 124, 1)',
  isDark: false,
});

function getHostWindowAndDocument() {
  const hostWin = getParentWindow() || window;
  const hostDoc = hostWin.document || document;
  return { hostWin, hostDoc };
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(132, 121, 184, ${alpha})`;
}

export function parseCssColor(colorStr) {
  if (!colorStr || typeof colorStr !== 'string') return null;
  const s = colorStr.trim();
  const rgbMatch = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/i);
  if (rgbMatch) {
    return {
      r: Math.round(Number(rgbMatch[1])),
      g: Math.round(Number(rgbMatch[2])),
      b: Math.round(Number(rgbMatch[3])),
      a: rgbMatch[4] !== undefined ? Number(rgbMatch[4]) : 1,
    };
  }
  if (s.startsWith('#')) {
    const h = s.slice(1);
    if (h.length === 3) {
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
        a: 1,
      };
    }
    if (h.length >= 6) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: 1,
      };
    }
  }
  return null;
}

export function isDarkCssColor(colorStr) {
  const c = parseCssColor(colorStr);
  if (!c) return false;
  const bgFallback = 30;
  const r = c.r * c.a + bgFallback * (1 - c.a);
  const g = c.g * c.a + bgFallback * (1 - c.a);
  const b = c.b * c.a + bgFallback * (1 - c.a);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function readResolvedHostTheme() {
  const { hostWin, hostDoc } = getHostWindowAndDocument();
  const rootStyle = hostWin.getComputedStyle(hostDoc.documentElement);
  const bubbleMesEl =
    hostDoc.querySelector('body.bubblechat #chat > .mes') ||
    hostDoc.querySelector('body.bubblechat .mes') ||
    hostDoc.querySelector('#chat > .mes');
  const mesBgComputed = bubbleMesEl ? hostWin.getComputedStyle(bubbleMesEl).backgroundColor : '';
  const mesParsed = parseCssColor(mesBgComputed);
  const hasVisibleMesBg = Boolean(mesParsed && mesParsed.a > 0.05);

  const chatEl = hostDoc.getElementById('chat');
  const chatBgComputed = chatEl ? hostWin.getComputedStyle(chatEl).backgroundColor : '';

  const smartChat = rootStyle.getPropertyValue('--SmartThemeChatTintColor').trim();
  const smartBlur = rootStyle.getPropertyValue('--SmartThemeBlurTintColor').trim();
  const smartText = rootStyle.getPropertyValue('--SmartThemeBodyColor').trim();
  const smartEm = rootStyle.getPropertyValue('--SmartThemeEmColor').trim();

  const chatParsed = parseCssColor(smartChat) || parseCssColor(chatBgComputed);
  const resolvedChatColor = hasVisibleMesBg
    ? mesBgComputed
    : chatParsed && chatParsed.a > 0.05
      ? smartChat || chatBgComputed
      : chatBgComputed || '#f7f3ea';

  const blurParsed = parseCssColor(smartBlur);
  const resolvedPanelColor =
    !hasVisibleMesBg && blurParsed && blurParsed.a >= 0.45
      ? smartBlur
      : 'color-mix(in srgb, var(--acu-chat-bg) 94%, var(--acu-text) 6%)';

  const isDarkHost = isDarkCssColor(resolvedChatColor);
  return {
    chatColor: resolvedChatColor,
    panelColor: resolvedPanelColor,
    textColor: smartText || (isDarkHost ? '#cdcdcd' : 'rgba(59, 58, 55, 0.96)'),
    emColor: smartEm || 'color-mix(in srgb, var(--acu-text) 62%, transparent)',
    isDarkHost,
  };
}

function normalizeModeOverride(rawValue) {
  if (rawValue === 'night' || rawValue === true) return 'night';
  if (rawValue === 'day') return 'day';
  return null;
}

export function getNightModeOverride() {
  const saved = readJSON(STORAGE_KEYS.NIGHT_MODE, null);
  const normalized = normalizeModeOverride(saved);
  state.theme.modeOverride = normalized;
  return normalized;
}

export function getNightModeState() {
  return getPluginEffectiveTheme().isDark;
}

export function saveNightModeState(modeOrEnabled) {
  const normalized = normalizeModeOverride(modeOrEnabled);
  state.theme.modeOverride = normalized;
  writeJSON(STORAGE_KEYS.NIGHT_MODE, normalized);
}

export function getPluginEffectiveTheme() {
  const host = readResolvedHostTheme();
  const modeOverride = getNightModeOverride();
  if (modeOverride === 'night') {
    return { ...INDEPENDENT_DARK_THEME, host, isOverride: true, modeOverride };
  }
  if (modeOverride === 'day') {
    return { ...INDEPENDENT_LIGHT_THEME, host, isOverride: true, modeOverride };
  }
  return {
    chatColor: host.chatColor,
    panelColor: host.panelColor,
    textColor: host.textColor,
    emColor: host.emColor,
    isDark: host.isDarkHost,
    host,
    isOverride: false,
    modeOverride: null,
  };
}

function collectPluginScopes(core = getCore()) {
  const { $ } = core;
  const scopes = new Set();
  if ($) {
    $('.acu-plugin-scope').each(function () {
      scopes.add(this);
    });
  }
  const { hostDoc } = getHostWindowAndDocument();
  hostDoc.querySelectorAll('.acu-plugin-scope').forEach(el => scopes.add(el));
  if (document !== hostDoc) {
    document.querySelectorAll('.acu-plugin-scope').forEach(el => scopes.add(el));
  }
  return Array.from(scopes);
}

export function syncPluginScopesTheme(core = getCore()) {
  const effective = getPluginEffectiveTheme();
  const scopes = collectPluginScopes(core);
  const { modeOverride, isDark } = effective;

  scopes.forEach(scope => {
    scope.classList.toggle('acu-night-override', modeOverride === 'night');
    scope.classList.toggle('acu-day-override', modeOverride === 'day');
    scope.classList.toggle('night-mode', isDark);
    scope.style.setProperty('--acu-chat-bg', effective.chatColor);
    scope.style.setProperty('--acu-panel-bg', effective.panelColor);
    scope.style.setProperty('--acu-text', effective.textColor);
    scope.style.setProperty('--acu-muted', effective.emColor);
    scope.style.setProperty('--acu-green-soft', isDark ? 'rgba(52, 199, 89, 0.16)' : 'rgba(46, 160, 78, 0.14)');
    scope.style.setProperty('--acu-red-soft', isDark ? 'rgba(255, 69, 58, 0.16)' : 'rgba(255, 59, 48, 0.10)');
  });

  const { $ } = core;
  if ($) {
    const modeTitle =
      modeOverride === 'night'
        ? '当前：独立夜间模式（点击恢复跟随 #chat）'
        : modeOverride === 'day'
          ? '当前：独立日间模式（点击恢复跟随 #chat）'
          : `当前：跟随 #chat（${isDark ? '深色' : '浅色'}），点击切换独立昼夜`;
    $('.acu-mode-toggle').attr('title', modeTitle);
  }

  return effective;
}

export function getThemeById(themeId) {
  return THEMES.find(theme => theme.id === themeId) || THEMES.find(theme => theme.id === 'dark') || THEMES[0];
}

export function applyLayoutStyle(layoutStyle, core = getCore()) {
  const { $ } = core;
  const resolved = layoutStyle === 'framed' ? 'framed' : 'borderless';
  const $container = $('.acu-table-container');
  if ($container.length) {
    $container.removeClass('acu-layout-borderless acu-layout-framed');
    $container.addClass(`acu-layout-${resolved}`);
  }
}

export function applyThemeStyles(themeId, core = getCore(), layoutStyle = null) {
  const effective = syncPluginScopesTheme(core);
  const preset = getThemeById(themeId);
  const { isDark } = effective;

  const accent = isDark ? preset.accentNight : preset.accent;
  const accentInk = isDark ? preset.inkNight : preset.inkDay;
  const onAccent = isDark ? preset.onNight : preset.onDay;
  const softBase = preset.id === 'minimal-black' && isDark ? '#ffffff' : accentInk;
  const sliderFill = preset.id === 'minimal-black' && isDark ? accentInk : accent;
  const borderInner = isDark ? preset.borderInnerNight || 'transparent' : 'transparent';

  const scopes = collectPluginScopes(core);
  scopes.forEach(scope => {
    scope.style.setProperty('--acu-accent', accent);
    scope.style.setProperty('--acu-accent-ink', accentInk);
    scope.style.setProperty('--acu-slider-fill', sliderFill);
    scope.style.setProperty('--acu-on-accent', onAccent);
    scope.style.setProperty('--acu-accent-border-inner', borderInner);
    scope.style.setProperty('--acu-accent-soft', hexToRgba(softBase, isDark ? 0.16 : 0.15));
    scope.style.setProperty('--acu-accent-border', hexToRgba(softBase, isDark ? 0.38 : 0.36));
    // 兼容尚未迁移的弹窗模块变量引用
    scope.style.setProperty('--acu-primary', accentInk);
    scope.style.setProperty('--acu-highlight', accent);
  });

  const { $ } = core;
  const $container = $('.acu-table-container');
  if ($container.length) {
    THEMES.forEach(t => $container.removeClass(`acu-theme-${t.id}`));
    $container.addClass(`acu-theme-${preset.id}`);
  }

  if (layoutStyle) {
    applyLayoutStyle(layoutStyle, core);
  }
}

export function applyThemeState(core = getCore()) {
  const config = getConfig();
  applyThemeStyles(config.theme, core, config.layoutStyle);
}

export function toggleNightMode(core = getCore()) {
  const host = readResolvedHostTheme();
  const currentOverride = getNightModeOverride();
  const nextOverride = currentOverride !== null ? null : host.isDarkHost ? 'day' : 'night';
  saveNightModeState(nextOverride);
  applyThemeState(core);
  refreshOpenThemeMenuSwatches(core);
}

export function observeHostThemeChanges(onThemeChange, schedulerRegistry) {
  const { hostWin, hostDoc } = getHostWindowAndDocument();
  if (typeof hostWin.MutationObserver !== 'function') return null;

  let scheduled = false;
  const triggerSync = () => {
    if (scheduled) return;
    scheduled = true;
    const run = () => {
      scheduled = false;
      onThemeChange?.();
    };
    if (typeof hostWin.requestAnimationFrame === 'function') {
      hostWin.requestAnimationFrame(run);
    } else {
      setTimeout(run, 16);
    }
  };

  const observer = new hostWin.MutationObserver(triggerSync);
  observer.observe(hostDoc.documentElement, {
    attributes: true,
    attributeFilter: ['style', 'class'],
  });
  const chatEl = hostDoc.getElementById('chat');
  if (chatEl) {
    observer.observe(chatEl, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
  }

  schedulerRegistry?.addObserver?.(observer);
  return observer;
}

export function getTableExpandedState() {
  return readJSON(STORAGE_KEYS.TABLE_EXPANDED, false);
}

export function saveTableExpandedState(expanded) {
  writeJSON(STORAGE_KEYS.TABLE_EXPANDED, expanded);
}

export function getInnerScrollPositionState() {
  return readJSON(STORAGE_KEYS.INNER_SCROLL_POSITION, 0);
}

export function saveInnerScrollPositionState(position) {
  writeJSON(STORAGE_KEYS.INNER_SCROLL_POSITION, position);
}

function renderDiagonalSwatchSvg(baseColor, accentColor, ringColor) {
  return `
    <svg class="acu-theme-swatch-svg" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="${baseColor}" stroke="${ringColor}" stroke-width="0.9"></circle>
      <path d="M 19.42 4.58 A 10.5 10.5 0 0 1 4.58 19.42 Z" fill="${accentColor}"></path>
    </svg>
  `;
}

function buildThemeMenuInnerHTML(config) {
  const { chatColor, isDark } = getPluginEffectiveTheme();
  const ringColor = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(59,58,55,0.18)';
  const currentLayout = config.layoutStyle === 'framed' ? 'framed' : 'borderless';

  return `
    <div class="acu-theme-pop-label">界面风格</div>
    <div class="acu-layout-two-col">
      <button type="button" class="acu-layout-opt-btn ${currentLayout === 'borderless' ? 'active' : ''}" data-action="layout" data-layout="borderless">通透无框</button>
      <button type="button" class="acu-layout-opt-btn ${currentLayout === 'framed' ? 'active' : ''}" data-action="layout" data-layout="framed">窄边双层</button>
    </div>
    <div class="acu-theme-pop-divider"></div>
    <div class="acu-theme-pop-label">主题</div>
    <div class="acu-theme-list">
      ${THEMES.map(theme => {
        const dotAccent = theme.swatch || (isDark ? theme.accentNight : theme.accent);
        const isActive = config.theme === theme.id;
        return `
          <button type="button" class="acu-theme-row-btn ${isActive ? 'active' : ''}" data-action="theme" data-theme="${theme.id}">
            ${renderDiagonalSwatchSvg(chatColor, dotAccent, ringColor)}
            <span>${theme.name}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function refreshOpenThemeMenuSwatches(core = getCore()) {
  const { $ } = core;
  const $menu = $('.acu-theme-menu');
  if (!$menu.length) return;
  const config = getConfig();
  $menu.html(buildThemeMenuInnerHTML(config));
}

export function showThemeMenu(event, deps = {}) {
  event?.stopPropagation?.();
  event?.preventDefault?.();

  const core = deps.core || getCore();
  const { $ } = core;
  const triggerEl = event?.currentTarget || event?.target || null;

  const $existingThemeMenu = $('.acu-theme-menu');
  const wasSameTrigger = $existingThemeMenu.length > 0 && isSamePopupTrigger($existingThemeMenu, triggerEl);

  $('.acu-theme-menu, .acu-cell-menu, .acu-order-menu, .acu-refresh-menu').each(function () {
    removeWithEvents($(this));
  });

  if (wasSameTrigger) {
    return;
  }

  const config = deps.getConfig ? deps.getConfig() : getConfig();
  const $menu = $(`<div class="acu-plugin-scope acu-theme-menu">${buildThemeMenuInnerHTML(config)}</div>`);
  $('body').append($menu);

  applyThemeState(core);
  setPopupTrigger($menu, triggerEl);
  positionPopupMenu($menu, triggerEl || event?.clientX || 0, event?.clientY || 0, { minWidth: 248 });

  bindOutsideClickClose($menu, () => removeWithEvents($menu), deps.schedulerRegistry);

  $menu.on('click.acu', 'button[data-action]', function (clickEvent) {
    clickEvent.stopPropagation();
    const $btn = $(this);
    const action = $btn.data('action');

    if (action === 'layout') {
      const layoutStyle = $btn.data('layout');
      saveConfig({ layoutStyle });
      applyLayoutStyle(layoutStyle, core);
      $menu.find('.acu-layout-opt-btn').removeClass('active');
      $btn.addClass('active');
      deps.showNotification?.(`已切换为${layoutStyle === 'framed' ? '窄边双层' : '通透无框'}风格`, 'info');
    } else if (action === 'theme') {
      const theme = $btn.data('theme');
      saveConfig({ theme }, { applyThemeStyles: nextTheme => applyThemeStyles(nextTheme, core) });
      $menu.find('.acu-theme-row-btn').removeClass('active');
      $btn.addClass('active');
      deps.showNotification?.(`已切换到${getThemeById(theme).name}主题`, 'success');
    }
  });
}
