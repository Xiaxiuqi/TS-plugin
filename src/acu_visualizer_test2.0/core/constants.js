// ACU Visualizer 2.0 常量模块
// 定义 SCRIPT_ID、STORAGE_KEYS、DEFAULT_CONFIG、7 套主题重点色、旧主题映射与全量单色线性 SVG 图标。

export const SCRIPT_ID = 'acu_visualizer_v8_96';

export const STORAGE_KEYS = Object.freeze({
  TABLE_ORDER: 'acu_table_order',
  TABLE_EXPANDED: 'acu_table_expanded',
  NIGHT_MODE: 'acu_night_mode',
  ACTIVE_TAB: 'acu_active_tab',
  INNER_SCROLL_POSITION: 'acu_table_inner_scroll_position_v2',
  UI_CONFIG: 'acu_ui_config_v8_1',
  LAST_SNAPSHOT: 'acu_data_snapshot_v8_5',
  PAGINATION: 'acu_pagination_state_v2',
  TAB_STATUS: 'acu_tab_status_v8_1',
  CELL_HISTORY: 'acu_cell_history_v8_8',
  CLEANUP_SETTINGS: 'acu_cleanup_settings_v8_9',
});

export const STORAGE_SIZE_LIMIT_MB = 4;

export const LAYOUT_STYLES = Object.freeze(['borderless', 'framed']);

export const DEFAULT_CONFIG = Object.freeze({
  theme: 'dark',
  layoutStyle: 'borderless',
  highlightNew: true,
  autoCleanup: true,
  maxHistoryItems: 30,
  keepSnapshots: false,
  horizontalTables: [],
  columnHeaderFontSize: 12,
  tabFontSize: 12,
  tableDataFontSize: 12,
});

export const DEFAULT_CLEANUP_SETTINGS = Object.freeze({
  clearSnapshots: true,
  clearHistory: true,
  clearScrollPositions: true,
  clearPagination: true,
  clearTabStatus: false,
  keepNightMode: true,
  keepThemeSettings: true,
  keepTableOrder: true,
});

export const DEFAULT_TAB_STATUS = Object.freeze({
  hasNewUpdates: false,
  userHasSeen: false,
  lastViewedHash: '',
  currentUpdateHash: '',
});

export const THEMES = Object.freeze([
  Object.freeze({
    id: 'retro',
    name: '复古羊皮',
    swatch: '#8c6e54',
    accent: '#8c6e54',
    inkDay: '#8c6e54',
    onDay: '#ffffff',
    accentNight: '#b48a5c',
    inkNight: '#c89e70',
    onNight: '#ffffff',
  }),
  Object.freeze({
    id: 'dark',
    name: '极夜深空',
    swatch: '#8479b8',
    accent: '#8479b8',
    inkDay: '#7468aa',
    onDay: '#ffffff',
    accentNight: '#958ac5',
    inkNight: '#aca2da',
    onNight: '#ffffff',
  }),
  Object.freeze({
    id: 'minimal-black',
    name: '极简玄黑',
    swatch: '#111111',
    accent: '#111111',
    inkDay: '#111111',
    onDay: '#f3f2ef',
    accentNight: '#121213',
    inkNight: '#cfcfd4',
    onNight: '#cdcdcd',
    borderInnerNight: 'rgba(255, 255, 255, 0.16)',
  }),
  Object.freeze({
    id: 'matcha-green',
    name: '奶油抹茶',
    swatch: '#7b9e63',
    accent: '#7b9e63',
    inkDay: '#63864b',
    onDay: '#ffffff',
    accentNight: '#8caf73',
    inkNight: '#9bc082',
    onNight: '#172212',
  }),
  Object.freeze({
    id: 'mint-cyan',
    name: '薄荷青岚',
    swatch: '#7edacb',
    accent: '#78d5c4',
    inkDay: '#1d8674',
    onDay: '#112924',
    accentNight: '#80dccb',
    inkNight: '#80dccb',
    onNight: '#112622',
  }),
  Object.freeze({
    id: 'sakura-pink',
    name: '浅樱粉雾',
    swatch: '#ffc4d6',
    accent: '#f7b8cc',
    inkDay: '#b4486d',
    onDay: '#381b25',
    accentNight: '#ffc4d6',
    inkNight: '#ffc4d6',
    onNight: '#2b161d',
  }),
  Object.freeze({
    id: 'nailong-yellow',
    name: '奶龙配色',
    swatch: '#e8bc40',
    accent: '#e8bc40',
    inkDay: '#a67b10',
    onDay: '#33280d',
    accentNight: '#ebc14b',
    inkNight: '#f0cb5c',
    onNight: '#281f09',
  }),
]);

