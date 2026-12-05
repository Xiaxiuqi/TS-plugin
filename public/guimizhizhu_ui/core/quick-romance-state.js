(() => {
  "use strict";
  // 快速色色：多轮 NSFW 快窗。四维数值只存在会话内存，不写任何楼层变量。
  const KEY = "cryptLord.quickRomanceState";
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }
  const P = modules["cryptLord.quickRomancePresets"];
  if (!P) throw new Error(`[${KEY}] 快速色色预设尚未加载`);
  const BOOK = "2历史孔隙";
  const { MAX_DELTA, CLIMAX_TRIGGER, CLIMAX_RESET, POST_CLIMAX_CLEAR } = P.limits;
  const EXPORT_SHELL = "[系统指令]:前端已完成一轮NSFW剧情生成。下列【色色剧情记录】为前端已生成的正文素材。\n请据此演绎完整场景，可选取关键片段后，进行润色、衔接与扩写，字数1000字左右。但勿照搬成流水账堆砌；本轮严禁进行检定。\n\n【色色剧情记录】\n";
  let disposed = false;
  const escape = tag => String(tag || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function normalizeFoldTags(list) {
    const out = [];
    for (const raw of Array.isArray(list) ? list : []) {
      const tag = String(raw || "").trim().replace(/^<\//, "").replace(/^</, "").replace(/>$/, "").replace(/\//g, "").trim();
      if (tag && tag !== "色色状态" && !out.includes(tag)) out.push(tag);
    }
    return out;
  }
  const clampJourney = value => {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.max(1, Math.min(500, n)) : 100;
  };
  function defaults() {
    return { armor: P.defaultArmor, style: P.defaultStyle, foldTags: normalizeFoldTags(P.defaultFoldTags), journeyCount: 100 };
  }

  // ---------- 数值引擎（与原版一致） ----------
  function skillIndex(value) {
    const s = Number(value) || 0;
    return s <= 29 ? 0 : s <= 59 ? 1 : s <= 79 ? 2 : 3;
  }
  function affectionTier(value) {
    const a = Number(value) || 0;
    if (a >= 130) return "主动索取";
    if (a >= 80) return "情热迎合";
    if (a >= 30) return "羞赧允准";
    if (a >= -9) return "被动应付";
    if (a >= -29) return "僵硬承受";
    if (a >= -69) return "抗拒配合";
    return "被迫忍耐";
  }
  function attitudeLabel(affection, skill) {
    const tier = affectionTier(affection);
    const table = (Number(affection) || 0) >= 30 ? P.attitudeHigh : P.attitudeLow;
    return table[tier]?.[skillIndex(skill)] || tier;
  }
  function pleasureLabel(value, postClimax) {
    const v = Number(value) || 0;
    if (v <= 29) return "尚未动情";
    if (v <= 59) return postClimax ? "余韵" : "动情";
    if (v <= 89) return "快感高涨";
    if (v <= 100) return "临近高潮";
    return "高潮中";
  }
  function opennessRow(value) {
    const v = Math.max(0, Math.min(100, Number(value) || 0));
    return P.opennessRows.find(row => v >= row.min && v <= row.max) || P.opennessRows[0];
  }
  function opennessDetailLines(value) {
    const row = opennessRow(value), override = P.playOverrides[row.label] || {};
    return P.playbook.map(group => `${group.id} ${group.name}：${group.plays
      .map(play => `${play}${P.symbol[override[play] || row.s[group.id]]}`).join("、")}`);
  }
  function applyLimiter(session, name, attrs) {
    if (!name) return session;
    const isNew = !session[name];
    const current = session[name] || { 好感度: 0, 熟练度: 0, 快感度: 0, 性开放度: 0, postClimax: false };
    const next = { ...current };
    for (const attr of P.attrSchema) {
      let value = attrs[attr.key];
      if (value == null || Number.isNaN(value)) continue;
      if (!isNew) value = Math.max(current[attr.key] - MAX_DELTA, Math.min(current[attr.key] + MAX_DELTA, value));
      next[attr.key] = Math.max(attr.min, Math.min(attr.max, value));
    }
    // 高潮回落：≥150 立即重置为 30（不受 ±10 限制）并进入余韵；余韵中再升到 90 解除。
    if (next.快感度 >= CLIMAX_TRIGGER) Object.assign(next, { 快感度: CLIMAX_RESET, postClimax: true });
    else next.postClimax = Boolean(current.postClimax) && next.快感度 < POST_CLIMAX_CLEAR;
    return { ...session, [name]: next };
  }

  // ---------- 解析 ----------
  function stripStatus(text, foldTags) {
    let out = String(text || "").replace(/<色色状态>[\s\S]*?<\/色色状态>/gi, "");
    for (const tag of foldTags) out = out.replace(new RegExp(`<${escape(tag)}>[\\s\\S]*?<\\/${escape(tag)}>`, "gi"), "");
    return out.trim();
  }
  function parseReply(raw, foldTags = P.defaultFoldTags) {
    const text = String(raw || ""), tags = normalizeFoldTags(foldTags);
    const match = text.match(/<色色状态>([\s\S]*?)<\/色色状态>/i);
    const foldBlocks = [];
    for (const tag of tags)
      for (const found of text.matchAll(new RegExp(`<${escape(tag)}>[\\s\\S]*?<\\/${escape(tag)}>`, "gi")))
        foldBlocks.push({ tag, xml: found[0] });
    const chars = [];
    for (const found of (match?.[1] || "").matchAll(/<角色名\s*=\s*"([^"]+)"\s*>([\s\S]*?)<\/角色>/gi)) {
      const name = found[1].trim(), attrs = {};
      for (const attr of P.attrSchema) {
        const value = found[2].match(new RegExp(`<${attr.key}\\s*>\\s*(-?\\d+)\\s*</${attr.key}>`, "i"));
        if (value) attrs[attr.key] = parseInt(value[1], 10);
      }
      if (name) chars.push({ name, attrs });
    }
    return { body: stripStatus(text, tags), statusXml: match ? match[0] : "", foldBlocks, chars };
  }

  // ---------- 提示词 ----------
  function verifiedBlock(session) {
    let xml = "<色色状态>\n";
    for (const [name, s] of Object.entries(session))
      xml += `  <角色名="${name}">\n    <好感度>${s.好感度}</好感度>\n    <熟练度>${s.熟练度}</熟练度>\n    <快感度>${s.快感度}</快感度>\n    <性开放度>${s.性开放度}</性开放度>\n  </角色>\n`;
    xml += "</色色状态>";
    return `【前端核定·本场角色状态】\n（以此为唯一进度；禁止沿用对话里出现过的旧数字或你未核对的记忆）\n${xml}\n尚无条目 = 本场未入场；入场当轮须在回复的 <色色状态> 中完整输出该角色。`;
  }
  function buildOrdered({ memory = "", latestStory = "", config = defaults(), turns = [], session = {} }) {
    const ordered = ["world_info_before", "world_info_after",
      { role: "system", content: memory || "[记忆]（当前无大总结/小总结可读）" }];
    if (latestStory) ordered.push({ role: "system", content: `<最新剧情>\n${latestStory}\n</最新剧情>` });
    ordered.push("persona_description");
    const armorStyle = [config.armor, config.style].filter(part => String(part || "").trim()).join("\n\n");
    if (armorStyle) ordered.push({ role: "system", content: armorStyle });
    ordered.push({ role: "system", content: P.systemPrompt });
    const merged = turns.map(turn => String(turn.body || "").trim()).filter(Boolean).join("\n\n");
    if (merged) ordered.push({ role: "system", content: `<色色剧情>\n${merged}\n</色色剧情>` },
      { role: "system", content: P.antiRepeat });
    ordered.push({ role: "system", content: verifiedBlock(session) }, "user_input");
    return ordered;
  }
  function exportReport(turns, foldTags = P.defaultFoldTags) {
    const parts = turns.map(turn => stripStatus(turn.body || turn.raw || "", normalizeFoldTags(foldTags))).filter(Boolean);
    if (!parts.length) throw Error("还没有可导出的正文");
    return EXPORT_SHELL + parts.join("\n\n");
  }

  // ---------- 宿主读写 ----------
  const hostApi = () => contract.waitGlobalInitialized("cryptLord.hostApi", { timeoutMs: 10000 });
  async function readEntries(host) {
    try { return await host.getWorldbook(BOOK); }
    catch (error) {
      if (/未能找到世界书|世界书.*(?:不存在|未找到)|(?:worldbook|lorebook).*?not found/i.test(String(error?.message || error))) return [];
      throw error;
    }
  }
  async function loadConfig() {
    const host = await hostApi(), base = defaults();
    const matches = (await readEntries(host) || []).filter(row => row.name === P.configEntry || row.comment === P.configEntry);
    if (matches.length > 1) throw Error(`${P.configEntry} 条目重复`);
    if (!matches[0]?.content) return { ...base, stored: false };
    let parsed;
    try { parsed = JSON.parse(matches[0].content); } catch { throw Error(`${P.configEntry} 不是有效 JSON`); }
    return {
      armor: typeof parsed.破甲 === "string" ? parsed.破甲 : base.armor,
      style: typeof parsed.文风 === "string" ? parsed.文风 : base.style,
      foldTags: Array.isArray(parsed.折叠标签) ? normalizeFoldTags(parsed.折叠标签) : base.foldTags,
      journeyCount: clampJourney(parsed.近期小总结条数 ?? base.journeyCount), stored: true,
    };
  }
  async function saveConfig(config) {
    const host = await hostApi();
    if (typeof host.updateWorldbookWith !== "function") throw Error("当前宿主不支持世界书编辑");
    const content = JSON.stringify({ 破甲: String(config.armor ?? ""), 文风: String(config.style ?? ""),
      折叠标签: normalizeFoldTags(config.foldTags), 近期小总结条数: clampJourney(config.journeyCount) }, null, 2);
    await host.updateWorldbookWith(BOOK, entries => {
      const next = entries.slice();
      const matches = entries.filter(row => row.name === P.configEntry || row.comment === P.configEntry);
      if (matches.length > 1) throw Error(`${P.configEntry} 条目重复`);
      if (matches[0]) next[next.indexOf(matches[0])] = { ...matches[0], content };
      else next.push({ name: P.configEntry, comment: P.configEntry, content, enabled: false,
        strategy: { type: "selective", keys: [P.configEntry] },
        position: { type: "at_depth", role: "system", depth: 0, order: 9000 } });
      return next;
    }, { render: "debounced" });
    return loadConfig();
  }
  async function latestStory() {
    const host = await hostApi(), normalizer = modules["cryptLord.responseNormalizer"];
    const rows = await host.getChatMessages("0-{{lastMessageId}}");
    const floor = (Array.isArray(rows) ? rows : []).filter(row => row.role === "assistant" && !row.is_hidden)
      .sort((a, b) => a.message_id - b.message_id).at(-1);
    if (!floor?.message) return "";
    const text = normalizer?.normalize ? normalizer.normalize(floor.message).message : floor.message;
    return String(text || "").trim().slice(-20000);
  }
  async function coreMemory(host) {
    const bound = await host.getCharWorldbookNames?.("current");
    for (const book of [bound?.primary, ...(bound?.additional || []), BOOK].filter(Boolean)) {
      let entries;
      try { entries = await host.getWorldbook(book); } catch { continue; }
      const entry = (entries || []).find(row => /^本周目核心记忆(?:\(\d+\))?$/.test(String(row?.name || row?.comment || "").trim()));
      if (entry?.content?.trim()) return entry.content.trim();
    }
    return "";
  }
  async function assembleMemory(journeyCount = 100) {
    const parts = [];
    try {
      const host = await hostApi();
      const core = await coreMemory(host);
      if (core) parts.push(`<<User>经历的历史事件>\n${core}\n</<User>经历的历史事件>`);
      const reader = await contract.waitGlobalInitialized("cryptLord.journeyReader", { timeoutMs: 10000 });
      const loaded = await reader.load(null);
      const book = [...(loaded.books || [])].reverse().find(item => item.records?.length);
      const records = book?.records || loaded.native?.records || [];
      const recent = records.slice(-clampJourney(journeyCount)).map(row => row.text).filter(Boolean);
      if (recent.length) parts.push(`<<User>经历的近期事件>\n${recent.join("\n")}\n</<User>经历的近期事件>`);
    } catch (error) {
      console.warn("[快速色色] 组装总结失败", error);
    }
    return parts.join("\n\n") || "[记忆]（当前无大总结/小总结可读）";
  }
  async function request(ordered, userText) {
    const settlement = await contract.waitGlobalInitialized("cryptLord.variableSettlementApi", { timeoutMs: 10000 });
    const settings = await settlement.readSettings();
    const config = { should_stream: false, should_silence: true, max_chat_history: 0, user_input: userText, ordered_prompts: ordered };
    if (settings.useCustomApi) {
      if (!settings.apiUrl || !settings.model) throw Error("系统副 API 尚未填写 URL 或模型名");
      config.custom_api = { apiurl: settings.apiUrl, key: settings.apiKey, model: settings.model, source: "openai" };
    }
    const host = await hostApi();
    const response = await host.generateRaw(config);
    const text = typeof response === "string" ? response : response?.content || "";
    if (!String(text).trim()) throw Error("模型没有返回内容，请重试");
    return text;
  }
  async function runTurn({ userText, turns = [], session = {}, config = defaults() }) {
    if (disposed) throw Error("快速色色已释放");
    const text = String(userText || "").trim();
    if (!text) throw Error("请输入内容");
    const [memory, story] = await Promise.all([assembleMemory(config.journeyCount), latestStory().catch(() => "")]);
    const raw = await request(buildOrdered({ memory, latestStory: story, config, turns, session }), text);
    const parsed = parseReply(raw, config.foldTags);
    let next = session;
    for (const item of parsed.chars) next = applyLimiter(next, item.name, item.attrs);
    return { raw, parsed, session: next, turn: { user: text, body: parsed.body, raw } };
  }

  const api = Object.freeze({
    status: () => Object.freeze({ key: KEY, ready: !disposed }),
    defaults, normalizeFoldTags, skillIndex, affectionTier, attitudeLabel, pleasureLabel,
    opennessRow, opennessDetailLines, applyLimiter, stripStatus, parseReply, verifiedBlock,
    buildOrdered, exportReport, loadConfig, saveConfig, latestStory, assembleMemory, request, runTurn,
    dispose() {
      disposed = true;
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
    },
  });
  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
})();
