(() => {
  'use strict';

  const KEY = 'cryptLord.inputAdapter';
  const LIFECYCLE_KEY = 'cryptLord.lifecycle';
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  const existing = modules[KEY];
  if (existing) {
    contract.initializeGlobal(KEY, existing);
    return;
  }

  const SELECTORS = Object.freeze({
    nativeTextarea: '#send_textarea',
    nativeSendButton: '#send_but',
    nativeForm: '#send_form',
  });
  const state = { scope: null, host: null, observer: null, refreshTimer: null, installing: null, disposed: false, ready: false, lastFailure: '' };

  function debugEvent(category, action, details, level = 'info') {
    try { root.debug?.event?.(category, KEY, action, details, level); } catch { /* Diagnostics are optional. */ }
  }

  function notify(message, level = 'warning') {
    const toast = window.toastr?.[level];
    if (typeof toast === 'function') toast(message);
    else console[level === 'error' ? 'error' : 'warn'](`[${KEY}] ${message}`);
  }

  function resolveHost() {
    const candidates = [window];
    for (const name of ['parent', 'top']) {
      try { if (window[name] && !candidates.includes(window[name])) candidates.push(window[name]); } catch { /* cross-origin */ }
    }
    return candidates.reduce((best, candidate) => {
      try {
        const document = candidate?.document;
        if (!document?.body || !document?.documentElement) return best;
        const score = 1 + (candidate.TavernHelper ? 6 : 0) + (candidate.SillyTavern ? 8 : 0) + (document.querySelector(SELECTORS.nativeTextarea) ? 12 : 0);
        return !best || score > best.score ? { window: candidate, document, score } : best;
      } catch { return best; }
    }, null);
  }

  function inputFor() {
    if (!state.host) return null;
    return state.host.document.querySelector(SELECTORS.nativeTextarea);
  }

  function setInputText(rawText) {
    if (state.disposed) throw new Error(`[${KEY}] 模块已释放`);
    const input = inputFor();
    if (!input) throw new Error(`未找到输入控件 ${SELECTORS.nativeTextarea}`);
    input.value = String(rawText ?? '');
    input.dispatchEvent(new state.host.window.Event('input', { bubbles: true }));
    input.focus?.();
    debugEvent('action', 'input-filled', 'source=sillytavern-native');
    return true;
  }

  function submit(rawText, source = 'external') {
    if (state.disposed) throw new Error(`[${KEY}] 模块已释放`);
    const text = String(rawText ?? '').trim();
    if (!text) {
      notify('请输入行动后再发送。');
      return false;
    }
    // Native clicking and Enter must remain owned by SillyTavern.  This adapter
    // only prepares text for the user to submit through the original composer.
    setInputText(text);
    debugEvent('action', 'input-queued', `source=${source}; native-send=preserved`);
    return true;
  }

  function submitTextarea(source = 'sillytavern-native') {
    const input = inputFor();
    if (!input) throw new Error(`未找到输入控件 ${SELECTORS.nativeTextarea}`);
    return submit(input.value, source);
  }

  function refreshAvailability() {
    // Stale observers from a disposed instance must not report the host as missing.
    if (state.disposed || !state.host) return false;
    state.ready = Boolean(state.host?.document.querySelector(SELECTORS.nativeTextarea));
    const failure = state.ready ? '' : `未找到酒馆原生输入控件 ${SELECTORS.nativeTextarea}`;
    // The observer fires on every DOM mutation; only report a change of availability.
    if (failure && failure !== state.lastFailure)
      debugEvent('availability', 'native-input-missing', failure, 'warn');
    state.lastFailure = failure;
    return state.ready;
  }

  function scheduleRefresh() {
    if (state.disposed || state.refreshTimer !== null) return;
    state.refreshTimer = setTimeout(() => {
      state.refreshTimer = null;
      refreshAvailability();
    }, 300);
  }

  async function install() {
    if (state.disposed) throw new Error(`[${KEY}] 模块已释放`);
    if (state.installing) return state.installing;
    if (state.scope) return state.ready;
    state.installing = (async () => {
      const lifecycle = await contract.waitGlobalInitialized(LIFECYCLE_KEY, { timeoutMs: 10000 });
      const host = resolveHost();
      if (!host) {
        state.lastFailure = '找不到可访问的 SillyTavern 宿主页面';
        notify(`原生楼层输入适配不可用：${state.lastFailure}`, 'error');
        return false;
      }
      state.host = host;
      state.scope = lifecycle.createScope(KEY);
      const sendForm = host.document.querySelector(SELECTORS.nativeForm);
      const observeTarget = sendForm?.parentElement || host.document.body || host.document.documentElement;
      state.observer = new host.window.MutationObserver(scheduleRefresh);
      state.observer.observe(observeTarget, { childList: true, subtree: Boolean(sendForm) });
      state.scope.addCleanup(() => {
        if (state.refreshTimer !== null) clearTimeout(state.refreshTimer);
        state.refreshTimer = null;
        state.observer?.disconnect();
      });
      state.scope.addCleanup(() => { state.observer = null; });
      const ready = refreshAvailability();
      debugEvent('lifecycle', 'installed', `host=${host.document.URL}; ready=${ready}`);
      return ready;
    })().finally(() => { state.installing = null; });
    return state.installing;
  }

  function dispose() {
    if (state.disposed) return true;
    state.disposed = true;
    state.scope?.dispose();
    state.scope = null;
    state.host = null;
    state.ready = false;
    try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
    if (modules[KEY] === api) delete modules[KEY];
    return true;
  }

  const api = Object.freeze({
    status() { return Object.freeze({ key: KEY, phase: 'native-input-pass-through', ready: state.ready, lastFailure: state.lastFailure, selectors: SELECTORS }); },
    install,
    submit,
    submitTextarea,
    setInputText,
    dispose,
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  void install().catch(error => {
    state.lastFailure = error?.message || String(error);
    debugEvent('failure', 'install-failure', state.lastFailure, 'error');
  });
})();
