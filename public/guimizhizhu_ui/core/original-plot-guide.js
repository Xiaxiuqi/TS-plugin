(() => {
  'use strict';
  const KEY = 'cryptLord.originalPlotGuide';
  const CONFIG_KEY = 'cryptLord.originalPlotGuideConfig.v1';
  const DEFAULT_CONFIG = Object.freeze({ windowMode: false, lookbackDays: 1, lookaheadDays: 3 });
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (!contract) throw new Error('原著剧情指引依赖 shared/contract.js');
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }
  let disposed = false, epoch = 0, generating = false;
  const subscriptions = [];
  const clone = value => structuredClone(value);
  function hostStorage() {
    try { return (modules['cryptLord.afterNativeHost']?.getHost?.()?.window || window).localStorage || null; }
    catch { return null; }
  }
  function normalizeConfig(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const clamp = (v, min, max, fallback) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : fallback;
    };
    return {
      windowMode: Boolean(src.windowMode),
      lookbackDays: clamp(src.lookbackDays, 0, 10, DEFAULT_CONFIG.lookbackDays),
      lookaheadDays: clamp(src.lookaheadDays, 1, 30, DEFAULT_CONFIG.lookaheadDays),
    };
  }
  function getConfig() {
    try { return normalizeConfig(JSON.parse(hostStorage()?.getItem(CONFIG_KEY) || 'null')); }
    catch { return { ...DEFAULT_CONFIG }; }
  }
  function setConfig(next) {
    const normalized = normalizeConfig({ ...getConfig(), ...(next && typeof next === 'object' ? next : {}) });
    try { hostStorage()?.setItem(CONFIG_KEY, JSON.stringify(normalized)); } catch { /* Optional storage. */ }
    return normalized;
  }
  function canonical(value) {
    if (Object.prototype.toString.call(value) === '[object Date]') return { date: value.toISOString() };
    if (Object.prototype.toString.call(value) === '[object RegExp]') return { source: value.source, flags: value.flags };
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
    return value;
  }
  const signature = value => JSON.stringify(canonical(value));
  function scope() {
    const host = modules['cryptLord.hostApi'], after = modules['cryptLord.afterNativeHost'], surface = after?.getHost?.();
    return { host, after, document: surface?.document, window: surface?.window,
      source: modules['cryptLord.nativeFloorSource'], epoch, script: signature(host?.scriptVariableOptions?.()),
      chat: (surface?.window?.SillyTavern?.getCurrentChatId?.() ?? surface?.window?.SillyTavern?.getContext?.()?.getCurrentChatId?.()) };
  }
  function scopedGuard(guard) {
    const expected = scope();
    return () => {
      if (guard?.() === false) return false;
      const now = scope();
      if (Object.keys(expected).some(key => expected[key] !== now[key]))
        throw new DOMException('原著剧情宿主、来源服务、聊天或脚本已变化，操作已取消，请重新检索', 'AbortError');
      return true;
    };
  }
  function check(host, guard, token) {
    if (disposed) throw Error('原著剧情指引已卸载');
    if (modules[KEY] !== api || guard?.() === false || token !== epoch || generating)
      throw new DOMException('原著剧情检索已取消，请重新检索', 'AbortError');
    if (modules['cryptLord.hostApi'] && modules['cryptLord.hostApi'] !== host) throw Error('原著剧情来源服务已变化，请重新检索');
  }
  const bookNames = names => {
    if (!Array.isArray(names)) throw Error('原著世界书目录不可读取');
    return [...new Set(names.filter(name => typeof name === 'string' && name.includes('原著') && name !== '1源堡' && name !== '2历史孔隙'))];
  };
  // 只在当前角色卡绑定的世界书（主世界书 + 附加世界书）里找，避免遍历全部世界书，也不会混入别的卡的原著。
  async function cardBookNames(host) {
    const bound = await host.getCharWorldbookNames('current');
    if (!bound || typeof bound !== 'object') throw Error('当前角色卡世界书不可读取');
    return [bound.primary, ...(Array.isArray(bound.additional) ? bound.additional : [])].filter(Boolean);
  }

  function dateValue(year, month, day) {
    return year * 10000 + month * 100 + day;
  }

  function shiftDateValue(dateVal, deltaDays) {
    const year = Math.floor(dateVal / 10000);
    const month = Math.floor((dateVal % 10000) / 100);
    const day = dateVal % 100;
    const base = new Date(0);
    base.setUTCFullYear(year, month - 1, day + deltaDays);
    base.setUTCHours(0, 0, 0, 0);
    return dateValue(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate());
  }

  function parseCurrentDate(value) {
    const match = String(value || '').match(/(\d+)年(\d+)月(\d+)日/);
    if (!match) return null;
    const [, year, month, day] = match.map(Number);
    return dateValue(year, month, day);
  }

  function parseEntryDateRange(name) {
    let normalized = String(name || '').trim();
    if (normalized.includes('|')) normalized = normalized.split('|')[0].trim();
    normalized = normalized
      .replace(/^[\[\【]\s*/, '').replace(/\s*[\]\】].*$/, '')
      .replace(/(\d{3,4})[-/](\d{1,2})[-/](\d{1,2})/g, (_, y, m, d) => `${Number(y)}年${Number(m)}月${Number(d)}日`);
    return originalDateRules._parseEntryDateRange(normalized);
  }

  // BEGIN ORIGINAL PLOT DATE
  /* eslint-disable no-useless-escape */
  const originalDateRules = {
_parseEntryDateRange(entryName) {
  // 清理掉后面跟着的备注，如 "（第一卷：起始）"
  let cleanName = entryName.replace(/[（\(].*?[）\)]/g, '').trim();

  // 以各种可能的分隔符切分区间
  let parts = cleanName.split(/[-~—至]/);

  const parsePart = (str, defaultYear, defaultMonth) => {
    let year = defaultYear;
    let month = defaultMonth;
    let day = null;
    const yMatch = str.match(/(\d+)年/);
    if (yMatch) year = parseInt(yMatch[1], 10);
    const mMatch = str.match(/(\d+)月/);
    if (mMatch) month = parseInt(mMatch[1], 10);
    const dMatch = str.match(/(\d+)日/);
    if (dMatch) day = parseInt(dMatch[1], 10);
    return { year, month, day };
  };

  let start = null;
  let end = null;

  if (parts.length === 1) {
    let d = parsePart(parts[0], null, null);
    if (!d.year || !d.month) return null; // 无法解析出年月，跳过
    // 单个日期，如果没有日，默认覆盖整月 (如 1349年6月 -> 13490601 到 13490631)
    start = d.year * 10000 + d.month * 100 + (d.day || 1);
    end = d.year * 10000 + d.month * 100 + (d.day || 31);
  } else if (parts.length >= 2) {
    let d1 = parsePart(parts[0], null, null);
    if (!d1.year && !d1.month) return null;

    // 区间的后半部分可以继承前半部分的年份和月份 (如 1349年1-5月28日)
    let d2 = parsePart(parts[1], d1.year, d1.month);

    start = d1.year * 10000 + (d1.month || 1) * 100 + (d1.day || 1);
    end = d2.year * 10000 + (d2.month || d1.month) * 100 + (d2.day || 31);
  }

  return { start, end };
}
  };
  /* eslint-enable no-useless-escape */
  // END ORIGINAL PLOT DATE

  function currentEra(data) {
    return data?.world_data?.当前时间纪元 || data?.stat_data?.当前时间纪元 || '';
  }

  function classifyDatedEntries(items, date, cfg) {
    if (!cfg?.windowMode) {
      return {
        recent: [],
        ongoing: items.filter(item => date >= item.start && date <= item.end),
        upcoming: [],
      };
    }
    const lookbackStart = cfg.lookbackDays > 0 ? shiftDateValue(date, -cfg.lookbackDays) : null;
    const lookaheadEnd = shiftDateValue(date, cfg.lookaheadDays);
    const ongoing = [], recent = [], upcoming = [], seen = new Set();
    for (const item of items) {
      if (seen.has(item)) continue;
      if (date >= item.start && date <= item.end) {
        seen.add(item);
        ongoing.push(item);
      }
    }
    if (lookbackStart !== null) {
      for (const item of items) {
        if (seen.has(item)) continue;
        if (item.end >= lookbackStart && item.end < date) {
          seen.add(item);
          recent.push(item);
        }
      }
    }
    for (const item of items) {
      if (seen.has(item)) continue;
      if (item.start > date && item.start <= lookaheadEnd) {
        seen.add(item);
        upcoming.push(item);
      }
    }
    return { recent, ongoing, upcoming };
  }

  async function search(era, host, options = {}) {
    const token = epoch, guard = scopedGuard(options.guard);
    check(host, guard, token);
    const date = parseCurrentDate(era);
    if (date === null) throw new Error('当前时间纪元缺少可识别的年、月、日');
    const names = await cardBookNames(host);
    check(host, guard, token);
    const books = bookNames(names);
    const results = await Promise.all(books.map(async book => {
      try {
        const entries = clone(await host.getWorldbook(book));
        check(host, guard, token);
        if (!Array.isArray(entries)) throw new Error('世界书返回格式无效');
        return { book, entries };
      }
      catch (error) { check(host, guard, token); return { book, failed: true, error: error.message }; }
    }));
    const cfg = getConfig();
    const entries = [];
    const failed = [];
    const orderOf = item => Number(item?.position?.order ?? item?.order) || 0;
    for (const result of results) {
      if (result.failed) { failed.push(result.book); continue; }
      const dated = [];
      for (const item of Array.isArray(result.entries) ? result.entries : []) {
        if (!item || typeof item !== 'object') continue;
        const name = item.name || item.comment || '';
        if (!name.includes('年') && !name.includes('月') && !/\d{3,4}[-/]\d{1,2}/.test(name)) continue;
        const range = parseEntryDateRange(name);
        if (range) dated.push({ worldbook: result.book, name, content: String(item.content || ''), start: range.start, end: range.end, order: orderOf(item) });
      }
      dated.sort((a, b) => a.order - b.order);
      const { recent, ongoing, upcoming } = classifyDatedEntries(dated, date, cfg);
      if (!cfg.windowMode) {
        for (const row of ongoing) entries.push({ worldbook: row.worldbook, name: row.name, content: row.content });
      } else {
        for (const row of recent) entries.push({ worldbook: row.worldbook, name: row.name, content: row.content, phaseLabel: '近期余波' });
        for (const row of ongoing) entries.push({ worldbook: row.worldbook, name: row.name, content: row.content, phaseLabel: '当前进行' });
        for (const row of upcoming) entries.push({ worldbook: row.worldbook, name: row.name, content: row.content, phaseLabel: '即将发生' });
      }
    }
    check(host, guard, token);
    if (signature(bookNames(await cardBookNames(host))) !== signature(books)) throw Error('原著世界书目录已变化，请重新检索');
    check(host, guard, token);
    for (const result of results.filter(result => !result.failed)) {
      if (signature(await host.getWorldbook(result.book)) !== signature(result.entries)) throw Error('原著世界书内容已变化，请重新检索');
      check(host, guard, token);
    }
    return { entries, books: books.length, failed };
  }
  async function lookup(messageId = null, options = {}) {
    if (messageId !== null && (!Number.isInteger(messageId) || messageId < 0)) throw Error('原著剧情楼层号无效');
    const guard = scopedGuard(options.guard);
    const token = epoch, host = await contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
    check(host, guard, token);
    const reader = modules['cryptLord.nativeFloorSource'];
    if (!reader?.read || !reader?.assert) throw Error('原生楼层来源服务尚未加载');
    const source = await reader.read(guard);
    check(host, guard, token);
    const floor = messageId === null ? source.rows.findLast(row => row.role === 'assistant') :
      source.rows.find(row => row.message_id === messageId && row.role === 'assistant');
    if (!floor) throw Error('当前聊天没有真实 assistant 楼层');
    if (floor.is_hidden) throw Error('隐藏楼层不用于原著剧情检索');
    const era = currentEra(floor.data);
    if (!era) throw Error('当前时间纪元未知');
    const result = await search(era, host, { guard });
    try { await reader.assert(source, guard); }
    catch (error) {
      check(host, guard, token);
      throw Error(`楼层或纪元已变化（含正文和消息分支），请重新检索：${error.message}`);
    }
    check(host, guard, token);
    return { ...result, messageId: floor.message_id, era };
  }
  async function installLifecycle() {
    const after = modules['cryptLord.afterNativeHost'];
    const events = after?.tavernEvents();
    if (!events || !after.bindEvent) return;
    const bind = (name, callback) => { if (name) { const sub = after.bindEvent(name, callback); if (sub) subscriptions.push(sub); } };
    bind(events.CHAT_CHANGED, () => { epoch++; generating = false; clearInjection(); datedCache.clear(); });
    bind(events.WORLDINFO_UPDATED, () => datedCache.clear());
    bind(events.GENERATION_STARTED, (type, options, dryRun) => {
      if (dryRun || options?.dryRun || ['quiet', 'quiet_prompt', 'dryRun'].includes(type) || options?.quiet_prompt) return;
      epoch++; generating = true;
    });
    bind(events.GENERATION_AFTER_COMMANDS, beforeGeneration);
    bind(events.GENERATION_ENDED, () => { generating = false; clearInjection(); });
    bind(events.GENERATION_STOPPED, () => { generating = false; clearInjection(); });
    try {
      const builder = await contract.waitGlobalInitialized('cryptLord.contextBuilder', { timeoutMs: 10000 });
      if (!disposed) unregisterBuilder = builder.register('original-plot', async () => {
        try { return await promptFor(null); }
        catch (error) { console.warn(`[${KEY}] 原著剧情提示读取失败，本次跳过`, error); return null; }
      }, 25);
    } catch (error) { console.warn(`[${KEY}] 上下文构建器不可用，原著剧情只走原生注入`, error); }
  }

  // 原著剧情随正文请求发送：按最近 AI 楼层的当前时间纪元，取原著世界书中日期区间命中的条目，
  // 作为本次请求的一次性注入；不改世界书和楼层。
  let injection = null, unregisterBuilder = null;
  // 每本原著书只解析一次；世界书被编辑（WORLDINFO_UPDATED）或切换聊天时失效。
  // 蓝灯（常驻）条目按原书顺序分为“日期条目之前”的包裹头和“之后”的包裹尾，组装时夹住命中的日期条目；
  // 蓝灯条目在酒馆里关闭也照样使用，脚本注入取代世界书原生发送。
  const datedCache = new Map();
  async function datedEntries(host, book) {
    if (datedCache.has(book)) return datedCache.get(book);
    let entries;
    try { entries = await host.getWorldbook(book); } catch { return { head: [], tail: [], list: [] }; }
    const list = [], constants = [];
    const order = item => Number(item?.position?.order ?? item?.order) || 0;
    for (const item of Array.isArray(entries) ? entries : []) {
      const name = item?.name || item?.comment || '', content = String(item?.content || '').trim();
      if (!content) continue;
      const range = (name.includes('年') || name.includes('月') || /\d{3,4}[-/]\d{1,2}/.test(name)) ? parseEntryDateRange(name) : null;
      if (range) list.push({ name, content, start: range.start, end: range.end, order: order(item) });
      else if (item?.strategy?.type === 'constant' || item?.constant === true) constants.push({ content, order: order(item) });
    }
    list.sort((a, b) => a.order - b.order);
    constants.sort((a, b) => a.order - b.order);
    const first = list.length ? list[0].order : Infinity;
    const result = { list, head: constants.filter(item => item.order <= first).map(item => item.content),
      tail: constants.filter(item => item.order > first).map(item => item.content) };
    datedCache.set(book, result);
    return result;
  }
  function clearInjection() {
    const current = injection; injection = null;
    try { current?.uninject?.(); } catch (error) { console.warn(`[${KEY}] 原著剧情注入清理失败`, error); }
  }
  async function promptFor(type) {
    const host = await contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
    const chat = modules['cryptLord.afterNativeHost']?.getHost?.()?.window?.SillyTavern?.getContext?.()?.chat;
    if (!Array.isArray(chat)) return null;
    const rewrite = ['swipe', 'regenerate'].includes(type) && chat.at(-1) && !chat.at(-1).is_user;
    const rows = rewrite ? chat.slice(0, -1) : chat;
    let era = '';
    for (let index = rows.length - 1; index >= 0 && !era; index--) {
      const message = rows[index];
      if (message?.is_user || message?.is_system) continue;
      const vars = message?.variables?.[Number.isInteger(message.swipe_id) ? message.swipe_id : 0];
      era = currentEra(vars);
    }
    const date = parseCurrentDate(era);
    if (date === null) return null;
    const books = bookNames(await cardBookNames(host));
    const cfg = getConfig();
    const parts = [];
    if (!cfg.windowMode) {
      for (const book of books) {
        const parsed = await datedEntries(host, book);
        const { ongoing } = classifyDatedEntries(parsed.list, date, cfg);
        const hits = ongoing.map(item => item.content);
        if (hits.length) parts.push([...parsed.head, ...hits, ...parsed.tail].join('\n\n'));
      }
    } else {
      for (const book of books) {
        const parsed = await datedEntries(host, book);
        const { recent, ongoing, upcoming } = classifyDatedEntries(parsed.list, date, cfg);
        const sections = [];
        if (recent.length) sections.push(`【近期已发生（过去 ${cfg.lookbackDays} 天内结束 · 余波与因果承接）】\n${recent.map(i => i.content).join('\n\n')}`);
        if (ongoing.length) sections.push(`【当前正在进行 / 今日原著事件】\n${ongoing.map(i => i.content).join('\n\n')}`);
        if (upcoming.length) sections.push(`【即将发生（未来 ${cfg.lookaheadDays} 天内 · 供提前规划日程与伏笔，切勿提前写成本日已发生）】\n${upcoming.map(i => i.content).join('\n\n')}`);
        if (sections.length) {
          const header = `[原著时间轴指引｜当前时间：${era}｜近期余波 ${cfg.lookbackDays} 天 / 提前预告 ${cfg.lookaheadDays} 天]`;
          parts.push([...parsed.head, header, ...sections, ...parsed.tail].join('\n\n'));
        }
      }
    }
    if (!parts.length) return null;
    // 原书条目位于 @D0 system，这里保持同样位置。
    return { role: 'system', position: 'in_chat', depth: 0, should_scan: false,
      content: `<original_plot>\n${parts.join('\n\n')}\n</original_plot>` };
  }
  async function beforeGeneration(type, options, dryRun) {
    if (disposed || dryRun || options?.dryRun || type === 'quiet' || options?.quiet_prompt) return;
    clearInjection();
    if (!['normal', 'regenerate', 'swipe', 'continue', 'append', '', undefined, null].includes(type)) return;
    // 插件自己发起的回合由上下文构建器带上原著剧情。
    if (modules['cryptLord.nativeFloor']?.hasActiveTurn?.()) return;
    const token = epoch;
    try {
      const prompt = await promptFor(type);
      if (!prompt || disposed || token !== epoch) return;
      const host = modules['cryptLord.hostApi'];
      injection = host.injectPrompts([{ ...prompt, id: 'cryptLord.originalPlot.native' }], { once: true });
    } catch (error) {
      if (!disposed) console.warn(`[${KEY}] 本次未注入原著剧情，生成照常进行`, error);
    }
  }

  const api = Object.freeze({
    status: () => ({ ready: !disposed, key: KEY, epoch, generating, config: getConfig() }),
    getConfig, setConfig,
    parseCurrentDate, parseEntryDateRange, currentEra, search, lookup,
    dispose() {
      disposed = true;
      epoch++;
      clearInjection();
      try { unregisterBuilder?.(); } catch { /* builder already gone */ }
      subscriptions.splice(0).forEach(sub => sub.stop());
      contract.releaseGlobal(KEY, api);
      if (modules[KEY] === api) delete modules[KEY];
    },
  });
  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  void installLifecycle();
})();
