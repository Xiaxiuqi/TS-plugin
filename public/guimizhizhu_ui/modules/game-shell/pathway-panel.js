(() => {
  'use strict';

  // Split out of game-shell/index.js. The shell passes its shared closure through create(ctx).
  const KEY = 'cryptLord.gameShellPathwayPanel';
  const root = (window.cryptLord = window.cryptLord || {});
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  function create(ctx) {
    const { ARBITER_JURISDICTION_KEY, GRAZING_KEY, IMAGINATION_KEY, MYSTERY_ANALYSIS_KEY, READER_MYSTIC_KEY, REENACTMENT_KEY, SAVANT_ENHANCEMENT_UI_KEY, SAVANT_MATERIAL_UI_KEY, SCROLL_CRAFTING_KEY, SHAMAN_PICTURE_KEY, SHAMAN_TERRITORY_KEY, STATE_STORE_KEY, VARIABLE_WORKBENCH_KEY, abilityLocked, abilityState, afterNative, battleLocked, button, closeModal, contract, element, fillAction, loadPathways, notify, openModal, personalBattleState, record, renderLeftPanel, safeText, statForCurrent, state, teamBattleState } = ctx;

    function renderPathwayPlay() {
      if (!openModal("途径专属玩法")) return;
      const pathwayPlayState = root.__stage1Modules?.["cryptLord.pathwayPlayState"] || window.cryptLord?.pathwayPlayState;
      if (!pathwayPlayState) {
        state.modalBody.appendChild(element("div", "crypt-lord-game-shell__empty", "途径玩法系统尚未就绪。"));
        return;
      }
      const stat = statForCurrent();
      const resolved = pathwayPlayState.resolvePathway(stat);

      const header = element("div", "crypt-lord-game-shell__pathway-header");
      header.append(
        element("strong", "", `当前途径：${resolved.title} · ${resolved.sequence}`),
        element("span", "crypt-lord-game-shell__muted", `位阶：序列${resolved.rank <= 9 ? resolved.rank : "普通人"}`)
      );
      state.modalBody.appendChild(header);

      const list = element("div", "crypt-lord-game-shell__pathway-features");
      if (!resolved.features.length) {
        list.appendChild(element("div", "crypt-lord-game-shell__empty", "当前途径暂无专属独立机制，通用非凡能力请在「序列能力」中查看与发动。"));
      } else {
        resolved.features.forEach(feat => {
          const item = element("div", "crypt-lord-game-shell__pathway-item");
          const top = element("div", "crypt-lord-game-shell__pathway-item-head");
          top.append(
            element("strong", "", feat.name),
            element("span", feat.unlocked ? "crypt-lord-game-shell__tag--unlocked" : "crypt-lord-game-shell__tag--locked", feat.unlocked ? "已解锁" : "未达序列要求")
          );
          item.append(top, element("p", "crypt-lord-game-shell__muted", feat.desc));

          if (feat.unlocked) {
            const actionBox = element("div", "crypt-lord-game-shell__pathway-actions");
            if (feat.id === "marionette") {
              actionBox.appendChild(button("秘偶管理", "crypt-lord-game-shell__small-button", () => {
                closeModal();
                void modules["cryptLord.marionetteUi"]?.open();
              }));
            } else if (feat.id === "grazing") {
              // The native-floor grazing roster is rendered below.
            } else if (feat.id === "imagination") {
              // The original spectator mechanism is an effective-pathway projection, rendered below.
            } else if (feat.id === "clone") {
              actionBox.appendChild(button("分身管理", "crypt-lord-game-shell__small-button", () => {
                closeModal();
                void modules["cryptLord.cloneUi"]?.open();
              }));
            } else if (["scroll", "shaman-territory", "shaman-picture", "jurisdiction", "reader-mystic", "reenactment", "savant-material", "savant-enhancement"].includes(feat.id)) {
              // Dedicated forms are rendered below the pathway list.
            } else {
              actionBox.appendChild(button("发动专属途径指令", "crypt-lord-game-shell__small-button", () => {
                const prompt = pathwayPlayState.formatActionPrompt(feat.id, feat.name, "当前场景");
                void fillAction(prompt);
                notify("已将途径指令填入酒馆输入框", "success");
              }));
            }
            if (!["imagination", "grazing", "scroll", "shaman-territory", "shaman-picture", "jurisdiction", "reader-mystic", "reenactment", "savant-material", "savant-enhancement"].includes(feat.id)) item.appendChild(actionBox);
          }
          list.appendChild(item);
        });
      }
      state.modalBody.appendChild(list);
      if (!resolved.features.some(feat => feat.id === "marionette" && feat.unlocked) &&
        state.pathwayPool && modules["cryptLord.marionetteState"]?.gate(state.current?.data, state.pathwayPool).unlocked) {
        state.modalBody.appendChild(button("秘偶管理", "crypt-lord-game-shell__button", () => {
          closeModal();
          void modules["cryptLord.marionetteUi"]?.open();
        }));
      }
      if (!resolved.features.some(feat => feat.id === "clone" && feat.unlocked) &&
        state.pathwayPool && modules["cryptLord.cloneState"]?.gate(state.current?.data, state.pathwayPool).unlocked) {
        state.modalBody.appendChild(button("分身管理", "crypt-lord-game-shell__button", () => {
          closeModal();
          void modules["cryptLord.cloneUi"]?.open();
        }));
      }
      renderImagination();
      renderGrazing();
      renderReaderMystic();
      renderReenactment();
      renderMysteryAnalysis();
      renderScrollCrafting();
      renderSavantMaterial();
      renderSavantEnhancement();
      renderShamanTerritory();
      renderShamanPicture();
      renderArbiterJurisdiction();
    }

    function renderSavantMaterial() {
      const service = modules['cryptLord.materialProcessingState'];
      if (!service || !state.current?.data) return;
      if (!state.pathwayPool) { loadPathways(); return; }
      const access = service.gate(state.current.data, state.pathwayPool);
      if (!access.unlocked) return;
      const session = service.create(state.current.data, state.pathwayPool);
      const section = element('section', 'crypt-lord-game-shell__pathway-item');
      section.append(
        element('strong', '', '通识者 · 材料与制造工坊'),
        element('p', 'crypt-lord-game-shell__muted',
          `当前可认定 ${session.mode.sources(session.win).length} 个来源，仓库有 ${session.mode.batches(session.data).length} 批材料。`),
        button('打开材料加工', 'crypt-lord-game-shell__small-button', () => {
          void contract.waitGlobalInitialized(SAVANT_MATERIAL_UI_KEY, { timeoutMs: 10000 })
            .then(api => api.open()).catch(error => notify(`打开材料加工失败：${error?.message || error}`, 'error'));
        }),
        button('打开制造工坊', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.workshopUi']?.open();
        }),
      );
      state.modalBody.append(section);
    }

    function renderSavantEnhancement() {
      const service = modules['cryptLord.savantEnhancement'];
      const data = state.current?.data;
      if (!service || !data) return;
      if (!state.pathwayPool) { loadPathways(); return; }
      if (!modules['cryptLord.enhancementState']?.gate(data, state.pathwayPool).unlocked) return;
      const section = element('section', 'crypt-lord-game-shell__pathway-item');
      section.append(
        element('strong', '', '通识者 · 装备强化'),
        element('p', 'crypt-lord-game-shell__muted',
          `模块仓库 ${service.modulesOf(data).length} 个 · 已安装 ${service.modulesOf(data).filter(row => row.安装位置).length} 个。`),
        button('打开装备强化', 'crypt-lord-game-shell__small-button', () => {
          void contract.waitGlobalInitialized(SAVANT_ENHANCEMENT_UI_KEY, { timeoutMs: 10000 })
            .then(api => api.open()).catch(error => notify(`打开装备强化失败：${error?.message || error}`, 'error'));
        }),
      );
      state.modalBody.append(section);
    }

    function renderImagination() {
      if (modules['cryptLord.audienceImaginationUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.audienceImaginationState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.appendChild(button('空想', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.audienceImaginationUi'].open();
        }));
        state.modalBody.appendChild(section);
        return;
      }
      const imagination = modules[IMAGINATION_KEY];
      const data = state.current?.data;
      const pool = state.pathwayPool;
      if (!imagination || !data?.stat_data) return;
      if (!pool) {
        loadPathways();
        state.modalBody.appendChild(element('p', 'crypt-lord-game-shell__muted', '正在读取空想途径库…'));
        return;
      }
      const snapshot = imagination.resolve(pool, data);
      const owner = snapshot.imaginationGate;
      if (!owner.unlocked) return;
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__imagination');
      section.appendChild(element('h3', '', '观众 · 空想'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        `真实序列：${snapshot.real} · 空想等效：序列${owner.rank} · 有效栏位：${owner.slots}`));
      const saved = imagination.stored(data);
      const values = [...saved.slots];
      const preview = element('p', 'crypt-lord-game-shell__muted');
      const fragments = [];
      const updatePreview = () => {
        preview.textContent = `运行期有效序列：${imagination.resolve(pool, data, values).effectiveSequence}`;
        fragments.forEach((label, index) => {
          const canonical = imagination.canonical(pool, values[index], owner.rank);
          label.textContent = `等效片段：${canonical || '未选择或目标档位无世界书条目'}`;
        });
      };
      [1, 2].forEach(index => {
        const select = scrollSelect([
          ['', '清空'],
          ...Object.keys(pool.pathways).filter(pathway => Array.isArray(pool.pathways[pathway]))
            .map(pathway => [pathway, pathway]),
        ], values[index - 1], `空想栏位${index}`);
        select.disabled = index > owner.slots || state.imaginationBusy;
        select.addEventListener('change', () => { values[index - 1] = select.value; updatePreview(); });
        section.appendChild(scrollField(`空想栏位${index}${index > owner.slots ? ' · 序列0解锁，保留旧选择' : ''}`, select));
        const fragment = element('p', 'crypt-lord-game-shell__muted');
        fragments.push(fragment);
        section.appendChild(fragment);
      });
      updatePreview();
      section.appendChild(preview);
      const save = button(state.imaginationBusy ? '保存中…' : '保存空想栏位',
        'crypt-lord-game-shell__dialog-button is-primary', () => { void commitImagination('save', values); });
      save.disabled = state.imaginationBusy || battleLocked(data);
      section.appendChild(save);
      if (owner.rank === 0) {
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          `分离序列1作家特性 · 永久额度 ${saved.used}/2，删除物品不会返还。`));
        const separate = button('分离作家特性', 'crypt-lord-game-shell__dialog-button', () => {
          if (window.confirm(`永久消耗一次分离额度，获得一份作家特性？剩余 ${2 - saved.used} 次。`)) {
            void commitImagination('separate');
          }
        });
        separate.disabled = state.imaginationBusy || saved.used >= 2 ||
          battleLocked(data);
        section.appendChild(separate);
      }
      state.modalBody.appendChild(section);
    }

    async function commitImagination(action, values) {
      if (state.imaginationBusy) return;
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      if (!Number.isInteger(messageId)) return;
      state.imaginationBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再修改空想。');
        const pool = await abilityState.loadPool();
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        const imagination = modules[IMAGINATION_KEY];
        const next = action === 'save'
          ? imagination.save(fresh.data, pool, values, abilityLocked())
          : imagination.separate(fresh.data, pool);
        await store.writeAssistantData(messageId, next);
        state.current.data = next;
        state.pathwayPool = pool;
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: next, source: 'audience-imagination',
        });
        renderLeftPanel();
        notify(action === 'save' ? '空想栏位、有效能力已同步。' : '已获得一份作家特性。', 'success');
      } catch (error) {
        notify(`空想操作失败：${error?.message || error}`, 'error');
      } finally {
        state.imaginationBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function renderGrazing() {
      const grazing = modules[GRAZING_KEY];
      const imagination = modules[IMAGINATION_KEY];
      const data = state.current?.data;
      const pool = state.pathwayPool;
      if (!grazing || !imagination || !data?.stat_data) return;
      if (!pool) { loadPathways(); return; }
      const snapshot = imagination.resolve(pool, data);
      const gate = snapshot.grazingGate;
      if (!gate.unlocked) return;
      const souls = grazing.soulsOf(data);
      const names = Object.keys(souls).filter(name => name !== '$meta' && record(souls[name]));
      const active = snapshot.grazed.map(row => row.name);
      const rosterUi = modules['cryptLord.grazingUi'];
      if (rosterUi && !battleLocked(data)) {
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.append(element('h3', '', '秘祈人 · 放牧名册'),
          element('p', 'crypt-lord-game-shell__muted',
            `灵魂 ${names.length}/${grazing.capacity(gate.rank)} · 激活 ${active.length}/${grazing.activeCap(gate.rank)}`),
          button('打开放牧名册', 'crypt-lord-game-shell__dialog-button', () => {
            closeModal();
            void rosterUi.open();
          }));
        state.modalBody.appendChild(section);
        return;
      }
      const storedActive = grazing.namesOf(data, '激活灵魂');
      const dormant = grazing.namesOf(data, '休眠灵魂');
      const ordered = [...new Set([...storedActive, ...dormant, ...names])];
      if (!state.grazingDraft || state.grazingDraft.messageId !== state.current.message_id) {
        state.grazingDraft = { messageId: state.current.message_id, names: [...active] };
      }
      const draft = state.grazingDraft.names;
      const battle = personalBattleState.get(data);
      const teamActive = teamBattleState.get(data)?.status === 'active';
      const inBattle = battleLocked(data);
      const locked = state.grazingBusy || state.imaginationBusy || state.battleBusy ||
        inBattle && battle?.status !== 'active';
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__grazing');
      section.appendChild(element('h3', '', '秘祈人 · 放牧'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        `真实序列：${snapshot.real} · 灵魂 ${names.length}/${grazing.capacity(gate.rank)} · 激活 ${active.length}/${grazing.activeCap(gate.rank)} · 休眠 ${dormant.length + storedActive.filter(name => !active.includes(name)).length}`));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        `运行期有效序列：${snapshot.effectiveSequence}`));
      const list = element('div', 'crypt-lord-game-shell__scroll-list');
      ordered.forEach(name => {
        const soul = souls[name];
        const row = element('div', 'crypt-lord-game-shell__scroll-row crypt-lord-game-shell__grazing-row');
        const input = element('input');
        input.type = 'checkbox';
        input.checked = draft.includes(name);
        input.disabled = locked;
        input.addEventListener('change', () => {
          if (input.checked) {
            if (draft.length >= grazing.activeCap(gate.rank)) {
              input.checked = false;
              notify(`当前只能激活 ${grazing.activeCap(gate.rank)} 个灵魂`, 'warning');
              return;
            }
            draft.push(name);
          } else draft.splice(draft.indexOf(name), 1);
        });
        const detail = element('label', 'crypt-lord-game-shell__grazing-detail');
        detail.appendChild(input);
        detail.append(element('strong', '', name),
          element('span', 'crypt-lord-game-shell__muted',
            `${soul.当前序列 || '未知序列'} · ${soul.$放牧来源 || '人物认证'} · ${active.includes(name) ? '已激活' : '休眠 / 未激活'}`));
        const release = button('释放', 'crypt-lord-game-shell__small-button', () => {
          if (window.confirm(`永久释放“${name}”的灵魂及其能力？此操作不可撤销。`)) {
            void commitGrazing('release', name);
          }
        });
        release.disabled = locked || inBattle;
        row.append(detail, release);
        list.appendChild(row);
      });
      section.appendChild(list);
      if (!names.length) section.appendChild(element('p', 'crypt-lord-game-shell__muted', '尚未放牧灵魂。'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        teamActive ? '多人战斗中，请在战术阶段切换激活组合。'
          : inBattle ? `战斗中切换组合消耗 ${grazing.switchCost(data, state.pathwayPool)} 点灵性；仅玩家回合可切换。`
          : '未激活灵魂保留在名册；场外更换组合不消耗灵性。'));
      const actions = element('div', 'crypt-lord-game-shell__scroll-actions');
      const save = button(inBattle ? '切换激活组合' : '保存激活组合',
        'crypt-lord-game-shell__dialog-button is-primary', () => {
          void commitGrazing('save', [...state.grazingDraft.names]);
        });
      save.disabled = locked || (inBattle && battle?.currentTurn !== 'player');
      actions.appendChild(save);
      section.appendChild(actions);
      if (!inBattle) {
        const candidates = grazing.candidates(data, pool);
        const select = scrollSelect([['', '选择人物'], ...candidates.map(row =>
          [row.name, `${row.name} · ${row.sequence} · ${row.relationship || '未知关系'}`])],
        state.grazingCandidate, '待认证人物');
        select.disabled = locked;
        select.addEventListener('change', () => { state.grazingCandidate = select.value; });
        section.appendChild(scrollField('认证新灵魂', select));
        const certify = button(state.grazingBusy ? '认证中…' : '开始认证',
          'crypt-lord-game-shell__dialog-button', () => { void commitGrazing('certify', select.value); });
        certify.disabled = locked || !candidates.length || names.length >= grazing.capacity(gate.rank);
        section.appendChild(certify);
        if (!candidates.length) section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          '候选须同时存在于人物关系和 NPC 客观记录，且位阶不高于玩家。'));
      }
      if (state.grazingResult) section.appendChild(element('p', 'crypt-lord-game-shell__muted', state.grazingResult));
      state.modalBody.appendChild(section);
    }

    async function commitGrazing(action, payload) {
      if (state.grazingBusy || !Number.isInteger(state.current?.message_id)) return;
      const token = state.chatToken;
      const messageId = state.current.message_id;
      state.grazingBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        const grazing = modules[GRAZING_KEY];
        if (battleLocked(original.data) && original.data.cryptLord?.personalBattle?.status !== 'active')
          throw new Error('请在战术阶段切换组合，结束并结算战斗后才能认证或释放灵魂。');
        const pool = await abilityState.loadPool();
        const inBattle = personalBattleState.get(original.data)?.status === 'active';
        if (inBattle && action !== 'save') throw new Error('战斗中不能认证或释放灵魂');
        let verdict = null;
        if (action === 'certify') {
          const host = await contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
          const messages = await host.getChatMessages(`0-${messageId}`);
          const evidence = (Array.isArray(messages) ? messages : [])
            .filter(row => row && Number(row.message_id) <= messageId &&
              ['assistant', 'user'].includes(row.role))
            .slice(-24).map(row => `#${row.message_id} ${row.role}\n${String(row.message || '').slice(-4000)}`)
            .join('\n\n');
          verdict = await grazing.certify(original.data, pool, payload, evidence || original.message);
          if (!verdict.ok) {
            state.grazingResult = `认证不通过：${verdict.reason}`;
            notify(state.grazingResult, 'warning');
            return;
          }
        }
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        const next = action === 'certify'
          ? grazing.capture(fresh.data, pool, payload, verdict, abilityLocked())
          : action === 'release' ? grazing.release(fresh.data, pool, payload, abilityLocked())
            : grazing.save(fresh.data, pool, payload, abilityLocked(), inBattle);
        const guard = () => !state.disposed && token === state.chatToken && state.current?.message_id === messageId;
        const saved = await store.writeAssistantData(messageId, next, 'affected', async () => {
          const current = await store.readMessage(messageId);
          if (!guard() || JSON.stringify(current) !== JSON.stringify(original))
            throw Error('楼层正文、变量或聊天已变化，未写入');
        }, guard, { rulePool: abilityState.assertPool ? pool : undefined });
        if (!guard()) return;
        state.current.data = saved;
        state.pathwayPool = pool;
        state.grazingDraft = null;
        state.grazingCandidate = '';
        state.grazingResult = action === 'certify' ? `认证通过：${verdict.reason}`
          : action === 'release' ? `已永久释放“${payload}”。` : '激活组合已同步。';
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: saved, source: 'grazing',
        });
        renderLeftPanel();
        notify(state.grazingResult, 'success');
      } catch (error) {
        state.grazingResult = `放牧操作失败：${error?.message || error}`;
        notify(state.grazingResult, 'error');
      } finally {
        state.grazingBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function renderReaderMystic() {
      if (modules['cryptLord.readerMysticUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.readerRosterState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.appendChild(button('秘术强化与解析学习', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.readerMysticUi'].open();
        }));
        state.modalBody.appendChild(section);
        return;
      }
      const reader = modules[READER_MYSTIC_KEY];
      const data = state.current?.data;
      const pool = state.pathwayPool;
      if (!reader || !data?.stat_data) return;
      if (!pool) { loadPathways(); return; }
      const owner = reader.gate(data, pool);
      if (!owner.unlocked) return;
      const locked = state.readerBusy || state.imaginationBusy ||
        battleLocked(data);
      const saved = reader.configs(data);
      const entries = reader.entries(data);
      if (!state.readerDraft || state.readerDraft.messageId !== state.current.message_id) {
        state.readerDraft = { messageId: state.current.message_id, configs: {} };
      }
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__reader');
      section.appendChild(element('h3', '', '阅读者 · 秘术强化'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        `有效序列：${owner.viaTitle ? '上帝' : `序列${owner.rank}`} · 基础${owner.basePoints}点 + 学习${owner.learningPoints}点 · 每个秘术额度${owner.points}点 · 秘术${owner.slots}栏 · 学习${owner.learningSlots}栏`));
      const learningSlot = Math.min(owner.learningSlots, Math.max(1, state.readerLearningSlot));
      state.readerLearningSlot = learningSlot;
      section.appendChild(element('h3', '', '解析和学习'));
      const learningSelect = scrollSelect(Array.from({ length: owner.learningSlots }, (_, index) => {
        const entry = entries[index + 1];
        return [String(index + 1), `学习栏位${index + 1}${entry?.已认定 ? ` · ${entry.已认定.目标} +${entry.已认定.奖励点数}点` : ''}${entry?.进行中 ? ' · 进行中' : ''}`];
      }), String(learningSlot), '学习栏位');
      learningSelect.disabled = locked;
      learningSelect.addEventListener('change', () => {
        state.readerLearningSlot = Number(learningSelect.value);
        state.readerCandidate = '';
        renderPathwayPlay();
      });
      section.appendChild(scrollField('学习目标栏位', learningSelect));
      const entry = entries[learningSlot] || {};
      if (entry.已认定) section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        `已认定：${entry.已认定.目标} · ${entry.已认定.学习序列} · +${entry.已认定.奖励点数}点 · ${entry.已认定.认定理由 || '无说明'}`));
      if (entry.进行中) {
        section.appendChild(element('p', '', `进行中：${entry.进行中.目标} · ${entry.进行中.学习序列}`));
        if (entry.进行中.上次失败原因) section.appendChild(element('p', 'crypt-lord-game-shell__scroll-warning',
          `上次认定：${entry.进行中.上次失败原因}`));
        const pendingActions = element('div', 'crypt-lord-game-shell__scroll-actions');
        const recognize = button(state.readerBusy ? '认定中…' : '认定已完成学习',
          'crypt-lord-game-shell__dialog-button is-primary', () => {
            void commitReaderMystic('certify', learningSlot);
          });
        recognize.disabled = locked;
        const cancel = button('取消进行中任务', 'crypt-lord-game-shell__small-button', () => {
          if (window.confirm(`取消学习栏位${learningSlot}的进行中任务？已认定记录会保留。`)) {
            void commitReaderMystic('cancel', learningSlot);
          }
        });
        cancel.disabled = locked;
        pendingActions.append(recognize, cancel);
        section.appendChild(pendingActions);
      }
      const candidates = reader.candidates(data, pool, learningSlot);
      const candidateSelect = scrollSelect([['', '选择人物与序列'], ...candidates.map((row, index) =>
        [String(index), `${row.目标} · ${row.学习序列} · 好感${row.好感度} · +${row.序列等级 <= 0 ? 4 : row.序列等级 < 2 ? 3 : row.序列等级 <= 3 ? 2 : 1}点`])],
      state.readerCandidate, '学习候选');
      candidateSelect.disabled = locked;
      candidateSelect.addEventListener('change', () => { state.readerCandidate = candidateSelect.value; });
      section.appendChild(scrollField('目标人物及途径', candidateSelect));
      const start = button('开始解析和学习', 'crypt-lord-game-shell__dialog-button', () => {
        const picked = candidates[Number(candidateSelect.value)];
        if (!picked || candidateSelect.value === '') return;
        if (window.confirm(`开始学习“${picked.目标}”的“${picked.学习序列}”？请在后续正文完成学习，再进行认定。`)) {
          void commitReaderMystic('start', { slot: learningSlot, target: picked });
        }
      });
      start.disabled = locked || !candidates.length;
      section.appendChild(start);
      if (!candidates.length) section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        '候选须在关系和 NPC 客观记录中存在，好感高于80、非阅读者途径且不低于你的位阶；已认定栏位只能换更高序列。'));
      if (Object.keys(entries).some(index => Number(index) > owner.learningSlots)) section.appendChild(
        element('p', 'crypt-lord-game-shell__scroll-warning', '高阶学习记录已保留，但当前位阶不计入点数。'));

      section.appendChild(element('h3', '', '秘术栏位'));
      const editSlot = Math.min(owner.slots, Math.max(1, state.readerEditSlot));
      state.readerEditSlot = editSlot;
      const slotSelect = scrollSelect(Array.from({ length: owner.slots }, (_, index) =>
        [String(index + 1), `秘术栏位${index + 1}${saved[index + 1] ? ` · ${saved[index + 1].名称}` : ' · 未保存'}`]),
      String(editSlot), '秘术栏位');
      slotSelect.disabled = locked;
      slotSelect.addEventListener('change', () => {
        state.readerEditSlot = Number(slotSelect.value);
        renderPathwayPlay();
      });
      section.appendChild(scrollField('编辑栏位', slotSelect));
      if (!state.readerDraft.configs[editSlot]) {
        state.readerDraft.configs[editSlot] = reader.normalize(saved[editSlot] || reader.defaultConfig(editSlot), editSlot);
      }
      const draft = state.readerDraft.configs[editSlot];
      const fields = element('div', 'crypt-lord-game-shell__reader-fields');
      const preview = element('p', 'crypt-lord-game-shell__muted');
      const save = button('保存并同步', 'crypt-lord-game-shell__dialog-button is-primary', () => {
        void commitReaderMystic('save', { slot: editSlot, config: structuredClone(draft) });
      });
      save.disabled = locked;
      const refreshPreview = () => {
        const normalized = reader.normalize(draft, editSlot);
        try {
          const check = reader.validate(data, pool, editSlot, normalized);
          const ability = reader.build(check.config, editSlot, owner.rank);
          preview.textContent = `秘术点 ${check.points}/${owner.points} · ${normalized.流派 === 'heal' ? `治疗 ${ability.healAmt} ${normalized.治疗属性}` : `威力 ${ability.power}`} · 消耗 ${ability.cost.amount} ${normalized.消耗属性}`;
          preview.className = 'crypt-lord-game-shell__muted';
          save.disabled = locked;
        } catch (error) {
          preview.textContent = `秘术点 ${reader.points(normalized, editSlot)}/${owner.points} · ${error.message}`;
          preview.className = 'crypt-lord-game-shell__scroll-warning';
          save.disabled = true;
        }
      };
      const field = (label, key, choices, multiline = false) => {
        const control = choices ? scrollSelect(choices, String(draft[key]), label)
          : element(multiline ? 'textarea' : 'input', 'crypt-lord-game-shell__settings-input');
        if (!choices) {
          control.value = draft[key];
          control.maxLength = multiline ? 120 : 30;
          if (multiline) control.rows = 2;
        }
        control.disabled = locked;
        control.addEventListener(choices ? 'change' : 'input', () => {
          draft[key] = ['强度档', '消耗档', '范围半径'].includes(key) ? Number(control.value) : control.value;
          refreshPreview();
          if (key === '流派' || key === '目标模式' || key === '施法中心') {
            const next = reader.normalize(draft, editSlot);
            Object.assign(draft, next);
            updateVisibility();
          }
        });
        const wrapper = scrollField(label, control);
        wrapper.dataset.readerField = key;
        fields.appendChild(wrapper);
        return wrapper;
      };
      field('名称', '名称');
      field('描述', '描述', null, true);
      field('流派', '流派', [['damage', '伤害'], ['heal', '治疗']]);
      field('目标模式', '目标模式', [['single', '单体'], ['group', '群体']]);
      field('施法中心', '施法中心', [['target', '点选目标'], ['self', '自身']]);
      field('伤害类型', '伤害类型', [['physical', '物理'], ['mystical', '神秘'], ['mental', '精神'], ['mixed', '混合']]);
      field('治疗属性', '治疗属性', ['活力', '敏捷', '灵性', '理智', '人性'].map(value => [value, value]));
      field('强度档', '强度档', [0, 1, 2, 3, 4].map(value => [String(value), `第${value + 1}档 · ${value * 2}点`]));
      field('消耗属性', '消耗属性', ['活力', '敏捷', '灵性', '理智', '人性'].map(value => [value, value]));
      field('消耗档', '消耗档', [[0, '15% · 0点'], [1, '10% · 1点'], [2, '5% · 3点'], [3, '无消耗 · 6点']]);
      field('射程', '射程', [['1', '1格'], ['3', '3格'], ['5', '5格'], ['7', '7格'], ['global', '全图']]);
      field('范围半径', '范围半径', [[1, '半径1 · 2点'], [2, '半径2 · 4点'], [3, '半径3 · 6点']]);
      [0, 1].forEach(index => {
        const effect = draft.状态效果[index];
        const effectFields = element('div', 'crypt-lord-game-shell__reader-effect');
        effectFields.appendChild(element('strong', '', `状态效果${index + 1}`));
        const effectField = (label, key, choices) => {
          const control = scrollSelect(choices, String(effect[key]), label);
          control.disabled = locked;
          control.addEventListener('change', () => {
            effect[key] = ['持续', '强度档'].includes(key) ? Number(control.value) : control.value;
            refreshPreview();
            updateVisibility();
          });
          const wrapper = scrollField(label, control);
          wrapper.dataset.readerEffectField = key;
          effectFields.appendChild(wrapper);
        };
        effectField('类型', '类型', [['', '不启用'], ['buff', '增益'], ['debuff', '减益'], ['poison', '中毒'], ['regen', '再生']]);
        effectField('作用参数', '属性', [['attack', '攻击'], ['defense', '防御'], ['speed', '速度']]);
        effectField('资源属性', '资源属性', ['活力', '敏捷', '灵性', '理智', '人性'].map(value => [value, value]));
        effectField('状态目标', '目标', [['hit', '命中者'], ['self', '自身']]);
        effectField('持续', '持续', [[1, '1回合'], [2, '2回合'], [3, '3回合']]);
        effectField('强度', '强度档', [[0, '低 · 0点'], [1, '中 · 2点'], [2, '高 · 4点']]);
        fields.appendChild(effectFields);
      });
      const updateVisibility = () => {
        fields.querySelector('[data-reader-field="施法中心"] select').value = draft.施法中心;
        fields.querySelector('[data-reader-field="伤害类型"]').hidden = draft.流派 !== 'damage';
        fields.querySelector('[data-reader-field="治疗属性"]').hidden = draft.流派 !== 'heal';
        fields.querySelector('[data-reader-field="射程"]').hidden = draft.施法中心 === 'self';
        fields.querySelector('[data-reader-field="范围半径"]').hidden = draft.目标模式 !== 'group';
        fields.querySelectorAll('.crypt-lord-game-shell__reader-effect').forEach((row, index) => {
          const type = draft.状态效果[index].类型;
          row.querySelector('[data-reader-effect-field="属性"]').hidden = !['buff', 'debuff'].includes(type);
          row.querySelector('[data-reader-effect-field="资源属性"]').hidden = !['poison', 'regen'].includes(type);
        });
      };
      section.appendChild(fields);
      updateVisibility();
      refreshPreview();
      section.appendChild(preview);
      const actions = element('div', 'crypt-lord-game-shell__scroll-actions');
      actions.appendChild(save);
      if (saved[editSlot]) {
        const remove = button('删除此秘术', 'crypt-lord-game-shell__small-button', () => {
          if (window.confirm(`删除秘术栏位${editSlot}的“${saved[editSlot].名称}”？`)) {
            void commitReaderMystic('remove', editSlot);
          }
        });
        remove.disabled = locked;
        actions.appendChild(remove);
      }
      section.appendChild(actions);
      if (Object.keys(saved).some(index => Number(index) > owner.slots)) section.appendChild(
        element('p', 'crypt-lord-game-shell__scroll-warning', '高阶秘术配置已保留，但当前位阶不投影。'));
      if (state.readerResult) section.appendChild(element('p', 'crypt-lord-game-shell__muted', state.readerResult));
      state.modalBody.appendChild(section);
    }

    async function commitReaderMystic(action, payload) {
      if (state.readerBusy || !Number.isInteger(state.current?.message_id)) return;
      const token = state.chatToken;
      const messageId = state.current.message_id;
      state.readerBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再编辑秘术或学习任务。');
        const reader = modules[READER_MYSTIC_KEY];
        const pool = await abilityState.loadPool();
        let certification = null;
        if (action === 'certify') {
          const host = await contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
          const messages = await host.getChatMessages(`0-${messageId}`);
          const evidence = (Array.isArray(messages) ? messages : [])
            .filter(row => row && Number(row.message_id) <= messageId &&
              ['assistant', 'user'].includes(row.role))
            .slice(-24).map(row => `#${row.message_id} ${row.role}\n${String(row.message || '').slice(-4000)}`)
            .join('\n\n');
          certification = await reader.certify(original.data, pool, payload, evidence || original.message);
        }
        if (state.modal?.dataset.open !== 'true' || state.modalTitle?.textContent !== '途径专属玩法') {
          throw new Error('途径窗口已关闭，本次操作已取消');
        }
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        const next = action === 'save'
          ? reader.save(fresh.data, pool, payload.slot, payload.config)
          : action === 'remove' ? reader.remove(fresh.data, pool, payload)
            : action === 'start' ? reader.start(fresh.data, pool, payload.slot, payload.target)
              : action === 'cancel' ? reader.cancel(fresh.data, payload)
                : reader.adjudicate(fresh.data, pool, payload,
                  certification.target, certification.verdict);
        await store.writeAssistantData(messageId, next);
        state.current.data = next;
        state.pathwayPool = pool;
        state.readerDraft = null;
        state.readerCandidate = '';
        state.readerResult = action === 'certify'
          ? `学习认定${certification.verdict.ok ? '通过' : '不通过'}：${certification.verdict.reason}`
          : action === 'save' ? '秘术已保存并同步到序列能力。'
            : action === 'remove' ? '秘术已删除。'
              : action === 'start' ? '学习目标已保存，请在正文完成学习后认定。' : '进行中任务已取消。';
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: next, source: 'reader-mystic',
        });
        renderLeftPanel();
        notify(state.readerResult, action === 'certify' && !certification.verdict.ok ? 'warning' : 'success');
      } catch (error) {
        state.readerResult = `秘术操作失败：${error?.message || error}`;
        notify(state.readerResult, 'error');
      } finally {
        state.readerBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function renderReenactment() {
      if (modules['cryptLord.mysteryRosterUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.mysteryRosterState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.appendChild(button('神秘再现知识与法术', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.mysteryRosterUi'].open();
        }));
        state.modalBody.appendChild(section);
        return;
      }
      const reenact = modules[REENACTMENT_KEY];
      const reader = modules[READER_MYSTIC_KEY];
      const data = state.current?.data;
      const pool = state.pathwayPool;
      if (!reenact || !reader || !data?.stat_data) return;
      if (!pool) { loadPathways(); return; }
      const owner = reenact.gate(data, pool);
      if (!owner.unlocked) return;
      const locked = state.reenactBusy || battleLocked(data);
      const saved = reenact.configs(data);
      if (!state.reenactDraft || state.reenactDraft.messageId !== state.current.message_id) {
        state.reenactDraft = { messageId: state.current.message_id, configs: {},
          name: '', content: '', replacementId: '' };
      }
      const draftState = state.reenactDraft;
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__reenact');
      section.appendChild(element('h3', '', '窥秘人 · 神秘再现'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        `有效序列：${owner.viaTitle ? '知识之妖' : `序列${owner.rank}`} · 知识点${owner.points} · 法术${owner.slots}栏 · 档案容量${owner.capacity}条`));
      const archive = reenact.knowledge(data);
      const active = new Set(owner.active.map(row => row.ID));
      section.appendChild(element('h3', '', `知识档案 ${archive.length}/${owner.capacity}`));
      const archiveList = element('div', 'crypt-lord-game-shell__scroll-list');
      for (const row of archive) {
        const item = element('div', 'crypt-lord-game-shell__scroll-row');
        const description = element('div');
        description.append(element('strong', '', `${row.名称} · ${row.总点数}点 ${active.has(row.ID) ? '' : '（降档保留）'}`),
          element('span', 'crypt-lord-game-shell__muted', row.内容),
          element('small', 'crypt-lord-game-shell__muted', `${row.涉及位阶档} · ${row.历史年代档}`));
        const remove = button('删除', 'crypt-lord-game-shell__small-button', () => {
          if (window.confirm(`删除知识“${row.名称}”？知识点会重算，但已解锁的原著法术仍保留。`)) {
            void commitReenactment('delete-knowledge', row.ID);
          }
        });
        remove.disabled = locked;
        item.append(description, remove);
        archiveList.appendChild(item);
      }
      section.appendChild(archiveList);
      if (!archive.length) section.appendChild(element('p', 'crypt-lord-game-shell__muted', '尚无认证知识。'));
      const unlocked = reenact.catalog.filter(row => Object.hasOwn(reenact.ledger(data), row.id));
      const entryLabels = { 'battle-skill': '序列能力', auxiliary: '辅助能力',
        'field-effect': '战术场地效果', 'mythic-form': '战术形态',
        'turn-skip': '战术操控', exile: '战术放逐', environment: '战术环境' };
      section.appendChild(element('h3', '', `已解锁原著法术 ${unlocked.length}/${reenact.catalog.length}`));
      const catalog = element('div', 'crypt-lord-game-shell__scroll-list');
      for (const row of unlocked) {
        const item = element('div', 'crypt-lord-game-shell__scroll-row');
        const source = reenact.ledger(data)[row.id]?.来源知识ID;
        item.appendChild(element('span', '', `${row.battleName} · ${row.source} · ${entryLabels[row.kind] || '战术能力'}${source && !archive.some(entry => entry.ID === source) ? ' · 来源知识已删' : ''}`));
        catalog.appendChild(item);
      }
      section.appendChild(catalog);
      section.appendChild(element('h3', '', '提交知识认证'));
      const name = element('input', 'crypt-lord-game-shell__settings-input');
      name.maxLength = 80; name.value = draftState.name; name.disabled = locked;
      const updateCertify = () => {
        certify.disabled = locked || !draftState.name.trim() || !draftState.content.trim() ||
          archive.length >= owner.capacity && !draftState.replacementId;
      };
      name.addEventListener('input', () => { draftState.name = name.value; updateCertify(); });
      section.appendChild(scrollField('知识名称', name));
      const content = element('textarea', 'crypt-lord-game-shell__settings-input');
      content.rows = 4; content.maxLength = 2000; content.value = draftState.content; content.disabled = locked;
      content.addEventListener('input', () => { draftState.content = content.value; updateCertify(); });
      section.appendChild(scrollField('完整、单一的知识内容', content));
      if (archive.length >= owner.capacity) {
        const replace = scrollSelect([['', '选择新增知识要替换的记录'], ...archive.map(row =>
          [row.ID, `${row.名称} · ${row.总点数}点`])], draftState.replacementId, '替换记录');
        replace.disabled = locked;
        replace.addEventListener('change', () => { draftState.replacementId = replace.value; updateCertify(); });
        section.appendChild(scrollField('档案已满时替换', replace));
      }
      const certify = button(state.reenactBusy ? '认证中…' : '提交认证',
        'crypt-lord-game-shell__dialog-button is-primary', () => {
          void commitReenactment('certify', { name: draftState.name, content: draftState.content,
            replacementId: draftState.replacementId });
        });
      updateCertify();
      section.appendChild(certify);
      section.appendChild(element('h3', '', '创造魔法或巫术'));
      const editSlot = Math.min(owner.slots, Math.max(1, state.reenactSlot));
      state.reenactSlot = editSlot;
      const select = scrollSelect(Array.from({ length: owner.slots }, (_, index) =>
        [String(index + 1), `法术栏位${index + 1}${saved[index + 1] ? ` · ${saved[index + 1].名称}` : ' · 未保存'}`]),
      String(editSlot), '法术栏位');
      select.disabled = locked;
      select.addEventListener('change', () => { state.reenactSlot = Number(select.value); renderPathwayPlay(); });
      section.appendChild(scrollField('编辑栏位', select));
      if (!draftState.configs[editSlot]) draftState.configs[editSlot] =
        reader.normalize(saved[editSlot] || reenact.defaultConfig(editSlot), editSlot);
      const draft = draftState.configs[editSlot];
      const fields = element('div', 'crypt-lord-game-shell__reader-fields');
      const preview = element('p', 'crypt-lord-game-shell__muted');
      const save = button('保存并同步', 'crypt-lord-game-shell__dialog-button is-primary', () => {
        void commitReenactment('save', { slot: editSlot, config: structuredClone(draft) });
      });
      const refreshPreview = () => {
        try {
          const cfg = reenact.validate(data, pool, editSlot, draft);
          const built = reader.build(cfg, editSlot, owner.rank);
          preview.textContent = `法术点 ${reader.points(cfg, editSlot)}/${owner.points} · ${cfg.流派 === 'heal' ? `治疗 ${built.healAmt} ${cfg.治疗属性}` : `威力 ${built.power}`} · 消耗 ${built.cost.amount} ${cfg.消耗属性}`;
          preview.className = 'crypt-lord-game-shell__muted';
          save.disabled = locked;
        } catch (error) {
          preview.textContent = `法术点 ${reader.points(draft, editSlot)}/${owner.points} · ${error.message}`;
          preview.className = 'crypt-lord-game-shell__scroll-warning';
          save.disabled = true;
        }
      };
      const field = (label, key, choices, multiline = false) => {
        const control = choices ? scrollSelect(choices, String(draft[key]), label)
          : element(multiline ? 'textarea' : 'input', 'crypt-lord-game-shell__settings-input');
        if (!choices) { control.value = draft[key]; control.maxLength = multiline ? 120 : 30; }
        control.disabled = locked;
        control.addEventListener(choices ? 'change' : 'input', () => {
          draft[key] = ['强度档', '消耗档', '范围半径'].includes(key) ? Number(control.value) : control.value;
          if (key === '流派' || key === '目标模式' || key === '施法中心') {
            Object.assign(draft, reader.normalize(draft, editSlot));
            updateVisibility();
          }
          refreshPreview();
        });
        const wrapper = scrollField(label, control);
        wrapper.dataset.readerField = key;
        fields.appendChild(wrapper);
      };
      field('名称', '名称'); field('描述', '描述', null, true);
      field('流派', '流派', [['damage', '伤害'], ['heal', '治疗']]);
      field('目标模式', '目标模式', [['single', '单体'], ['group', '群体']]);
      field('施法中心', '施法中心', [['target', '点选目标'], ['self', '自身']]);
      field('伤害类型', '伤害类型', [['physical', '物理'], ['mystical', '神秘'], ['mental', '精神'], ['mixed', '混合']]);
      field('治疗属性', '治疗属性', ['活力', '敏捷', '灵性', '理智', '人性'].map(value => [value, value]));
      field('强度档', '强度档', [0, 1, 2, 3, 4].map(value => [String(value), `第${value + 1}档 · ${value * 2}点`]));
      field('消耗属性', '消耗属性', ['活力', '敏捷', '灵性', '理智', '人性'].map(value => [value, value]));
      field('消耗档', '消耗档', [[0, '15% · 0点'], [1, '10% · 1点'], [2, '5% · 3点'], [3, '无消耗 · 6点']]);
      field('射程', '射程', [['1', '1格'], ['3', '3格'], ['5', '5格'], ['7', '7格'], ['global', '全图']]);
      field('范围半径', '范围半径', [[1, '半径1 · 2点'], [2, '半径2 · 4点'], [3, '半径3 · 6点']]);
      for (let index = 0; index < 2; index++) {
        const effect = draft.状态效果[index];
        const box = element('div', 'crypt-lord-game-shell__reader-effect');
        box.appendChild(element('strong', '', `状态效果${index + 1}`));
        const effectField = (label, key, choices) => {
          const control = scrollSelect(choices, String(effect[key]), label);
          control.disabled = locked;
          control.addEventListener('change', () => {
            effect[key] = ['持续', '强度档'].includes(key) ? Number(control.value) : control.value;
            updateVisibility(); refreshPreview();
          });
          const wrapper = scrollField(label, control);
          wrapper.dataset.readerEffectField = key;
          box.appendChild(wrapper);
        };
        effectField('类型', '类型', [['', '不启用'], ['buff', '增益'], ['debuff', '减益'], ['poison', '中毒'], ['regen', '再生']]);
        effectField('作用参数', '属性', [['attack', '攻击'], ['defense', '防御'], ['speed', '速度']]);
        effectField('资源属性', '资源属性', ['活力', '敏捷', '灵性', '理智', '人性'].map(value => [value, value]));
        effectField('状态目标', '目标', [['hit', '命中者'], ['self', '自身']]);
        effectField('持续', '持续', [[1, '1回合'], [2, '2回合'], [3, '3回合']]);
        effectField('强度', '强度档', [[0, '低 · 0点'], [1, '中 · 2点'], [2, '高 · 4点']]);
        fields.appendChild(box);
      }
      const updateVisibility = () => {
        fields.querySelector('[data-reader-field="施法中心"] select').value = draft.施法中心;
        fields.querySelector('[data-reader-field="伤害类型"]').hidden = draft.流派 !== 'damage';
        fields.querySelector('[data-reader-field="治疗属性"]').hidden = draft.流派 !== 'heal';
        fields.querySelector('[data-reader-field="射程"]').hidden = draft.施法中心 === 'self';
        fields.querySelector('[data-reader-field="范围半径"]').hidden = draft.目标模式 !== 'group';
        fields.querySelectorAll('.crypt-lord-game-shell__reader-effect').forEach((box, index) => {
          const type = draft.状态效果[index].类型;
          box.querySelector('[data-reader-effect-field="属性"]').hidden = !['buff', 'debuff'].includes(type);
          box.querySelector('[data-reader-effect-field="资源属性"]').hidden = !['poison', 'regen'].includes(type);
        });
      };
      section.appendChild(fields);
      updateVisibility(); refreshPreview();
      section.appendChild(preview);
      const actions = element('div', 'crypt-lord-game-shell__scroll-actions');
      actions.appendChild(save);
      if (saved[editSlot]) {
        const remove = button('删除此法术', 'crypt-lord-game-shell__small-button', () => {
          if (window.confirm(`删除“${saved[editSlot].名称}”？`)) void commitReenactment('remove', editSlot);
        });
        remove.disabled = locked; actions.appendChild(remove);
      }
      section.appendChild(actions);
      if (Object.keys(saved).some(index => Number(index) > owner.slots)) section.appendChild(
        element('p', 'crypt-lord-game-shell__scroll-warning', '高阶法术配置已保留，但当前位阶不投影。'));
      if (state.reenactResult) section.appendChild(element('p', 'crypt-lord-game-shell__muted', state.reenactResult));
      state.modalBody.appendChild(section);
    }

    async function commitReenactment(action, payload) {
      if (state.reenactBusy || !Number.isInteger(state.current?.message_id)) return;
      const token = state.chatToken;
      const messageId = state.current.message_id;
      state.reenactBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再修改神秘再现。');
        const reenact = modules[REENACTMENT_KEY];
        const pool = await abilityState.loadPool();
        let verdict = null;
        if (action === 'certify') {
          const host = await contract.waitGlobalInitialized('cryptLord.hostApi', { timeoutMs: 10000 });
          const messages = await host.getChatMessages(`0-${messageId}`);
          const evidence = (Array.isArray(messages) ? messages : [])
            .filter(row => row && Number(row.message_id) <= messageId &&
              ['assistant', 'user'].includes(row.role))
            .slice(-24).map(row => `#${row.message_id} ${row.role}\n${String(row.message || '').slice(-4000)}`).join('\n\n');
          verdict = await reenact.certify(original.data, pool, payload, evidence || original.message);
        }
        if (state.modal?.dataset.open !== 'true' || state.modalTitle?.textContent !== '途径专属玩法') {
          throw new Error('途径窗口已关闭，本次操作已取消');
        }
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        let next;
        if (action === 'certify') {
          const result = reenact.apply(fresh.data, pool, payload, verdict, payload.replacementId);
          if (!result.changed) {
            state.reenactResult = result.message;
            notify(result.message, verdict.ok ? 'info' : 'warning');
            return;
          }
          next = result.data;
          state.reenactResult = result.message;
        } else {
          next = action === 'delete-knowledge' ? reenact.removeKnowledge(fresh.data, pool, payload)
            : action === 'save' ? reenact.save(fresh.data, pool, payload.slot, payload.config)
              : reenact.remove(fresh.data, pool, payload);
          state.reenactResult = action === 'save' ? '法术已保存并同步。'
            : action === 'remove' ? '法术已删除。' : '知识已删除，点数已重算。';
        }
        await store.writeAssistantData(messageId, next);
        state.current.data = next;
        state.pathwayPool = pool;
        if (action === 'certify') { state.reenactDraft.name = ''; state.reenactDraft.content = ''; }
        if (action === 'save' || action === 'remove') state.reenactDraft.configs = {};
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: next, source: 'mystery-reenactment',
        });
        renderLeftPanel();
        notify(state.reenactResult, 'success');
      } catch (error) {
        state.reenactResult = `神秘再现操作失败：${error?.message || error}`;
        notify(state.reenactResult, 'error');
      } finally {
        state.reenactBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function renderShamanPicture() {
      if (modules['cryptLord.shamanPictureUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.shamanPictureState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.appendChild(button('制造画中人', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.shamanPictureUi'].open();
        }));
        state.modalBody.appendChild(section);
        return;
      }
      const picture = modules[SHAMAN_PICTURE_KEY];
      const data = state.current?.data;
      if (!picture?.gate(data?.stat_data).unlocked) return;
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__picture');
      section.appendChild(element('h3', '', '萨满 · 制造画中人'));
      const rows = picture.records(data);
      const list = element('div', 'crypt-lord-game-shell__scroll-list');
      rows.forEach(row => {
        const item = element('div', 'crypt-lord-game-shell__scroll-row');
        const details = element('div', '');
        details.append(element('strong', '', row.name),
          element('span', 'crypt-lord-game-shell__muted',
            `${row.card.当前序列} · ${row.card.能力体系 || '未知体系'} · 战斗实力100% · 移动力0`),
          element('span', 'crypt-lord-game-shell__muted',
            `活力${row.card.活力} · 敏捷${row.card.敏捷} · 灵性${row.card.灵性} · 理智${row.card.理智} · 人性${row.card.人性} · 运气${row.card.运气}`),
          element('span', 'crypt-lord-game-shell__muted',
            `能力：${row.card.能力清单?.map(ability => ability.名称 || ability.name).join('、') || '无'}`));
        item.appendChild(details);
        list.appendChild(item);
      });
      section.appendChild(list);
      if (!rows.length) section.appendChild(element('p', 'crypt-lord-game-shell__muted', '尚未制造画中人。'));
      const pool = state.pathwayPool;
      if (!pool && !state.pathwayPoolPromise) {
        const token = state.chatToken;
        state.pathwayPoolPromise = abilityState.loadPool().then(value => {
          if (token === state.chatToken) state.pathwayPool = value;
        }).catch(error => notify(`途径库读取失败：${error?.message || error}`, 'error'))
          .finally(() => {
            state.pathwayPoolPromise = null;
            if (token === state.chatToken && state.modal?.dataset.open === 'true' &&
              state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
          });
      }
      const choices = picture.choices(pool, data.stat_data);
      if (choices.length) {
        if (!choices.some(row => row.key === state.picturePathway)) state.picturePathway = choices[0].key;
        const select = scrollSelect(choices.map(row => [row.key, `${row.pathway} · ${row.sequence}`]),
          state.picturePathway, '目标途径');
        select.addEventListener('change', () => { state.picturePathway = select.value; });
        section.appendChild(scrollField('目标途径（位阶固定为当前萨满位阶）', select));
      } else section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        pool ? '当前位阶没有可制造的目标途径。' : '正在读取途径与能力库…'));
      const materials = modules[SCROLL_CRAFTING_KEY]?.materials(data.stat_data) || [];
      const total = materials.reduce((sum, row) => sum +
        Math.min(row.available, Number(state.pictureMaterials[row.key]) || 0) * row.perUnit, 0);
      const locked = state.pictureBusy || battleLocked(data);
      materials.forEach(row => {
        const input = element('input', 'crypt-lord-game-shell__settings-input');
        input.type = 'number'; input.min = '0'; input.max = String(row.available); input.step = '1';
        input.value = String(Math.min(row.available, Number(state.pictureMaterials[row.key]) || 0));
        input.disabled = locked;
        input.addEventListener('change', () => {
          state.pictureMaterials[row.key] = Number(input.value);
          renderPathwayPlay();
        });
        section.appendChild(scrollField(`${row.name} · ${row.type} · 库存${row.available} · 每件${row.perUnit}点`, input));
      });
      section.appendChild(element('p', total >= 10 ? 'crypt-lord-game-shell__muted' : 'crypt-lord-game-shell__scroll-warning',
        `已选 ${total} 点；至少需要 10 点。整件消耗，溢出不返还。`));
      const submit = button(state.pictureBusy ? '制造中…' : '确认消耗并制造',
        'crypt-lord-game-shell__button is-primary', () => {
          void commitShamanPicture(state.picturePathway, { ...state.pictureMaterials });
        });
      submit.disabled = locked || total < 10 || !choices.length;
      section.appendChild(submit);
      state.modalBody.appendChild(section);
    }

    async function commitShamanPicture(key, quantities) {
      if (state.pictureBusy) return;
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      if (!Number.isInteger(messageId)) return;
      state.pictureBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再制造画中人。');
        const picture = modules[SHAMAN_PICTURE_KEY];
        const pool = await abilityState.loadPool();
        const materials = modules[SCROLL_CRAFTING_KEY].materials(original.data.stat_data);
        const total = materials.reduce((sum, row) => sum + (Number(quantities[row.key]) || 0) * row.perUnit, 0);
        if (total < 10) throw new Error('至少需要 10 点材料');
        if (!window.confirm(`消耗所选材料共 ${total} 点，制造画中人？溢出不返还。`)) return;
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        const result = picture.craft(fresh.data, pool, key, quantities);
        await store.writeAssistantData(messageId, result.data);
        state.current.data = result.data;
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: result.data, source: 'shaman-picture',
        });
        state.pictureMaterials = {};
        renderLeftPanel();
        notify(`制造完成：${result.name}`, 'success');
      } catch (error) {
        notify(`画中人制造失败：${error?.message || error}`, 'error');
      } finally {
        state.pictureBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function arbiterDraft() {
      if (!state.arbiterDraft) state.arbiterDraft = {
        baseName: '', baseBoundary: '', issuer: '', position: '', note: '',
        regions: [{ name: '', boundary: '' }],
      };
      return state.arbiterDraft;
    }

    function renderArbiterJurisdiction() {
      if (modules['cryptLord.arbiterJurisdictionUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.arbiterJurisdictionState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.appendChild(button('设定辖区', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.arbiterJurisdictionUi'].open();
        }));
        state.modalBody.appendChild(section);
        return;
      }
      const arbiter = modules[ARBITER_JURISDICTION_KEY];
      const data = state.current?.data;
      if (!arbiter?.gate(data?.stat_data).unlocked) return;
      const value = arbiter.stored(data.stat_data);
      const hasBase = arbiter.hasBase(value);
      const familiar = arbiter.familiarity(data);
      const rankScope = arbiter.scope(arbiter.gate(data.stat_data).rank);
      const draft = arbiterDraft();
      const locked = state.arbiterBusy || battleLocked(data);
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__arbiter');
      section.appendChild(element('h3', '', '仲裁人 · 设定辖区'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted', `当前最大基础范围：${rankScope}`));
      if (hasBase) {
        const base = value.基础辖区;
        section.appendChild(element('p', '', `基础辖区：${base.名称} · ${base.范围档} · ${base.边界描述}`));
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          `设置于 ${base.设置时间 || '未记录'} · ${base.认证理由 || '无认证说明'}`));
        section.appendChild(element('p', familiar.ready ? 'crypt-lord-game-shell__muted' : 'crypt-lord-game-shell__scroll-warning',
          !arbiter.baseAllowed(value, data.stat_data) ? '基础辖区超过当前位阶容量，战斗加成暂停。'
            : familiar.ready ? '已熟悉，基础辖区内六维 +25%。'
              : familiar.reason || `熟悉期剩余 ${arbiter.remainingText(familiar.remaining)}`));
      } else section.appendChild(element('p', 'crypt-lord-game-shell__muted', '尚未设定基础辖区。'));
      if (value?.官方任命) {
        const appointment = value.官方任命;
        section.appendChild(element('p', '', `正式任命：${appointment.任命机关} · ${appointment.职务}`));
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          `${(appointment.行政区列表 || []).map(row => row.名称).join('、')} · ${arbiter.appointmentAllowed(value, data.stat_data) ? '辖区内六维 +50%' : '已超出当前位阶容量'}`));
      }
      const field = (label, key, multiline = false) => {
        const input = element(multiline ? 'textarea' : 'input', 'crypt-lord-game-shell__settings-input');
        if (multiline) input.rows = 2;
        input.value = draft[key];
        input.disabled = locked;
        input.addEventListener('input', () => { draft[key] = input.value; });
        return scrollField(label, input);
      };
      section.appendChild(element('h3', '', '基础辖区'));
      section.append(field('辖区名称', 'baseName'), field('边界描述', 'baseBoundary', true));
      const baseButton = button(hasBase ? '认证并更换辖区' : '认证并设定辖区',
        'crypt-lord-game-shell__button is-primary', () => {
          void commitArbiter('base', { name: draft.baseName, boundary: draft.baseBoundary });
        });
      baseButton.disabled = locked;
      section.appendChild(baseButton);
      section.appendChild(element('p', 'crypt-lord-game-shell__muted',
        '首次设定立即生效；更换后十个游戏日内无加成，旧任命同时清除。'));
      section.appendChild(element('h3', '', '正式任命'));
      section.append(field('任命机关', 'issuer'), field('职务', 'position'),
        field('任命说明', 'note', true));
      const regions = element('div', 'crypt-lord-game-shell__scroll-list');
      draft.regions.forEach((row, index) => {
        const group = element('div', 'crypt-lord-game-shell__arbiter-region');
        const regionField = (label, key) => {
          const input = element(key === 'boundary' ? 'textarea' : 'input',
            'crypt-lord-game-shell__settings-input');
          if (key === 'boundary') input.rows = 2;
          input.value = row[key];
          input.disabled = locked;
          input.addEventListener('input', () => { row[key] = input.value; });
          return scrollField(label, input);
        };
        group.append(regionField(`行政区 ${index + 1} 名称`, 'name'),
          regionField('边界描述', 'boundary'));
        const remove = button('移除此区', 'crypt-lord-game-shell__small-button', () => {
          draft.regions.splice(index, 1);
          renderPathwayPlay();
        });
        remove.disabled = locked || draft.regions.length === 1;
        group.appendChild(remove);
        regions.appendChild(group);
      });
      section.appendChild(regions);
      const actions = element('div', 'crypt-lord-game-shell__scroll-actions');
      const add = button('增加行政区', 'crypt-lord-game-shell__small-button', () => {
        draft.regions.push({ name: '', boundary: '' });
        renderPathwayPlay();
      });
      add.disabled = locked || draft.regions.length >= 5;
      const certify = button('认证正式任命', 'crypt-lord-game-shell__button is-primary', () => {
        void commitArbiter('appointment', { issuer: draft.issuer, position: draft.position,
          note: draft.note, regions: draft.regions.map(row => ({ ...row })) });
      });
      certify.disabled = locked || !hasBase;
      actions.append(add, certify);
      if (value?.官方任命) {
        const clearButton = button('清除任命', 'crypt-lord-game-shell__small-button', () => {
          void commitArbiter('clear');
        });
        clearButton.disabled = locked;
        actions.appendChild(clearButton);
      }
      section.appendChild(actions);
      if (state.arbiterResult) section.appendChild(element('p', 'crypt-lord-game-shell__muted', state.arbiterResult));
      state.modalBody.appendChild(section);
    }

    async function commitArbiter(kind, payload) {
      if (state.arbiterBusy) return;
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      if (!Number.isInteger(messageId)) return;
      state.arbiterBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再变更辖区。');
        const arbiter = modules[ARBITER_JURISDICTION_KEY];
        let verdict = null;
        if (kind === 'base') {
          arbiter.validateBase(original.data, payload.name, payload.boundary);
          verdict = await arbiter.certifyBase(original.data, payload.name, payload.boundary, original.message);
          if (!verdict.ok) throw new Error(`基础辖区未通过认证：${verdict.reason}`);
        } else if (kind === 'appointment') {
          arbiter.validateAppointment(original.data, payload);
          verdict = await arbiter.certifyAppointment(original.data, payload, original.message);
        } else if (kind === 'clear') {
          if (!arbiter.stored(original.data?.stat_data)?.官方任命) throw new Error('任命已不存在');
          if (!window.confirm('确定清除当前正式任命？基础辖区仍会保留。')) return;
        } else throw new Error('未知辖区操作');
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        const result = kind === 'base' ? arbiter.applyBase(fresh.data, payload.name, payload.boundary, verdict)
          : kind === 'appointment' ? arbiter.applyAppointment(fresh.data, payload, verdict)
            : { data: arbiter.clearAppointment(fresh.data) };
        await store.writeAssistantData(messageId, result.data);
        state.current.data = result.data;
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: result.data, source: 'arbiter-jurisdiction',
        });
        if (kind === 'base') {
          arbiterDraft().baseName = '';
          arbiterDraft().baseBoundary = '';
        }
        state.arbiterResult = kind === 'clear' ? '正式任命已清除。'
          : kind === 'appointment' && !result.accepted ? `认证未通过，旧任命已清除：${verdict.reason}`
            : kind === 'appointment' ? `任命认证通过：${verdict.reason}`
              : result.changing ? '辖区已更换，进入十日熟悉期。' : '基础辖区设定成功。';
        notify(state.arbiterResult, result.accepted === false ? 'warning' : 'success');
        renderLeftPanel();
      } catch (error) {
        state.arbiterResult = `辖区操作失败：${error?.message || error}`;
        notify(state.arbiterResult, 'error');
      } finally {
        state.arbiterBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function renderShamanTerritory() {
      if (modules['cryptLord.shamanTerritoryUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.shamanTerritoryState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__scroll');
        section.appendChild(button('领地图腾', 'crypt-lord-game-shell__small-button', () => {
          closeModal();
          void modules['cryptLord.shamanTerritoryUi'].open();
        }));
        state.modalBody.appendChild(section);
        return;
      }
      const shaman = modules[SHAMAN_TERRITORY_KEY];
      const data = state.current?.data;
      if (!shaman?.gate(data?.stat_data).unlocked) return;
      const territory = shaman.stored(data?.stat_data);
      const existing = shaman.hasTerritory(territory);
      const cooldown = shaman.cooldown(data);
      const section = element('section', 'crypt-lord-game-shell__scroll crypt-lord-game-shell__shaman');
      section.appendChild(element('h3', '', '萨满 · 设置领地图腾'));
      section.appendChild(element('p', 'crypt-lord-game-shell__muted', existing
        ? `${territory.图腾位置} · 半径 ${Math.max(Number(territory.领地半径公里), shaman.radius(shaman.gate(data.stat_data).rank))} 公里 · 设置于 ${territory.上次设置时间}`
        : '尚未设置图腾。首次认证不消耗材料。'));
      if (existing && territory.认证理由) section.appendChild(element('p',
        'crypt-lord-game-shell__muted', `认证依据：${territory.认证理由}`));
      if (existing) section.appendChild(element('p',
        cooldown.ready ? 'crypt-lord-game-shell__muted' : 'crypt-lord-game-shell__scroll-warning',
        cooldown.ready ? '可以更换领地，需投入至少 5 点同位阶或更高材料。'
          : cooldown.reason || `冷却剩余 ${shaman.remainingText(cooldown.remaining)}`));
      const place = element('input', 'crypt-lord-game-shell__settings-input');
      place.placeholder = '图腾地点';
      place.value = state.shamanPlace;
      place.disabled = state.shamanBusy;
      place.addEventListener('input', () => { state.shamanPlace = place.value; });
      section.appendChild(scrollField(existing ? '新图腾地点' : '图腾地点', place));
      let totalLabel = null;
      if (existing) {
        const list = element('div', 'crypt-lord-game-shell__scroll-list');
        const rows = shaman.materials(data.stat_data);
        const updateTotal = () => {
          const selected = rows.reduce((sum, item) => sum + Number(state.shamanMaterials[item.key] || 0) * item.perUnit, 0);
          totalLabel.textContent = `当前选择 ${selected} 点${selected > 5 ? `，溢出 ${selected - 5} 点不返还` : ''}`;
        };
        rows.forEach(row => {
          const line = element('label', 'crypt-lord-game-shell__scroll-row');
          const count = element('input', 'crypt-lord-game-shell__settings-input');
          count.type = 'number';
          count.min = '0';
          count.max = String(row.available);
          count.step = '1';
          count.value = String(state.shamanMaterials[row.key] || 0);
          count.disabled = state.shamanBusy || !cooldown.ready;
          count.addEventListener('input', () => {
            state.shamanMaterials[row.key] = count.value;
            updateTotal();
          });
          line.append(element('span', '', `${row.name} · ${row.type} · ${row.item.序列} · 库存 ${row.available} · 每份 ${row.perUnit} 点`), count);
          list.appendChild(line);
        });
        section.appendChild(list);
        if (!rows.length) section.appendChild(element('p', 'crypt-lord-game-shell__scroll-warning',
          '物品栏中没有符合要求的材料。'));
        totalLabel = element('p', 'crypt-lord-game-shell__muted');
        section.appendChild(totalLabel);
        updateTotal();
      }
      const submit = button(existing ? '认证并更换领地' : '认证并设置领地',
        'crypt-lord-game-shell__button is-primary', () => {
          void commitShamanTerritory(place.value, { ...state.shamanMaterials });
        });
      submit.disabled = state.shamanBusy || (existing && !cooldown.ready);
      section.appendChild(submit);
      state.modalBody.appendChild(section);
    }

    async function commitShamanTerritory(place, quantities) {
      if (state.shamanBusy) return;
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      if (!Number.isInteger(messageId)) return;
      state.shamanBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        const shaman = modules[SHAMAN_TERRITORY_KEY];
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再更换图腾。');
        shaman.validate(original.data, place, quantities);
        if (!window.confirm(`请确认已经在“${place.trim()}”完成图腾仪式。认证通过后将写入本楼层变量${shaman.hasTerritory(shaman.stored(original.data.stat_data)) ? '并消耗所选材料' : ''}。`)) return;
        const verdict = await shaman.certify(original.data, place, original.message);
        if (!verdict.ok) throw new Error(`认证未通过：${verdict.reason}`);
        if (token !== state.chatToken || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层正文或变量已变化，请重试');
        const result = shaman.apply(fresh.data, place, quantities, verdict);
        await store.writeAssistantData(messageId, result.data);
        state.current.data = result.data;
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: result.data, source: 'shaman-territory',
        });
        state.shamanPlace = '';
        state.shamanMaterials = {};
        state.arbiterDraft = null;
        state.arbiterResult = '';
        renderLeftPanel();
        notify(result.changing ? '领地已更换，材料已扣除。' : '领地图腾设置成功。', 'success');
      } catch (error) {
        notify(`图腾设置失败：${error?.message || error}`, 'error');
      } finally {
        state.shamanBusy = false;
        if (!state.disposed && token === state.chatToken &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function scrollField(label, control) {
      const field = element('label', 'crypt-lord-game-shell__scroll-field');
      field.append(element('span', '', label), control);
      return field;
    }

    function scrollSelect(options, selected, label) {
      const select = element('select', 'crypt-lord-game-shell__settings-input');
      select.setAttribute('aria-label', label);
      options.forEach(([value, text]) => {
        const option = element('option', '', text);
        option.value = String(value);
        option.selected = String(value) === String(selected);
        select.appendChild(option);
      });
      return select;
    }

    function scrollDraftFrom(template, scroll, stat) {
      return template ? {
        name: String(template.名称 || ''), description: String(template.描述 || ''),
        rank: Number(template.$目标位阶 ?? scroll.rankOf(template.序列)),
        baseEffect: String(template.战斗效果?.基础效果 || scroll.BASE[0]),
        extraEffect: String(template.战斗效果?.额外效果 || ''),
        scope: String(template.战斗效果?.范围 || '单体'),
        enhancements: structuredClone(template.增强档位 || {}),
      } : {
        name: '', description: '', rank: scroll.ranksFor(stat)[0] ?? 9,
        baseEffect: scroll.BASE[0], extraEffect: '', scope: '单体', enhancements: {},
      };
    }

    function renderScrollCrafting() {
      if (modules['cryptLord.scrollWorkshopUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.scrollWorkshopState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__pathway-item');
        section.append(element('h3', '', '窥秘人 · 卷轴制造'),
          button('打开卷轴制造', 'crypt-lord-game-shell__small-button', () => {
            closeModal();
            void modules['cryptLord.scrollWorkshopUi'].open();
          }));
        state.modalBody.appendChild(section);
        return;
      }
      const scroll = modules[SCROLL_CRAFTING_KEY];
      const stat = state.current?.data?.stat_data;
      if (!scroll?.gate(stat).unlocked) return;
      const section = element('section', 'crypt-lord-game-shell__scroll');
      section.appendChild(element('h3', '', '窥秘人 · 卷轴制造'));
      const locked = state.scrollBusy || battleLocked(state.current?.data);
      const addAction = (label, action, disabled = false) => {
        const control = button(label, 'crypt-lord-game-shell__small-button', action);
        control.disabled = disabled || state.scrollBusy;
        return control;
      };
      const rows = scroll.templates(stat);
      if (state.scrollView === 'form') {
        const draft = state.scrollDraft || scrollDraftFrom(null, scroll, stat);
        state.scrollDraft = draft;
        const form = element('div', 'crypt-lord-game-shell__scroll-form');
        const name = element('input', 'crypt-lord-game-shell__settings-input');
        name.value = draft.name;
        const description = element('textarea', 'crypt-lord-game-shell__settings-input');
        description.rows = 3;
        description.value = draft.description;
        const rank = scrollSelect(scroll.ranksFor(stat).map(value => [value, scroll.rankText(value)]), draft.rank, '目标位阶');
        const base = scrollSelect(scroll.BASE.map(value => [value, value]), draft.baseEffect, '基础效果');
        const scope = scrollSelect([['单体', '单体'], ['全体', '全体']], draft.scope, '范围');
        const extras = scroll.extrasFor(draft.baseEffect, draft.scope);
        if (!extras.includes(draft.extraEffect)) draft.extraEffect = '';
        const extra = scrollSelect([['', '无'], ...extras.map(value => [value, value])], draft.extraEffect, '额外效果');
        form.append(scrollField('唯一名称', name), scrollField('目标位阶', rank),
          scrollField('基础效果', base), scrollField('范围', scope),
          scrollField('额外效果', extra), scrollField('描述', description));
        const tiers = element('div', 'crypt-lord-game-shell__scroll-tiers');
        const enhancements = {
          威力: ['×1.25', '×1.5', '×2'], 恢复量: ['×1.25', '×1.5', '×2'],
          附加效果幅度: ['×1.25', '×1.5', '×2'], 持续回合: ['4回合', '5回合', '6回合'],
          使用灵性消耗: ['75%', '50%', '25%'], 射程: ['4格', '5格', '6格'],
          全体半径: ['3格', '4格', '5格'],
        };
        for (const key of scroll.applicable(draft)) {
          const control = scrollSelect([['0', '不增强'],
            ...enhancements[key].map((value, index) => [index + 1, `${['Ⅰ', 'Ⅱ', 'Ⅲ'][index]} · ${value}`])],
          draft.enhancements[key] || 0, key);
          control.addEventListener('change', () => {
            if (Number(control.value)) draft.enhancements[key] = Number(control.value);
            else delete draft.enhancements[key];
          });
          tiers.appendChild(scrollField(key, control));
        }
        form.appendChild(tiers);
        const capture = () => {
          draft.name = name.value;
          draft.description = description.value;
          draft.rank = Number(rank.value);
          draft.baseEffect = base.value;
          draft.scope = scope.value;
          draft.extraEffect = extra.value;
        };
        [base, scope].forEach(control => control.addEventListener('change', () => {
          capture();
          if (!scroll.extrasFor(draft.baseEffect, draft.scope).includes(draft.extraEffect)) draft.extraEffect = '';
          renderPathwayPlay();
        }));
        const footer = element('div', 'crypt-lord-game-shell__scroll-actions');
        footer.append(addAction('返回样式库', () => { state.scrollView = 'list'; renderPathwayPlay(); }),
          addAction('保存样式', () => { capture(); void commitScroll('save', draft); }, locked));
        section.append(form, footer);
      } else if (state.scrollView === 'craft') {
        const materials = scroll.materials(stat);
        if (!materials.some(row => row.key === state.scrollMaterial)) state.scrollMaterial = materials[0]?.key || '';
        const material = materials.find(row => row.key === state.scrollMaterial);
        const select = scrollSelect(materials.map(row => [row.key,
          `${row.name} · ${row.type} · ${row.item.序列 || '普通'} · ${row.available}${row.item.单位 || '份'}`]),
        state.scrollMaterial, '制造材料');
        const quantity = element('input', 'crypt-lord-game-shell__settings-input');
        quantity.type = 'number';
        quantity.min = '1';
        quantity.max = String(material?.available || 1);
        quantity.step = '1';
        quantity.value = String(Math.min(Number(state.scrollQuantity) || 1, material?.available || 1));
        state.scrollQuantity = Number(quantity.value);
        const capacity = (material?.perUnit || 0) * state.scrollQuantity;
        section.append(scrollField('材料', select), scrollField('消耗数量', quantity));
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          material ? `总产量 ${capacity} 张；必须全部分配。材料位阶不得低于卷轴。` : '其他列表没有可用材料。'));
        let allocated = 0;
        const allocation = element('div', 'crypt-lord-game-shell__scroll-list');
        for (const { id, data } of rows) {
          const eligible = scroll.eligible(material, data);
          const row = element('div', 'crypt-lord-game-shell__scroll-row');
          const field = element('input', 'crypt-lord-game-shell__settings-input');
          field.type = 'number'; field.min = '0'; field.step = '1';
          field.value = String(state.scrollAllocation[id] || 0);
          field.disabled = !eligible;
          allocated += Number(state.scrollAllocation[id] || 0);
          field.addEventListener('change', () => {
            state.scrollAllocation[id] = Number(field.value);
            renderPathwayPlay();
          });
          row.append(element('span', '', `${data.名称} · ${data.序列}${eligible ? '' : ' · 材料位阶不足'} · 成功率 ${scroll.chance(stat, data)}%`), field);
          allocation.appendChild(row);
        }
        section.appendChild(allocation);
        section.appendChild(element('p', allocated === capacity && capacity > 0 ?
          'crypt-lord-game-shell__muted' : 'crypt-lord-game-shell__scroll-warning',
        `已分配 ${allocated}/${capacity} 张`));
        select.addEventListener('change', () => {
          state.scrollMaterial = select.value;
          state.scrollQuantity = 1;
          state.scrollAllocation = {};
          renderPathwayPlay();
        });
        quantity.addEventListener('change', () => {
          state.scrollQuantity = Number(quantity.value);
          renderPathwayPlay();
        });
        const footer = element('div', 'crypt-lord-game-shell__scroll-actions');
        footer.append(addAction('返回样式库', () => { state.scrollView = 'list'; renderPathwayPlay(); }),
          addAction('确认制造', () => void commitScroll('craft', {
            materialKey: state.scrollMaterial, quantity: state.scrollQuantity,
            allocation: { ...state.scrollAllocation },
          }), locked || allocated !== capacity || capacity < 1));
        section.appendChild(footer);
      } else {
        const toolbar = element('div', 'crypt-lord-game-shell__scroll-actions');
        toolbar.append(addAction('新建样式', () => {
          state.scrollEditId = '';
          state.scrollDraft = scrollDraftFrom(null, scroll, stat);
          state.scrollView = 'form';
          renderPathwayPlay();
        }, locked), addAction('批量制造', () => {
          state.scrollView = 'craft';
          state.scrollMaterial = '';
          state.scrollQuantity = 1;
          state.scrollAllocation = {};
          renderPathwayPlay();
        }, locked || !rows.length));
        section.appendChild(toolbar);
        if (state.scrollResults?.length) {
          section.appendChild(element('p', 'crypt-lord-game-shell__muted',
            state.scrollResults.map(row => `${row.name} ${row.total}张（强化${row.enhanced}、普通${row.normal}）`).join('；')));
        }
        const list = element('div', 'crypt-lord-game-shell__scroll-list');
        for (const { id, data } of rows) {
          const row = element('div', 'crypt-lord-game-shell__scroll-row');
          const info = element('div', '');
          info.append(element('strong', '', data.名称),
            element('span', 'crypt-lord-game-shell__muted',
              `${data.序列} · ${data.战斗效果?.基础效果 || ''} · ${data.战斗效果?.范围 || '单体'} · v${data.版本}`),
            element('span', 'crypt-lord-game-shell__muted',
              Object.entries(data.增强档位 || {}).map(([key, value]) =>
                `${key}${['', 'Ⅰ', 'Ⅱ', 'Ⅲ'][Number(value)] || ''}`).join(' · ') || '无增强'));
          const tools = element('div', 'crypt-lord-game-shell__scroll-actions');
          tools.append(addAction('编辑', () => {
            state.scrollEditId = id;
            state.scrollDraft = scrollDraftFrom(data, scroll, stat);
            state.scrollView = 'form';
            renderPathwayPlay();
          }, locked), addAction('删除', () => void commitScroll('delete', id), locked));
          row.append(info, tools);
          list.appendChild(row);
        }
        section.appendChild(list);
        if (!rows.length) section.appendChild(element('p', 'crypt-lord-game-shell__muted', '尚无卷轴样式。'));
        if (locked) section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          '战斗进行中只能查看样式。'));
      }
      state.modalBody.appendChild(section);
    }

    async function commitScroll(kind, payload) {
      if (state.scrollBusy) return;
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      if (!Number.isInteger(messageId)) return;
      state.scrollBusy = true;
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        const scroll = modules[SCROLL_CRAFTING_KEY];
        if (battleLocked(original.data)) throw new Error('请先结束并结算战斗，再修改卷轴。');
        let result;
        if (kind === 'save') result = scroll.save(original.data, payload, state.scrollEditId);
        if (kind === 'delete') {
          const row = scroll.templates(original.data?.stat_data).find(item => item.id === payload);
          if (!row) throw new Error('样式已不存在');
          if (!window.confirm(`删除样式“${row.data.名称}”？已制造的卷轴不会改变。`)) return;
          result = { data: scroll.remove(original.data, payload) };
        }
        if (kind === 'craft') {
          // Confirm a deterministic preview without consuming the actual D100 sequence.
          scroll.craft(original.data, payload.materialKey, payload.quantity, payload.allocation, () => 100);
          const material = scroll.materials(original.data?.stat_data).find(row => row.key === payload.materialKey);
          if (!window.confirm(`消耗 ${payload.quantity}${material.item.单位 || '份'}“${material.name}”，制造 ${payload.quantity * material.perUnit} 张卷轴？强化失败仍会产出普通卷轴。`)) return;
        }
        if (token !== state.chatToken || messageId !== state.current?.message_id) throw new Error('当前聊天或楼层已变化');
        const fresh = await store.readMessage(messageId);
        if (fresh?.role !== 'assistant' || fresh.message !== original.message ||
          JSON.stringify(fresh.data) !== JSON.stringify(original.data)) throw new Error('楼层变量或正文已变化，请重新操作');
        if (kind === 'craft') result = scroll.craft(fresh.data, payload.materialKey, payload.quantity, payload.allocation);
        if (!result) throw new Error('未知卷轴操作');
        if (token !== state.chatToken || messageId !== state.current?.message_id) throw new Error('当前聊天或楼层已变化');
        await store.writeAssistantData(messageId, result.data);
        state.current.data = result.data;
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: fresh.data, afterData: result.data, source: 'scroll-crafting',
        });
        renderLeftPanel();
        state.scrollResults = result.results || null;
        state.scrollView = 'list';
        state.scrollEditId = '';
        state.scrollDraft = null;
        notify(kind === 'craft' ? '卷轴制造完成。' : kind === 'delete' ? '样式已删除。' : '样式已保存。', 'success');
      } catch (error) {
        notify(`卷轴操作失败：${error?.message || error}`, 'error');
      } finally {
        state.scrollBusy = false;
        if (!state.disposed && state.chatToken === token &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    function renderMysteryAnalysis() {
      if (modules['cryptLord.mysteryAnalysisUi'] && state.current?.data?.stat_data && state.pathwayPool) {
        if (!modules['cryptLord.mysteryAnalysisState'].gate(state.current.data, state.pathwayPool).unlocked) return;
        const section = element('section', 'crypt-lord-game-shell__pathway-item');
        section.append(element('h3', '', '窥秘人 · 神秘解析'),
          button('打开神秘解析', 'crypt-lord-game-shell__small-button', () => {
            closeModal();
            void modules['cryptLord.mysteryAnalysisUi'].open();
          }));
        state.modalBody.appendChild(section);
        return;
      }
      const mystery = modules[MYSTERY_ANALYSIS_KEY];
      const stat = state.current?.data?.stat_data;
      const access = mystery?.gate(stat);
      if (!mystery || !access?.unlocked) return;
      const section = element('section', 'crypt-lord-game-shell__pathway-item crypt-lord-game-shell__mystery');
      section.appendChild(element('h3', '', '窥秘人 · 神秘解析'));
      if (mystery.completed(stat)) {
        section.appendChild(element('p', '', mystery.stored(stat).描述.replaceAll('<User>', safeText(stat.名称 || stat.姓名 || '玩家'))));
        const values = mystery.bonus(stat);
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          Object.entries(values).map(([key, value]) => `${key} ${value}`).join(' · ')));
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          access.active ? '位阶已达序列4，解析效果生效。' : '已认证；晋升序列4后生效。'));
      } else if (!access.active) {
        const choices = mystery.items(stat);
        section.appendChild(element('p', 'crypt-lord-game-shell__muted', '从其他物品或消耗品选择已完成解析的神话生物血液。认证不消耗物品。'));
        const select = element('select');
        select.setAttribute('aria-label', '待认证物品');
        choices.forEach((row, index) => {
          const option = element('option', '', `${row.name} · ${row.category} · ${row.item.数量}${row.item.单位 || '件'}`);
          option.value = String(index);
          select.appendChild(option);
        });
        section.appendChild(select);
        const action = button(state.mysteryBusy ? '认证中…' : '认证所选物品', 'crypt-lord-game-shell__small-button', () => {
          void certifyMystery('item', choices[Number(select.value)]);
        });
        action.disabled = state.mysteryBusy || !choices.length;
        section.appendChild(action);
      } else {
        section.appendChild(element('p', 'crypt-lord-game-shell__muted',
          '晋升序列4后，只能通过本周目经历补认证晋升前已完成的解析。'));
        if (state.mysterySummaries === null) {
          const load = button('读取本周目经历', 'crypt-lord-game-shell__small-button', () => { void loadMysterySummaries(); });
          load.disabled = state.mysteryBusy;
          section.appendChild(load);
        } else {
          const select = element('select');
          select.setAttribute('aria-label', '指定本周目经历');
          state.mysterySummaries.forEach((row, index) => {
            const option = element('option', '', row.title);
            option.value = String(index);
            select.appendChild(option);
          });
          section.appendChild(select);
          if (!state.mysterySummaries.length) {
            section.appendChild(element('p', 'crypt-lord-game-shell__muted', '没有可用的本周目经历条目。'));
          }
          const action = button(state.mysteryBusy ? '认证中…' : '补认证所选经历', 'crypt-lord-game-shell__small-button', () => {
            void certifyMystery('summary', state.mysterySummaries[Number(select.value)]);
          });
          action.disabled = state.mysteryBusy || !state.mysterySummaries.length;
          section.appendChild(action);
        }
      }
      if (state.mysteryResult) section.appendChild(element('p', 'crypt-lord-game-shell__muted', state.mysteryResult));
      state.modalBody.appendChild(section);
    }

    async function loadMysterySummaries() {
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      try {
        const rows = await modules[MYSTERY_ANALYSIS_KEY].loadSummaries();
        if (token !== state.chatToken || messageId !== state.current?.message_id) return;
        state.mysterySummaries = rows;
        if (state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      } catch (error) {
        notify(`读取本周目经历失败：${error?.message || error}`, 'error');
      }
    }

    async function certifyMystery(mode, selection) {
      if (state.mysteryBusy || !selection) return;
      const token = state.chatToken;
      const messageId = state.current?.message_id;
      if (!Number.isInteger(messageId)) return;
      const mystery = modules[MYSTERY_ANALYSIS_KEY];
      state.mysteryBusy = true;
      state.mysteryResult = '';
      try {
        const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
        const original = await store.readMessage(messageId);
        if (original?.role !== 'assistant') throw new Error('目标楼层不是 assistant');
        const baseline = JSON.stringify(original.data);
        const rows = await afterNative.listAssistantMessages();
        const evidence = modules['cryptLord.domainFoundation']?.evidence(rows, messageId) || '';
        const verdict = await mystery.verify({
          mode, stat: original.data?.stat_data, item: mode === 'item' ? selection : null,
          summary: mode === 'summary' ? selection : null, evidence,
        });
        if (!verdict.ok) {
          if (state.chatToken === token && state.current?.message_id === messageId) {
            state.mysteryResult = `认证未通过：${verdict.reason}`;
          }
          return;
        }
        if (state.chatToken !== token || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const current = await store.readMessage(messageId);
        if (current?.role !== 'assistant' || JSON.stringify(current.data) !== baseline ||
          current.message !== original.message) throw new Error('楼层正文或变量已变化，请重新认证');
        const freshEvidence = modules['cryptLord.domainFoundation']?.evidence(
          await afterNative.listAssistantMessages(), messageId) || '';
        if (freshEvidence !== evidence) throw new Error('认证剧情证据已变化，请重新认证');
        if (mode === 'summary') {
          const currentSummaries = await mystery.loadSummaries();
          if (JSON.stringify(currentSummaries) !== JSON.stringify(state.mysterySummaries) ||
            !currentSummaries.some(row => row.text === selection.text)) throw new Error('本周目经历已变化，请重新选择');
        } else if (!mystery.items(current.data?.stat_data).some(row =>
          row.category === selection.category && row.key === selection.key &&
          JSON.stringify(row.item) === JSON.stringify(selection.item))) {
          throw new Error('物品已变化，请重新选择');
        }
        if (state.chatToken !== token || state.current?.message_id !== messageId) throw new Error('聊天或楼层已变化');
        const next = mystery.apply(current.data, verdict, mode);
        await store.writeAssistantData(messageId, next);
        if (state.chatToken === token && state.current?.message_id === messageId) {
          state.current.data = next;
          renderLeftPanel();
        }
        modules[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
          messageId, beforeData: current.data, afterData: next, source: 'mystery-analysis',
        });
        state.mysteryResult = verdict.equalSplit ? '认证成功；能力体系不明，六维等分。' : '认证成功。';
        notify(state.mysteryResult, 'success');
      } catch (error) {
        if (state.chatToken === token) {
          state.mysteryResult = `认证失败：${error?.message || error}`;
          notify(state.mysteryResult, 'error');
        }
      } finally {
        state.mysteryBusy = false;
        if (!state.disposed && state.chatToken === token &&
          state.modal?.dataset.open === 'true' && state.modalTitle?.textContent === '途径专属玩法') renderPathwayPlay();
      }
    }

    return Object.freeze({ renderPathwayPlay });
  }
  modules[KEY] = Object.freeze({ create, dispose() {} });
})();
