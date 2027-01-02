(() => {
  "use strict";

  const KEY = "cryptLord.judgmentUi";
  const JUDGMENT_STATE_KEY = "cryptLord.judgmentState";
  const HOST_KEY = "cryptLord.afterNativeHost";
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  if (!contract) throw new Error(`[${KEY}] shared/contract.js 尚未加载`);
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }

  const SVG_DEFS = "<svg style=\"display: none;\" aria-hidden=\"true\">\r\n      <defs>\r\n        <!-- 神秘符文图案 -->\r\n        <symbol id=\"rune-seal\" viewBox=\"0 0 100 100\">\r\n          <circle cx=\"50\" cy=\"50\" r=\"45\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" />\r\n          <path d=\"M50 10 L50 90 M10 50 L90 50\" stroke=\"currentColor\" stroke-width=\"2\" />\r\n          <circle cx=\"50\" cy=\"50\" r=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" />\r\n          <path d=\"M50 30 L65 50 L50 70 L35 50 Z\" fill=\"currentColor\" opacity=\"0.3\" />\r\n        </symbol>\r\n        <!-- 心形图标 (HP/活力) -->\r\n        <symbol id=\"icon-heart\" viewBox=\"0 0 24 24\">\r\n          <path d=\"M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z\" fill=\"currentColor\" />\r\n        </symbol>\r\n        <!-- 火焰图标 (灵性/MP) -->\r\n        <symbol id=\"icon-flame\" viewBox=\"0 0 24 24\">\r\n          <path d=\"M12 2c-1.5 4.5-3 6-3 9 0 2.5 1.5 4 3 4s3-1.5 3-4c0-3-1.5-4.5-3-9zm0 18c-3.5 0-6-2.5-6-6 0-4 2.5-6.5 4-9 1.5 2.5 4 5 4 9 0 3.5-2.5 6-6 6z\" fill=\"currentColor\" />\r\n        </symbol>\r\n        <!-- 大脑图标 (理智/SAN) -->\r\n        <symbol id=\"icon-brain\" viewBox=\"0 0 24 24\">\r\n          <path d=\"M12 2C9.5 2 7.5 4 7.5 6.5c0 1-0.5 2-1 2.5-1 1-1.5 2.5-1.5 4 0 2 1 3.5 2.5 4.5 0.5 0.5 1 1 1 2 0 1.5 1 2.5 2.5 2.5h2c1.5 0 2.5-1 2.5-2.5 0-1 0.5-1.5 1-2 1.5-1 2.5-2.5 2.5-4.5 0-1.5-0.5-3-1.5-4-0.5-0.5-1-1.5-1-2.5C16.5 4 14.5 2 12 2z\" fill=\"currentColor\" />\r\n        </symbol>\r\n        <!-- 剑形图标 (物理攻击) -->\r\n        <symbol id=\"icon-sword\" viewBox=\"0 0 24 24\">\r\n          <path d=\"M6.92 5L5 6.92l7.07 7.07-2.12 2.12L8.5 14.66 6.92 16.24l3.54 3.54 1.58-1.58-1.45-1.45 2.12-2.12L20 7.34 18.66 6l-7.29 7.29L6.92 5z\" fill=\"currentColor\" />\r\n        </symbol>\r\n        <!-- 盾牌图标 (防御) -->\r\n        <symbol id=\"icon-shield\" viewBox=\"0 0 24 24\">\r\n          <path d=\"M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm6 9.09c0 4-2.55 7.7-6 8.83-3.45-1.13-6-4.82-6-8.83V6.31l6-2.12 6 2.12v4.78z\" fill=\"currentColor\" />\r\n        </symbol>\r\n        <!-- 眼睛图标 (恐惧/感知) -->\r\n        <symbol id=\"icon-eye\" viewBox=\"0 0 24 24\">\r\n          <path d=\"M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z\" fill=\"currentColor\" />\r\n        </symbol>\r\n        <!-- SVG滤镜定义 -->\r\n        <!-- 噪点滤镜 -->\r\n        <filter id=\"noise-texture\">\r\n          <feTurbulence type=\"fractalNoise\" baseFrequency=\"0.9\" numOctaves=\"4\" result=\"noise\" />\r\n          <feColorMatrix in=\"noise\" type=\"saturate\" values=\"0\" />\r\n          <feBlend in=\"SourceGraphic\" in2=\"noise\" mode=\"multiply\" result=\"blend\" />\r\n          <feComposite in=\"blend\" in2=\"SourceAlpha\" operator=\"in\" />\r\n        </filter>\r\n        <!-- 色差分离滤镜 (大失败用) -->\r\n        <filter id=\"chromatic-aberration\">\r\n          <feOffset in=\"SourceGraphic\" dx=\"2\" dy=\"0\" result=\"red\" />\r\n          <feOffset in=\"SourceGraphic\" dx=\"-2\" dy=\"0\" result=\"blue\" />\r\n          <feBlend in=\"red\" in2=\"SourceGraphic\" mode=\"screen\" result=\"blend1\" />\r\n          <feBlend in=\"blue\" in2=\"blend1\" mode=\"screen\" />\r\n        </filter>\r\n        <!-- 发光滤镜 -->\r\n        <filter id=\"glow-effect\">\r\n          <feGaussianBlur stdDeviation=\"3\" result=\"blur\" />\r\n          <feMerge>\r\n            <feMergeNode in=\"blur\" />\r\n            <feMergeNode in=\"SourceGraphic\" />\r\n          </feMerge>\r\n        </filter>\r\n      </defs>\r\n    </svg>";

  const records = new Map(), subscriptions = [], particleSystems = new Map();
  let session = null, observer = null, pending = null, generating = false, disposed = false, hostDocument = null;
  let symbols = null, simplified = false, serial = 0, currentStyle = 'axis';
  let particleObserver = null, visibilityCleanup = null;

  function isGenerating() {
    return generating || Boolean(modules[HOST_KEY]?.isGenerating?.());
  }

  const OUTCOME_PARTICLES = {
    'crit-success': { hi: '#ffe596', ambient: 9, fail: false },
    'perfect': { hi: '#e6b85c', ambient: 6, fail: false },
    'narrow': { hi: '#7ec4aa', ambient: 4, fail: false },
    'failure': { hi: '#aba398', ambient: 2, fail: false },
    'crit-failure': { hi: '#f07870', ambient: 7, fail: true },
  };

  function pauseParticleFrame(sys) {
    if (sys.raf) {
      sys.view.cancelAnimationFrame?.(sys.raf);
      sys.raf = 0;
    }
    if (sys.ctx && (sys.w || sys.canvas?.width)) {
      sys.ctx.clearRect?.(0, 0, sys.w || sys.canvas.width, sys.h || sys.canvas.height);
    }
  }

  function scheduleParticleFrame(block, sys) {
    if (disposed || isGenerating() || sys.raf || !sys.visible || sys.doc.hidden || !block.isConnected) return;
    sys.raf = sys.view.requestAnimationFrame(sys.loop);
  }

  function pauseAllParticles() {
    for (const sys of particleSystems.values()) pauseParticleFrame(sys);
  }

  function resumeVisibleParticles() {
    if (disposed || isGenerating()) return;
    for (const [block, sys] of particleSystems.entries()) {
      if (sys.visible && !sys.doc.hidden && block.isConnected) scheduleParticleFrame(block, sys);
    }
  }

  function ensureParticleObservers(doc) {
    const view = doc?.defaultView || window;
    const IO = view.IntersectionObserver || window.IntersectionObserver;
    if (!particleObserver && typeof IO === 'function') {
      particleObserver = new IO(entries => {
        for (const entry of entries) {
          const sys = particleSystems.get(entry.target);
          if (!sys) continue;
          const nextVisible = Boolean(entry.isIntersecting);
          if (sys.visible === nextVisible) continue;
          sys.visible = nextVisible;
          if (nextVisible) scheduleParticleFrame(entry.target, sys);
          else pauseParticleFrame(sys);
        }
      }, { rootMargin: '120px 0px' });
    }
    if (!visibilityCleanup && doc?.addEventListener) {
      const onVisibility = () => {
        const hidden = Boolean(doc.hidden);
        for (const [block, sys] of particleSystems.entries()) {
          if (hidden) pauseParticleFrame(sys);
          else if (sys.visible) scheduleParticleFrame(block, sys);
        }
      };
      doc.addEventListener('visibilitychange', onVisibility);
      visibilityCleanup = () => doc.removeEventListener?.('visibilitychange', onVisibility);
    }
  }

  function stopParticles(block) {
    const sys = particleSystems.get(block);
    if (!sys) return;
    particleObserver?.unobserve?.(block);
    if (sys.raf) sys.view.cancelAnimationFrame?.(sys.raf);
    sys.canvas?.remove();
    particleSystems.delete(block);
  }

  function ensureParticles(block, doc) {
    if (simplified || disposed || particleSystems.has(block)) return;
    const view = doc.defaultView || window;
    if (!view.requestAnimationFrame) return;
    const canvas = doc.createElement('canvas');
    canvas.className = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;
    block.prepend(canvas);
    ensureParticleObservers(doc);
    const sys = {
      canvas, ctx, doc, view, ambient: [], raf: 0, lastAmbient: 0,
      lastFrame: 0, lastMeasure: 0, w: 0, h: 0, rect: null,
      visible: !particleObserver, loop: null,
    };
    particleSystems.set(block, sys);
    const drawStar = (x, y, r, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.24, Math.sin(a + Math.PI / 4) * r * 0.24);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    const loop = now => {
      sys.raf = 0;
      if (disposed || !block.isConnected || !particleSystems.has(block)) {
        stopParticles(block);
        return;
      }
      if (doc.hidden || !sys.visible || isGenerating()) {
        pauseParticleFrame(sys);
        return;
      }
      if (sys.lastFrame && now - sys.lastFrame < 32) {
        sys.raf = view.requestAnimationFrame(loop);
        return;
      }
      const dt = sys.lastFrame ? Math.min(3, Math.max(0.5, (now - sys.lastFrame) / 16.67)) : 1;
      sys.lastFrame = now;
      if (!sys.w || !sys.h || now - sys.lastMeasure > 240) {
        const measured = block.getBoundingClientRect();
        if (measured.width > 0 && measured.height > 0) {
          sys.rect = measured;
          sys.lastMeasure = now;
          const dpr = Math.min(view.devicePixelRatio || 1, 2);
          const w = Math.max(1, Math.round(measured.width + 24));
          const h = Math.max(1, Math.round(measured.height + 32));
          sys.w = w;
          sys.h = h;
          if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
      }
      const rect = sys.rect;
      if (rect && sys.w > 0 && sys.h > 0) {
        ctx.clearRect(0, 0, sys.w, sys.h);
        const outcome = block.dataset.outcome || 'perfect';
        const cfg = OUTCOME_PARTICLES[outcome] || OUTCOME_PARTICLES.perfect;
        if (now - sys.lastAmbient > 240 && sys.ambient.length < cfg.ambient) {
          sys.lastAmbient = now;
          const isCrit = outcome === 'crit-success' || outcome === 'crit-failure';
          const targets = isCrit && block.dataset.collapsed === 'false'
            ? [block.querySelector('.badge-clean__seal'), block.querySelector('.j-result')].filter(Boolean)
            : [block.querySelector('.badge-clean__seal')].filter(Boolean);
          const anchor = targets[Math.floor(Math.random() * targets.length)];
          if (anchor) {
            const sr = anchor.getBoundingClientRect();
            if (sr.width > 0 && sr.height > 0) {
              sys.ambient.push({
                x: sr.left - rect.left + 12 + Math.random() * sr.width,
                y: sr.top - rect.top + 16 + Math.random() * sr.height,
                vx: (Math.random() - 0.5) * 0.14,
                vy: cfg.fail ? (0.05 + Math.random() * 0.1) : (-0.06 - Math.random() * 0.1),
                r: 0.45 + Math.random() * 0.55,
                life: 0,
                max: 85 + Math.random() * 65,
                star: Math.random() < 0.3,
              });
            }
          }
        }
        for (let i = sys.ambient.length - 1; i >= 0; i--) {
          const p = sys.ambient[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const t = p.life / p.max;
          if (t >= 1) { sys.ambient.splice(i, 1); continue; }
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
          ctx.fillStyle = cfg.hi;
          if (p.star) drawStar(p.x, p.y, p.r * 2.4, t * 0.8);
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
      sys.raf = view.requestAnimationFrame(loop);
    };
    sys.loop = loop;
    if (particleObserver) particleObserver.observe(block);
    else scheduleParticleFrame(block, sys);
  }

  function ensureSvgSymbols(doc) {
    if (!doc || doc.getElementById("crypt-lord-judgment-svg-symbols")) return;
    const container = doc.createElement("div");
    container.id = "crypt-lord-judgment-svg-symbols";
    container.style.display = "none";
    container.setAttribute("aria-hidden", "true");
    container.innerHTML = SVG_DEFS.replace(/\bid="([^"]+)"/g, 'id="crypt-lord-judgment-$1"');
    (doc.body || doc.documentElement).appendChild(container);
    symbols = container;
  }

  function getHostDocument() {
    const afterNative = root.__stage1Modules?.[HOST_KEY] || root.afterNativeHost;
    const hostDoc = afterNative?.getHost?.()?.document;
    return hostDoc || document;
  }

  function textOf(node) {
    if (node.nodeType === 3) return node.nodeValue || '';
    if (node.nodeType !== 1 || node.matches('script,style,think,thinking,updatevariable,jsonpatch,.mes_reasoning,.crypt-lord-judgment-mount')) return '';
    if (node.tagName === 'BR') return '\n';
    const text = [...node.childNodes].map(textOf).join('');
    return /^(P|DIV|BLOCKQUOTE|PRE|LI|SECTION|H[1-6])$/.test(node.tagName) ? `\n${text}\n` : text;
  }
  function release(record) {
    for (const node of record.hidden) node.removeAttribute('data-crypt-lord-judgment-source');
    for (const mount of record.mounts) {
      mount.querySelectorAll('.judgment-block').forEach(stopParticles);
      mount.remove();
    }
    records.delete(record.source);
  }
  function clear() {
    for (const record of [...records.values()]) release(record);
    for (const block of [...particleSystems.keys()]) stopParticles(block);
    session?.dispose();
    session = null;
  }
  function service() {
    if (session) return session;
    const state = modules[JUDGMENT_STATE_KEY];
    if (!state?.createSession) throw Error('判定原版规则尚未加载');
    const view = hostDocument.defaultView || window;
    simplified = Boolean(view.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      view.innerWidth <= 600 || view.navigator?.hardwareConcurrency <= 4);
    session = state.createSession(view, { simplified });
    currentStyle = session.getStyle?.() || currentStyle;
    return session;
  }
  function setStyle(style) {
    currentStyle = style === 'trace' ? 'trace' : 'axis';
    if (hostDocument) {
      hostDocument.querySelectorAll('.crypt-lord-judgment-mount').forEach(mount => {
        mount.dataset.judgmentStyle = currentStyle;
      });
    }
    return currentStyle;
  }
  function createMountNode(doc, messageId, rendered) {
    const mount = doc.createElement('section');
    mount.className = 'crypt-lord-judgment-mount';
    mount.dataset.messageId = String(messageId);
    mount.dataset.judgmentStyle = currentStyle;
    mount.classList.toggle('simplified-mode', simplified);
    mount.setAttribute('aria-label', `楼层 ${messageId} 判定`);
    for (const row of rendered) {
      const block = row.block;
      block.dataset.blockId ||= `crypt-lord-judgment-block-${++serial}`;
      block.querySelector('.judgment-details').id ||= `${block.dataset.blockId}-details`;
      block.querySelector('.judgment-header')?.setAttribute('aria-controls', `${block.dataset.blockId}-details`);
      block.querySelectorAll('use').forEach(use => {
        for (const attr of ['href', 'xlink:href']) {
          const value = use.getAttribute(attr);
          if (value?.startsWith('#') && !value.startsWith('#crypt-lord-judgment-'))
            use.setAttribute(attr, value.replace('#', '#crypt-lord-judgment-'));
        }
      });
      mount.append(block);
      ensureParticles(block, doc);
    }
    return mount;
  }

  function beautifyElement(mesText) {
    if (disposed || !mesText?.isConnected || !hostDocument) return false;
    const message = mesText.closest('.mes[mesid]');
    const messageId = Number(message?.getAttribute('mesid'));
    if (!message || !Number.isInteger(messageId) || messageId < 0 ||
      message.getAttribute('is_user') === 'true' || message.dataset.role === 'user') {
      const previous = records.get(mesText);
      if (previous) release(previous);
      return false;
    }
    const previous = records.get(mesText);
    const state = modules[JUDGMENT_STATE_KEY];
    const rawText = mesText.textContent || '';
    if (!state || !rawText.includes('判定请求')) {
      if (previous) release(previous);
      return false;
    }
    const text = textOf(mesText);
    if (!text.includes('判定请求')) {
      if (previous) release(previous);
      return false;
    }
    const revision = `${messageId}\0${text}`;
    if (previous?.revision === revision && previous.mounts.every(m => m.isConnected)) return false;
    const engine = service(), doc = mesText.ownerDocument;
    const cards = new Map();
    const mounts = [];
    const hidden = [];
    const inlineMatchedRaws = new Set();

    // 1. 优先在正文内的独立 blockquote / pre 判定代码块原地替换挂载
    for (const source of mesText.querySelectorAll('blockquote,pre')) {
      if (source.closest('.crypt-lord-judgment-mount,think,thinking,updatevariable,jsonpatch,.mes_reasoning')) continue;
      if (source.parentElement.closest('blockquote,pre')) continue;
      if (source.querySelector('img,video,audio,iframe')) continue;
      let raw = textOf(source).trim().replace(/^>\s*/gm, '');
      let headerEl = null;
      if (!/^(?:【判定请求\s*\||判定请求\s*\|)/.test(raw)) {
        const prev = source.previousElementSibling;
        if (prev && !prev.querySelector('blockquote,pre,img,video,audio,iframe')) {
          const prevText = textOf(prev).trim().replace(/^>\s*/gm, '');
          if (/^(?:【判定请求\s*\||判定请求\s*\|)[^\n]*$/.test(prevText)) {
            raw = `${prevText}\n${raw}`;
            headerEl = prev;
          }
        }
      }
      if (!/^(?:【判定请求\s*\||判定请求\s*\|)/.test(raw)) continue;
      const last = raw.split('\n').map(line => line.trim()).filter(Boolean).at(-1);
      if (!/^(?:【(?:对抗)?判定结果[：:][^】]+】|.*<[^<>]+[：:]\s*[+-]?\d+>)$/.test(last)) continue;
      const parts = state.logs(raw);
      if (!parts.length || !parts.every(part => engine.complete(part))) continue;
      const rendered = parts.map((part, index) => {
        const identity = `inline\0${hidden.length}\0${index}\0${part}`;
        const old = previous?.cards.get(identity);
        return { raw: part, identity, block: old || engine.render(part) };
      }).filter(row => row.block);
      if (!rendered.length) continue;
      const localMount = createMountNode(doc, messageId, rendered, engine);
      mounts.push({ anchor: source, where: 'afterend', mount: localMount });
      if (headerEl) hidden.push(headerEl);
      hidden.push(source);
      for (const row of rendered) {
        cards.set(row.identity, row.block);
        inlineMatchedRaws.add(row.raw);
      }
    }

    // 2. 兜底处理未包裹在 blockquote/pre 中的散落判定文本（挂载到正文末尾）
    const allLogs = state.logs(text);
    const norm = s => s.replace(/^>\s*/gm, '').replace(/\s+/g, ' ').trim();
    const unmatchedInline = [...inlineMatchedRaws].map(norm);
    const remainingLogs = allLogs.filter(raw => {
      const nRaw = norm(raw);
      const idx = unmatchedInline.findIndex(m => nRaw === m || nRaw.startsWith(m));
      if (idx === -1) return true;
      unmatchedInline.splice(idx, 1);
      return false;
    });
    const fallbackRendered = remainingLogs.map((raw, index) => {
      const identity = `tail\0${index}\0${raw}`;
      const old = previous?.cards.get(identity);
      return { raw, identity, block: old || engine.render(raw) };
    }).filter(row => row.block);
    if (fallbackRendered.length) {
      const tailMount = createMountNode(doc, messageId, fallbackRendered, engine);
      mounts.push({ anchor: mesText, where: 'afterend', mount: tailMount });
      for (const row of fallbackRendered) cards.set(row.identity, row.block);
    }

    if (!mounts.length) {
      if (previous) release(previous);
      return false;
    }
    if (previous) release(previous);
    const mountedNodes = [];
    for (const entry of mounts) {
      entry.anchor.insertAdjacentElement(entry.where, entry.mount);
      mountedNodes.push(entry.mount);
    }
    for (const source of hidden) {
      if (!source.hasAttribute('data-crypt-lord-judgment-source')) {
        source.setAttribute('data-crypt-lord-judgment-source', '');
      }
    }
    records.set(mesText, { source: mesText, revision, mounts: mountedNodes, cards, hidden });
    return true;
  }

  function scanAll() {
    if (disposed || isGenerating()) return;
    const doc = getHostDocument();
    if (doc !== hostDocument) {
      clear();
      observer?.disconnect();
      symbols?.remove();
      symbols = null;
      hostDocument = doc;
      observer = null;
      observe();
    }
    ensureSvgSymbols(doc);
    for (const record of [...records.values()])
      if (!record.source.isConnected || record.mounts.some(m => !m.isConnected)) release(record);
    const messageElements = Array.from(doc.querySelectorAll?.("#chat .mes_text, #chat .custom-mes_text") || []);
    for (const element of messageElements) {
      try { beautifyElement(element); }
      catch (error) { console.warn(`[${KEY}] 判定展示失败，保留原文`, error); }
    }
  }
  function schedule(delay = 250) {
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
    // 流式输出期间逐字的 characterData 变化不处理；渲染完成后由 MESSAGE_* 事件和楼层增删触发扫描。
    observer = new Observer(changes => {
      if (disposed || isGenerating()) return;
      if (changes.some(change => {
        const element = change.target.nodeType === 1 ? change.target : change.target.parentElement;
        if (element?.closest('.crypt-lord-judgment-mount,#crypt-lord-judgment-svg-symbols')) return false;
        if (change.type === 'attributes') return true;
        return [...change.addedNodes, ...change.removedNodes].some(node =>
          !(node.nodeType === 1 && node.matches('.crypt-lord-judgment-mount,#crypt-lord-judgment-svg-symbols')) &&
          node.nodeType === 1 && (element?.closest('#chat') && node.matches('.mes,.mes_text,.custom-mes_text') ||
            node.id === 'chat' || node.querySelector('#chat')));
      })) schedule();
    });
    observer.observe(target, { childList: true, subtree: true,
      attributes: true, attributeFilter: ['mesid', 'is_user', 'data-role'] });
  }
  function mount() {
    if (disposed) return { key: KEY, ready: false };
    const doc = getHostDocument();
    hostDocument ||= doc;
    ensureSvgSymbols(doc);
    scanAll();
    observe();
    if (!subscriptions.length) {
      const host = modules[HOST_KEY], events = host?.tavernEvents?.() || {};
      if (events.GENERATION_STARTED) {
        const handle = host.bindEvent(events.GENERATION_STARTED, (type, options, dryRun) => {
          if (['quiet', 'quiet_prompt', 'dryRun'].includes(type) || dryRun || options?.dryRun || options?.quiet_prompt) return;
          generating = true;
          if (pending !== null) { window.clearTimeout(pending); pending = null; }
          pauseAllParticles();
        });
        if (handle) subscriptions.push(handle);
      }
      for (const name of ['GENERATION_ENDED', 'GENERATION_STOPPED']) {
        if (!events[name]) continue;
        const handle = host.bindEvent(events[name], () => {
          generating = false;
          resumeVisibleParticles();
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
    status() { return Object.freeze({ key: KEY, ready: !disposed && Boolean(observer), floors: records.size,
      cards: [...records.values()].reduce((sum, record) => sum + record.cards.size, 0), simplified, style: currentStyle }); },
    mount,
    scanAll,
    beautifyElement,
    getStyle: () => currentStyle,
    setStyle,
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
      particleObserver?.disconnect?.();
      particleObserver = null;
      visibilityCleanup?.();
      visibilityCleanup = null;
      symbols?.remove();
      symbols = null;
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
    }
  });

  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
  try { api.mount(); } catch (e) { /* host mount deferred */ }
})();
