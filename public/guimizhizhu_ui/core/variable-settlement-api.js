(() => {
  'use strict';

  const KEY = 'cryptLord.variableSettlementApi';
  const HOST_API_KEY = 'cryptLord.hostApi';
  const VARIABLE_PATCH_KEY = 'cryptLord.variablePatch';
  const CONTEXT_CONFIG_KEY = 'cryptLord.aiContextConfig';
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }

  const SETTINGS_KEY = 'cryptLord.variableSettlement';
  let queue = Promise.resolve(), disposed = false, epoch = 0;
  const results = new WeakMap(), settingsProofs = new WeakMap(), floorProofs = new WeakMap(), subscriptions = [];
  const activeGenerations = new Map();
  let templateCache = null;
  const after = modules['cryptLord.afterNativeHost'];
  const stContext = () => window.SillyTavern?.getContext?.() || null;

  function syncSendButton() {
    const ctx = stContext();
    if (!ctx) return;
    if (activeGenerations.size > 0) {
      ctx.deactivateSendButtons?.();
      return;
    }
    if (!modules['cryptLord.nativeFloor']?.hasActiveTurn?.()) ctx.activateSendButtons?.();
  }

  function stopGeneration(generationId) {
    const runState = activeGenerations.get(generationId);
    if (!runState || runState.stopped) return false;
    runState.stopped = true;
    try { runState.abortController?.abort(); } catch { /* Best-effort abort. */ }
    if (typeof window.stopGenerationById === 'function') {
      try { window.stopGenerationById(generationId); } catch { /* Best-effort cancellation. */ }
    }
    return true;
  }

  function buildChatCompletionsUrl(apiUrl) {
    const base = String(apiUrl || '').trim().replace(/\/+$/, '');
    if (!base) return '';
    if (/\/chat\/completions$/i.test(base)) return base;
    if (/\/v1$/i.test(base)) return `${base}/chat/completions`;
    return `${base}/v1/chat/completions`;
  }

  async function requestCustomApiDirect(settings, messages, signal) {
    const url = buildChatCompletionsUrl(settings.apiUrl);
    if (!url) throw new Error('自定义 API 地址无效。');
    const headers = { 'Content-Type': 'application/json' };
    if (settings.apiKey) headers.Authorization = `Bearer ${settings.apiKey}`;
    const response = await globalThis.fetch(url, {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        model: settings.model,
        messages: messages.map(m => ({ role: m.role, content: String(m.content || '') })),
        stream: false,
      }),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status}${errText ? `: ${errText.slice(0, 200)}` : ''}`);
    }
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) return content.map(part => part?.text || '').join('');
    return String(payload?.content || '');
  }
  const DEFAULTS = Object.freeze({
    enabled: true,
    streamingEnabled: false,
    gemini37fPrefill: false,
    useCustomApi: false,
    apiUrl: '',
    apiKey: '',
    model: '',
    retryLimit: 3,
  });

  const clone = value => root.utils?.clone ? root.utils.clone(value)
    : (value === undefined ? undefined : (typeof window.structuredClone === 'function' ? window.structuredClone(value) : JSON.parse(JSON.stringify(value))));
  const record = value => root.utils?.record ? root.utils.record(value)
    : Boolean(value && typeof value === 'object' && !Array.isArray(value));

  function normalizeSettings(value) {
    if (value !== undefined && !record(value)) throw new Error('独立 API 配置格式无效，请检查脚本设置。');
    const source = { ...DEFAULTS, ...(record(value) ? value : {}) };
    for (const key of ['enabled', 'streamingEnabled', 'gemini37fPrefill', 'useCustomApi']) {
      if (typeof source[key] !== 'boolean') throw new Error(`独立 API 配置 ${key} 必须是开关值。`);
    }
    for (const key of ['apiUrl', 'apiKey', 'model']) {
      if (typeof source[key] !== 'string') throw new Error(`独立 API 配置 ${key} 必须是文本。`);
    }
    const retryLimit = Number(source.retryLimit);
    return Object.freeze({
      enabled: Boolean(source.enabled),
      streamingEnabled: Boolean(source.streamingEnabled),
      gemini37fPrefill: Boolean(source.gemini37fPrefill),
      useCustomApi: Boolean(source.useCustomApi),
      apiUrl: String(source.apiUrl || '').trim(),
      apiKey: String(source.apiKey || '').trim(),
      model: String(source.model || '').trim(),
      retryLimit: Number.isFinite(retryLimit)
        ? Math.max(0, Math.min(999, Math.floor(retryLimit)))
        : DEFAULTS.retryLimit,
    });
  }

  async function hostApi() {
    return contract.waitGlobalInitialized(HOST_API_KEY, { timeoutMs: 10000 });
  }

  function scriptOptions(host) {
    const options = host.scriptVariableOptions?.() || { type: 'script', script_id: host.getScriptId?.() };
    if (options.type !== 'script' || !options.script_id) throw new Error('独立 API 配置未能确定 script_id，已停止读写。');
    return options;
  }

  function same(left, right) {
    if (Object.is(left, right)) return true;
    if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') return false;
    const tagL = Object.prototype.toString.call(left), tagR = Object.prototype.toString.call(right);
    if (tagL !== tagR) return false;
    if (tagL === '[object Date]') return left.toISOString() === right.toISOString();
    if (tagL === '[object RegExp]') return left.source === right.source && left.flags === right.flags;
    if (Array.isArray(left)) {
      if (left.length !== right.length) return false;
      for (let i = 0; i < left.length; i += 1) if (!same(left[i], right[i])) return false;
      return true;
    }
    const keysL = Object.keys(left).filter(k => left[k] !== undefined);
    const keysR = Object.keys(right).filter(k => right[k] !== undefined);
    if (keysL.length !== keysR.length) return false;
    for (const k of keysL) {
      if (!Object.hasOwn(right, k) || !same(left[k], right[k])) return false;
    }
    return true;
  }
  function check(guard) {
    if (disposed || modules[KEY] !== api || guard && !guard()) throw new Error('独立 API 操作已取消。');
  }
  const scopedGuard = (guard, token = epoch) => () => !disposed && token === epoch && (!guard || guard());
  function sourceFor(host) {
    return { host, after, document: after?.getHost?.()?.document, token: epoch, options: clone(scriptOptions(host)) };
  }
  function checkSource(source, guard) {
    check(guard);
    if (source.token !== epoch || modules[HOST_API_KEY] !== source.host ||
      modules['cryptLord.afterNativeHost'] !== source.after || after?.getHost?.()?.document !== source.document)
      throw Error('变量操作来源已变化，请重新读取');
    if (!same(scriptOptions(source.host), source.options)) throw Error('独立 API 脚本身份已改变，请重新读取。');
  }
  async function snapshot(host, guard) {
    check(guard);
    const source = sourceFor(host);
    const options = scriptOptions(host);
    const variables = await host.getVariables(options);
    check(guard);
    checkSource(source, guard);
    if (!record(variables)) throw new Error('读取独立 API 脚本设置失败。');
    if (!same(options, scriptOptions(host))) throw new Error('独立 API 脚本身份已改变，请重新读取。');
    const revision = { options: clone(options), exists: Object.hasOwn(variables, SETTINGS_KEY), raw: clone(variables[SETTINGS_KEY]) };
    settingsProofs.set(revision, { source, public: clone(revision) });
    return { settings: normalizeSettings(variables[SETTINGS_KEY]), revision };
  }
  async function readSnapshot(guard) {
    guard = scopedGuard(guard);
    await queue;
    check(guard);
    return snapshot(await hostApi(), guard);
  }
  async function readSettings() { return (await readSnapshot()).settings; }
  function validateCustom(settings) {
    if (!settings.useCustomApi) return;
    let url;
    try { url = new URL(settings.apiUrl); } catch { /* Report a configuration error without leaking credentials. */ }
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      throw new Error('独立 API URL 必须是无内嵌账号密码的 HTTP(S) 地址。');
    }
    if (!settings.model) throw new Error('请填写独立 API 模型名。');
  }
  function saveSettings(value, revision, guard) {
    const next = normalizeSettings(value), expected = clone(revision);
    validateCustom(next);
    guard = scopedGuard(guard);
    const proof = revision ? settingsProofs.get(revision) : null;
    const execute = async () => {
      check(guard);
      if (revision && (!proof || proof.revoked || !same(proof.public, expected)))
        throw Error('独立 API 来源凭据无效或配置已被别处更改，请重新读取。');
      if (proof) checkSource(proof.source, guard);
      const host = await hostApi();
      const current = await snapshot(host, guard);
      const baseline = expected || current.revision;
      const source = proof?.source || settingsProofs.get(current.revision).source;
      if (!same(current.revision, baseline)) throw new Error('独立 API 配置已被别处更改，请重新读取。');
      const stored = { ...(record(baseline.raw) ? clone(baseline.raw) : {}), ...clone(next) };
      let transformed = false, writeError = null;
      try {
        await host.updateVariablesWith(variables => {
          checkSource(source, guard);
          if (!record(variables) || Object.hasOwn(variables, SETTINGS_KEY) !== baseline.exists || !same(variables[SETTINGS_KEY], baseline.raw))
            throw new Error('独立 API 配置已被别处更改，请重新读取。');
          transformed = true;
          return { ...variables, [SETTINGS_KEY]: clone(stored) };
        }, baseline.options);
      } catch (error) { writeError = error; }
      if (writeError && !transformed) { writeError.requiresReload = false; throw writeError; }
      try {
        checkSource(source, guard);
        const result = await snapshot(host, guard);
        checkSource(source, guard);
        if (!transformed || !same(result.revision.raw, stored) || writeError && same(result.revision, baseline)) {
          if (writeError && same(result.revision, baseline)) writeError.requiresReload = false;
          throw writeError || Error('提交后配置与保存值不一致。');
        }
        if (proof) proof.revoked = true;
        return { ...next, revision: result.revision, warning: writeError ? '独立 API 配置已保存，但宿主未返回成功响应。' : '' };
      } catch (error) {
        if (writeError) { writeError.requiresReload ??= true; if (writeError.requiresReload && proof) proof.revoked = true; throw writeError; }
        if (proof) proof.revoked = true;
        return { ...next, warning: '独立 API 配置已提交，但复核失败，请重新读取。', revision: null };
      }
    };
    const task = queue.then(execute);
    queue = task.catch(() => {});
    return task;
  }
  async function getModelList(customApi, guard) {
    const config = { apiurl: String(customApi?.apiurl || '').trim(), key: String(customApi?.key || '').trim() };
    validateCustom({ useCustomApi: true, apiUrl: config.apiurl, model: 'model-list' });
    guard = scopedGuard(guard);
    check(guard);
    const host = await hostApi(), source = sourceFor(host);
    checkSource(source, guard);
    const names = await host.getModelList(config);
    check(guard);
    checkSource(source, guard);
    if (!Array.isArray(names) || names.some(name => typeof name !== 'string')) throw new Error('模型列表格式无效。');
    return [...new Set(names.map(name => name.trim()).filter(Boolean))];
  }

  function responseText(response) {
    return typeof response === 'string' ? response : String(response?.content || '');
  }

  function variablePrompt() {
    return [
      '你是诡秘之主跑团的变量结算副模型。只根据本轮给出的真实状态、玩家行动和正文，生成最小必要的变量更新。',
      '不得编造未发生的事件；不要重述正文、不要输出解释、不要引用记忆或历史摘要。',
      '输出必须且只能是 <UpdateVariable><JSONPatch>...</JSONPatch></UpdateVariable>。',
      'JSONPatch 内可以是 {"stat_data":[],"npc_data":[],"world_data":[]}；每项仅允许 add、replace、remove，path 使用 JSON Pointer。',
      '没有需要更新的变量时输出三个空数组。',
    ].join('\n');
  }

  // revisionOnly: return only the raw entry revision, skipping JSON parsing and template merging.
  async function originalVariableTemplate(host, name, guard, revisionOnly = false, useCache = false) {
    const binding = clone(await host.getCharWorldbookNames('current'));
    check(guard);
    if (useCache && templateCache && same(templateCache.binding, binding) && templateCache.host === host) {
      const cached = templateCache.templates[name];
      if (revisionOnly) return { revision: templateCache.revision };
      if (typeof cached === 'string' && cached.trim()) return { content: cached.trim(), revision: templateCache.revision };
    }
    const primary = binding?.primary || '1源堡';
    const books = [...new Set([...(binding?.additional || []), '2历史孔隙']
      .filter(book => book && book !== primary)), primary];
    const selected = new Map(), revision = { binding, books: [] };
    const loadedBooks = await Promise.all(books.map(async book => {
      try {
        const rows = await host.getWorldbook(book);
        return { book, rows };
      } catch (error) {
        if (book !== primary && /世界书.*(?:不存在|未找到)|未能找到世界书|(?:worldbook|lorebook).*?(?:not found|does not exist)/i.test(String(error?.message || error))) {
          return { book, missing: true };
        }
        throw error;
      }
    }));
    check(guard);
    for (const item of loadedBooks) {
      if (item.missing) { revision.books.push({ book: item.book, missing: true }); continue; }
      const { book, rows } = item;
      if (!Array.isArray(rows)) throw Error('变量提示词世界书读取失败');
      const relevant = rows.filter(entry => {
        const title = String(entry?.name ?? entry?.comment ?? '');
        return title.includes('【模板】') && title.includes('提示词模板');
      });
      const clonedRelevant = clone(relevant);
      revision.books.push({ book, entries: clonedRelevant });
      if (!revisionOnly) {
        for (const entry of clonedRelevant) {
          const title = String(entry.name ?? entry.comment ?? '');
          selected.set(title, { book, entry });
        }
      }
    }
    if (!same(binding, await host.getCharWorldbookNames('current'))) throw Error('变量模板世界书绑定已变化，未请求模型');
    if (revisionOnly) return { revision };
    let templates = {};
    // Worldbook templates are hand-written; allow raw line breaks inside string literals.
    const escapeControls = text => {
      let out = '', quoted = false, escaped = false;
      for (const char of String(text || '')) {
        if (quoted && !escaped && (char === '\n' || char === '\r' || char === '\t')) {
          out += char === '\n' ? '\\n' : char === '\r' ? '\\r' : '\\t'; continue;
        }
        out += char;
        if (escaped) escaped = false;
        else if (quoted && char === '\\') escaped = true;
        else if (char === '"') quoted = !quoted;
      }
      return out;
    };
    for (const { book, entry } of selected.values()) {
      let parsed;
      try {
        const parser = modules['cryptLord.industryState']?.parseWorldbookJson || modules['cryptLord.abilityState']?.parseWorldbookJson;
        const content = escapeControls(entry.content);
        parsed = parser ? parser(content) :
          JSON.parse(content.replace(/^\s*```(?:jsonc|json)?\s*/i, '').replace(/\s*```\s*$/, '').trim());
        if (!record(parsed)) throw Error('模板集合必须是对象');
      } catch { throw Error(`世界书「${book}」的变量提示词模板 JSON 损坏，未请求模型`); }
      templates = { ...templates, ...parsed };
    }
    if (!record(templates) || typeof templates[name] !== 'string' || !templates[name].trim())
      throw Error(`缺少世界书提示词模板 ${name}，未请求模型`);
    check(guard);
    templateCache = { host, binding, revision, templates };
    return { content: templates[name].trim(), revision };
  }
  function getChatArray() {
    try {
      return modules['cryptLord.afterNativeHost']?.getChatArray?.()
        || globalThis.SillyTavern?.getContext?.()?.chat || null;
    } catch { return null; }
  }
  function floorReadRange(messageId) {
    const fallback = modules['cryptLord.afterNativeHost']?.retainedChatRange?.(messageId) || '0-{{lastMessageId}}';
    const chat = getChatArray();
    if (!Array.isArray(chat) || chat.length <= 6) return fallback;
    let floorIdx = Number.isInteger(messageId) && messageId >= 0 ? messageId : -1;
    if (floorIdx < 0) {
      for (let i = chat.length - 1; i >= 0; i -= 1) {
        if (!chat[i]?.is_user && chat[i]?.role !== 'user') { floorIdx = i; break; }
      }
    }
    let prevAssistantIdx = floorIdx > 0 ? floorIdx - 1 : 0;
    while (prevAssistantIdx > 0 && (chat[prevAssistantIdx]?.is_user || chat[prevAssistantIdx]?.role === 'user')) {
      prevAssistantIdx -= 1;
    }
    const start = Math.max(0, Math.min(prevAssistantIdx, chat.length - 3));
    return `${start}-{{lastMessageId}}`;
  }
  function receipt(result, source) {
    const value = Object.freeze(result);
    results.set(value, { ...source, public: clone(result) });
    return value;
  }
  async function assertResult(result, guard) {
    const saved = results.get(result);
    if (!saved || !same(saved.public, result)) throw Error('变量结算来源凭据无效或结果已被修改');
    const valid = () => { check(guard); return saved.epoch === epoch && modules[KEY] === api; };
    check(valid);
    if (saved.source) checkSource(saved.source, valid);
    if (saved.patchService && modules[VARIABLE_PATCH_KEY] !== saved.patchService) throw Error('变量指令解析服务已变化，未保存旧结果');
    if (saved.normalizer && modules['cryptLord.responseNormalizer'] !== saved.normalizer) throw Error('变量正文归一化服务已变化，未保存旧结果');
    const host = await hostApi();
    const checks = [
      snapshot(host, valid).then(current => {
        if (!same(saved.settingsRevision, current.revision)) throw Error('变量结算设置已变化，未保存旧结果');
      }),
    ];
    if (saved.policy) {
      if (modules[CONTEXT_CONFIG_KEY] !== saved.policyService) throw Error('变量可见性服务已替换或卸载');
      checks.push(saved.policyService.readConfig().then(policy => {
        check(valid);
        if (!same(saved.policy, policy)) throw Error('变量可见性或锁定设置已变化，未保存旧结果');
      }));
    }
    if (saved.template) {
      checks.push(originalVariableTemplate(host, saved.templateName, valid, true, Boolean(events?.WORLDINFO_UPDATED)).then(currentTemplate => {
        if (!same(saved.template.revision, currentTemplate.revision)) throw Error('变量模板来源已变化，未保存旧结果');
      }));
    }
    if (saved.floorSource) checks.push(assertFloorSource(saved.floorSource, valid));
    await Promise.all(checks);
    if (saved.source) checkSource(saved.source, valid);
    check(valid);
  }

  function selectedPages(rows) {
    if (!Array.isArray(rows) || rows.some((row, index) => !record(row) || !Number.isInteger(row.message_id) ||
      row.message_id < 0 || index && row.message_id <= rows[index - 1].message_id ||
      !['assistant', 'user', 'system'].includes(row.role) || !Number.isInteger(row.swipe_id) ||
      row.swipe_id < 0 || !Array.isArray(row.swipes) || !Array.isArray(row.swipes_data) ||
      !Array.isArray(row.swipes_info) || typeof row.swipes[row.swipe_id] !== 'string' ||
      !record(row.swipes_data[row.swipe_id]) || !record(row.swipes_info[row.swipe_id])))
      throw Error('原生消息页格式无效，请重新读取');
    return rows.map(row => ({ message_id: row.message_id, name: row.name, role: row.role, is_hidden: Boolean(row.is_hidden),
      message: row.swipes[row.swipe_id], data: clone(row.swipes_data[row.swipe_id]), extra: clone(row.swipes_info[row.swipe_id]) }));
  }
  function visibleRows(rows) {
    if (!Array.isArray(rows) || rows.some(row => !record(row) || typeof row.message !== 'string' || !record(row.data)))
      throw Error('原生楼层格式无效，请重新读取');
    return rows.map(row => ({ message_id: row.message_id, name: row.name, role: row.role, is_hidden: Boolean(row.is_hidden),
      message: row.message, data: row.data }));
  }
  async function readFloorSource({ messageId = null, guard } = {}) {
    guard = scopedGuard(guard);
    check(guard);
    if (messageId !== null && (!Number.isInteger(messageId) || messageId < 0)) throw Error('楼层编号无效');
    const host = await hostApi(), source = sourceFor(host);
    checkSource(source, guard);
    const range = floorReadRange(messageId);
    const [rawMessages, rawPages] = await Promise.all([
      host.getChatMessages(range),
      host.getChatMessages(range, { include_swipes: true }),
    ]);
    checkSource(source, guard);
    const messages = clone(rawMessages), pages = clone(rawPages);
    const selected = selectedPages(pages).map(({ extra, ...row }) => row);
    if (!same(selected, visibleRows(messages))) throw Error('原生当前页与正文或变量不一致，请重新读取');
    const latest = messages.at(-1);
    const floor = messageId === null ? [...messages].reverse().find(row => row.role === 'assistant')
      : messages.find(row => row.message_id === messageId && row.role === 'assistant');
    if (!floor || !record(floor.data)) throw Error('所选 assistant 楼层没有有效变量对象');
    checkSource(source, guard);
    const chat = getChatArray();
    const chatLen = Array.isArray(chat) ? chat.length : null;
    const loaded = { floor: clone(floor), latest: clone(latest), messages: clone(messages) };
    floorProofs.set(loaded, { source, pages, messages, range, chatLen, public: clone(loaded) });
    return loaded;
  }
  async function assertFloorSource(loaded, guard) {
    const proof = floorProofs.get(loaded);
    if (!proof || !same(loaded, proof.public)) throw Error('原生楼层来源凭据无效或已被修改');
    checkSource(proof.source, guard);
    const chat = getChatArray();
    if (proof.chatLen !== null && (!Array.isArray(chat) || chat.length !== proof.chatLen))
      throw Error('原生正文、行动、消息页或前状态已变化，请重新读取');
    const range = proof.range || '0-{{lastMessageId}}';
    const [fresh, freshMessages] = await Promise.all([
      proof.source.host.getChatMessages(range, { include_swipes: true }),
      proof.source.host.getChatMessages(range),
    ]);
    checkSource(proof.source, guard);
    if (!same(proof.pages, fresh) || !same(proof.messages, freshMessages))
      throw Error('原生正文、行动、消息页或前状态已变化，请重新读取');
    checkSource(proof.source, guard);
  }

  function makeInput({ previousData, userText, narrativeText }) {
    const state = record(previousData) ? previousData : {};
    return [
      `【本回合前状态】\n${JSON.stringify({ stat_data: state.stat_data || {}, npc_data: state.npc_data || {}, world_data: state.world_data || {} })}`,
      `【玩家行动】\n${String(userText || '继续/顺其自然')}`,
      `【本回合正文】\n${String(narrativeText || '')}`,
    ].join('\n\n');
  }

  function manualInput({ previousData, instruction, rawCommands }) {
    const state = record(previousData) ? previousData : {};
    return [
      `【当前真实楼层变量】\n${JSON.stringify({ stat_data: state.stat_data || {}, npc_data: state.npc_data || {}, world_data: state.world_data || {} })}`,
      `【玩家的变量修改要求】\n${String(instruction || '').trim()}`,
      `【当前原始指令】\n${String(rawCommands || '').trim() || '无待修复指令'}`,
    ].join('\n\n');
  }

  function buildRawConfig(settings, promptMessages, userInput = '') {
    const config = {
      should_stream: settings.streamingEnabled,
      should_silence: true,
      max_chat_history: 0,
      overrides: {
        world_info_before: '',
        world_info_after: '',
        persona_description: '',
        char_description: '',
        char_personality: '',
        scenario: '',
        dialogue_examples: '',
        chat_history: { with_depth_entries: false, author_note: '', prompts: [] },
      },
      use_mes_examples: false,
      use_story_string: false,
      use_authors_note: false,
      use_persona: false,
      user_input: userInput,
      ordered_prompts: promptMessages.map(msg => (msg === 'user_input' ? 'user_input' : msg)),
    };
    if (settings.useCustomApi) {
      config.custom_api = { apiurl: settings.apiUrl, key: settings.apiKey, model: settings.model, source: 'openai' };
    }
    return config;
  }

  async function sendPromptAttempt({ host, settings, promptMessages, config, generationId, runState, directFetchState }) {
    if (directFetchState.allow) {
      try {
        return await requestCustomApiDirect(settings, promptMessages, runState.abortController?.signal);
      } catch (fetchErr) {
        if (runState.stopped || fetchErr?.name === 'AbortError') throw fetchErr;
        // Fall back to TavernHelper.generateRaw if browser CORS blocks direct fetch.
        if (fetchErr instanceof TypeError) {
          directFetchState.allow = false;
          return await host.generateRaw({ ...config, generation_id: generationId });
        }
        throw fetchErr;
      }
    }
    return await host.generateRaw({ ...config, generation_id: generationId });
  }

  function sanitizeError(settings, error) {
    let text = String(error?.message || error);
    for (const secret of [settings.apiKey, settings.apiUrl].filter(Boolean)) text = text.split(secret).join('[已隐藏]');
    return new Error(text);
  }

  async function askCustom({ systemPrompt, userPrompt, prefill = '', purpose = 'AI 处理', guard, parseResponse }) {
    guard = scopedGuard(guard);
    const generationId = `cryptLord-custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const runState = { stopped: false, abortController: typeof AbortController === 'function' ? new AbortController() : null };
    activeGenerations.set(generationId, runState);
    syncSendButton();
    let lastError = null;
    try {
      const captured = await readSnapshot(guard);
      const settings = captured.settings;
      validateCustom(settings);
      const host = await hostApi(), capturedSource = settingsProofs.get(captured.revision).source;
      const options = scriptOptions(host), token = epoch;
      const current = () => {
        check(guard);
        if (token !== epoch || modules[KEY] !== api) throw Error(`${purpose}请求已取消`);
        checkSource(capturedSource, guard);
        if (!same(options, scriptOptions(host))) throw new Error('独立 API 脚本身份已改变，请重新请求。');
      };
      current();
      const promptMessages = [
        { role: 'system', content: String(systemPrompt || '') },
        { role: 'user', content: String(userPrompt || '') },
      ];
      if (prefill) {
        promptMessages.push({ role: settings.gemini37fPrefill ? 'user' : 'assistant', content: String(prefill) });
      }
      const config = buildRawConfig(
        settings,
        prefill
          ? [promptMessages[0], 'user_input', promptMessages[2]]
          : [promptMessages[0], 'user_input'],
        String(userPrompt || '')
      );
      const directFetchState = {
        allow: Boolean(
          settings.useCustomApi && settings.apiUrl && settings.model
          && typeof globalThis.fetch === 'function' && typeof window.document?.createElement === 'function'
        ),
      };
      for (let attempt = 0; attempt <= settings.retryLimit; attempt += 1) {
        try {
          if (runState.stopped) throw new DOMException(`${purpose}请求已终止`, 'AbortError');
          current();
          if (attempt > 0) {
            const latest = await snapshot(host, guard);
            if (!same(latest.revision, captured.revision)) throw Error('独立 API 配置已变化，未重试旧请求');
          }
          const rawReply = await sendPromptAttempt({ host, settings, promptMessages, config, generationId, runState, directFetchState });
          const response = responseText(rawReply);
          if (runState.stopped) throw new DOMException(`${purpose}请求已终止`, 'AbortError');
          current();
          if (!response.trim()) throw new Error(`${purpose}副 API 返回空内容。`);
          return typeof parseResponse === 'function' ? parseResponse(response) : response;
        } catch (error) {
          if (runState.stopped || error?.name === 'AbortError') throw new DOMException(`${purpose}请求已终止`, 'AbortError');
          current();
          const latest = await snapshot(host, guard);
          if (!same(latest.revision, captured.revision)) throw Error('独立 API 配置已变化，未重试旧请求');
          lastError = sanitizeError(settings, error);
          if (attempt < settings.retryLimit) await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 500));
        }
      }
      throw lastError || new Error(`${purpose}失败。`);
    } finally {
      activeGenerations.delete(generationId);
      syncSendButton();
    }
  }

  async function requestPatch({ previousData, input, purpose, policy: requestPolicy, policyService: requestedPolicyService,
    settings: capturedSettings, guard, assertInput, templateName = 'variable_template' }) {
    guard = scopedGuard(guard);
    const generationId = `cryptLord-var-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const runState = { stopped: false, abortController: typeof AbortController === 'function' ? new AbortController() : null };
    activeGenerations.set(generationId, runState);
    syncSendButton();
    let lastError = null;
    try {
      const captured = await readSnapshot(guard);
      const settings = capturedSettings || captured.settings;
      if (!same(settings, captured.settings)) throw Error('变量结算设置已变化，请重新请求');
      validateCustom(settings);

      const host = await hostApi(), capturedSource = settingsProofs.get(captured.revision).source;
      const options = scriptOptions(host), token = epoch;
      const current = () => { check(guard); if (token !== epoch || modules[KEY] !== api) throw Error('变量结算请求已取消');
        checkSource(capturedSource, guard);
        if (!same(options, scriptOptions(host))) throw new Error('独立 API 脚本身份已改变，请重新请求。'); };
      current();
      const [template, policyService, patchService] = await Promise.all([
        originalVariableTemplate(host, templateName, guard),
        contract.waitGlobalInitialized(CONTEXT_CONFIG_KEY, { timeoutMs: 10000 }),
        contract.waitGlobalInitialized(VARIABLE_PATCH_KEY, { timeoutMs: 10000 }),
      ]);
      current();
      if (requestedPolicyService && requestedPolicyService !== policyService) throw Error('变量可见性来源服务已变化，未请求模型');
      const policySnapshot = await policyService.readConfig();
      current();
      if (requestPolicy && !same(requestPolicy, policySnapshot)) throw Error('变量可见性或锁定设置已变化，未请求模型');
      const provenance = { settingsRevision: captured.revision, template, templateName, epoch: token, source: capturedSource,
        policy: clone(policySnapshot), policyService, patchService };
      // The template was read just above; re-read it only before retries, where time has passed.
      async function beforeRequest(attempt) {
        current();
        checkSource(provenance.source, guard);
        if (modules[VARIABLE_PATCH_KEY] !== patchService) throw Error('变量指令解析服务已变化，未请求模型');
        const latest = await snapshot(host, guard);
        if (!same(latest.revision, captured.revision)) throw Error('变量结算设置已变化，未请求模型');
        if (attempt > 0) {
          const latestTemplate = await originalVariableTemplate(host, templateName, guard, true, Boolean(events?.WORLDINFO_UPDATED));
          if (!same(latestTemplate.revision, template.revision)) throw Error('变量模板来源已变化，未请求模型');
          if (modules[CONTEXT_CONFIG_KEY] !== policyService || !same(policySnapshot, await policyService.readConfig()))
            throw Error('变量可见性或锁定设置已变化，未请求模型');
        }
        await assertInput?.(attempt);
        current(); checkSource(provenance.source, guard);
        if (modules[VARIABLE_PATCH_KEY] !== patchService) throw Error('变量指令解析服务已变化，未请求模型');
      }
      const promptMessages = [
        { role: 'system', content: template.content },
        { role: 'system', content: variablePrompt() },
        { role: 'user', content: input },
        { role: settings.gemini37fPrefill ? 'user' : 'assistant', content: '<思考>\n核对本回合正文与前状态，只输出实际发生的变量变化；接下来按变量更新规则输出 JSONPatch。\n</思考>' },
      ];
      const config = buildRawConfig(
        settings,
        [promptMessages[0], promptMessages[1], 'user_input', promptMessages[3]],
        input
      );
      const directFetchState = {
        allow: Boolean(
          settings.useCustomApi && settings.apiUrl && settings.model
          && typeof globalThis.fetch === 'function' && typeof window.document?.createElement === 'function'
        ),
      };

      for (let attempt = 0; attempt <= settings.retryLimit; attempt += 1) {
        try {
          if (runState.stopped) throw new DOMException('变量请求已终止', 'AbortError');
          await beforeRequest(attempt);
          if (runState.stopped) throw new DOMException('变量请求已终止', 'AbortError');
          const rawReply = await sendPromptAttempt({
            host, settings, promptMessages, config, generationId, runState, directFetchState,
          });
          const response = responseText(rawReply);
          if (runState.stopped) throw new DOMException('变量请求已终止', 'AbortError');
          current();
          if (!response.trim()) throw new Error('变量副 API 返回空内容。');
          const [patch, contextConfig] = await Promise.all([
            contract.waitGlobalInitialized(VARIABLE_PATCH_KEY, { timeoutMs: 10000 }),
            contract.waitGlobalInitialized(CONTEXT_CONFIG_KEY, { timeoutMs: 10000 }),
          ]);
          const latestPolicy = await contextConfig.readConfig();
          current();
          const controls = patch.controlText(response);
          const policy = { ...latestPolicy, lockedFields: [...new Set([
            ...(requestPolicy?.lockedFields || []), ...(latestPolicy.lockedFields || []),
          ])] };
          const result = patch.apply(controls, previousData, {
            allowBare: true,
            shouldApply: entry => !contextConfig.affectsLocked(policy, entry.path, previousData, entry.command),
          });
          if (!patch.commands(controls, { allowBare: true }).length) {
            const matched = [...controls.matchAll(/<JSONPatch\b[^>]*>([\s\S]*?)<\/JSONPatch>/gi)].at(-1);
            let empty = false;
            try {
              const value = JSON.parse((matched?.[1] || controls).trim().replace(/,\s*([}\]])/g, '$1'));
              empty = ['stat_data', 'npc_data', 'world_data'].every(domain => Array.isArray(value?.[domain]) && !value[domain].length);
            } catch { /* A malformed response is not a valid empty settlement. */ }
            if (empty) {
              const output = receipt({ skipped: true, reason: 'empty-patch', data: clone(previousData), response, applied: 0, attempts: attempt + 1 },
                provenance);
              await assertResult(output, guard); return output;
            }
            throw new Error(`${purpose || '变量请求'}未返回可识别的 UpdateVariable JSONPatch。`);
          }
          if (!result.applied) {
            const locked = result.rejected.map(entry => entry.path).filter(Boolean);
            if (locked.length) throw new Error(`${purpose || '变量请求'}尝试修改已锁定字段：${locked.join('、')}`);
            throw new Error(`${purpose || '变量请求'}未返回可应用的 UpdateVariable JSONPatch。`);
          }
          const output = receipt({ skipped: false, data: result.data, response, applied: result.applied, rejected: result.rejected, attempts: attempt + 1 },
            provenance);
          await assertResult(output, guard); return output;
        } catch (error) {
          if (runState.stopped || error?.name === 'AbortError') throw new DOMException('变量请求已终止', 'AbortError');
          current();
          const latest = await snapshot(host, guard);
          if (!same(latest.revision, captured.revision)) throw Error('变量结算设置已变化，未重试旧请求');
          const latestTemplate = await originalVariableTemplate(host, templateName, guard);
          current();
          if (!same(latestTemplate.revision, template.revision)) throw Error('变量模板来源已变化，未重试旧请求');
          if (modules[CONTEXT_CONFIG_KEY] !== policyService || !same(policySnapshot, await policyService.readConfig()))
            throw Error('变量可见性或锁定设置已变化，未重试旧请求');
          current();
          lastError = sanitizeError(settings, error);
          if (attempt < settings.retryLimit) await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 500));
        }
      }
      throw lastError || new Error(`${purpose || '变量请求'}失败。`);
    } finally {
      activeGenerations.delete(generationId);
      syncSendButton();
    }
  }

  async function settle({ previousData, userText, narrativeText, guard }) {
    previousData = clone(previousData);
    userText = String(userText || '');
    narrativeText = String(narrativeText || '');
    guard = scopedGuard(guard);
    const captured = await readSnapshot(guard), settings = captured.settings;
    check(guard);
    if (!settings.enabled) return receipt({ skipped: true, reason: 'disabled', data: clone(previousData), response: '' },
      { settingsRevision: captured.revision, epoch, source: settingsProofs.get(captured.revision).source });
    const contextConfig = await contract.waitGlobalInitialized(CONTEXT_CONFIG_KEY, { timeoutMs: 10000 });
    const policy = await contextConfig.readConfig();
    const visibleData = contextConfig.filterData(previousData, policy);
    return requestPatch({
      previousData,
      policy, policyService: contextConfig,
      settings,
      guard,
      input: makeInput({ previousData: visibleData, userText, narrativeText }),
      purpose: '变量自动结算',
    });
  }

  async function repair({ previousData, instruction, rawCommands, guard, assertInput }) {
    previousData = clone(previousData);
    rawCommands = String(rawCommands || '');
    guard = scopedGuard(guard);
    check(guard);
    const text = String(instruction || '').trim();
    if (!text) throw new Error('请先写下要让 AI 修复或修改的变量要求。');
    const contextConfig = await contract.waitGlobalInitialized(CONTEXT_CONFIG_KEY, { timeoutMs: 10000 });
    const policy = await contextConfig.readConfig();
    const visibleData = contextConfig.filterData(previousData, policy);
    const patch = await contract.waitGlobalInitialized(VARIABLE_PATCH_KEY, { timeoutMs: 10000 });
    const visibleCommands = { stat_data: [], npc_data: [], world_data: [] };
    const hiddenPolicy = { ...policy, lockedFields: [...policy.hiddenFields, ...policy.lockedFields] };
    for (const entry of patch.commands(rawCommands, { allowBare: true })) {
      const path = patch.commandPath(entry);
      if (contextConfig.isHidden(policy, path) || contextConfig.affectsLocked(hiddenPolicy, path, previousData, entry.command)) continue;
      visibleCommands[entry.domain].push(entry.command);
    }
    return requestPatch({ previousData, policy, policyService: contextConfig, guard, assertInput, templateName: 'fix_variable_template',
      input: manualInput({ previousData: visibleData, instruction: text, rawCommands: JSON.stringify(visibleCommands) }), purpose: 'AI 变量修复与修改' });
  }

  async function retryTurn({ messageId, guard } = {}) {
    guard = scopedGuard(guard);
    check(guard);
    const floorSource = await readFloorSource({ messageId: messageId ?? null, guard });
    const { floor: target, latest, messages: list } = floorSource;
    if (target.is_hidden || latest?.role !== 'assistant' || latest.message_id !== target.message_id)
      throw Error('隐藏、历史楼层或新回合不能重新结算，请重新读取');

    const targetId = Number(target.message_id);
    if (targetId === 0) throw Error('开场没有前一回合，不能重新结算；可手动编辑变量');
    const previous = [...list].reverse().find(message =>
      message?.role === 'assistant' && Number(message.message_id) < targetId);
    const user = [...list].reverse().find(message =>
      message?.role === 'user' && Number(message.message_id) < targetId &&
      Number(message.message_id) > Number(previous?.message_id));
    if (!previous || !record(previous.data)) throw Error('前一 assistant 楼层没有有效变量，不能重新结算');
    if (previous.is_hidden || user?.is_hidden) throw Error('前状态或本回合行动已隐藏，不能重新结算');
    const previousData = clone(previous.data);
    const contextConfig = await contract.waitGlobalInitialized(CONTEXT_CONFIG_KEY, { timeoutMs: 10000 });
    const policy = await contextConfig.readConfig();
    const visibleData = contextConfig.filterData(previousData, policy);
    await assertFloorSource(floorSource, guard);
    const patchService = await contract.waitGlobalInitialized(VARIABLE_PATCH_KEY, { timeoutMs: 10000 });
    const normalizer = await contract.waitGlobalInitialized('cryptLord.responseNormalizer', { timeoutMs: 10000 });
    const narrativeText = normalizer.normalize(patchService.controlText(target.message)).message;
    if (!narrativeText.trim()) throw Error('本回合没有公开正文，不能重新结算');
    await assertFloorSource(floorSource, guard);
    const result = await requestPatch({
      previousData,
      policy, policyService: contextConfig,
      guard,
      assertInput: async attempt => {
        if (attempt > 0) await assertFloorSource(floorSource, guard);
        if (modules['cryptLord.responseNormalizer'] !== normalizer || modules[VARIABLE_PATCH_KEY] !== patchService)
          throw Error('变量正文或指令解析服务已变化，未请求模型');
      },
      input: makeInput({
        previousData: visibleData,
        userText: String(user?.message || '继续/顺其自然'),
        narrativeText,
      }),
      purpose: '变量重新结算',
    });
    check(guard);
    await assertFloorSource(floorSource, guard);
    await assertResult(result, guard);
    return receipt({
      ...result,
      messageId: targetId,
      previousData,
      userText: String(user?.message || ''),
      narrativeText: String(target.message || ''),
    }, { ...results.get(result), floorSource, normalizer });
  }

  const api = Object.freeze({
    status() { return Object.freeze({ key: KEY, ready: !disposed, settingsStorage: 'script-variables', dataTarget: 'native-assistant-floor', defaultApi: 'main' }); },
    isGenerating: () => activeGenerations.size > 0,
    defaults: () => Object.freeze({ ...DEFAULTS }),
    readSettings,
    readSnapshot,
    saveSettings,
    getModelList,
    settle,
    repair,
    retryTurn,
    askCustom,
    readFloorSource,
    assertFloorSource,
    assertResult,
    dispose() { disposed = true; epoch++;
      for (const id of [...activeGenerations.keys()]) stopGeneration(id);
      activeGenerations.clear(); syncSendButton();
      subscriptions.splice(0).forEach(item => item.stop());
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ } if (modules[KEY] === api) delete modules[KEY]; return true; },
  });
  modules[KEY] = api;
  const events = after?.tavernEvents?.();
  if (events?.CHAT_CHANGED) subscriptions.push(after.bindEvent(events.CHAT_CHANGED, () => { epoch++; templateCache = null; }));
  if (events?.WORLDINFO_UPDATED) subscriptions.push(after.bindEvent(events.WORLDINFO_UPDATED, () => { templateCache = null; }));
  if (events?.GENERATION_STOPPED) {
    subscriptions.push(after.bindEvent(events.GENERATION_STOPPED, generationId => {
      if (generationId) { stopGeneration(generationId); return; }
      for (const id of [...activeGenerations.keys()]) stopGeneration(id);
    }));
  }
  contract.initializeGlobal(KEY, api);
})();
