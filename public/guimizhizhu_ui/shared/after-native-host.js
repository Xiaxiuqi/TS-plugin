(() => {
  'use strict';

  const KEY = 'cryptLord.afterNativeHost';
  const HOST_API_KEY = 'cryptLord.hostApi';
  const STACK_ATTR = 'data-crypt-lord-after-native-stack';
  const TOP_STACK_ATTR = 'data-crypt-lord-before-native-stack';
  const MOUNT_ATTR = 'data-crypt-lord-after-native-mount';
  const MESSAGE_ID_ATTR = 'data-crypt-lord-message-id';
  const STACK_CLASS = 'crypt-lord-after-native-stack';
  const TOP_STACK_CLASS = 'crypt-lord-before-native-stack';
  const MOUNT_CLASS = 'crypt-lord-after-native-mount';
  const MODULE_ORDER = Object.freeze(['status-bar', 'status-card', 'world-report', 'action-options']);
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) {
    contract.initializeGlobal(KEY, modules[KEY]);
    return;
  }

  const stacks = new Map();
  const topStacks = new Map();
  const inFlightReads = new Map();
  const chatListeners = new Set();
  const MAX_PENDING_CHAT_RECORDS = 128;
  let chatObserver = null;
  let chatObserverDoc = null;
  let chatObserverTimer = null;
  let pendingChatRecords = [];
  let nativeGenerating = false;
  let dirtyDuringGeneration = false;
  let generationSubscriptions = [];
  let cachedHost = null;
  let disposed = false;

  function candidateWindows() {
    const values = [window];
    for (const name of ['parent', 'top']) {
      try {
        if (window[name] && !values.includes(window[name])) values.push(window[name]);
      } catch {
        // Cross-origin frames are not usable host documents.
      }
    }
    return values;
  }

  function scoreWindow(candidate) {
    try {
      const document = candidate?.document;
      if (!document?.body || !document?.documentElement || !document?.createElement) return -1;
      return (
        (candidate === window ? 1 : 3) +
        (candidate.TavernHelper ? 8 : 0) +
        (candidate.SillyTavern ? 10 : 0) +
        (document.querySelector?.('#send_textarea') ? 12 : 0) +
        (document.querySelector?.('#chat') ? 6 : 0)
      );
    } catch {
      return -1;
    }
  }

  function resolveHost() {
    if (disposed) return null;
    cachedHost = candidateWindows().reduce((best, candidate) => {
      const score = scoreWindow(candidate);
      if (score < 0) return best;
      return !best || score > best.score ? { window: candidate, document: candidate.document, score } : best;
    }, null);
    return cachedHost;
  }

  function getHost() {
    return cachedHost || resolveHost();
  }

  function owners() {
    const values = [window];
    const host = getHost();
    if (host?.window && !values.includes(host.window)) values.push(host.window);
    return values;
  }

  function normalizeDisplayedMessage(value) {
    const node = value?.nodeType === 1 ? value : value?.[0];
    if (!node || node.nodeType !== 1) return null;
    return typeof node.closest === 'function' ? node.closest('.mes[mesid]') || node : node;
  }

  function queryMessageElement(document, messageId) {
    if (!document?.querySelector) return null;
    const safeId = String(messageId).replace(/(["\\])/g, '\\$1');
    return (
      document.querySelector(`#chat > .mes[mesid="${safeId}"]`) ||
      document.querySelector(`.mes[mesid="${safeId}"]`) ||
      null
    );
  }

  function getDisplayedMessageElement(messageId) {
    if (messageId === undefined || messageId === null || disposed) return null;
    for (const owner of owners()) {
      try {
        const direct = normalizeDisplayedMessage(owner?.retrieveDisplayedMessage?.(messageId));
        if (direct) return direct;
      } catch {
        // Try the next same-origin owner.
      }
    }
    return queryMessageElement(getHost()?.document, messageId);
  }

  function getMessageTextElement(messageElement) {
    if (!messageElement) return null;
    return (
      messageElement.querySelector?.('.mes_text') ||
      messageElement.querySelector?.('.custom-mes_text') ||
      messageElement
    );
  }

  function createElement(tagName) {
    const document = getHost()?.document;
    if (!document?.createElement) throw new Error(`[${KEY}] 未找到可写入的 SillyTavern 宿主 document`);
    return document.createElement(tagName);
  }

  function isAttached(node) {
    if (!node || node.removed === true || node.isConnected === false) return false;
    return true;
  }

  function insertAfter(anchor, node) {
    if (!anchor || !node) return false;
    if (typeof anchor.insertAdjacentElement === 'function') {
      anchor.insertAdjacentElement('afterend', node);
    } else if (anchor.parentNode?.insertBefore) {
      anchor.parentNode.insertBefore(node, anchor.nextSibling);
    } else if (anchor.parentNode?.appendChild) {
      anchor.parentNode.appendChild(node);
    } else {
      return false;
    }
    return isAttached(node);
  }

  function insertBefore(anchor, node) {
    if (!anchor || !node) return false;
    if (anchor.parentNode?.insertBefore) {
      anchor.parentNode.insertBefore(node, anchor);
    } else if (typeof anchor.insertAdjacentElement === 'function') {
      anchor.insertAdjacentElement('beforebegin', node);
    } else {
      return false;
    }
    return isAttached(node);
  }

  function childList(node) {
    return Array.from(node?.children || []);
  }

  function findMount(stack, moduleId) {
    return childList(stack).find(child => child.getAttribute?.(MOUNT_ATTR) === moduleId) || null;
  }

  function ensureStack(messageId) {
    const id = Number(messageId);
    if (!Number.isInteger(id) || disposed) return null;
    const existing = stacks.get(id);
    if (isAttached(existing)) return existing;
    if (existing) stacks.delete(id);
    const messageElement = getDisplayedMessageElement(id);
    if (!messageElement) return null;
    const anchor = getMessageTextElement(messageElement);
    if (!anchor) return null;
    const stack = createElement('section');
    stack.className = STACK_CLASS;
    stack.setAttribute(STACK_ATTR, 'true');
    stack.setAttribute(MESSAGE_ID_ATTR, String(id));
    if (!insertAfter(anchor, stack)) return null;
    stacks.set(id, stack);
    return stack;
  }

  function ensureTopStack(messageId) {
    const id = Number(messageId);
    if (!Number.isInteger(id) || disposed) return null;
    const existing = topStacks.get(id);
    if (isAttached(existing)) return existing;
    if (existing) topStacks.delete(id);
    const messageElement = getDisplayedMessageElement(id);
    if (!messageElement) return null;
    const anchor = getMessageTextElement(messageElement);
    if (!anchor) return null;
    const stack = createElement('section');
    stack.className = TOP_STACK_CLASS;
    stack.setAttribute(TOP_STACK_ATTR, 'true');
    stack.setAttribute(MESSAGE_ID_ATTR, String(id));
    if (!insertBefore(anchor, stack)) return null;
    topStacks.set(id, stack);
    return stack;
  }

  function mount(messageId, moduleId, node) {
    if (disposed || !node || !MODULE_ORDER.includes(moduleId)) return false;
    const stack = ensureStack(messageId);
    if (!stack) return false;
    node.className = [String(node.className || '').trim(), MOUNT_CLASS].filter(Boolean).join(' ');
    node.setAttribute(MOUNT_ATTR, moduleId);
    node.setAttribute(MESSAGE_ID_ATTR, String(messageId));
    const existing = findMount(stack, moduleId);
    if (existing === node) return true;
    if (existing?.parentNode?.insertBefore) {
      existing.parentNode.insertBefore(node, existing);
      existing.remove();
    } else {
      const order = MODULE_ORDER.indexOf(moduleId);
      const next = childList(stack).find(child => MODULE_ORDER.indexOf(child.getAttribute?.(MOUNT_ATTR) || '') > order);
      if (next && stack.insertBefore) stack.insertBefore(node, next);
      else stack.appendChild(node);
    }
    return isAttached(node);
  }

  function mountTop(messageId, moduleId, node) {
    if (disposed || !node || !MODULE_ORDER.includes(moduleId)) return false;
    const stack = ensureTopStack(messageId);
    if (!stack) return false;
    node.className = [String(node.className || '').trim(), MOUNT_CLASS].filter(Boolean).join(' ');
    node.setAttribute(MOUNT_ATTR, moduleId);
    node.setAttribute(MESSAGE_ID_ATTR, String(messageId));
    const existing = findMount(stack, moduleId);
    if (existing === node) return true;
    if (existing?.parentNode?.insertBefore) {
      existing.parentNode.insertBefore(node, existing);
      existing.remove();
    } else {
      stack.appendChild(node);
    }
    return isAttached(node);
  }

  function unmount(messageId, moduleId) {
    const id = Number(messageId);
    const stack = stacks.get(id);
    if (!stack) return false;
    const node = findMount(stack, moduleId);
    node?.remove?.();
    if (childList(stack).length === 0) {
      stack.remove?.();
      stacks.delete(id);
    }
    return true;
  }

  function unmountTop(messageId, moduleId) {
    const id = Number(messageId);
    const stack = topStacks.get(id);
    if (!stack) return false;
    findMount(stack, moduleId)?.remove?.();
    if (childList(stack).length === 0) {
      stack.remove?.();
      topStacks.delete(id);
    }
    return true;
  }

  function clearMessage(messageId) {
    const id = Number(messageId);
    const stack = stacks.get(id);
    const topStack = topStacks.get(id);
    if (!stack && !topStack) return false;
    stack?.remove?.();
    topStack?.remove?.();
    stacks.delete(id);
    topStacks.delete(id);
    return true;
  }

  function clearAll() {
    new Set([...stacks.keys(), ...topStacks.keys()]).forEach(clearMessage);
    return true;
  }

  async function fetchChatMessagesRaw(range) {
    const hostApi = modules[HOST_API_KEY];
    if (hostApi) {
      try {
        const result = await hostApi.getChatMessages(range);
        if (Array.isArray(result)) return result;
      } catch {
        // Legacy hosts may expose only the direct global helper.
      }
    }
    for (const owner of owners()) {
      try {
        const result = await Promise.resolve(owner?.getChatMessages?.(range) ?? owner?.TavernHelper?.getChatMessages?.(range));
        if (Array.isArray(result)) return result;
      } catch {
        // Try the next same-origin owner.
      }
    }
    return [];
  }

  function readChatMessages(range = '0-{{lastMessageId}}') {
    const key = String(range);
    const existing = inFlightReads.get(key);
    if (existing) return existing;
    const promise = fetchChatMessagesRaw(range).finally(() => {
      if (inFlightReads.get(key) === promise) inFlightReads.delete(key);
    });
    inFlightReads.set(key, promise);
    return promise;
  }

  function getVariableRetentionLimit() {
    try {
      const hostWin = getHost()?.window || window;
      const raw = hostWin?.localStorage?.getItem('cryptLord.variableRetention.v1') ?? window.localStorage?.getItem('cryptLord.variableRetention.v1');
      if (raw === null || raw === undefined || raw === '') return null;
      const value = Number(raw);
      return Number.isInteger(value) && value >= 0 ? (value === 0 ? 0 : Math.max(2, value)) : null;
    } catch {
      return null;
    }
  }

  function getChatArray() {
    try {
      const chat = getHost()?.window?.SillyTavern?.getContext?.()?.chat || window.SillyTavern?.getContext?.()?.chat;
      return Array.isArray(chat) ? chat : null;
    } catch {
      return null;
    }
  }

  function resolveRetainedChatRange(limit, includeMessageId = null) {
    if (!limit || limit <= 0) return '0-{{lastMessageId}}';
    try {
      const chat = getChatArray();
      if (!chat || chat.length === 0) return '0-{{lastMessageId}}';
      const retainedKeys = ['stat_data', 'npc_data', 'world_data'];
      const hasVar = msg => Array.isArray(msg?.variables) && msg.variables.some(vars =>
        vars && typeof vars === 'object' && retainedKeys.some(k => Object.hasOwn(vars, k)));
      let count = 0;
      let fallbackStart = chat.length - 1;
      let aiSeen = 0;
      let startIdx = -1;
      for (let idx = chat.length - 1; idx >= 0; idx -= 1) {
        const msg = chat[idx];
        if (msg?.is_user) continue;
        aiSeen += 1;
        if (aiSeen <= limit) fallbackStart = idx;
        if (hasVar(msg)) {
          count += 1;
          if (count >= limit) { startIdx = idx; break; }
        }
      }
      if (startIdx < 0) startIdx = Math.min(fallbackStart, Math.max(0, chat.length - 1));
      if (Number.isInteger(includeMessageId) && includeMessageId >= 0) {
        startIdx = Math.min(startIdx, includeMessageId);
      }
      return `${Math.max(0, startIdx)}-{{lastMessageId}}`;
    } catch {
      return '0-{{lastMessageId}}';
    }
  }

  function retainedChatRange(includeMessageId = null) {
    const limit = getVariableRetentionLimit();
    return limit ? resolveRetainedChatRange(limit, includeMessageId) : '0-{{lastMessageId}}';
  }

  async function listAssistantMessages(options = {}) {
    const retainedOnly = options?.retainedOnly !== false;
    const limit = retainedOnly ? getVariableRetentionLimit() : null;
    const range = limit ? resolveRetainedChatRange(limit) : '0-{{lastMessageId}}';
    const messages = await readChatMessages(range);
    return messages.filter(message => message?.role === 'assistant' && Number.isInteger(Number(message.message_id)));
  }

  function tavernEvents() {
    for (const owner of owners()) {
      try {
        if (owner?.tavern_events && typeof owner.tavern_events === 'object') return owner.tavern_events;
      } catch {
        // Try the next same-origin owner.
      }
    }
    // When injected into the main page, only SillyTavern's native event table exists.
    for (const owner of owners()) {
      try {
        const types = owner?.SillyTavern?.getContext?.()?.eventTypes;
        if (types && typeof types === 'object') return types;
      } catch {
        // Try the next same-origin owner.
      }
    }
    return null;
  }

  function bindEvent(name, handler) {
    if (!name || typeof handler !== 'function') return null;
    // Side requests (hostApi.generateRaw), quiet prompts and dry runs re-emit generation lifecycle events.
    // Drop them here so every module sees the same definition of a native turn.
    const events = tavernEvents();
    if (events && (name === events.GENERATION_STARTED || name === events.GENERATION_AFTER_COMMANDS ||
      name === events.GENERATION_ENDED || name === events.GENERATION_STOPPED)) {
      const inner = handler;
      handler = (...args) => {
        if (isSideGeneration(...args)) return undefined;
        return inner(...args);
      };
    }
    // Bind SillyTavern's own eventSource first; a page-level window.eventOn may be a
    // third-party shim that never receives host events.
    for (const owner of owners()) {
      try {
        const source = owner?.SillyTavern?.getContext?.()?.eventSource;
        if (typeof source?.on === 'function') {
          source.on(name, handler);
          return { stop() { try { (source.removeListener || source.off)?.call(source, name, handler); } catch {} } };
        }
      } catch {
        // Try the next owner.
      }
    }
    for (const owner of owners()) {
      try {
        if (typeof owner?.eventOn === 'function') {
          const handle = owner.eventOn(name, handler);
          if (handle && typeof handle.stop === 'function') return handle;
          return { stop() {} };
        }
      } catch {
        // Try the next same-origin owner.
      }
    }
    return null;
  }

  function flushDirtyChat() {
    if (disposed || nativeGenerating || !dirtyDuringGeneration || !chatListeners.size) return;
    dirtyDuringGeneration = false;
    if (chatObserverTimer !== null) return;
    chatObserverTimer = setTimeout(() => {
      chatObserverTimer = null;
      const batch = pendingChatRecords.splice(0);
      if (disposed || nativeGenerating || !chatListeners.size) return;
      const payload = batch.length
        ? batch
        : [{ type: 'childList', target: getHost()?.document?.querySelector?.('#chat') || null, addedNodes: [], removedNodes: [] }];
      for (const listener of Array.from(chatListeners)) {
        try { listener(payload); } catch { /* Listener isolation */ }
      }
    }, 150);
  }

  function ensureGenerationTracking() {
    if (disposed || generationSubscriptions.length) return generationSubscriptions.length > 0;
    const events = tavernEvents();
    if (!events) return false;
    const track = (eventName, handler) => {
      if (!eventName) return;
      const sub = bindEvent(eventName, handler);
      if (sub) generationSubscriptions.push(sub);
    };
    track(events.GENERATION_STARTED, () => {
      nativeGenerating = true;
    });
    for (const endEvent of new Set([events.GENERATION_ENDED, events.GENERATION_STOPPED].filter(Boolean))) {
      track(endEvent, () => {
        nativeGenerating = false;
        flushDirtyChat();
      });
    }
    track(events.CHAT_CHANGED, () => {
      nativeGenerating = false;
      dirtyDuringGeneration = false;
    });
    return generationSubscriptions.length > 0;
  }

  function isGenerating() {
    return Boolean(nativeGenerating);
  }

  function disconnectChatObserver() {
    if (chatObserverTimer !== null) clearTimeout(chatObserverTimer);
    chatObserverTimer = null;
    pendingChatRecords = [];
    dirtyDuringGeneration = false;
    chatObserver?.disconnect();
    chatObserver = null;
    chatObserverDoc = null;
  }

  function ensureChatObserver() {
    if (disposed || !chatListeners.size) return false;
    ensureGenerationTracking();
    const doc = getHost()?.document;
    const chat = doc?.querySelector?.('#chat');
    const Observer = doc?.defaultView?.MutationObserver || window.MutationObserver;
    if (!chat || typeof Observer !== 'function') return false;
    if (chatObserver && chatObserverDoc === doc) return true;
    disconnectChatObserver();
    chatObserverDoc = doc;
    chatObserver = new Observer(records => {
      if (disposed || !chatListeners.size) return;
      if (nativeGenerating) {
        dirtyDuringGeneration = true;
        return;
      }
      const relevant = records.some(item => {
        if (item.type === 'attributes') return true;
        const target = item.target;
        if (target?.closest?.('.mes_text,.custom-mes_text,.crypt-lord-after-native-stack,.crypt-lord-before-native-stack,.crypt-lord-judgment-mount')) {
          return false;
        }
        return [...(item.addedNodes || []), ...(item.removedNodes || [])].some(node => node.nodeType === 1 &&
          !node.matches?.('[class^="crypt-lord-"]') &&
          (node.matches?.('.mes,.mes_text,.custom-mes_text') || node.querySelector?.('.mes,.mes_text,.custom-mes_text')));
      });
      if (!relevant) return;
      for (const item of records) {
        if (pendingChatRecords.length >= MAX_PENDING_CHAT_RECORDS) break;
        pendingChatRecords.push(item);
      }
      if (chatObserverTimer !== null) return;
      chatObserverTimer = setTimeout(() => {
        chatObserverTimer = null;
        const batch = pendingChatRecords.splice(0);
        if (disposed || nativeGenerating || !batch.length) return;
        for (const listener of Array.from(chatListeners)) {
          try { listener(batch); } catch { /* Listener isolation */ }
        }
      }, 150);
    });
    chatObserver.observe(chat, { childList: true, subtree: true, attributes: true,
      attributeFilter: ['mesid', 'is_user', 'is_system', 'is_hidden'] });
    return true;
  }

  function observeChat(listener) {
    if (disposed || typeof listener !== 'function') return { stop() {} };
    chatListeners.add(listener);
    ensureChatObserver();
    return {
      stop() {
        chatListeners.delete(listener);
        if (!chatListeners.size) disconnectChatObserver();
      },
    };
  }

  function isSideGeneration(type, options, dryRun) {
    if (modules[HOST_API_KEY]?.sideRequestActive?.()) return true;
    if (dryRun === true) return true;
    const info = type && typeof type === 'object' ? type : options;
    const kind = String((typeof type === 'string' ? type : info?.type) || '').toLowerCase();
    if (['quiet', 'quiet_prompt', 'dryrun'].includes(kind)) return true;
    return [info, info?.options, info?.params].some(item => item && (item.dryRun || item.dry_run || item.quiet_prompt));
  }

  const api = Object.freeze({
    status() {
      const host = getHost();
      return Object.freeze({
        key: KEY,
        ready: !disposed && !!host?.document,
        mounted: stacks.size > 0 || topStacks.size > 0,
        stacks: stacks.size,
        topStacks: topStacks.size,
        hostUrl: host?.document?.URL || '',
      });
    },
    resolveHost,
    getHost,
    getDisplayedMessageElement,
    getMessageTextElement,
    createElement,
    mount,
    mountTop,
    unmount,
    unmountTop,
    clearMessage,
    clearAll,
    readChatMessages,
    getChatArray,
    retainedChatRange,
    listAssistantMessages,
    tavernEvents,
    bindEvent,
    observeChat,
    isSideGeneration,
    isGenerating,
    dispose() {
      if (disposed) return true;
      disposed = true;
      nativeGenerating = false;
      dirtyDuringGeneration = false;
      generationSubscriptions.splice(0).forEach(sub => { try { sub?.stop?.(); } catch {} });
      chatListeners.clear();
      disconnectChatObserver();
      inFlightReads.clear();
      clearAll();
      cachedHost = null;
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
      return true;
    },
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  resolveHost();
  ensureGenerationTracking();
})();
