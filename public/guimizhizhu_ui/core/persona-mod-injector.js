(() => {
  'use strict';

  const KEY = 'cryptLord.personaModInjector';
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] 契约尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }

  const BOOK_HINT = '更好的原著人物人设';
  const subscriptions = [];
  const modCache = new Map();
  let epoch = 0;
  let disposed = false;
  let injection = null;
  let unregisterBuilder = null;

  function renderEjs(template, era) {
    const raw = String(template || '');
    if (!raw.includes('<%')) return raw.trim();
    const getvar = path => {
      const key = String(path || '');
      if (key.endsWith('当前时间纪元')) return era || '';
      return '';
    };
    try {
      const chunks = [];
      let pos = 0;
      const re = /<%([_%=-]?)([\s\S]*?)([_-]?)%>/g;
      let match;
      while ((match = re.exec(raw)) !== null) {
        let literal = raw.slice(pos, match.index);
        if (match[1] === '_') literal = literal.replace(/[ \t]+$/, '');
        if (literal) chunks.push(`__out.push(${JSON.stringify(literal)});`);
        const tag = match[1], code = match[2];
        if (tag === '=' || tag === '-') {
          chunks.push(`__out.push(String((${code}) ?? ''));`);
        } else {
          chunks.push(code);
        }
        pos = re.lastIndex;
        if (match[3] === '_') {
          const rest = raw.slice(pos);
          const ws = rest.match(/^[ \t]*\r?\n/);
          if (ws) pos += ws[0].length;
        }
      }
      if (pos < raw.length) chunks.push(`__out.push(${JSON.stringify(raw.slice(pos))});`);
      const fn = new Function('getvar', `const __out = [];\n${chunks.join('\n')}\nreturn __out.join('');`);
      return String(fn(getvar) || '').replace(/\n{3,}/g, '\n\n').trim();
    } catch (error) {
      console.warn(`[${KEY}] EJS 时间轴求值失败，已回退原文`, error);
      return raw.replace(/<%[\s\S]*?%>/g, '').replace(/\n{3,}/g, '\n\n').trim();
    }
  }

  function extractNarrativeText(message) {
    const raw = String(message?.mes ?? message?.message ?? '');
    if (!raw.trim()) return '';
    if (message?.is_user) return raw;
    const gametxt = [...raw.matchAll(/<gametxt\b[^>]*>([\s\S]*?)<\/gametxt>/gi)]
      .map(m => m[1].trim())
      .filter(Boolean);
    if (gametxt.length) return gametxt.join('\n');
    return raw
      .replace(/<(thinking|think|reasoning|UpdateVariable|jsonpatch|action|当前线索|人物关系|世界线同步报告|世界运行报告|日报与传闻|details)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<已登场角色>[\s\S]*?<\/已登场角色>/gi, '')
      .trim();
  }

  function extractScanText(rows) {
    const recent = [];
    for (let i = rows.length - 1; i >= 0 && recent.length < 2; i--) {
      const msg = rows[i];
      if (!msg || msg.is_system) continue;
      const text = extractNarrativeText(msg);
      if (text) recent.push(text);
    }
    return recent.join('\n');
  }

  function currentEra(vars) {
    return String(
      vars?.world_data?.当前时间纪元 ||
      vars?.stat_data?.当前时间纪元 ||
      vars?.world_data_for_ai?.当前时间纪元 ||
      vars?.stat_data_for_ai?.当前时间纪元 ||
      ''
    ).trim();
  }

  function normalizeEntry(item) {
    const name = String(item?.name || item?.comment || '').trim();
    const content = String(item?.content || '');
    const disabled = item?.disable === true || item?.enabled === false;
    const isConstant = item?.strategy?.type === 'constant' || item?.constant === true;
    if (!name || !content.trim() || disabled || isConstant || name.includes('总览')) return null;
    const rawKeys = item?.strategy?.keys ?? item?.key ?? item?.keys ?? [];
    const keys = (Array.isArray(rawKeys) ? rawKeys : [])
      .map(k => String(k || '').trim())
      .filter(Boolean);
    if (!keys.length) return null;
    const rawSecondary = item?.strategy?.keys_secondary?.keys ?? item?.keysecondary ?? item?.secondary_keys ?? [];
    const secondaryKeys = (Array.isArray(rawSecondary) ? rawSecondary : [])
      .map(k => String(k || '').trim())
      .filter(Boolean);
    const order = Number(item?.position?.order ?? item?.order) || 0;
    return { name, keys, secondaryKeys, selectiveLogic: Number(item?.selectiveLogic) || 0, order, content };
  }

  async function loadModEntries(host, book) {
    if (modCache.has(book)) return modCache.get(book);
    let rows;
    try { rows = await host.getWorldbook(book); } catch { return []; }
    const list = (Array.isArray(rows) ? rows : []).map(normalizeEntry).filter(Boolean);
    list.sort((a, b) => a.order - b.order);
    modCache.set(book, list);
    return list;
  }

  async function findPersonaModBook(host) {
    const bound = await host.getCharWorldbookNames?.('current').catch(() => null);
    const boundSet = new Set([bound?.primary, ...(Array.isArray(bound?.additional) ? bound.additional : [])].filter(Boolean));
    for (const name of boundSet) {
      // 如果用户已经在角色绑定世界书里原生开启了该 MOD，则不再重复注入
      if (String(name).includes(BOOK_HINT)) return { book: null, alreadyBound: true };
    }
    const allNames = await host.getWorldbookNames?.().catch(() => []);
    const found = (Array.isArray(allNames) ? allNames : []).find(name => String(name).includes(BOOK_HINT)) || null;
    return { book: found, alreadyBound: false };
  }

  function matchKey(text, lowerText, key) {
    if (!key) return false;
    if (/^[\x00-\x7F]+$/.test(key)) {
      const escaped = key.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(lowerText);
    }
    return text.includes(key);
  }

  function entryMatches(entry, text, lowerText) {
    const primaryHit = entry.keys.some(k => matchKey(text, lowerText, k));
    if (!primaryHit) return false;
    if (!entry.secondaryKeys.length) return true;
    if (entry.selectiveLogic === 0) return entry.secondaryKeys.some(k => matchKey(text, lowerText, k)); // AND ANY
    if (entry.selectiveLogic === 1) return !entry.secondaryKeys.some(k => matchKey(text, lowerText, k)); // NOT ANY
    if (entry.selectiveLogic === 2) return !entry.secondaryKeys.every(k => matchKey(text, lowerText, k)); // NOT ALL
    if (entry.selectiveLogic === 3) return entry.secondaryKeys.every(k => matchKey(text, lowerText, k)); // AND ALL
    return true;
  }

  function clearInjection() {
    const current = injection;
    injection = null;
    try { current?.uninject?.(); } catch (error) { console.warn(`[${KEY}] 人物人设注入清理失败`, error); }
  }

  async function promptFor(type, overrides = null) {
    const host = overrides?.host || await contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
    const { book, alreadyBound } = await findPersonaModBook(host);
    if (!book || alreadyBound) return null;
    const chat = overrides?.chat || modules['cryptLord.afterNativeHost']?.getHost?.()?.window?.SillyTavern?.getContext?.()?.chat;
    if (!Array.isArray(chat) || !chat.length) return null;
    const rewrite = ['swipe', 'regenerate'].includes(type) && chat.at(-1) && !chat.at(-1).is_user;
    const rows = rewrite ? chat.slice(0, -1) : chat;
    let era = overrides?.era || '';
    for (let i = rows.length - 1; i >= 0 && !era; i--) {
      const msg = rows[i];
      if (!msg || msg.is_user || msg.is_system) continue;
      const vars = msg?.variables?.[Number.isInteger(msg.swipe_id) ? msg.swipe_id : 0];
      era = currentEra(vars);
    }
    const scanText = overrides?.scanText ?? extractScanText(rows);
    if (!scanText.trim()) return null;
    const lowerText = scanText.toLowerCase();
    const entries = await loadModEntries(host, book);
    const matched = [];
    for (const entry of entries) {
      if (!entryMatches(entry, scanText, lowerText)) continue;
      const evaluated = renderEjs(entry.content, era);
      if (evaluated) matched.push(evaluated);
    }
    if (!matched.length) return null;
    return {
      role: 'system',
      position: 'in_chat',
      depth: 0,
      should_scan: false,
      content: matched.join('\n\n'),
    };
  }

  async function beforeGeneration(type, options, dryRun) {
    if (disposed || dryRun || options?.dryRun || type === 'quiet' || options?.quiet_prompt) return;
    clearInjection();
    if (!['normal', 'regenerate', 'swipe', 'continue', 'append', '', undefined, null].includes(type)) return;
    if (modules['cryptLord.nativeFloor']?.hasActiveTurn?.()) return;
    const token = epoch;
    try {
      const prompt = await promptFor(type);
      if (!prompt || disposed || token !== epoch) return;
      const host = modules['cryptLord.hostApi'];
      injection = host.injectPrompts([{ ...prompt, id: 'cryptLord.personaMod.native' }], { once: true });
    } catch (error) {
      if (!disposed) console.warn(`[${KEY}] 本次未注入人物人设 MOD，生成照常进行`, error);
    }
  }

  async function installLifecycle() {
    const after = modules['cryptLord.afterNativeHost'];
    const events = after?.tavernEvents?.();
    if (!events || !after.bindEvent) return;
    const bind = (name, callback) => {
      if (name) {
        const sub = after.bindEvent(name, callback);
        if (sub) subscriptions.push(sub);
      }
    };
    bind(events.CHAT_CHANGED, () => { epoch++; clearInjection(); modCache.clear(); });
    bind(events.WORLDINFO_UPDATED, () => modCache.clear());
    bind(events.GENERATION_STARTED, (type, options, dryRun) => {
      if (dryRun || options?.dryRun || ['quiet', 'quiet_prompt', 'dryRun'].includes(type) || options?.quiet_prompt) return;
      epoch++;
    });
    bind(events.GENERATION_AFTER_COMMANDS, beforeGeneration);
    bind(events.GENERATION_ENDED, () => { clearInjection(); });
    bind(events.GENERATION_STOPPED, () => { clearInjection(); });
    try {
      const builder = await contract.waitGlobalInitialized('cryptLord.contextBuilder', { timeoutMs: 10000 });
      if (!disposed) {
        unregisterBuilder = builder.register('persona-mod', async () => {
          try { return await promptFor(null); }
          catch (error) { console.warn(`[${KEY}] 人物人设 MOD 读取失败，本次跳过`, error); return null; }
        }, 26);
      }
    } catch (error) {
      console.warn(`[${KEY}] 上下文构建器不可用，人物人设 MOD 只走原生注入`, error);
    }
  }

  const api = Object.freeze({
    status: () => ({ ready: !disposed, key: KEY, epoch, cachedBooks: modCache.size }),
    renderEjs,
    extractScanText,
    promptFor,
    dispose() {
      disposed = true;
      epoch++;
      clearInjection();
      modCache.clear();
      try { unregisterBuilder?.(); } catch { /* builder already gone */ }
      subscriptions.splice(0).forEach(sub => sub?.stop?.());
      contract.releaseGlobal(KEY, api);
      if (modules[KEY] === api) delete modules[KEY];
    },
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  void installLifecycle();
})();
