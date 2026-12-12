(() => {
  'use strict';

  const KEY = 'cryptLord.gameShell';
  const HOST_KEY = 'cryptLord.afterNativeHost';
  const EDITOR_KEY = 'cryptLord.nativeFloorEditorUi';
  const INPUT_KEY = 'cryptLord.inputAdapter';
  const MAP_KEY = 'cryptLord.worldMap';
  const STATE_STORE_KEY = 'cryptLord.stateStore';
  const VARIABLE_SETTLEMENT_API_KEY = 'cryptLord.variableSettlementApi';
  const VARIABLE_WORKBENCH_KEY = 'cryptLord.variableWorkbench';
  const AI_CONTEXT_CONFIG_UI_KEY = 'cryptLord.aiContextConfigUi';
  const EQUIPMENT_STATE_KEY = 'cryptLord.equipmentState';
  const CHARACTER_PANEL_STATE_KEY = 'cryptLord.characterPanelState';
  const MYSTERY_ANALYSIS_KEY = 'cryptLord.mysteryAnalysis';
  const SCROLL_CRAFTING_KEY = 'cryptLord.scrollCrafting';
  const SHAMAN_TERRITORY_KEY = 'cryptLord.shamanTerritory';
  const SHAMAN_PICTURE_KEY = 'cryptLord.shamanPicture';
  const IMAGINATION_KEY = 'cryptLord.audienceImagination';
  const GRAZING_KEY = 'cryptLord.grazingState';
  const READER_MYSTIC_KEY = 'cryptLord.readerMystic';
  const REENACTMENT_KEY = 'cryptLord.mysteryReenactment';
  const ARBITER_JURISDICTION_KEY = 'cryptLord.arbiterJurisdiction';
  const INVENTORY_STATE_KEY = 'cryptLord.inventoryState';
  const ABILITY_STATE_KEY = 'cryptLord.abilityState';
  const PERSONAL_BATTLE_STATE_KEY = 'cryptLord.personalBattleState';
  const TEAM_BATTLE_STATE_KEY = 'cryptLord.teamBattleState';
  const BATTLE_LIFE_SAVE_KEY = 'cryptLord.battleLifeSave';
  const GAME_AUDIO_KEY = 'cryptLord.gameAudio';
  const GAME_AUDIO_CONTROL_KEY = 'cryptLord.gameAudioControl';
  const NORMALIZER_KEY = 'cryptLord.responseNormalizer';
  const QUICK_SHORTCUTS_KEY = 'cryptLord.quickShortcuts';
  const ORGANIZATION_CONSOLE_KEY = 'cryptLord.organizationConsole';
  const DOMAIN_CONSOLE_KEY = 'cryptLord.domainConsole';
  const DLC_MANAGER_KEY = 'cryptLord.dlcManager';
  const WORLDBOOK_PROFILES_KEY = 'cryptLord.worldbookToggleProfilesUi';
  const DUAL_WORLDBOOK_KEY = 'cryptLord.dualWorldbookUi';
  const CUSTOM_CONTENT_KEY = 'cryptLord.customContentUi';
  const RANDOM_EVENTS_KEY = 'cryptLord.randomEventsUi';
  const EVENT_GENERATOR_KEY = 'cryptLord.eventGeneratorUi';
  const DETECTIVE_CASE_KEY = 'cryptLord.detectiveCaseUi';
  const QUICK_ROMANCE_KEY = 'cryptLord.quickRomanceUi';
  const LAUNCHER_POSITION_KEY = 'cryptLord.launcher.position.v1';
  const LAUNCHER_QR_MODE_KEY = 'cryptLord.launcher.qrMode.v1';
  // Launcher groups; every FEATURES id must appear exactly once.
  const FEATURE_GROUPS = Object.freeze([
    Object.freeze({ label: '角色', icon: 'user', ids: ['archive', 'abilities', 'inventory', 'relationships', 'npc-progression', 'attribute-recalculation', 'cashflow'] }),
    Object.freeze({ label: '剧情与记录', icon: 'book-open', ids: ['actions', 'current-clues', 'world-report', 'original-plot-guide', 'extracted'] }),
    Object.freeze({ label: '玩法', icon: 'dice-d20', ids: ['pathway-play', 'divination', 'detective', 'source-castle', 'theater', 'quick-romance'] }),
    Object.freeze({ label: '经营', icon: 'chess-rook', ids: ['industry', 'faction', 'domain'] }),
    Object.freeze({ label: '世界与生成', icon: 'earth-europe', ids: ['map', 'random-events', 'event-generator', 'custom-content', 'dlc'] }),
    Object.freeze({ label: '变量与系统', icon: 'sliders', ids: ['variables', 'variable-ai-config', 'collection-growth', 'worldbook', 'worldbook-profiles', 'dual-worldbook', 'command', 'settings'] }),
  ]);
  const FEATURE_ICONS = Object.freeze({
    archive: 'id-card', abilities: 'wand-magic-sparkles', inventory: 'box-archive', relationships: 'people-group',
    'npc-progression': 'user-plus', 'attribute-recalculation': 'calculator', cashflow: 'coins',
    actions: 'list-check', 'current-clues': 'magnifying-glass',
    'world-report': 'satellite-dish', 'original-plot-guide': 'book-bookmark', extracted: 'file-lines',
    'pathway-play': 'route', divination: 'eye',
    detective: 'user-secret', 'source-castle': 'chess-king', theater: 'masks-theater', 'quick-romance': 'heart',
    industry: 'industry', faction: 'flag', domain: 'chess-rook', map: 'map-location-dot', 'random-events': 'shuffle',
    'event-generator': 'feather-pointed', 'custom-content': 'pen-ruler', dlc: 'puzzle-piece',
    variables: 'sliders', 'variable-ai-config': 'eye-low-vision', 'collection-growth': 'chart-line', worldbook: 'book-atlas',
    'worldbook-profiles': 'toggle-on', 'dual-worldbook': 'clone', command: 'terminal', settings: 'gear',
  });
  // v2: the first launcher build persisted a hidden panel; reset to visible by default.
  const LEFT_HIDDEN_KEY = 'cryptLord.gameShell.leftHidden.v2';
  const DIVINATION_UI_KEY = 'cryptLord.divinationUi';
  const ORIGINAL_PLOT_GUIDE_KEY = 'cryptLord.originalPlotGuideUi';
  const JOURNEY_READER_KEY = 'cryptLord.journeyReaderUi';
  const CURRENT_CLUES_KEY = 'cryptLord.currentCluesUi';
  const SAVANT_MATERIAL_UI_KEY = 'cryptLord.materialProcessingUi';
  const SAVANT_ENHANCEMENT_UI_KEY = 'cryptLord.enhancementNativeUi';
  const SOURCE_CASTLE_UI_KEY = 'cryptLord.sourceCastleUi';
  const THEATER_CONSOLE_KEY = 'cryptLord.theaterConsole';
  const THEME_KEY = 'cryptLord.originalUi.theme';
  const POSITION_KEY = 'cryptLord.gameShell.position';
  const COMMAND_POSITION_KEY = 'cryptLord.commandPanel.layout.v1';
  const BATTLE_PANEL_KEY = 'cryptLord.gameShellBattlePanel';
  const PATHWAY_PANEL_KEY = 'cryptLord.gameShellPathwayPanel';
  const INVENTORY_PANEL_KEY = 'cryptLord.gameShellInventoryPanel';
  const PANEL_KEYS = Object.freeze([BATTLE_PANEL_KEY, PATHWAY_PANEL_KEY, INVENTORY_PANEL_KEY]);
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const afterNative = root.__stage1Modules?.[HOST_KEY];
  if (!afterNative) throw new Error(`[${KEY}] shared/after-native-host.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }
  const equipmentState = modules[EQUIPMENT_STATE_KEY];
  if (!equipmentState) throw new Error(`[${KEY}] core/equipment-state.js 尚未加载`);
  const EQUIPMENT_LISTS = equipmentState.lists;
  const inventoryState = modules[INVENTORY_STATE_KEY];
  if (!inventoryState) throw new Error(`[${KEY}] core/inventory-state.js 尚未加载`);
  const abilityState = modules[ABILITY_STATE_KEY];
  if (!abilityState) throw new Error(`[${KEY}] core/ability-state.js 尚未加载`);
  const battleFeatureLoaded = false;
  // 战斗功能组被关闭时用只读空实现，途径面板等仍可判断“当前不在战斗中”。
  const personalBattleState = modules[PERSONAL_BATTLE_STATE_KEY] || (!battleFeatureLoaded ? Object.freeze({ get: () => null }) : null);
  if (!personalBattleState) throw new Error(`[${KEY}] core/personal-battle-state.js 尚未加载`);
  const teamBattleState = modules[TEAM_BATTLE_STATE_KEY] || (!battleFeatureLoaded ? Object.freeze({ get: () => null }) : undefined);
  const characterPanelState = modules[CHARACTER_PANEL_STATE_KEY];
  if (!characterPanelState) throw new Error(`[${KEY}] core/character-panel-state.js 尚未加载`);

  const ATTRIBUTE_DEFINITIONS = Object.freeze([
    Object.freeze({ label: '活力', current: '当前活力', maximum: '活力' }),
    Object.freeze({ label: '灵性', current: '当前灵性', maximum: '灵性' }),
    Object.freeze({ label: '理智', current: '当前理智', maximum: '理智' }),
    Object.freeze({ label: '人性', current: '当前人性', maximum: '人性' }),
    Object.freeze({ label: '敏捷', current: '当前敏捷', maximum: '敏捷' }),
    Object.freeze({ label: '运气', current: '当前运气', maximum: '运气' }),
  ]);
  const FEATURES = Object.freeze([
    Object.freeze({ id: 'actions', label: '行动选项', keys: ['cryptLord.actions'] }),
    Object.freeze({ id: 'pathway-play', label: '途径玩法', keys: ['途径专属', '放牧', '秘偶', '分身'] }),
    Object.freeze({ id: 'detective', label: '事件真相', keys: ['案件', '破案', '侦探', '线索'] }),
    Object.freeze({ id: 'quick-romance', label: '快速色色（NSFW）', keys: [] }),
    Object.freeze({ id: 'current-clues', label: '当前线索', keys: [] }),
    Object.freeze({ id: 'world-report', label: '世界线同步报告', keys: [] }),
    Object.freeze({ id: 'cashflow', label: '钱包与稳定收支', keys: [] }),
    Object.freeze({ id: 'attribute-recalculation', label: '属性上限与重算', keys: [] }),
    Object.freeze({ id: 'npc-progression', label: 'NPC成长与初始化', keys: [] }),
    Object.freeze({ id: 'inventory', label: '物品栏', keys: ['物品栏', '物品', '背包'] }),
    Object.freeze({ id: 'relationships', label: '人物关系', keys: ['人物关系', 'npc_data', 'NPC数据'] }),
    Object.freeze({ id: 'abilities', label: '序列能力', keys: ['序列能力列表', '能力清单'] }),
    Object.freeze({ id: 'divination', label: '占卜系统', keys: ['占卜'] }),
    Object.freeze({ id: 'original-plot-guide', label: '原著剧情指引', keys: [] }),
    Object.freeze({ id: 'command', label: '指令中心', keys: ['指令', '命令'] }),
    Object.freeze({ id: 'source-castle', label: '源堡系统', keys: ['源堡', '源堡系统'] }),
    Object.freeze({ id: 'archive', label: '档案详情', keys: [] }),
    Object.freeze({ id: 'industry', label: '我的产业', keys: ['产业', '产业数据'] }),
    Object.freeze({ id: 'faction', label: '势力管理', keys: ['势力', '势力数据'] }),
    Object.freeze({ id: 'domain', label: '独立领地', keys: ['领地'] }),
    Object.freeze({ id: 'theater', label: '进入剧场', keys: ['剧场', '剧场点数'] }),
    Object.freeze({ id: 'custom-content', label: '自建内容', keys: ['自建内容', '自定义内容'] }),
    Object.freeze({ id: 'random-events', label: '随机事件', keys: [] }),
    Object.freeze({ id: 'event-generator', label: '事件词库生成', keys: [] }),
    Object.freeze({ id: 'map', label: '世界地图', keys: ['地图', 'map_data', '当前位置'] }),
    Object.freeze({ id: 'variables', label: '变量修改器', keys: [] }),
    Object.freeze({ id: 'variable-ai-config', label: '变量 AI 配置', keys: [] }),
    Object.freeze({ id: 'collection-growth', label: '变量增殖提醒', keys: [] }),
    Object.freeze({ id: 'dlc', label: 'DLC管理器', keys: ['DLC', 'dlc', '扩展内容'] }),
    Object.freeze({ id: 'worldbook-profiles', label: '世界书开关方案', keys: [] }),
    Object.freeze({ id: 'dual-worldbook', label: '双库世界书管理', keys: [] }),
    Object.freeze({ id: 'worldbook', label: '世界书', keys: [], hostButton: '#WIDrawerIcon' }),
    Object.freeze({ id: 'extracted', label: '提取内容', keys: ['cryptLord'] }),
    Object.freeze({ id: 'settings', label: '系统设置', keys: [] }),
  ]);

  const state = {
    root: null,
    left: null,
    leftBody: null,
    menu: null,
    modal: null,
    modalTitle: null,
    modalBody: null,
    modalDialog: null,
    modalPosition: { x: 0, y: 0 },
    commandBall: null,
    commandPanel: null,
    commandBody: null,
    commandLoadToken: 0,
    commandDraft: null,
    commandCapture: null,
    current: null,
    subscriptions: [],
    cleanups: [],
    inventoryBusy: false,
    inventoryBatch: false,
    battleBusy: false,
    battleEpoch: 0,
    battleAudio: null,
    battleVolume: null,
    battleGenerating: false,
    battlePending: null,
    battleInvalid: false,
    battleWriting: false,
    teamSetupDraft: null,
    battleReportDraft: null,
    battleReportBusy: false,
    battleAutoTimer: null,
    battleAutoSteps: 0,
    battleAutoPaused: false,
    battleTerrainTool: 'move',
    pathwayPool: null,
    pathwayPoolPromise: null,
    mysteryBusy: false,
    mysterySummaries: null,
    mysteryResult: '',
    scrollView: 'list',
    scrollEditId: '',
    scrollDraft: null,
    scrollMaterial: '',
    scrollQuantity: 1,
    scrollAllocation: {},
    scrollResults: null,
    scrollBusy: false,
    shamanPlace: '',
    shamanMaterials: {},
    shamanBusy: false,
    pictureBusy: false,
    picturePathway: '',
    pictureMaterials: {},
    imaginationBusy: false,
    grazingBusy: false,
    grazingCandidate: '',
    grazingDraft: null,
    grazingResult: '',
    readerBusy: false,
    readerEditSlot: 1,
    readerLearningSlot: 1,
    readerCandidate: '',
    readerDraft: null,
    readerResult: '',
    reenactBusy: false,
    reenactSlot: 1,
    reenactDraft: null,
    reenactResult: '',
    arbiterDraft: null,
    arbiterBusy: false,
    arbiterResult: '',
    chatToken: 0,
    refreshToken: 0,
    disposed: false,
  };

  function record(value) {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
  }

  function safeText(value, fallback = '—') {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
    try { return JSON.stringify(value); } catch { return fallback; }
  }

  function notify(message, level = 'info') {
    const fn = window.toastr?.[level];
    if (typeof fn === 'function') fn(message);
    else console[level === 'error' ? 'error' : 'info'](`[${KEY}] ${message}`);
  }

  function cancelBattleAuto() {
    if (state.battleAutoTimer != null) clearTimeout(state.battleAutoTimer);
    state.battleAutoTimer = null;
  }

  function updateBattleControls() {
    if (state.modalTitle?.textContent !== '战斗系统') return;
    const locked = state.battleBusy || state.battlePending || state.battleInvalid || state.battleGenerating;
    state.modal.setAttribute('aria-busy', String(state.battleBusy));
    if (locked) for (const node of state.modalBody.querySelectorAll('button, input, select, textarea'))
      if (!node.closest('[data-battle-recovery]')) node.disabled = true;
    const tools = state.modalBody.querySelector('[data-battle-recovery]');
    if (!tools) return;
    const phase = state.battlePending?.transaction.status();
    tools.querySelector('[role=status]').textContent = state.battleGenerating ? '剧情正在生成'
      : state.battleInvalid || phase === 'invalid' ? '战斗来源已变化，请重新读取'
        : phase === 'uncertain' ? '保存状态待核对'
          : state.battlePending ? '本次战斗结果待保存' : state.battleBusy ? '正在处理' : '';
    for (const node of tools.querySelectorAll('button')) {
      node.disabled = state.battleBusy || state.battleGenerating;
      if (node.dataset.recovery === 'retry') {
        node.hidden = !['pending', 'uncertain'].includes(phase) || state.battleInvalid;
        node.textContent = phase === 'uncertain' ? '核对保存' : '重试保存';
      }
      if (node.dataset.recovery === 'cancel') {
        node.hidden = !state.battleBusy || Boolean(state.battlePending);
        node.disabled = state.battleWriting;
      }
    }
  }

  async function resumeBattleSave() {
    const pending = state.battlePending;
    if (!pending || state.battleBusy || state.battleGenerating || state.battleInvalid) return;
    state.battleBusy = true; state.battleWriting = true; updateBattleControls();
    try {
      const result = await (pending.transaction.status() === 'uncertain'
        ? pending.transaction.inspect() : pending.transaction.save());
      if (pending.guard()) pending.finish(result);
    } catch (error) {
      if (pending.guard()) {
        state.battleInvalid = pending.transaction.status() === 'invalid';
        notify(error.message, 'error');
      }
    } finally {
      if (pending.guard()) {
        state.battleBusy = false; state.battleWriting = false;
        void renderBattleSystem();
      }
    }
  }

  function renderBattleRecovery() {
    const tools = element('div', 'crypt-lord-game-shell__battle-recovery');
    tools.dataset.battleRecovery = '';
    const status = element('span'); status.setAttribute('role', 'status');
    const retry = button('重试保存', 'crypt-lord-game-shell__dialog-button', () => void resumeBattleSave());
    retry.dataset.recovery = 'retry';
    const reload = button('重新读取', 'crypt-lord-game-shell__dialog-button', async () => {
      if (state.battleBusy || state.battleGenerating) return;
      const view = afterNative.getHost()?.window || window;
      if (state.battlePending && !view.confirm('放弃当前保留的战斗结果并重新读取原生楼层？')) return;
      state.battleEpoch++; state.battlePending = null; state.battleInvalid = false;
      state.battleAutoPaused = true; cancelBattleAuto();
      await refresh();
    });
    const cancel = button('取消', 'crypt-lord-game-shell__dialog-button', () => {
      if (!state.battleBusy || state.battleWriting) return;
      state.battleEpoch++; state.battleBusy = false; state.battlePending = null;
      state.battleAutoPaused = true; cancelBattleAuto();
      notify('战斗操作已取消。');
      void renderBattleSystem();
    });
    cancel.dataset.recovery = 'cancel';
    tools.append(status, retry, reload, cancel);
    state.modalBody.prepend(tools);
    updateBattleControls();
  }

  function displayValue(value, fallback = '—', depth = 0) {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (depth >= 2) return '…';
    if (Array.isArray(value)) {
      const items = value.map(item => displayValue(item, '', depth + 1)).filter(item => item && item !== '—').slice(0, 4);
      return items.length ? items.join('、') : fallback;
    }
    if (record(value)) {
      const entries = Object.entries(value).filter(([key]) => key !== '$meta');
      if (!entries.length) return fallback;
      return entries.slice(0, 3).map(([key, item]) => {
        const text = displayValue(item, '', depth + 1);
        return text ? `${key}：${text}` : key;
      }).join('；');
    }
    return fallback;
  }

  function numeric(value, fallback = 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function battleLocked(data) {
    const team = data?.cryptLord?.teamBattle, personal = data?.cryptLord?.personalBattle;
    return team?.status === 'active' || ['finished', 'ended'].includes(team?.status) && !team.settled ||
      personal?.status === 'active' || personal?.status === 'finished' &&
      personal.result === 'victory' && Boolean(personal.enemy?.npcKey) && !personal.experienceClaimed;
  }

  function messageText(message) {
    return typeof message?.message === 'string' ? message.message : '';
  }

  function journeyFromText(text) {
    const block = String(text || '').match(/<本周目经历>\s*([\s\S]*?)(?:<\/本周目经历>|(?=\n\s*<[^>]+>)|$)/i);
    if (!block) return null;
    const fields = {};
    block[1].split(/\r?\n/).forEach(line => {
      const match = line.match(/^\s*([^|\n]{1,24})\|\s*(.*?)\s*$/);
      if (match && match[2]) fields[match[1].trim()] = match[2].trim();
    });
    // Earlier regex records commonly serialize all journey fields onto one line.
    // Preserve their full values without requiring a migration or a write-back.
    if (Object.keys(fields).length <= 1) {
      const labels = ['序号', '日期', '时间', '大纲', '地点', '在场人物', '详细描述', '核心侧写', '事件标签', '核心锚点'];
      const labelPattern = labels.join('|');
      const inline = new RegExp(`(?:^|\\s)(${labelPattern})\\|\\s*([\\s\\S]*?)(?=\\s+(?:${labelPattern})\\||$)`, 'g');
      let match = inline.exec(block[1]);
      while (match) {
        if (match[2].trim()) fields[match[1]] = match[2].trim();
        match = inline.exec(block[1]);
      }
    }
    return Object.keys(fields).length ? fields : null;
  }

  function displayedText(messageElement) {
    return String(messageElement?.innerText || messageElement?.textContent || '');
  }

  function legacySnapshot(messageElement) {
    const source = displayedText(messageElement?.closest?.('.mes')?.querySelector?.('.mes_reasoning'));
    if (!source) return { stat: {}, data: {} };
    const read = label => source.match(new RegExp(`(?:^|\\n)\\s*(?:[-*]\\s*)?${label}[：:]\\s*([^\\n]+)`, 'm'))?.[1]?.trim();
    const stat = {};
    const data = {};
    const path = read('选择途径');
    const sequence = read('当前序列') || read('初始序列');
    const talents = read('天赋');
    const premise = read('自定义人设');
    const items = read('物品');
    const allocation = read('属性分配') || read('初始属性');
    if (path) stat.当前途径 = path;
    if (sequence) stat.当前序列 = sequence;
    if (talents) stat.天赋 = talents;
    if (premise) stat.非凡特性 = premise;
    if (items) {
      const inventory = items.split(/[，,、]/).map(item => item.trim()).filter(Boolean);
      stat.装备 = inventory;
      data.物品栏 = inventory;
    }
    if (allocation) {
      allocation.split(/[，,；;]/).forEach(part => {
        const match = part.match(/(活力|灵性|理智|人性|敏捷|运气)\s*\+?\s*(\d+(?:\.\d+)?)/);
        if (match) stat[match[1]] = numeric(match[2]);
      });
    }
    return { stat, data };
  }

  function compatibilityFor(message, messageElement = null) {
    const normalizer = modules[NORMALIZER_KEY];
    const raw = messageText(message), rendered = displayedText(messageElement);
    const storedText = normalizer?.maskHidden?.(raw) ?? raw;
    const renderedText = raw.trim() ? '' : normalizer?.maskHidden?.(rendered) ?? rendered;
    const journey = journeyFromText(storedText) || journeyFromText(renderedText);
    const actions = normalizer?.extractLegacyActions?.(raw.trim() ? raw : renderedText, raw.trim() ? null : messageElement) || [];
    const legacy = legacySnapshot(messageElement);
    if (!journey && !actions.length && !Object.keys(legacy.stat).length) return null;
    const stat = { ...legacy.stat };
    const portrait = String(journey?.['核心侧写'] || '').match(/^\s*([^：:；;\s]{1,40})\s*[：:]/);
    if (portrait?.[1]) stat.名称 = portrait[1];
    if (journey?.地点) stat.当前地点 = journey.地点;
    const time = [journey?.日期, journey?.时间].filter(Boolean).join(' ');
    if (time) stat.当前状态 = time;
    if (journey?.['核心锚点']) stat.当前任务 = journey['核心锚点'];
    return { journey, stat, actions, data: legacy.data };
  }

  function statForCurrent(current = state.current) {
    if (record(current?.data?.stat_data)) {
      const stat = current.data.stat_data;
      const fallback = current.compatibility?.stat || {};
      const display = { ...stat };
      for (const key of ['名称', '当前地点', '当前状态', '当前任务']) {
        const value = stat[key];
        const empty = value == null || value === '' ||
          record(value) && !Object.keys(value).some(child => child !== '$meta');
        if (empty && fallback[key] !== undefined) display[key] = fallback[key];
      }
      return display;
    }
    return current?.compatibility?.stat || {};
  }

  function actionsForCurrent(current = state.current) {
    if (messageText(current).trim()) return modules[NORMALIZER_KEY]?.actionsForFloor?.(current) || [];
    return current?.compatibility?.actions || [];
  }

  function theme() {
    const appearance = modules['cryptLord.appearanceUi'];
    if (appearance) return appearance.current().theme;
    try { return window.localStorage?.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
  }

  function setTheme(value) {
    const next = value === 'light' ? 'light' : 'dark';
    const appearance = modules['cryptLord.appearanceUi'];
    if (appearance?.setTheme) void appearance.setTheme(next);
    try { window.localStorage?.setItem(THEME_KEY, next); } catch { /* unavailable storage */ }
    const document = afterNative.getHost()?.document;
    Array.from(document?.querySelectorAll?.('.crypt-lord-original-ui') || []).forEach(node => { node.dataset.theme = next; });
    state.root?.setAttribute('data-theme', next);
    document?.documentElement?.setAttribute('data-crypt-lord-theme', next);
  }

  function element(tag, className, text) {
    return createNode(tag, className, text);
  }

  // Same tier -> class mapping as the original getTierColorClass.
  function traitTierClass(tier) {
    return characterPanelState.rarityClass(tier);
  }

  function createNode(tag, className, text) {
    const node = afterNative.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(label, className, handler) {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }

  function findPath(source, path) {
    return path.split('.').reduce((value, key) => record(value) || Array.isArray(value) ? value?.[key] : undefined, source);
  }

  function valueFor(feature, current) {
    const payloads = [current?.data, current?.compatibility?.data, current?.compatibility?.stat].filter(record);
    for (const payload of payloads) {
      for (const key of feature.keys) {
        const value = findPath(payload, key) ?? findPath(payload?.stat_data, key);
        if (value !== undefined && value !== null) return value;
      }
    }
    return undefined;
  }

  function clear(node) {
    while (node?.firstChild) node.removeChild(node.firstChild);
  }

  function renderValue(parent, value, depth = 0) {
    if (depth > 3 || !record(value) && !Array.isArray(value)) {
      parent.appendChild(element('div', 'crypt-lord-game-shell__plain-value', safeText(value)));
      return;
    }
    if (Array.isArray(value)) {
      if (!value.length) {
        parent.appendChild(element('div', 'crypt-lord-game-shell__empty', '暂无记录'));
        return;
      }
      const list = element('div', 'crypt-lord-game-shell__value-list');
      value.slice(0, 60).forEach(item => {
        const entry = element('div', 'crypt-lord-game-shell__value-entry');
        renderValue(entry, item, depth + 1);
        list.appendChild(entry);
      });
      parent.appendChild(list);
      return;
    }
    const list = element('dl', 'crypt-lord-game-shell__value-grid');
    Object.entries(value).filter(([key]) => key !== '$meta').slice(0, 80).forEach(([key, item]) => {
      list.append(element('dt', 'crypt-lord-game-shell__value-key', key));
      const detail = element('dd', 'crypt-lord-game-shell__value-detail');
      renderValue(detail, item, depth + 1);
      list.appendChild(detail);
    });
    parent.appendChild(list);
  }

  function inventoryEntry(value, category, hint = '', source = null) {
    if (value === null || value === undefined || value === '') return [];
    if (Array.isArray(value)) return value.flatMap((item, index) => inventoryEntry(item, category, '', source ? { ...source, itemKey: String(index) } : null));
    if (!record(value)) return [{ category, name: hint || safeText(value), quantity: null, description: '', details: null }];
    const name = safeText(value.名称 ?? value.名字 ?? value.物品名 ?? value.name ?? hint, '未命名物品');
    const quantity = value.数量 ?? value.数目 ?? value.count ?? value.quantity ?? null;
    const description = safeText(value.描述 ?? value.说明 ?? value.简介 ?? value.效果 ?? value.description ?? '', '');
    const looksLikeItem = ['名称', '名字', '物品名', 'name', '数量', '数目', 'count', 'quantity', '描述', '说明', '效果', '品质', '类型', '等级'].some(key => Object.hasOwn(value, key));
    if (looksLikeItem) return [{ category, name, quantity, description, details: value, source: source?.itemKey !== undefined ? source : null }];
    return Object.entries(value)
      .filter(([key]) => key !== '$meta')
      .flatMap(([key, item]) => {
        if (typeof item === 'number') return [{ category, name: key, quantity: item, description: '', details: { 数量: item } }];
        if (typeof item === 'string') return [{ category, name: key, quantity: null, description: item, details: { 描述: item } }];
        return inventoryEntry(item, category, key, source ? { ...source, itemKey: key } : null);
      });
  }

  function inventoryGroups(current = state.current) {
    const data = record(current?.data) ? current.data : {};
    const stat = statForCurrent(current);
    const world = record(data.world_data) ? data.world_data : {};
    const definitions = [
      { label: '武器', listKey: '武器列表', values: [stat.武器列表] },
      { label: '衣物', listKey: '衣物列表', values: [stat.衣物列表] },
      { label: '饰品', listKey: '饰品列表', values: [stat.饰品列表] },
      { label: '封印物', listKey: '封印物列表', values: [stat.封印物列表] },
      { label: '扮演法', listKey: '扮演法列表', values: [stat.扮演法列表] },
      { label: '辅助能力', listKey: '辅助能力列表', values: [stat.辅助能力列表] },
      { label: '消耗品', listKey: '消耗品列表', values: [stat.消耗品列表] },
      { label: '杂物', listKey: '其他列表', values: [stat.其他列表] },
      { label: '已装备 / 封印物', values: [stat.装备, stat.装备栏, stat.封印物, stat.封印物品, data.装备, data.装备栏] },
      { label: '背包物品', values: [stat.物品栏, stat.背包, stat.物品, data.物品栏, data.背包, data.物品, world.物品栏, world.背包] },
      { label: '消耗品与材料', values: [stat.消耗品, stat.材料, stat.道具, data.消耗品, data.材料, data.道具, world.消耗品, world.材料] },
      { label: '货币与资源', values: [stat.货币, stat.资源, stat.金钱, stat.金镑, data.货币, data.资源, world.货币, world.资源] },
    ];
    const seen = new Set();
    return definitions.map(group => {
      const entries = group.values.flatMap(value => {
        if (value === undefined || value === null || seen.has(value)) return [];
        seen.add(value);
        if (group.listKey === '武器列表' && record(value) && !Array.isArray(value)) {
          const enhancement = modules['cryptLord.savantEnhancement'];
          const projected = enhancement ? Object.fromEntries(Object.entries(value)
            .map(([key, item]) => [key, enhancement.resolveWeapon(item, data, group.listKey, key)])) : value;
          return inventoryEntry(projected, group.label, '', { listKey: group.listKey });
        }
        return inventoryEntry(value, group.label, '', group.listKey ? { listKey: group.listKey } : null);
      });
      return { ...group, entries };
    }).filter(group => group.entries.length);
  }

  async function setEquipped(entry, enabled) {
    if (state.inventoryBusy || !entry?.source || !Number.isInteger(state.current?.message_id)) return;
    const { listKey, itemKey } = entry.source;
    state.inventoryBusy = true;
    try {
      const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
      const messageId = state.current.message_id;
      const message = await store.readMessage(messageId);
      if (message?.role !== 'assistant') throw new Error('目标楼层不再是 assistant。');
      const before = message.data || {};
      const next = equipmentState.apply(before, listKey, itemKey, entry.name, enabled);
      await store.writeAssistantData(messageId, next);
      if (state.current?.message_id === messageId) state.current.data = next;
      root.__stage1Modules?.[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
        messageId, beforeData: before, afterData: next, source: enabled ? 'inventory-equip' : 'inventory-unequip',
      });
      renderLeftPanel();
      notify(`${enabled ? '已装备' : '已卸下'} ${entry.name}`, 'success');
    } catch (error) {
      notify(`装备操作失败：${error?.message || error}`, 'error');
    } finally {
      state.inventoryBusy = false;
      if (state.modal?.getAttribute('data-open') === 'true' && state.modalTitle?.textContent === '物品栏') renderInventory();
    }
  }

  async function batchDeleteInventory(selections) {
    if (state.inventoryBusy || !Number.isInteger(state.current?.message_id)) return;
    const hostWindow = afterNative.getHost()?.window || window;
    if (!hostWindow.confirm?.(`确定删除选中的 ${selections.length} 件物品吗？此操作不可恢复。`)) return;
    state.inventoryBusy = true;
    try {
      const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
      const messageId = state.current.message_id;
      const message = await store.readMessage(messageId);
      if (message?.role !== 'assistant') throw new Error('目标楼层不再是 assistant。');
      const before = message.data || {};
      const result = inventoryState.remove(before, selections);
      await store.writeAssistantData(messageId, result.data);
      if (state.current?.message_id === messageId) state.current.data = result.data;
      root.__stage1Modules?.[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
        messageId, beforeData: before, afterData: result.data, source: 'inventory-batch-delete',
      });
      state.inventoryBatch = false;
      renderLeftPanel();
      notify(`已删除 ${result.removed} 件物品。`, 'success');
    } catch (error) {
      notify(`批量删除失败：${error?.message || error}`, 'error');
    } finally {
      state.inventoryBusy = false;
      if (state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '物品栏') renderInventory();
    }
  }

  async function giftInventory(entry, npcName) {
    if (state.inventoryBusy || !Number.isInteger(state.current?.message_id)) return;
    const messageId = state.current.message_id;
    const hostWindow = afterNative.getHost()?.window || window;
    const gain = inventoryState.giftGain(entry.details);
    if (!hostWindow.confirm?.(`确定将「${entry.name}」赠予 ${npcName}？装备将移出物品栏，NPC 获得 ${gain} 战斗经验。`)) return;
    state.inventoryBusy = true;
    try {
      const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
      if (state.current?.message_id !== messageId) throw new Error('当前楼层已变化，请重新打开物品栏。');
      const message = await store.readMessage(messageId);
      if (message?.role !== 'assistant') throw new Error('目标楼层不再是 assistant。');
      const before = message.data || {};
      const result = inventoryState.gift(before, {
        ...entry.source,
        name: String(entry.details?.名称 ?? entry.details?.name ?? entry.name),
        id: entry.details?.id,
      }, npcName);
      if (state.current?.message_id !== messageId) throw new Error('当前楼层已变化，请重新打开物品栏。');
      await store.writeAssistantData(messageId, result.data);
      if (state.current?.message_id === messageId) state.current.data = result.data;
      root.__stage1Modules?.[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
        messageId, beforeData: before, afterData: result.data, source: 'inventory-gift-npc',
      });
      renderLeftPanel();
      notify(`已将「${entry.name}」赠予 ${npcName}，+${result.gain} 战斗经验（Lv.${result.level}）。`, 'success');
      renderInventory();
    } catch (error) {
      notify(`赠予失败：${error?.message || error}`, 'error');
    } finally {
      state.inventoryBusy = false;
      if (state.modalTitle?.textContent === '赠予装备') renderGiftPicker(entry);
    }
  }

  function renderGiftPicker(entry) {
    if (!openModal('赠予装备')) return;
    const npcData = state.current?.data?.npc_data;
    const candidates = record(npcData)
      ? Object.entries(npcData).filter(([name, npc]) => name !== '$meta' && record(npc))
      : [];
    const back = button('返回物品栏', 'crypt-lord-game-shell__inventory-action', renderInventory);
    back.disabled = state.inventoryBusy;
    state.modalBody.appendChild(back);
    const gain = inventoryState.giftGain(entry.details);
    state.modalBody.appendChild(element('p', 'crypt-lord-game-shell__gift-summary',
      `将「${entry.name}」赠予 NPC，转化为 +${gain} 战斗经验；装备将移出你的物品栏，写入 NPC 持有物品文本，不提供装备属性加成。`));
    if (!candidates.length) {
      state.modalBody.appendChild(element('div', 'crypt-lord-game-shell__empty', '当前楼层没有可赠予的 NPC。'));
      return;
    }
    const list = element('div', 'crypt-lord-game-shell__gift-list');
    candidates.forEach(([name, npc]) => {
      const row = button('', 'crypt-lord-game-shell__gift-target', () => { void giftInventory(entry, name); });
      row.disabled = state.inventoryBusy;
      row.append(
        element('strong', '', name),
        element('span', '', `${safeText(npc.当前序列, '普通人')} · Lv.${Number(npc.$战斗经验等级) || 0}`),
      );
      list.appendChild(row);
    });
    state.modalBody.appendChild(list);
  }

  // Large panels live in sibling files (battle-panel, pathway-panel, inventory-panel).
  let panels = null;
  function panel(key) {
    if (!panels) {
      const ctx = Object.freeze({
        ARBITER_JURISDICTION_KEY, BATTLE_LIFE_SAVE_KEY, EQUIPMENT_LISTS, GAME_AUDIO_CONTROL_KEY, GAME_AUDIO_KEY,
        GRAZING_KEY, IMAGINATION_KEY, INPUT_KEY, MYSTERY_ANALYSIS_KEY, READER_MYSTIC_KEY, REENACTMENT_KEY,
        SAVANT_ENHANCEMENT_UI_KEY, SAVANT_MATERIAL_UI_KEY, SCROLL_CRAFTING_KEY, SHAMAN_PICTURE_KEY,
        SHAMAN_TERRITORY_KEY, STATE_STORE_KEY, VARIABLE_WORKBENCH_KEY, abilityLocked, abilityState, afterNative,
        batchDeleteInventory, battleLocked, button, cancelBattleAuto, clear, closeModal, contract, displayValue,
        element, fillAction, inventoryGroups, inventoryState, loadPathways, notify, numeric, openDomainConsole,
        openModal, personalBattleState, record, renderBattleRecovery, renderGiftPicker, renderLeftPanel, safeText,
        setEquipped, statForCurrent, state, teamBattleState, updateBattleControls,
      });
      panels = Object.fromEntries(PANEL_KEYS.filter(name => battleFeatureLoaded || name !== BATTLE_PANEL_KEY).map(name => {
        const factory = modules[name];
        if (!factory?.create) throw new Error(`[${KEY}] ${name} 尚未加载`);
        return [name, factory.create(ctx)];
      }));
    }
    if (!panels[key]) throw new Error('战斗系统已在功能开关中关闭，请在系统设置中开启后刷新页面。');
    return panels[key];
  }
  function renderBattleSystem() { return panel(BATTLE_PANEL_KEY).renderBattleSystem(); }
  function renderPathwayPlay() { return panel(PATHWAY_PANEL_KEY).renderPathwayPlay(); }
  function renderInventory() { return panel(INVENTORY_PANEL_KEY).renderInventory(); }

  function abilityLocked() {
    return abilityState.locked(state.current?.data);
  }

  function renderAbilities() {
    if (modules['cryptLord.abilitiesUi']) {
      closeModal();
      return modules['cryptLord.abilitiesUi'].open(state.current?.message_id ?? null);
    }
    notify('序列能力模块尚未加载。', 'error');
    return false;
  }

  function closeModal(force = false) {
    if (state.modalTitle?.textContent === '战斗系统' && state.battlePending && force !== true &&
      !(afterNative.getHost()?.window || window).confirm('放弃当前保留的战斗结果并关闭窗口？')) return false;
    state.battleEpoch++;
    state.battlePending = null; state.battleBusy = false; state.battleWriting = false;
    state.battleInvalid = false;
    cancelBattleAuto();
    if (state.modal?.dataset.audioActive === 'true') {
      state.battleAudio?.leave();
      delete state.modal.dataset.audioActive;
    }
    state.modal?.setAttribute('data-open', 'false');
    state.modal?.setAttribute('aria-busy', 'false');
    if (state.battleReturnFocus?.isConnected) state.battleReturnFocus.focus();
    state.battleReturnFocus = null;
  }

  function openModal(title) {
    if (!state.modal) return false;
    if (title !== '战斗系统' && state.modalTitle?.textContent === '战斗系统' && closeModal() === false) return false;
    const openingBattle = title === '战斗系统' &&
      (state.modal.dataset.open !== 'true' || state.modalTitle.textContent !== title);
    if (openingBattle) state.battleReturnFocus = (afterNative.getHost()?.document || document).activeElement;
    if (state.battleVolume) state.battleVolume.hidden = title !== '战斗系统';
    if (state.modal.dataset.audioActive === 'true' && title !== '战斗系统') {
      state.battleAudio?.leave();
      delete state.modal.dataset.audioActive;
    }
    state.modalTitle.textContent = title;
    state.modalDialog.setAttribute('aria-label', title);
    clear(state.modalBody);
    state.modal.setAttribute('data-open', 'true');
    if (openingBattle) state.modalDialog.focus();
    return true;
  }

  async function fillAction(action) {
    const input = await contract.waitGlobalInitialized(INPUT_KEY, { timeoutMs: 10000 });
    input.setInputText(action, 'sillytavern-native');
    closeModal();
  }

  function commandLayout() {
    const view = afterNative.getHost()?.window || window;
    const width = Math.min(530, Math.max(320, view.innerWidth - 20));
    let saved;
    try { saved = JSON.parse(view.localStorage?.getItem(COMMAND_POSITION_KEY) || 'null'); } catch { /* Optional storage. */ }
    return {
      panel: {
        x: Number.isFinite(saved?.panel?.x) ? saved.panel.x : Math.max(8, view.innerWidth - width - 76),
        y: Number.isFinite(saved?.panel?.y) ? saved.panel.y : 95,
        width: Number.isFinite(saved?.panel?.width) ? saved.panel.width : width,
        height: Number.isFinite(saved?.panel?.height) ? saved.panel.height : 540,
      },
      ball: {
        x: Number.isFinite(saved?.ball?.x) ? saved.ball.x : Math.max(8, view.innerWidth - 68),
        y: Number.isFinite(saved?.ball?.y) ? saved.ball.y : Math.max(8, view.innerHeight - 207),
      },
    };
  }

  function clampCommandLayout() {
    const view = afterNative.getHost()?.window || window;
    const panel = state.commandPanel;
    const ball = state.commandBall;
    if (!panel || !ball) return;
    const width = Math.min(Math.max(320, parseFloat(panel.style.width) || 530), Math.max(160, view.innerWidth - 16));
    const height = Math.min(Math.max(280, parseFloat(panel.style.height) || 540), Math.max(120, view.innerHeight - 16));
    panel.style.width = `${width}px`;
    panel.style.height = `${height}px`;
    panel.style.left = `${Math.max(8, Math.min(parseFloat(panel.style.left) || 8, view.innerWidth - width - 8))}px`;
    panel.style.top = `${Math.max(8, Math.min(parseFloat(panel.style.top) || 8, view.innerHeight - height - 8))}px`;
    ball.style.left = `${Math.max(8, Math.min(parseFloat(ball.style.left) || 8, view.innerWidth - 56))}px`;
    ball.style.top = `${Math.max(8, Math.min(parseFloat(ball.style.top) || 8, view.innerHeight - 56))}px`;
  }

  function saveCommandLayout() {
    if (!state.commandPanel || !state.commandBall) return;
    const panel = state.commandPanel;
    const ball = state.commandBall;
    try {
      (afterNative.getHost()?.window || window).localStorage?.setItem(COMMAND_POSITION_KEY, JSON.stringify({
        panel: { x: parseFloat(panel.style.left), y: parseFloat(panel.style.top), width: parseFloat(panel.style.width), height: parseFloat(panel.style.height) },
        ball: { x: parseFloat(ball.style.left), y: parseFloat(ball.style.top) },
      }));
    } catch { /* Optional storage. */ }
  }

  function closeCommandPanel() {
    state.commandCapture?.();
    state.commandCapture = null;
    state.commandLoadToken += 1;
    if (state.commandPanel) {
      state.commandPanel.dataset.open = 'false';
      state.commandPanel.removeAttribute('aria-busy');
    }
    if (state.commandBall) state.commandBall.style.visibility = '';
    if (state.commandPanel?.contains((afterNative.getHost()?.document || document).activeElement)) state.commandBall?.focus();
    saveCommandLayout();
  }

  function bindCommandDrag(header, grip) {
    const view = afterNative.getHost()?.window || window;
    let moving = null;
    let resizing = null;
    let ballDrag = null;
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target.closest('button')) return;
      moving = { x: event.clientX, y: event.clientY, left: parseFloat(state.commandPanel.style.left), top: parseFloat(state.commandPanel.style.top) };
      header.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    header.addEventListener('pointermove', event => {
      if (!moving) return;
      state.commandPanel.style.left = `${moving.left + event.clientX - moving.x}px`;
      state.commandPanel.style.top = `${moving.top + event.clientY - moving.y}px`;
      clampCommandLayout();
    });
    header.addEventListener('pointerup', () => { moving = null; saveCommandLayout(); });
    header.addEventListener('pointercancel', () => { moving = null; });
    grip.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      resizing = { x: event.clientX, y: event.clientY, width: state.commandPanel.offsetWidth, height: state.commandPanel.offsetHeight };
      grip.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    grip.addEventListener('pointermove', event => {
      if (!resizing) return;
      state.commandPanel.style.width = `${resizing.width + event.clientX - resizing.x}px`;
      state.commandPanel.style.height = `${resizing.height + event.clientY - resizing.y}px`;
      clampCommandLayout();
    });
    grip.addEventListener('pointerup', () => { resizing = null; saveCommandLayout(); });
    grip.addEventListener('pointercancel', () => { resizing = null; });
    state.commandBall.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      ballDrag = { x: event.clientX, y: event.clientY, left: parseFloat(state.commandBall.style.left), top: parseFloat(state.commandBall.style.top), moved: false };
      state.commandBall.setPointerCapture?.(event.pointerId);
    });
    state.commandBall.addEventListener('pointermove', event => {
      if (!ballDrag) return;
      const dx = event.clientX - ballDrag.x;
      const dy = event.clientY - ballDrag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) ballDrag.moved = true;
      if (!ballDrag.moved) return;
      state.commandBall.style.left = `${ballDrag.left + dx}px`;
      state.commandBall.style.top = `${ballDrag.top + dy}px`;
      clampCommandLayout();
    });
    state.commandBall.addEventListener('pointerup', () => {
      saveCommandLayout();
      setTimeout(() => { ballDrag = null; }, 0);
    });
    state.commandBall.addEventListener('click', () => {
      if (ballDrag?.moved) return;
      if (state.commandPanel.dataset.open === 'true') closeCommandPanel();
      else void showQuickShortcuts();
    });
    const onResize = () => { clampCommandLayout(); saveCommandLayout(); };
    view.addEventListener('resize', onResize);
    state.cleanups.push(() => view.removeEventListener('resize', onResize));
  }

  async function showQuickShortcuts(options = {}) {
    if (state.disposed || !state.commandPanel || !state.commandBody) return;
    state.commandCapture?.();
    state.commandCapture = null;
    if (options.discardDraft) state.commandDraft = null;
    state.commandPanel.dataset.open = 'true';
    state.commandPanel.focus();
    state.commandBall.style.visibility = 'hidden';
    const token = ++state.commandLoadToken;
    const chat = state.chatToken;
    const active = () => !state.disposed && token === state.commandLoadToken &&
      chat === state.chatToken && state.commandPanel?.dataset.open === 'true';
    let shortcutsService, generationEpoch;
    const guard = () => {
      if (!active()) throw Error('窗口或聊天已变化，保存已取消');
      if (shortcutsService?.status().generating || generationEpoch !== shortcutsService?.status().adminEpoch)
        throw Error('生成或聊天已变化，草稿已保留，请重新读取后再保存');
    };
    const body = state.commandBody;
    clear(body);
    body.appendChild(element('div', 'crypt-lord-game-shell__empty', '正在读取快捷指令…'));
    try {
      const shortcuts = await contract.waitGlobalInitialized(QUICK_SHORTCUTS_KEY, { timeoutMs: 10000 });
      shortcutsService = shortcuts;
      generationEpoch = shortcuts.status().adminEpoch;
      const loaded = await shortcuts.load({ ...options, guard: () => active() });
      if (!active()) return;
      const remembered = state.commandDraft?.chat === chat ? state.commandDraft : null;
      if (remembered) generationEpoch = remembered.adminEpoch ?? generationEpoch;
      let { commands, state: shortcutState, revisions } = remembered || loaded;
      let dirty = Boolean(remembered);
      let busy = false;
      let form;
      let notice;
      const message = (text, error = false) => {
        if (!active() || !notice) return;
        notice.textContent = text;
        notice.dataset.error = String(error);
      };
      const remember = () => {
        if (!active() || !form) return;
        const rows = [...form.querySelectorAll('[data-shortcut-row]')];
        const next = rows.map(row => row.querySelector('textarea').value);
        const selected = rows.filter(row => row.querySelector('[data-supplementary]').checked)
          .map(row => row.querySelector('textarea').value.trim()).filter(Boolean);
        const keep = form.querySelector('[data-keep]').checked;
        const nextState = { version: 1, isKeepShortcutsEnabled: keep, pendingSupplementary: selected };
        dirty = dirty || JSON.stringify(commands) !== JSON.stringify(next) || JSON.stringify(shortcutState) !== JSON.stringify(nextState);
        commands = next;
        shortcutState = nextState;
        state.commandDraft = dirty ? { commands: [...commands], state: structuredClone(shortcutState), revisions: structuredClone(revisions), chat, adminEpoch: generationEpoch } : null;
      };
      state.commandCapture = remember;
      const reload = () => {
        remember();
        const view = afterNative.getHost()?.window || window;
        if (dirty && !view.confirm('放弃未保存的快捷指令修改并重新读取？')) return;
        void showQuickShortcuts({ discardDraft: true });
      };
      const persist = async (nextCommands, nextState) => {
        if (busy || !active()) return;
        remember();
        if (nextCommands != null) commands = nextCommands;
        if (nextState != null) shortcutState = nextState;
        dirty = true;
        state.commandDraft = { commands: [...commands], state: structuredClone(shortcutState), revisions: structuredClone(revisions), chat, adminEpoch: generationEpoch };
        busy = true;
        state.commandPanel.setAttribute('aria-busy', 'true');
        form.disabled = true;
        try {
          if (!revisions) throw Error('请先重新读取已提交的快捷指令');
          if (commands.some(command => !command.trim())) throw Error('指令不能为空；删除请使用删除按钮');
          const saved = await shortcuts.save(commands, shortcutState, revisions, guard, options);
          if (!active()) return;
          ({ commands, state: shortcutState, revisions } = saved);
          dirty = false;
          state.commandDraft = null;
          render();
          message(saved.warning || '快捷指令已保存', Boolean(saved.warning));
        } catch (error) {
          if (!active()) return;
          render();
          message(`保存失败：${error?.message || error}`, true);
        } finally {
          busy = false;
          if (active()) { form.disabled = false; state.commandPanel.removeAttribute('aria-busy'); }
        }
      };
      const render = () => {
        if (!active()) return;
        clear(body);
        form = element('fieldset', 'crypt-lord-game-shell__shortcut-form');
        form.disabled = busy;
        const toolbar = element('div', 'crypt-lord-game-shell__shortcut-toolbar');
        const keep = element('label', 'crypt-lord-game-shell__shortcut-keep');
        const checkbox = element('input');
        checkbox.type = 'checkbox';
        checkbox.dataset.keep = '';
        checkbox.checked = shortcutState.isKeepShortcutsEnabled;
        checkbox.addEventListener('change', () => void persist());
        keep.append(checkbox, element('span', '', '保持选中'));
        toolbar.append(keep, button('添加指令', 'crypt-lord-game-shell__dialog-button', () => {
          remember();
          let name = '新增快捷指令';
          let suffix = 2;
          while (commands.includes(name)) name = `新增快捷指令 ${suffix++}`;
          void persist([...commands, name]);
        }), button('保存修改', 'crypt-lord-game-shell__dialog-button', () => void persist()),
        button('↻', 'crypt-lord-game-shell__dialog-button', reload));
        toolbar.lastChild.title = '重新读取快捷指令';
        toolbar.lastChild.setAttribute('aria-label', '重新读取快捷指令');
        form.appendChild(toolbar);
        if (!commands.length) {
          form.appendChild(element('div', 'crypt-lord-game-shell__empty', '当前没有快捷指令'));
        }
        const list = element('div', 'crypt-lord-game-shell__shortcut-list');
        commands.forEach((command, index) => {
          const row = element('div', 'crypt-lord-game-shell__shortcut-row');
          row.dataset.shortcutRow = '';
          row.dataset.selected = String(shortcutState.pendingSupplementary.includes(command.trim()));
          const input = element('textarea', 'crypt-lord-game-shell__shortcut-input');
          input.value = command;
          input.rows = 2;
          input.setAttribute('aria-label', `快捷指令 ${index + 1}`);
          input.addEventListener('input', remember);
          const actions = element('div', 'crypt-lord-game-shell__shortcut-actions');
          const immediate = button('✓', 'crypt-lord-game-shell__dialog-button', () => {
            const text = input.value.trim();
            if (!text) return;
            const source = afterNative.getHost(), nativeInput = source?.document.querySelector('#send_textarea');
            const draft = nativeInput?.value;
            if (!nativeInput || nativeInput.disabled || nativeInput.readOnly) return message('原生输入框不可编辑', true);
            void contract.waitGlobalInitialized(INPUT_KEY, { timeoutMs: 10000 })
              .then(inputAdapter => {
                guard();
                const check = () => {
                  guard();
                  if (modules[INPUT_KEY] !== inputAdapter || !inputAdapter.status().ready || !input.isConnected ||
                    input.value.trim() !== text || afterNative.getHost()?.document !== source.document ||
                    source.document.querySelector('#send_textarea') !== nativeInput || !nativeInput.isConnected ||
                    nativeInput.disabled || nativeInput.readOnly || nativeInput.value !== draft)
                    throw Error('输入框、指令或草稿已变化，请重新选择');
                };
                check();
                if (draft?.trim() && draft !== text && !source.window.confirm('原生输入框已有草稿，替换为此快捷指令？')) return;
                check();
                inputAdapter.setInputText(text, 'sillytavern-native');
                closeCommandPanel();
              })
              .catch(error => { if (active()) message(`无法填入指令：${error?.message || error}`, true); });
          });
          immediate.title = '填入原生输入框';
          immediate.setAttribute('aria-label', '填入原生输入框');
          const supplementary = element('label', 'crypt-lord-game-shell__shortcut-keep');
          const toggle = element('input');
          toggle.type = 'checkbox';
          toggle.dataset.supplementary = '';
          toggle.setAttribute('aria-label', `补充指令 ${index + 1}`);
          toggle.checked = row.dataset.selected === 'true';
          toggle.addEventListener('change', () => void persist());
          supplementary.append(toggle, element('span', '', '补充'));
          const remove = button('×', 'crypt-lord-game-shell__dialog-button', () => {
            remember();
            if (!(afterNative.getHost()?.window || window).confirm('删除此快捷指令？')) return;
            const deleted = commands[index].trim();
            void persist(commands.filter((_, position) => position !== index), { ...shortcutState,
              pendingSupplementary: shortcutState.pendingSupplementary.filter(item => item !== deleted) });
          });
          remove.title = '删除此指令';
          remove.setAttribute('aria-label', `删除指令 ${index + 1}`);
          actions.append(immediate, supplementary, remove);
          row.append(input, actions);
          list.appendChild(row);
        });
        form.appendChild(list);
        notice = element('div', 'crypt-lord-game-shell__shortcut-notice');
        notice.setAttribute('role', 'status');
        body.append(form, notice);
      };
      render();
      if (dirty) message('未保存的修改已保留');
      else if (options.repairState) message('默认状态已载入，尚未保存');
    } catch (error) {
      if (active()) {
        clear(body);
        body.appendChild(element('div', 'crypt-lord-game-shell__empty', `快捷指令读取失败：${error?.message || error}`));
        body.appendChild(button('重新读取', 'crypt-lord-game-shell__dialog-button', () => void showQuickShortcuts()));
        if (/JSON 损坏|格式或版本/.test(String(error?.message || error))) {
          body.appendChild(button('载入默认状态', 'crypt-lord-game-shell__dialog-button', () => {
            if ((afterNative.getHost()?.window || window).confirm('载入默认勾选状态？只有点击保存后才会写入世界书。')) {
              void showQuickShortcuts({ discardDraft: true, repairState: true });
            }
          }));
        }
      }
    }
  }

  async function openEditor() {
    if (!Number.isInteger(state.current?.message_id)) return;
    const messageId = state.current.message_id, token = state.chatToken;
    const editor = await contract.waitGlobalInitialized(EDITOR_KEY, { timeoutMs: 10000 });
    if (state.disposed || token !== state.chatToken || state.current?.message_id !== messageId) return;
    await editor.open(messageId);
  }

  async function openVariableEditor() {
    if (!Number.isInteger(state.current?.message_id)) {
      notify('请先选择或生成一条真实 assistant 楼层。', 'warning');
      return;
    }
    const token = state.chatToken, messageId = state.current.message_id;
    const workbench = await contract.waitGlobalInitialized(VARIABLE_WORKBENCH_KEY, { timeoutMs: 10000 });
    if (state.disposed || token !== state.chatToken || messageId !== state.current?.message_id) return;
    await workbench.open(messageId);
  }

  async function openOrganizationConsole(kind) {
    if (!Number.isInteger(state.current?.message_id)) {
      notify('请先选择或生成一条真实 assistant 楼层。', 'warning');
      return;
    }
    const token = state.chatToken, messageId = state.current.message_id;
    const consoleUi = await contract.waitGlobalInitialized(ORGANIZATION_CONSOLE_KEY, { timeoutMs: 10000 });
    if (state.disposed || token !== state.chatToken || messageId !== state.current?.message_id) return;
    await consoleUi.open(kind, messageId);
  }

  async function openDomainConsole() {
    if (!Number.isInteger(state.current?.message_id)) {
      notify('请先选择或生成一条真实 assistant 楼层。', 'warning');
      return;
    }
    const consoleUi = await contract.waitGlobalInitialized(DOMAIN_CONSOLE_KEY, { timeoutMs: 10000 });
    await consoleUi.open(state.current.message_id);
  }

  async function openDlcManager() {
    const dlcManager = await contract.waitGlobalInitialized(DLC_MANAGER_KEY, { timeoutMs: 10000 });
    await dlcManager.open();
  }

  async function openTheaterConsole() {
    if (!Number.isInteger(state.current?.message_id)) {
      notify('请先选择或生成一条真实 assistant 楼层。', 'warning');
      return;
    }
    const theater = await contract.waitGlobalInitialized(THEATER_CONSOLE_KEY, { timeoutMs: 10000 });
    await theater.open(state.current.message_id);
  }

  async function showSettings() {
    const token = state.chatToken;
    try {
      const settings = await contract.waitGlobalInitialized('cryptLord.systemSettingsUi', { timeoutMs: 10000 });
      if (state.disposed || token !== state.chatToken) return;
      await settings.open({ get: theme, set: setTheme });
    } catch (error) {
      if (!state.disposed && token === state.chatToken) notify(`系统设置不可用：${error?.message || error}`, 'error');
    }
  }

  function showFeature(feature) {
    if (feature.id === 'npc-progression') {
      const token = state.chatToken, messageId = state.current?.message_id ?? null;
      return void contract.waitGlobalInitialized('cryptLord.npcProgressionUi', { timeoutMs: 10000 })
        .then(api => token === state.chatToken && !state.disposed && api.open(messageId))
        .catch(error => {
          if (token === state.chatToken && !state.disposed) notify(`打开NPC成长失败：${error?.message || error}`, 'error');
        });
    }
    if (feature.id === 'attribute-recalculation') {
      const token = state.chatToken, messageId = state.current?.message_id ?? null;
      return void contract.waitGlobalInitialized('cryptLord.attributeRecalculationUi', { timeoutMs: 10000 })
        .then(api => token === state.chatToken && !state.disposed && api.open(messageId))
        .catch(error => {
          if (token === state.chatToken && !state.disposed) notify(`打开属性重算失败：${error?.message || error}`, 'error');
        });
    }
    if (feature.id === 'cashflow') {
      const token = state.chatToken, messageId = state.current?.message_id ?? null;
      return void contract.waitGlobalInitialized('cryptLord.cashflowUi', { timeoutMs: 10000 })
        .then(api => token === state.chatToken && !state.disposed && api.open(messageId))
        .catch(error => {
          if (token === state.chatToken && !state.disposed) notify(`打开钱包与稳定收支失败：${error?.message || error}`, 'error');
        });
    }
    if (feature.id === 'world-report') {
      const token = state.chatToken, messageId = state.current?.message_id ?? null;
      return void contract.waitGlobalInitialized('cryptLord.worldReportUi', { timeoutMs: 10000 })
        .then(api => token === state.chatToken && !state.disposed && api.open(messageId))
        .catch(error => {
          if (token === state.chatToken && !state.disposed) notify(`打开世界线同步报告失败：${error?.message || error}`, 'error');
        });
    }
    if (feature.id === 'extracted') {
      const token = state.chatToken;
      return void contract.waitGlobalInitialized('cryptLord.responseInspectorUi', { timeoutMs: 10000 })
        .then(api => token === state.chatToken && !state.disposed &&
          api.open(Number.isInteger(state.current?.message_id) ? state.current.message_id : null, 'variables'))
        .catch(error => {
          if (token === state.chatToken && !state.disposed) notify(`打开提取内容失败：${error?.message || error}`, 'error');
        });
    }
    if (feature.id === 'settings') return showSettings();
    if (feature.id === 'variables') return openVariableEditor();
    if (feature.id === 'variable-ai-config') return void contract.waitGlobalInitialized(AI_CONTEXT_CONFIG_UI_KEY, { timeoutMs: 10000 }).then(api => api.open());
    if (feature.id === 'industry') return void openOrganizationConsole('industry');
    if (feature.id === 'faction') return void openOrganizationConsole('faction');
    if (feature.id === 'domain') return void openDomainConsole();
    if (feature.id === 'theater') return void openTheaterConsole();
    if (feature.id === 'dlc') return void openDlcManager();
    if (feature.id === 'worldbook-profiles') return void contract.waitGlobalInitialized(WORLDBOOK_PROFILES_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开世界书开关方案失败：${error?.message || error}`, 'error'));
    if (feature.id === 'dual-worldbook') return void contract.waitGlobalInitialized(DUAL_WORLDBOOK_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开双库世界书管理失败：${error?.message || error}`, 'error'));
    if (feature.id === 'map') {
      void contract.waitGlobalInitialized(MAP_KEY, { timeoutMs: 10000 }).then(map => map.open());
      return;
    }
    if (feature.id === 'divination') return void contract.waitGlobalInitialized(DIVINATION_UI_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开占卜失败：${error?.message || error}`, 'error'));
    if (feature.id === 'original-plot-guide') return void contract.waitGlobalInitialized(ORIGINAL_PLOT_GUIDE_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开原著剧情指引失败：${error?.message || error}`, 'error'));
    if (feature.id === 'pathway-play') return renderPathwayPlay();
    if (feature.id === 'detective') return void contract.waitGlobalInitialized(DETECTIVE_CASE_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开事件真相失败：${error?.message || error}`, 'error'));
    if (feature.id === 'quick-romance') return void contract.waitGlobalInitialized(QUICK_ROMANCE_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开快速色色失败：${error?.message || error}`, 'error'));
    if (feature.id === 'custom-content') return void contract.waitGlobalInitialized(CUSTOM_CONTENT_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开自建内容生成器失败：${error?.message || error}`, 'error'));
    if (feature.id === 'random-events') return void contract.waitGlobalInitialized(RANDOM_EVENTS_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开随机事件失败：${error?.message || error}`, 'error'));
    if (feature.id === 'event-generator') return void contract.waitGlobalInitialized(EVENT_GENERATOR_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开事件词库生成失败：${error?.message || error}`, 'error'));
    if (feature.id === 'inventory') return renderInventory();
    if (feature.id === 'collection-growth') {
      const token = state.chatToken;
      return void contract.waitGlobalInitialized('cryptLord.collectionGrowthUi', { timeoutMs: 10000 })
        .then(api => token === state.chatToken && !state.disposed && api.open())
        .catch(error => notify(`打开变量增殖提醒失败：${error?.message || error}`, 'error'));
    }
    if (feature.id === 'current-clues') return void contract.waitGlobalInitialized(CURRENT_CLUES_KEY, { timeoutMs: 10000 })
      .then(api => api.open(Number.isInteger(state.current?.message_id) ? state.current.message_id : null))
      .catch(error => notify(`打开当前线索失败：${error?.message || error}`, 'error'));
    if (feature.id === 'relationships') return showRelationships();
    if (feature.id === 'archive') return showArchive();
    if (feature.id === 'abilities') return renderAbilities();
    if (feature.id === 'command') return void showQuickShortcuts();
    if (feature.id === 'source-castle') return void contract.waitGlobalInitialized(SOURCE_CASTLE_UI_KEY, { timeoutMs: 10000 }).then(api => api.open()).catch(error => notify(`打开源堡系统失败：${error?.message || error}`, 'error'));
    if (feature.hostButton) {
      afterNative.getHost()?.document?.querySelector?.(feature.hostButton)?.click?.();
      return;
    }
    if (!openModal(feature.label)) return;
    if (feature.id === 'actions') {
      const body = state.modalBody, id = state.current?.message_id, token = state.chatToken;
      const active = () => !state.disposed && state.chatToken === token && state.current?.message_id === id &&
        state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === feature.label;
      body.appendChild(element('div', 'crypt-lord-game-shell__empty', '正在读取行动选项...'));
      void contract.waitGlobalInitialized('cryptLord.actionOptions', { timeoutMs: 10000 })
        .then(service => service.createList(id, active))
        .then(list => { if (active()) body.replaceChildren(list); })
        .catch(error => { if (active()) body.replaceChildren(element('div', 'crypt-lord-game-shell__empty', `行动读取失败：${error.message}`)); });
      return;
    }
    const value = valueFor(feature, state.current);
    if (value === undefined) {
      state.modalBody.appendChild(element('div', 'crypt-lord-game-shell__empty', '当前真实 assistant 楼层尚未提供这项数据'));
      return;
    }
    renderValue(state.modalBody, value);
  }

  function pathwayFor(stat) {
    const direct = characterPanelState?.pathway ? characterPanelState.pathway(stat) : (stat.当前途径 || stat.途径);
    if (direct) return direct;
    const sequence = String(stat.当前序列 || stat.序列 || stat.位阶 || '').trim();
    for (const [name, sequences] of Object.entries(state.pathwayPool?.pathways || {})) {
      if (Array.isArray(sequences) && sequences.includes(sequence)) return name.replace(/途径$/, '').trim();
    }
    return state.current?.compatibility?.stat?.当前途径;
  }

  function loadPathways() {
    if (state.pathwayPool || state.pathwayPoolPromise) return;
    const token = state.chatToken;
    state.pathwayPoolPromise = abilityState.loadPool()
      .then(pool => {
        if (token !== state.chatToken || state.disposed) return;
        state.pathwayPool = pool;
        renderLeftPanel();
        if (state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') {
          renderPathwayPlay();
        }
      })
      .catch(error => { console.warn(`[${KEY}] 途径清单读取失败：`, error); })
      .finally(() => { if (token === state.chatToken) state.pathwayPoolPromise = null; });
  }

  function showArchive() {
    if (modules['cryptLord.characterArchiveUi']) {
      closeModal();
      return modules['cryptLord.characterArchiveUi'].open(state.current?.message_id ?? null);
    }
    notify('角色档案模块尚未加载。', 'error');
    return false;
  }

  function showRelationships() {
    if (modules['cryptLord.relationshipsUi']) {
      closeModal();
      return modules['cryptLord.relationshipsUi'].open(state.current?.message_id ?? null);
    }
    notify('人物关系模块尚未加载。', 'error');
    return false;
  }

  async function deleteAcceptedQuest(quest) {
    const messageId = state.current?.message_id;
    const archive = modules['cryptLord.characterArchiveUi'];
    if (!archive || !Number.isInteger(messageId)) { notify('角色档案模块尚未加载。', 'error'); return; }
    const expected = Object.fromEntries(['message_id', 'role', 'message', 'data', 'swipe_id']
      .map(key => [key, state.current[key]]));
    await archive.deleteQuest(messageId, quest, expected);
  }

  function renderLeftPanel() {
    if (!state.leftBody) return;
    clear(state.leftBody);
    const stat = statForCurrent();
    const name = safeText(stat.名称 || stat.姓名 || stat.name || '<User>');
    const sequence = safeText(characterPanelState?.sequence ? characterPanelState.sequence(stat) : (stat.当前序列 || stat.序列 || stat.位阶 || '普通人'));
    state.left.querySelector('.crypt-lord-game-shell__character-name').textContent = name;
    const sequenceNode = state.left.querySelector('.crypt-lord-game-shell__character-sequence');
    sequenceNode.textContent = sequence;
    sequenceNode.className = `crypt-lord-game-shell__character-sequence crypt-lord-trait-tier ${characterPanelState.tierClass(sequence)}`;

    const attributes = element('section', 'crypt-lord-game-shell__panel-section');
    attributes.appendChild(element('h3', 'crypt-lord-game-shell__section-title', '基础属性'));
    const grid = element('div', 'crypt-lord-game-shell__attribute-grid');
    ATTRIBUTE_DEFINITIONS.forEach(definition => {
      const values = characterPanelState.attribute(stat, definition.current, definition.maximum, definition.label === '运气');
      const row = element('div', 'crypt-lord-game-shell__attribute-row');
      const line = element('div', 'crypt-lord-game-shell__attribute-line');
      line.append(
        element('span', '', definition.label),
        element('strong', '', definition.label === '运气' ? String(values.maximum) : `${values.current} / ${values.maximum}`),
      );
      const track = element('span', 'crypt-lord-game-shell__attribute-track');
      const fill = element('span', 'crypt-lord-game-shell__attribute-fill');
      fill.style.width = `${values.percentage}%`;
      fill.dataset.level = values.percentage < 34 ? 'low' : values.percentage < 67 ? 'medium' : 'high';
      track.appendChild(fill);
      row.append(line, track);
      grid.appendChild(row);
    });
    attributes.appendChild(grid);

    const traits = element('section', 'crypt-lord-game-shell__panel-section');
    traits.appendChild(element('h3', 'crypt-lord-game-shell__section-title', '非凡特性'));
    const traitEntries = characterPanelState.traits(stat);
    if (!traitEntries.length) traits.appendChild(element('p', 'crypt-lord-game-shell__empty', '暂无非凡特性'));
    traitEntries.forEach(trait => {
      const detail = element('details', 'crypt-lord-game-shell__trait');
      const summary = element('summary', 'crypt-lord-game-shell__trait-summary');
      const label = element('strong', 'crypt-lord-game-shell__trait-name');
      label.append(element('span', `crypt-lord-trait-tier ${traitTierClass(trait.tier)}`, `【${trait.tier}】`),
        element('span', `crypt-lord-trait-tier ${traitTierClass(trait.tier)}`, trait.name));
      summary.append(element('span', '', '特性'), label);
      const body = element('div', 'crypt-lord-game-shell__trait-body');
      body.appendChild(element('p', '', trait.description));
      trait.bonuses.forEach(([key, value]) =>
        body.appendChild(element('p', '', `${key}：${displayValue(value)}`)));
      detail.append(summary, body);
      traits.appendChild(detail);
    });

    const equipment = element('section', 'crypt-lord-game-shell__panel-section');
    equipment.appendChild(element('h3', 'crypt-lord-game-shell__section-title', '装备/封印物'));
    const slots = element('div', 'crypt-lord-game-shell__equipment-grid');
    characterPanelState.slots(stat).forEach(slot => {
      const control = button(slot.name, 'crypt-lord-game-shell__equipment-slot', renderInventory);
      control.dataset.equipped = slot.item ? 'true' : 'false';
      control.title = slot.item ? `${slot.label} · ${slot.name} · 查看物品栏` : `${slot.label} · 查看物品栏`;
      slots.appendChild(control);
    });
    equipment.appendChild(slots);

    const tasks = element('section', 'crypt-lord-game-shell__panel-section');
    const acceptedQuests = characterPanelState.quests(stat);
    const taskTitle = element('h3', 'crypt-lord-game-shell__section-title crypt-lord-game-shell__quest-title');
    taskTitle.append(element('span', '', `${name}接受的任务`),
      element('span', 'crypt-lord-game-shell__quest-count', `${acceptedQuests.length}/10`));
    tasks.appendChild(taskTitle);
    if (acceptedQuests.length >= 10) tasks.appendChild(element('p', 'crypt-lord-game-shell__quest-warning', '任务已满 10 个，新任务将被自动清理'));
    if (!acceptedQuests.length) tasks.appendChild(element('p', 'crypt-lord-game-shell__empty', '暂无接受的任务'));
    acceptedQuests.forEach(quest => {
      const item = element('article', 'crypt-lord-game-shell__quest');
      const heading = element('div', 'crypt-lord-game-shell__quest-heading');
      heading.appendChild(element('strong', '', quest.name));
      const remove = button('', 'crypt-lord-game-shell__quest-delete', () => { void deleteAcceptedQuest(quest); });
      const trash = element('i', 'fa-solid fa-trash-can'); trash.setAttribute('aria-hidden', 'true'); remove.append(trash);
      remove.title = `删除任务「${quest.name}」`;
      remove.setAttribute('aria-label', remove.title);
      remove.disabled = modules['cryptLord.characterArchiveUi']?.status().busy === true;
      heading.appendChild(remove);
      item.appendChild(heading);
      [
        ['委托者', quest.commissioner || '无'],
        ['概述', quest.summary || '无'],
        ['完成条件', quest.condition || '无'],
        ['奖励', quest.reward || '无'],
      ].forEach(([label, value]) => {
        const line = element('div', 'crypt-lord-game-shell__quest-row');
        line.append(element('span', '', label), element('span', '', value));
        item.appendChild(line);
      });
      item.appendChild(element('div', 'crypt-lord-game-shell__quest-flags',
        `${quest.completed ? '已完成' : '未完成'} · ${quest.claimed ? '已领奖' : '未领奖'}`));
      tasks.appendChild(item);
    });
    const facts = element('section', 'crypt-lord-game-shell__panel-section');
    facts.appendChild(element('h3', 'crypt-lord-game-shell__section-title', '当前概况'));
    const list = element('dl', 'crypt-lord-game-shell__fact-list');
    const formatDisguise = raw => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return displayValue(raw);
      const active = Object.entries(raw)
        .filter(([k, v]) => k !== '$meta' && v && typeof v === 'object' && !v.是否已解除 && String(v.描述 || '').trim())
        .map(([k, v]) => `${k}：${v.描述}${v.结束时间 ? `（至 ${v.结束时间}）` : ''}`);
      return active.length ? active.join('；') : '无';
    };
    const factRows = [
      ['途径', pathwayFor(stat)],
      ['地点', stat.当前地点 ?? stat.所在地],
      ['状态', stat.当前状态],
      ['任务', stat.当前任务 ?? stat.已接受任务],
    ];
    for (const key of ['长相', '体型', '当前装扮']) {
      if (stat[key] !== undefined && stat[key] !== null && String(stat[key]).trim()) {
        factRows.push([key, stat[key]]);
      }
    }
    if (stat['临时形态与伪装'] !== undefined && stat['临时形态与伪装'] !== null) {
      factRows.push(['临时形态与伪装', formatDisguise(stat['临时形态与伪装'])]);
    }
    factRows.forEach(([label, value]) => {
      list.append(element('dt', '', label), element('dd', '', displayValue(value)));
    });
    facts.appendChild(list);
    const tools = element('div', 'crypt-lord-game-shell__left-tools');
    tools.append(
      button('编辑当前 AI', 'crypt-lord-game-shell__small-button', () => { void openEditor(); }),
      button('查看行动', 'crypt-lord-game-shell__small-button', () => showFeature(FEATURES[0])),
      button('变量修改器', 'crypt-lord-game-shell__small-button', () => { void openVariableEditor(); }),
    );
    state.leftBody.append(attributes, traits, equipment, tasks, facts, tools);
  }

  function loadPosition() {
    try {
      const saved = JSON.parse(window.localStorage?.getItem(POSITION_KEY) || 'null');
      if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) return saved;
    } catch { /* unavailable storage */ }
    return { x: 18, y: 118 };
  }

  function savePosition(position) {
    try { window.localStorage?.setItem(POSITION_KEY, JSON.stringify(position)); } catch { /* unavailable storage */ }
  }

  function installDrag(header) {
    const hostWindow = afterNative.getHost()?.window;
    let active = null;
    let moved = false;
    const position = loadPosition();
    state.left.style.left = `${position.x}px`;
    state.left.style.top = `${position.y}px`;
    const onMove = event => {
      if (!active) return;
      const x = Math.max(8, Math.min((hostWindow?.innerWidth || 1024) - 280, active.x + event.clientX - active.startX));
      const y = Math.max(8, Math.min((hostWindow?.innerHeight || 768) - 70, active.y + event.clientY - active.startY));
      state.left.style.left = `${x}px`;
      state.left.style.top = `${y}px`;
      active.last = { x, y };
      moved = true;
    };
    const onUp = () => {
      if (active?.last) savePosition(active.last);
      active = null;
      hostWindow?.removeEventListener?.('pointermove', onMove);
      hostWindow?.removeEventListener?.('pointerup', onUp);
      setTimeout(() => { moved = false; }, 0);
    };
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      active = { startX: event.clientX, startY: event.clientY, x: parseFloat(state.left.style.left) || 18, y: parseFloat(state.left.style.top) || 118, last: null };
      hostWindow?.addEventListener?.('pointermove', onMove);
      hostWindow?.addEventListener?.('pointerup', onUp, { once: true });
    });
    header.addEventListener('click', () => {
      if (moved) return;
      state.left.dataset.collapsed = state.left.dataset.collapsed === 'true' ? 'false' : 'true';
    });
    state.cleanups.push(() => {
      hostWindow?.removeEventListener?.('pointermove', onMove);
      hostWindow?.removeEventListener?.('pointerup', onUp);
    });
  }

  function installModalDrag(header, dialog) {
    const hostWindow = afterNative.getHost()?.window;
    let active = null;
    const clamp = (value, min, max) => min > max ? (min + max) / 2 : Math.max(min, Math.min(max, value));
    header.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.target?.closest?.('button')) return;
      const origin = { ...state.modalPosition };
      const rect = dialog.getBoundingClientRect();
      active = {
        x: event.clientX,
        y: event.clientY,
        origin,
        rect: { left: rect.left - origin.x, top: rect.top - origin.y, width: rect.width, height: rect.height },
      };
      header.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    header.addEventListener('pointermove', event => {
      if (!active) return;
      const width = hostWindow?.innerWidth || 1024;
      const height = hostWindow?.innerHeight || 768;
      const margin = 8;
      state.modalPosition = {
        x: clamp(active.origin.x + event.clientX - active.x, margin - active.rect.left, width - margin - (active.rect.left + active.rect.width)),
        y: clamp(active.origin.y + event.clientY - active.y, margin - active.rect.top, height - margin - (active.rect.top + active.rect.height)),
      };
      dialog.style.transform = `translate(${state.modalPosition.x}px, ${state.modalPosition.y}px)`;
    });
    header.addEventListener('pointerup', () => { active = null; });
    header.addEventListener('pointercancel', () => { active = null; });
  }

  function icon(name) {
    const node = element('i', `fa-solid fa-${name}`);
    node.setAttribute('aria-hidden', 'true');
    return node;
  }

  function iconButton(label, name, className, handler) {
    const node = button('', className, handler);
    node.title = label;
    node.setAttribute('aria-label', label);
    node.append(icon(name));
    return node;
  }

  function launcherStore(key, fallback) {
    try { return JSON.parse((afterNative.getHost()?.window || window).localStorage?.getItem(key) || 'null') ?? fallback; }
    catch { return fallback; }
  }

  function launcherSave(key, value) {
    try { (afterNative.getHost()?.window || window).localStorage?.setItem(key, JSON.stringify(value)); } catch { /* Optional storage. */ }
  }

  function setLeftHidden(hidden) {
    if (!state.left) return;
    state.left.hidden = hidden;
    launcherSave(LEFT_HIDDEN_KEY, hidden);
    state.root?.querySelector('[data-launcher-action="left"]')?.setAttribute('aria-pressed', String(!hidden));
  }

  function isQrLauncherMode() {
    return launcherStore(LAUNCHER_QR_MODE_KEY, false) === true;
  }

  function closeLauncher() {
    const dock = state.root?.querySelector('.crypt-lord-game-shell__dock');
    state.qrButton?.setAttribute('aria-expanded', 'false');
    if (!dock || dock.dataset.open !== 'true') return;
    dock.dataset.open = 'false';
    dock.querySelector('.crypt-lord-game-shell__trigger')?.setAttribute('aria-expanded', 'false');
  }

  function createLauncher() {
    const view = afterNative.getHost()?.window || window;
    const hiddenIds = new Set(root.featureToggles?.hiddenMenuIds?.() || []);
    const byId = new Map(FEATURES.filter(feature => !hiddenIds.has(feature.id)).map(feature => [feature.id, feature]));
    const dock = element('div', 'crypt-lord-game-shell__dock');
    dock.dataset.open = 'false';
    const menu = element('section', 'crypt-lord-game-shell__menu');
    menu.setAttribute('aria-label', '诡秘之主功能菜单');
    menu.setAttribute('role', 'dialog');

    const top = element('div', 'crypt-lord-game-shell__menu-top');
    const search = element('input', 'crypt-lord-game-shell__menu-search');
    Object.assign(search, { type: 'search', placeholder: '搜索功能', autocomplete: 'off' });
    search.setAttribute('aria-label', '搜索功能');
    const searchBox = element('label', 'crypt-lord-game-shell__menu-search-box');
    searchBox.append(icon('magnifying-glass'), search);
    const closeMenuBtn = iconButton('关闭功能菜单', 'xmark', 'crypt-lord-game-shell__menu-close', () => closeLauncher());
    top.append(searchBox, closeMenuBtn);

    const quick = element('div', 'crypt-lord-game-shell__menu-quick');
    const quickAction = (label, name, action, handler) => {
      const node = iconButton(label, name, 'crypt-lord-game-shell__quick-button', () => { handler(); if (action !== 'left') closeLauncher(); });
      node.dataset.launcherAction = action;
      return node;
    };
    quick.append(
      quickAction('角色面板', 'address-card', 'left', () => setLeftHidden(!state.left.hidden)),
      quickAction('变量修改器', 'sliders', 'variables', () => void openVariableEditor()),
      quickAction('重新结算本回合变量', 'rotate-right', 'retry', () => void contract.waitGlobalInitialized(VARIABLE_WORKBENCH_KEY, { timeoutMs: 10000 })
        .then(api => api.retryVariableSettlement()).catch(error => notify(`重新结算失败：${error?.message || error}`, 'error'))),
      quickAction('指令中心', 'terminal', 'command', () => void showQuickShortcuts()),
      quickAction('切换明暗主题', 'circle-half-stroke', 'theme', () => setTheme(theme() === 'light' ? 'dark' : 'light')),
      quickAction('系统设置', 'gear', 'settings', () => void showSettings()),
    );

    const list = element('div', 'crypt-lord-game-shell__menu-list');
    const recentKey = 'cryptLord.launcher.recent.v1';
    const groups = [];
    const run = feature => {
      const recent = [feature.id, ...launcherStore(recentKey, []).filter(id => id !== feature.id && byId.has(id))].slice(0, 6);
      launcherSave(recentKey, recent);
      closeLauncher();
      showFeature(feature);
    };
    const item = feature => {
      const node = button('', 'crypt-lord-game-shell__menu-button', () => run(feature));
      node.dataset.feature = feature.id;
      node.setAttribute('aria-label', feature.label);
      node.append(icon(FEATURE_ICONS[feature.id] || 'circle'), element('span', '', feature.label));
      return node;
    };
    const section = (label, name, features, key) => {
      const block = element('section', 'crypt-lord-game-shell__menu-group');
      block.dataset.group = key;
      const heading = element('h3', 'crypt-lord-game-shell__menu-heading');
      heading.append(icon(name), element('span', '', label));
      const grid = element('div', 'crypt-lord-game-shell__menu-grid');
      features.forEach(feature => grid.append(item(feature)));
      block.append(heading, grid);
      return block;
    };
    const recentBlock = element('div');
    const renderRecent = () => {
      const recent = launcherStore(recentKey, []).map(id => byId.get(id)).filter(Boolean);
      recentBlock.replaceChildren(...(recent.length ? [section('最近使用', 'clock-rotate-left', recent, 'recent')] : []));
    };
    const grouped = new Set();
    FEATURE_GROUPS.forEach(group => {
      const features = group.ids.map(id => byId.get(id)).filter(Boolean);
      features.forEach(feature => grouped.add(feature.id));
      groups.push(section(group.label, group.icon, features, group.label));
    });
    const rest = FEATURES.filter(feature => byId.has(feature.id) && !grouped.has(feature.id));
    if (rest.length) groups.push(section('其他', 'ellipsis', rest, '其他'));
    const empty = element('p', 'crypt-lord-game-shell__menu-empty', '没有匹配的功能');
    empty.hidden = true;
    list.append(recentBlock, ...groups, empty);

    const filter = () => {
      const query = search.value.trim().toLocaleLowerCase();
      recentBlock.hidden = Boolean(query);
      let visible = 0;
      for (const block of groups) {
        let count = 0;
        for (const node of block.querySelectorAll('.crypt-lord-game-shell__menu-button')) {
          const feature = byId.get(node.dataset.feature);
          const hit = !query || [feature.label, ...feature.keys, feature.id].some(text => String(text).toLocaleLowerCase().includes(query));
          node.hidden = !hit;
          if (hit) count++;
        }
        block.hidden = !count;
        visible += count;
      }
      empty.hidden = Boolean(visible);
    };
    search.addEventListener('input', filter);
    search.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        list.querySelector('.crypt-lord-game-shell__menu-group:not([hidden]) .crypt-lord-game-shell__menu-button:not([hidden])')?.click();
      }
    });
    menu.append(top, quick, list);

    const trigger = iconButton('诡秘之主功能菜单', 'gem', 'crypt-lord-game-shell__trigger', () => {});
    trigger.setAttribute('aria-expanded', 'false');
    const toggle = (pointerType = '') => {
      const open = dock.dataset.open !== 'true';
      dock.dataset.open = String(open);
      trigger.setAttribute('aria-expanded', String(open));
      state.qrButton?.setAttribute('aria-expanded', String(open));
      if (!open) return;
      renderRecent();
      search.value = '';
      filter();
      placeMenu();
      const touchLike = pointerType === 'touch' || view.matchMedia?.('(pointer: coarse)')?.matches;
      if (!touchLike) search.focus();
    };
    const menuMaxWidth = () => Math.min(380, Math.max(200, view.innerWidth - 24));
    const scriptButtonName = '诡秘菜单';
    const resolveScriptId = () => {
      try {
        return String(modules['cryptLord.hostApi']?.getScriptId?.() || root.__stage1Index?.scriptId || '').trim();
      } catch {
        return String(root.__stage1Index?.scriptId || '').trim();
      }
    };
    const findScriptButtonHost = (hostDoc, scriptId) => {
      const candidates = [];
      const addCandidate = win => {
        try {
          if (win && !candidates.includes(win)) candidates.push(win);
        } catch { /* cross-origin frame */ }
      };
      addCandidate(window);
      if (scriptId && hostDoc?.querySelectorAll) {
        for (const frame of hostDoc.querySelectorAll('iframe')) {
          try {
            const frameId = frame.getAttribute('script_id') || frame.dataset?.scriptId || '';
            if (frameId === scriptId || String(frame.id || '').endsWith(`--${scriptId}`)) {
              addCandidate(frame.contentWindow);
            }
          } catch { /* ignore */ }
        }
      }
      addCandidate(view);
      addCandidate(view?.parent);
      addCandidate(view?.top);
      return candidates.find(candidate =>
        typeof candidate?.getButtonEvent === 'function' &&
        typeof candidate?.eventOn === 'function' &&
        (typeof candidate?.updateScriptButtonsWith === 'function' || typeof candidate?.replaceScriptButtons === 'function')
      ) || null;
    };
    const findNativeScriptQrButton = hostDoc => {
      const qrBar = hostDoc?.getElementById?.('qr--bar');
      if (!qrBar || qrBar.hidden || view.getComputedStyle(qrBar).display === 'none') return null;
      return Array.from(qrBar.querySelectorAll('.qr--button')).find(node =>
        node !== state.qrButton && String(node.textContent || '').trim() === scriptButtonName
      ) || null;
    };
    const updateTreeButtonState = (scriptApi, scriptId, visible) => {
      if (!scriptId) return;
      const treeApi = [scriptApi, view?.TavernHelper, window?.TavernHelper].find(candidate =>
        typeof candidate?.getScriptTrees === 'function' && typeof candidate?.updateScriptTreesWith === 'function'
      );
      if (!treeApi) return;
      const patchNode = node => {
        if (!node || typeof node !== 'object') return false;
        if (node.type === 'folder' && Array.isArray(node.scripts)) return node.scripts.some(patchNode);
        if (node.type !== 'script' || node.id !== scriptId) return false;
        const currentButtons = Array.isArray(node.button?.buttons) ? node.button.buttons : [];
        const existing = currentButtons.find(btn => btn?.name === scriptButtonName);
        if (!visible && !existing) return false;
        const needsButtonsUpdate = visible
          ? (!existing || existing.visible !== true)
          : Boolean(existing && existing.visible !== false);
        const needsEnable = Boolean(visible && node.button?.enabled === false);
        if (!needsButtonsUpdate && !needsEnable) return false;
        const nextButtons = existing
          ? currentButtons.map(btn => (btn?.name === scriptButtonName ? { ...btn, visible: Boolean(visible) } : btn))
          : [...currentButtons, { name: scriptButtonName, visible: true }];
        node.button = { ...(node.button || {}), enabled: visible ? true : Boolean(node.button?.enabled), buttons: nextButtons };
        return true;
      };
      for (const scope of ['character', 'global', 'preset']) {
        try {
          const trees = treeApi.getScriptTrees({ type: scope });
          const hasScript = Array.isArray(trees) && trees.some(node =>
            (node?.type === 'script' && node.id === scriptId) ||
            (node?.type === 'folder' && Array.isArray(node.scripts) && node.scripts.some(item => item?.id === scriptId))
          );
          if (!hasScript) continue;
          treeApi.updateScriptTreesWith(draft => {
            if (Array.isArray(draft)) draft.some(patchNode);
            return draft;
          }, { type: scope });
          break;
        } catch { /* ignore unavailable scope */ }
      }
    };
    const syncScriptButton = visible => {
      const hostDoc = afterNative.getHost()?.document || view.document;
      const scriptId = resolveScriptId();
      const scriptApi = findScriptButtonHost(hostDoc, scriptId);
      if (!scriptApi) return false;
      if (!state.scriptMenuSub) {
        try {
          const eventName = scriptApi.getButtonEvent(scriptButtonName);
          const handler = () => toggle(view.matchMedia?.('(pointer: coarse)')?.matches ? 'touch' : 'mouse');
          const sub = scriptApi.eventOn(eventName, handler);
          state.scriptMenuSub = { scriptApi, eventName, handler, sub };
          state.cleanups.push(() => {
            if (typeof sub?.stop === 'function') sub.stop();
            else try { scriptApi.eventRemoveListener?.(eventName, handler); } catch { /* ignore */ }
            state.scriptMenuSub = null;
          });
        } catch { /* ignore */ }
      }
      try {
        const current = typeof scriptApi.getScriptButtons === 'function' ? (scriptApi.getScriptButtons() || []) : [];
        const existing = current.find(btn => btn?.name === scriptButtonName);
        if (visible || existing) {
          const needsChange = visible
            ? (!existing || existing.visible !== true)
            : Boolean(existing && existing.visible !== false);
          if (needsChange) {
            const next = existing
              ? current.map(btn => (btn?.name === scriptButtonName ? { ...btn, visible: Boolean(visible) } : btn))
              : [...current, { name: scriptButtonName, visible: true }];
            if (typeof scriptApi.replaceScriptButtons === 'function') scriptApi.replaceScriptButtons(next);
            else if (typeof scriptApi.updateScriptButtonsWith === 'function') scriptApi.updateScriptButtonsWith(() => next);
          }
        }
        updateTreeButtonState(scriptApi, scriptId, visible);
        return true;
      } catch {
        return false;
      }
    };

    // Menu opens toward whichever side of the screen has room, then clamps within viewport.
    const placeMenu = () => {
      menu.style.transform = '';
      const hostDoc = afterNative.getHost()?.document || view.document;
      const qrAnchor = state.qrButton?.isConnected ? state.qrButton : findNativeScriptQrButton(hostDoc);
      const qrActive = isQrLauncherMode() && Boolean(qrAnchor);
      if (qrActive && view.innerWidth > 640) {
        const rect = qrAnchor.getBoundingClientRect();
        const width = menuMaxWidth();
        const left = Math.max(8, Math.min(rect.left, view.innerWidth - width - 8));
        dock.style.left = `${left}px`;
        dock.style.top = `${Math.max(8, Math.min(rect.top, view.innerHeight - 8))}px`;
        dock.dataset.horizontal = 'right';
        dock.dataset.vertical = rect.top > view.innerHeight * 0.35 ? 'up' : 'down';
      } else if (!qrActive) {
        const rect = trigger.getBoundingClientRect();
        dock.dataset.horizontal = rect.left + rect.width / 2 > view.innerWidth / 2 ? 'left' : 'right';
        dock.dataset.vertical = rect.top + rect.height / 2 > view.innerHeight / 2 ? 'up' : 'down';
      }
      if (dock.dataset.open === 'true' && view.innerWidth > 640) {
        const mRect = menu.getBoundingClientRect();
        let shiftX = 0;
        let shiftY = 0;
        if (mRect.right > view.innerWidth - 8) shiftX = (view.innerWidth - 8) - mRect.right;
        if (mRect.left + shiftX < 8) shiftX = 8 - mRect.left;
        if (mRect.bottom > view.innerHeight - 8) shiftY = (view.innerHeight - 8) - mRect.bottom;
        if (mRect.top + shiftY < 8) shiftY = 8 - mRect.top;
        if (shiftX || shiftY) menu.style.transform = `translate(${Math.round(shiftX)}px, ${Math.round(shiftY)}px)`;
      }
    };
    const clampDock = () => {
      if (dock.dataset.mode === 'qr') return;
      const savedPos = launcherStore(LAUNCHER_POSITION_KEY, null);
      const rawLeft = parseFloat(dock.style.left);
      const rawTop = parseFloat(dock.style.top);
      const baseLeft = Number.isFinite(rawLeft) ? rawLeft : (Number.isFinite(savedPos?.x) ? savedPos.x : view.innerWidth - 66);
      const baseTop = Number.isFinite(rawTop) ? rawTop : (Number.isFinite(savedPos?.y) ? savedPos.y : view.innerHeight - 150);
      const x = Math.max(8, Math.min(baseLeft, Math.max(8, view.innerWidth - 56)));
      const y = Math.max(8, Math.min(baseTop, Math.max(8, view.innerHeight - 56)));
      dock.style.left = `${x}px`;
      dock.style.top = `${y}px`;
    };
    const applySavedPosition = () => {
      const saved = launcherStore(LAUNCHER_POSITION_KEY, null);
      dock.style.left = `${Number.isFinite(saved?.x) ? saved.x : view.innerWidth - 66}px`;
      dock.style.top = `${Number.isFinite(saved?.y) ? saved.y : view.innerHeight - 150}px`;
      clampDock();
    };
    applySavedPosition();
    let drag = null;
    let touchTap = null;
    let suppressToggleUntil = 0;
    const triggerToggleOnce = pointerType => {
      const now = Date.now();
      if (now < suppressToggleUntil) return;
      suppressToggleUntil = now + 850;
      toggle(pointerType);
    };
    const clearDrag = () => {
      if (!drag) return;
      if (drag.captured) {
        try { trigger.releasePointerCapture?.(drag.pointerId); } catch { /* ignore */ }
      }
      drag = null;
    };
    trigger.addEventListener('touchstart', event => {
      event.stopPropagation();
      const touch = event.changedTouches?.[0];
      if (touch) touchTap = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    }, { passive: true });
    trigger.addEventListener('touchend', event => {
      event.stopPropagation();
      const tap = touchTap;
      touchTap = null;
      if (!tap || drag?.moved || Date.now() - tap.time > 700) return;
      const touch = event.changedTouches?.[0];
      const dx = touch ? touch.clientX - tap.x : 0;
      const dy = touch ? touch.clientY - tap.y : 0;
      if (Math.hypot(dx, dy) <= 16) {
        if (event.cancelable) event.preventDefault();
        clearDrag();
        triggerToggleOnce('touch');
      }
    }, { passive: false });
    trigger.addEventListener('touchcancel', () => {
      touchTap = null;
    }, { passive: true });
    trigger.addEventListener('pointerdown', event => {
      event.stopPropagation();
      if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
      drag = {
        pointerId: event.pointerId,
        pointerType: event.pointerType || 'mouse',
        x: event.clientX,
        y: event.clientY,
        left: parseFloat(dock.style.left),
        top: parseFloat(dock.style.top),
        moved: false,
        captured: false,
      };
    });
    trigger.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      const threshold = drag.pointerType === 'touch' ? 16 : 6;
      if (!drag.moved && Math.hypot(dx, dy) <= threshold) return;
      if (!drag.moved) {
        drag.moved = true;
        touchTap = null;
        try {
          trigger.setPointerCapture?.(event.pointerId);
          drag.captured = true;
        } catch { /* ignore */ }
      }
      dock.style.left = `${drag.left + dx}px`;
      dock.style.top = `${drag.top + dy}px`;
      clampDock();
      if (dock.dataset.open === 'true') placeMenu();
    });
    trigger.addEventListener('pointerup', event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      const activeDrag = drag;
      clearDrag();
      if (activeDrag.moved) {
        suppressToggleUntil = Date.now() + 850;
        launcherSave(LAUNCHER_POSITION_KEY, { x: parseFloat(dock.style.left), y: parseFloat(dock.style.top) });
        return;
      }
      touchTap = null;
      triggerToggleOnce(activeDrag.pointerType);
    });
    trigger.addEventListener('pointercancel', event => {
      if (!drag || event.pointerId !== drag.pointerId) return;
      if (drag.moved) launcherSave(LAUNCHER_POSITION_KEY, { x: parseFloat(dock.style.left), y: parseFloat(dock.style.top) });
      clearDrag();
    });
    trigger.addEventListener('click', () => {
      if (drag?.moved) return;
      triggerToggleOnce('keyboard');
    });
    dock.append(menu, trigger);

    const removeFallbackQrDom = () => {
      state.qrButton?.remove();
      state.qrButton = null;
      state.qrWrapper?.remove();
      state.qrWrapper = null;
    };
    const unmountQrButton = () => {
      state.qrObserver?.disconnect();
      state.qrObserver = null;
      state.qrObserverTarget = null;
      if (state.qrRaf) {
        view.cancelAnimationFrame?.(state.qrRaf);
        state.qrRaf = 0;
      }
      if (state.qrVerifyTimer) {
        view.clearTimeout?.(state.qrVerifyTimer);
        state.qrVerifyTimer = 0;
      }
      removeFallbackQrDom();
    };
    const setFloatingBallVisible = show => {
      dock.dataset.mode = show ? 'ball' : 'qr';
      trigger.hidden = !show;
      trigger.style.display = show ? '' : 'none';
      if (show) applySavedPosition();
    };
    const createFallbackQrButton = hostDoc => {
      if (state.qrButton && state.qrButton.ownerDocument === hostDoc) return state.qrButton;
      state.qrButton?.remove();
      const btn = hostDoc.createElement('div');
      btn.setAttribute('role', 'button');
      btn.tabIndex = 0;
      btn.className = 'qr--button menu_button interactable crypt-lord-game-shell__qr-button';
      btn.title = '诡秘之主功能菜单';
      btn.setAttribute('aria-label', '诡秘之主功能菜单');
      btn.setAttribute('aria-expanded', String(dock.dataset.open === 'true'));
      btn.textContent = scriptButtonName;
      btn.addEventListener('click', event => {
        event.stopPropagation();
        toggle(view.matchMedia?.('(pointer: coarse)')?.matches ? 'touch' : 'mouse');
      });
      btn.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          toggle('keyboard');
        }
      });
      state.qrButton = btn;
      return btn;
    };

    const ensureQrButton = (allowDelayedFallback = true) => {
      const hostDoc = afterNative.getHost()?.document || view.document;
      if (!isQrLauncherMode()) {
        syncScriptButton(false);
        unmountQrButton();
        setFloatingBallVisible(true);
        if (dock.dataset.open === 'true') placeMenu();
        return;
      }

      const scriptApiOk = syncScriptButton(true);
      const qrBar = hostDoc.getElementById('qr--bar');
      const qrBarVisible = Boolean(qrBar && !qrBar.hidden && view.getComputedStyle(qrBar).display !== 'none');
      const nativeBtn = findNativeScriptQrButton(hostDoc);
      const nativePending = Boolean(qrBarVisible && scriptApiOk && !nativeBtn && allowDelayedFallback);

      if (nativeBtn || nativePending) {
        removeFallbackQrDom();
        if (nativePending && !state.qrVerifyTimer) {
          state.qrVerifyTimer = view.setTimeout(() => {
            state.qrVerifyTimer = 0;
            if (!state.disposed && isQrLauncherMode() && !findNativeScriptQrButton(hostDoc)) {
              ensureQrButton(false);
            }
          }, 220);
        }
      } else {
        const btn = createFallbackQrButton(hostDoc);
        const sendForm = hostDoc.getElementById('send_form');
        const nonQr = hostDoc.getElementById('nonQRFormItems');
        const sendTextarea = hostDoc.getElementById('send_textarea');
        if (qrBarVisible) {
          const existingRow = Array.from(qrBar.querySelectorAll('.qr--buttons'))
            .filter(el => !el.classList.contains('crypt-lord-game-shell__qr-bar') && view.getComputedStyle(el).display !== 'none')
            .at(-1);
          if (existingRow) {
            if (state.qrWrapper) {
              state.qrWrapper.remove();
              state.qrWrapper = null;
            }
            if (btn.parentElement !== existingRow) existingRow.appendChild(btn);
          } else {
            if (!state.qrWrapper || !state.qrWrapper.classList.contains('qr--buttons') || state.qrWrapper.ownerDocument !== hostDoc) {
              state.qrWrapper?.remove();
              const row = hostDoc.createElement('div');
              row.className = 'qr--buttons';
              state.qrWrapper = row;
            }
            if (btn.parentElement !== state.qrWrapper) state.qrWrapper.appendChild(btn);
            if (state.qrWrapper.parentElement !== qrBar) qrBar.appendChild(state.qrWrapper);
          }
        } else {
          const hostContainer = nonQr?.parentElement || sendForm || sendTextarea?.closest('form') || hostDoc.getElementById('form_sheld');
          if (hostContainer) {
            if (!state.qrWrapper || !state.qrWrapper.classList.contains('crypt-lord-game-shell__qr-bar') || state.qrWrapper.ownerDocument !== hostDoc) {
              state.qrWrapper?.remove();
              const bar = hostDoc.createElement('div');
              bar.className = 'crypt-lord-game-shell__qr-bar';
              state.qrWrapper = bar;
            }
            if (btn.parentElement !== state.qrWrapper) state.qrWrapper.appendChild(btn);
            const anchor = nonQr?.parentElement === hostContainer ? nonQr
              : (sendForm?.parentElement === hostContainer ? sendForm
                : (sendTextarea?.parentElement === hostContainer ? sendTextarea : null));
            if (state.qrWrapper.parentElement !== hostContainer || (anchor && state.qrWrapper.nextSibling !== anchor)) {
              hostContainer.insertBefore(state.qrWrapper, anchor);
            }
          }
        }
      }

      if (qrBar && view.MutationObserver && state.qrObserverTarget !== qrBar) {
        state.qrObserver?.disconnect();
        const scheduleSync = () => {
          if (state.disposed || state.qrRaf) return;
          state.qrRaf = (view.requestAnimationFrame || (fn => setTimeout(fn, 16)))(() => {
            state.qrRaf = 0;
            if (!state.disposed) ensureQrButton();
          });
        };
        const observer = new view.MutationObserver(() => {
          if (!isQrLauncherMode()) return;
          const nativeNow = findNativeScriptQrButton(hostDoc);
          const visibleNow = Boolean(!qrBar.hidden && view.getComputedStyle(qrBar).display !== 'none');
          if (nativeNow && state.qrButton) {
            scheduleSync();
            return;
          }
          if (!nativeNow && !state.qrButton?.isConnected) {
            scheduleSync();
            return;
          }
          if (state.qrButton && visibleNow !== qrBar.contains(state.qrButton)) scheduleSync();
        });
        observer.observe(qrBar, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
        state.qrObserver = observer;
        state.qrObserverTarget = qrBar;
      }

      const hasMountedAnchor = Boolean(findNativeScriptQrButton(hostDoc)?.isConnected || state.qrButton?.isConnected || nativePending);
      setFloatingBallVisible(!hasMountedAnchor);
      if (dock.dataset.open === 'true') placeMenu();
    };
    state.syncQrLauncher = ensureQrButton;
    ensureQrButton();
    if (!isQrLauncherMode()) syncScriptButton(false);

    const onKey = event => {
      if (event.key === 'Escape' && dock.dataset.open === 'true') {
        event.preventDefault();
        closeLauncher();
        const hostDoc = afterNative.getHost()?.document || view.document;
        const focusTarget = isQrLauncherMode()
          ? (state.qrButton?.isConnected ? state.qrButton : (findNativeScriptQrButton(hostDoc) || trigger))
          : trigger;
        focusTarget.focus?.();
      }
    };
    const onPointer = event => {
      if (dock.dataset.open !== 'true') return;
      const hostDoc = afterNative.getHost()?.document || view.document;
      const nativeBtn = findNativeScriptQrButton(hostDoc);
      if (dock.contains(event.target) || state.qrButton?.contains(event.target) || (nativeBtn && nativeBtn.contains(event.target))) return;
      closeLauncher();
    };
    const onResize = () => { clampDock(); placeMenu(); };
    view.addEventListener('keydown', onKey);
    view.document.addEventListener('pointerdown', onPointer, true);
    view.addEventListener('resize', onResize);
    state.cleanups.push(() => {
      unmountQrButton();
      state.qrObserverTarget = null;
      state.syncQrLauncher = null;
      view.removeEventListener('keydown', onKey);
      view.document.removeEventListener('pointerdown', onPointer, true);
      view.removeEventListener('resize', onResize);
    });
    return dock;
  }

  function createShell() {
    const host = afterNative.getHost();
    if (!host?.document?.body || state.root) return false;
    const shell = element('div', 'crypt-lord-game-shell crypt-lord-original-ui');
    shell.dataset.theme = theme();
    host.document.documentElement?.setAttribute('data-crypt-lord-theme', shell.dataset.theme);
    const left = element('section', 'crypt-lord-game-shell__left');
    const header = element('header', 'crypt-lord-game-shell__left-header');
    const identity = element('div', 'crypt-lord-game-shell__identity');
    identity.append(
      element('strong', 'crypt-lord-game-shell__character-name', '<User>'),
      element('span', 'crypt-lord-game-shell__character-sequence', '普通人'),
    );
    const hideLeft = iconButton('隐藏角色面板', 'xmark', 'crypt-lord-game-shell__left-hide', event => {
      event.stopPropagation();
      setLeftHidden(true);
    });
    hideLeft.addEventListener('pointerdown', event => event.stopPropagation());
    header.append(identity, hideLeft);
    const body = element('div', 'crypt-lord-game-shell__left-body');
    left.append(header, body);
    // Drag setup reads the panel's saved inline position immediately.
    state.left = left;
    left.hidden = launcherStore(LEFT_HIDDEN_KEY, false) === true;
    installDrag(header);

    const dock = createLauncher();
    const menu = dock.querySelector('.crypt-lord-game-shell__menu');
    dock.querySelector('[data-launcher-action="left"]')?.setAttribute('aria-pressed', String(!left.hidden));

    const modal = element('section', 'crypt-lord-game-shell__modal');
    modal.setAttribute('data-open', 'false');
    const dialog = element('div', 'crypt-lord-game-shell__dialog');
    dialog.tabIndex = -1;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.addEventListener('keydown', event => {
      if (state.modalTitle?.textContent !== '战斗系统') return;
      if (event.key === 'Escape') { event.preventDefault(); closeModal(); }
      if (event.key !== 'Tab') return;
      const nodes = [...dialog.querySelectorAll('button, input, textarea, select, summary')]
        .filter(node => !node.disabled && node.getClientRects().length);
      const first = nodes[0], last = nodes.at(-1), focus = dialog.ownerDocument.activeElement;
      if (!first) { event.preventDefault(); dialog.focus(); }
      else if (event.shiftKey && (focus === first || focus === dialog)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (focus === last || focus === dialog)) { event.preventDefault(); first.focus(); }
    });
    const modalHeader = element('header', 'crypt-lord-game-shell__dialog-header');
    const modalTitle = element('strong', 'crypt-lord-game-shell__dialog-title', '诡秘之主');
    modalHeader.append(modalTitle, button('×', 'crypt-lord-game-shell__dialog-close', closeModal));
    const modalBody = element('div', 'crypt-lord-game-shell__dialog-body');
    dialog.append(modalHeader, modalBody);
    installModalDrag(modalHeader, dialog);
    modal.appendChild(dialog);
    modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });

    const commandLayoutValue = commandLayout();
    // The command center now opens from the launcher; this hidden anchor keeps focus/return logic intact.
    const commandBall = element('button', 'crypt-lord-game-shell__command-ball', '指令');
    commandBall.hidden = true;
    commandBall.type = 'button';
    commandBall.title = '指令中心';
    commandBall.style.left = `${commandLayoutValue.ball.x}px`;
    commandBall.style.top = `${commandLayoutValue.ball.y}px`;
    const commandPanel = element('section', 'crypt-lord-game-shell__command-panel');
    commandPanel.dataset.open = 'false';
    commandPanel.setAttribute('aria-label', '指令中心');
    commandPanel.setAttribute('role', 'dialog');
    commandPanel.setAttribute('aria-modal', 'true');
    commandPanel.tabIndex = -1;
    commandPanel.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const nodes = [...commandPanel.querySelectorAll('button, input, textarea')].filter(node => !node.disabled && node.getClientRects().length);
      const first = nodes[0], last = nodes.at(-1), focus = (afterNative.getHost()?.document || document).activeElement;
      if (!first) { event.preventDefault(); commandPanel.focus(); }
      else if (event.shiftKey && (focus === first || focus === commandPanel)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (focus === last || focus === commandPanel)) { event.preventDefault(); first.focus(); }
    });
    Object.assign(commandPanel.style, {
      left: `${commandLayoutValue.panel.x}px`,
      top: `${commandLayoutValue.panel.y}px`,
      width: `${commandLayoutValue.panel.width}px`,
      height: `${commandLayoutValue.panel.height}px`,
    });
    const commandHeader = element('header', 'crypt-lord-game-shell__command-header');
    commandHeader.append(
      element('strong', '', '指令中心'),
      button('×', 'crypt-lord-game-shell__dialog-close', closeCommandPanel),
    );
    commandHeader.lastChild.title = '关闭指令中心';
    const commandBody = element('div', 'crypt-lord-game-shell__command-body');
    const commandGrip = element('i', 'crypt-lord-game-shell__command-resize');
    commandGrip.title = '拖动调整窗口大小';
    commandPanel.append(commandHeader, commandBody, commandGrip);
    shell.append(left, dock, commandBall, commandPanel, modal);
    host.document.body.appendChild(shell);
    state.root = shell;
    state.leftBody = body;
    state.menu = menu;
    state.modal = modal;
    state.modalTitle = modalTitle;
    state.modalBody = modalBody;
    state.modalDialog = dialog;
    state.commandBall = commandBall;
    state.commandPanel = commandPanel;
    state.commandBody = commandBody;
    bindCommandDrag(commandHeader, commandGrip);
    clampCommandLayout();
    return true;
  }

  function displayedAssistantFallback() {
    const document = afterNative.getHost()?.document;
    const rows = Array.from(document?.querySelectorAll?.('#chat .mes[mesid], .mes[mesid]') || []);
    const assistants = rows
      .filter(row => row.getAttribute?.('is_user') === 'false' || row.dataset?.isUser === 'false')
      .map(row => ({ row, message_id: Number(row.getAttribute('mesid')) }))
      .filter(entry => Number.isInteger(entry.message_id))
      .sort((left, right) => left.message_id - right.message_id);
    const latest = assistants[assistants.length - 1];
    if (!latest) return null;
    return {
      message_id: latest.message_id,
      role: 'assistant',
      message: displayedText(afterNative.getMessageTextElement?.(latest.row) || latest.row),
      data: {},
      messageElement: afterNative.getMessageTextElement?.(latest.row) || latest.row,
    };
  }

  function displayedMessageElement(messageId) {
    if (!Number.isInteger(Number(messageId))) return null;
    const fromHost = afterNative.getMessageTextElement?.(afterNative.getDisplayedMessageElement?.(messageId));
    if (fromHost) return fromHost;
    const document = afterNative.getHost()?.document;
    const row = Array.from(document?.querySelectorAll?.('#chat .mes[mesid], .mes[mesid]') || [])
      .find(node => node.getAttribute?.('mesid') === String(messageId));
    return afterNative.getMessageTextElement?.(row) || row || null;
  }

  async function refresh() {
    if (state.disposed) return false;
    const token = ++state.refreshToken;
    const previousId = state.current?.message_id;
    const messages = await afterNative.listAssistantMessages();
    if (state.disposed || token !== state.refreshToken) return false;
    const displayed = displayedAssistantFallback();
    const stored = messages.length ? messages[messages.length - 1] : null;
    // Chat-change events can arrive before SillyTavern has hydrated getChatMessages.
    // Keep its structured data, while using the rendered assistant floor as text fallback.
    const current = stored
      ? {
        ...displayed,
        ...stored,
        message: messageText(stored) || displayed?.message || '',
        data: record(stored.data) ? stored.data : displayed?.data || {},
      }
      : displayed;
    const messageElement = displayedMessageElement(current?.message_id) || current?.messageElement || null;
    state.current = current ? { ...current, compatibility: compatibilityFor(current, messageElement) } : null;
    if (previousId !== state.current?.message_id) {
      if (Number.isInteger(previousId)) {
        state.battleEpoch++; state.battleBusy = false; state.battleWriting = false;
        state.battleInvalid = true; state.battlePending = null; state.battleAutoPaused = true;
        cancelBattleAuto();
      }
      state.mysterySummaries = null;
      state.mysteryResult = '';
      state.scrollView = 'list';
      state.scrollEditId = '';
      state.scrollDraft = null;
      state.scrollResults = null;
      state.shamanPlace = '';
      state.shamanMaterials = {};
    }
    renderLeftPanel();
    if (state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
    if (state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '战斗系统') void renderBattleSystem();
    if (state.current?.data?.stat_data && !state.pathwayPool) loadPathways();
    return Boolean(state.current);
  }

  function watchDisplayedFloors() {
    const hostDocument = afterNative.getHost()?.document;
    const chat = hostDocument?.querySelector?.('#chat');
    if (!chat || typeof MutationObserver !== 'function') return;
    // 只关心楼层增删和身份变化；流式输出和其他模块挂载的 UI 不触发整段聊天重读。
    let timer = null;
    const refreshSoon = () => {
      if (timer !== null || state.disposed || state.battleGenerating) return;
      timer = setTimeout(() => {
        timer = null;
        void refresh();
      }, 250);
    };
    const isFloor = node => node?.nodeType === 1 && (node.matches?.('.mes') || Boolean(node.querySelector?.(':scope > .mes')));
    const observer = new MutationObserver(records => {
      if (records.some(item => item.type === 'attributes' ||
        item.target === chat && [...item.addedNodes, ...item.removedNodes].some(isFloor))) refreshSoon();
    });
    observer.observe(chat, { childList: true, subtree: true, attributes: true, attributeFilter: ['mesid', 'is_user'] });
    state.cleanups.push(() => {
      observer.disconnect();
      if (timer !== null) clearTimeout(timer);
      timer = null;
    });
  }

  function bind(name, handler) {
    const subscription = afterNative.bindEvent(name, handler);
    if (subscription?.stop) state.subscriptions.push(subscription);
  }

  function mount() {
    if (state.disposed || !createShell()) return Boolean(state.root);
    const hostWindow = afterNative.getHost()?.window;
    const openSettlementSettings = () => { void showSettings(); };
    hostWindow?.addEventListener?.('cryptLord:open-variable-settlement-settings', openSettlementSettings);
    state.cleanups.push(() => hostWindow?.removeEventListener?.('cryptLord:open-variable-settlement-settings', openSettlementSettings));
    const updateConsumedShortcuts = () => {
      if (!state.disposed && state.commandPanel?.dataset.open === 'true' &&
        !state.commandPanel.hasAttribute('aria-busy') && !state.commandDraft) void showQuickShortcuts();
    };
    const commandEscape = event => {
      if (event.key === 'Escape' && state.commandPanel?.dataset.open === 'true' &&
        state.commandPanel.contains(hostWindow.document.activeElement)) {
        event.preventDefault();
        closeCommandPanel();
        state.commandBall?.focus();
      }
    };
    hostWindow?.addEventListener?.('cryptLord:quick-shortcuts-consumed', updateConsumedShortcuts);
    hostWindow?.addEventListener?.('keydown', commandEscape);
    state.cleanups.push(() => {
      hostWindow?.removeEventListener?.('cryptLord:quick-shortcuts-consumed', updateConsumedShortcuts);
      hostWindow?.removeEventListener?.('keydown', commandEscape);
    });
    const events = afterNative.tavernEvents();
    if (events) {
      bind(events.GENERATION_STARTED, (type, options, dryRun) => {
        if (['quiet', 'quiet_prompt', 'dryRun'].includes(type) || dryRun || options?.dryRun || options?.quiet_prompt) return;
        if (state.commandPanel?.dataset.open === 'true') closeCommandPanel();
        state.battleEpoch++;
        state.battleGenerating = true;
        state.battleBusy = false; state.battleWriting = false; state.battleInvalid = true;
        cancelBattleAuto();
        updateBattleControls();
      });
      const endBattleGeneration = () => {
        state.battleGenerating = false;
        if (state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '战斗系统')
          void renderBattleSystem();
      };
      bind(events.GENERATION_ENDED, endBattleGeneration);
      bind(events.GENERATION_STOPPED, endBattleGeneration);
      bind(events.CHARACTER_MESSAGE_RENDERED, () => { void refresh(); });
      bind(events.MESSAGE_UPDATED, () => { void refresh(); });
      bind(events.MESSAGE_DELETED, () => { void refresh(); });
      bind(events.CHAT_CHANGED, () => {
        if (state.modalTitle?.textContent === '战斗系统') closeModal(true);
        closeCommandPanel();
        state.commandDraft = null;
        cancelBattleAuto();
        state.battleAutoSteps = 0;
        state.battleAutoPaused = false;
        modules[GAME_AUDIO_KEY]?.stop();
        delete state.modal?.dataset.audioActive;
        state.chatToken++;
        state.battleGenerating = false;
        state.pathwayPool = null;
        state.pathwayPoolPromise = null;
        state.mysterySummaries = null;
        state.mysteryResult = '';
        state.scrollView = 'list';
        state.scrollEditId = '';
        state.scrollDraft = null;
        state.scrollResults = null;
        state.shamanPlace = '';
        state.shamanMaterials = {};
        state.arbiterDraft = null;
        state.arbiterResult = '';
        state.grazingDraft = null;
        state.grazingCandidate = '';
        state.grazingResult = '';
        state.readerDraft = null;
        state.readerCandidate = '';
        state.readerResult = '';
        state.readerEditSlot = 1;
        state.readerLearningSlot = 1;
        state.reenactDraft = null;
        state.reenactResult = '';
        state.reenactSlot = 1;
        state.syncQrLauncher?.();
        void refresh();
      });
    }
    watchDisplayedFloors();
    void refresh();
    return true;
  }

  const api = Object.freeze({
    status() {
      return Object.freeze({ key: KEY, ready: !state.disposed && Boolean(state.root), messageId: state.current?.message_id ?? null, menuItems: FEATURES.length });
    },
    mount,
    refresh,
    openSettings: showSettings,
    getQrLauncherMode: isQrLauncherMode,
    setQrLauncherMode(enabled) {
      launcherSave(LAUNCHER_QR_MODE_KEY, Boolean(enabled));
      closeLauncher();
      state.syncQrLauncher?.();
      return isQrLauncherMode();
    },
    dispose() {
      if (state.disposed) return true;
      cancelBattleAuto();
      state.battleAudio?.dispose();
      state.disposed = true;
      state.battlePending = null;
      state.commandLoadToken++;
      state.commandCapture = null;
      state.commandDraft = null;
      state.subscriptions.forEach(subscription => { try { subscription.stop(); } catch { /* idempotent */ } });
      state.subscriptions = [];
      state.cleanups.forEach(cleanup => { try { cleanup(); } catch { /* idempotent */ } });
      state.cleanups = [];
      state.root?.remove?.();
      state.root = null;
      state.commandBall = null;
      state.commandPanel = null;
      state.commandBody = null;
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
      return true;
    },
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  mount();
})();
