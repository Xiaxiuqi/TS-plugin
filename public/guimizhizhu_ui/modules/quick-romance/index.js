(() => {
  "use strict";
  const KEY = "cryptLord.quickRomanceUi";
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }
  const service = modules["cryptLord.quickRomanceState"];
  const afterNative = modules["cryptLord.afterNativeHost"];
  if (!contract || !service || !afterNative) throw new Error("快速色色依赖尚未加载");
  const state = {
    panel: null, cards: null, chat: null, input: null, status: null, body: null, configBox: null,
    session: {}, turns: [], config: null, busy: false, token: 0, disposed: false,
    subscriptions: [], keyListener: null, returnFocus: null, showConfig: false,
  };
  const doc = () => afterNative.getHost()?.document || document;
  const win = () => doc().defaultView || window;
  const el = (tag, className = "", text) => {
    const node = doc().createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, fn, title) => {
    const node = el("button", "", text);
    node.type = "button";
    if (title) { node.title = title; node.setAttribute("aria-label", title); }
    node.addEventListener("click", fn);
    return node;
  };
  const isOpen = () => state.panel?.dataset.open === "true";
  function status(text, error = false) {
    if (!state.status) return;
    state.status.textContent = text || "";
    state.status.dataset.error = String(error);
  }
  function resetSession() {
    state.token++;
    state.session = {};
    state.turns = [];
    state.busy = false;
    state.panel?.removeAttribute("aria-busy");
    if (state.chat) state.chat.replaceChildren();
    if (state.cards) state.cards.replaceChildren();
    if (state.input) state.input.value = "";
  }
  function close(clear = true) {
    if (!state.panel) return;
    state.panel.dataset.open = "false";
    state.showConfig = false;
    if (clear) resetSession();
    if (state.returnFocus?.isConnected) state.returnFocus.focus?.();
  }
  function details(summary, text) {
    const node = el("details");
    node.append(el("summary", "", summary), el("pre", "", text));
    return node;
  }
  function bubble(role, body, statusXml = "", folds = []) {
    const node = el("article", `crypt-lord-quick-romance__bubble is-${role}`);
    node.append(el("small", "", role === "user" ? "你" : role === "preview" ? "最新正文（仅参考）" : "演绎"),
      el("p", "", body));
    if (statusXml) node.append(details(`本轮角色状态（${(statusXml.match(/<角色名\s*=/gi) || []).length}人）`, statusXml));
    for (const fold of folds) if (fold?.xml) node.append(details(fold.tag || "折叠内容", fold.xml));
    state.chat.append(node);
    if (role !== "preview") state.chat.scrollTop = state.chat.scrollHeight;
    return node;
  }
  function renderCards() {
    state.cards.replaceChildren();
    for (const [name, s] of Object.entries(state.session)) {
      const card = el("div", "crypt-lord-quick-romance__card");
      card.append(el("strong", "", name),
        el("div", "crypt-lord-quick-romance__attrs", `好 ${s.好感度} · 熟 ${s.熟练度} · 快 ${s.快感度} · 放 ${s.性开放度}`),
        el("div", "crypt-lord-quick-romance__tags", [service.attitudeLabel(s.好感度, s.熟练度),
          service.pleasureLabel(s.快感度, s.postClimax), service.opennessRow(s.性开放度).label].join(" · ")),
        details("玩法接受度", service.opennessDetailLines(s.性开放度).join("\n")));
      state.cards.append(card);
    }
  }
  function renderControls() {
    for (const node of state.panel.querySelectorAll("[data-busy-lock]")) node.disabled = state.busy;
    const send = state.panel.querySelector("[data-role='send']");
    if (send) send.textContent = state.busy ? "生成中…" : "发送";
    state.body.hidden = state.showConfig;
    state.configBox.hidden = !state.showConfig;
    if (state.busy) state.panel.setAttribute("aria-busy", "true");
    else state.panel.removeAttribute("aria-busy");
  }
  function field(label, control) {
    const node = el("label", "crypt-lord-quick-romance__field");
    node.append(el("span", "", label), control);
    return node;
  }
  function renderConfig() {
    const config = state.config || service.defaults();
    const armor = el("textarea"), style = el("textarea"), folds = el("textarea"), journey = el("input");
    armor.rows = 6; style.rows = 8; folds.rows = 3;
    armor.value = config.armor; style.value = config.style; folds.value = config.foldTags.join("\n");
    Object.assign(journey, { type: "number", min: "1", max: "500", step: "1", value: String(config.journeyCount) });
    const actions = el("div", "crypt-lord-quick-romance__actions");
    actions.append(
      button("保存配置", async () => {
        try {
          status("正在保存配置…");
          state.config = await service.saveConfig({ armor: armor.value, style: style.value,
            foldTags: folds.value.split(/\r?\n/), journeyCount: journey.value });
          state.showConfig = false; renderControls(); status("配置已保存到世界书「2历史孔隙」");
        } catch (error) { status(`保存失败：${error?.message || error}`, true); }
      }),
      button("恢复内置默认", () => {
        const base = service.defaults();
        armor.value = base.armor; style.value = base.style; folds.value = base.foldTags.join("\n");
        journey.value = String(base.journeyCount);
      }),
      button("返回", () => { state.showConfig = false; renderControls(); }));
    state.configBox.replaceChildren(
      field("破甲（原样插在固定提示词之前）", armor),
      field("文风（原样插在固定提示词之前）", style),
      field("折叠标签（每行一个，不含尖括号；色色状态已内置）", folds),
      field("近期小总结条数", journey),
      el("p", "crypt-lord-quick-romance__muted", "模型调用沿用系统副 API 设置。"),
      actions);
  }
  async function send() {
    if (state.busy) return;
    const text = state.input.value.trim();
    if (!text) { status("请输入内容", true); return; }
    const token = ++state.token;
    state.busy = true; renderControls();
    state.input.value = "";
    bubble("user", text);
    status("生成中…");
    try {
      if (!state.config) state.config = await service.loadConfig().catch(() => service.defaults());
      const result = await service.runTurn({ userText: text, turns: state.turns, session: state.session, config: state.config });
      if (token !== state.token || !isOpen()) return;
      state.session = result.session;
      state.turns = [...state.turns, result.turn];
      bubble("assistant", result.parsed.body || "（无正文）", result.parsed.statusXml, result.parsed.foldBlocks);
      renderCards();
      status("");
    } catch (error) {
      if (token !== state.token) return;
      bubble("assistant", `（调用失败，本轮未提交）${error?.message || error}`);
      status(`调用失败：${error?.message || error}`, true);
    } finally {
      if (token === state.token) { state.busy = false; renderControls(); }
    }
  }
  async function exportReport() {
    if (state.busy) return;
    try {
      const report = service.exportReport(state.turns, state.config?.foldTags);
      const input = await contract.waitGlobalInitialized("cryptLord.inputAdapter", { timeoutMs: 10000 });
      const native = doc().querySelector("#send_textarea");
      if (!native) throw Error("找不到原生输入框");
      if (native.value.trim() && !win().confirm("原生输入框已有草稿，是否替换为色色剧情记录？")) return;
      input.setInputText(report, "sillytavern-native");
      close(true);
    } catch (error) { status(error?.message || String(error), true); }
  }
  function cancel() {
    if (state.turns.length && !win().confirm("取消将清空本场快窗记录，继续？")) return;
    close(true);
  }
  function mount() {
    if (state.disposed || state.panel || !doc().body) return Boolean(state.panel);
    const panel = el("section", "crypt-lord-quick-romance");
    panel.dataset.open = "false";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "快速色色");
    panel.tabIndex = -1;
    const header = el("header");
    header.append(el("strong", "", "快速色色"),
      button("⚙", () => { state.showConfig = !state.showConfig; renderConfig(); renderControls(); }, "配置"),
      button("×", () => close(false), "关闭（保留本场）"));
    const body = el("main", "crypt-lord-quick-romance__body");
    const cards = el("div", "crypt-lord-quick-romance__cards");
    const chat = el("div", "crypt-lord-quick-romance__chat");
    const input = el("textarea");
    input.rows = 2;
    input.placeholder = "输入你的行动/台词…（Ctrl+Enter 发送）";
    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void send(); }
    });
    const actions = el("div", "crypt-lord-quick-romance__actions");
    const sendButton = button("发送", () => void send());
    sendButton.dataset.role = "send";
    const exportButton = button("结束并写入输入框", () => void exportReport());
    const cancelButton = button("取消", cancel);
    for (const node of [sendButton, exportButton, cancelButton]) node.dataset.busyLock = "true";
    actions.append(sendButton, exportButton, cancelButton);
    body.append(cards, chat, input, actions);
    const configBox = el("div", "crypt-lord-quick-romance__config");
    configBox.hidden = true;
    const footer = el("footer", "crypt-lord-quick-romance__status");
    footer.setAttribute("role", "status");
    panel.append(header, body, configBox, footer);
    doc().body.append(panel);
    Object.assign(state, { panel, body, cards, chat, input, configBox, status: footer });
    let drag = null;
    header.addEventListener("pointerdown", event => {
      if (event.button !== 0 || event.target.closest("button")) return;
      const rect = panel.getBoundingClientRect();
      drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
      header.setPointerCapture?.(event.pointerId);
    });
    header.addEventListener("pointermove", event => {
      if (!drag) return;
      panel.style.left = `${Math.max(8, Math.min(win().innerWidth - panel.offsetWidth - 8, drag.left + event.clientX - drag.x))}px`;
      panel.style.top = `${Math.max(8, Math.min(win().innerHeight - panel.offsetHeight - 8, drag.top + event.clientY - drag.y))}px`;
      panel.style.transform = "none";
    });
    header.addEventListener("pointerup", () => { drag = null; });
    header.addEventListener("pointercancel", () => { drag = null; });
    const events = afterNative.tavernEvents();
    if (events?.CHAT_CHANGED) state.subscriptions.push(afterNative.bindEvent(events.CHAT_CHANGED, () => close(true)));
    state.keyListener = event => {
      if (isOpen() && event.key === "Escape") { event.preventDefault(); close(false); }
    };
    doc().addEventListener("keydown", state.keyListener);
    return true;
  }
  async function open() {
    if (!mount()) return false;
    if (isOpen()) return true;
    state.returnFocus = doc().activeElement;
    state.panel.dataset.open = "true";
    state.panel.style.left = ""; state.panel.style.top = ""; state.panel.style.transform = "";
    state.showConfig = false;
    renderControls();
    renderCards();
    state.input.focus();
    const token = state.token;
    status("正在读取配置与最新正文…");
    const [config, story] = await Promise.allSettled([service.loadConfig(), service.latestStory()]);
    if (token !== state.token || !isOpen()) return true;
    state.config = config.status === "fulfilled" ? config.value : service.defaults();
    state.chat.querySelector(".is-preview")?.remove();
    const preview = story.status === "fulfilled" && story.value ? bubble("preview", story.value) : null;
    if (preview) { state.chat.prepend(preview); state.chat.scrollTop = 0; }
    status(config.status === "rejected" ? `配置读取失败，已用内置默认：${config.reason?.message || config.reason}`
      : preview ? "上方为最新正文（仅参考，不会重复发送或导出），输入你的行动继续。" : "输入你的行动后点发送开始。",
    config.status === "rejected");
    return true;
  }
  const api = Object.freeze({
    status: () => ({ ready: Boolean(state.panel), open: isOpen(), turns: state.turns.length, busy: state.busy }),
    mount, open, close,
    dispose() {
      state.disposed = true;
      close(true);
      state.subscriptions.forEach(item => item?.stop());
      if (state.keyListener) doc().removeEventListener("keydown", state.keyListener);
      state.panel?.remove();
      contract.releaseGlobal(KEY, api);
      if (modules[KEY] === api) delete modules[KEY];
    },
  });
  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  mount();
})();
