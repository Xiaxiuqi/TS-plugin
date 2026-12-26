// ACU Visualizer 测试版搜索模块
// 来源：public/acu_visualizer/acu_visualizer-test.js 中搜索栏状态、过滤、mark 高亮和事件绑定逻辑。
// 迁移原则：保留原 class、按钮图标切换、Enter 搜索、清空恢复和 mark class，不夹带优化。

import { getCore } from '../core/bridge.js';
import { acuSvgIcon } from '../core/constants.js';
import { state } from '../core/state.js';

export function getSearchTerm(searchState = state.search) {
  return searchState.currentSearchTerm || '';
}

export function filterRowDisplayIndices(
  tableData,
  tableName,
  { getOriginalRowIndex, searchTerm = getSearchTerm() } = {},
) {
  const filteredIndices = [];
  const totalRows = tableData?.rows?.length || 0;
  for (let i = 0; i < totalRows; i++) filteredIndices.push(i);

  if (!searchTerm) return filteredIndices;
  const term = searchTerm.toLowerCase();
  return filteredIndices.filter(displayIndex => {
    const originalIndex =
      typeof getOriginalRowIndex === 'function' ? getOriginalRowIndex(tableName, displayIndex) : displayIndex;
    const row = tableData.rows[originalIndex];
    return row.some((cell, idx) => {
      if (idx === 0) return false;
      return String(cell || '')
        .toLowerCase()
        .includes(term);
    });
  });
}

export function escapeCellHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatCellHtml(value) {
  return escapeCellHtml(value).replace(/\n/g, '<br>');
}

export function highlightSearchMatches(content, searchTerm = getSearchTerm()) {
  let formattedContent = formatCellHtml(content);
  if (searchTerm && searchTerm.trim() !== '') {
    try {
      const term = escapeCellHtml(searchTerm.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(${term})`, 'gi');
      formattedContent = formattedContent
        .split(/(<br>)/gi)
        .map(part => {
          if (part.toLowerCase() === '<br>') return part;
          return part.replace(regex, '<mark class="acu-search-match-text">$1</mark>');
        })
        .join('');
    } catch (reErr) {
      console.warn('[ACU] 高亮正则生成失败:', reErr);
    }
  }
  return formattedContent;
}

export function generateSearchToolbarHTML({
  isSearchVisible = state.flags.isSearchVisible,
  currentSearchTerm = getSearchTerm(),
} = {}) {
  const escapedSearchTerm = escapeCellHtml(currentSearchTerm);
  return `
    <div class="acu-search-toolbar ${isSearchVisible ? 'is-open' : ''}">
      <div class="acu-search-input-box ${isSearchVisible ? 'is-open' : ''}">
        <input type="text" class="acu-search-field-input" placeholder="搜索..." value="${escapedSearchTerm}" />
        <button type="button" class="acu-search-clear-btn ${currentSearchTerm ? '' : 'is-hidden'}" title="清空搜索">${acuSvgIcon('close')}</button>
        <button type="button" class="acu-search-execute-btn" title="点击搜索">${acuSvgIcon('search')}</button>
      </div>
      <button type="button" class="acu-search-toggle-trigger" title="${isSearchVisible ? '取消并收起' : '展开搜索'}">
        ${acuSvgIcon(isSearchVisible ? 'close' : 'search')}
        ${isSearchVisible ? '' : '<span class="acu-search-trigger-label">搜索...</span>'}
      </button>
    </div>`;
}

export function bindSearchEvents(
  $section,
  { updateTableContentOnly, core = getCore(), flags = state.flags, searchState = state.search } = {},
) {
  const { $ } = core;
  const $toolbar = $section.find('.acu-search-toolbar');
  const $searchInput = $section.find('.acu-search-field-input');
  const $searchBox = $section.find('.acu-search-input-box');
  const $toggleBtn = $section.find('.acu-search-toggle-trigger');
  const $clearBtn = $section.find('.acu-search-clear-btn');
  const $execBtn = $section.find('.acu-search-execute-btn');

  $toggleBtn.off('click.acu').on('click.acu', function () {
    flags.isSearchVisible = !flags.isSearchVisible;
    const $btn = $(this);
    if (flags.isSearchVisible) {
      $toolbar.addClass('is-open');
      $searchBox.addClass('is-open');
      $btn.html(acuSvgIcon('close')).attr('title', '取消并收起');
      $searchInput.focus();
    } else {
      $toolbar.removeClass('is-open');
      $searchBox.removeClass('is-open');
      $btn.html(`${acuSvgIcon('search')}<span class="acu-search-trigger-label">搜索...</span>`).attr('title', '展开搜索');
      if (searchState.currentSearchTerm) {
        searchState.currentSearchTerm = '';
        $searchInput.val('');
        $clearBtn.addClass('is-hidden');
        updateTableContentOnly?.();
      }
    }
  });

  $execBtn.off('click.acu').on('click.acu', function () {
    searchState.currentSearchTerm = $searchInput.val().trim();
    updateTableContentOnly?.();
  });

  $searchInput.off('keydown.acu').on('keydown.acu', function (e) {
    if (e.key === 'Enter') {
      searchState.currentSearchTerm = $(this).val().trim();
      updateTableContentOnly?.();
    }
  });

  $clearBtn.off('click.acu').on('click.acu', function () {
    $searchInput.val('');
    searchState.currentSearchTerm = '';
    $(this).addClass('is-hidden');
    updateTableContentOnly?.();
  });

  $searchInput.off('input.acu').on('input.acu', function () {
    $clearBtn.toggleClass('is-hidden', !$(this).val());
  });
}
