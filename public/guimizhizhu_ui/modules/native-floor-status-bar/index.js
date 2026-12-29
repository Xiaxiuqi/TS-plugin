(() => {
  'use strict';

  const KEY = 'cryptLord.nativeFloorStatusBar';
  const HOST_KEY = 'cryptLord.afterNativeHost';
  const MODULE_ID = 'status-bar';
  const THEME_KEY = 'cryptLord.originalUi.theme';
  const SCRIPT_URL = typeof document !== 'undefined' ? document.currentScript?.src || '' : '';
  const assetUrl = file => (SCRIPT_URL
    ? new URL(`assets/${file}`, SCRIPT_URL).href
    : `/public/guimizhizhu_ui/modules/native-floor-status-bar/assets/${file}`);
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const afterNative = root.__stage1Modules?.[HOST_KEY];
  if (!afterNative) throw new Error(`[${KEY}] shared/after-native-host.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }

  const mounted = new Map();
  const particleSystems = new Map();
  let subscriptions = [];
  let disposed = false;
  let observer = null;
  let repairQueued = false;
  let scanTimer = null;

  function scheduleScan(delay = 150) {
    if (disposed || generating) return;
    if (scanTimer !== null) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scanTimer = null;
      if (!disposed && !generating) void scan();
    }, delay);
  }
  let epoch = 0;
  let scanToken = 0;
  let generating = false;

  function isRecord(value) {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
  }

  function textValue(source, keys, fallback = '...') {
    for (const key of keys) {
      const value = source?.[key];
      if (value !== undefined && value !== null && String(value).trim()) return String(value).trim();
    }
    return fallback;
  }

  function numberValue(source, keys, fallback = 0) {
    for (const key of keys) {
      const value = Number(source?.[key]);
      if (Number.isFinite(value)) return value;
    }
    return fallback;
  }

  function currentTheme() {
    try { return window.localStorage?.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
  }

  function applyTheme(theme) {
    const normalized = theme === 'light' ? 'light' : 'dark';
    try { window.localStorage?.setItem(THEME_KEY, normalized); } catch { /* unavailable storage */ }
    mounted.forEach(element => { element.dataset.theme = normalized; });
    const hostDocument = afterNative.getHost()?.document;
    Array.from(hostDocument?.querySelectorAll?.('.crypt-lord-original-ui') || []).forEach(element => {
      element.dataset.theme = normalized;
    });
    return normalized;
  }

  function toggleTheme() {
    return applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
  }

  function stopParticles(bar) {
    const sys = particleSystems.get(bar);
    if (!sys) return;
    const view = bar.ownerDocument?.defaultView || window;
    if (sys.raf) view.cancelAnimationFrame?.(sys.raf);
    sys.canvas?.remove();
    particleSystems.delete(bar);
  }

  function startParticles(bar) {
    if (disposed || particleSystems.has(bar)) return;
    const doc = bar.ownerDocument || document;
    const view = doc.defaultView || window;
    if (view.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    if (doc.documentElement?.dataset?.clAppearanceMotion === 'off') return;
    if (!view.requestAnimationFrame) return;
    const canvas = doc.createElement('canvas');
    canvas.className = 'crypt-lord-native-floor-status-bar__fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;
    bar.prepend(canvas);
    const sys = { canvas, ctx, motes: [], raf: 0, last: 0 };
    particleSystems.set(bar, sys);
    const loop = now => {
      if (disposed || !bar.isConnected || !particleSystems.has(bar)) {
        stopParticles(bar);
        return;
      }
      const rect = bar.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(view.devicePixelRatio || 1, 2);
        const w = Math.max(1, Math.round(rect.width + 24));
        const h = Math.max(1, Math.round(rect.height + 24));
        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
          canvas.width = w * dpr;
          canvas.height = h * dpr;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const isDark = (bar.dataset.theme || currentTheme()) !== 'light';
        if (now - sys.last > 240 && sys.motes.length < 10) {
          sys.last = now;
          const logoAnchor = bar.querySelector(isDark ? '.crypt-lord-native-floor-status-bar__logo--gold' : '.crypt-lord-native-floor-status-bar__logo--silver');
          const seqAnchor = bar.querySelector('.crypt-lord-native-floor-status-bar__seq-seal');
          const pickSeq = Math.random() < 0.55;
          const anchor = pickSeq ? seqAnchor : logoAnchor;
          if (anchor) {
            const ar = anchor.getBoundingClientRect();
            if (ar.width > 0 && ar.height > 0) {
              const starColor = pickSeq
                ? view.getComputedStyle?.(seqAnchor)?.getPropertyValue('--seq-star')?.trim()
                : (isDark ? '#f2cf83' : '#d8a648');
              sys.motes.push({
                x: ar.left - rect.left + 12 + Math.random() * ar.width,
                y: ar.top - rect.top + 12 + Math.random() * ar.height,
                vx: (Math.random() - 0.5) * 0.12,
                vy: -0.05 - Math.random() * 0.08,
                r: 0.45 + Math.random() * 0.5,
                life: 0,
                max: 90 + Math.random() * 60,
                color: starColor || '#c9a35a',
              });
            }
          }
        }
        for (let i = sys.motes.length - 1; i >= 0; i--) {
          const m = sys.motes[i];
          m.life += 1;
          m.x += m.vx;
          m.y += m.vy;
          const t = m.life / m.max;
          if (t >= 1) { sys.motes.splice(i, 1); continue; }
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.78;
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      sys.raf = view.requestAnimationFrame(loop);
    };
    sys.raf = view.requestAnimationFrame(loop);
  }

  function remove(messageId) {
    const id = Number(messageId);
    if (!mounted.has(id)) return false;
    stopParticles(mounted.get(id));
    afterNative.unmountTop(id, MODULE_ID);
    mounted.delete(id);
    return true;
  }

  function createSvg(width, height, viewBox, attrs = {}, inner = '') {
    const doc = afterNative.getHost()?.document || document;
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
    if (inner) svg.innerHTML = inner;
    return svg;
  }

  function createStarFilledSvg(size = 8) {
    return createSvg(size, size, '0 0 24 24', { fill: 'currentColor' },
      '<polygon points="12 1 14.5 9.5 23 12 14.5 14.5 12 23 9.5 14.5 1 12 9.5 9.5"/>');
  }

  function createStarHollowSvg(size = 12) {
    return createSvg(size, size, '0 0 24 24', { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8' },
      '<polygon points="12 2 14.8 9.2 22 12 14.8 14.8 12 22 9.2 14.8 2 12 9.2 9.2"/>');
  }

  function createAxisRule(kind, text = '') {
    const rule = createElement('div', `crypt-lord-native-floor-status-bar__axis-rule crypt-lord-native-floor-status-bar__axis-rule--${kind}`);
    const leftWing = createElement('span', 'crypt-lord-native-floor-status-bar__axis-wing');
    const leftDots = createElement('span', 'crypt-lord-native-floor-status-bar__axis-dots');
    const rightWing = createElement('span', 'crypt-lord-native-floor-status-bar__axis-wing crypt-lord-native-floor-status-bar__axis-wing--right');
    const rightDots = createElement('span', 'crypt-lord-native-floor-status-bar__axis-dots');
    if (kind === 'top') {
      for (const ch of ['·', '₊', '✦']) leftDots.appendChild(createElement('span', '', ch));
      for (const ch of ['✦', '₊', '·']) rightDots.appendChild(createElement('span', '', ch));
      leftWing.appendChild(leftDots);
      rightWing.appendChild(rightDots);
      rule.append(leftWing, createElement('span', 'crypt-lord-native-floor-status-bar__axis-word', text), rightWing);
    } else {
      leftDots.appendChild(createElement('span', '', '·'));
      rightDots.appendChild(createElement('span', '', '·'));
      leftWing.appendChild(leftDots);
      rightWing.appendChild(rightDots);
      const star = createStarFilledSvg(8);
      star.style.opacity = '0.7';
      rule.append(leftWing, star, rightWing);
    }
    return rule;
  }

  function createLinkButton(label, action, extraClass = '') {
    const button = afterNative.createElement('button');
    button.type = 'button';
    button.className = `crypt-lord-native-floor-status-bar__link-btn ${extraClass}`.trim();
    if (label) button.textContent = label;
    button.addEventListener('click', action);
    return button;
  }

  function createElement(tag, className, text) {
    const element = afterNative.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function walletEntries(stat) {
    const cashflow = modules['cryptLord.cashflow'];
    if (cashflow) return cashflow.project({ role: 'assistant', data: { stat_data: stat } }).countries
      .flatMap(group => group.coins.map(coin => ({ country: group.name, ...coin })));
    const wallet = stat?.货币;
    if (!isRecord(wallet)) return [];
    const entries = [];
    Object.entries(wallet).forEach(([country, group]) => {
      if (!isRecord(group)) return;
      Object.entries(group).forEach(([name, rawValue]) => {
        if (name === '$meta') return;
        const value = Number(rawValue);
        if (!Number.isFinite(value) || value === 0) return;
        entries.push({ country, name, value });
      });
    });
    return entries;
  }

  function createStatusItem(label, value, extraClass = '') {
    const item = createElement('div', `crypt-lord-native-floor-status-bar__status-item ${extraClass}`.trim());
    item.append(
      createElement('span', 'crypt-lord-native-floor-status-bar__label', label),
      createElement('strong', 'crypt-lord-native-floor-status-bar__value', value),
    );
    return item;
  }

  function createWallet(stat, messageId) {
    const wallet = createElement('div', 'crypt-lord-native-floor-status-bar__wallet');
    wallet.appendChild(createElement('span', 'crypt-lord-native-floor-status-bar__wallet-label', '钱包'));
    const list = createElement('div', 'crypt-lord-native-floor-status-bar__wallet-list');
    const entries = walletEntries(stat);
    if (!entries.length) {
      list.appendChild(createElement('span', 'crypt-lord-native-floor-status-bar__wallet-empty', '身无分文'));
    } else {
      entries.forEach(entry => {
        const item = createElement('span', 'crypt-lord-native-floor-status-bar__wallet-item', `${entry.value} ${entry.name}`);
        item.title = entry.country;
        list.appendChild(item);
      });
    }
    wallet.appendChild(list);
    const cashflow = modules['cryptLord.cashflow'];
    if (cashflow) {
      const groups = createElement('div', 'crypt-lord-native-floor-status-bar__cashflow');
      const report = cashflow.project({ role: 'assistant', data: { stat_data: stat } });
      const token = epoch;
      const open = () => {
        const bar = mounted.get(Number(messageId));
        void contract.waitGlobalInitialized('cryptLord.cashflowUi', { timeoutMs: 10000 })
          .then(api => !disposed && !generating && token === epoch && bar?.isConnected &&
            mounted.get(Number(messageId)) === bar && api.open(Number(messageId)))
          .catch(error => {
            if (!disposed && token === epoch) afterNative.getHost()?.window?.toastr?.error?.(error?.message || String(error));
          });
      };
      for (const [key, title, sign] of [['income', '月入（除产业外）', 1], ['expense', '月出（除产业外）', -1]]) {
        const row = createElement('div');
        const button = createLinkButton(title, open); button.title = '查看本楼层稳定收支明细';
        row.append(button, createElement('span', sign > 0 ? 'crypt-lord-native-floor-status-bar__gain' :
          'crypt-lord-native-floor-status-bar__loss', cashflow.totals(report[key].buckets, sign) || '无'));
        groups.append(row);
      }
      const detail = createLinkButton('', open, 'crypt-lord-native-floor-status-bar__wallet-icon-btn');
      detail.title = '查看本楼层钱包与稳定收支';
      detail.setAttribute('aria-label', '查看本楼层钱包与稳定收支');
      detail.append(createSvg(13, 13, '0 0 24 24', { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8' },
        '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5"/><path d="M16 14h2"/>'));
      groups.append(detail); wallet.append(groups);
    }
    return wallet;
  }

  function render(messageId, message, isLatest = false) {
    remove(messageId);
    if (disposed || generating || message?.role !== 'assistant' || message?.is_hidden) return false;
    // 超出变量保留楼层数的旧楼层已没有变量，不再挂空状态栏。
    if (!isLatest && !isRecord(message?.data?.stat_data)) return false;
    const bar = afterNative.createElement('section');
    bar.className = 'crypt-lord-original-ui crypt-lord-native-floor-status-bar';
    bar.dataset.theme = currentTheme();
    bar.dataset.latest = isLatest ? 'true' : 'false';

    const stat = isRecord(message?.data?.stat_data) ? message.data.stat_data : {};
    const world = isRecord(message?.data?.world_data) ? message.data.world_data : {};
    const header = createElement('header', 'crypt-lord-native-floor-status-bar__header');
    const brandLockup = createElement('div', 'crypt-lord-native-floor-status-bar__brand-lockup');
    const logoSlot = createElement('span', 'crypt-lord-native-floor-status-bar__logo-slot');
    const silverLogo = createElement('img', 'crypt-lord-native-floor-status-bar__logo crypt-lord-native-floor-status-bar__logo--silver');
    silverLogo.src = assetUrl('logo-silver.png');
    silverLogo.alt = '诡秘之主';
    const goldLogo = createElement('img', 'crypt-lord-native-floor-status-bar__logo crypt-lord-native-floor-status-bar__logo--gold');
    goldLogo.src = assetUrl('logo-gold.png');
    goldLogo.alt = '诡秘之主';
    logoSlot.append(silverLogo, goldLogo);

    const brandMeta = createElement('div', 'crypt-lord-native-floor-status-bar__brand-meta');
    const epochPill = createElement('span', 'crypt-lord-native-floor-status-bar__epoch-pill');
    epochPill.append(createStarFilledSvg(9), createElement('span', '', '第五纪'));
    brandMeta.append(
      epochPill,
      createElement('span', 'crypt-lord-native-floor-status-bar__floor', `原生 AI 楼层 #${messageId}`),
    );
    brandLockup.append(logoSlot, brandMeta);

    const actions = createElement('div', 'crypt-lord-native-floor-status-bar__actions');
    const themeBtn = createLinkButton('', toggleTheme, 'crypt-lord-native-floor-status-bar__theme-btn');
    themeBtn.title = '切换日/夜间模式';
    themeBtn.setAttribute('aria-label', '切换日/夜间模式');
    themeBtn.append(
      createSvg(13, 13, '0 0 24 24', { class: 'crypt-lord-native-floor-status-bar__icon-moon', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8' },
        '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'),
      createSvg(13, 13, '0 0 24 24', { class: 'crypt-lord-native-floor-status-bar__icon-sun', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8' },
        '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>'),
    );
    actions.append(themeBtn);
    if (modules['cryptLord.attributeRecalculation']) {
      const attrBtn = createLinkButton('', () => {
        const token = epoch;
        void contract.waitGlobalInitialized('cryptLord.attributeRecalculationUi', { timeoutMs: 10000 })
          .then(api => !disposed && !generating && token === epoch && api.open(Number(messageId)))
          .catch(error => {
            if (!disposed && token === epoch) afterNative.getHost()?.window?.toastr?.error?.(error?.message || String(error));
          });
      });
      attrBtn.append(createStarHollowSvg(12), createElement('span', '', '属性'));
      actions.append(attrBtn);
    }
    header.append(brandLockup, actions);

    const statusGrid = createElement('div', 'crypt-lord-native-floor-status-bar__status-grid');
    const seqText = textValue(stat, ['当前序列', '位阶', '序列']);
    const tierCls = modules['cryptLord.characterPanelState']?.tierClass?.(seqText) || 'tier-default';
    const seqItem = createElement('div', 'crypt-lord-native-floor-status-bar__status-item');
    const seqSeal = createElement('span', `crypt-lord-native-floor-status-bar__seq-seal ${tierCls}`);
    seqSeal.append(
      createStarFilledSvg(8),
      createElement('span', 'crypt-lord-native-floor-status-bar__seq-word', seqText),
      createStarFilledSvg(8),
    );
    seqItem.append(createElement('span', 'crypt-lord-native-floor-status-bar__label', '序列'), seqSeal);

    const eraItem = createStatusItem('当前纪元', textValue(world, ['当前时间纪元'], textValue(stat, ['当前时间纪元', '当前纪元'])));
    eraItem.setAttribute('role', 'button');
    eraItem.tabIndex = 0;
    eraItem.title = '查阅此楼层原著剧情';
    eraItem.setAttribute('aria-label', `查阅楼层 #${messageId} 原著剧情`);
    const openPlot = () => {
      void contract.waitGlobalInitialized('cryptLord.originalPlotGuideUi', { timeoutMs: 10000 })
        .then(api => api.open(Number(messageId)))
        .catch(error => afterNative.getHost()?.window?.toastr?.error?.(error?.message || String(error)));
    };
    eraItem.addEventListener('click', openPlot);
    eraItem.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openPlot(); }
    });
    statusGrid.append(seqItem, eraItem);
    const digestion = Math.max(0, Math.min(100, numberValue(stat, ['消化进度'], 0)));
    const progressItem = createStatusItem('消化进度', `${digestion.toFixed(2)}%`, 'crypt-lord-native-floor-status-bar__status-item--progress');
    const progress = createElement('span', 'crypt-lord-native-floor-status-bar__progress');
    const fill = createElement('span', 'crypt-lord-native-floor-status-bar__progress-fill');
    fill.style.width = `${digestion}%`;
    progress.appendChild(fill);
    progressItem.appendChild(progress);
    progressItem.appendChild(createElement(
      'small',
      'crypt-lord-native-floor-status-bar__battle-exp',
      `战斗经验 Lv.${Math.max(0, Math.floor(numberValue(stat, ['$战斗经验等级', '战斗经验等级'], 0)))}`,
    ));
    statusGrid.appendChild(progressItem);

    bar.append(
      createAxisRule('top', 'LORD OF MYSTERIES · 第五纪'),
      header,
      statusGrid,
      createWallet(stat, messageId),
      createAxisRule('bottom'),
    );
    if (!afterNative.mountTop(messageId, MODULE_ID, bar)) return false;
    mounted.set(Number(messageId), bar);
    startParticles(bar);
    return true;
  }

  // A new chat's greeting carries its UpdateVariable patch; settle it before reading floor 0.
  async function settleOpening() {
    try { await modules['cryptLord.stateStore']?.ensureOpeningState?.(); }
    catch (error) { console.warn(`[${KEY}] 开场变量补结算失败，状态条暂按楼层原数据显示`, error); }
  }

  async function refresh(messageId) {
    const id = Number(messageId);
    if (!Number.isInteger(id) || disposed) return false;
    const token = epoch;
    // 状态条只显示楼层变量；cashflow.scan 会连同 swipes 读四遍整段聊天并深比较，长聊天下开销过大。
    const messages = (await afterNative.listAssistantMessages()).filter(item => !item.is_hidden);
    if (disposed || generating || token !== epoch) return false;
    const latestId = messages.reduce((max, item) => {
      const messageId = Number(item.message_id);
      return Number.isInteger(messageId) ? Math.max(max, messageId) : max;
    }, -1);
    const message = messages.find(item => Number(item.message_id) === id) || null;
    return render(id, message, id === latestId);
  }

  async function scan() {
    if (disposed || generating) return false;
    const token = ++scanToken, chatToken = epoch;
    const guard = () => !disposed && !generating && token === scanToken && chatToken === epoch;
    let messages;
    try {
      await settleOpening();
      if (!guard()) return false;
      messages = (await afterNative.listAssistantMessages()).filter(item => !item.is_hidden);
    } catch (error) {
      if (guard()) {
        Array.from(mounted.keys()).forEach(remove);
        console.warn(`[${KEY}] 状态条读取失败，未修改楼层`, error);
      }
      return false;
    }
    if (!guard()) return false;
    const visible = new Set();
    const latestId = messages.reduce((max, item) => {
      const messageId = Number(item.message_id);
      return Number.isInteger(messageId) ? Math.max(max, messageId) : max;
    }, -1);
    for (const message of messages) {
      const id = Number(message.message_id);
      if (render(id, message, id === latestId)) visible.add(id);
    }
    Array.from(mounted.keys()).filter(id => !visible.has(id)).forEach(remove);
    return visible.size;
  }

  function needsRepair() {
    for (const [id, bar] of mounted) {
      const message = afterNative.getDisplayedMessageElement(id);
      if (!message || !bar.isConnected || message.contains?.(bar) === false) return true;
    }
    return false;
  }

  function observeReplacements() {
    if (observer) return;
    const sub = afterNative.observeChat?.(records => {
      const identityChanged = records.some(item => item.type === 'attributes');
      if (identityChanged) { scanToken++; Array.from(mounted.keys()).forEach(remove); }
      if (disposed || generating) return;
      scheduleScan(120);
    });
    if (sub) {
      observer = { disconnect: () => sub.stop() };
      subscriptions.push(sub);
    }
  }

  function bind(name, handler) {
    const handle = afterNative.bindEvent(name, handler);
    if (handle?.stop) subscriptions.push(handle);
  }

  function mount() {
    if (disposed) return false;
    if (!subscriptions.length) {
      const events = afterNative.tavernEvents();
      if (events) {
        bind(events.CHARACTER_MESSAGE_RENDERED, () => { scheduleScan(); });
        bind(events.MESSAGE_UPDATED, () => { scheduleScan(); });
        bind(events.MESSAGE_SWIPED, () => { scheduleScan(); });
        bind(events.MESSAGE_RECEIVED, () => { scheduleScan(); });
        bind(events.MESSAGE_DELETED, messageId => {
          scanToken++; remove(messageId); scheduleScan(50);
        });
        bind(events.GENERATION_STARTED, (type, options, dryRun) => {
          if (type === 'quiet' || dryRun || options?.dryRun) return;
          generating = true; epoch++; scanToken++; Array.from(mounted.keys()).forEach(remove);
        });
        for (const name of new Set([events.GENERATION_ENDED, events.GENERATION_STOPPED].filter(Boolean)))
          bind(name, () => { generating = false; scheduleScan(50); });
        bind(events.CHAT_CHANGED, () => {
          epoch++; scanToken++; generating = false;
          Array.from(mounted.keys()).forEach(remove);
          scheduleScan(50);
        });
      }
      const hostWindow = afterNative.getHost()?.window || window;
      const updated = () => { void scan(); };
      hostWindow.addEventListener?.('cryptLord:variables-updated', updated);
      subscriptions.push({ stop: () => hostWindow.removeEventListener?.('cryptLord:variables-updated', updated) });
    }
    void scan();
    observeReplacements();
    return true;
  }

  const api = Object.freeze({
    status() {
      return Object.freeze({
        key: KEY,
        ready: !disposed && afterNative.status().ready,
        mounted: mounted.size > 0,
        bars: mounted.size,
        listeners: subscriptions.length,
      });
    },
    mount,
    refresh,
    dispose() {
      if (disposed) return true;
      disposed = true;
      epoch++; scanToken++;
      observer?.disconnect();
      observer = null;
      subscriptions.forEach(handle => { try { handle.stop(); } catch { /* idempotent */ } });
      subscriptions = [];
      Array.from(mounted.keys()).forEach(remove);
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
      return true;
    },
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  if (!mount()) console.warn(`[${KEY}] 未找到可挂载的 SillyTavern 宿主楼层`);
})();
