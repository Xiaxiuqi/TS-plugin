(() => {
  'use strict';

  const KEY = 'cryptLord.storyStyleUi';
  const HOST_KEY = 'cryptLord.afterNativeHost';
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }

  const SVG = path =>
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

  const ICONS = Object.freeze({
    star: SVG('<path d="M12 2.5L14.2 9.8L21.5 12L14.2 14.2L12 21.5L9.8 14.2L2.5 12L9.8 9.8Z"/><circle cx="12" cy="12" r="2"/>'),
    door: SVG('<path d="M6 20V7a6 6 0 0 1 12 0v13M4 20h16M12 10.5v2"/><circle cx="12" cy="8.5" r="1.3"/>'),
    clock: SVG('<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2M8.5 3.5L6.5 5.5M15.5 3.5l2 2"/>'),
    thorn: SVG('<path d="M12 3v18M6.5 8.5h11M8.5 13.5l7-3M8.5 15.5l7-3"/><circle cx="12" cy="6" r="1.5"/>'),
    eye: SVG('<path d="M2.5 12s3.8-5.5 9.5-5.5S21.5 12 21.5 12s-3.8 5.5-9.5 5.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/><path d="M12 8v1.5M12 14.5V16"/>'),
    storm: SVG('<path d="M13 3L6.5 13h5l-1 8L17.5 11h-5Z"/>'),
    sun: SVG('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5"/>'),
    tower: SVG('<path d="M8 20h8M9 20l1-11h4l1 11M8.5 9h7l-1-4h-5l-1 4ZM12 5V2.5"/>'),
    sword: SVG('<path d="M12 3v14M8.5 14h7M10.5 20h3M12 17v3"/>'),
    moon: SVG('<path d="M17.5 14.8A6.8 6.8 0 0 1 9.2 6.5a6.8 6.8 0 1 0 8.3 8.3Z"/><circle cx="16.5" cy="7.5" r="0.8" fill="currentColor"/><circle cx="19" cy="10.2" r="0.6" fill="currentColor"/>'),
    death: SVG('<path d="M12 3.5c3.5 0 6 2.6 6 5.8 0 2.1-1.2 3.8-2.5 4.7V17h-7v-3C7.2 13.1 6 11.4 6 9.3c0-3.2 2.5-5.8 6-5.8Z"/><path d="M9.5 17v3M12 17v3M14.5 17v3"/>'),
    flame: SVG('<path d="M12 3l6.5 12H5.5L12 3Z"/><path d="M12 9l2.5 4.5h-5L12 9ZM12 15v5.5"/>'),
    mirror: SVG('<polygon points="12,3 19,7.5 19,16.5 12,21 5,16.5 5,7.5"/><path d="M12 3L9.5 12l5 2-2.5 7M5 7.5l14 9"/>'),
    gear: SVG('<circle cx="12" cy="12" r="2.8"/><circle cx="12" cy="12" r="6.4"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/>'),
    scroll: SVG('<path d="M6 5h10a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M8 9.5h8M8 13h8M8 16.5h5"/>'),
    infinity: SVG('<path d="M12 12C10 9.2 8 8 6 8a4 4 0 1 0 0 8c2 0 4-1.2 6-4C14 9.2 16 8 18 8a4 4 0 1 1 0 8c-2 0-4-1.2-6-4Z"/>'),
    chalice: SVG('<path d="M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M12 13v7M8.5 20h7"/>'),
    grain: SVG('<path d="M12 20V5M12 15c-2.5 0-4.5-1.5-4.5-3.5 2 0 4.5 1.2 4.5 3.5ZM12 11.5c2.5 0 4.5-1.5 4.5-3.5-2 0-4.5 1.2-4.5 3.5ZM12 8c-2 0-3.5-1.2-3.5-2.8 1.5 0 3.5 1 3.5 2.8Z"/>'),
    scale: SVG('<path d="M12 3.5v16.5M7.5 20h9M5 7.5h14M7 7.5L4.5 13h5L7 7.5ZM17 7.5L14.5 13h5L17 7.5Z"/>'),
    crown: SVG('<path d="M4 17l1.5-9 4.5 4 2-6 2 6 4.5-4L20 17H4ZM5 20h14"/>'),
    chain: SVG('<path d="M9.5 14.5l-2 2a3 3 0 0 1-4.2-4.2l2.5-2.5a3 3 0 0 1 4.2 0M14.5 9.5l2-2a3 3 0 0 1 4.2 4.2l-2.5 2.5a3 3 0 0 1-4.2 0M9 15l6-6"/>'),
    abyss: SVG('<path d="M12 3L4 19h16L12 3Z"/><circle cx="12" cy="13.5" r="2.2"/><path d="M9.5 9l5 9M14.5 9l-5 9"/>'),
    ring: SVG('<circle cx="12" cy="12" r="7.2"/><circle cx="12" cy="12" r="3.4"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3"/>'),
    dream: SVG('<path d="M17.5 15a6.5 6.5 0 0 1-8.5-8.5A6.8 6.8 0 1 0 17.5 15Z"/><path d="M6 19l12-12" stroke-dasharray="2 2"/>'),
    comet: SVG('<circle cx="16.5" cy="7.5" r="2.6"/><path d="M14.2 9.8L4.5 19.5M12 7.5L5.5 14M16.5 12L10 18.5"/>'),
    compass: SVG('<circle cx="12" cy="12" r="8"/><polygon points="14.8,9.2 13,13 9.2,14.8 11,11"/>'),
    totem: SVG('<path d="M12 3v18M8 7.5h8M7 12h10M9 16.5h6"/><circle cx="12" cy="7.5" r="1.2"/>'),
    key: SVG('<circle cx="7.5" cy="12" r="3.2"/><path d="M10.7 12H20.5M16.5 12v3M19.5 12v2"/>'),
    pulse: SVG('<path d="M3 12h4l2.5-5 4 10 2.5-5H21"/>'),
    contract: SVG('<path d="M6 4h9l3 3v13H6V4Z"/><path d="M9 10h6M9 13.5h6M9 17h3.5"/>'),
    vault: SVG('<rect x="5" y="4" width="14" height="16" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9v6M9 12h6"/>'),
    waxStar: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z"/></svg>',
    alertTriangle: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3L2.8 19.5h18.4L12 3Z"/><path d="M12 9.5v4.5M12 17h.01"/></svg>',
    astrolabe: '<svg class="cl-story-potion__astrolabe" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="60" cy="60" r="48" stroke-width="1"/><circle cx="60" cy="60" r="38" stroke-width="0.8" stroke-dasharray="2 3"/><path d="M60 8V112M8 60H112M23 23L97 97M97 23L23 97" stroke-width="0.7"/><polygon points="60,18 68,52 102,60 68,68 60,102 52,68 18,60 52,52" stroke-width="0.9"/></svg>',
    cosmos: '<svg class="cl-story-potion__cosmos" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="60" cy="60" r="46" stroke-width="0.9" stroke-dasharray="3 4"/><ellipse cx="60" cy="60" rx="52" ry="20" transform="rotate(-24 60 60)" stroke-width="0.9"/><ellipse cx="60" cy="60" rx="52" ry="20" transform="rotate(34 60 60)" stroke-width="0.7" stroke-dasharray="2 3"/><circle cx="60" cy="14" r="2" fill="currentColor"/><circle cx="104" cy="76" r="1.5" fill="currentColor"/></svg>',
  });

  // 传统 22 途径 + 《宿命之环》外神 10 途径低饱和色板与别名映射
  const PATHWAY_SPECS = Object.freeze([
    { group: 'earth', h: 266, s: 26, icon: ICONS.star, keys: ['占卜家', '愚者', '小丑', '魔术师', '无面人', '秘偶大师', '诡法师', '古代学者', '奇迹师', '诡秘侍者'] },
    { group: 'earth', h: 218, s: 28, icon: ICONS.door, keys: ['学徒', '门', '戏法大师', '占星人', '记录官', '旅行家', '秘法师', '漫游者', '旅法师', '星之匙'] },
    { group: 'earth', h: 196, s: 22, icon: ICONS.clock, keys: ['偷盗者', '错误', '诈骗师', '解密学者', '窃梦家', '寄生者', '欺瞒导师', '命运木马', '时之虫'] },
    { group: 'earth', h: 356, s: 26, icon: ICONS.thorn, keys: ['秘祈人', '倒吊人', '倾听者', '隐修士', '蔷薇主教', '牧羊人', '黑骑士', '三首圣堂', '堕落圣者', '暗天使'] },
    { group: 'earth', h: 162, s: 24, icon: ICONS.eye, keys: ['观众', '空想家', '读心者', '心理医生', '催眠师', '梦境行者', '操纵师', '织梦人', '洞察者', '作家'] },
    { group: 'earth', h: 205, s: 28, icon: ICONS.storm, keys: ['水手', '暴君', '暴怒之民', '航海家', '风眷者', '海洋歌者', '灾难主祭', '海王', '雷神'] },
    { group: 'earth', h: 38, s: 34, icon: ICONS.sun, keys: ['歌颂者', '太阳', '祈光人', '太阳神官', '公证人', '光之祭司', '无暗者', '正义导师', '逐光者', '纯白天使'] },
    { group: 'earth', h: 212, s: 20, icon: ICONS.tower, keys: ['阅读者', '白塔', '推理学员', '守知者', '秘术导师', '预言家', '洞察者', '智者', '全知之眼'] },
    { group: 'earth', h: 24, s: 24, icon: ICONS.sword, keys: ['战士', '黄昏巨人', '格斗家', '武器大师', '黎明骑士', '守护者', '猎魔者', '银骑士', '荣耀者', '神明之手'] },
    { group: 'earth', h: 226, s: 24, icon: ICONS.moon, keys: ['不眠者', '黑夜', '午夜诗人', '梦魇', '安魂师', '灵巫', '黑夜修女', '隐秘之仆', '厄难骑士'] },
    { group: 'earth', h: 175, s: 12, icon: ICONS.death, keys: ['收尸人', '死神', '掘墓人', '通灵者', '死灵导师', '看门人', '不死者', '摆渡人', '苍白皇帝'] },
    { group: 'earth', h: 12, s: 30, icon: ICONS.flame, keys: ['猎人', '红祭司', '挑衅者', '纵火家', '阴谋家', '收割者', '铁血骑士', '战争主教', '天气术士', '征服者'] },
    { group: 'earth', h: 325, s: 22, icon: ICONS.mirror, keys: ['刺客', '魔女', '教唆者', '女巫', '欢愉', '痛苦', '绝望', '不老', '灾难'] },
    { group: 'earth', h: 42, s: 26, icon: ICONS.gear, keys: ['通识者', '完美者', '考古学家', '鉴定师', '工匠', '星象师', '炼金术士', '秘法大师', '文明启迪者'] },
    { group: 'earth', h: 190, s: 24, icon: ICONS.scroll, keys: ['窥秘人', '隐者', '格斗学者', '巫师', '卷轴教授', '星象师', '神秘学家', '预言大师', '贤者', '知识皇帝'] },
    { group: 'earth', h: 210, s: 14, icon: ICONS.infinity, keys: ['怪物', '命运之轮', '机器', '幸运儿', '灾祸教士', '赢家', '厄运法师', '混乱行者', '水银之蛇'] },
    { group: 'earth', h: 344, s: 26, icon: ICONS.chalice, keys: ['药师', '月亮', '驯兽师', '吸血鬼', '魔药教授', '深红学者', '巫王', '创生者', '美神'] },
    { group: 'earth', h: 96, s: 22, icon: ICONS.grain, keys: ['耕种者', '大地母神', '医师', '丰收祭司', '德鲁伊', '古代炼金师', '荒芜之主', '荒芜使者'] },
    { group: 'earth', h: 232, s: 18, icon: ICONS.scale, keys: ['仲裁人', '审判者', '治安官', '审讯者', '法官', '惩戒骑士', '律令法师', '混乱猎手', '秩序之手'] },
    { group: 'earth', h: 252, s: 16, icon: ICONS.crown, keys: ['律师', '黑皇帝', '野蛮人', '贿赂者', '腐化男爵', '混乱导师', '堕落伯爵', '狂乱法师', '弑序亲王'] },
    { group: 'earth', h: 28, s: 14, icon: ICONS.chain, keys: ['囚犯', '被缚者', '疯子', '狼人', '活尸', '怨魂', '木偶', '沉默门徒', '神孽'] },
    { group: 'earth', h: 4, s: 20, icon: ICONS.abyss, keys: ['罪犯', '深渊', '冷血者', '连环杀手', '恶魔', '欲望使徒', '魔鬼', '鲜血大公', '污秽君王'] },
    // 外神 10 途径
    { group: 'outer', h: 352, s: 24, icon: ICONS.abyss, keys: ['恶棍', '堕落母神', '混沌之子'] },
    { group: 'outer', h: 198, s: 18, icon: ICONS.contract, keys: ['掮客', '不确定之雾'] },
    { group: 'outer', h: 34, s: 22, icon: ICONS.vault, keys: ['吝啬鬼', '欲望母树'] },
    { group: 'outer', h: 315, s: 22, icon: ICONS.ring, keys: ['舞蹈家', '舞者', '宿命之环', '永劫'] },
    { group: 'outer', h: 256, s: 14, icon: ICONS.dream, keys: ['失梦人', '天尊'] },
    { group: 'outer', h: 220, s: 26, icon: ICONS.comet, keys: ['天文爱好者', '高维俯视者'] },
    { group: 'outer', h: 204, s: 16, icon: ICONS.compass, keys: ['流浪汉', '超星主宰'] },
    { group: 'outer', h: 146, s: 18, icon: ICONS.totem, keys: ['萨满'] },
    { group: 'outer', h: 215, s: 14, icon: ICONS.key, keys: ['入门者'] },
    { group: 'outer', h: 186, s: 12, icon: ICONS.pulse, keys: ['病患', '原初饥饿'] },
  ]);

  const TYPE_ALIASES = Object.freeze({
    news: 'news', 见闻: 'news', 新闻: 'news', 报纸: 'news', 传闻: 'news', 日常: 'news', 访客: 'news', 事件: 'news', event: 'news',
    potion: 'potion', beyonder: 'potion', 魔药: 'potion', 特性: 'potion', 非凡特性: 'potion', 非凡: 'potion', 途径: 'potion', 序列: 'potion', 配方: 'potion', 仪式: 'potion', 晋升: 'potion', 道具: 'potion', 物品: 'potion', item: 'potion',
    letter: 'letter', 书信: 'letter', 密函: 'letter', 信件: 'letter', 神谕: 'letter', 电报: 'letter', 情报: 'letter', 便条: 'letter', oracle: 'letter',
    danger: 'danger', warning: 'danger', artifact: 'danger', 封印: 'danger', 封印物: 'danger', 警示: 'danger', 警戒: 'danger', 危险: 'danger', 失控: 'danger', 污染: 'danger',
    explore: 'explore', relic: 'explore', 探索: 'explore', 场景: 'explore', 遗迹: 'explore', 建筑: 'explore', 秘境: 'explore', 铭文: 'explore',
  });

  const SAFE_INLINE_TAGS = new Set(['BR', 'B', 'STRONG', 'EM', 'I', 'U', 'S', 'MARK', 'RUBY', 'RT', 'RP', 'SMALL', 'SUB', 'SUP', 'SPAN', 'P', 'UL', 'OL', 'LI', 'HL']);
  const records = new Map();
  const subscriptions = [];
  let hostDocument = null;
  let observer = null;
  let pending = null;
  let generating = false;
  let disposed = false;

  function isGenerating() {
    return generating || Boolean(modules[HOST_KEY]?.isGenerating?.());
  }

  function getHostDocument() {
    const afterNative = root.__stage1Modules?.[HOST_KEY] || root.afterNativeHost;
    return afterNative?.getHost?.()?.document || document;
  }

  function attr(el, name) {
    const direct = el.getAttribute(`data-${name}`) ?? el.getAttribute(name);
    return direct == null ? '' : String(direct).trim();
  }

  function resolveType(el) {
    const raw = (attr(el, 'cl-card') || attr(el, 'type')).toLowerCase();
    if (TYPE_ALIASES[raw]) return TYPE_ALIASES[raw];
    if (attr(el, 'pathway')) return 'potion';
    if (attr(el, 'code')) return 'danger';
    if (attr(el, 'seal')) return 'letter';
    return 'news';
  }

  function resolvePathway(text) {
    const input = String(text || '').trim();
    if (input) {
      for (const spec of PATHWAY_SPECS) {
        if (spec.keys.some(k => input.includes(k))) return spec;
      }
    }
    return PATHWAY_SPECS[0];
  }

  function cloneSafeBody(doc, source, target, dropFirstChar = false) {
    let didDropcap = !dropFirstChar;
    const visit = (srcNode, destParent) => {
      for (const child of srcNode.childNodes) {
        if (child.nodeType === 3) {
          let text = child.nodeValue || '';
          if (!didDropcap) {
            const leading = text.match(/^(\s*)(\S)([\s\S]*)$/);
            if (leading) {
              didDropcap = true;
              if (leading[1]) destParent.appendChild(doc.createTextNode(leading[1]));
              const cap = doc.createElement('span');
              cap.className = 'cl-story-news__dropcap';
              cap.textContent = leading[2];
              destParent.appendChild(cap);
              if (leading[3]) destParent.appendChild(doc.createTextNode(leading[3]));
              continue;
            }
          }
          destParent.appendChild(doc.createTextNode(text));
        } else if (child.nodeType === 1) {
          const tag = child.tagName;
          if (!SAFE_INLINE_TAGS.has(tag)) {
            visit(child, destParent);
            continue;
          }
          const clone = doc.createElement(tag === 'HL' ? 'mark' : tag.toLowerCase());
          if (tag === 'HL' || tag === 'MARK' || child.classList.contains('cl-story-hl')) {
            clone.className = 'cl-story-hl';
          }
          visit(child, clone);
          destParent.appendChild(clone);
        }
      }
    };
    visit(source, target);
  }

  function createEl(doc, tag, cls, text) {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== '') el.textContent = text;
    return el;
  }

  function buildNews(doc, source, meta) {
    const box = createEl(doc, 'aside', 'cl-story-news');
    if (meta.tag || meta.sub) {
      const kicker = createEl(doc, 'div', 'cl-story-news__kicker');
      if (meta.tag) kicker.appendChild(createEl(doc, 'span', '', meta.tag));
      if (meta.sub && !meta.title) kicker.appendChild(createEl(doc, 'span', '', meta.sub));
      if (kicker.children.length) box.appendChild(kicker);
    }
    if (meta.title) box.appendChild(createEl(doc, 'div', 'cl-story-news__title', meta.title));
    if (meta.sub && meta.title) box.appendChild(createEl(doc, 'div', 'cl-story-news__sub', meta.sub));
    const body = createEl(doc, 'div', 'cl-story-news__body');
    cloneSafeBody(doc, source, body, true);
    box.appendChild(body);
    return box;
  }

  function buildPotion(doc, source, meta) {
    const pw = resolvePathway(`${meta.pathway} ${meta.title} ${meta.tag} ${meta.sub}`);
    const box = createEl(doc, 'div', `cl-story-potion${pw.group === 'outer' ? ' cl-story-potion--outer' : ''}`);
    box.style.setProperty('--pw-h', String(pw.h));
    box.style.setProperty('--pw-s', `${pw.s}%`);
    box.style.setProperty('--pw-s-alt', `${Math.max(8, pw.s - 4)}%`);
    box.style.setProperty('--pw-s-dark', `${Math.min(30, pw.s)}%`);
    box.style.setProperty('--pw-s-accent', `${Math.min(34, pw.s + 8)}%`);
    box.style.setProperty('--pw-s-title', `${Math.min(30, pw.s + 6)}%`);
    box.style.setProperty('--pw-s-accent-light', `${Math.min(36, pw.s + 10)}%`);
    box.style.setProperty('--pw-s-title-light', `${Math.min(34, pw.s + 8)}%`);

    const corners = createEl(doc, 'div', 'cl-story-potion__corners');
    corners.setAttribute('aria-hidden', 'true');
    corners.innerHTML = '<span></span><span></span><span></span><span></span>';
    box.appendChild(corners);
    box.insertAdjacentHTML('beforeend', pw.group === 'outer' ? ICONS.cosmos : ICONS.astrolabe);

    const top = createEl(doc, 'div', 'cl-story-potion__top');
    const icon = createEl(doc, 'div', 'cl-story-potion__icon');
    icon.innerHTML = pw.icon;
    top.appendChild(icon);

    if (meta.title || meta.sub) {
      const headText = createEl(doc, 'div', 'cl-story-potion__head-text');
      if (meta.title) headText.appendChild(createEl(doc, 'div', 'cl-story-potion__title', meta.title));
      if (meta.sub) headText.appendChild(createEl(doc, 'div', 'cl-story-potion__sub', meta.sub));
      top.appendChild(headText);
    }
    if (meta.tag) top.appendChild(createEl(doc, 'span', 'cl-story-potion__badge', meta.tag));
    box.appendChild(top);

    const chipItems = meta.chips ? meta.chips.split(/[|｜]/).map(s => s.trim()).filter(Boolean) : [];
    if (chipItems.length) {
      const chips = createEl(doc, 'div', 'cl-story-potion__chips');
      chipItems.forEach((item, index) => {
        chips.appendChild(createEl(doc, 'span', `cl-story-potion__chip${index === 0 ? ' cl-story-potion__chip--main' : ''}`, item));
      });
      box.appendChild(chips);
    }

    const body = createEl(doc, 'div', 'cl-story-potion__body');
    cloneSafeBody(doc, source, body, false);
    if (body.textContent.trim()) box.appendChild(body);
    return box;
  }

  function buildLetter(doc, source, meta) {
    const box = createEl(doc, 'div', 'cl-story-letter');
    if (meta.title || meta.sub || meta.tag) {
      const header = createEl(doc, 'div', 'cl-story-letter__header');
      if (meta.title) header.appendChild(createEl(doc, 'span', '', meta.title));
      const right = [meta.sub, meta.tag].filter(Boolean).join(' · ');
      if (right) header.appendChild(createEl(doc, 'span', 'cl-story-letter__sub', right));
      box.appendChild(header);
    }
    const body = createEl(doc, 'div', 'cl-story-letter__body');
    cloneSafeBody(doc, source, body, false);
    box.appendChild(body);
    const wax = createEl(doc, 'div', 'cl-story-letter__wax');
    wax.setAttribute('aria-hidden', 'true');
    if (meta.seal) wax.textContent = meta.seal.slice(0, 2);
    else wax.innerHTML = ICONS.waxStar;
    box.appendChild(wax);
    return box;
  }

  function buildDanger(doc, source, meta) {
    const box = createEl(doc, 'div', 'cl-story-danger');
    box.appendChild(createEl(doc, 'div', 'cl-story-danger__tape'));
    const inner = createEl(doc, 'div', 'cl-story-danger__inner');
    const mark = createEl(doc, 'div', 'cl-story-danger__mark');
    if (meta.code) mark.textContent = meta.code;
    else mark.innerHTML = ICONS.alertTriangle;
    inner.appendChild(mark);

    const content = createEl(doc, 'div', 'cl-story-danger__content');
    if (meta.title || meta.tag) {
      const head = createEl(doc, 'div', 'cl-story-danger__head');
      if (meta.title) head.appendChild(createEl(doc, 'div', 'cl-story-danger__title', meta.title));
      if (meta.tag) head.appendChild(createEl(doc, 'span', 'cl-story-danger__tag', meta.tag));
      content.appendChild(head);
    }
    if (meta.sub) content.appendChild(createEl(doc, 'div', 'cl-story-danger__sub', meta.sub));
    const body = createEl(doc, 'div', 'cl-story-danger__body');
    cloneSafeBody(doc, source, body, false);
    content.appendChild(body);
    inner.appendChild(content);
    box.appendChild(inner);
    box.appendChild(createEl(doc, 'div', 'cl-story-danger__tape'));
    return box;
  }

  function buildExplore(doc, source, meta) {
    const box = createEl(doc, 'div', 'cl-story-explore');
    if (meta.tag) box.appendChild(createEl(doc, 'div', 'cl-story-explore__ornament', meta.tag));
    if (meta.title) box.appendChild(createEl(doc, 'div', 'cl-story-explore__title', meta.title));
    if (meta.sub) box.appendChild(createEl(doc, 'div', 'cl-story-explore__sub', meta.sub));
    const body = createEl(doc, 'div', 'cl-story-explore__body');
    cloneSafeBody(doc, source, body, false);
    box.appendChild(body);
    return box;
  }

  function hydrateCard(doc, source) {
    if (records.has(source)) {
      const existing = records.get(source);
      if (existing.mount.isConnected && source.hasAttribute('data-crypt-lord-story-source')) return false;
      existing.mount.remove();
      records.delete(source);
    }
    const type = resolveType(source);
    const meta = {
      type,
      pathway: attr(source, 'pathway'),
      title: attr(source, 'title'),
      tag: attr(source, 'tag'),
      sub: attr(source, 'sub'),
      chips: attr(source, 'chips'),
      code: attr(source, 'code'),
      seal: attr(source, 'seal'),
    };
    const mount = createEl(doc, 'section', 'crypt-lord-story-mount');
    const builders = { news: buildNews, potion: buildPotion, letter: buildLetter, danger: buildDanger, explore: buildExplore };
    mount.appendChild((builders[type] || buildNews)(doc, source, meta));
    source.setAttribute('data-crypt-lord-story-source', '');
    source.insertAdjacentElement('afterend', mount);
    records.set(source, { source, mount });
    return true;
  }

  function hydrateSpell(doc, source) {
    if (records.has(source)) {
      const existing = records.get(source);
      if (existing.mount.isConnected && source.hasAttribute('data-crypt-lord-story-source')) return false;
      existing.mount.remove();
      records.delete(source);
    }
    const wrap = createEl(doc, 'div', 'crypt-lord-story-mount cl-story-spell-wrap');
    const spell = createEl(doc, 'div', 'cl-story-spell');
    cloneSafeBody(doc, source, spell, false);
    wrap.appendChild(spell);
    source.setAttribute('data-crypt-lord-story-source', '');
    source.insertAdjacentElement('afterend', wrap);
    records.set(source, { source, mount: wrap });
    return true;
  }

  function clear() {
    for (const record of records.values()) {
      record.source?.removeAttribute?.('data-crypt-lord-story-source');
      record.mount?.remove?.();
    }
    records.clear();
  }

  function scanAll() {
    if (disposed || isGenerating()) return 0;
    const doc = getHostDocument();
    if (doc !== hostDocument) {
      clear();
      observer?.disconnect();
      observer = null;
      hostDocument = doc;
      observe();
    }
    for (const [source, record] of [...records.entries()]) {
      if (!source.isConnected || !record.mount.isConnected) {
        source.removeAttribute?.('data-crypt-lord-story-source');
        record.mount?.remove?.();
        records.delete(source);
      }
    }
    let hydrated = 0;
    const cardSelector = '#chat .mes_text [data-cl-card]:not([data-crypt-lord-story-source]), #chat .mes_text cl-card:not([data-crypt-lord-story-source]), #chat .custom-mes_text [data-cl-card]:not([data-crypt-lord-story-source]), #chat .custom-mes_text cl-card:not([data-crypt-lord-story-source])';
    for (const el of doc.querySelectorAll?.(cardSelector) || []) {
      try { if (hydrateCard(doc, el)) hydrated += 1; } catch (error) { console.warn(`[${KEY}] 卡片美化失败，保留原内容`, error); }
    }
    const spellSelector = '#chat .mes_text [data-cl-spell]:not([data-crypt-lord-story-source]), #chat .mes_text cl-spell:not([data-crypt-lord-story-source]), #chat .custom-mes_text [data-cl-spell]:not([data-crypt-lord-story-source]), #chat .custom-mes_text cl-spell:not([data-crypt-lord-story-source])';
    for (const el of doc.querySelectorAll?.(spellSelector) || []) {
      try { if (hydrateSpell(doc, el)) hydrated += 1; } catch (error) { console.warn(`[${KEY}] 咒语美化失败，保留原内容`, error); }
    }
    return hydrated;
  }

  function schedule(delay = 200) {
    if (disposed || isGenerating() || pending !== null) return;
    pending = window.setTimeout(() => {
      pending = null;
      if (!disposed && !isGenerating()) scanAll();
    }, delay);
  }

  function observe() {
    if (observer || !hostDocument?.body) return;
    const Observer = hostDocument.defaultView?.MutationObserver || window.MutationObserver;
    const target = hostDocument.querySelector('#chat') || hostDocument.body;
    observer = new Observer(changes => {
      if (disposed || isGenerating()) return;
      if (changes.some(change => {
        const element = change.target.nodeType === 1 ? change.target : change.target.parentElement;
        if (element?.closest('.crypt-lord-story-mount')) return false;
        return [...change.addedNodes].some(node =>
          node.nodeType === 1 && !node.matches('.crypt-lord-story-mount') &&
          (element?.closest('#chat') && (node.matches('.mes,.mes_text,.custom-mes_text,[data-cl-card],cl-card,[data-cl-spell],cl-spell') ||
            Boolean(node.querySelector?.('[data-cl-card],cl-card,[data-cl-spell],cl-spell'))) ||
            node.id === 'chat' || Boolean(node.querySelector?.('#chat'))));
      })) schedule();
    });
    observer.observe(target, { childList: true, subtree: true });
  }

  function mount() {
    if (disposed) return { key: KEY, ready: false };
    const doc = getHostDocument();
    hostDocument ||= doc;
    scanAll();
    observe();
    if (!subscriptions.length) {
      const host = modules[HOST_KEY], events = host?.tavernEvents?.() || {};
      if (events.GENERATION_STARTED) {
        const handle = host.bindEvent(events.GENERATION_STARTED, (type, options, dryRun) => {
          if (['quiet', 'quiet_prompt', 'dryRun'].includes(type) || dryRun || options?.dryRun || options?.quiet_prompt) return;
          generating = true;
          if (pending !== null) { window.clearTimeout(pending); pending = null; }
        });
        if (handle) subscriptions.push(handle);
      }
      for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED']) {
        if (!events[name]) continue;
        const handle = host.bindEvent(events[name], () => {
          generating = false;
          schedule(120);
        });
        if (handle) subscriptions.push(handle);
      }
      for (const name of ['MESSAGE_RECEIVED', 'CHARACTER_MESSAGE_RENDERED', 'MESSAGE_SWIPED', 'MESSAGE_UPDATED',
        'MESSAGE_EDITED', 'MESSAGE_DELETED', 'CHAT_CHANGED']) {
        if (!events[name]) continue;
        const handle = host.bindEvent(events[name], () => {
          if (name === 'CHAT_CHANGED') { generating = false; clear(); }
          schedule();
        });
        if (handle) subscriptions.push(handle);
      }
    }
    return { key: KEY, ready: true };
  }

  const api = Object.freeze({
    status() { return Object.freeze({ key: KEY, ready: !disposed && Boolean(observer), items: records.size }); },
    mount,
    scanAll,
    dispose() {
      disposed = true;
      if (pending !== null) window.clearTimeout(pending);
      pending = null;
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      subscriptions.forEach(handle => handle.stop?.());
      subscriptions.length = 0;
      clear();
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
      return true;
    },
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  try { api.mount(); } catch { /* host mount deferred */ }
})();
