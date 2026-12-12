(() => {
  'use strict';

  const VERSION = 'stage1-1.1.0';
  const PUBLIC_BASE_URL = 'https://ts-plugin.pages.dev/guimizhizhu_ui/';
  const RESOURCE_TIMEOUT_MS = 30000;
  const PREFETCH_CONCURRENCY = 16;
  const LOG_PREFIX = `[CryptLordLoader:${VERSION}]`;
  const root = (window.cryptLord = window.cryptLord || {});

  // 同一轮加载只允许一个执行者；失败后重新执行 loader.js 会创建全新批次与 ready Promise。
  if (root.loader?.status === 'loading' || root.loader?.status === 'ready') return;
  const instanceId = root.__stage1Index?.instanceId || `loader_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  function getDebug() {
    const debug = root.debug;
    return debug && typeof debug.event === 'function' ? debug : null;
  }

  function debugEvent(category, action, details, level = 'info') {
    try {
      getDebug()?.event(category, 'cryptLord.loader', action, details, level);
    } catch {
      // Diagnostics must never affect resource loading.
    }
  }

  function detectBaseUrl() {
    const current = document.currentScript?.src;
    const discovered = Array.from(document.scripts)
      .map(script => script.src)
      .find(src => /\/guimizhizhu_ui\/loader\.js(?:[?#]|$)/.test(src));
    try {
      return new URL('./', current || discovered || PUBLIC_BASE_URL).href;
    } catch {
      return PUBLIC_BASE_URL;
    }
  }

  function validateMethods(label, api, methods) {
    if (!api || !methods.every(method => typeof api[method] === 'function')) {
      throw new Error(`${label} 未注册预期API形状(${methods.join(', ')})`);
    }
    return api;
  }

  const baseUrl = detectBaseUrl();
  const scriptId = String(document.currentScript?.dataset?.cryptLordScriptId || root.__stage1Index?.scriptId || root.__stage1ScriptId || '').trim();
  const cacheVersion = (() => {
    try { return new URL(document.currentScript?.src || location.href).searchParams.get('v'); } catch { return null; }
  })();
  const cssResources = [
    'shared/styles.css',
    'modules/native-floor-editor/style.css',
    'modules/generation-repair/style.css',
    'modules/action-options/style.css',
    'modules/native-floor-status-bar/style.css',
    'modules/world-map/style.css',
    'modules/theater-console/style.css',
    'modules/floating-variable-workbench/style.css',
    'modules/ai-context-config/style.css',
    'modules/system-settings/style.css',
    'modules/appearance/style.css',
    'modules/response-inspector/style.css',
    'modules/organization-console/style.css',
    'modules/domain-console/style.css',
    'modules/domain-affairs/style.css',
    'modules/domain-campaign/style.css',
    'modules/war-replay/style.css',
    'modules/war-sandbox/style.css',
    'modules/dlc-manager/style.css',
    'modules/worldbook-toggle-profiles/style.css',
    'modules/dual-worldbook/style.css',
    'modules/custom-content/style.css',
    'modules/random-events/style.css',
    'modules/event-generator/style.css',
    'modules/detective-case/style.css',
    'modules/quick-romance/style.css',
    'modules/divination/style.css',
    'modules/original-plot-guide/style.css',
    'modules/collection-growth/style.css',
    'modules/world-report/style.css',
    'modules/cashflow/style.css',
    'modules/attribute-recalculation/style.css',
    'modules/npc-progression/style.css',
    'modules/current-clues/style.css',
    'modules/inventory/style.css',
    'modules/abilities/style.css',
    'modules/relationships/style.css',
    'modules/character-archive/style.css',
    'modules/marionette/style.css',
    'modules/source-castle/style.css',
    'modules/game-shell/style.css',
    'modules/judgment/style.css',
    'modules/story-style/style.css',
    'shared/unified-theme.css',
  ];
  const scriptResources = [
    {
      path: 'shared/contract.js',
      key: 'contract',
      validate: api =>
        validateMethods('window.cryptLord.contract', api, [
          'initializeGlobal',
          'waitGlobalInitialized',
          'releaseGlobal',
          'cancelWaiters',
          'reset',
        ]),
    },
    {
      path: 'shared/debug.js',
      key: 'cryptLord.debug',
      validate: api => {
        validateMethods('cryptLord.debug', api, ['isEnabled', 'setEnabled', 'event', 'status', 'snapshot', 'dispose']);
        return validateMethods('cryptLord.debug.panel', api.panel, ['mount', 'unmount', 'toggle', 'copy', 'clear']);
      },
    },
    {
      path: 'shared/host-api.js',
      key: 'cryptLord.hostApi',
      validate: api => validateMethods('cryptLord.hostApi', api, [
        'status',
        'getChatMessages',
        'getLatestAssistantMessage',
        'createChatMessages',
        'setChatMessages',
        'deleteChatMessages',
        'generate',
        'generateRaw',
        'getModelList',
        'getVariables',
        'replaceVariables',
        'updateVariablesWith',
        'getCharWorldbookNames',
        'getWorldbook',
        'waitForMvu',
        'dispose',
      ]),
    },
    {
      path: 'shared/lifecycle.js',
      key: 'cryptLord.lifecycle',
      validate: api => validateMethods('cryptLord.lifecycle', api, ['status', 'createScope', 'dispose']),
    },
    {
      path: 'shared/save-recovery.js',
      key: 'cryptLord.saveRecovery',
      validate: api => validateMethods('cryptLord.saveRecovery', api, ['status', 'create', 'createChecked', 'dispose']),
    },
    {
      path: 'shared/after-native-host.js',
      key: 'cryptLord.afterNativeHost',
      validate: api => validateMethods('cryptLord.afterNativeHost', api, [
        'status',
        'resolveHost',
        'getHost',
        'getDisplayedMessageElement',
        'createElement',
        'mount',
        'unmount',
        'clearMessage',
        'clearAll',
        'readChatMessages',
        'listAssistantMessages',
        'tavernEvents',
        'bindEvent',
        'dispose',
      ]),
    },
    {
      path: 'prompts/context-builder.js',
      key: 'cryptLord.contextBuilder',
      validate: api => validateMethods('cryptLord.contextBuilder', api, ['status', 'register', 'build', 'dispose']),
    },
    {
      path: 'core/native-floor-source.js',
      key: 'cryptLord.nativeFloorSource',
      validate: api => validateMethods('cryptLord.nativeFloorSource', api, ['status', 'read', 'assert', 'assertIdentity', 'floorSignature', 'writeDependencies', 'transaction', 'dispose']),
    },
    {
      path: 'core/state-store.js',
      key: 'cryptLord.stateStore',
      validate: api => validateMethods('cryptLord.stateStore', api, ['status', 'findLatestAssistant', 'readAssistantData', 'readMessageData', 'readMessage', 'previewAssistantData', 'writeAssistantData', 'writeAssistantMessage', 'dispose']),
    },
    {
      path: 'core/response-normalizer.js',
      key: 'cryptLord.responseNormalizer',
      validate: api => validateMethods('cryptLord.responseNormalizer', api, ['status', 'normalize', 'maskHidden', 'tagSpans', 'extractActions', 'extractLegacyActions', 'actionsForFloor', 'dispose']),
    },
    {
      path: 'core/response-inspector.js',
      key: 'cryptLord.responseInspector',
      validate: api => validateMethods('cryptLord.responseInspector', api, ['status', 'parse', 'project', 'chooseTab', 'captureVariable', 'load', 'dispose']),
    },
    {
      path: 'core/world-report.js',
      key: 'cryptLord.worldReport',
      validate: api => validateMethods('cryptLord.worldReport', api, ['status', 'project', 'load', 'scan', 'dispose']),
    },
    {
      path: 'core/cashflow.js',
      key: 'cryptLord.cashflow',
      validate: api => validateMethods('cryptLord.cashflow', api, ['status', 'parseAmount', 'delta', 'normalize', 'collect', 'totals', 'project', 'settle', 'load', 'scan', 'dispose']),
    },
    {
      path: 'core/attribute-recalculation.js',
      key: 'cryptLord.attributeRecalculation',
      validate: api => validateMethods('cryptLord.attributeRecalculation', api, ['status', 'calculate', 'details', 'reconcileStat', 'apply', 'busyBattle', 'load', 'commit', 'dispose']),
    },
    {
      path: 'core/player-progression.js',
      key: 'cryptLord.playerProgression',
      validate: api => validateMethods('cryptLord.playerProgression', api, ['status', 'defaults', 'settle', 'finalize', 'prepare', 'signature', 'assertPrepared', 'readSettings', 'saveSettings', 'dispose']),
    },
    {
      path: 'core/npc-progression.js',
      key: 'cryptLord.npcProgression',
      validate: api => validateMethods('cryptLord.npcProgression', api, ['status', 'settle', 'prepare', 'assertPrepared', 'adopt', 'load', 'commit', 'dispose']),
    },
    {
      path: 'core/character-extraction.js',
      key: 'cryptLord.characterExtraction',
      validate: api => validateMethods('cryptLord.characterExtraction', api, ['status', 'readConfig', 'saveConfig', 'beginConfig', 'prepare', 'begin', 'commit', 'prepareTurn', 'completeTurn', 'dispose']),
    },
    {
      path: 'core/collection-growth.js',
      key: 'cryptLord.collectionGrowth',
      validate: api => validateMethods('cryptLord.collectionGrowth', api, ['status', 'load', 'saveConfig', 'acknowledge', 'beginConfig', 'beginAcknowledgement', 'observe', 'subscribe', 'dispose']),
    },
    {
      path: 'core/generation-quality.js',
      key: 'cryptLord.generationQuality',
      validate: api => validateMethods('cryptLord.generationQuality', api, ['status', 'readSnapshot', 'saveSettings', 'diagnose', 'inspect', 'dispose']),
    },
    {
      path: 'core/world-map.js',
      key: 'cryptLord.worldMapState',
      validate: api => validateMethods('cryptLord.worldMapState', api, ['status', 'defaults', 'load', 'loadView', 'readPosition', 'correct', 'marker', 'lod', 'zoom', 'dispose']),
    },
    {
      path: 'core/native-settlement.js',
      key: 'cryptLord.nativeSettlement',
      validate: api => validateMethods('cryptLord.nativeSettlement', api, ['status', 'apply', 'prepare', 'assertPrepared', 'adopt', 'gameMinutes', 'dispose']),
    },
    {
      path: 'core/variable-patch.js',
      key: 'cryptLord.variablePatch',
      validate: api => validateMethods('cryptLord.variablePatch', api, ['status', 'controlText', 'commands', 'commandPath', 'apply', 'dispose']),
    },
    {
      path: 'core/ai-context-config.js',
      key: 'cryptLord.aiContextConfig',
      validate: api => validateMethods('cryptLord.aiContextConfig', api, ['status', 'normalize', 'allPaths', 'patternMatches', 'isHidden', 'isLocked', 'affectsLocked', 'invalidFields', 'filterData', 'readConfig', 'readSnapshot', 'saveConfig', 'dispose']),
    },
    {
      path: 'core/variable-settlement-api.js',
      key: 'cryptLord.variableSettlementApi',
      validate: api => validateMethods('cryptLord.variableSettlementApi', api, ['status', 'readSettings', 'readSnapshot', 'saveSettings', 'getModelList', 'settle', 'repair', 'retryTurn', 'readFloorSource', 'assertFloorSource', 'assertResult', 'dispose']),
    },
    {
      path: 'core/variable-workbench-state.js',
      key: 'cryptLord.variableWorkbenchState',
      validate: api => validateMethods('cryptLord.variableWorkbenchState', api, ['status', 'load', 'mutate', 'changes', 'applyPatch', 'recovered', 'prepareCommit', 'commit', 'repair', 'retry', 'dispose']),
    },
    {
      path: 'core/item-forge-reference.js',
      key: 'cryptLord.itemForgeReference',
      validate: api => validateMethods('cryptLord.itemForgeReference', api, ['status', 'create', 'dispose']),
    },
    {
      path: 'core/item-forge.js',
      key: 'cryptLord.itemForge',
      validate: api => validateMethods('cryptLord.itemForge', api, ['status', 'loadConfigs', 'parseRank', 'baseValue', 'cost', 'roll', 'apply', 'isEquipped', 'unequip', 'traits', 'load', 'prepareOperation', 'commitOperation', 'inspectOperation', 'operationStatus', 'dispose']),
    },
    {
      path: 'core/item-derivation-reference.js',
      key: 'cryptLord.itemDerivationReference',
      validate: api => validateMethods('cryptLord.itemDerivationReference', api, ['status', 'create', 'dispose']),
    },
    {
      path: 'core/item-derivation.js',
      key: 'cryptLord.itemDerivation',
      validate: api => validateMethods('cryptLord.itemDerivation', api, ['status', 'settle', 'prepare', 'assertPrepared', 'load', 'commit', 'begin', 'adopt', 'loadRules', 'assertRules', 'itemSignature', 'dispose']),
    },
    {
      path: 'core/equipment-state.js',
      key: 'cryptLord.equipmentState',
      validate: api => validateMethods('cryptLord.equipmentState', api, ['status', 'apply', 'dispose']),
    },
    {
      path: 'core/character-panel-state.js',
      key: 'cryptLord.characterPanelState',
      validate: api => validateMethods('cryptLord.characterPanelState', api, ['status', 'attribute', 'traits', 'slots', 'quests', 'tierClass', 'rarityClass', 'removeQuest', 'normalizeQuests', 'archive', 'load', 'begin', 'commit', 'dispose']),
    },
    {
      path: 'core/pathway-play-state.js',
      key: 'cryptLord.pathwayPlayState',
      validate: api => validateMethods('cryptLord.pathwayPlayState', api, [
        'status', 'resolvePathway', 'getPlayData', 'addMarionette', 'toggleMarionetteActive',
        'addGrazedSoul', 'toggleGrazedSoulActive', 'addConstruct', 'addMarauderClone', 'formatActionPrompt', 'dispose',
      ]),
    },
    {
      path: 'core/audience-imagination.js',
      key: 'cryptLord.audienceImagination',
      validate: api => validateMethods('cryptLord.audienceImagination', api, [
        'status', 'gate', 'canonical', 'stored', 'resolve', 'validate',
        'save', 'separate', 'sync', 'npcProjection', 'dispose',
      ]),
    },
    {
      path: 'core/grazing-state.js',
      key: 'cryptLord.grazingState',
      validate: api => validateMethods('cryptLord.grazingState', api, [
        'status', 'rank', 'capacity', 'activeCap', 'switchCost', 'playOf', 'soulsOf', 'namesOf',
        'candidates', 'parseVerdict', 'certify', 'capture', 'save', 'release', 'dispose',
      ]),
    },
    {
      path: 'core/reader-mystic.js',
      key: 'cryptLord.readerMystic',
      validate: api => validateMethods('cryptLord.readerMystic', api, [
        'status', 'gate', 'entries', 'candidates', 'validateTarget', 'start', 'cancel',
        'refreshTarget', 'parseVerdict', 'certify', 'adjudicate', 'defaultConfig',
        'normalize', 'configs', 'points', 'validate', 'average', 'build', 'sync',
        'save', 'remove', 'dispose',
      ]),
    },
    {
      path: 'core/mystery-reenactment-reference.js',
      key: 'cryptLord.reenactmentReference',
      validate: api => validateMethods('cryptLord.reenactmentReference', api, [
        'status', 'dispose',
      ]),
    },
    {
      path: 'core/mystery-reenactment.js',
      key: 'cryptLord.mysteryReenactment',
      validate: api => validateMethods('cryptLord.mysteryReenactment', api, [
        'status', 'gate', 'knowledge', 'ledger', 'configs', 'defaultConfig', 'validate',
        'buildCanon', 'sync', 'prompt', 'parseVerdict', 'certify', 'apply',
        'removeKnowledge', 'save', 'remove', 'dispose',
      ]),
    },
    {
      path: 'core/mystery-analysis.js',
      key: 'cryptLord.mysteryAnalysis',
      validate: api => validateMethods('cryptLord.mysteryAnalysis', api, [
        'status', 'gate', 'stored', 'bonus', 'completed', 'activeBonus', 'syncDisplay', 'reconcile',
        'items', 'summaries', 'loadSummaries', 'parseVerdict', 'outcome', 'apply', 'verify', 'dispose',
      ]),
    },
    {
      path: 'core/scroll-crafting.js',
      key: 'cryptLord.scrollCrafting',
      validate: api => validateMethods('cryptLord.scrollCrafting', api, [
        'status', 'gate', 'ranksFor', 'templates', 'materials', 'eligible', 'chance',
        'validate', 'save', 'remove', 'craft', 'dispose',
      ]),
    },
    {
      path: 'core/savant-material.js',
      key: 'cryptLord.savantMaterial',
      validate: api => validateMethods('cryptLord.savantMaterial', api, [
        'status', 'gate', 'sources', 'batches', 'parseRecognition', 'request',
        'chance', 'process', 'syncDisplay', 'dispose',
      ]),
    },
    {
      path: 'core/savant-enhancement.js',
      key: 'cryptLord.savantEnhancement',
      validate: api => validateMethods('cryptLord.savantEnhancement', api, [
        'status', 'store', 'modulesOf', 'equipment', 'draw', 'install', 'detach',
        'detachRisk', 'reconcile', 'productionBonuses', 'resolveWeapon', 'dispose',
      ]),
    },
    {
      path: 'core/weapon-classifier.js',
      key: 'cryptLord.weaponClassifier',
      validate: api => validateMethods('cryptLord.weaponClassifier', api, [
        'status', 'rankOf', 'valid', 'collect', 'section', 'parse', 'apply', 'dispose',
      ]),
    },
    {
      path: 'core/npc-weapon-assigner.js',
      key: 'cryptLord.npcWeaponAssigner',
      validate: api => validateMethods('cryptLord.npcWeaponAssigner', api, [
        'status', 'eligible', 'fallback', 'collect', 'section', 'parse', 'apply',
        'collectTeam', 'applyTeam', 'dispose',
      ]),
    },
    {
      path: 'core/initial-placement.js',
      key: 'cryptLord.initialPlacement',
      validate: api => validateMethods('cryptLord.initialPlacement', api, [
        'status', 'collect', 'section', 'safe', 'parse', 'deploy', 'dispose',
      ]),
    },
    {
      path: 'core/battle-tags.js',
      key: 'cryptLord.battleTags',
      validate: api => validateMethods('cryptLord.battleTags', api, [
        'status', 'load', 'add', 'remove', 'sync', 'tick', 'modifier', 'analyze',
        'getTags', 'getTag', 'hasTag', 'getTagStacks', 'getTagDuration', 'applySkill', 'dispose',
      ]),
    },
    {
      path: 'core/shaman-picture.js',
      key: 'cryptLord.shamanPicture',
      validate: api => validateMethods('cryptLord.shamanPicture', api, [
        'status', 'gate', 'records', 'choices', 'craft', 'removeLoss', 'dispose',
      ]),
    },
    {
      path: 'core/shaman-territory.js',
      key: 'cryptLord.shamanTerritory',
      validate: api => validateMethods('cryptLord.shamanTerritory', api, [
        'status', 'gate', 'radius', 'stored', 'syncRadius', 'cooldown', 'materials',
        'validate', 'certify', 'apply', 'judgeBattle', 'applyBattle', 'dispose',
      ]),
    },
    {
      path: 'core/arbiter-jurisdiction.js',
      key: 'cryptLord.arbiterJurisdiction',
      validate: api => validateMethods('cryptLord.arbiterJurisdiction', api, [
        'status', 'gate', 'scope', 'stored', 'hasBase', 'baseAllowed', 'appointmentAllowed',
        'familiarity', 'validateBase', 'certifyBase', 'applyBase',
        'validateAppointment', 'certifyAppointment', 'applyAppointment',
        'clearAppointment', 'judgeBattle', 'applyBattle', 'dispose',
      ]),
    },
    {
      path: 'core/detective-rules.js',
      key: 'cryptLord.detectiveRules',
      validate: api => validateMethods('cryptLord.detectiveRules', api, ['status', 'draw', 'formatDraw', 'formatAxes', 'fillPrompt', 'createRules', 'dispose']),
    },
    {
      path: 'core/detective-state.js',
      key: 'cryptLord.detectiveState',
      validate: api => validateMethods('cryptLord.detectiveState', api, [
        'status', 'getCases', 'createCase', 'addClue', 'toggleClueVerified', 'addSuspect', 'solveCase', 'buildCaseReport',
        'newInvestigation', 'removeCase', 'drawCase', 'promptFor', 'applyStage', 'request', 'exportChronicle',
        'configuration', 'saveConfiguration', 'customFor', 'normalizeConfig', 'validateCase', 'saveCases',
        'load', 'assertSource', 'prepareOperation', 'commitOperation', 'assertConfig', 'dispose',
      ]),
    },
    {
      path: 'core/quick-romance-presets.js',
      key: 'cryptLord.quickRomancePresets',
      validate: api => validateMethods('cryptLord.quickRomancePresets', api, ['status', 'dispose']),
    },
    {
      path: 'core/quick-romance-state.js',
      key: 'cryptLord.quickRomanceState',
      validate: api => validateMethods('cryptLord.quickRomanceState', api, [
        'status', 'defaults', 'parseReply', 'applyLimiter', 'attitudeLabel', 'pleasureLabel', 'opennessRow',
        'opennessDetailLines', 'buildOrdered', 'exportReport', 'loadConfig', 'saveConfig', 'latestStory', 'runTurn', 'dispose',
      ]),
    },
    {
      path: 'core/judgment-state.js',
      key: 'cryptLord.judgmentState',
      validate: api => validateMethods('cryptLord.judgmentState', api, [
        'status', 'JudgmentParser', 'JudgmentRenderer', 'JudgmentInteractor', 'JudgmentBeautifier', 'createBeautifier',
        'createSession', 'logs', 'dispose',
      ]),
    },
    {
      path: 'core/journey-reader.js',
      key: 'cryptLord.journeyReader',
      validate: api => validateMethods('cryptLord.journeyReader', api, ['status', 'load', 'native', 'books', 'extract', 'filter', 'page', 'parse', 'stringify', 'dispose']),
    },
    {
      path: 'core/relationship-state.js',
      key: 'cryptLord.relationshipState',
      validate: api => validateMethods('cryptLord.relationshipState', api, ['status', 'list', 'toggleImportant', 'removeMany', 'load', 'commit', 'begin', 'dispose']),
    },
    {
      path: 'core/industry-state.js',
      key: 'cryptLord.industryState',
      validate: api => validateMethods('cryptLord.industryState', api, ['status', 'loadConfigs', 'loadPathways', 'principal', 'parseCurrency', 'evaluate', 'dashboard', 'allocation', 'create', 'settleWeekly', 'industryWeeklyGoods', 'applyIndustryProduce', 'loadRules', 'assertRules', 'load', 'prepare', 'project', 'commit', 'begin', 'dispose']),
    },
    {
      path: 'core/domain-defaults.js',
      key: 'cryptLord.domainDefaults',
      validate: api => validateMethods('cryptLord.domainDefaults', api, ['status', 'dispose']),
    },
    {
      path: 'core/domain-state.js',
      key: 'cryptLord.domainState',
      validate: api => validateMethods('cryptLord.domainState', api, [
        'status', 'ensureDomain', 'buildingDefs', 'startConstruction', 'beginConstruction',
        'demolishBuilding', 'toggleBuilding', 'sweepConstruction',
        'ensureRooms', 'assignRoom', 'startCoreUpgrade', 'beginCoreUpgrade', 'sweepCoreConstruction',
        'enqueueTraining', 'sweepTraining', 'recruitGold', 'recruit', 'dischargeLoose',
        'formArmy', 'disbandArmy', 'deployPieces',
        'foundationLevels', 'missedFoundationSpoils', 'setFoundationTarget', 'foundDomain',
        'promote', 'settlePeerRecognition', 'settlePeerBattle',
        'runDrill', 'runPeerBattle', 'nowMinutes', 'clearLedger',
        'loadRules', 'assertWarRules', 'withWarRules', 'warBoard', 'formationCell', 'armyToPiece',
        'weeklySettle', 'refreshZeroed', 'syncProjection', 'renameDomain', 'dispose',
      ]),
    },
    {
      path: 'core/faction-state.js',
      key: 'cryptLord.factionState',
      validate: api => validateMethods('cryptLord.factionState', api, ['status', 'defaults', 'load', 'assertRules', 'loadNative', 'assertNative', 'normalize', 'prepare', 'apply', 'list', 'hasPopulation', 'dispose']),
    },
    {
      path: 'core/domain-foundation.js',
      key: 'cryptLord.domainFoundation',
      validate: api => validateMethods('cryptLord.domainFoundation', api, ['status', 'evidence', 'parseVerdict', 'verify', 'dispose']),
    },
    {
      path: 'core/domain-recognition.js',
      key: 'cryptLord.domainRecognition',
      validate: api => validateMethods('cryptLord.domainRecognition', api, ['status', 'prompt', 'verify', 'dispose']),
    },
    {
      path: 'core/war-sim.js',
      key: 'cryptLord.warSim',
      validate: api => validateMethods('cryptLord.warSim', api, ['status', 'simulate', 'demo', 'buildReport', 'settlement', 'dispose']),
    },
    {
      path: 'core/war-replay.js',
      key: 'cryptLord.warReplay',
      validate: api => validateMethods('cryptLord.warReplay', api, ['status', 'create', 'dispose']),
    },
    {
      path: 'core/war-sandbox.js',
      key: 'cryptLord.warSandbox',
      validate: api => validateMethods('cryptLord.warSandbox', api, ['status', 'create', 'sync', 'importPeer', 'validate', 'simulate', 'exportText', 'loadNative', 'assertNative', 'beginNative', 'dispose']),
    },
    {
      path: 'core/affair-state.js',
      key: 'cryptLord.affairState',
      validate: api => validateMethods('cryptLord.affairState', api, ['status', 'loadRules', 'assertRules', 'withRules', 'affairsOf', 'todosOf', 'findTodo', 'openAssembly', 'closeAssembly', 'generateAffairs', 'settleBatch', 'settleOwn', 'settleNeglect', 'dispose']),
    },
    {
      path: 'core/domain-affairs.js',
      key: 'cryptLord.domainAffairs',
      validate: api => validateMethods('cryptLord.domainAffairs', api, ['status', 'start', 'attendance', 'advance', 'prepareAdvance', 'completeAdvance', 'finish', 'assign', 'claim', 'dispose']),
    },
    {
      path: 'core/domain-campaign.js',
      key: 'cryptLord.domainCampaign',
      validate: api => validateMethods('cryptLord.domainCampaign', api, ['status', 'start', 'verdict', 'settle', 'battleProse', 'aftermath', 'exportText', 'loadNative', 'assertNative', 'beginNative', 'dispose']),
    },
    {
      path: 'core/divination-presets.js',
      key: 'cryptLord.divinationPresets',
      validate: api => validateMethods('cryptLord.divinationPresets', api, ['status', 'defaultPreset', 'dispose']),
    },
    {
      path: 'core/divination-state.js',
      key: 'cryptLord.divinationState',
      validate: api => validateMethods('cryptLord.divinationState', api, ['status', 'calcThreshold', 'resolveCheck', 'createSession', 'parseAndApplyParams', 'buildPendingRitual', 'commitPendingRitual', 'buildExportReport', 'defaultPreset', 'loadPresets', 'savePresets', 'loadContext', 'assertContext', 'candidatePrompt', 'requestPhase', 'validateRitual', 'previewRates', 'normalizePreset', 'dispose']),
    },
    {
      path: 'core/original-plot-guide.js',
      key: 'cryptLord.originalPlotGuide',
      validate: api => validateMethods('cryptLord.originalPlotGuide', api, ['status', 'parseCurrentDate', 'parseEntryDateRange', 'currentEra', 'search', 'lookup', 'dispose']),
    },
    {
      path: 'core/source-castle-state.js',
      key: 'cryptLord.sourceCastleState',
      validate: api => validateMethods('cryptLord.sourceCastleState', api, ['status', 'collect', 'assertCurrent', 'formatLogs', 'dispose']),
    },
    {
      path: 'core/battle-experience.js',
      key: 'cryptLord.battleExperience',
      validate: api => validateMethods('cryptLord.battleExperience', api, ['status', 'rank', 'deathXp', 'settle', 'preview', 'award', 'giftGain', 'compute', 'commit', 'dispose']),
    },
    {
      path: 'core/inventory-state.js',
      key: 'cryptLord.inventoryState',
      validate: api => validateMethods('cryptLord.inventoryState', api, ['status', 'remove', 'giftGain', 'gift', 'view', 'load', 'commit', 'begin', 'dispose']),
    },
    {
      path: 'core/ability-state.js',
      key: 'cryptLord.abilityState',
      validate: api => validateMethods('cryptLord.abilityState', api, ['groups', 'change', 'loadPool', 'assertPool', 'normalizeRecord', 'synchronize', 'locked', 'view', 'load', 'project', 'commit', 'begin', 'prepare', 'signature', 'assertPrepared', 'dispose']),
    },
      {
        path: 'core/battle-field-effect-reference.js',
        key: 'cryptLord.battleFieldEffectReference',
        validate: api => validateMethods('cryptLord.battleFieldEffectReference', api, ['create', 'createStatus', 'createReporter', 'createAutoPilot', 'createSkillControlResolver', 'averages', 'mythicConfig', 'exileConfig', 'activeLeaveConfig', 'rewindConfig', 'extraConfig', 'hardConfig', 'mindConfig', 'tempConfig', 'controlConfig', 'possessionConfig', 'ruleConfig', 'environmentConfig', 'dispose']),
      },
      {
        path: 'core/battle-play-reference.js',
        key: 'cryptLord.battlePlayReference',
        validate: api => validateMethods('cryptLord.battlePlayReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/battle-play-units.js',
        key: 'cryptLord.battlePlayUnits',
        validate: api => validateMethods('cryptLord.battlePlayUnits', api,
          ['roster', 'prepare', 'preview', 'settle', 'sources', 'status', 'dispose']),
      },
      {
        path: 'core/battle-team-builder.js',
        key: 'cryptLord.battleTeamBuilder',
        validate: api => validateMethods('cryptLord.battleTeamBuilder', api,
          ['defaults', 'normalize', 'load', 'roster', 'filter', 'resolve', 'edit', 'save', 'important', 'importLegacy', 'identity', 'status', 'dispose']),
      },
      {
        path: 'core/marionette-reference.js',
        key: 'cryptLord.marionetteReference',
        validate: api => validateMethods('cryptLord.marionetteReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/marionette-state.js',
        key: 'cryptLord.marionetteState',
        validate: api => validateMethods('cryptLord.marionetteState', api, ['create', 'gate', 'guard', 'request', 'status', 'dispose']),
      },
      {
        path: 'core/clone-reference.js', key: 'cryptLord.cloneReference',
        validate: api => validateMethods('cryptLord.cloneReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/clone-state.js', key: 'cryptLord.cloneState',
        validate: api => validateMethods('cryptLord.cloneState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/workshop-reference.js', key: 'cryptLord.workshopReference',
        validate: api => validateMethods('cryptLord.workshopReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/workshop-state.js', key: 'cryptLord.workshopState',
        validate: api => validateMethods('cryptLord.workshopState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/material-processing-state.js', key: 'cryptLord.materialProcessingState',
        validate: api => validateMethods('cryptLord.materialProcessingState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/enhancement-reference.js', key: 'cryptLord.enhancementReference',
        validate: api => validateMethods('cryptLord.enhancementReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/enhancement-state.js', key: 'cryptLord.enhancementState',
        validate: api => validateMethods('cryptLord.enhancementState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/grazing-reference.js', key: 'cryptLord.grazingReference',
        validate: api => validateMethods('cryptLord.grazingReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/grazing-roster-state.js', key: 'cryptLord.grazingRosterState',
        validate: api => validateMethods('cryptLord.grazingRosterState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/reader-reference.js', key: 'cryptLord.readerReference',
        validate: api => validateMethods('cryptLord.readerReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/reader-roster-state.js', key: 'cryptLord.readerRosterState',
        validate: api => validateMethods('cryptLord.readerRosterState', api, ['create', 'gate', 'guard', 'sync', 'status', 'dispose']),
      },
      {
        path: 'core/mystery-roster-reference.js', key: 'cryptLord.mysteryRosterReference',
        validate: api => validateMethods('cryptLord.mysteryRosterReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/mystery-roster-state.js', key: 'cryptLord.mysteryRosterState',
        validate: api => validateMethods('cryptLord.mysteryRosterState', api, ['create', 'gate', 'guard', 'sync', 'status', 'dispose']),
      },
      {
        path: 'core/mystery-analysis-reference.js', key: 'cryptLord.mysteryAnalysisReference',
        validate: api => validateMethods('cryptLord.mysteryAnalysisReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/mystery-analysis-state.js', key: 'cryptLord.mysteryAnalysisState',
        validate: api => validateMethods('cryptLord.mysteryAnalysisState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/scroll-workshop-reference.js', key: 'cryptLord.scrollWorkshopReference',
        validate: api => validateMethods('cryptLord.scrollWorkshopReference', api, ['create', 'build', 'status', 'dispose']),
      },
      {
        path: 'core/scroll-workshop-state.js', key: 'cryptLord.scrollWorkshopState',
        validate: api => validateMethods('cryptLord.scrollWorkshopState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/shaman-picture-reference.js', key: 'cryptLord.shamanPictureReference',
        validate: api => validateMethods('cryptLord.shamanPictureReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/shaman-picture-state.js', key: 'cryptLord.shamanPictureState',
        validate: api => validateMethods('cryptLord.shamanPictureState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
      {
        path: 'core/shaman-territory-reference.js', key: 'cryptLord.shamanTerritoryReference',
        validate: api => validateMethods('cryptLord.shamanTerritoryReference', api, ['create', 'minutes', 'status', 'dispose']),
      },
      {
        path: 'core/shaman-territory-state.js', key: 'cryptLord.shamanTerritoryState',
        validate: api => validateMethods('cryptLord.shamanTerritoryState', api, ['create', 'gate', 'guard', 'sync', 'status', 'dispose']),
      },
      {
        path: 'core/arbiter-jurisdiction-reference.js', key: 'cryptLord.arbiterJurisdictionReference',
        validate: api => validateMethods('cryptLord.arbiterJurisdictionReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/audience-imagination-reference.js', key: 'cryptLord.audienceImaginationReference',
        validate: api => validateMethods('cryptLord.audienceImaginationReference', api, ['create', 'status', 'dispose']),
      },
      {
        path: 'core/audience-imagination-state.js', key: 'cryptLord.audienceImaginationState',
        validate: api => validateMethods('cryptLord.audienceImaginationState', api,
          ['create', 'gate', 'guard', 'validate', 'initializeTeam', 'cardFor', 'status', 'dispose']),
      },
      {
        path: 'core/arbiter-jurisdiction-state.js', key: 'cryptLord.arbiterJurisdictionState',
        validate: api => validateMethods('cryptLord.arbiterJurisdictionState', api, ['create', 'gate', 'guard', 'status', 'dispose']),
      },
    {
      path: 'core/worldbook-toggle-profiles.js',
      key: 'cryptLord.worldbookToggleProfiles',
      validate: api => validateMethods('cryptLord.worldbookToggleProfiles', api, [
        'status', 'normalize', 'defaultProfile', 'load', 'beginSave', 'save', 'boundBooks', 'entriesFor', 'validate', 'beginApply', 'apply', 'dispose',
      ]),
    },
    {
      path: 'core/dual-worldbook.js',
      key: 'cryptLord.dualWorldbook',
      validate: api => validateMethods('cryptLord.dualWorldbook', api, ['status', 'compare', 'act', 'dispose']),
    },
    {
      path: 'core/custom-content.js',
      key: 'cryptLord.customContent',
      validate: api => validateMethods('cryptLord.customContent', api, [
        'status', 'normalize', 'loadPresets', 'savePresets', 'books', 'entriesFor', 'generate', 'configOf', 'write', 'dispose',
      ]),
    },
    {
      path: 'core/random-events.js',
      key: 'cryptLord.randomEvents',
      validate: api => validateMethods('cryptLord.randomEvents', api, [
        'status', 'normalize', 'parseEntry', 'load', 'save', 'remove', 'restore', 'recover', 'draw', 'passive', 'format', 'pending', 'queueManual', 'prepareTurn', 'assertTurn', 'consumeTurn', 'consumeNative', 'dispose',
      ]),
    },
    {
      path: 'core/event-generator.js',
      key: 'cryptLord.eventGenerator',
      validate: api => validateMethods('cryptLord.eventGenerator', api, [
        'status', 'loadConfig', 'assertConfig', 'compose', 'extractCard', 'generateCard', 'readCardTarget', 'saveCard', 'dispose',
      ]),
    },
    {
      path: 'core/quick-shortcuts.js',
      key: 'cryptLord.quickShortcuts',
      validate: api => validateMethods('cryptLord.quickShortcuts', api, ['status', 'parse', 'load', 'save', 'saveCommands', 'saveState', 'consumeSupplementary', 'consumeNative', 'prepareTurn', 'assertTurn', 'consumeTurn', 'format', 'dispose']),
    },
    {
      path: 'core/geographic-context.js',
      key: 'cryptLord.geographicContext',
      validate: api => validateMethods('cryptLord.geographicContext', api, ['status', 'assemble', 'provide', 'area', 'dispose']),
    },
    {
      path: 'core/dynamic-status.js',
      key: 'cryptLord.dynamicStatus',
      validate: api => validateMethods('cryptLord.dynamicStatus', api, ['status', 'load', 'assertLoaded', 'assertIdentity', 'createGuard', 'evaluate', 'apply', 'assemble', 'provide', 'dispose']),
    },
    {
      path: 'prompts/game-context-providers.js',
      key: 'cryptLord.gameContextProviders',
      validate: api => validateMethods('cryptLord.gameContextProviders', api, ['status', 'dispose']),
    },
    {
      path: 'core/current-clues.js',
      key: 'cryptLord.currentClues',
      validate: api => validateMethods('cryptLord.currentClues', api, ['status', 'extract', 'embed', 'load', 'readFloor', 'begin', 'archive', 'beginConfig', 'saveConfig', 'prepareTurn', 'assertTurn', 'completeTurn', 'finishTurn', 'nativeTicket', 'provide', 'dispose']),
    },
    {
      path: 'core/native-editor.js',
      key: 'cryptLord.nativeEditor',
      validate: api => validateMethods('cryptLord.nativeEditor', api, ['status', 'sections', 'compose', 'open', 'begin', 'commit', 'save', 'prepareSync', 'beginSync', 'syncJourney', 'dispose']),
    },
    {
      path: 'core/theater-actions.js',
      key: 'cryptLord.theaterActions',
      validate: api => validateMethods('cryptLord.theaterActions', api, ['status', 'actions', 'points', 'revision', 'snapshot', 'queue', 'cancel', 'settle', 'guardSettlement', 'assertSettlement', 'consume', 'dispose']),
    },
    {
      path: 'core/generation-bridge.js',
      key: 'cryptLord.nativeFloorBridge',
      validate: api => validateMethods('cryptLord.nativeFloorBridge', api, [
        'status',
        'prepareTurn',
        'buildGenerationConfig',
        'inspectNarrative',
        'completeNarrative',
        'dispose',
      ]),
    },
    {
      path: 'modules/generation-repair/index.js',
      key: 'cryptLord.generationRepairUi',
      validate: api => validateMethods('cryptLord.generationRepairUi', api, ['status', 'review', 'close', 'dispose']),
    },
    {
      path: 'modules/native-floor/index.js',
      key: 'cryptLord.nativeFloor',
      validate: api => validateMethods('cryptLord.nativeFloor', api, ['status', 'submitNativeTurn', 'dispose']),
    },
    {
      path: 'modules/action-options/index.js',
      key: 'cryptLord.actionOptions',
      validate: api => validateMethods('cryptLord.actionOptions', api, ['status', 'mount', 'refresh', 'createList', 'dispose']),
    },
    {
      path: 'modules/input-adapter/index.js',
      key: 'cryptLord.inputAdapter',
      validate: api => validateMethods('cryptLord.inputAdapter', api, ['status', 'submit', 'setInputText', 'dispose']),
    },
    {
      path: 'modules/native-floor-editor/index.js',
      key: 'cryptLord.nativeFloorEditorUi',
      validate: api => validateMethods('cryptLord.nativeFloorEditorUi', api, ['status', 'mount', 'open', 'openData', 'close', 'reload', 'save', 'sync', 'unmount', 'dispose']),
    },
    {
      path: 'modules/native-floor-status-bar/index.js',
      key: 'cryptLord.nativeFloorStatusBar',
      validate: api => validateMethods('cryptLord.nativeFloorStatusBar', api, ['status', 'mount', 'refresh', 'dispose']),
    },
    {
      path: 'modules/world-map/index.js',
      key: 'cryptLord.worldMap',
      validate: api => validateMethods('cryptLord.worldMap', api, ['status', 'mount', 'open', 'close', 'refresh', 'dispose']),
    },
    {
      path: 'modules/theater-console/index.js',
      key: 'cryptLord.theaterConsole',
      validate: api => validateMethods('cryptLord.theaterConsole', api, ['status', 'mount', 'open', 'close', 'refresh', 'dispose']),
    },
    {
      path: 'modules/floating-variable-workbench/index.js',
      key: 'cryptLord.variableWorkbench',
      validate: api => validateMethods('cryptLord.variableWorkbench', api, ['status', 'mount', 'open', 'close', 'reload', 'save', 'notifyUpdate', 'retryVariableSettlement', 'dispose']),
    },
    {
      path: 'modules/ai-context-config/index.js',
      key: 'cryptLord.aiContextConfigUi',
      validate: api => validateMethods('cryptLord.aiContextConfigUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'core/appearance.js',
      key: 'cryptLord.appearance',
      validate: api => validateMethods('cryptLord.appearance', api, ['status', 'defaults', 'readSnapshot', 'saveSettings', 'loadCatalog', 'readFloors', 'dispose']),
    },
    {
      path: 'modules/appearance/index.js',
      key: 'cryptLord.appearanceUi',
      validate: api => validateMethods('cryptLord.appearanceUi', api, ['status', 'current', 'mount', 'open', 'close', 'reload', 'save', 'dispose']),
    },
    {
      path: 'modules/response-inspector/index.js',
      key: 'cryptLord.responseInspectorUi',
      validate: api => validateMethods('cryptLord.responseInspectorUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/system-settings/index.js',
      key: 'cryptLord.systemSettingsUi',
      validate: api => validateMethods('cryptLord.systemSettingsUi', api, ['status', 'mount', 'open', 'close', 'reload', 'save', 'dispose']),
    },
    {
      path: 'modules/collection-growth/index.js',
      key: 'cryptLord.collectionGrowthUi',
      validate: api => validateMethods('cryptLord.collectionGrowthUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/world-report/index.js',
      key: 'cryptLord.worldReportUi',
      validate: api => validateMethods('cryptLord.worldReportUi', api, ['status', 'mount', 'open', 'close', 'reload', 'refresh', 'dispose']),
    },
    {
      path: 'modules/cashflow/index.js',
      key: 'cryptLord.cashflowUi',
      validate: api => validateMethods('cryptLord.cashflowUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/attribute-recalculation/index.js',
      key: 'cryptLord.attributeRecalculationUi',
      validate: api => validateMethods('cryptLord.attributeRecalculationUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/npc-progression/index.js',
      key: 'cryptLord.npcProgressionUi',
      validate: api => validateMethods('cryptLord.npcProgressionUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/current-clues/index.js',
      key: 'cryptLord.currentCluesUi',
      validate: api => validateMethods('cryptLord.currentCluesUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/inventory/index.js',
      key: 'cryptLord.inventoryUi',
      validate: api => validateMethods('cryptLord.inventoryUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/abilities/index.js',
      key: 'cryptLord.abilitiesUi',
      validate: api => validateMethods('cryptLord.abilitiesUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/relationships/index.js',
      key: 'cryptLord.relationshipsUi',
      validate: api => validateMethods('cryptLord.relationshipsUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/character-archive/index.js',
      key: 'cryptLord.characterArchiveUi',
      validate: api => validateMethods('cryptLord.characterArchiveUi', api, ['status', 'mount', 'open', 'close', 'reload', 'deleteQuest', 'dispose']),
    },
    {
      path: 'modules/organization-console/index.js',
      key: 'cryptLord.organizationConsole',
      validate: api => validateMethods('cryptLord.organizationConsole', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/domain-console/index.js',
      key: 'cryptLord.domainConsole',
      validate: api => validateMethods('cryptLord.domainConsole', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/domain-affairs/index.js',
      key: 'cryptLord.domainAffairsUi',
      validate: api => validateMethods('cryptLord.domainAffairsUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/domain-campaign/index.js',
      key: 'cryptLord.domainCampaignUi',
      validate: api => validateMethods('cryptLord.domainCampaignUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/war-replay/index.js',
      key: 'cryptLord.warReplayUi',
      validate: api => validateMethods('cryptLord.warReplayUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/war-sandbox/index.js',
      key: 'cryptLord.warSandboxUi',
      validate: api => validateMethods('cryptLord.warSandboxUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'core/dlc-manager.js',
      key: 'cryptLord.dlcService',
      validate: api => validateMethods('cryptLord.dlcService', api, ['status', 'name', 'preview', 'isDlc', 'load', 'toggle', 'dispose']),
    },
    {
      path: 'modules/dlc-manager/index.js',
      key: 'cryptLord.dlcManager',
      validate: api => validateMethods('cryptLord.dlcManager', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/worldbook-toggle-profiles/index.js',
      key: 'cryptLord.worldbookToggleProfilesUi',
      validate: api => validateMethods('cryptLord.worldbookToggleProfilesUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/dual-worldbook/index.js',
      key: 'cryptLord.dualWorldbookUi',
      validate: api => validateMethods('cryptLord.dualWorldbookUi', api, ['status', 'mount', 'open', 'close', 'reload', 'dispose']),
    },
    {
      path: 'modules/custom-content/index.js',
      key: 'cryptLord.customContentUi',
      validate: api => validateMethods('cryptLord.customContentUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/random-events/index.js',
      key: 'cryptLord.randomEventsUi',
      validate: api => validateMethods('cryptLord.randomEventsUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/event-generator/index.js',
      key: 'cryptLord.eventGeneratorUi',
      validate: api => validateMethods('cryptLord.eventGeneratorUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/detective-case/index.js',
      key: 'cryptLord.detectiveCaseUi',
      validate: api => validateMethods('cryptLord.detectiveCaseUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/quick-romance/index.js',
      key: 'cryptLord.quickRomanceUi',
      validate: api => validateMethods('cryptLord.quickRomanceUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/divination/index.js',
      key: 'cryptLord.divinationUi',
      validate: api => validateMethods('cryptLord.divinationUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/original-plot-guide/index.js',
      key: 'cryptLord.originalPlotGuideUi',
      validate: api => validateMethods('cryptLord.originalPlotGuideUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/pathway-roster-window/index.js', key: 'cryptLord.pathwayRosterWindow',
      validate: api => validateMethods('cryptLord.pathwayRosterWindow', api, ['create', 'status', 'dispose']),
    },
    {
      path: 'modules/material-processing-native/index.js',
      key: 'cryptLord.materialProcessingUi',
      validate: api => validateMethods('cryptLord.materialProcessingUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/clone/index.js', key: 'cryptLord.cloneUi',
      validate: api => validateMethods('cryptLord.cloneUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/workshop/index.js', key: 'cryptLord.workshopUi',
      validate: api => validateMethods('cryptLord.workshopUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/grazing/index.js', key: 'cryptLord.grazingUi',
      validate: api => validateMethods('cryptLord.grazingUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/reader-mystic/index.js', key: 'cryptLord.readerMysticUi',
      validate: api => validateMethods('cryptLord.readerMysticUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/mystery-roster/index.js', key: 'cryptLord.mysteryRosterUi',
      validate: api => validateMethods('cryptLord.mysteryRosterUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/mystery-analysis/index.js', key: 'cryptLord.mysteryAnalysisUi',
      validate: api => validateMethods('cryptLord.mysteryAnalysisUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/scroll-workshop/index.js', key: 'cryptLord.scrollWorkshopUi',
      validate: api => validateMethods('cryptLord.scrollWorkshopUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/shaman-picture/index.js', key: 'cryptLord.shamanPictureUi',
      validate: api => validateMethods('cryptLord.shamanPictureUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/shaman-territory/index.js', key: 'cryptLord.shamanTerritoryUi',
      validate: api => validateMethods('cryptLord.shamanTerritoryUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/arbiter-jurisdiction/index.js', key: 'cryptLord.arbiterJurisdictionUi',
      validate: api => validateMethods('cryptLord.arbiterJurisdictionUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/audience-imagination/index.js', key: 'cryptLord.audienceImaginationUi',
      validate: api => validateMethods('cryptLord.audienceImaginationUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/marionette/index.js',
      key: 'cryptLord.marionetteUi',
      validate: api => validateMethods('cryptLord.marionetteUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/enhancement-native/index.js',
      key: 'cryptLord.enhancementNativeUi',
      validate: api => validateMethods('cryptLord.enhancementNativeUi', api,
        ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/source-castle/index.js',
      key: 'cryptLord.sourceCastleUi',
      validate: api => validateMethods('cryptLord.sourceCastleUi', api, ['status', 'mount', 'open', 'close', 'dispose']),
    },
    {
      path: 'modules/judgment/index.js',
      key: 'cryptLord.judgmentUi',
      validate: api => validateMethods('cryptLord.judgmentUi', api, ['status', 'mount', 'scanAll', 'beautifyElement', 'dispose']),
    },
    {
      path: 'modules/story-style/index.js',
      key: 'cryptLord.storyStyleUi',
      validate: api => validateMethods('cryptLord.storyStyleUi', api, ['status', 'mount', 'scanAll', 'dispose']),
    },
    {
      path: 'modules/game-shell/pathway-panel.js',
      key: 'cryptLord.gameShellPathwayPanel',
      validate: api => validateMethods('cryptLord.gameShellPathwayPanel', api, ['create', 'dispose']),
    },
    {
      path: 'modules/game-shell/inventory-panel.js',
      key: 'cryptLord.gameShellInventoryPanel',
      validate: api => validateMethods('cryptLord.gameShellInventoryPanel', api, ['create', 'dispose']),
    },
    {
      path: 'modules/game-shell/index.js',
      key: 'cryptLord.gameShell',
      validate: api => validateMethods('cryptLord.gameShell', api, ['status', 'mount', 'refresh', 'dispose']),
    },
  ];
  const cssPromises = new Map();
  // 功能开关：关闭的功能组在启动时整组跳过加载，不注册事件、观察器和定时器。改动刷新页面后生效。
  const FEATURE_TOGGLE_KEY = 'cryptLord.features.v1';
  const FEATURE_TOGGLE_GROUPS = Object.freeze([
    { id: 'management', label: '产业、势力、领地与战争', menu: ['industry', 'faction', 'domain'],
      pattern: /^(?:core\/(?:war-sim|war-replay|war-sandbox|domain-campaign|domain-affairs)\.js|modules\/(?:organization-console|domain-console|domain-affairs|domain-campaign|war-replay|war-sandbox)\/)/ },
    { id: 'judgment', label: '判定美化', menu: [], pattern: /^(?:core\/judgment-state\.js|modules\/judgment\/)/ },
    { id: 'story-style', label: '正文卡片美化', menu: [], pattern: /^modules\/story-style\// },
    { id: 'divination', label: '占卜系统', menu: ['divination'], pattern: /^(?:core\/divination-(?:presets|state)\.js|modules\/divination\/)/ },
    { id: 'detective', label: '事件真相', menu: ['detective'], pattern: /^(?:core\/detective-(?:rules|state)\.js|modules\/detective-case\/)/ },
    { id: 'quick-romance', label: '快速色色', menu: ['quick-romance'], pattern: /^(?:core\/quick-romance-(?:presets|state)\.js|modules\/quick-romance\/)/ },
    { id: 'random-events', label: '随机事件与事件词库', menu: ['random-events', 'event-generator'],
      pattern: /^(?:core\/(?:random-events|event-generator)\.js|modules\/(?:random-events|event-generator)\/)/ },
  ].map(group => Object.freeze(group)));
  function readFeatureToggles() {
    try {
      const saved = JSON.parse(window.localStorage?.getItem(FEATURE_TOGGLE_KEY) || '{}');
      return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    } catch {
      return {};
    }
  }
  const featureToggles = readFeatureToggles();
  const disabledFeatureGroups = FEATURE_TOGGLE_GROUPS.filter(group => featureToggles[group.id] === false);
  const featureEnabledForPath = path => !disabledFeatureGroups.some(group => group.pattern.test(path));
  root.featureToggles = Object.freeze({
    key: FEATURE_TOGGLE_KEY,
    groups: () => FEATURE_TOGGLE_GROUPS.map(({ id, label, menu }) => ({ id, label, menu: [...menu],
      enabled: featureToggles[id] !== false })),
    // 本次启动实际生效的状态；保存后的新值要刷新页面才生效。
    loaded: id => !disabledFeatureGroups.some(group => group.id === id),
    hiddenMenuIds: () => disabledFeatureGroups.flatMap(group => group.menu),
    save(values) {
      const next = {};
      for (const group of FEATURE_TOGGLE_GROUPS) next[group.id] = values?.[group.id] !== false;
      window.localStorage?.setItem(FEATURE_TOGGLE_KEY, JSON.stringify(next));
      return next;
    },
  });
  const scriptPromises = new Map();
  const scriptTextPromises = new Map();
  const batch = {
    cssMapEntries: new Set(),
    scriptMapEntries: new Set(),
    styles: [],
    scripts: [],
    controllers: new Set(),
    pendingCleanups: new Set(),
    registeredApis: [],
    contractAdded: null,
    disposed: false,
  };

  function resourceUrl(path) {
    const url = new URL(path, baseUrl);
    if (cacheVersion) url.searchParams.set('v', cacheVersion);
    return url.href;
  }

  function resourceError(stage, url, error) {
    const detail = error instanceof Error ? error.message : String(error);
    return new Error(`[${stage}] ${url}; ${detail}`);
  }

  function disposalError() {
    return new DOMException('loader已释放', 'AbortError');
  }

  function getResourceApi(resource) {
    if (resource.key === 'contract') return root.contract;
    if (resource.key === 'cryptLord.debug') return root.debug;
    return root.__stage1Modules?.[resource.key];
  }

  function validateResource(resource) {
    return resource.validate(getResourceApi(resource));
  }

  function styleTargetDocuments() {
    const candidates = [window];
    for (const name of ['parent', 'top']) {
      try {
        if (window[name] && !candidates.includes(window[name])) candidates.push(window[name]);
      } catch {
        // Cross-origin frames cannot receive host styles.
      }
    }
    const host = candidates.reduce((best, candidate) => {
      try {
        const doc = candidate?.document;
        if (!doc?.documentElement || !doc?.createElement) return best;
        const score = (candidate.TavernHelper ? 6 : 0) + (candidate.SillyTavern ? 8 : 0) + (doc.querySelector?.('#send_textarea') ? 12 : 0);
        return !best || score > best.score ? { document: doc, score } : best;
      } catch {
        return best;
      }
    }, null);
    return [document, host?.document].filter((doc, index, list) => doc && list.indexOf(doc) === index);
  }

  function injectLinkedStylesheet(url, path) {
    const documents = styleTargetDocuments();
    return Promise.all(documents.map(targetDocument => new Promise((resolve, reject) => {
      const existing = Array.from(targetDocument.querySelectorAll('[data-crypt-lord-css]')).find(node =>
        node.dataset.cryptLordCss === url &&
        node.dataset.cryptLordInstance === instanceId &&
        node.dataset.cryptLordLoadState === 'loaded',
      );
      if (existing) {
        resolve(existing);
        return;
      }

      const link = targetDocument.createElement('link');
      link.rel = 'stylesheet';
      link.href = url;
      link.dataset.cryptLordCss = url;
      link.dataset.cryptLordInstance = instanceId;
      link.dataset.cryptLordLoadState = 'loading';
      link.onload = () => {
        link.dataset.cryptLordLoadState = 'loaded';
        batch.styles.push(link);
        resolve(link);
      };
      link.onerror = () => reject(new Error(`${path} link 加载失败`));
      (targetDocument.head || targetDocument.documentElement).appendChild(link);
    }))).then(nodes => nodes[0]);
  }

  function loadCss(path) {
    if (batch.disposed) return Promise.reject(disposalError());
    const url = resourceUrl(path);
    debugEvent('resource', 'css-load-start', path);
    if (cssPromises.has(url)) return cssPromises.get(url);

    const existing = Array.from(document.querySelectorAll('style[data-crypt-lord-css]')).find(
      style => style.dataset.cryptLordCss === url &&
        style.dataset.cryptLordInstance === instanceId &&
        style.dataset.cryptLordLoadState === 'loaded',
    );
    if (existing) return Promise.resolve(existing);

    const controller = new AbortController();
    batch.controllers.add(controller);
    batch.cssMapEntries.add(url);
    let timer = null;
    let timedOut = false;
    let injectedNodes = [];
    let settled = false;
    let cancel = () => {};

    const cleanupPending = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      batch.pendingCleanups.delete(cancel);
      batch.controllers.delete(controller);
    };
    const promise = new Promise((resolve, reject) => {
      const finish = (operation, value) => {
        if (settled) return;
        settled = true;
        cleanupPending();
        operation(value);
      };
      cancel = () => {
        if (settled) return;
        controller.abort();
        injectedNodes.forEach(node => node.remove?.());
        finish(reject, disposalError());
      };
      batch.pendingCleanups.add(cancel);
      timer = setTimeout(() => {
        if (settled) return;
        timedOut = true;
        controller.abort();
        finish(reject, new Error(`加载超时(${RESOURCE_TIMEOUT_MS}ms)`));
      }, RESOURCE_TIMEOUT_MS);

      Promise.resolve()
        .then(() => fetch(url, { signal: controller.signal }))
        .then(response => {
          if (batch.disposed) throw disposalError();
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.text();
        })
        .then(cssText => {
          if (batch.disposed) throw disposalError();
          // Script modules mount UI into the SillyTavern host document while the
          // loader itself runs inside an iframe. Keep one owned stylesheet in each
          // document so host-mounted controls are actually visible and positioned.
          const documents = styleTargetDocuments();
          injectedNodes = documents.map(targetDocument => {
            const style = targetDocument.createElement('style');
            style.dataset.cryptLordCss = url;
            style.dataset.cryptLordInstance = instanceId;
            style.dataset.cryptLordLoadState = 'loaded';
            style.textContent = `${cssText}\n/*# sourceURL=${url} */`;
            const head = targetDocument.head || targetDocument.documentElement;
            const unified = path !== 'shared/unified-theme.css'
              ? head.querySelector(`style[data-crypt-lord-css$="shared/unified-theme.css"][data-crypt-lord-instance="${instanceId}"],link[data-crypt-lord-css$="shared/unified-theme.css"][data-crypt-lord-instance="${instanceId}"]`)
              : null;
            if (unified) unified.before(style);
            else head.appendChild(style);
            batch.styles.push(style);
            return style;
          });
          debugEvent('resource', 'css-load-success', path);
          finish(resolve, injectedNodes[0]);
        })
        .catch(error => {
          if (settled) return;
          if (controller.signal.aborted || batch.disposed) {
            finish(reject, error);
            return;
          }
          if (injectedNodes.length) {
            for (let index = batch.styles.length - 1; index >= 0; index -= 1) {
              const style = batch.styles[index];
              if (style.dataset.cryptLordCss === url && style.dataset.cryptLordInstance === instanceId) {
                style.remove(); batch.styles.splice(index, 1);
              }
            }
          }
          injectedNodes = [];
          debugEvent('resource', 'css-fetch-fallback', `${path}: ${error?.message || error}`, 'warn');
          injectLinkedStylesheet(url, path)
            .then(link => {
              if (batch.disposed) throw disposalError();
              injectedNodes = batch.styles.filter(node => node.dataset.cryptLordCss === url && node.dataset.cryptLordInstance === instanceId);
              debugEvent('resource', 'css-link-success', path);
              finish(resolve, link);
            })
            .catch(linkError => {
              const stage = timedOut ? 'CSS fetch timeout' : 'CSS fetch/link';
              debugEvent('failure', 'css-load-failure', `${path}: ${linkError?.message || linkError}`, 'error');
              finish(reject, resourceError(stage, url, linkError));
            });
        });
    }).catch(error => {
      cssPromises.delete(url);
      throw error;
    });

    cssPromises.set(url, promise);
    return promise;
  }

  function prefetchScript(resource) {
    if (batch.disposed) return Promise.resolve({ status: 'fallback' });
    if (typeof fetch !== 'function' || resource?.type === 'css') return Promise.resolve({ status: 'fallback' });
    const url = resourceUrl(resource.path);
    if (scriptTextPromises.has(url)) return scriptTextPromises.get(url);

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    if (controller) batch.controllers.add(controller);
    let timer = null;
    const cancel = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      controller?.abort();
    };
    batch.pendingCleanups.add(cancel);
    if (controller) {
      timer = setTimeout(() => controller.abort(), RESOURCE_TIMEOUT_MS);
    }

    const promise = Promise.resolve()
      .then(() => fetch(url, controller ? { signal: controller.signal } : undefined))
      .then(response => {
        if (batch.disposed || !response?.ok) return { status: 'fallback' };
        return response.text().then(text => (batch.disposed ? { status: 'fallback' } : { status: 'ok', text }));
      })
      .catch(() => ({ status: 'fallback' }))
      .finally(() => {
        if (timer !== null) clearTimeout(timer);
        timer = null;
        batch.pendingCleanups.delete(cancel);
        if (controller) batch.controllers.delete(controller);
      });
    scriptTextPromises.set(url, promise);
    return promise;
  }

  function startPrefetchPool(items, worker, concurrency = PREFETCH_CONCURRENCY) {
    let cursor = 0;
    const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (!batch.disposed && cursor < items.length) {
        const current = items[cursor++];
        if (current) await worker(current);
      }
    });
    return Promise.all(workers);
  }

  function loadScript(resource) {
    if (batch.disposed) return Promise.reject(disposalError());
    const url = resourceUrl(resource.path);
    debugEvent('resource', 'script-load-start', resource.path);
    if (scriptPromises.has(url)) return scriptPromises.get(url);

    const found = Array.from(document.querySelectorAll('script[data-crypt-lord-script]')).find(
      script => script.dataset.cryptLordScript === url &&
        script.dataset.cryptLordInstance === instanceId,
    );
    if (found?.dataset.cryptLordLoadState === 'failed') found.remove();

    if (found?.isConnected && found.dataset.cryptLordLoadState === 'loaded') {
      try {
        validateResource(resource);
        return Promise.resolve(found);
      } catch (error) {
        return Promise.reject(resourceError('模块注册验证', url, error));
      }
    }

    const beforeApi = getResourceApi(resource);
    batch.scriptMapEntries.add(url);
    const promise = (async () => {
      const prefetched = await prefetchScript(resource);
      if (batch.disposed) throw disposalError();

      if (prefetched?.status === 'ok') {
        const script = document.createElement('script');
        batch.scripts.push(script);
        let inlineError = null;
        let executing = true;
        const onWindowError = event => {
          if (executing || event?.filename === url) {
            inlineError = event.error || new Error(event.message || '脚本执行时抛出异常');
          }
        };
        window.addEventListener('error', onWindowError);
        try {
          script.dataset.cryptLordScript = url;
          script.dataset.cryptLordInstance = instanceId;
          if (scriptId) script.dataset.cryptLordScriptId = scriptId;
          script.dataset.cryptLordLoadState = 'loading';
          script.textContent = `${prefetched.text}\n//# sourceURL=${url}`;
          (document.head || document.documentElement).appendChild(script);
          executing = false;
          if (inlineError) throw inlineError;
          validateResource(resource);
          const api = getResourceApi(resource);
          if (beforeApi === undefined && api !== undefined) {
            if (resource.key === 'contract') batch.contractAdded = api;
            else batch.registeredApis.push({ key: resource.key, api });
          }
          script.dataset.cryptLordLoadState = 'loaded';
          debugEvent('resource', 'script-load-success', `${resource.path}: 资源已注册`);
          return script;
        } catch (error) {
          executing = false;
          script.dataset.cryptLordLoadState = 'failed';
          debugEvent('failure', 'script-load-failure', `${resource.path}: ${error?.message || error}`, 'error');
          throw resourceError(inlineError ? '动态模块script执行' : '模块注册验证', url, error);
        } finally {
          window.removeEventListener('error', onWindowError);
        }
      }

      return new Promise((resolve, reject) => {
        const script = found?.isConnected ? found : document.createElement('script');
        const createdByBatch = !found?.isConnected;
        let recordedApi = null;
        let settled = false;
        let timer = null;
        if (createdByBatch) {
          batch.scripts.push(script);
        }

        const recordNewApi = () => {
          const api = getResourceApi(resource);
          if (beforeApi !== undefined || api === undefined || recordedApi === api) return api;
          recordedApi = api;
          if (resource.key === 'contract') {
            batch.contractAdded = api;
          } else {
            batch.registeredApis.push({ key: resource.key, api });
          }
          return api;
        };
        const cleanupHandlers = () => {
          if (timer !== null) clearTimeout(timer);
          script.onload = null;
          script.onerror = null;
          window.removeEventListener('error', onWindowError);
          batch.pendingCleanups.delete(cancel);
        };
        const cancel = () => {
          if (settled) return;
          settled = true;
          cleanupHandlers();
          reject(disposalError());
        };
        const fail = (stage, error) => {
          if (settled) return;
          recordNewApi();
          settled = true;
          cleanupHandlers();
          if (createdByBatch) script.dataset.cryptLordLoadState = 'failed';
          debugEvent('failure', 'script-load-failure', `${resource.path}: ${error?.message || error}`, 'error');
          reject(resourceError(stage, url, error));
        };
        const onWindowError = event => {
          if (event?.filename !== url) return;
          fail('动态模块script执行', event.error || new Error(event.message || '脚本执行时抛出异常'));
        };
        const succeed = () => {
          if (settled) return;
          if (batch.disposed) {
            cancel();
            return;
          }
          try {
            validateResource(resource);
          } catch (error) {
            fail('模块注册验证', error);
            return;
          }
          recordNewApi();
          settled = true;
          cleanupHandlers();
          script.dataset.cryptLordLoadState = 'loaded';
          debugEvent('resource', 'script-load-success', `${resource.path}: 资源已注册`);
          resolve(script);
        };

        batch.pendingCleanups.add(cancel);
        timer = setTimeout(
          () => fail('动态模块script超时', new Error(`加载超时(${RESOURCE_TIMEOUT_MS}ms)`)),
          RESOURCE_TIMEOUT_MS,
        );
        script.onload = succeed;
        script.onerror = () => fail('动态模块script加载', new Error('网络或脚本执行失败'));
        window.addEventListener('error', onWindowError);
        script.src = url;
        script.async = false;
        script.dataset.cryptLordScript = url;
        script.dataset.cryptLordInstance = instanceId;
        if (scriptId) script.dataset.cryptLordScriptId = scriptId;
        script.dataset.cryptLordLoadState = 'loading';
        if (!script.isConnected) (document.head || document.documentElement).appendChild(script);
      });
    })().catch(error => {
      scriptPromises.delete(url);
      throw error;
    });

    scriptPromises.set(url, promise);
    return promise;
  }

  async function cleanup(reason) {
    if (batch.disposed) return true;
    batch.disposed = true;
    state.status = 'disposing';
    const cleanupErrors = [];
    const capture = operation => {
      try {
        operation();
      } catch (error) {
        cleanupErrors.push(error instanceof Error ? error.message : String(error));
      }
    };

    Array.from(batch.pendingCleanups).forEach(cancel => capture(cancel));
    batch.pendingCleanups.clear();
    batch.controllers.forEach(controller => capture(() => controller.abort()));
    batch.controllers.clear();

    try { batch.contractAdded?.cancelWaiters?.(reason); } catch (error) { cleanupErrors.push(String(error)); }
    for (let index = batch.registeredApis.length - 1; index >= 0; index -= 1) {
      const { key, api } = batch.registeredApis[index];
      capture(() => { if (typeof api.dispose === 'function') api.dispose(reason); });
      capture(() => {
        const contract = root.contract;
        if (contract?.releaseGlobal) contract.releaseGlobal(key, api);
      });
      capture(() => { if (key === 'cryptLord.debug' && root.debug === api) delete root.debug; });
      capture(() => {
        if (root.__stage1Modules?.[key] === api) delete root.__stage1Modules[key];
      });
    }

    capture(() => { batch.contractAdded?.reset?.(reason); });
    capture(() => { if (batch.contractAdded && root.contract === batch.contractAdded) delete root.contract; });
    const ownedSelector = [
      `[data-crypt-lord-loader][data-crypt-lord-instance="${instanceId}"]`,
      `[data-crypt-lord-script][data-crypt-lord-instance="${instanceId}"]`,
      `[data-crypt-lord-css][data-crypt-lord-instance="${instanceId}"]`,
    ].join(',');
    const documents = styleTargetDocuments();
    documents.forEach(targetDocument => capture(() => {
      Array.from(targetDocument.querySelectorAll?.(ownedSelector) || []).forEach(node => node.remove?.());
    }));
    for (let index = batch.scripts.length - 1; index >= 0; index -= 1) {
      capture(() => batch.scripts[index].remove());
    }
    for (let index = batch.styles.length - 1; index >= 0; index -= 1) {
      capture(() => batch.styles[index].remove());
    }
    batch.scriptMapEntries.forEach(url => scriptPromises.delete(url));
    batch.cssMapEntries.forEach(url => cssPromises.delete(url));
    scriptPromises.clear();
    scriptTextPromises.clear();
    cssPromises.clear();
    batch.registeredApis.length = 0;
    batch.scripts.length = 0;
    batch.styles.length = 0;
    if (root.__stage1Modules && Object.keys(root.__stage1Modules).length === 0) delete root.__stage1Modules;
    state.status = 'disposed';
    if (root.loader === state) delete root.loader;
    if (cleanupErrors.length) console.error(LOG_PREFIX, `[dispose] ${cleanupErrors.join(' | ')}`);
    return cleanupErrors.length === 0;
  }

  async function rollback(originalError) {
    debugEvent('failure', 'rollback-start', originalError?.message || originalError, 'error');
    await cleanup('rollback');
    const error = originalError instanceof Error ? originalError : new Error(String(originalError));
    debugEvent('failure', 'rollback-complete', error.message, 'error');
    return error;
  }

  const LAZY_MODULE_GROUPS = Object.freeze([
    {
      keys: ['cryptLord.divinationPresets', 'cryptLord.divinationState', 'cryptLord.divinationUi'],
      css: ['modules/divination/style.css'],
      js: ['core/divination-presets.js', 'core/divination-state.js', 'modules/divination/index.js'],
    },
    {
      keys: ['cryptLord.detectiveRules', 'cryptLord.detectiveState', 'cryptLord.detectiveCaseUi'],
      css: ['modules/detective-case/style.css'],
      js: ['core/detective-rules.js', 'core/detective-state.js', 'modules/detective-case/index.js'],
    },
    {
      keys: ['cryptLord.quickRomancePresets', 'cryptLord.quickRomanceState', 'cryptLord.quickRomanceUi'],
      css: ['modules/quick-romance/style.css'],
      js: ['core/quick-romance-presets.js', 'core/quick-romance-state.js', 'modules/quick-romance/index.js'],
    },
    {
      keys: ['cryptLord.randomEvents', 'cryptLord.randomEventsUi'],
      css: ['modules/random-events/style.css'],
      js: ['core/random-events.js', 'modules/random-events/index.js'],
    },
    {
      keys: ['cryptLord.eventGenerator', 'cryptLord.eventGeneratorUi'],
      css: ['modules/event-generator/style.css'],
      js: ['core/event-generator.js', 'modules/event-generator/index.js'],
    },
    {
      keys: ['cryptLord.customContent', 'cryptLord.customContentUi'],
      css: ['modules/custom-content/style.css'],
      js: ['core/custom-content.js', 'modules/custom-content/index.js'],
    },
    {
      keys: ['cryptLord.dlcManager'],
      css: ['modules/dlc-manager/style.css'],
      js: ['core/dlc-manager.js', 'modules/dlc-manager/index.js'],
    },
    {
      keys: ['cryptLord.worldbookToggleProfiles', 'cryptLord.worldbookToggleProfilesUi'],
      css: ['modules/worldbook-toggle-profiles/style.css'],
      js: ['core/worldbook-toggle-profiles.js', 'modules/worldbook-toggle-profiles/index.js'],
    },
    {
      keys: ['cryptLord.dualWorldbook', 'cryptLord.dualWorldbookUi'],
      css: ['modules/dual-worldbook/style.css'],
      js: ['core/dual-worldbook.js', 'modules/dual-worldbook/index.js'],
    },
    {
      keys: ['cryptLord.originalPlotGuide', 'cryptLord.originalPlotGuideUi'],
      css: ['modules/original-plot-guide/style.css'],
      js: ['core/original-plot-guide.js', 'modules/original-plot-guide/index.js'],
    },
    {
      keys: ['cryptLord.theaterConsole'],
      css: ['modules/theater-console/style.css'],
      js: ['modules/theater-console/index.js'],
    },
    {
      keys: ['cryptLord.worldMap'],
      css: ['modules/world-map/style.css'],
      js: ['modules/world-map/index.js'],
    },
  ]);
  const lazyCssSet = new Set(LAZY_MODULE_GROUPS.flatMap(g => g.css));
  const lazyJsSet = new Set(LAZY_MODULE_GROUPS.flatMap(g => g.js));
  const lazyGroupPromises = new WeakMap();
  const scriptByPath = new Map(scriptResources.map(item => [item.path, item]));

  async function ensureModule(key) {
    if (batch.disposed) throw disposalError();
    const group = LAZY_MODULE_GROUPS.find(g => g.keys.includes(key));
    if (!group) return false;
    const existing = lazyGroupPromises.get(group);
    if (existing) return existing;
    const promise = (async () => {
      const enabledCss = group.css.filter(featureEnabledForPath);
      const groupScripts = group.js
        .filter(featureEnabledForPath)
        .map(path => scriptByPath.get(path))
        .filter(Boolean);
      const prefetchDone = startPrefetchPool(groupScripts, prefetchScript);
      if (enabledCss.length) await Promise.all(enabledCss.map(loadCss));
      for (const resource of groupScripts) {
        await loadScript(resource);
      }
      await prefetchDone;
      return true;
    })().catch(error => {
      lazyGroupPromises.delete(group);
      throw error;
    });
    lazyGroupPromises.set(group, promise);
    return promise;
  }

  const state = {
    version: VERSION,
    publicBaseUrl: PUBLIC_BASE_URL,
    baseUrl,
    instanceId,
    status: 'loading',
    error: '',
    ready: null,
    ensureModule,
    dispose: cleanup,
  };
  root.loader = state;

  state.ready = (async () => {
    debugEvent('lifecycle', 'loading', '阶段1资源加载开始');
    try {
      // 并发预拉取全部样式与脚本文本，随后按严格依赖顺序执行注册，大幅缩短瀑布流等待。
      const enabledCss = cssResources.filter(path => featureEnabledForPath(path) && !lazyCssSet.has(path));
      const baseCss = enabledCss.filter(path => path !== 'shared/unified-theme.css');
      const eagerScripts = scriptResources.filter(item => featureEnabledForPath(item.path) && !lazyJsSet.has(item.path));
      const prefetchAll = startPrefetchPool(eagerScripts, item => (item.type === 'css' ? loadCss(item.path) : prefetchScript(item)));
      await startPrefetchPool(baseCss, loadCss);
      if (enabledCss.includes('shared/unified-theme.css')) {
        await loadCss('shared/unified-theme.css');
      }
      for (const resource of eagerScripts) {
        if (resource.type === 'css') await loadCss(resource.path);
        else await loadScript(resource);
      }
      await prefetchAll;
      if (batch.disposed) return state;
      state.status = 'ready';
      debugEvent(
        'lifecycle',
        'resources-ready',
        '原生楼层核心、输入适配、状态编辑、行动选项与诊断资源已注册；仍需在真实 SillyTavern 页面完成端到端验证。',
        'warn',
      );
      console.info(LOG_PREFIX, '契约、诊断设施与原生楼层模块已按顺序加载并通过注册验证；注册不代表真实酒馆会话中的端到端验证已完成。');
      return state;
    } catch (error) {
      if (batch.disposed) return state;
      const diagnosed = await rollback(error);
      state.status = 'failed';
      state.error = diagnosed.message;
      debugEvent('failure', 'loader-failed', diagnosed.message, 'error');
      console.error(LOG_PREFIX, diagnosed);
      throw diagnosed;
    }
  })();
})();