export const LEGACY_THEME_MAP = Object.freeze({
  modern: 'mint-cyan',
  forest: 'matcha-green',
  ocean: 'dark',
});

export const SVG_ICONS = Object.freeze({
  check: '<path d="M20 6 9 17l-5-5"></path>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"></path><path d="M17 21v-8H7v8"></path><path d="M7 3v5h8"></path>',
  tabs: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M3 10h18M9 4v6M15 4v6"></path>',
  rows: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path>',
  close: '<path d="M18 6 6 18"></path><path d="M6 6l12 12"></path>',
  restore: '<path d="M9 14 4 9l5-5"></path><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"></path>',
  edit: '<path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path>',
  rowEdit: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M3 10h18M9 4v16"></path>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M12 7v5l3 2"></path>',
  plus: '<path d="M12 5v14"></path><path d="M5 12h14"></path>',
  trash:
    '<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 14H6L5 6"></path>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"></path><path d="M22 2 11 13"></path>',
  palette:
    '<path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8Z"></path><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"></circle><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"></circle><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"></circle><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"></circle>',
  cog: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"></path>',
  refresh: '<path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v6h6"></path>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>',
  sliders:
    '<line x1="4" x2="4" y1="21" y2="14"></line><line x1="4" x2="4" y1="10" y2="3"></line><line x1="12" x2="12" y1="21" y2="12"></line><line x1="12" x2="12" y1="8" y2="3"></line><line x1="20" x2="20" y1="21" y2="16"></line><line x1="20" x2="20" y1="12" y2="3"></line><line x1="1" x2="7" y1="14" y2="14"></line><line x1="9" x2="15" y1="8" y2="8"></line><line x1="17" x2="23" y1="16" y2="16"></line>',
  database:
    '<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"></path>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M3 9h18M9 21V9"></path>',
  alert:
    '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>',
  grip: '<circle cx="9" cy="6" r="1" fill="currentColor"></circle><circle cx="15" cy="6" r="1" fill="currentColor"></circle><circle cx="9" cy="12" r="1" fill="currentColor"></circle><circle cx="15" cy="12" r="1" fill="currentColor"></circle><circle cx="9" cy="18" r="1" fill="currentColor"></circle><circle cx="15" cy="18" r="1" fill="currentColor"></circle>',
  empty: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M3 10h18M9 10v10"></path>',
  search: '<circle cx="11" cy="11" r="7"></circle><path d="m21 21-4.3-4.3"></path>',
});

export const acuSvgIcon = (name, className = 'acu-svg-icon') =>
  `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${SVG_ICONS[name] || SVG_ICONS.check}</svg>`;

export const acuMenuIcon = name => `<span class="acu-menu-icon">${acuSvgIcon(name)}</span>`;

export const acuMenuItemContent = (iconName, label) =>
  `${acuMenuIcon(iconName)}<span class="acu-menu-label">${label}</span>`;

export const acuButtonIconLabel = (iconName, label) =>
  `<span class="acu-inline-svg-label">${acuSvgIcon(iconName)}<span>${label}</span></span>`;
