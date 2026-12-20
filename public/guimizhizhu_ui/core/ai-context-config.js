(() => {
  'use strict';
  const KEY = 'cryptLord.aiContextConfig';
  const STORAGE_KEY = 'cryptLord.aiContextConfig';
  const PROMPT_TRIM_KEY = 'cryptLord.promptTrimConfig.v1';
  const LEGACY_NAME = '【配置】变量对AI的可见性';
  const DOMAINS = Object.freeze(['stat_data', 'npc_data', 'world_data']);
  const ORDINARY_NPC_STRIP_KEYS = Object.freeze([
    '活力', '灵性', '理智', '人性', '敏捷', '运气',
    '当前活力', '当前灵性', '当前理智', '当前人性', '当前敏捷',
    '基础活力', '基础灵性', '基础理智', '基础人性', '基础敏捷', '基础运气',
    '神性', '模板', '能力体系', '能力清单', 'initialized', '_lastSequence', '$战斗经验', '$战斗经验等级',
  ]);
  const PROMPT_TRIM_DEFAULTS = Object.freeze({
    stripOrdinaryNpcStats: false,
    limitEventHistory: false,
    eventHistoryLimit: 3,
    importantEventHistoryLimit: -1,
    compactAbilityNames: false,
    dynamicActivateNpc: false,
    amRecentOnly: false,
    dynamicActivateOtherItems: false,
    keepImportantNpcFull: true,
  });
  const GENERIC_NPC_TERMS = new Set([
    '先生', '小姐', '女士', '夫人', '太太', '老板', '店员', '职员', '队长', '主教', '执事',
    '普通人', '未知', '无', '医生', '律师', '警察', '警官', '神父', '修女', '管家', '女仆',
    '厨师', '车夫', '路人', '商人', '摊主', '房东',
  ]);
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (!contract) throw new Error('变量 AI 配置契约尚未加载');
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }
  let queue = Promise.resolve(), disposed = false, epoch = 0;
  const receipts = new WeakMap(), subscriptions = [], after = modules['cryptLord.afterNativeHost'];
  let cachedPresentNames = [], presentNamesInFlight = null, matcherCache = { key: '', matcher: null }, tableCallbackBound = false;
  const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
  const clone = value => value === undefined ? undefined : structuredClone(value);
  const canonical = value => {
    if (Object.prototype.toString.call(value) === '[object RegExp]') return [value.source, value.flags];
    if (Array.isArray(value)) return value.map(canonical);
    if (record(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
  };
  const same = (left, right) => JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));
  const hostApi = () => contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
  function check(guard) {
    if (disposed || modules[KEY] !== api || guard && !guard()) throw Error('配置操作已取消。');
  }
  const scopedGuard = (guard, token = epoch) => () => token === epoch && (!guard || guard());
  function sourceFor(host) {
    return { host, token: epoch, document: after?.getHost?.()?.document, options: clone(optionsFor(host)) };
  }
  function checkSource(source, guard) {
    check(guard);
    if (source.token !== epoch || modules['cryptLord.hostApi'] !== source.host ||
      modules['cryptLord.afterNativeHost'] !== after || after?.getHost?.()?.document !== source.document)
      throw Error('配置来源已变化，请重新读取。');
    if (!same(optionsFor(source.host), source.options)) throw Error('变量 AI 配置的脚本身份已改变，请重新读取。');
  }
  function normalizePath(value) {
    return String(value || '').trim().replace(/^\.+|\.+$/g, '').replace(/\[(\d+)\]/g, '.$1').replace(/\.{2,}/g, '.');
  }
  function normalize(value) {
    const source = value === undefined ? {} : value;
    if (!record(source) || source.mode && source.mode !== 'blacklist' ||
      source.version !== undefined && ![1, '1', '1.0'].includes(source.version)) throw Error('变量 AI 配置格式或版本无效，请检查配置来源。');
    const paths = key => {
      if (source[key] !== undefined && (!Array.isArray(source[key]) || source[key].some(item => typeof item !== 'string'))) throw Error(`配置 ${key} 必须是路径字符串列表。`);
      return [...new Set((source[key] || []).map(normalizePath).filter(Boolean))];
    };
    const { revision, warning, ...fields } = source;
    return { ...clone(fields), mode: 'blacklist', version: 1, hiddenFields: paths('hiddenFields'), lockedFields: paths('lockedFields') };
  }
  function patternMatches(pattern, path) {
    const expected = normalizePath(pattern).split('.');
    const actual = normalizePath(path).split('.');
    function visit(i, j) {
      if (i === expected.length) return true;
      const part = expected[i];
      if (part === '**') {
        if (i === expected.length - 1) return true;
        for (let next = j; next <= actual.length; next++) if (visit(i + 1, next)) return true;
        return false;
      }
      const literal = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = part.includes('*')
        ? new RegExp(`^${part.split('*').map(literal).join('[^.]+')}$`).test(actual[j] || '')
        : part === actual[j];
      return j < actual.length && matches && visit(i + 1, j + 1);
    }
    return Boolean(pattern && path) && visit(0, 0);
  }
  const isLocked = (config, path) => normalize(config).lockedFields.some(pattern => patternMatches(pattern, path));
  const isHidden = (config, path) => {
    const policy = normalize(config);
    return [...policy.hiddenFields, ...policy.lockedFields].some(pattern => patternMatches(pattern, path));
  };
  function allPaths(data) {
    const paths = [];
    const visit = (value, prefix) => {
      if (!value || typeof value !== 'object') return;
      for (const key of Object.keys(value)) {
        const path = `${prefix}.${key}`;
        paths.push(path);
        visit(value[key], path);
      }
    };
    for (const domain of DOMAINS) visit(data?.[domain], domain);
    return paths;
  }
  function invalidFields(data, config) {
    const paths = allPaths(data);
    return normalize(config).hiddenFields.filter(pattern => !paths.some(path => patternMatches(pattern, path)));
  }
  function filterData(data, config) {
    const next = clone(record(data) ? data : {});
    const policy = normalize(config);
    function prune(value, path) {
      if (!value || typeof value !== 'object') return value;
      // Keep array indices stable so the model cannot address a different item.
      const keys = Object.keys(value);
      for (const key of keys) {
        const child = `${path}.${key}`;
        if (isHidden(policy, child)) {
          if (Array.isArray(value)) value[key] = null;
          else delete value[key];
        } else prune(value[key], child);
      }
      return value;
    }
    for (const domain of DOMAINS) {
      if (isHidden(policy, domain)) delete next[domain];
      else prune(next[domain], domain);
    }
    return next;
  }
  function affectsLocked(config, path, data, command = {}) {
    const policy = normalize(config);
    const normalized = normalizePath(path);
    if (isLocked(policy, normalized)) return true;
    const children = allPaths(data);
    if (children.some(child => child.startsWith(`${normalized}.`) && isLocked(policy, child))) return true;
    const containsLockedValue = (value, prefix) => value && typeof value === 'object' &&
      Object.keys(value).some(key => isLocked(policy, `${prefix}.${key}`) || containsLockedValue(value[key], `${prefix}.${key}`));
    if (containsLockedValue(command.value, normalized)) return true;
    // A parent replacement must not erase a dormant exact or wildcard lock.
    for (const pattern of policy.lockedFields) {
      const parts = normalizePath(pattern).split('.');
      const target = normalized.split('.');
      if (target.every((part, i) => parts[i] === part || parts[i] === '*' || parts[i] === '**')) return true;
    }
    if (['add', 'remove'].includes(command.op)) {
      const parts = normalized.split('.');
      let parent = data;
      for (const part of parts.slice(0, -1)) parent = parent?.[part];
      const prefix = parts.slice(0, -1).join('.');
      if (Array.isArray(parent) && children.some(child => child.startsWith(`${prefix}.`) && isLocked(policy, child))) return true;
    }
    return false;
  }
  function optionsFor(host) {
    const options = host.scriptVariableOptions?.() || { type: 'script', script_id: host.getScriptId?.() };
    if (options.type !== 'script' || !options.script_id) throw Error('变量 AI 配置未能确定 script_id，已停止读写。');
    return options;
  }
  async function legacy(host) {
    if (!host.getCharWorldbookNames || !host.getWorldbook) return null;
    const binding = clone(await host.getCharWorldbookNames('current')), book = binding?.primary;
    if (!book) return null;
    const rows = await host.getWorldbook(book);
    if (!Array.isArray(rows)) throw Error('原版配置世界书读取失败。');
    const entries = rows.filter(entry => (entry.comment ?? entry.name) === LEGACY_NAME);
    if (!same(await host.getCharWorldbookNames('current'), binding)) throw Error('原版配置的世界书绑定已改变，请重新读取。');
    if (entries.length > 1) throw Error('原版变量可见性配置重名，无法确定来源。');
    return { book, binding, entry: entries[0] ? clone(entries[0]) : null };
  }
  async function snapshot(host, guard) {
    check(guard);
    const captured = sourceFor(host);
    const options = optionsFor(host);
    const variables = await host.getVariables(options);
    check(guard);
    checkSource(captured, guard);
    if (!record(variables)) throw Error('读取脚本变量失败。');
    const exists = Object.hasOwn(variables, STORAGE_KEY);
    const source = exists ? null : await legacy(host);
    check(guard);
    checkSource(captured, guard);
    if (!same(optionsFor(host), options)) throw Error('变量 AI 配置的脚本身份已改变，请重新读取。');
    let raw = variables[STORAGE_KEY];
    if (source?.entry) {
      try { raw = JSON.parse(source.entry.content); } catch { throw Error('原版变量可见性配置 JSON 损坏。'); }
    }
    const revision = { options: clone(options), exists, raw: clone(variables[STORAGE_KEY]), source };
    receipts.set(revision, { captured, public: clone(revision) });
    return { config: normalize(raw), revision };
  }
  async function readSnapshot(guard) {
    guard = scopedGuard(guard);
    await queue;
    check(guard);
    return snapshot(await hostApi(), guard);
  }
  async function readConfig() { return (await readSnapshot()).config; }
  function saveConfig(value, revision, guard) {
    const next = normalize(value), expected = clone(revision);
    guard = scopedGuard(guard);
    const proof = revision ? receipts.get(revision) : null;
    const execute = async () => {
      check(guard);
      if (revision && (!proof || proof.revoked || !same(proof.public, expected)))
        throw Error('配置来源凭据无效或配置已被别处更改，请重新读取。');
      if (proof) checkSource(proof.captured, guard);
      const host = await hostApi();
      const current = await snapshot(host, guard);
      const baseline = expected || current.revision;
      const captured = proof?.captured || receipts.get(current.revision).captured;
      if (!same(current.revision, baseline)) throw Error('配置已被别处更改，请重新读取。');
      const saved = { ...(record(baseline.raw) ? clone(baseline.raw) : {}), ...next, lastModified: new Date().toISOString() };
      let transformed = false, writeError = null;
      try {
        await host.updateVariablesWith(async variables => {
          checkSource(captured, guard);
          if (!record(variables) || Object.hasOwn(variables, STORAGE_KEY) !== baseline.exists || !same(variables[STORAGE_KEY], baseline.raw) ||
            baseline.source && !same(await legacy(host), baseline.source)) throw Error('配置已被别处更改，请重新读取。');
          checkSource(captured, guard);
          transformed = true;
          return { ...variables, [STORAGE_KEY]: clone(saved) };
        }, baseline.options);
      } catch (error) { writeError = error; }
      if (writeError && !transformed) { writeError.requiresReload = false; throw writeError; }
      let result;
      try {
        checkSource(captured, guard);
        result = await snapshot(host, guard);
        checkSource(captured, guard);
        if (!transformed || !same(result.revision.raw, saved) || writeError && same(result.revision, baseline)) {
          if (writeError && same(result.revision, baseline)) writeError.requiresReload = false;
          throw writeError || Error('提交后配置与保存值不一致。');
        }
      } catch (error) {
        if (writeError) { writeError.requiresReload ??= true; if (writeError.requiresReload && proof) proof.revoked = true; throw writeError; }
        if (proof) proof.revoked = true;
        return { ...saved, warning: '配置已提交，但复核失败，请重新读取。', revision: null };
      }
      if (proof) proof.revoked = true;
      return { ...saved, revision: result.revision, warning: writeError ? '配置已保存，但宿主未返回成功响应。' : '' };
    };
    const task = queue.then(execute);
    queue = task.catch(() => {});
    return task;
  }
  const api = Object.freeze({
    status: () => ({ key: KEY, ready: !disposed, storage: 'script-variables', domains: DOMAINS }),
    defaults: () => normalize(), normalize, normalizePath, allPaths, patternMatches, isHidden, isLocked,
    invalidFields, filterData, affectsLocked, readConfig, readSnapshot, saveConfig, promptSnapshot,
    getPromptTrimConfig, setPromptTrimConfig,
    dispose() { disposed = true; epoch++; cachedPresentNames = []; matcherCache = { key: '', matcher: null };
      clearPromptSnapshot(); subscriptions.splice(0).forEach(item => item.stop());
      contract.releaseGlobal(KEY, api); if (modules[KEY] === api) delete modules[KEY]; return true; },
  });
  modules[KEY] = api;
  // The worldbook reads {{get_message_variable::*_data_for_ai}}. Native floors no longer keep these
  // snapshots, so they are placed on the latest floor in memory for this request only.
  const SNAPSHOT_KEYS = Object.freeze(DOMAINS.map(domain => `${domain}_for_ai`));
  // promptCreated 记录本次为写快照临时补出的 variables 结构，清理时一并删除，楼层恢复原样，
  // 否则剧情归档和战斗提示模式比对楼层签名时会误判“楼层已变化”。
  let promptConfig = null, promptTarget = null, promptCreated = null;
  function hostStorage() {
    try { return (after?.getHost?.()?.window || window).localStorage || null; }
    catch { return null; }
  }
  function normalizePromptTrimConfig(raw) {
    const src = record(raw) ? raw : {};
    const clampInt = (val, fallback) => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.max(-1, Math.min(999, Math.floor(n))) : fallback;
    };
    return {
      stripOrdinaryNpcStats: Boolean(src.stripOrdinaryNpcStats),
      limitEventHistory: Boolean(src.limitEventHistory),
      eventHistoryLimit: clampInt(src.eventHistoryLimit, PROMPT_TRIM_DEFAULTS.eventHistoryLimit),
      importantEventHistoryLimit: clampInt(src.importantEventHistoryLimit, PROMPT_TRIM_DEFAULTS.importantEventHistoryLimit),
      compactAbilityNames: Boolean(src.compactAbilityNames),
      dynamicActivateNpc: Boolean(src.dynamicActivateNpc),
      amRecentOnly: Boolean(src.amRecentOnly),
      dynamicActivateOtherItems: Boolean(src.dynamicActivateOtherItems),
      keepImportantNpcFull: src.keepImportantNpcFull === undefined ? PROMPT_TRIM_DEFAULTS.keepImportantNpcFull : Boolean(src.keepImportantNpcFull),
    };
  }
  function getPromptTrimConfig() {
    try { return normalizePromptTrimConfig(JSON.parse(hostStorage()?.getItem(PROMPT_TRIM_KEY) || 'null')); }
    catch { return { ...PROMPT_TRIM_DEFAULTS }; }
  }
  function setPromptTrimConfig(next) {
    const normalized = normalizePromptTrimConfig({ ...getPromptTrimConfig(), ...(record(next) ? next : {}) });
    try { hostStorage()?.setItem(PROMPT_TRIM_KEY, JSON.stringify(normalized)); } catch { /* Optional storage. */ }
    return normalized;
  }
  function isOrdinaryHumanNpc(npc) {
    if (!record(npc) || npc.$完全自主造物 === true) return false;
    const seq = String(npc.当前序列 ?? '').trim();
    if (!['普通人', '无', ''].includes(seq)) return false;
    const div = String(npc.神性 ?? '').trim();
    return div === '' || div === '0' || div === '无' || div === 'N/A';
  }
  function trimEventHistoryValue(history, limit) {
    if (limit < 0) return history;
    if (Array.isArray(history)) {
      if (history.length <= limit) return history;
      return limit === 0 ? [] : history.slice(-limit);
    }
    if (record(history)) {
      const entries = Object.entries(history);
      if (entries.length <= limit) return history;
      return limit === 0 ? {} : Object.fromEntries(entries.slice(-limit));
    }
    return history;
  }
  function compactAbilityListValue(abilities) {
    if (Array.isArray(abilities)) {
      return abilities.map(item => record(item) && typeof item.名称 === 'string' && item.名称.trim() ? item.名称.trim() : item);
    }
    if (record(abilities)) {
      const out = {};
      for (const [key, item] of Object.entries(abilities)) {
        if (key === '$meta') { out[key] = item; continue; }
        out[key] = record(item) && typeof item.名称 === 'string' && item.名称.trim() ? item.名称.trim() : item;
      }
      return out;
    }
    return abilities;
  }
  function stripPromptNoiseTags(text) {
    return String(text || '')
      .replace(/<recall>[\s\S]*?<\/recall>/gi, ' ')
      .replace(/<UpdateVariable\b[\s\S]*?<\/UpdateVariable>/gi, ' ');
  }
  function parsePresentNamesText(text) {
    return String(text || '').split(/[;；,，、\n]+/).map(s => s.trim()).filter(Boolean);
  }
  async function refreshPresentNamesFromDb(timeoutMs = 80) {
    if (disposed) return cachedPresentNames;
    if (presentNamesInFlight) return presentNamesInFlight;
    const hostWin = after?.getHost?.()?.window || window;
    const tableApi = hostWin.AutoCardUpdaterAPI || hostWin.parent?.AutoCardUpdaterAPI || window.AutoCardUpdaterAPI || window.parent?.AutoCardUpdaterAPI;
    if (!tableApi?.exportTableAsJson) return cachedPresentNames;
    const task = (async () => {
      try {
        const raw = await Promise.race([
          Promise.resolve(tableApi.exportTableAsJson()),
          new Promise(resolve => setTimeout(() => resolve(null), timeoutMs)),
        ]);
        if (!raw || disposed) return cachedPresentNames;
        const tables = typeof raw === 'string' ? JSON.parse(raw) : raw;
        const sheet = Object.values(tables || {}).find(table => table?.name === '全局数据表');
        const [header, ...rows] = Array.isArray(sheet?.content) ? sheet.content : [];
        const col = Array.isArray(header) ? header.indexOf('在场角色姓名') : -1;
        if (col >= 0) {
          const val = rows.map(row => row?.[col]).filter(v => String(v ?? '').trim()).at(-1);
          cachedPresentNames = parsePresentNamesText(val);
        }
      } catch { /* Optional table source. */ }
      finally { presentNamesInFlight = null; }
      return cachedPresentNames;
    })();
    presentNamesInFlight = task;
    return task;
  }
  function ensureTableCallback() {
    if (tableCallbackBound) return;
    const hostWin = after?.getHost?.()?.window || window;
    const tableApi = hostWin.AutoCardUpdaterAPI || hostWin.parent?.AutoCardUpdaterAPI || window.AutoCardUpdaterAPI || window.parent?.AutoCardUpdaterAPI;
    if (typeof tableApi?.registerTableUpdateCallback === 'function') {
      tableCallbackBound = true;
      try {
        tableApi.registerTableUpdateCallback(() => {
          if (!disposed && getPromptTrimConfig().dynamicActivateNpc) void refreshPresentNamesFromDb(120);
        });
      } catch { /* Optional callback. */ }
    }
  }
  function getNpcMatcher(npcMap) {
    const entries = Object.entries(npcMap).filter(([k, v]) => k !== '$meta' && record(v));
    const cacheKey = entries.map(([k, v]) => `${k}\u0000${String(v?.名称 ?? '')}`).join('\u0001');
    if (matcherCache.key === cacheKey && matcherCache.matcher) return matcherCache.matcher;
    const termMap = new Map();
    const addTerm = (term, npcKey) => {
      const clean = String(term || '').trim();
      if (clean.length < 2 || GENERIC_NPC_TERMS.has(clean)) return;
      let set = termMap.get(clean);
      if (!set) { set = new Set(); termMap.set(clean, set); }
      set.add(npcKey);
    };
    for (const [key, npc] of entries) {
      addTerm(key, key);
      if (typeof npc.名称 === 'string' && npc.名称.trim() !== key) addTerm(npc.名称, key);
      for (const rawName of [key, npc.名称]) {
        if (typeof rawName !== 'string' || !/[·・]/.test(rawName)) continue;
        for (const part of rawName.split(/[·・]/)) addTerm(part, key);
      }
    }
    const terms = [...termMap.keys()].sort((a, b) => b.length - a.length);
    const regex = terms.length
      ? new RegExp(terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g')
      : null;
    const matcher = { regex, termMap, totalCount: entries.length };
    matcherCache = { key: cacheKey, matcher };
    return matcher;
  }
  function buildActivationHaystack(trimConfig, runtimeContext = null) {
    const chat = Array.isArray(runtimeContext?.chat)
      ? runtimeContext.chat
      : (after?.getHost?.()?.window?.SillyTavern?.getContext?.()?.chat || []);
    const presentNames = Array.isArray(runtimeContext?.presentNames) ? runtimeContext.presentNames : cachedPresentNames;
    const scanResult = runtimeContext?.scanResult || null;
    const chunks = [];
    if (presentNames.length) chunks.push(presentNames.join('\n'));
    const amIds = new Set();
    let userTexts = 0, assistantTexts = 0;
    for (let i = chat.length - 1; i >= 0 && (userTexts < 2 || assistantTexts < 2); i--) {
      const m = chat[i];
      if (!m || m.is_system) continue;
      const raw = String(m.mes || '');
      if (m.is_user) {
        if (userTexts === 0) {
          const recallMatch = raw.match(/<recall>([\s\S]*?)<\/recall>/i);
          if (recallMatch) {
            const recallBody = recallMatch[1];
            if (!trimConfig.amRecentOnly) {
              for (const id of (recallBody.match(/\bAM\d+\b/g) || [])) amIds.add(id);
            } else {
              let group = '';
              let sawGroup = false;
              for (const line of recallBody.split(/\r?\n/)) {
                const header = line.match(/^\s*(now|today|days|weeks|months|seasons|old|unknown)\s*=/i);
                if (header) { group = header[1].toLowerCase(); sawGroup = true; continue; }
                if (!sawGroup || group === 'now' || group === 'today') {
                  for (const id of (line.match(/\bAM\d+\b/g) || [])) amIds.add(id);
                }
              }
            }
          }
        }
        if (userTexts < 2) { chunks.push(stripPromptNoiseTags(raw).slice(-6000)); userTexts++; }
      } else if (assistantTexts < 2) {
        chunks.push(stripPromptNoiseTags(raw).slice(-8000));
        assistantTexts++;
      }
    }
    if (amIds.size > 0 && Array.isArray(scanResult?.sortedEntries)) {
      for (const entry of scanResult.sortedEntries) {
        if (!entry) continue;
        const keys = Array.isArray(entry.key) ? entry.key : [];
        const comment = typeof entry.comment === 'string' ? entry.comment.trim() : '';
        if (amIds.has(comment) || keys.some(k => amIds.has(String(k || '').trim()))) {
          if (typeof entry.content === 'string' && entry.content) chunks.push(entry.content);
        }
      }
    }
    return chunks.length ? chunks.join('\n') : '';
  }
  function collectActiveNpcKeys(visible, trimConfig, haystack) {
    const npcMap = visible.npc_data;
    const active = new Set();
    const matcher = getNpcMatcher(npcMap);
    if (!matcher.totalCount) return active;
    const relationships = record(visible.stat_data?.人物关系列表) ? visible.stat_data.人物关系列表 : null;

    // 1. Landmark match (exact leaf landmark only, not broad city/country) + starred important NPCs
    const rawLandmark = String(visible.stat_data?.当前地标 || '').trim();
    const leafLandmark = (rawLandmark.split('/').filter(Boolean).at(-1) || rawLandmark).trim();
    const validLandmark = leafLandmark.length >= 2 && !['未知', '无'].includes(leafLandmark) ? leafLandmark : '';
    for (const [name, npc] of Object.entries(npcMap)) {
      if (name === '$meta' || !record(npc)) continue;
      if (trimConfig.keepImportantNpcFull && (npc.isImportant === true || relationships?.[name]?.isImportant === true)) {
        active.add(name);
        continue;
      }
      if (validLandmark) {
        const npcLoc = String(npc.所处地点 || '').trim();
        if (npcLoc && npcLoc.includes(validLandmark)) active.add(name);
      }
    }

    // 2. Single-pass compiled regex match across combined haystack
    if (matcher.regex && haystack && active.size < matcher.totalCount) {
      matcher.regex.lastIndex = 0;
      let match;
      while ((match = matcher.regex.exec(haystack)) !== null) {
        const hitSet = matcher.termMap.get(match[0]);
        if (hitSet) {
          for (const k of hitSet) active.add(k);
          if (active.size >= matcher.totalCount) break;
        }
      }
    }
    return active;
  }
  const GENERIC_ITEM_TERMS = new Set(['未知', '无', '其他', '物品', '道具', '杂物', '材料']);
  function buildDormantItemCard(key, item) {
    if (!record(item)) return item;
    const card = {};
    const title = item.名称 ?? item.name ?? key;
    if (title !== undefined && title !== '') {
      card[item.名称 !== undefined ? '名称' : (item.name !== undefined ? 'name' : '名称')] = title;
    }
    if (item.数量 !== undefined) card.数量 = item.数量;
    else if (item.quantity !== undefined) card.quantity = item.quantity;
    if (item.单位 !== undefined && item.单位 !== '') card.单位 = item.单位;
    else if (item.unit !== undefined && item.unit !== '') card.unit = item.unit;
    return card;
  }
  function trimOtherItemsByHaystack(list, haystack) {
    const entries = Array.isArray(list)
      ? list.map((item, idx) => [idx, item])
      : Object.entries(list).filter(([key]) => key !== '$meta');
    if (!entries.length) return list;
    const termMap = new Map();
    const addTerm = (term, id) => {
      const clean = String(term || '').trim();
      if (clean.length < 2 || GENERIC_ITEM_TERMS.has(clean)) return;
      let set = termMap.get(clean);
      if (!set) { set = new Set(); termMap.set(clean, set); }
      set.add(id);
    };
    for (const [id, item] of entries) {
      if (record(item)) {
        addTerm(item.名称, id);
        addTerm(item.name, id);
      }
      if (typeof id === 'string' && !/^\d+$/.test(id)) addTerm(id, id);
    }
    const activeIds = new Set();
    const terms = [...termMap.keys()].sort((a, b) => b.length - a.length);
    if (terms.length && haystack) {
      const regex = new RegExp(terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
      let match;
      while ((match = regex.exec(haystack)) !== null) {
        const hitSet = termMap.get(match[0]);
        if (hitSet) for (const id of hitSet) activeIds.add(id);
      }
    }
    if (Array.isArray(list)) {
      return list.map((item, idx) => (activeIds.has(idx) ? item : buildDormantItemCard('', item)));
    }
    for (const [key, item] of entries) {
      if (!activeIds.has(key)) list[key] = buildDormantItemCard(key, item);
    }
    return list;
  }
  function buildDormantNpcCard(name, npc, rel) {
    const card = {};
    card.名称 = npc.名称 || name;
    if (npc.身份 !== undefined && npc.身份 !== '') card.身份 = npc.身份;
    if (npc.当前序列 !== undefined && npc.当前序列 !== '') card.当前序列 = npc.当前序列;
    if (npc.所处地点 !== undefined && npc.所处地点 !== '') card.所处地点 = npc.所处地点;
    if (record(rel)) {
      if (rel.关系 !== undefined && rel.关系 !== '' && rel.关系 !== '未知') card.关系 = rel.关系;
      if (rel.好感度 !== undefined && rel.好感度 !== '') card.好感度 = rel.好感度;
      const callName = rel['对<User>的称呼'] || rel['对你的称呼'];
      if (callName && callName !== '<User>' && callName !== '未知') card['对<User>的称呼'] = callName;
    }
    if (npc.关键记忆 !== undefined && npc.关键记忆 !== '') {
      if (record(npc.关键记忆)) {
        const memEntries = Object.entries(npc.关键记忆);
        card.关键记忆 = memEntries.length > 3 ? Object.fromEntries(memEntries.slice(-3)) : npc.关键记忆;
      } else if (Array.isArray(npc.关键记忆)) {
        card.关键记忆 = npc.关键记忆.slice(-3);
      } else {
        card.关键记忆 = String(npc.关键记忆).slice(0, 180);
      }
    }
    if (npc.isImportant === true || rel?.isImportant === true) card.isImportant = true;
    return card;
  }
  function applyPromptTrimForMainAi(visible, trimConfig, runtimeContext = null) {
    if (!trimConfig.stripOrdinaryNpcStats && !trimConfig.limitEventHistory &&
      !trimConfig.compactAbilityNames && !trimConfig.dynamicActivateNpc &&
      !trimConfig.dynamicActivateOtherItems) return visible;
    const needHaystack = trimConfig.dynamicActivateNpc || trimConfig.dynamicActivateOtherItems;
    const haystack = needHaystack ? buildActivationHaystack(trimConfig, runtimeContext) : '';
    if (record(visible?.npc_data)) {
      const relationships = record(visible.stat_data?.人物关系列表) ? visible.stat_data.人物关系列表 : null;
      const activeSet = trimConfig.dynamicActivateNpc ? collectActiveNpcKeys(visible, trimConfig, haystack) : null;
      for (const [name, npc] of Object.entries(visible.npc_data)) {
        if (name === '$meta' || !record(npc)) continue;
        if (activeSet && !activeSet.has(name)) {
          visible.npc_data[name] = buildDormantNpcCard(name, npc, relationships?.[name]);
          continue;
        }
        if (trimConfig.stripOrdinaryNpcStats && isOrdinaryHumanNpc(npc)) {
          for (const key of ORDINARY_NPC_STRIP_KEYS) delete npc[key];
        }
        if (trimConfig.limitEventHistory && npc.事件历史 !== undefined) {
          const isImportant = npc.isImportant === true || relationships?.[name]?.isImportant === true;
          const limit = isImportant ? trimConfig.importantEventHistoryLimit : trimConfig.eventHistoryLimit;
          npc.事件历史 = trimEventHistoryValue(npc.事件历史, limit);
        }
        if (trimConfig.compactAbilityNames && npc.能力清单 !== undefined) {
          npc.能力清单 = compactAbilityListValue(npc.能力清单);
        }
      }
      if (activeSet && relationships) {
        for (const relName of Object.keys(relationships)) {
          if (relName === '$meta') continue;
          if (Object.hasOwn(visible.npc_data, relName) && !activeSet.has(relName)) {
            delete relationships[relName];
          }
        }
      }
    }
    if (trimConfig.dynamicActivateOtherItems &&
      (record(visible?.stat_data?.其他列表) || Array.isArray(visible?.stat_data?.其他列表))) {
      visible.stat_data.其他列表 = trimOtherItemsByHaystack(visible.stat_data.其他列表, haystack);
    }
    return visible;
  }
  function promptSnapshot(data, config, runtimeContext = null) {
    const visible = filterData(data, config);
    applyPromptTrimForMainAi(visible, getPromptTrimConfig(), runtimeContext);
    return Object.fromEntries(DOMAINS.map(domain => [`${domain}_for_ai`, visible[domain] ?? {}]));
  }
  function latestVariables() {
    const chat = after?.getHost?.()?.window?.SillyTavern?.getContext?.()?.chat;
    const message = Array.isArray(chat) ? chat.at(-1) : null;
    if (!message) return null;
    const created = { message, array: false, swipe: null };
    if (!Array.isArray(message.variables)) { message.variables = []; created.array = true; }
    const swipe = Number.isInteger(message.swipe_id) ? message.swipe_id : 0;
    if (!record(message.variables[swipe])) {
      created.swipe = { index: swipe, had: Object.hasOwn(message.variables, swipe), value: message.variables[swipe],
        length: message.variables.length };
      message.variables[swipe] = {};
    }
    promptCreated = created;
    return message.variables[swipe];
  }
  function sourceData(target) {
    if (DOMAINS.some(domain => record(target[domain]))) return target;
    const chat = after?.getHost?.()?.window?.SillyTavern?.getContext?.()?.chat || [];
    for (let index = chat.length - 1; index >= 0; index--) {
      const message = chat[index], vars = message?.variables?.[Number.isInteger(message?.swipe_id) ? message.swipe_id : 0];
      if (record(vars) && DOMAINS.some(domain => record(vars[domain]))) return vars;
    }
    return {};
  }
  function clearPromptSnapshot() {
    if (promptTarget) SNAPSHOT_KEYS.forEach(key => { delete promptTarget[key]; });
    const created = promptCreated;
    if (created && promptTarget && Object.keys(promptTarget).length === 0) {
      const { message } = created;
      if (created.array) delete message.variables;
      else if (created.swipe && Array.isArray(message.variables) && message.variables[created.swipe.index] === promptTarget) {
        if (created.swipe.had) message.variables[created.swipe.index] = created.swipe.value;
        else { delete message.variables[created.swipe.index]; message.variables.length = created.swipe.length; }
      }
    }
    promptCreated = null;
    promptTarget = null;
  }
  let suppressPromptSnapshot = false;
  async function preparePromptConfig(type, options, dryRun) {
    if (disposed) return;
    suppressPromptSnapshot = Boolean(
      modules['cryptLord.variableSettlementApi']?.isGenerating?.()
      || dryRun || options?.dryRun || options?.params?.dryRun
      || ['quiet', 'quiet_prompt'].includes(type) || options?.quiet_prompt || options?.params?.quiet_prompt
    );
    if (suppressPromptSnapshot) return;
    ensureTableCallback();
    const jobs = [readConfig().then(cfg => { promptConfig = cfg; }).catch(error => {
      promptConfig = null;
      console.warn(`[${KEY}] 变量可见性配置读取失败，本次按默认配置发送变量`, error);
    })];
    if (getPromptTrimConfig().dynamicActivateNpc) jobs.push(refreshPresentNamesFromDb(80));
    await Promise.all(jobs);
  }
  async function applyPromptSnapshot(scanResult = null) {
    if (disposed || suppressPromptSnapshot || modules['cryptLord.variableSettlementApi']?.isGenerating?.()) return;
    clearPromptSnapshot();
    if (!promptConfig) await preparePromptConfig();
    const target = latestVariables();
    if (!target) return;
    promptTarget = target;
    if (disposed) return clearPromptSnapshot();
    const chat = after?.getHost?.()?.window?.SillyTavern?.getContext?.()?.chat || [];
    Object.assign(target, promptSnapshot(sourceData(target), promptConfig || normalize(), {
      scanResult,
      chat,
      presentNames: cachedPresentNames,
    }));
  }
  const events = after?.tavernEvents?.();
  const bindings = [
    [events?.CHAT_CHANGED, () => { epoch++; promptConfig = null; suppressPromptSnapshot = false; cachedPresentNames = []; matcherCache = { key: '', matcher: null }; clearPromptSnapshot(); }],
    [events?.GENERATION_AFTER_COMMANDS, preparePromptConfig],
    [events?.WORLDINFO_SCAN_DONE, applyPromptSnapshot],
    // Macros are substituted after PROMPT_READY; SETTINGS_READY is the last point before dispatch.
    [events?.CHAT_COMPLETION_SETTINGS_READY, clearPromptSnapshot],
    // Dry runs (token counting) stop after PROMPT_READY and never dispatch.
    [events?.CHAT_COMPLETION_PROMPT_READY, data => { if (data?.dryRun) clearPromptSnapshot(); }],
    [events?.GENERATION_ENDED, () => { promptConfig = null; suppressPromptSnapshot = false; clearPromptSnapshot(); }],
    [events?.GENERATION_STOPPED, () => { promptConfig = null; suppressPromptSnapshot = false; clearPromptSnapshot(); }],
  ];
  for (const [name, handler] of bindings) {
    const subscription = name ? after.bindEvent(name, handler) : null;
    if (subscription) subscriptions.push(subscription);
  }
  contract.initializeGlobal(KEY, api);
})();
