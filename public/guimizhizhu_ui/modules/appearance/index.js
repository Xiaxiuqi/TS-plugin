(() => {
  'use strict';
  const KEY = 'cryptLord.appearanceUi', root = (window.cryptLord = window.cryptLord || {});
  const modules = root.__stage1Modules, contract = root.contract;
  const service = modules?.['cryptLord.appearance'], host = modules?.['cryptLord.afterNativeHost'];
  if (!service || !host) throw Error('外观模块依赖尚未加载');
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }
  const state = { settings: service.defaults(), saved: service.defaults(), revision: null,
    catalog: { fonts: service.fallbackFonts(), warnings: [] }, section: null, fields: {},
    disposed: false, generating: false, editing: false, dirty: false, busy: false, epoch: 0, fontToken: 0,
    observer: null, scanTimer: null,
    scanning: false, rescan: false, subscriptions: [], touched: new Map(), fontAbort: null, faces: [],
    fontAliases: new Map(), fontSignature: '', fontWait: null };
  const isGenerating = () => state.generating || Boolean(host.isGenerating?.());
  const ownedDocument = host.getHost()?.document || document;
  const doc = () => ownedDocument;
  const win = () => doc().defaultView || window;
  const valid = token => !state.disposed && state.epoch === token &&
    modules['cryptLord.afterNativeHost'] === host && modules['cryptLord.appearance'] === service &&
    (host.getHost()?.document || document) === ownedDocument;
  const clone = value => structuredClone(value);
  function node(tag, className, text) {
    const value = doc().createElement(tag); if (className) value.className = className;
    if (text !== undefined) value.textContent = text; return value;
  }
  function tool(name, icon, callback, label) {
    const button = node('button'); button.type = 'button'; button.title = name; button.setAttribute('aria-label', name);
    button.innerHTML = `<i class="fa-solid fa-${icon}" aria-hidden="true"></i>`;
    if (label) button.append(node('span', '', label));
    button.addEventListener('click', callback); return button;
  }
  function message(text) { const target = state.section?.querySelector('[data-appearance-status]'); if (target) target.textContent = text; }
  function remember(element, reading = false) {
    if (state.touched.has(element)) return;
    const variables = ['--cl-appearance-font', '--cl-appearance-display-font', '--cl-appearance-size',
      '--cl-appearance-width', '--cl-appearance-height', '--cl-appearance-scale'];
    state.touched.set(element, { reading, variables: variables.map(key => [key, element.style.getPropertyValue(key),
      element.style.getPropertyPriority(key)]), theme: element.getAttribute('data-theme'),
    full: element.getAttribute('data-cl-appearance-full'), motion: element.getAttribute('data-cl-appearance-motion'),
    className: reading ? 'crypt-lord-reading-appearance' : 'crypt-lord-appearance-surface',
    hadClass: element.classList.contains(reading ? 'crypt-lord-reading-appearance' : 'crypt-lord-appearance-surface') });
    element.classList.add(reading ? 'crypt-lord-reading-appearance' : 'crypt-lord-appearance-surface');
  }
  function restore(element, original) {
    for (const [key, value, priority] of original.variables) {
      if (value) element.style.setProperty(key, value, priority); else element.style.removeProperty(key);
    }
    for (const [attr, value] of [['data-theme', original.theme], ['data-cl-appearance-full', original.full],
      ['data-cl-appearance-motion', original.motion]]) {
      if (value === null) element.removeAttribute(attr); else element.setAttribute(attr, value);
    }
    if (!original.hadClass) element.classList.remove(original.className);
  }
  function paint(element) {
    const settings = state.settings;
    const values = { size: `${settings.fontSize}px`,
      width: `${settings.width}px`, height: `${settings.height}px`,
      scale: String(win().innerWidth <= 768 ? settings.mobileScale / 100 : 1) };
    for (const [key, value] of Object.entries(values)) element.style.setProperty(`--cl-appearance-${key}`, value);
    element.dataset.theme = settings.theme;
    element.dataset.clAppearanceFull = String(settings.fullWidth);
    element.dataset.clAppearanceMotion = settings.disableAnimations ? 'off' : 'on';
  }
  function repaint() {
    if (!valid(state.epoch)) return;
    doc().documentElement?.setAttribute('data-crypt-lord-theme', state.settings.theme === 'light' ? 'light' : 'dark');
    for (const [element, original] of state.touched) {
      if (!element.isConnected) { restore(element, original); state.touched.delete(element); }
      else paint(element);
    }
    fillSelection();
  }
  async function scan() {
    if (!valid(state.epoch) || isGenerating()) return;
    if (state.scanning) { state.rescan = true; return; }
    state.scanning = true;
    try {
      for (const element of doc().body.querySelectorAll('[class^="crypt-lord-"]')) {
        if (element.matches('.crypt-lord-reading-appearance') || element.closest('.mes_text,.custom-mes_text')) continue;
        if (element.parentElement?.closest('[class^="crypt-lord-"]')) continue;
        remember(element); paint(element);
      }
      for (const [element, original] of state.touched) if (original.reading) {
        restore(element, original); state.touched.delete(element);
      }
    } finally { state.scanning = false; if (state.rescan) { state.rescan = false; scheduleScan(); } }
  }
  function scheduleScan(delay = 300) {
    if (state.disposed || isGenerating() || state.scanTimer) return;
    state.scanTimer = win().setTimeout(() => { state.scanTimer = null; if (!isGenerating()) void scan(); }, delay);
  }
  function clearFonts() {}
  async function loadFont() {}
  function fillSelection() {
    if (!state.section) return;
    state.section.querySelectorAll('[data-theme-choice]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === state.settings.theme)));
  }
  function controls() {
    if (!state.section) return;
    state.section.querySelector('fieldset').disabled = state.busy || !state.revision;
    state.section.querySelector('[data-appearance-save]').disabled = state.busy || !state.revision || !state.dirty;
    state.section.querySelector('[data-appearance-reload]').disabled = state.busy;
    state.section.querySelector('[data-appearance-reset]').disabled = state.busy;
    fillSelection();
  }
  function fill() {
    if (!state.section) return;
    for (const [key, input] of Object.entries(state.fields)) {
      if (input.type === 'checkbox') input.checked = state.settings[key]; else input.value = state.settings[key];
      const range = state.section.querySelector(`[data-range="${key}"]`); if (range) range.value = input.value;
    }
    controls();
  }
  function values() {
    return service.normalizeSettings({ ...state.settings, ...Object.fromEntries(Object.entries(state.fields).map(([key, input]) =>
      [key, input.type === 'checkbox' ? input.checked : key === 'font' ? input.value : input.value.trim() === '' ? '' : Number(input.value)])) });
  }
  function change() {
    try { state.settings = values(); state.dirty = true; repaint(); controls(); message('外观有未保存的修改。'); void loadFont(); }
    catch (error) { state.dirty = true; controls(); message(error.message); }
  }
  async function reload(repair = false) {
    if (state.busy || !valid(state.epoch)) return false;
    if (state.editing && state.dirty && !repair && !win().confirm('放弃未保存的外观修改，重新读取？')) return false;
    const token = ++state.epoch; state.busy = true; controls();
    try {
      const [snapshot, catalog] = await Promise.all([service.readSnapshot(() => valid(token), repair), service.loadCatalog(() => valid(token))]);
      if (!valid(token)) return false;
      state.catalog = catalog; state.revision = snapshot.revision;
      state.saved = clone(snapshot.settings); state.settings = clone(snapshot.settings); state.dirty = false;
      if (repair) { state.settings = service.defaults(); state.dirty = true; }
      fill(); repaint(); void scan();
      message(snapshot.warning || catalog.warnings.join('；') || (repair ? '默认外观已预览，尚未保存。' : '外观设置已读取。'));
      void loadFont();
      return true;
    } catch (error) { if (valid(token)) { state.revision = null; message(error.message); } return false; }
    finally { if (valid(token)) { state.busy = false; controls(); } }
  }
  async function save() {
    if (state.busy || !state.revision || !state.dirty) return false;
    let next; try { next = values(); } catch (error) { message(error.message); return false; }
    const token = state.epoch; state.busy = true; controls();
    try {
      const saved = await service.saveSettings(next, state.revision, () => valid(token) && state.editing);
      if (!valid(token)) return false;
      state.revision = saved.revision;
      if (!saved.settings) { message(saved.warning); return false; }
      state.settings = clone(saved.settings); state.saved = clone(saved.settings);
      state.revision = saved.revision; state.dirty = false; repaint(); message(saved.warning || '外观设置已保存。'); return true;
    } catch (error) { if (valid(token)) message(error.message); return false; }
    finally { if (valid(token)) { state.busy = false; controls(); } }
  }
  // Quick theme toggle from the launcher: persists only the theme, keeps other unsaved edits intact.
  async function setTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    if (state.busy) return false;
    if (!state.revision && !(await reload())) return false;
    const token = state.epoch; state.busy = true; controls();
    try {
      const saved = await service.saveSettings(service.normalizeSettings({ ...state.saved, theme: next }), state.revision, () => valid(token));
      if (!valid(token) || !saved.settings) return false;
      state.revision = saved.revision; state.saved = clone(saved.settings);
      state.settings = state.dirty ? { ...state.settings, theme: next } : clone(saved.settings);
      repaint(); return true;
    } catch (error) { if (valid(token)) message(error.message); return false; }
    finally { if (valid(token)) { state.busy = false; controls(); } }
  }
  function mount(parent) {
    if (state.disposed || state.section) return state.section;
    const section = node('section', 'crypt-lord-system-settings__section crypt-lord-appearance-controls');
    section.append(node('h3', '', '外观与阅读')); state.section = section;
    const fieldset = node('fieldset'), themes = node('div', 'crypt-lord-system-settings__themes');
    for (const [theme, name, icon] of [['dark', '深色', 'moon'], ['light', '浅色', 'sun']]) {
      const button = tool(name, icon, () => { void setTheme(theme).then(ok => { if (ok) message(`已切换为${name}主题。`); }); }, name);
      button.dataset.themeChoice = theme; themes.append(button);
    }
    fieldset.append(themes);
    function input(key, title, type, min, max, step) {
      const row = node('label', `crypt-lord-system-settings__row${type === 'checkbox' ? ' is-toggle' : ''}`);
      const control = node(type === 'select' ? 'select' : 'input');
      if (type !== 'select') control.type = type;
      control.setAttribute('aria-label', title); control.dataset.appearance = key; state.fields[key] = control;
      row.append(node('span', '', title));
      if (type === 'number') {
        const group = node('div', 'crypt-lord-appearance-number'), range = node('input');
        range.type = 'range'; range.min = control.min = min; range.max = control.max = max; range.step = control.step = step;
        range.dataset.range = key; range.setAttribute('aria-label', `${title}滑块`);
        range.addEventListener('input', () => { control.value = range.value; change(); });
        control.addEventListener('input', () => { range.value = control.value; change(); });
        group.append(range, control); row.append(group);
      } else { row.append(control); control.addEventListener('change', change); }
      fieldset.append(row);
      return row;
    }
    input('disableAnimations', '禁用视觉特效', 'checkbox');
    const actions = node('div', 'crypt-lord-appearance-actions'), status = node('span');
    status.dataset.appearanceStatus = ''; status.setAttribute('role', 'status');
    const reset = tool('恢复默认外观', 'rotate-left', () => { if (win().confirm('恢复默认外观？保存后生效。')) void reload(true); });
    reset.dataset.appearanceReset = '';
    const reread = tool('重新读取外观', 'rotate-right', () => void reload()); reread.dataset.appearanceReload = '';
    const commit = tool('保存外观', 'floppy-disk', () => void save(), '保存外观');
    commit.dataset.appearanceSave = ''; commit.className = 'is-primary';
    actions.append(status, reset, reread, commit); section.append(fieldset, actions); parent.append(section); fill(); return section;
  }
  async function open() { state.editing = true; return reload(); }
  function close() {
    const reread = !state.revision;
    state.editing = false; state.epoch++; state.busy = false; state.dirty = false;
    state.settings = clone(state.saved); fill(); repaint(); void loadFont();
    if (!valid(state.epoch)) return;
    if (reread && !state.disposed) void reload();
  }
  function start() {
    if (state.disposed || state.observer || !doc().body) return;
    state.observer = new (win().MutationObserver)(mutations => {
      if (state.disposed || isGenerating()) return;
      // 楼层内挂载的插件 UI（状态栏、选项、判定卡片）只给新节点上样式，不重读全部楼层。
      const selector = '.mes[mesid],.mes_text,.custom-mes_text,[class^="crypt-lord-"]';
      const inFloorSurface = value => value.nodeType === 1 && value.matches('[class^="crypt-lord-"]') &&
        Boolean(value.closest?.('.mes')) && !value.closest('.mes_text,.custom-mes_text');
      const relevant = value => value.nodeType === 1 && !inFloorSurface(value) &&
        (value.matches(selector) || value.querySelector(selector));
      if (valid(state.epoch)) for (const change of mutations) for (const value of change.addedNodes) {
        if (inFloorSurface(value) && !value.parentElement?.closest('[class^="crypt-lord-"]')) { remember(value); paint(value); }
      }
      if (mutations.some(change => ['mesid', 'is_user'].includes(change.attributeName) ||
        [...change.addedNodes].some(relevant) ||
        [...change.removedNodes].some(value => relevant(value) && !change.target.closest?.('.mes')))) scheduleScan();
    });
    const observeTarget = doc().querySelector('#chat') || doc().body;
    state.observer.observe(observeTarget, { childList: true, subtree: true, attributes: true, attributeFilter: ['mesid', 'is_user'] });
    win().addEventListener('resize', repaint);
    const events = host.tavernEvents();
    if (events?.CHAT_CHANGED) state.subscriptions.push(host.bindEvent(events.CHAT_CHANGED, () => {
      state.generating = false;
      close(); state.epoch++; clearFonts(); state.fontSignature = '';
      for (const [element, original] of state.touched) if (original.reading) { restore(element, original); state.touched.delete(element); }
      void reload();
    }));
    if (events?.GENERATION_STARTED) state.subscriptions.push(host.bindEvent(events.GENERATION_STARTED, (type, options, dryRun) => {
      if (['quiet', 'quiet_prompt', 'dryRun'].includes(type) || dryRun || options?.dryRun || options?.quiet_prompt) return;
      state.generating = true;
      win().clearTimeout(state.scanTimer);
      state.scanTimer = null;
    }));
    for (const event of [events?.GENERATION_ENDED, events?.GENERATION_STOPPED].filter(Boolean))
      state.subscriptions.push(host.bindEvent(event, () => {
        state.generating = false;
        scheduleScan(150);
      }));
    for (const event of [events?.CHARACTER_MESSAGE_RENDERED, events?.MESSAGE_UPDATED, events?.MESSAGE_SWIPED,
      events?.MESSAGE_DELETED, events?.MESSAGE_SWIPE_DELETED, events?.MESSAGE_EDITED].filter(Boolean))
      state.subscriptions.push(host.bindEvent(event, () => scheduleScan()));
    void reload(); scheduleScan();
  }
  const api = Object.freeze({
    status: () => ({ key: KEY, ready: !state.disposed, dirty: state.dirty, busy: state.busy }),
    current: () => clone(state.settings), mount, open, close, reload, save, setTheme, start,
    dispose() {
      state.disposed = true; state.epoch++; clearFonts();
      win().clearTimeout(state.scanTimer); state.observer?.disconnect();
      win().removeEventListener('resize', repaint); state.subscriptions.splice(0).forEach(subscription => subscription?.stop?.());
      for (const [element, original] of state.touched) restore(element, original);
      state.touched.clear(); state.section?.remove(); state.section = null;
      contract.releaseGlobal(KEY, api); if (modules[KEY] === api) delete modules[KEY]; return true;
    },
  });
  modules[KEY] = api; contract.initializeGlobal(KEY, api); start();
})();
