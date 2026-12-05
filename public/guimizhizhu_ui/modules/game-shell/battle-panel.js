(() => {
  'use strict';

  // Split out of game-shell/index.js. The shell passes its shared closure through create(ctx).
  const KEY = 'cryptLord.gameShellBattlePanel';
  const root = (window.cryptLord = window.cryptLord || {});
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  function create(ctx) {
    const { BATTLE_LIFE_SAVE_KEY, GAME_AUDIO_CONTROL_KEY, GAME_AUDIO_KEY, IMAGINATION_KEY, INPUT_KEY, READER_MYSTIC_KEY, REENACTMENT_KEY, STATE_STORE_KEY, VARIABLE_WORKBENCH_KEY, abilityLocked, abilityState, afterNative, button, cancelBattleAuto, clear, closeModal, contract, element, loadPathways, notify, numeric, openDomainConsole, openModal, personalBattleState, renderBattleRecovery, renderLeftPanel, safeText, statForCurrent, state, teamBattleState, updateBattleControls } = ctx;

    async function renderBattleSystem() {
      if (!openModal('战斗系统')) return;
      if (modules['cryptLord.battlePlayUnits'] && !state.pathwayPool) {
        const token = state.chatToken, messageId = state.current?.message_id;
        loadPathways();
        await state.pathwayPoolPromise;
        if (state.disposed || token !== state.chatToken || messageId !== state.current?.message_id ||
          state.modal?.dataset.open !== 'true' || state.modalTitle?.textContent !== '战斗系统') return;
      }
      const hostWindow = afterNative.getHost()?.window || window;
      const gameAudio = modules[GAME_AUDIO_KEY];
      const gameAudioControl = modules[GAME_AUDIO_CONTROL_KEY];
      if (gameAudioControl && !state.battleVolume) {
        state.battleVolume = gameAudioControl.create(afterNative.getHost()?.document || document, 'duel');
        state.modalTitle.parentNode.insertBefore(state.battleVolume, state.modalTitle.nextSibling);
      }
      if (state.battleVolume) state.battleVolume.hidden = false;
      state.modal.dataset.audioActive = 'true';
      const body = state.modalBody;
      clear(body);

      const stat = statForCurrent();
      const domain = stat.领地;
      const garrison = domain?.驻军 || {};
      const armies = garrison.军队 || [];
      const loose = garrison.散兵 || [];
      const domainState = root.__stage1Modules?.['cryptLord.domainState'] || window.cryptLord?.domainState;

      const personal = element('section', 'crypt-lord-game-shell__battle-session');
      const battle = personalBattleState.get(state.current?.data);
      const activeTeam = teamBattleState?.get(state.current?.data);
      const lifeSave = modules[BATTLE_LIFE_SAVE_KEY];
      if (gameAudio) {
        state.battleAudio ||= gameAudio.createScene(() => state.modal);
        const inBattle = battle?.status === 'active' || activeTeam?.status === 'active';
        state.battleAudio.enter(inBattle ? 'battle' : 'prep', 'duel');
        if (inBattle) void gameAudio.preload();
      }
      const modifierLabels = {
        attack: '攻击',
        defense: '防御',
        speed: '速度',
        damageDealtIncrease: '造成伤害增加',
        damageDealtDecrease: '造成伤害减少',
        damageTakenIncrease: '受到伤害增加',
        damageTakenDecrease: '受到伤害减少',
      };
      const effectDetail = effect => ['buff', 'debuff'].includes(effect.type)
        ? `${modifierLabels[effect.stat] || effect.stat} ${['attack', 'defense'].includes(effect.stat) ? (effect.type === 'buff' ? '+' : '-') : ''}${effect.power}${effect.valueType === 'percentage' ? '%' : ' 点'}`
        : `${effect.power} 点`;
      const renderPersonalBattle = () => { void renderBattleSystem(); };
      const activeAutoKind = data => data?.cryptLord?.teamBattle?.status === 'active'
        ? 'teamBattle' : 'personalBattle';
      const scheduleAuto = () => {
        cancelBattleAuto();
        const kind = activeAutoKind(state.current?.data);
        const current = kind === 'teamBattle' ? teamBattleState?.get(state.current?.data)
          : personalBattleState.get(state.current?.data);
        if (state.disposed || state.battlePending || state.battleInvalid || state.battleGenerating ||
          state.modal?.dataset.open !== 'true' ||
          state.modalTitle?.textContent !== '战斗系统' || current?.status !== 'active' ||
          !current.autoPilot?.on || state.battleAutoPaused || state.battleAutoSteps >= 40) return;
        const token = state.chatToken;
        const messageId = state.current.message_id;
        const battleId = current.id;
        state.battleAutoTimer = setTimeout(() => {
          state.battleAutoTimer = null;
          if (state.disposed || token !== state.chatToken ||
            messageId !== state.current?.message_id ||
            battleId !== state.current?.data?.cryptLord?.[kind]?.id ||
            !state.current.data.cryptLord[kind].autoPilot?.on ||
            state.modal?.dataset.open !== 'true' ||
            state.modalTitle?.textContent !== '战斗系统') return;
          state.battleAutoSteps += 1;
          void commitBattle(data => {
            if (data.cryptLord?.[kind]?.id !== battleId ||
              !data.cryptLord[kind].autoPilot?.on)
              return { ok: false, error: '战斗或托管状态已变化。' };
            if (kind !== 'teamBattle') return { ok: false, error: '旧版个人战斗不支持托管。' };
            return modules['cryptLord.battleAutoPilot']?.step(data) ||
              { ok: false, error: '多人托管模块不可用。' };
          }, true, true);
        }, 450);
      };
      const commitBattle = async (operation, sound = false, automatic = false) => {
        if (state.battleBusy || state.battlePending || state.battleInvalid ||
          !Number.isInteger(state.current?.message_id)) return;
        if (state.battleGenerating) { notify('剧情正在生成，请结束后再操作战斗。', 'warning'); return; }
        cancelBattleAuto();
        state.battleBusy = true;
        updateBattleControls();
        let succeeded = false;
        const token = state.chatToken;
        const epoch = state.battleEpoch;
        const messageId = state.current.message_id;
        const guard = () => !state.disposed && token === state.chatToken &&
          epoch === state.battleEpoch && !state.battleGenerating &&
          state.current?.message_id === messageId && state.modal?.dataset.open === 'true' &&
          state.modalTitle?.textContent === '战斗系统';
        try {
          if (!guard()) throw new DOMException('战斗操作已取消。', 'AbortError');
          const before = structuredClone(state.current.data);
          const autoKind = activeAutoKind(before);
          const session = modules['cryptLord.battleSession'];
          const transaction = await session.transaction(state.current, guard);
          const finish = result => {
            if (!guard()) return;
            state.current.data = result.data;
            if (result.pathwayPool) state.pathwayPool = result.pathwayPool;
            if (result.teamConfiguration && state.teamSetupDraft?.token === token &&
              state.teamSetupDraft.messageId === messageId) {
              state.teamSetupDraft.configuration = structuredClone(result.teamConfiguration);
              state.teamSetupDraft.expected = structuredClone(result.teamConfiguration);
              state.teamSetupDraft.error = '';
            }
            state.battlePending = null;
            state.battleInvalid = false;
            if (sound || result.data?.cryptLord?.[autoKind]?.units)
              state.battleAudio?.playHits(before?.cryptLord?.[autoKind],
              result.data?.cryptLord?.[autoKind]);
            root.__stage1Modules?.[VARIABLE_WORKBENCH_KEY]?.notifyUpdate?.({
              messageId, beforeData: before, afterData: result.data,
              source: result.data?.cryptLord?.teamBattle
                ? 'team-battle' : 'personal-battle',
            });
            renderLeftPanel();
            if (result.warning) notify(result.warning, 'warning');
          };
          const recovery = { transaction, guard, finish };
          try {
            const result = await transaction.run(async (data, evidence, valid, assertCurrent) => {
              const result = await operation(data, evidence, valid, assertCurrent);
              if (!guard()) throw new DOMException('战斗操作已取消。', 'AbortError');
              if (automatic && !state.current?.data?.cryptLord?.[autoKind]?.autoPilot?.on)
                throw Error('托管已停止。');
              state.battleWriting = result?.ok && result.changed !== false;
              updateBattleControls();
              return result;
            });
            finish(result);
          } catch (error) {
            if (guard()) {
              const phase = transaction.status();
              state.battleInvalid = phase === 'invalid';
              if (['pending', 'uncertain', 'invalid'].includes(phase)) state.battlePending = recovery;
            }
            throw error;
          }
          succeeded = true;
        } catch (error) {
          if (automatic && guard()) state.battleAutoPaused = true;
          if (guard()) notify(`战斗操作失败：${error?.message || error}`, 'error');
        } finally {
          if (guard()) {
            state.battleBusy = false;
            state.battleWriting = false;
            renderPersonalBattle();
            if (automatic && state.battleAutoSteps >= 40) {
              state.battleAutoPaused = true;
              notify('托管已暂停：连续执行达到 40 步，请手动关闭后重新开启。', 'warning');
            } else if (succeeded && (automatic ||
              state.current?.data?.cryptLord?.[activeAutoKind(state.current?.data)]?.autoPilot?.on)) {
              scheduleAuto();
            }
          }
        }
      };
      const prepareBattle = (data, options, evidence, guard, assertCurrent) => {
        const session = modules['cryptLord.battleSession'];
        if (!session) throw Error('原版战斗准备模块未加载。');
        return session.prepare(data, options, { evidence, guard, notify, assertCurrent });
      };
      const team = teamBattleState?.get(state.current?.data);
      if (lifeSave) {
        const activePlayer = team?.status === 'active'
          ? team.units.find(unit => unit.source === 'player')
          : battle?.status === 'active' ? battle.player : null;
        const current = activePlayer?.lifeSave;
        const eligibility = current || lifeSave.eligibility(stat.当前序列,
          stat.当前途径 ?? stat.途径 ?? stat.pathway ?? stat.所属途径, battle?.lifeSaveTable,
          state.pathwayPool?.pathways);
        if (eligibility.hasWeak) {
          const editor = element('details', 'crypt-lord-game-shell__battle-strategy');
          editor.appendChild(element('summary', '', `弱保命策略 · ${eligibility.weakName}${current ? `（剩余 ${current.weakLeft} 次）` : ''}`));
          const rows = element('div', 'crypt-lord-game-shell__battle-strategy-rows');
          const addRow = (stage = { damageOverMaxRatio: .3 }) => {
            const row = element('div', 'crypt-lord-game-shell__battle-strategy-row');
            const field = (label, value) => {
              const wrapper = element('label', 'crypt-lord-game-shell__battle-strategy-field');
              const input = element('input', 'crypt-lord-game-shell__settings-input');
              input.type = 'number'; input.min = '1'; input.max = '100'; input.step = '1';
              input.value = String(Math.round(value * 100));
              wrapper.append(element('span', '', label), input);
              return { wrapper, input };
            };
            const damage = field('来伤超过最大活力 %', stage.damageOverMaxRatio);
            const limit = element('label', 'crypt-lord-game-shell__battle-strategy-field');
            const enabled = element('input');
            enabled.type = 'checkbox'; enabled.checked = stage.hpBelowRatio != null;
            const hp = field('且当前活力低于 %', stage.hpBelowRatio ?? .5);
            hp.input.disabled = !enabled.checked;
            enabled.addEventListener('change', () => { hp.input.disabled = !enabled.checked; });
            limit.append(enabled, hp.wrapper);
            const remove = button('×', 'crypt-lord-game-shell__battle-effect-remove', () => {
              if (rows.childElementCount > 1) row.remove();
            });
            remove.title = '删除阶段'; remove.setAttribute('aria-label', '删除阶段');
            row.append(damage.wrapper, limit, remove);
            row.readStage = () => ({
              damageOverMaxRatio: Number(damage.input.value) / 100,
              ...(enabled.checked ? { hpBelowRatio: Number(hp.input.value) / 100 } : {}),
            });
            rows.appendChild(row);
          };
          (current?.strategy || lifeSave.storedStrategy(state.current?.data)).stages.forEach(addRow);
          const controls = element('div', 'crypt-lord-game-shell__battle-actions');
          controls.append(
            button('添加阶段', 'crypt-lord-game-shell__button', () => {
              if (rows.childElementCount < 10) addRow();
            }),
            button('恢复默认', 'crypt-lord-game-shell__button', () => {
              void commitBattle(data => lifeSave.saveStrategy(data, null));
            }),
            button('保存策略', 'crypt-lord-game-shell__button is-primary', () => {
              void commitBattle(data => lifeSave.saveStrategy(data, {
                stages: Array.from(rows.children, row => row.readStage()),
              }));
            }),
          );
          editor.append(rows, controls);
          body.appendChild(editor);
        }
        if (current?.hasStrong) body.appendChild(element('p', 'crypt-lord-game-shell__battle-resource',
          `强保命 · ${current.strongName} · 剩余 ${current.strongLeft} 次`));
      }
      if (teamBattleState) {
      const teamSession = element('section', 'crypt-lord-game-shell__battle-session');
      teamSession.appendChild(element('div', 'crypt-lord-game-shell__battle-heading',
        team?.mode === 'duel' ? '个人对局' : team?.mode === 'practice' ? '训练对局' : '原版战斗'));
      if (!team || team.status === 'finished') {
        const builder = modules['cryptLord.battleTeamBuilder'];
        const pool = state.pathwayPool || {};
        const messageId = state.current?.message_id, token = state.chatToken;
        if (!builder) {
          teamSession.appendChild(element('p', 'crypt-lord-game-shell__empty', '组队模块未加载，不能开始多人战斗。'));
          body.appendChild(teamSession);
          return;
        }
        if (!state.teamSetupDraft || state.teamSetupDraft.token !== token ||
          state.teamSetupDraft.messageId !== messageId) {
          let configuration, error = '';
          try { configuration = builder.load(state.current?.data); }
          catch (failure) { configuration = builder.defaults(); error = failure.message; }
          state.teamSetupDraft = { token, messageId, configuration, error, query: '',
            expected: structuredClone(state.current?.data?.cryptLord?.teamComposition) };
        }
        const draft = state.teamSetupDraft;
        if (JSON.stringify(state.current?.data?.cryptLord?.teamComposition) ===
          JSON.stringify(draft.configuration)) {
          draft.expected = structuredClone(state.current.data.cryptLord.teamComposition);
          draft.error = '';
        }
        const setup = element('section', 'crypt-lord-game-shell__team-builder');
        const toolbar = element('div', 'crypt-lord-game-shell__team-toolbar');
        const search = element('input', 'crypt-lord-game-shell__settings-input');
        search.type = 'search'; search.placeholder = '搜索角色';
        search.setAttribute('aria-label', '搜索组队角色'); search.value = draft.query;
        toolbar.appendChild(search);
        const status = element('p', 'crypt-lord-game-shell__team-status');
        status.setAttribute('role', 'status');
        const layout = element('div', 'crypt-lord-game-shell__team-builder-layout');
        const candidates = element('div', 'crypt-lord-game-shell__team-pool');
        const selected = element('div', 'crypt-lord-game-shell__team-selected');
        layout.append(candidates, selected);
        const assign = (member, side) => {
          if (state.battleBusy) return;
          try { draft.configuration = builder.edit(draft.configuration, member, side); renderSetup(); }
          catch (error) { notify(error.message, 'warning'); }
        };
        const smallIcon = (symbol, title, command) => {
          const control = button(symbol, 'crypt-lord-game-shell__team-icon', command);
          control.title = title; control.setAttribute('aria-label', title);
          return control;
        };
        const renderSetup = () => {
          clear(candidates); clear(selected);
          const resolved = builder.resolve(state.current?.data, pool, draft.configuration);
          const changedOutside = JSON.stringify(state.current?.data?.cryptLord?.teamComposition) !==
            JSON.stringify(draft.expected);
          status.textContent = draft.error || (changedOutside ? '楼层编队已变化，请重新读取编队。' :
            resolved.missing.length ? `不可用成员 ${resolved.missing.length} 名，请移除或恢复其来源。` :
            JSON.stringify(draft.configuration) === JSON.stringify(draft.expected || builder.defaults())
              ? '编队已保存' : '编队未保存');
          status.dataset.warning = String(Boolean(draft.error || changedOutside || resolved.missing.length));
          const filtered = builder.filter(resolved.rows, draft.query);
          if (!filtered.length) candidates.appendChild(element('p', 'crypt-lord-game-shell__empty', '没有匹配角色'));
          for (const row of filtered) {
            const member = row.descriptor;
            const card = element('article', 'crypt-lord-game-shell__team-candidate');
            card.dataset.source = member.dataSource; card.dataset.name = member.name;
            const heading = element('div', 'crypt-lord-game-shell__team-candidate-heading');
            heading.append(element('strong', '', row.name), element('span', '', row.label));
            if (member.dataSource === 'npc') {
              const pin = smallIcon(row.important ? '★' : '☆', `标记重要 ${row.name}`, () => {
                void commitBattle(data => builder.important(data, member.name));
              });
              pin.setAttribute('aria-pressed', String(row.important));
              pin.disabled = state.battleBusy;
              heading.appendChild(pin);
            }
            card.append(heading, element('p', 'crypt-lord-game-shell__muted', row.sequence));
            const stats = element('dl', 'crypt-lord-game-shell__team-stats');
            row.stats.forEach(value => stats.append(element('dt', '', value.stat),
              element('dd', '', value.stat === '运气' ? String(value.maximum ?? '-')
                : `${value.current ?? '-'}/${value.maximum ?? '-'}${value.percent == null ? '' : ` (${value.percent}%)`}`)));
            card.appendChild(stats);
            if (member.dataSource === 'player') card.appendChild(element('span', 'crypt-lord-game-shell__muted', '我方本体'));
            else {
              const sides = element('div', 'crypt-lord-game-shell__team-sides');
              for (const [side, text, sideKey] of [['ally', '我方', 'allyTeam'], ['enemy', '敌方', 'enemyTeam']]) {
                const label = element('label', 'crypt-lord-game-shell__team-option');
                const checkbox = element('input');
                checkbox.type = 'checkbox'; checkbox.value = row.key; checkbox.dataset.side = side;
                checkbox.checked = draft.configuration[sideKey].some(item =>
                  builder.identity(item) === builder.identity(member));
                checkbox.disabled = !row.available || state.battleBusy;
                checkbox.setAttribute('aria-label', `${text} ${row.label} ${row.name}`);
                checkbox.addEventListener('change', () => assign(member, checkbox.checked ? sideKey : null));
                label.append(checkbox, element('span', '', text)); sides.appendChild(label);
              }
              card.appendChild(sides);
            }
            if (!row.available) card.appendChild(element('p', 'crypt-lord-game-shell__muted', row.reason));
            candidates.appendChild(card);
          }
          for (const [key, text] of [['allyTeam', '我方'], ['enemyTeam', '敌方']]) {
            const section = element('section', 'crypt-lord-game-shell__team-members');
            section.dataset.side = key;
            section.appendChild(element('h4', '', `${text} · ${draft.configuration[key].length}/60`));
            if (!draft.configuration[key].length)
              section.appendChild(element('p', 'crypt-lord-game-shell__muted', '暂无成员'));
            for (const member of draft.configuration[key]) {
              const row = resolved.rows.find(item => builder.identity(item.descriptor) === builder.identity(member));
              const line = element('div', 'crypt-lord-game-shell__team-member');
              const description = element('div');
              description.append(element('strong', '', row?.name || member.name),
                element('span', 'crypt-lord-game-shell__muted',
                  `${row?.label || member.dataSource} · ${row?.sequence || '来源不可用'}`));
              if (!row?.available) description.appendChild(element('span', 'crypt-lord-game-shell__team-unavailable',
                row?.reason || '记录已删除或途径资格未开启'));
              line.appendChild(description);
              if (member.dataSource !== 'player') {
                const remove = smallIcon('×', `移除${text} ${row?.name || member.name}`, () => assign(member, null));
                remove.disabled = state.battleBusy; line.appendChild(remove);
              }
              section.appendChild(line);
            }
            selected.appendChild(section);
          }
          launch.disabled = state.battleBusy || Boolean(draft.error) || changedOutside ||
            resolved.missing.length > 0 || resolved.enemies.length === 0 ||
            personalBattleState.get(state.current?.data)?.status === 'active' ||
            Boolean(personalBattleState.experiencePreview(state.current?.data)) ||
            team?.status === 'finished' && !team.settled;
        };
        search.addEventListener('input', () => { draft.query = search.value; renderSetup(); });
        toolbar.append(
          button('保存编队', 'crypt-lord-game-shell__button', () => {
            if (draft.error) { notify(draft.error, 'warning'); return; }
            void commitBattle(data => builder.save(data, pool, draft.configuration, draft.expected));
          }),
          button('重新读取编队', 'crypt-lord-game-shell__button', () => {
            if (state.battleBusy) return;
            state.teamSetupDraft = null;
            void contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 }).then(async store => {
              const fresh = await store.readMessage(messageId);
              if (state.disposed || state.chatToken !== token || state.current?.message_id !== messageId ||
                state.modal?.dataset.open !== 'true' || state.modalTitle?.textContent !== '战斗系统') return;
              if (fresh?.role !== 'assistant') throw Error('目标楼层不再是assistant。');
              state.current = fresh; void renderBattleSystem();
            }).catch(error => notify(error.message, 'error'));
          }),
          button('清空编队', 'crypt-lord-game-shell__button', () => {
            if (state.battleBusy || !hostWindow.confirm('清空已保存编队？本体仍保留在我方。')) return;
            void commitBattle(data => builder.save(data, pool, builder.defaults(), draft.expected));
          }),
          button('导入原版旧编队', 'crypt-lord-game-shell__button', () => {
            if (state.battleBusy) return;
            try {
              const raw = hostWindow.localStorage.getItem('battle-team-composition');
              if (!raw) throw Error('此浏览器没有原版旧编队。');
              draft.configuration = builder.importLegacy(raw);
              draft.error = ''; renderSetup();
            } catch (error) { notify(error.message, 'warning'); }
          }),
          button('刷新序列能力', 'crypt-lord-game-shell__button', () => {
            void commitBattle(async (data, _evidence, guard) => {
              const refreshedPool = await abilityState.loadPool(guard);
              const result = abilityState.synchronize(data, refreshedPool, abilityLocked());
              modules[IMAGINATION_KEY]?.sync(result.data, refreshedPool, abilityLocked());
              modules[READER_MYSTIC_KEY]?.sync(result.data, refreshedPool, abilityLocked());
              modules[REENACTMENT_KEY]?.sync(result.data, refreshedPool, abilityLocked());
              return { ok: true, data: result.data,
                pathwayPool: refreshedPool,
                rulePool: abilityState.assertPool ? refreshedPool : undefined,
                changed: JSON.stringify(data) !== JSON.stringify(result.data) };
            });
          }),
        );
        setup.append(toolbar, status, layout);
        teamSession.appendChild(setup);
        const launch = button('开始多人战斗', 'crypt-lord-game-shell__button is-primary', () => {
          if (draft.error) { notify(draft.error, 'warning'); return; }
          const requested = structuredClone(draft.configuration);
          void commitBattle(async (data, evidence, guard, assertCurrent) => {
            const saved = builder.save(data, pool, requested, draft.expected);
            const resolved = builder.resolve(saved.data, pool, requested);
            const allyKeys = resolved.allies, enemyKeys = resolved.enemies;
            data = saved.data;
            return prepareBattle(data, { allies: allyKeys, enemies: enemyKeys,
              summonPool: state.pathwayPool }, evidence, guard, assertCurrent);
          });
        });
        renderSetup();
        teamSession.appendChild(launch);
        if (team?.status === 'finished') {
          teamSession.appendChild(element('p', 'crypt-lord-game-shell__battle-result',
            `上一场：${({ victory: '胜利', defeat: '失败', draw: '平局' })[team.result] || team.result}`));
          const summary = teamBattleState.report(state.current?.data);
          const report = element('div', 'crypt-lord-game-shell__battle-log');
          for (const unit of team.units.filter(row => !row.isSummon)) report.appendChild(element('p', '',
            `${unit.name} · ${unit.side === 'ally' ? '我方' : '敌方'} · 活力 ${unit.hp}/${unit.maxHp} · 输出 ${unit.damage} · 治疗 ${unit.healing} · 击倒 ${unit.kills}${unit.lifeSave?.hasStrong || unit.lifeSave?.hasWeak ? ` · 保命已用 强 ${unit.lifeSave.strongUsed}/1 · 弱 ${unit.lifeSave.weakUsed}/3` : ''}`));
          report.appendChild(element('p', '', `经验池 ${summary?.experience?.pool || 0}`));
          teamSession.appendChild(report);
          const playOutcomes = modules['cryptLord.battlePlayUnits']?.preview(team) || [];
          if (playOutcomes.length) {
            const losses = element('div', 'crypt-lord-game-shell__play-settlement');
            losses.appendChild(element('h4', '', '专属单位结算'));
            if (team.settled && !team.accepted) losses.appendChild(element('p', '', '已放弃，袋内记录保持不变。'));
            else if (team.settled) {
              for (const text of team.playSettlement || [])
                losses.appendChild(element('p', '', text));
              if (!team.playSettlement?.length) losses.appendChild(element('p', '', '袋内记录无变更。'));
            } else {
              for (const row of playOutcomes) losses.appendChild(element('p', '',
                `${row.name} · 活力 ${row.hp}/${row.maxHp} · ${row.outcome}`));
            }
            teamSession.appendChild(losses);
          }
          if (!team.settled) {
            const actions = element('div', 'crypt-lord-game-shell__battle-actions');
            actions.append(
              button('确认战报与经验', 'crypt-lord-game-shell__button is-primary',
                () => { void commitBattle(data => teamBattleState.settle(data, team.id, true)); }),
              button('放弃结算', 'crypt-lord-game-shell__button',
                () => { void commitBattle(data => teamBattleState.settle(data, team.id, false)); }),
            );
            teamSession.appendChild(actions);
          }
          const battleReporter = modules['cryptLord.battleReport'];
          if (battleReporter) {
            const draftKey = `${state.chatToken}:${state.current.message_id}:${team.id}`;
            if (state.battleReportDraft?.key !== draftKey)
              state.battleReportDraft = { key: draftKey, spared: [], detailed: false };
            const draft = state.battleReportDraft;
            const section = element('section', 'crypt-lord-game-shell__battle-report');
            section.appendChild(element('h4', '', '战斗报告'));
            const modes = element('div', 'crypt-lord-game-shell__battle-report-tabs');
            modes.setAttribute('role', 'tablist');
            const preview = element('textarea', 'crypt-lord-game-shell__battle-report-text');
            preview.readOnly = true;
            preview.setAttribute('aria-label', '战斗报告正文');
            const refreshReport = () => {
              const result = battleReporter.build(state.current.data, draft.spared, draft.detailed);
              preview.value = result.ok ? result.text : result.error;
              preview.dataset.legacy = String(Boolean(result.legacy));
              for (const tab of modes.children)
                tab.setAttribute('aria-selected', String(tab.dataset.detailed === String(draft.detailed)));
            };
            for (const [label, detailed] of [['简报', false], ['详细记录', true]]) {
              const tab = button(label, '', () => { draft.detailed = detailed; refreshReport(); });
              tab.dataset.detailed = String(detailed);
              tab.setAttribute('role', 'tab');
              modes.appendChild(tab);
            }
            section.appendChild(modes);
            const choices = battleReporter.mercyChoices(team);
            if (choices.length) {
              const mercy = element('fieldset', 'crypt-lord-game-shell__battle-report-mercy');
              mercy.appendChild(element('legend', '', '手下留情'));
              for (const choice of choices) {
                const label = element('label');
                const check = element('input');
                check.type = 'checkbox';
                check.checked = draft.spared.includes(choice.id);
                check.addEventListener('change', () => {
                  draft.spared = check.checked ? [...draft.spared, choice.id]
                    : draft.spared.filter(id => id !== choice.id);
                  refreshReport();
                });
                label.append(check, element('span', '', choice.name));
                mercy.appendChild(label);
              }
              section.appendChild(mercy);
            }
            if (!team.reportState || team.reportState.legacy) section.appendChild(element('p',
              'crypt-lord-game-shell__battle-hint', '旧战斗仅保留现有日志，早期记录无法补回。'));
            const exportReport = button('填入原生输入框',
              'crypt-lord-game-shell__button is-primary', async () => {
                if (state.battleReportBusy || state.battleBusy) return;
                state.battleReportBusy = true;
                exportReport.disabled = true;
                const token = state.chatToken, messageId = state.current.message_id;
                try {
                  const [store, adapter] = await Promise.all([
                    contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 }),
                    contract.waitGlobalInitialized(INPUT_KEY, { timeoutMs: 10000 }),
                  ]);
                  const sameView = () => !state.disposed && token === state.chatToken &&
                    messageId === state.current?.message_id &&
                    state.current?.data?.cryptLord?.teamBattle?.id === team.id &&
                    state.modal?.dataset.open === 'true' &&
                    state.modalTitle?.textContent === '战斗系统';
                  const message = await store.readMessage(messageId);
                  const freshBattle = message?.data?.cryptLord?.teamBattle;
                  if (!sameView() || message?.role !== 'assistant' ||
                    freshBattle?.id !== team.id || !freshBattle.settled || !freshBattle.accepted)
                    throw Error('楼层或结算状态已变化，请重新打开战斗系统。');
                  const built = battleReporter.build(message.data, draft.spared, false);
                  if (!built.ok) throw Error(built.error);
                  const composer = afterNative.getHost()?.document?.querySelector('#send_textarea');
                  if (!composer || !adapter?.setInputText) throw Error('未找到酒馆原生输入框。');
                  const previous = composer.value;
                  if (previous.trim() && previous !== built.text &&
                    !window.confirm('原生输入框已有内容，是否替换为本场战报？')) return;
                  const reread = await store.readMessage(messageId);
                  if (!sameView() || JSON.stringify(reread) !== JSON.stringify(message) ||
                    composer !== afterNative.getHost()?.document?.querySelector('#send_textarea') ||
                    composer.value !== previous)
                    throw Error('楼层或输入框已变化，未覆盖内容，请重试。');
                  if (adapter.setInputText(built.text, 'sillytavern-native') === false)
                    throw Error('原生输入框写入失败。');
                  notify('战报已填入原生输入框。', 'success');
                } catch (error) {
                  notify(`战报输出失败：${error?.message || error}`, 'error');
                } finally {
                  state.battleReportBusy = false;
                  exportReport.disabled = !team.settled || !team.accepted;
                }
              });
            exportReport.disabled = state.battleBusy || state.battleReportBusy ||
              !team.settled || !team.accepted;
            section.append(preview, exportReport);
            refreshReport();
            teamSession.appendChild(section);
          }
        }
      } else {
        const actor = team.units.find(unit => unit.id === team.queue[team.index]);
        const teamAuto = modules['cryptLord.battleAutoPilot'];
        const teamAutoOn = Boolean(teamAuto?.isOn(team));
        const autoDrives = teamAuto?.drives(team, actor);
        if (teamAuto) {
          const autoControl = element('label', 'crypt-lord-game-shell__battle-auto');
          const autoToggle = element('input');
          autoToggle.type = 'checkbox';
          autoToggle.setAttribute('aria-label', team.mode === 'duel' || team.mode === 'practice'
            ? '托管个人对局' : '托管多人战斗');
          autoToggle.checked = teamAutoOn;
          autoToggle.disabled = state.battleBusy;
          autoToggle.addEventListener('change', () => {
            cancelBattleAuto();
            state.battleAutoSteps = 0;
            state.battleAutoPaused = false;
            void commitBattle(data => teamAuto.set(data, autoToggle.checked));
          });
          autoControl.append(autoToggle, element('span', '', '托管本场战斗'));
          teamSession.appendChild(autoControl);
          if (teamAutoOn && state.battleAutoPaused) teamSession.appendChild(element('span',
            'crypt-lord-game-shell__battle-hint', '托管已暂停，请关闭后重新开启'));
        }
        const extraSlot = modules['cryptLord.battleExtraAction']?.currentSlot(team);
        const hardOccupied = modules['cryptLord.battleHardControl']?.occupied(team,
          team.units.find(unit => unit.source === 'player'));
        teamSession.appendChild(element('p', 'crypt-lord-game-shell__battle-turn',
          `第 ${team.round} 回合 · ${team.phase === 'tactic' ? '战术阶段' : `行动：${extraSlot?.extra ? extraSlot.alias : actor?.name || '未知'}`}`));
        if (team.turnSlots?.some(slot => slot.extra)) {
          const order = element('p', 'crypt-lord-game-shell__battle-slot-order');
          order.textContent = team.turnSlots.map((slot, index) => {
            const label = slot.extra ? slot.alias : team.units.find(unit => unit.id === slot.heroId)?.name;
            return `${index === team.index ? '当前 · ' : ''}${label}${slot.voided ? '（作废）' : index < team.index ? '（已行动）' : ''}`;
          }).join(' → ');
          teamSession.appendChild(order);
        }
        const overview = element('div', 'crypt-lord-game-shell__battle-overview');
        const formulas = team.formulas?.version === 1 && modules['cryptLord.battleFormulas'];
        for (const unit of team.units) {
          if (unit.dismissed) continue;
          const card = element('article', 'crypt-lord-game-shell__battle-unit');
          if (unit.playRecord) card.appendChild(element('span',
            'crypt-lord-game-shell__battle-field-status',
            `${({ clone: '袋内分身', puppet: '袋内秘偶', 'savant-construct': '长期造物' })[unit.playRecord.source]} · ${(unit.controller || unit.source) === 'player' ? '玩家操控' : '非玩家操控'}`));
          card.append(element('strong', '', `${unit.side === 'ally' ? '我方' : '敌方'} · ${unit.name}`),
            element('span', '', `活力 ${unit.hp}/${unit.maxHp} · 灵性 ${unit.spirit}/${unit.maxSpirit} · 理智 ${unit.sanity}/${unit.maxSanity} · (${unit.x}, ${unit.y})`));
          if (unit.isSummon) card.appendChild(element('span', '',
            `${unit.summonSubtype} · ${unit.picturePersonImmobile ? '固定位置 · ' : ''}${Number.isFinite(unit.summonUntil) ? `第 ${unit.summonUntil} 回合消散` : '随召唤者存续'}`));
          if (formulas) {
            card.appendChild(element('span', '',
              `敏捷 ${unit.agility}/${unit.maxAgility} · 人性 ${unit.humanity}/${unit.maxHumanity} · 运气 ${unit.luck} · 神性 ${unit.divinity}`));
            const types = { physical: '物理', mystical: '神秘', mental: '精神', mixed: '混合' };
            card.appendChild(element('span', '', Object.entries(types).map(([type, label]) =>
              `${label} ${formulas.attribute(team, unit, 'attack', type)}/${formulas.attribute(team, unit, 'defense', type)}`).join(' · ')));
            card.appendChild(element('span', '', `移动 ${unit.moveRemaining}/${unit.movement}`));
          }
          if (unit.fallbackWeapon) card.appendChild(element('span', '',
            `本场武器 · ${unit.fallbackWeapon.显示名} · ${unit.fallbackWeapon.射程}`));
          const effects = (unit.effects || []).filter(effect => !effect.auraEffect && !effect.fieldEffect &&
            !effect.resourceStatus &&
            !effect.mythicForm && !effect.canonMythicForm && !(team.environmentMeta && effect.environment));
          if (effects.length) {
            const state = element('span', 'crypt-lord-game-shell__battle-effect-lifecycle',
              effects.map(effect => `${effect.passive ? '被动 · ' : ''}${effect.name} ${effect.power}${effect.valueType === 'fixed' ? ' 点' : '%'} · ${effect.battlePersistent ? '整场' : effect.terrainEffect ? `${effect.type === 'regen' ? '恢复' : effect.type === 'poison' ? '损伤' : effect.type === 'buff' ? '增益' : '减益'} / ${effect.duration} 次结算` : `${effect.duration} 回合`}`).join('、'));
            state.title = modules['cryptLord.battleEffects']?.describe(unit).join('\n') || '';
            card.appendChild(state);
          }
          for (const line of modules['cryptLord.battleTerrainEffects']?.describe(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-terrain-status', line));
          for (const line of modules['cryptLord.battleResourceStatus']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-resource-status', line));
          for (const line of modules['cryptLord.battleSkillControl']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleAuras']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-aura-status', line));
          for (const line of modules['cryptLord.battleFieldEffects']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleEffectTransfer']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleBribery']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleBalance']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battlePunishment']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleMythicForm']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleExile']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleActiveLeave']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleRewind']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleExtraAction']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleHardControl']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleMindDeprive']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleTempControl']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battlePermanentControl']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battlePossession']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleRuleChange']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          for (const line of modules['cryptLord.battleEnvironment']?.statusLines(team, unit) || [])
            card.appendChild(element('span', 'crypt-lord-game-shell__battle-field-status', line));
          if (unit.tags?.length) {
            const tagService = modules['cryptLord.battleTags'];
            const tags = element('span', 'crypt-lord-game-shell__battle-tags',
              (tagService?.describe(unit) || unit.tags.map(tag =>
                `${tag.name} ×${tag.stacks} · ${tag.duration} 回合`)).join('、'));
            tags.title = tagService?.describeSources(unit) || '';
            card.appendChild(tags);
          }
          if (unit.lifeSave?.hasStrong || unit.lifeSave?.hasWeak) card.appendChild(element('span',
            'crypt-lord-game-shell__battle-life-save', [
              unit.lifeSave.hasStrong ? `${unit.lifeSave.strongName} ${unit.lifeSave.strongLeft}/1` : '',
              unit.lifeSave.hasWeak ? `${unit.lifeSave.weakName} ${unit.lifeSave.weakLeft}/3` : '',
            ].filter(Boolean).join(' · ')));
          overview.appendChild(card);
        }
        teamSession.appendChild(overview);
        const auraChoices = teamBattleState.auraOptions(state.current?.data);
        if (auraChoices.length) {
          const controls = element('div', 'crypt-lord-game-shell__battle-aura-controls');
          for (const choice of auraChoices) {
            const label = element('label', 'crypt-lord-game-shell__battle-aura-control');
            const toggle = element('input', '');
            toggle.type = 'checkbox';
            toggle.checked = choice.active;
            toggle.disabled = state.battleBusy || hardOccupied || team.phase !== 'tactic' ||
              !(team.units.find(unit => unit.source === 'player')?.hp > 0);
            toggle.setAttribute('aria-label', `${choice.name}光环开关`);
            toggle.title = choice.active ? '关闭光环' : choice.everActivated ? '重新开启光环' : '开启光环';
            label.title = choice.description;
            toggle.addEventListener('change', () => {
              const enabled = toggle.checked;
              toggle.checked = choice.active;
              void commitBattle(data => teamBattleState.aura(data, choice.subtype, enabled));
            });
            label.append(toggle, element('span', '', `${choice.name} · 范围 ${choice.radius} 格 · 自身 ${choice.stacks} 层`));
            controls.appendChild(label);
          }
          teamSession.appendChild(controls);
        }
        if (team.scene) teamSession.appendChild(element('p',
          'crypt-lord-game-shell__battle-resource', team.scene));
        if (team.board?.base) teamSession.appendChild(element('p',
          'crypt-lord-game-shell__battle-resource',
          `基底 · ${team.board.base.name}（分级 ${team.board.base.tier}）`));
        if (team.naturalEnv) teamSession.appendChild(element('p',
          'crypt-lord-game-shell__battle-resource',
          Object.values(team.naturalEnv).filter(Boolean).join(' · ')));
        const board = element('div', 'crypt-lord-game-shell__battle-board');
        board.style.setProperty('--cl-battle-cols', String(team.board.cols));
        const reachable = new Set((autoDrives ? [] : teamBattleState.reachable(state.current?.data))
          .map(cell => `${cell.x},${cell.y}`));
        const tacticalCells = new Map();
        let tacticAction = null;
        let updateTerrainChoices = null;
        for (let y = 0; y < team.board.rows; y++) for (let x = 0; x < team.board.cols; x++) {
          const occupied = team.units.find(unit => unit.hp > 0 && unit.x === x && unit.y === y);
          const tile = team.terrain?.find(row => row.x === x && row.y === y);
          const family = tile?.id ? modules['cryptLord.battleTerrainPresets']
            ?.option(tile.id)?.family : null;
          const cell = element('button', `crypt-lord-game-shell__battle-cell${tile
            ? ` is-terrain-${tile.blocked ? 'barrier' : family ? `family-${family}` : 'scene'}` : ''}${occupied
            ? ` is-${occupied.side === 'ally' ? 'player' : 'enemy'}` : ''}${reachable.has(`${x},${y}`) ? ' is-reachable' : ''}`);
          cell.type = 'button';
          cell.dataset.x = String(x);
          cell.dataset.y = String(y);
          cell.title = occupied ? `${occupied.name} · ${occupied.hp}/${occupied.maxHp}` :
            tile ? `${tile.name}${tile.duration == null ? '' : Number(tile.duration) === 0 ? ' · 永久' : ` · ${tile.duration} 回合`}` :
              `${team.board.base?.name || '平地'} (${x}, ${y})`;
          const terrainDetails = modules['cryptLord.battleTerrainEffects']
            ?.describe(team, actor, x, y) || [];
          if (terrainDetails.length) cell.title += `\n${terrainDetails.join('\n')}`;
          cell.textContent = occupied ? occupied.name.slice(0, 1) : tile ? tile.id ? '◆' : '△' : '';
          cell.disabled = team.phase === 'tactic'
            ? state.battleBusy || teamAutoOn : Boolean(occupied) || !reachable.has(`${x},${y}`) ||
              state.battleBusy || (actor?.controller || actor?.source) !== 'player';
          if (team.phase === 'tactic') cell.addEventListener('click', () => {
            if (tacticAction?.value !== '改变地形') return;
            const key = `${x},${y}`;
            if (tacticalCells.has(key)) {
              tacticalCells.delete(key);
              cell.classList.remove('is-tactic-selected');
            } else {
              const points = [...tacticalCells.values(), { x, y }];
              if (points.length > 9 || Math.max(...points.map(point => point.x)) -
                Math.min(...points.map(point => point.x)) > 2 ||
                Math.max(...points.map(point => point.y)) -
                Math.min(...points.map(point => point.y)) > 2) {
                notify('所选格子须在 3×3 范围内，最多 9 格。', 'warning'); return;
              }
              tacticalCells.set(key, { x, y });
              cell.classList.add('is-tactic-selected');
            }
            updateTerrainChoices?.();
          });
          else if (!cell.disabled) cell.addEventListener('click', () => {
            void commitBattle(data => {
              const moved = teamBattleState.action(data, { type: 'move', x, y });
              return moved.ok ? teamBattleState.advanceAuto(moved.data) : moved;
            });
          });
          board.appendChild(cell);
        }
        const boardWrap = element('div', 'crypt-lord-game-shell__battle-board-wrap');
        boardWrap.appendChild(board);
        teamSession.appendChild(boardWrap);
        const props = element('details', 'crypt-lord-game-shell__battle-props');
        const livingProps = (team.props || []).filter(row => row.数量 > 0);
        props.appendChild(element('summary', '', `现场物件 · ${livingProps.length} 种`));
        if (livingProps.length) for (const prop of livingProps)
          props.appendChild(element('p', '', `${prop.名称} ×${prop.数量} · ${prop.描述 || '无描述'}`));
        else props.appendChild(element('p', '', '当前没有可用的现场物件。'));
        teamSession.appendChild(props);
        const ruleSlots = modules['cryptLord.battleRuleChange']?.slots(team);
        if (ruleSlots?.cap) {
          const band = element('section', 'crypt-lord-game-shell__battle-rule-slots');
          band.appendChild(element('h3', '', `共享规则栏 · ${ruleSlots.entries.length}/${ruleSlots.cap}`));
          for (const entry of ruleSlots.entries) band.appendChild(element('p',
            entry.side === 'ally' ? 'is-friendly' : 'is-hostile',
            `${entry.side === 'ally' ? '我方受益' : '敌方受益'} · ${entry.description}`));
          if (!ruleSlots.entries.length) band.appendChild(element('p', '', '暂无生效规则'));
          teamSession.appendChild(band);
        }
        const environmentSlots = modules['cryptLord.battleEnvironment']?.slots(team) || [];
        if (environmentSlots.length) {
          const band = element('section', 'crypt-lord-game-shell__battle-environment-slots');
          band.appendChild(element('h3', '', '战场环境'));
          const rows = element('div', 'crypt-lord-game-shell__battle-environment-grid');
          for (const slot of environmentSlots) {
            const row = element('div', 'crypt-lord-game-shell__battle-environment-row');
            row.append(
              element('strong', '', slot.kind),
              element('span', '', slot.name || '空'),
              element('small', '', slot.state === 'artificial'
                ? `${slot.side === 'ally' ? '我方' : '敌方'} · ${slot.actor} · 回落：${slot.natural || '空'}`
                : slot.state === 'natural' ? '自然环境' : '暂无环境'));
            rows.appendChild(row);
          }
          band.appendChild(rows);
          teamSession.appendChild(band);
        }
        if (team.fundamentalMeta) {
          const band = element('section', 'crypt-lord-game-shell__battle-fundamental-laws');
          band.appendChild(element('h3', '', '当前底层规则'));
          const rows = modules['cryptLord.battleFundamental']?.rows(team) || [];
          for (const row of rows) {
            const line = element('div', 'crypt-lord-game-shell__battle-fundamental-law');
            line.append(element('strong', '', `${row.family} · ${row.label} → ${row.value}`),
              element('small', '', `${row.source} · ${row.name} · 剩余 ${row.remaining} 回合 · ${
                row.pending ? '下回合生效' : row.suppressed ? '上下限冲突，暂不生效' : row.effective ? '生效中' : '被较新规则覆盖'}`));
            if (!row.effective) line.classList.add('is-muted');
            band.appendChild(line);
          }
          if (!rows.length) band.appendChild(element('p', '', '当前没有底层规则修改。'));
          teamSession.appendChild(band);
        }
        const leaveChoice = teamBattleState.activeLeaveOptions?.(state.current?.data);
        const possessionChoice = teamBattleState.possessionOptions?.(state.current?.data);
        if (teamAutoOn) {
          teamSession.appendChild(element('p', 'crypt-lord-game-shell__battle-hint',
            team.phase === 'tactic' ? '托管中 · 战术结算'
              : autoDrives ? '托管中 · AI 代打' : '托管中 · 非玩家行动'));
        } else if (team.phase === 'tactic' && possessionChoice?.active) {
          const maintenance = element('section', 'crypt-lord-game-shell__battle-leave-maintenance');
          maintenance.append(
            element('h3', '', `${possessionChoice.subtype} · ${possessionChoice.name}`),
            element('p', '', `${possessionChoice.stat}消耗 ${possessionChoice.cost} · 当前 ${
              possessionChoice.balance} · 扣后 ${possessionChoice.after}`),
            element('p', '', `抵抗值 ${possessionChoice.defense} · 本体离场 · 每轮维持重新拼点`));
          if (possessionChoice.reason)
            maintenance.appendChild(element('p', 'is-blocked', possessionChoice.reason));
          const commands = element('div', 'crypt-lord-game-shell__row');
          for (const [mode, label] of [['continue', '继续附身'], ['release', '解除附身']]) {
            const command = button(label, 'crypt-lord-game-shell__button', () => {
              void commitBattle(data => {
                const result = teamBattleState.possession(data, { mode });
                return result.ok ? teamBattleState.advanceAuto(result.data) : result;
              });
            });
            command.disabled = mode === 'continue' && !possessionChoice.canContinue;
            commands.appendChild(command);
          }
          maintenance.appendChild(commands);
          teamSession.appendChild(maintenance);
        } else if (team.phase === 'tactic' && hardOccupied) {
          teamSession.append(
            element('p', 'crypt-lord-game-shell__battle-hint', '本轮受到硬控，无法参与战术。'),
            button('跳过战术阶段', 'crypt-lord-game-shell__button', () => {
              void commitBattle(data => {
                const result = teamBattleState.tactic(data);
                return result.ok ? teamBattleState.advanceAuto(result.data) : result;
              });
            }));
        } else if (team.phase === 'tactic' && leaveChoice?.away) {
          const maintenance = element('section', 'crypt-lord-game-shell__battle-leave-maintenance');
          maintenance.appendChild(element('h3', '', leaveChoice.subtype));
          maintenance.appendChild(element('p', '',
            `当前灵性 ${leaveChoice.spirit} · 本轮维持 ${leaveChoice.cost} 点灵性`));
          if (!leaveChoice.canStay) maintenance.appendChild(element('p', 'is-blocked', '灵性不足，需返场。'));
          const commands = element('div', 'crypt-lord-game-shell__row');
          for (const [mode, label] of [['stay', '继续离场'], ['return', '返场']]) {
            const command = button(label, 'crypt-lord-game-shell__button', () => {
              void commitBattle(data => {
                const result = teamBattleState.activeLeave(data, { mode });
                return result.ok ? teamBattleState.advanceAuto(result.data) : result;
              });
            });
            command.disabled = mode === 'stay' && !leaveChoice.canStay;
            commands.appendChild(command);
          }
          maintenance.appendChild(commands);
          teamSession.appendChild(maintenance);
        } else if (team.phase === 'tactic') {
          const soulChoice = teamBattleState.grazingSwitchOptions(state.current?.data);
          const soulToken = `${state.chatToken}:${state.current?.message_id}:${team.id}:${team.round}`;
          if (state.battleSoulDraft?.token !== soulToken) state.battleSoulDraft = null;
          if (soulChoice) {
            const bar = element('div', 'crypt-lord-game-shell__soul-toolbar');
            bar.appendChild(element('span', '', `激活灵魂：${soulChoice.active.join('、') || '无'}`));
            const open = button('切换激活灵魂', 'crypt-lord-game-shell__button', () => {
              state.battleSoulDraft = { token: soulToken, names: [...soulChoice.active] };
              state.battleBorrow = null;
              renderBattleSystem();
            });
            open.disabled = state.battleBusy || Boolean(soulChoice.reason) || Boolean(state.battleSoulDraft);
            bar.appendChild(open);
            teamSession.appendChild(bar);
          }
          if (state.battleSoulDraft && soulChoice && !soulChoice.reason) {
            const draft = state.battleSoulDraft;
            const editor = element('div', 'crypt-lord-game-shell__soul-editor');
            editor.appendChild(element('h3', '', '激活组合'));
            const count = element('p', 'crypt-lord-game-shell__muted');
            const updateCount = () => { count.textContent =
              `已选 ${draft.names.length}/${soulChoice.capacity} · 切换消耗 ${soulChoice.cost} 灵性`; };
            updateCount();
            editor.appendChild(count);
            for (const row of soulChoice.rows) {
              const label = element('label', 'crypt-lord-game-shell__soul-option');
              const input = element('input'); input.type = 'checkbox';
              input.checked = draft.names.includes(row.name);
              const released = soulChoice.locked.includes(row.name);
              input.disabled = state.battleBusy || released;
              input.setAttribute('aria-label', `激活灵魂 ${row.name}`);
              input.addEventListener('change', () => {
                if (input.checked && draft.names.length >= soulChoice.capacity) {
                  input.checked = false; notify('激活数量已达上限', 'warning'); return;
                }
                draft.names = input.checked ? [...draft.names, row.name]
                  : draft.names.filter(name => name !== row.name);
                updateCount();
              });
              const detail = element('span');
              detail.append(element('strong', '', row.name),
                element('small', 'crypt-lord-game-shell__muted',
                  `${row.sequence}${released ? ' · 外放中，已锁定' : ''}`));
              label.append(input, detail); editor.appendChild(label);
            }
            const commands = element('div', 'crypt-lord-game-shell__scroll-actions');
            const cancel = button('取消切换', 'crypt-lord-game-shell__button', () => {
              state.battleSoulDraft = null; renderBattleSystem();
            });
            const confirm = button('确认激活组合', 'crypt-lord-game-shell__button', () => {
              const names = [...new Set([...draft.names, ...soulChoice.locked])];
              void commitBattle(data => {
                const result = teamBattleState.switchGrazing(data, names, { locked: abilityLocked() });
                if (result.ok) state.battleSoulDraft = null;
                return result;
              });
            });
            cancel.disabled = confirm.disabled = state.battleBusy;
            commands.append(cancel, confirm); editor.appendChild(commands);
            teamSession.appendChild(editor);
          } else {
          state.battleSoulDraft = null;
          const borrowManager = modules['cryptLord.battleAbilityBorrow'];
          const borrowChoices = teamBattleState.abilityBorrowOptions?.(state.current?.data) || [];
          const borrowToken = `${state.current?.message_id}:${team.round}:${team.log[0]?.at}`;
          if (state.battleBorrow?.token !== borrowToken) state.battleBorrow = { token: borrowToken };
          const draft = state.battleBorrow;
          const borrowControls = element('div', 'crypt-lord-game-shell__battle-borrow-controls');
          const borrowAuthority = element('select', 'crypt-lord-game-shell__settings-input');
          borrowAuthority.setAttribute('aria-label', '战术身份');
          for (const row of [{ authority: '', name: '本体战术' }, ...borrowChoices]) {
            const option = element('option', '', row.name);
            option.value = row.authority; borrowAuthority.appendChild(option);
          }
          const authority = borrowChoices.find(row => row.authority === draft.authority);
          if (!authority) { delete draft.authority; delete draft.source; delete draft.ability; }
          borrowAuthority.value = draft.authority || '';
          const borrowSource = element('select', 'crypt-lord-game-shell__settings-input');
          borrowSource.setAttribute('aria-label', '借用能力来源');
          for (const row of authority?.sources || []) {
            const option = element('option', '', row.name); option.value = row.id; borrowSource.appendChild(option);
          }
          if (!authority?.sources.some(row => row.id === draft.source)) draft.source = borrowSource.value;
          borrowSource.value = draft.source || '';
          const source = authority?.sources.find(row => row.id === draft.source);
          const borrowAbility = element('select', 'crypt-lord-game-shell__settings-input');
          borrowAbility.setAttribute('aria-label', '借用能力');
          for (const row of source?.abilities || []) {
            const option = element('option', '', `${row.group} · ${row.label}`);
            option.value = row.id; borrowAbility.appendChild(option);
          }
          if (!source?.abilities.some(row => row.id === draft.ability)) draft.ability = borrowAbility.value;
          borrowAbility.value = draft.ability || '';
          const borrowed = source?.abilities.find(row => row.id === draft.ability);
          const tacticEngine = borrowed ? borrowManager.facade(teamBattleState,
            () => state.current.data, draft) : teamBattleState;
          for (const [select, key] of [[borrowAuthority, 'authority'], [borrowSource, 'source'], [borrowAbility, 'ability']])
            select.addEventListener('change', () => { draft[key] = select.value; void renderBattleSystem(); });
          borrowSource.hidden = borrowAbility.hidden = !authority;
          borrowControls.append(borrowAuthority, borrowSource, borrowAbility);
          if (authority) borrowControls.append(element('p', '',
            `权柄灵性 ${authority.cost} · 扣后 ${Math.max(0, authority.balance - authority.cost)} · 原能力另外扣费 · 次数扣在来源，资源与效果归施法者`));
          if (authority && !borrowed) borrowControls.append(element('p', 'is-blocked', '没有理论上可借用的敌方能力。'));
          if (borrowChoices.length) teamSession.appendChild(borrowControls);
          const controls = element('div', 'crypt-lord-game-shell__battle-actions');
          const action = element('select', 'crypt-lord-game-shell__settings-input');
          tacticAction = action;
          const skillControl = tacticEngine.skillControlOptions(state.current?.data);
          const fieldChoices = tacticEngine.fieldEffectOptions(state.current?.data);
          const transferChoices = tacticEngine.effectTransferOptions(state.current?.data);
          const briberyChoices = tacticEngine.briberyOptions(state.current?.data);
          const balanceChoice = tacticEngine.balanceOptions?.(state.current?.data);
          const punishmentChoice = tacticEngine.punishmentOptions?.(state.current?.data);
          const mythicChoices = tacticEngine.mythicOptions?.(state.current?.data) || [];
          const exileChoices = tacticEngine.exileOptions?.(state.current?.data) || [];
          const eventChoices = tacticEngine.battleEventOptions?.(state.current?.data) || [];
          const rewindChoice = tacticEngine.rewindOptions?.(state.current?.data);
          const extraChoices = tacticEngine.extraActionOptions?.(state.current?.data) || [];
          const hardChoices = tacticEngine.hardControlOptions?.(state.current?.data) || [];
          const mindChoice = tacticEngine.mindDepriveOptions?.(state.current?.data);
          const tempChoices = tacticEngine.tempControlOptions?.(state.current?.data) || [];
          const permanentChoices = tacticEngine.permanentControlOptions?.(state.current?.data) || [];
          const possessionChoices = possessionChoice?.choices || [];
          const ruleChoices = tacticEngine.ruleChangeOptions?.(state.current?.data) || [];
          const environmentChoices = tacticEngine.environmentOptions?.(state.current?.data) || [];
          const fundamentalChoices = tacticEngine.fundamentalOptions?.(state.current?.data) || [];
          const summonChoices = tacticEngine.summonOptions?.(state.current?.data) || [];
          for (const label of ['待命', '对角色使用战术', '改变地形',
            ...fieldChoices.length ? ['施加效果'] : [],
            ...transferChoices.length ? ['效果传递'] : [],
            ...briberyChoices.length ? ['贿赂'] : [],
            ...balanceChoice ? ['平衡'] : [],
            ...punishmentChoice ? ['惩戒'] : [],
            ...mythicChoices.length ? ['形态'] : [],
            ...exileChoices.length ? ['放逐'] : [],
            ...eventChoices.length ? ['制造战场事件'] : [],
            ...rewindChoice ? ['回溯'] : [],
            ...extraChoices.length ? ['额外行动'] : [],
            ...hardChoices.length ? ['硬控'] : [],
            ...mindChoice ? ['心智剥夺'] : [],
            ...tempChoices.length ? ['阵营短控'] : [],
            ...permanentChoices.length ? ['永久控制'] : [],
            ...possessionChoices.length ? ['附身'] : [],
            ...ruleChoices.length ? ['规则修改'] : [],
            ...environmentChoices.length ? ['改变环境'] : [],
            ...fundamentalChoices.length ? ['底层规则修改'] : [],
            ...summonChoices.length ? ['召唤'] : [],
            ...leaveChoice?.choices.length ? ['主动离场'] : [],
            ...Object.keys(skillControl?.modes || {}).length ? ['技能干涉'] : []]) {
            const option = element('option', '', label); option.value = label; action.appendChild(option);
          }
          const target = element('select', 'crypt-lord-game-shell__settings-input');
          for (const unit of team.units.filter(row => row.hp > 0 && !row.exiled && !row.offField && !row.activeLeaving && !row.possessedHidden)) {
            const option = element('option', '', `${unit.side === 'ally' ? '我方' : '敌方'} · ${unit.name}`);
            option.value = unit.id; target.appendChild(option);
          }
          const description = element('textarea', 'crypt-lord-game-shell__settings-input');
          description.rows = 2;
          description.placeholder = '写明依据的能力、手段和目标；待命可留空';
          description.maxLength = 500;
          const terrainControls = element('div', 'crypt-lord-game-shell__battle-terrain-controls');
          const operation = element('select', 'crypt-lord-game-shell__settings-input');
          for (const [value, label] of [['add', '添加地形'], ['remove', '移除地形']]) {
            const option = element('option', '', label); option.value = value; operation.appendChild(option);
          }
          const kind = element('select', 'crypt-lord-game-shell__settings-input');
          const passable = element('option', '', '通行地形'); passable.value = 'passable';
          kind.appendChild(passable);
          const presets = modules['cryptLord.battleTerrainPresets']?.options() || [];
          for (const preset of presets) {
            const option = element('option', '', preset.name); option.value = preset.id; kind.appendChild(option);
          }
          const terrainName = element('input', 'crypt-lord-game-shell__settings-input');
          terrainName.placeholder = '通行地形名称';
          terrainName.maxLength = 40;
          const clear = element('select', 'crypt-lord-game-shell__settings-input');
          const controlFields = element('div', 'crypt-lord-game-shell__battle-terrain-controls');
          const controlTarget = element('select', 'crypt-lord-game-shell__settings-input');
          const controlMode = element('select', 'crypt-lord-game-shell__settings-input');
          const controlSkill = element('select', 'crypt-lord-game-shell__settings-input');
          controlTarget.setAttribute('aria-label', '技能干涉目标');
          controlMode.setAttribute('aria-label', '技能干涉模式');
          controlSkill.setAttribute('aria-label', '技能干涉技能');
          const controlInfo = element('p', 'crypt-lord-game-shell__battle-field-info');
          const syncControlInfo = () => {
            const target = skillControl?.targets.find(row => row.id === controlTarget.value);
            const skill = target?.skills.find(row => row.name === controlSkill.value);
            controlInfo.textContent = `消耗 ${skillControl?.cost ?? 0} 点灵性（成败均扣） · 持续 2 个完整行动回合${
              skill?.last && controlMode.value !== '复制' ? ' · 最后一技：目标拼点 ×3' : ''}${
              skill?.banned ? ' · 已封锁：成功后刷新期限' : ''}${
              skillControl?.spirit < skillControl?.cost ? ' · 当前灵性不足' : ''}`;
          };
          for (const [mode, ability] of Object.entries(skillControl?.modes || {})) {
            const option = element('option', '', `${mode} · ${ability}`);
            option.value = mode; controlMode.appendChild(option);
          }
          for (const unit of skillControl?.targets || []) {
            const option = element('option', '', unit.name);
            option.value = unit.id; controlTarget.appendChild(option);
          }
          const syncControlSkills = () => {
            controlSkill.replaceChildren();
            const row = skillControl?.targets.find(unit => unit.id === controlTarget.value);
            for (const skill of row?.skills || []) {
              const option = element('option', '',
                `${skill.name}${skill.banned ? ' · 已封锁' : ''}`);
              option.value = skill.name; controlSkill.appendChild(option);
            }
            syncControlInfo();
          };
          controlTarget.addEventListener('change', syncControlSkills);
          controlMode.addEventListener('change', syncControlInfo);
          controlSkill.addEventListener('change', syncControlInfo);
          syncControlSkills();
          controlFields.append(controlTarget, controlMode, controlSkill, controlInfo);
          const fieldControls = element('div', 'crypt-lord-game-shell__battle-field-controls');
          const fieldSubtype = element('select', 'crypt-lord-game-shell__settings-input');
          fieldSubtype.setAttribute('aria-label', '施加效果能力');
          const fieldTarget = element('select', 'crypt-lord-game-shell__settings-input');
          fieldTarget.setAttribute('aria-label', '施加效果目标');
          const fieldInfo = element('p', 'crypt-lord-game-shell__battle-field-info');
          const fieldPreview = element('div', 'crypt-lord-game-shell__battle-field-preview');
          for (const choice of fieldChoices) {
            const option = element('option', '', `${choice.action} · ${choice.name}`);
            option.value = choice.subtype; fieldSubtype.appendChild(option);
          }
          const syncFieldPreview = () => {
            const choice = fieldChoices.find(row => row.subtype === fieldSubtype.value);
            fieldInfo.textContent = choice
              ? `${choice.description} · 消耗 ${choice.cost} 点${choice.resource}${Number.isFinite(choice.remaining) ? ` · 本场剩余 ${choice.remaining} 次` : ''}${choice.reason ? ` · ${choice.reason}` : ''}`
              : '';
            fieldPreview.replaceChildren();
            if (choice?.hint) fieldPreview.appendChild(element('p', '', choice.hint));
            for (const row of tacticEngine.fieldEffectPreview(state.current?.data,
              fieldSubtype.value, fieldTarget.value))
              fieldPreview.appendChild(element('p', row.blocked || !row.power ? 'is-blocked' : '',
                `${row.name} · ${row.detail}${row.blocked ? ' · 已有不弱于本次的同类效果' : ''}`));
          };
          const syncFieldTargets = () => {
            const choice = fieldChoices.find(row => row.subtype === fieldSubtype.value);
            const previous = fieldTarget.value;
            fieldTarget.replaceChildren();
            fieldTarget.hidden = !choice?.needsPick;
            for (const unit of choice?.targets || []) {
              const option = element('option', '', `${unit.side === 'ally' ? '我方' : '敌方'} · ${unit.name}`);
              option.value = unit.id; fieldTarget.appendChild(option);
            }
            if (choice?.targets.some(row => row.id === previous)) fieldTarget.value = previous;
            syncFieldPreview();
          };
          fieldSubtype.addEventListener('change', syncFieldTargets);
          fieldTarget.addEventListener('change', syncFieldPreview);
          fieldControls.append(fieldSubtype, fieldTarget, fieldInfo, fieldPreview);
          syncFieldTargets();
          const transferControls = element('div', 'crypt-lord-game-shell__battle-transfer-controls');
          const transferSubtype = element('select', 'crypt-lord-game-shell__settings-input');
          transferSubtype.setAttribute('aria-label', '效果传递能力');
          const transferTarget = element('select', 'crypt-lord-game-shell__settings-input');
          transferTarget.setAttribute('aria-label', '效果传递目标');
          const transferInfo = element('p', 'crypt-lord-game-shell__battle-transfer-info');
          const transferPreview = element('div', 'crypt-lord-game-shell__battle-transfer-preview');
          for (const choice of transferChoices) {
            const option = element('option', '', choice.name); option.value = choice.subtype;
            transferSubtype.appendChild(option);
          }
          const syncTransferPreview = () => {
            const choice = transferChoices.find(row => row.subtype === transferSubtype.value);
            transferInfo.textContent = choice
              ? `${choice.description} · 消耗 ${choice.cost} 点灵性 · ${choice.direction}` : '';
            transferPreview.replaceChildren();
            const value = tacticEngine.effectTransferPreview(state.current?.data,
              transferSubtype.value, transferTarget.value);
            if (value?.current) transferPreview.appendChild(element('p', '',
              `现有关系：${value.current.name} → ${value.current.target} · 剩余 ${value.current.rounds} 回合`));
            if (value) transferPreview.appendChild(element('p', '',
              `扣费后出手属性 ${value.casterValue} · 目标六维最高 ${value.targetValue ?? '未选择'}`));
            if (choice?.gift) {
              for (const effect of choice.gifts) transferPreview.appendChild(element('p', '',
                `${effect.name} · ${effect.power}${effect.valueType === 'percentage' ? '%' : '点'} · ${effect.duration} 回合`));
              if (!choice.gifts.length) transferPreview.appendChild(element('p', 'is-blocked', '当前没有可赠予的负面效果。'));
            } else if (choice) transferPreview.appendChild(element('p', '',
              '成功后从下一回合起持续三个完整回合；刷新或换人失败时保留原关系。'));
            if (value?.reason) transferPreview.appendChild(element('p', 'is-blocked', value.reason));
          };
          const syncTransferTargets = () => {
            const choice = transferChoices.find(row => row.subtype === transferSubtype.value);
            const previous = transferTarget.value;
            transferTarget.replaceChildren();
            for (const unit of choice?.targets || []) {
              const option = element('option', '', unit.name); option.value = unit.id;
              transferTarget.appendChild(option);
            }
            if (choice?.targets.some(row => row.id === previous)) transferTarget.value = previous;
            syncTransferPreview();
          };
          transferSubtype.addEventListener('change', syncTransferTargets);
          transferTarget.addEventListener('change', syncTransferPreview);
          transferControls.append(transferSubtype, transferTarget, transferInfo, transferPreview);
          syncTransferTargets();
          const briberyControls = element('div', 'crypt-lord-game-shell__battle-bribery-controls');
          const briberySubtype = element('select', 'crypt-lord-game-shell__settings-input');
          briberySubtype.setAttribute('aria-label', '贿赂能力');
          const briberyTarget = element('select', 'crypt-lord-game-shell__settings-input');
          briberyTarget.setAttribute('aria-label', '贿赂目标');
          const briberyInfo = element('p', 'crypt-lord-game-shell__battle-bribery-info');
          const briberyPreview = element('div', 'crypt-lord-game-shell__battle-bribery-preview');
          for (const choice of briberyChoices) {
            const option = element('option', '', choice.name); option.value = choice.subtype;
            briberySubtype.appendChild(option);
          }
          const syncBriberyPreview = () => {
            const value = tacticEngine.briberyPreview(state.current?.data,
              briberySubtype.value, briberyTarget.value);
            briberyPreview.replaceChildren();
            if (!value) { briberyInfo.textContent = ''; return; }
            const effect = briberySubtype.value === '贿赂：削弱'
              ? `仅针对发动者的攻击及防御 −${value.power}%`
              : briberySubtype.value === '贿赂：关联' ? '仅发动者对该目标的战术拼点 ×1.2'
                : '禁止直接攻击发动者或选其为范围中心 · 5% 概率临时倒戈一回合';
            briberyInfo.textContent = `${effect} · 消耗 ${value.cost} 点灵性 · 持续 ${value.rounds} 回合`;
            briberyPreview.appendChild(element('p', '',
              `扣费后出手属性 ${value.casterValue} · 目标灵性/理智/人性最高 ${value.targetValue ?? '未选择'}`));
            if (value.current) briberyPreview.appendChild(element('p', '',
              `现有关系：${value.current.target} · 第 ${value.current.until} 回合末到期`));
            if (value.reason) briberyPreview.appendChild(element('p', 'is-blocked', value.reason));
          };
          const syncBriberyTargets = () => {
            const choice = briberyChoices.find(row => row.subtype === briberySubtype.value);
            const previous = briberyTarget.value;
            briberyTarget.replaceChildren();
            for (const unit of choice?.targets || []) {
              const option = element('option', '', unit.name); option.value = unit.id;
              briberyTarget.appendChild(option);
            }
            if (choice?.targets.some(row => row.id === previous)) briberyTarget.value = previous;
            syncBriberyPreview();
          };
          briberySubtype.addEventListener('change', syncBriberyTargets);
          briberyTarget.addEventListener('change', syncBriberyPreview);
          briberyControls.append(briberySubtype, briberyTarget, briberyInfo, briberyPreview);
          syncBriberyTargets();
          const balanceControls = element('div', 'crypt-lord-game-shell__battle-balance-controls');
          const balanceTarget = element('select', 'crypt-lord-game-shell__settings-input');
          balanceTarget.setAttribute('aria-label', '平衡目标');
          for (const unit of balanceChoice?.targets || []) {
            const option = element('option', '', `${unit.name} · ${unit.cost} 点 · ${unit.duration} 回合`);
            option.value = unit.id;
            balanceTarget.appendChild(option);
          }
          const balanceInfo = element('div', 'crypt-lord-game-shell__battle-balance-preview');
          const syncBalancePreview = () => {
            balanceInfo.replaceChildren();
            const value = tacticEngine.balancePreview?.(state.current?.data, balanceTarget.value);
            if (!value) return;
            balanceInfo.appendChild(element('strong', '', `${value.name} · 平衡点数 ${value.pointsLeft}/${value.maxPoints}`));
            if (value.target) {
              balanceInfo.appendChild(element('p', '',
                `消耗 ${value.target.cost} 点 · 维持 ${value.target.duration} 回合 · 第 ${value.activeFromRound} 回合起生效`));
              balanceInfo.appendChild(element('p', '',
                `第 ${value.expireAfterRound} 回合末结束 · ${value.mode === 'refresh' ? '刷新关系'
                  : value.mode === 'switch' ? '切换对象' : '建立关系'}`));
            }
            if (value.current) {
              const unit = team.units.find(row => row.id === value.current.targetId);
              balanceInfo.appendChild(element('p', '',
                `现有平衡 · ${unit?.name || value.current.targetId} · 第 ${value.current.expireAfterRound} 回合末结束`));
            }
            if (value.reason) balanceInfo.appendChild(element('p', 'is-blocked', value.reason));
          };
          balanceTarget.addEventListener('change', syncBalancePreview);
          balanceControls.append(balanceTarget, balanceInfo);
          syncBalancePreview();
          const punishmentControls = element('div', 'crypt-lord-game-shell__battle-punishment-controls');
          const punishmentTarget = element('select', 'crypt-lord-game-shell__settings-input');
          punishmentTarget.setAttribute('aria-label', '惩戒目标');
          for (const unit of punishmentChoice?.targets || []) {
            const option = element('option', '', unit.name);
            option.value = unit.id;
            punishmentTarget.appendChild(option);
          }
          const punishmentInfo = element('div', 'crypt-lord-game-shell__battle-punishment-preview');
          const syncPunishmentPreview = () => {
            punishmentInfo.replaceChildren();
            const value = tacticEngine.punishmentPreview?.(state.current?.data, punishmentTarget.value);
            if (!value) return;
            punishmentInfo.appendChild(element('strong', '', `${value.name} · 定向伤害 ×${value.multiplier}`));
            punishmentInfo.appendChild(element('p', '',
              `灵性 ${value.spirit} → ${value.afterSpirit} · 消耗 ${value.cost}`));
            punishmentInfo.appendChild(element('p', '', value.current
              ? `当前对象：${value.current.name} · 切换对象` : '当前对象：无'));
            if (value.reason) punishmentInfo.appendChild(element('p', 'is-blocked', value.reason));
          };
          punishmentTarget.addEventListener('change', syncPunishmentPreview);
          punishmentControls.append(punishmentTarget, punishmentInfo);
          syncPunishmentPreview();
          const mythicControls = element('div', 'crypt-lord-game-shell__battle-mythic-controls');
          const mythicKind = element('select', 'crypt-lord-game-shell__settings-input');
          mythicKind.setAttribute('aria-label', '形态种类');
          for (const choice of mythicChoices) {
            const option = element('option', '', choice.name);
            option.value = choice.id;
            mythicKind.appendChild(option);
          }
          const mythicInfo = element('div', 'crypt-lord-game-shell__battle-mythic-preview');
          const syncMythicPreview = () => {
            mythicInfo.replaceChildren();
            const choice = mythicChoices.find(row => row.id === mythicKind.value);
            if (!choice) return;
            mythicInfo.appendChild(element('strong', '',
              `${choice.name} · 增伤/减伤 ${choice.pct}% · ${choice.rounds} 回合`));
            mythicInfo.appendChild(element('p', '',
              `失控代价 +${choice.corruption}% · 冷却 ${choice.cooldownDays} 个游戏日`));
            if (choice.description) mythicInfo.appendChild(element('p', '', choice.description));
            if (choice.reason) mythicInfo.appendChild(element('p', 'is-blocked', choice.reason));
          };
          mythicKind.addEventListener('change', syncMythicPreview);
          mythicControls.append(mythicKind, mythicInfo);
          syncMythicPreview();
          const exileControls = element('div', 'crypt-lord-game-shell__battle-exile-controls');
          const exileKind = element('select', 'crypt-lord-game-shell__settings-input');
          exileKind.setAttribute('aria-label', '放逐种类');
          const exileTarget = element('select', 'crypt-lord-game-shell__settings-input');
          exileTarget.setAttribute('aria-label', '放逐目标');
          const exileInfo = element('p', 'crypt-lord-game-shell__battle-exile-preview');
          for (const choice of exileChoices) {
            const option = element('option', '', choice.subtype);
            option.value = choice.subtype; exileKind.appendChild(option);
          }
          const syncExile = () => {
            const choice = exileChoices.find(row => row.subtype === exileKind.value);
            exileTarget.replaceChildren();
            for (const target of choice?.targets || []) {
              const option = element('option', '', target.name);
              option.value = target.id; exileTarget.appendChild(option);
            }
            exileInfo.textContent = choice
              ? `消耗 ${choice.cost} 灵性 · 离场 ${choice.rounds} 回合 · ${choice.returnAt === 'caster' ? '放逐者身边回场' : '原格回场'}${choice.poison ? ` · 每回合 ${choice.poison} 点活力伤害` : ' · 无附带伤害'}${choice.reason ? ` · ${choice.reason}` : ''}`
              : '';
          };
          exileKind.addEventListener('change', syncExile);
          exileControls.append(exileKind, exileTarget, exileInfo);
          syncExile();
          const eventControls = element('div', 'crypt-lord-game-shell__battle-event-controls');
          const eventKind = element('select', 'crypt-lord-game-shell__settings-input');
          eventKind.setAttribute('aria-label', '战场事件种类');
          const eventInfo = element('div', 'crypt-lord-game-shell__battle-event-preview');
          for (const choice of eventChoices) {
            const option = element('option', '', `${choice.name} · 剩余 ${choice.remaining} 次`);
            option.value = choice.subtype; eventKind.appendChild(option);
          }
          const syncEvent = () => {
            eventInfo.replaceChildren();
            const choice = eventChoices.find(row => row.subtype === eventKind.value);
            if (!choice) return;
            eventInfo.appendChild(element('p', '', choice.intro));
            eventInfo.appendChild(element('strong', '',
              `消耗 ${choice.cost} 灵性 · 每次 ${choice.power} 点活力 · 持续 ${choice.rounds} 回合`));
            for (const line of [...choice.rules, choice.tail])
              eventInfo.appendChild(element('p', '', line));
            if (choice.reason) eventInfo.appendChild(element('p', 'is-blocked', choice.reason));
          };
          eventKind.addEventListener('change', syncEvent);
          eventControls.append(eventKind, eventInfo);
          syncEvent();
          const rewindControls = element('div', 'crypt-lord-game-shell__battle-rewind-controls');
          const rewindKind = element('select', 'crypt-lord-game-shell__settings-input');
          rewindKind.setAttribute('aria-label', '回溯方式');
          let rewindRound = rewindChoice?.rounds.find(row => row.differs)?.round;
          for (const choice of rewindChoice?.choices || []) {
            const option = element('option', '', `${choice.subtype} · 剩余 ${choice.remaining} 次`);
            option.value = choice.subtype; rewindKind.appendChild(option);
          }
          const rewindInfo = element('div', 'crypt-lord-game-shell__battle-rewind-preview');
          const syncRewind = () => {
            rewindInfo.replaceChildren();
            if (!rewindChoice) return;
            rewindInfo.appendChild(element('strong', '', '必定成功 · 无属性消耗'));
            rewindInfo.appendChild(element('p', '',
              '恢复自身六维当前值与上限；位置、效果、标签、被禁技能与阵营保持现状。保命、召唤与化形等已付出的次数及冷却不退还。'));
            const choice = rewindChoice.choices.find(row => row.subtype === rewindKind.value);
            if (choice?.remaining === 0 || rewindChoice.reason)
              rewindInfo.appendChild(element('p', 'is-blocked', choice?.remaining === 0
                ? '本场已经用完这种回溯方式。' : rewindChoice.reason));
            for (const row of rewindChoice.rounds) {
              const label = element('label', 'crypt-lord-game-shell__battle-rewind-round');
              const radio = element('input');
              radio.type = 'radio'; radio.name = 'crypt-lord-rewind-round';
              radio.value = String(row.round);
              radio.setAttribute('aria-label', `回溯至第 ${row.round} 回合`);
              radio.checked = row.round === rewindRound;
              radio.disabled = !row.differs;
              const details = element('div', 'crypt-lord-game-shell__battle-rewind-values');
              details.appendChild(element('strong', '', `第 ${row.round} 回合开始${row.differs ? '' : ' · 与现在相同'}`));
              for (const [key, was] of Object.entries(row.stats)) {
                const diff = was - rewindChoice.current[key];
                const value = element('span', diff > 0 ? 'is-gain' : diff < 0 ? 'is-loss' : '',
                  `${key.replace('当前', '')} ${was}/${row.maxStats[key]}${diff ? `（${diff > 0 ? '+' : ''}${diff}）` : ''}`);
                details.appendChild(value);
              }
              radio.addEventListener('change', () => {
                rewindRound = row.round;
                action.dispatchEvent(new Event('change'));
              });
              label.append(radio, details); rewindInfo.appendChild(label);
            }
          };
          rewindKind.addEventListener('change', () => {
            syncRewind(); action.dispatchEvent(new Event('change'));
          });
          rewindControls.append(rewindKind, rewindInfo);
          syncRewind();
          const leaveControls = element('div', 'crypt-lord-game-shell__battle-leave-controls');
          const leaveKind = element('select', 'crypt-lord-game-shell__settings-input');
          leaveKind.setAttribute('aria-label', '主动离场方式');
          const leaveInfo = element('div', 'crypt-lord-game-shell__battle-leave-preview');
          for (const choice of leaveChoice?.choices || []) {
            const option = element('option', '', choice.subtype);
            option.value = choice.subtype; leaveKind.appendChild(option);
          }
          const syncLeave = () => {
            leaveInfo.replaceChildren();
            const choice = leaveChoice?.choices.find(row => row.subtype === leaveKind.value);
            if (!choice) return;
            leaveInfo.appendChild(element('p', '', `${choice.description} 进入无消耗 · 每轮维持 ${leaveChoice.cost} 灵性`));
            leaveInfo.appendChild(element('p', '', choice.rivals.length
              ? `阻止者：${choice.rivals.map(row => `${row.name}（灵性 ${row.spirit}）`).join('、')}`
              : '当前没有合格阻止者'));
            if (!choice.possible) leaveInfo.appendChild(element('p', 'is-blocked', '当前灵性无法赢过所有阻止者。'));
          };
          leaveKind.addEventListener('change', syncLeave);
          leaveControls.append(leaveKind, leaveInfo);
          syncLeave();
          const extraControls = element('div', 'crypt-lord-game-shell__battle-extra-controls');
          const extraKind = element('select', 'crypt-lord-game-shell__settings-input');
          extraKind.setAttribute('aria-label', '额外行动方式');
          for (const choice of extraChoices) {
            const option = element('option', '', choice.name);
            option.value = choice.subtype; extraKind.appendChild(option);
          }
          const extraInfo = element('div', 'crypt-lord-game-shell__battle-extra-preview');
          const syncExtra = () => {
            const choice = extraChoices.find(row => row.subtype === extraKind.value);
            extraInfo.replaceChildren();
            if (!choice) return;
            extraInfo.append(
              element('strong', '', `虚影 ${choice.count} 次行动 · 剩余 ${choice.remaining}/${choice.uses} 次`),
              element('p', '', `灵性消耗 ${choice.cost} · 当前 ${team.units.find(unit => unit.source === 'player')?.spirit}`),
              element('p', '', '必定成功 · 本体行动后连续行动 · 共用本体技能、位置与资源'),
              element('p', '', '每次刷新移动力；持续效果不重复结算；本体无法行动时剩余虚影作废。'));
            if (choice.reason || !choice.remaining)
              extraInfo.appendChild(element('p', 'is-blocked', choice.reason || '本场额外行动次数已用完。'));
          };
          extraKind.addEventListener('change', () => {
            syncExtra(); action.dispatchEvent(new Event('change'));
          });
          extraControls.append(extraKind, extraInfo);
          syncExtra();
          const hardControls = element('div', 'crypt-lord-game-shell__battle-hard-controls');
          const hardKind = element('select', 'crypt-lord-game-shell__settings-input');
          hardKind.setAttribute('aria-label', '硬控方式');
          for (const choice of hardChoices) {
            const option = element('option', '', choice.name);
            option.value = choice.subtype; hardKind.appendChild(option);
          }
          const hardTarget = element('select', 'crypt-lord-game-shell__settings-input');
          hardTarget.setAttribute('aria-label', '硬控目标');
          const hardInfo = element('div', 'crypt-lord-game-shell__battle-hard-preview');
          const syncHardInfo = () => {
            const choice = hardChoices.find(row => row.subtype === hardKind.value);
            const picked = choice?.targets.find(row => row.id === hardTarget.value);
            hardInfo.replaceChildren();
            if (!choice) return;
            hardInfo.append(
              element('strong', '', `灵性消耗 ${choice.cost} · 当前 ${choice.spirit}`),
              element('p', '', `扣费后出手值 ${choice.after} · 目标抵抗值 ${picked?.defense ?? '无可选目标'}`),
              element('p', '', `${choice.range == null ? '不限距离' : `切比雪夫距离 ${choice.range} 格`} · 成败都扣费 · 无次数限制`),
              element('p', '', '成功后跳过下一回合行动并占用战术位；持续效果照常结算，已有硬控不叠加、不刷新。'));
            if (choice.reason) hardInfo.appendChild(element('p', 'is-blocked', choice.reason));
          };
          const syncHard = () => {
            const choice = hardChoices.find(row => row.subtype === hardKind.value);
            hardTarget.replaceChildren();
            for (const row of choice?.targets || []) {
              const option = element('option', '', row.name);
              option.value = row.id; hardTarget.appendChild(option);
            }
            syncHardInfo();
          };
          hardKind.addEventListener('change', () => { syncHard(); action.dispatchEvent(new Event('change')); });
          hardTarget.addEventListener('change', () => { syncHardInfo(); action.dispatchEvent(new Event('change')); });
          hardControls.append(hardKind, hardTarget, hardInfo);
          syncHard();
          const permanentControls = element('div', 'crypt-lord-game-shell__battle-permanent-controls');
          const permanentKind = element('select', 'crypt-lord-game-shell__settings-input');
          permanentKind.setAttribute('aria-label', '永久控制方式');
          for (const row of permanentChoices) {
            const option = element('option', '', row.subtype);
            option.value = row.subtype; permanentKind.appendChild(option);
          }
          const permanentTarget = element('select', 'crypt-lord-game-shell__settings-input');
          permanentTarget.setAttribute('aria-label', '永久控制目标');
          const permanentInfo = element('div', 'crypt-lord-game-shell__battle-permanent-preview');
          const syncPermanentInfo = () => {
            const choice = permanentChoices.find(row => row.subtype === permanentKind.value);
            const picked = choice?.targets.find(row => row.id === permanentTarget.value);
            permanentInfo.replaceChildren();
            if (!choice) return;
            permanentInfo.append(
              element('strong', '', `${choice.stat}消耗 ${choice.cost} · 当前 ${choice.balance} · 扣后 ${choice.after}`),
              element('p', '', `抵抗值 ${picked?.defense ?? '无可选对象'} · 出手倍率 ${picked?.penalty ?? '—'} · ${choice.range == null ? '不限距离' : `距离 ${choice.range} 格`}`),
              element('p', '', choice.subtype === '秘偶化'
                ? `${choice.current ? `当前 ${choice.current.stacks}/3 层` : '尚未建立过程'} · 成功三次永久转化 · 失败掉一层 · 每场完成一人`
                : `本场剩余 ${choice.remaining} 次 · 成败都扣费并消耗名额 · 成功永久转为友军`));
            if (choice.subtype === '秘偶化') permanentInfo.appendChild(element('p', '',
              '一、二层攻防速与移动削减40%、80%；施法者防速降低20%。未续同一目标即中断。'));
            if (choice.reason) permanentInfo.appendChild(element('p', 'is-blocked', choice.reason));
          };
          const syncPermanent = () => {
            const choice = permanentChoices.find(row => row.subtype === permanentKind.value);
            permanentTarget.replaceChildren();
            for (const row of choice?.targets || []) {
              const option = element('option', '', row.name);
              option.value = row.id; permanentTarget.appendChild(option);
            }
            if (choice?.current && choice.targets.some(row => row.id === choice.current.targetId))
              permanentTarget.value = choice.current.targetId;
            syncPermanentInfo();
          };
          permanentKind.addEventListener('change', () => { syncPermanent(); action.dispatchEvent(new Event('change')); });
          permanentTarget.addEventListener('change', () => { syncPermanentInfo(); action.dispatchEvent(new Event('change')); });
          permanentControls.append(permanentKind, permanentTarget, permanentInfo);
          syncPermanent();
          const ruleControls = element('div', 'crypt-lord-game-shell__battle-rule-controls');
          const ruleSelect = (label, rows) => {
            const select = element('select', 'crypt-lord-game-shell__settings-input');
            select.setAttribute('aria-label', label);
            for (const row of rows) {
              const option = element('option', '', row.label);
              option.value = row.key; select.appendChild(option);
            }
            return select;
          };
          const ruleKind = ruleSelect('规则能力', ruleChoices.map(row => ({ key: row.subtype, label: row.name })));
          const ruleScope = ruleSelect('规则范围', []);
          const ruleParam = ruleSelect('规则参数', []);
          const rulePreset = ruleSelect('规则预设', []);
          const ruleTarget = ruleSelect('规则目标', []);
          const ruleInfo = element('div', 'crypt-lord-game-shell__battle-rule-preview');
          const ruleRequest = () => ({ subtype: ruleKind.value, scope: ruleScope.value,
            param: ruleParam.value, presetKey: rulePreset.value, target: ruleTarget.value });
          const fillRule = (select, rows) => {
            const previous = select.value; select.replaceChildren();
            for (const row of rows) {
              const option = element('option', '', row.label);
              option.value = row.key; select.appendChild(option);
            }
            if (rows.some(row => row.key === previous)) select.value = previous;
          };
          const syncRuleInfo = () => {
            const choice = ruleChoices.find(row => row.subtype === ruleKind.value);
            ruleInfo.replaceChildren();
            if (!choice) return;
            const preview = tacticEngine.ruleChangePreview(state.current?.data, ruleRequest());
            ruleInfo.append(
              element('p', '', choice.description),
              element('p', '', `灵性消耗 ${choice.cost} · 当前 ${choice.balance} · 扣后 ${choice.after} · 成败都扣费`),
              element('p', '', `扣后出手值 ${choice.casterScore} · ${choice.rivals.length
                ? `对抗者：${choice.rivals.map(row => `${row.name} ${row.score}`).join('、')}`
                : '场上没有对抗者'}`));
            for (const part of preview.parts) ruleInfo.appendChild(element('p', '',
              `${part.targets.map(row => row.name).join('、')} · ${part.label} ${part.sign}${part.power}%`));
            ruleInfo.appendChild(element('p', '', '占用一个共享规则栏位 · 持续至替换、施加者或全部目标阵亡、战斗结束'));
            if (!preview.ok) ruleInfo.appendChild(element('p', 'is-blocked', preview.reason));
          };
          const syncRuleScope = () => {
            const choice = ruleChoices.find(row => row.subtype === ruleKind.value);
            const dir = ['敌军单体', '敌军全体'].includes(ruleScope.value) ? 'bad' : 'good';
            fillRule(ruleParam, (choice?.params || []).filter(row => row.dir === dir)
              .map(row => ({ key: row.key, label: row.label })));
            ruleTarget.hidden = Boolean(choice?.presets.length) || ruleScope.value !== '敌军单体';
            syncRuleInfo();
          };
          const syncRuleKind = () => {
            const choice = ruleChoices.find(row => row.subtype === ruleKind.value);
            fillRule(ruleScope, (choice?.scopes || []).map(key => ({ key, label: key })));
            fillRule(rulePreset, choice?.presets || []);
            fillRule(ruleTarget, (choice?.targets || []).map(row => ({ key: row.id, label: row.name })));
            ruleScope.hidden = ruleParam.hidden = Boolean(choice?.presets.length);
            rulePreset.hidden = !choice?.presets.length;
            syncRuleScope();
          };
          ruleKind.addEventListener('change', () => { syncRuleKind(); action.dispatchEvent(new Event('change')); });
          ruleScope.addEventListener('change', () => { syncRuleScope(); action.dispatchEvent(new Event('change')); });
          for (const select of [ruleParam, rulePreset, ruleTarget])
            select.addEventListener('change', () => { syncRuleInfo(); action.dispatchEvent(new Event('change')); });
          ruleControls.append(ruleKind, ruleScope, ruleParam, rulePreset, ruleTarget, ruleInfo);
          syncRuleKind();
          const environmentControls = element('div', 'crypt-lord-game-shell__battle-environment-controls');
          const environmentKind = ruleSelect('环境能力', environmentChoices.map(row =>
            ({ key: row.subtype, label: row.name })));
          const environmentInfo = element('div', 'crypt-lord-game-shell__battle-environment-preview');
          const syncEnvironmentInfo = () => {
            environmentInfo.replaceChildren();
            const choice = environmentChoices.find(row => row.subtype === environmentKind.value);
            if (!choice) return;
            environmentInfo.append(
              element('p', '', choice.description),
              element('p', '', `${choice.stat}消耗 ${choice.cost} · 当前 ${choice.balance} · 扣后 ${choice.after} · 成败都扣费`),
              element('p', '', `扣后出手值 ${choice.casterScore} · ${choice.rivals.length
                ? `对抗者：${choice.rivals.map(row => `${row.name} ${row.score}`).join('、')}`
                : '场上没有对抗者'}`));
            for (const slot of choice.slots) environmentInfo.appendChild(element('p', '',
              `${slot.kind}：${slot.name || '空'} → ${slot.next}`));
            if (choice.note) environmentInfo.appendChild(element('p', '', choice.note));
            const preview = tacticEngine.environmentPreview(state.current?.data, choice.subtype);
            for (const row of preview.rows) {
              const effects = row.effects.map(effect => `${effect.name} ${
                effect.stat === 'damageTakenDecrease' || effect.type === 'debuff' ? '-' : '+'}${effect.power}%`);
              if (row.move) effects.push(`移动力 +${row.move} 格`);
              environmentInfo.appendChild(element('p', '', `${row.name} · ${effects.join('；') || '无效果'}`));
            }
            if (!preview.ok) environmentInfo.appendChild(element('p', 'is-blocked', preview.reason));
          };
          environmentKind.addEventListener('change', () => {
            syncEnvironmentInfo(); action.dispatchEvent(new Event('change'));
          });
          environmentControls.append(environmentKind, environmentInfo);
          const fundamentalControls = element('div', 'crypt-lord-game-shell__battle-fundamental-controls');
          const summonControls = element('div', 'crypt-lord-game-shell__battle-summon-controls');
          const summonKind = ruleSelect('召唤类型', summonChoices.map(row =>
            ({ key: row.subtype, label: row.subtype })));
          const summonTarget = ruleSelect('召唤原型', []);
          const summonInfo = element('div', 'crypt-lord-game-shell__battle-summon-preview');
          const summonRequest = () => ({ subtype: summonKind.value, target: summonTarget.value });
          const renderSummon = () => {
            const check = tacticEngine.summonPreview(state.current?.data, summonRequest());
            summonInfo.replaceChildren();
            if (check.subtype) {
              summonInfo.append(element('p', '', `${check.stat} ${check.cost} · 剩余名额 ${check.quota}/${check.max} · ${check.cumulative ? '累计成功计数，消散不返还' : '按在场数量计数'}`));
              if (check.target) summonInfo.append(element('p', '',
                `${check.target.sequence} · 实力 ${Math.round(check.target.ratio * 100)}% · ${check.target.rounds == null ? '无固定期限' : `维持 ${check.target.rounds} 回合`}${check.target.immobile ? ' · 移动力 0' : ''}`));
              if (check.foes) summonInfo.append(element('p', '', `逐一对抗 ${check.foes} 名在场敌人的当前人性，每败一次实力降低 10%。`));
            }
            if (!check.ok) summonInfo.append(element('p', 'is-blocked', check.reason));
            if (action.value === '召唤') submit.disabled = !check.ok;
          };
          const updateSummonKind = () => {
            const choice = summonChoices.find(row => row.subtype === summonKind.value);
            summonTarget.replaceChildren();
            for (const row of choice?.rows || []) {
              const option = element('option', '', row.label);
              option.value = row.name; summonTarget.appendChild(option);
            }
            renderSummon();
          };
          summonKind.addEventListener('change', updateSummonKind);
          summonTarget.addEventListener('change', renderSummon);
          summonControls.append(summonKind, summonTarget, summonInfo);
          const fundamentalKind = ruleSelect('底层规则能力', fundamentalChoices.map(row =>
            ({ key: row.subtype, label: row.name })));
          const fundamentalAtom = ruleSelect('公式项目', []);
          const fundamentalValueHost = element('div', 'crypt-lord-game-shell__battle-fundamental-value');
          const fundamentalSelected = element('div', 'crypt-lord-game-shell__battle-fundamental-selected');
          const fundamentalInfo = element('div', 'crypt-lord-game-shell__battle-fundamental-preview');
          const fundamentalReport = element('input', 'crypt-lord-game-shell__settings-input');
          fundamentalReport.setAttribute('aria-label', '底层规则战报补充');
          fundamentalReport.placeholder = '战报补充';
          fundamentalReport.maxLength = 50;
          let fundamentalMutations = [], fundamentalValue;
          const fundamentalRequest = () => ({ subtype: fundamentalKind.value,
            mutations: fundamentalMutations.map(row => ({ ...row })), reportText: fundamentalReport.value });
          const renderFundamental = () => {
            fundamentalSelected.replaceChildren();
            fundamentalInfo.replaceChildren();
            const choice = fundamentalChoices.find(row => row.subtype === fundamentalKind.value);
            if (!choice) return;
            fundamentalInfo.append(element('p', '', choice.description),
              element('p', '', `已选 ${fundamentalMutations.length}/${choice.maxAtoms} 项 · 全场生效`));
            const preview = tacticEngine.fundamentalPreview(state.current?.data, fundamentalRequest());
            if (preview.cost != null) {
              fundamentalInfo.append(element('p', '',
                `${preview.stat}消耗 ${preview.cost} · 当前 ${preview.balance} · 扣后 ${preview.after} · 持续 ${preview.duration} 回合 · 成败都扣费`),
              element('p', '', `扣后出手值 ${preview.casterScore} · ${
                preview.rivals.length ? preview.rivals.map(row => `${row.name} ${row.score}`).join('；') : '场上没有对抗者'}`));
              if (preview.old) fundamentalInfo.appendChild(element('p', '',
                `成功将替换自身旧规则：${preview.old.name} · 到第 ${preview.old.endRound} 回合`));
            }
            for (const [index, mutation] of fundamentalMutations.entries()) {
              const def = choice.atoms.find(row => row.id === mutation.atomId);
              const text = def.type === 'number' ? String(mutation.value) : def.options[mutation.value];
              const line = element('div', 'crypt-lord-game-shell__battle-fundamental-selection');
              line.appendChild(element('span', '', `${def.familyLabel} · ${def.label} → ${text}`));
              const remove = button('×', 'crypt-lord-game-shell__button', () => {
                fundamentalMutations.splice(index, 1); renderFundamental();
              });
              remove.title = '移除公式项目';
              remove.setAttribute('aria-label', `移除 ${def.label}`);
              line.appendChild(remove); fundamentalSelected.appendChild(line);
            }
            if (!preview.ok) fundamentalInfo.appendChild(element('p', 'is-blocked', preview.reason));
            fundamentalAdd.disabled = fundamentalMutations.length >= choice.maxAtoms ||
              fundamentalMutations.some(row => row.atomId === fundamentalAtom.value);
            if (action.value === '底层规则修改') submit.disabled = !preview.ok;
          };
          const updateFundamentalValue = () => {
            const def = fundamentalChoices.find(row => row.subtype === fundamentalKind.value)?.atoms
              .find(row => row.id === fundamentalAtom.value);
            fundamentalValueHost.replaceChildren();
            if (!def) return;
            if (def.type === 'number') {
              fundamentalValue = element('input', 'crypt-lord-game-shell__settings-input');
              fundamentalValue.type = 'number';
              fundamentalValue.required = true;
              fundamentalValue.min = def.min; fundamentalValue.max = def.max;
              fundamentalValue.step = def.step; fundamentalValue.value = def.current;
            } else {
              fundamentalValue = ruleSelect('公式值', Object.entries(def.options).map(([value, label]) =>
                ({ key: value, label })));
              fundamentalValue.value = String(def.current);
            }
            fundamentalValue.setAttribute('aria-label', '公式值');
            fundamentalValueHost.appendChild(fundamentalValue);
          };
          const updateFundamentalKind = () => {
            const choice = fundamentalChoices.find(row => row.subtype === fundamentalKind.value);
            fundamentalAtom.replaceChildren();
            if (!choice) return;
            for (const family of [...new Set(choice.atoms.map(row => row.familyLabel))]) {
              const group = element('optgroup', ''); group.label = family;
              for (const def of choice.atoms.filter(row => row.familyLabel === family)) {
                const opt = element('option', '', def.label); opt.value = def.id; group.appendChild(opt);
              }
              fundamentalAtom.appendChild(group);
            }
            fundamentalMutations = fundamentalMutations.filter(row => choice.atoms.some(def => def.id === row.atomId))
              .slice(0, choice.maxAtoms);
            updateFundamentalValue(); renderFundamental();
          };
          const fundamentalAdd = button('加入规则', 'crypt-lord-game-shell__button', () => {
            const def = fundamentalChoices.find(row => row.subtype === fundamentalKind.value)?.atoms
              .find(row => row.id === fundamentalAtom.value);
            if (!def) return;
            const candidate = { atomId: def.id,
              value: def.type === 'number' ? Number(fundamentalValue.value) : fundamentalValue.value };
            if (def.type === 'number' && !fundamentalValue.checkValidity()) {
              fundamentalValue.reportValidity(); return;
            }
            const next = [...fundamentalMutations, candidate];
            const check = tacticEngine.fundamentalPreview(state.current?.data,
              { ...fundamentalRequest(), mutations: next });
            // Only range/constraint-valid drafts are admitted; affordability is checked again at commit.
            if (!check.valid) {
              fundamentalInfo.appendChild(element('p', 'is-blocked', check.reason)); return;
            }
            fundamentalMutations = next; renderFundamental();
          });
          fundamentalAtom.addEventListener('change', () => { updateFundamentalValue(); renderFundamental(); });
          fundamentalKind.addEventListener('change', updateFundamentalKind);
          fundamentalControls.append(fundamentalKind, fundamentalAtom, fundamentalValueHost,
            fundamentalAdd, fundamentalSelected, fundamentalReport, fundamentalInfo);
          syncEnvironmentInfo();
          const possessionControls = element('div', 'crypt-lord-game-shell__battle-possession-controls');
          const possessionKind = element('select', 'crypt-lord-game-shell__settings-input');
          possessionKind.setAttribute('aria-label', '附身方式');
          for (const row of possessionChoices) {
            const option = element('option', '', row.subtype);
            option.value = row.subtype; possessionKind.appendChild(option);
          }
          const possessionTarget = element('select', 'crypt-lord-game-shell__settings-input');
          possessionTarget.setAttribute('aria-label', '附身目标');
          const possessionInfo = element('div', 'crypt-lord-game-shell__battle-possession-preview');
          const syncPossessionInfo = () => {
            const choice = possessionChoices.find(row => row.subtype === possessionKind.value);
            const picked = choice?.targets.find(row => row.id === possessionTarget.value);
            possessionInfo.replaceChildren();
            if (!choice) return;
            possessionInfo.append(
              element('strong', '', `${choice.stat}消耗 ${choice.cost} · 当前 ${choice.balance} · 扣后 ${choice.after}`),
              element('p', '', `目标抵抗值 ${picked?.defense ?? '无可选对象'} · 不限距离 · 无劣势 · 成败都扣费`),
              element('p', '', choice.subtype === '怨魂附身' ? '固定灵性出手，目标取当前六项最高值。' :
                '出手和维持取当前灵性、人性、理智最高项；目标只取这三项最高值。'),
              element('p', '', '本体离场，取得目标操控权；每轮重新扣费拼点，失败或主动解除后回场，目标恢复原阵营。'));
            if (choice.reason) possessionInfo.appendChild(element('p', 'is-blocked', choice.reason));
          };
          const syncPossession = () => {
            const choice = possessionChoices.find(row => row.subtype === possessionKind.value);
            possessionTarget.replaceChildren();
            for (const row of choice?.targets || []) {
              const option = element('option', '', row.name);
              option.value = row.id; possessionTarget.appendChild(option);
            }
            syncPossessionInfo();
          };
          possessionKind.addEventListener('change', () => { syncPossession(); action.dispatchEvent(new Event('change')); });
          possessionTarget.addEventListener('change', () => { syncPossessionInfo(); action.dispatchEvent(new Event('change')); });
          possessionControls.append(possessionKind, possessionTarget, possessionInfo);
          syncPossession();
          const tempControls = element('div', 'crypt-lord-game-shell__battle-temp-controls');
          const tempKind = element('select', 'crypt-lord-game-shell__settings-input');
          tempKind.setAttribute('aria-label', '短控方式');
          for (const row of tempChoices) {
            const option = element('option', '', row.subtype);
            option.value = row.subtype; tempKind.appendChild(option);
          }
          const tempTarget = element('select', 'crypt-lord-game-shell__settings-input');
          tempTarget.setAttribute('aria-label', '短控目标');
          const tempInfo = element('div', 'crypt-lord-game-shell__battle-temp-preview');
          const syncTempInfo = () => {
            const choice = tempChoices.find(row => row.subtype === tempKind.value);
            const picked = choice?.targets.find(row => row.id === tempTarget.value);
            tempInfo.replaceChildren();
            if (!choice) return;
            tempInfo.append(
              element('strong', '', `${choice.stat}消耗 ${choice.cost} · 当前 ${choice.balance}`),
              element('p', '', `扣费后出手值 ${choice.after} · 目标抵抗值 ${picked?.defense ?? '无可选目标'}`),
              element('p', '', '不限距离 · 成败都扣费 · 每名施法者最多维持一名临时友军'),
              element('p', '', '持续下一战斗回合，在该回合结束时恢复原阵营与操纵者；临时倒戈不提前判胜。'));
            if (choice.reason) tempInfo.appendChild(element('p', 'is-blocked', choice.reason));
          };
          const syncTemp = () => {
            const choice = tempChoices.find(row => row.subtype === tempKind.value);
            tempTarget.replaceChildren();
            for (const row of choice?.targets || []) {
              const option = element('option', '', row.name);
              option.value = row.id; tempTarget.appendChild(option);
            }
            syncTempInfo();
          };
          tempKind.addEventListener('change', () => { syncTemp(); action.dispatchEvent(new Event('change')); });
          tempTarget.addEventListener('change', () => { syncTempInfo(); action.dispatchEvent(new Event('change')); });
          tempControls.append(tempKind, tempTarget, tempInfo);
          syncTemp();
          const mindControls = element('div', 'crypt-lord-game-shell__battle-mind-controls');
          if (mindChoice) {
            mindControls.append(
              element('strong', '', `当前人性 ${mindChoice.humanity} · 消耗 ${mindChoice.cost} · 扣费后 ${mindChoice.after}`),
              element('p', '', `自身周围 ${mindChoice.radius} 格 · 将卷入 ${mindChoice.targets.length} 人：${mindChoice.targets.map(row => row.name).join('、') || '无'}`),
              element('p', '', '范围命中只扣一次人性，各目标独立拼点；成败都扣，无次数限制。'));
            const odds = element('div', 'crypt-lord-game-shell__battle-mind-odds');
            const details = {
              颤栗: `攻防降低${mindChoice.tremblePct}%，持续下一战斗回合。`,
              奔逃: '最多推离两格，踏入危险地形照常结算。',
              瘫软: '下一战斗回合不能移动，但仍能出手。',
              昏迷: '跳过下一回合行动，战术位也被占用。',
              狂热追随: '临时友军至下一回合结束；最多一名，其余退为瘫软。',
            };
            for (const row of mindChoice.odds) {
              const line = element('div', '');
              line.append(element('strong', '', `${row.key} ${row.weight}%`),
                element('span', '', details[row.key] || ''));
              odds.appendChild(line);
            }
            mindControls.appendChild(odds);
            if (mindChoice.reason) mindControls.appendChild(element('p', 'is-blocked', mindChoice.reason));
          }
          updateTerrainChoices = () => {
            terrainControls.hidden = action.value !== '改变地形';
            target.hidden = action.value !== '对角色使用战术';
            controlFields.hidden = action.value !== '技能干涉';
            fieldControls.hidden = action.value !== '施加效果';
            transferControls.hidden = action.value !== '效果传递';
            briberyControls.hidden = action.value !== '贿赂';
            balanceControls.hidden = action.value !== '平衡';
            punishmentControls.hidden = action.value !== '惩戒';
            mythicControls.hidden = action.value !== '形态';
            exileControls.hidden = action.value !== '放逐';
            eventControls.hidden = action.value !== '制造战场事件';
            rewindControls.hidden = action.value !== '回溯';
            extraControls.hidden = action.value !== '额外行动';
            hardControls.hidden = action.value !== '硬控';
            mindControls.hidden = action.value !== '心智剥夺';
            tempControls.hidden = action.value !== '阵营短控';
            permanentControls.hidden = action.value !== '永久控制';
            possessionControls.hidden = action.value !== '附身';
            ruleControls.hidden = action.value !== '规则修改';
            environmentControls.hidden = action.value !== '改变环境';
            fundamentalControls.hidden = action.value !== '底层规则修改';
            summonControls.hidden = action.value !== '召唤';
            leaveControls.hidden = action.value !== '主动离场';
            description.hidden = ['技能干涉', '施加效果', '效果传递', '贿赂', '平衡', '惩戒', '形态', '放逐', '主动离场', '制造战场事件', '回溯', '额外行动', '硬控', '心智剥夺', '阵营短控', '永久控制', '附身', '规则修改', '改变环境', '底层规则修改', '召唤', '待命'].includes(action.value);
            kind.hidden = operation.value !== 'add';
            terrainName.hidden = operation.value !== 'add' || kind.value !== 'passable';
            clear.hidden = operation.value !== 'remove';
            const selected = clear.value;
            clear.replaceChildren();
            const names = new Set([...tacticalCells.values()].flatMap(point =>
              team.terrain?.filter(tile => tile.x === point.x && tile.y === point.y)
                .map(tile => tile.name) || []));
            for (const value of names) {
              const option = element('option', '', value); option.value = value; clear.appendChild(option);
            }
            if (names.has(selected)) clear.value = selected;
          };
          action.addEventListener('change', updateTerrainChoices);
          operation.addEventListener('change', updateTerrainChoices);
          kind.addEventListener('change', updateTerrainChoices);
          terrainControls.append(operation, kind, terrainName, clear);
          updateTerrainChoices();
          const submit = button('请求战术裁决', 'crypt-lord-game-shell__button is-primary', () => {
            if (action.value === '召唤') {
              void commitBattle(data => {
                const result = tacticEngine.summon(data, summonRequest());
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '底层规则修改') {
              void commitBattle(data => {
                const result = tacticEngine.fundamentalRule(data, fundamentalRequest());
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '改变环境') {
              void commitBattle(data => {
                const result = tacticEngine.changeEnvironment(data, { subtype: environmentKind.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '规则修改') {
              void commitBattle(data => {
                const result = tacticEngine.ruleChange(data, ruleRequest());
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '附身') {
              void commitBattle(data => {
                const result = tacticEngine.possession(data,
                  { subtype: possessionKind.value, target: possessionTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '永久控制') {
              void commitBattle(data => {
                const result = tacticEngine.permanentControl(data,
                  { subtype: permanentKind.value, target: permanentTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '阵营短控') {
              void commitBattle(data => {
                const result = tacticEngine.tempControl(data,
                  { subtype: tempKind.value, target: tempTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '心智剥夺') {
              void commitBattle(data => {
                const result = tacticEngine.mindDeprive(data);
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '硬控') {
              void commitBattle(data => {
                const result = tacticEngine.hardControl(data,
                  { subtype: hardKind.value, target: hardTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '额外行动') {
              void commitBattle(data => {
                const result = tacticEngine.extraAction(data, extraKind.value);
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '回溯') {
              void commitBattle(data => {
                const result = tacticEngine.rewind(data,
                  { subtype: rewindKind.value, round: rewindRound });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '制造战场事件') {
              const choice = eventChoices.find(row => row.subtype === eventKind.value);
              if (!choice || choice.reason) {
                notify(choice?.reason || '请选择战场事件。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.battleEvent(data, eventKind.value);
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '主动离场') {
              if (!leaveKind.value) { notify('请选择离场方式。', 'warning'); return; }
              void commitBattle(data => {
                const result = tacticEngine.activeLeave(data, { subtype: leaveKind.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '放逐') {
              const choice = exileChoices.find(row => row.subtype === exileKind.value);
              if (!choice || choice.reason || !exileTarget.value) {
                notify(choice?.reason || '请选择放逐目标。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.exile(data, { subtype: exileKind.value, target: exileTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '形态') {
              const choice = tacticEngine.mythicOptions(state.current?.data)
                .find(row => row.id === mythicKind.value);
              if (!choice || choice.reason) {
                notify(choice?.reason || '请选择已解锁的形态。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.mythicForm(data, mythicKind.value);
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '惩戒') {
              const value = tacticEngine.punishmentPreview(state.current?.data, punishmentTarget.value);
              if (!value || value.reason) {
                notify(value?.reason || '请选择惩戒目标。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.punishment(data, { target: punishmentTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '平衡') {
              const value = tacticEngine.balancePreview(state.current?.data, balanceTarget.value);
              if (!value || value.reason) {
                notify(value?.reason || '请选择平衡目标。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.balance(data, { target: balanceTarget.value });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '贿赂') {
              const value = tacticEngine.briberyPreview(state.current?.data,
                briberySubtype.value, briberyTarget.value);
              if (!value || value.reason) {
                notify(value?.reason || '请选择贿赂能力与目标。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.bribery(data, {
                  subtype: briberySubtype.value, target: briberyTarget.value,
                });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '效果传递') {
              const value = tacticEngine.effectTransferPreview(state.current?.data,
                transferSubtype.value, transferTarget.value);
              if (!value || value.reason) {
                notify(value?.reason || '请选择效果传递能力与目标。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.effectTransfer(data, {
                  subtype: transferSubtype.value, target: transferTarget.value,
                });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '施加效果') {
              const choice = fieldChoices.find(row => row.subtype === fieldSubtype.value);
              if (!choice || choice.reason) {
                notify(choice?.reason || '请选择施加效果能力。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.fieldEffect(data, {
                  subtype: fieldSubtype.value, target: fieldTarget.value || null,
                });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            if (action.value === '技能干涉') {
              if (!controlTarget.value || !controlMode.value || !controlSkill.value) {
                notify('请选择目标、干涉模式和技能。', 'warning'); return;
              }
              void commitBattle(data => {
                const result = tacticEngine.skillControl(data, {
                  target: controlTarget.value, mode: controlMode.value, skill: controlSkill.value,
                });
                return result.ok ? tacticEngine.advanceAuto(result.data) : result;
              });
              return;
            }
            const declaration = { action: action.value, target: target.value,
              means: description.value.trim() };
            if (declaration.action !== '待命' && !declaration.means) {
              notify('请写明具体能力与手段。', 'warning'); return;
            }
            if (declaration.action === '改变地形') {
              const cells = [...tacticalCells.values()].map(point => [point.x, point.y]);
              if (!cells.length) { notify('请在棋盘上选择格子。', 'warning'); return; }
              if (operation.value === 'remove' && !clear.value) {
                notify('所选格子没有可移除的地形。', 'warning'); return;
              }
              if (operation.value === 'add' && kind.value === 'passable' &&
                !terrainName.value.trim()) {
                notify('请填写通行地形名称。', 'warning'); return;
              }
              declaration.brush = { 形状: 'cells', 格子: cells,
                ...(operation.value === 'remove' ? { 清除: [clear.value] }
                  : kind.value === 'passable' ? { 名称: terrainName.value.trim() }
                    : { 地形: kind.value }) };
            }
            void commitBattle(async (data, _evidence, guard, assertCurrent) => {
              const prompt = tacticEngine.tacticPrompt(data, declaration);
              const response = await modules['cryptLord.battleSession'].request([
                  { role: 'system', content: prompt.rules },
                  { role: 'system', content: prompt.situation },
                  { role: 'user', content: '审计申报并安排所有 NPC 的战术行动，只输出 JSON。' },
                ], guard, assertCurrent);
              const plan = tacticEngine.parsePlan(response);
              if (!plan) return { ok: false, error: '战术模型未返回可识别的完整 JSON，可直接重试。' };
              const progressed = tacticEngine.tactic(data, { declaration, plan });
              return progressed.ok ? tacticEngine.advanceAuto(progressed.data) : progressed;
            });
          });
          action.addEventListener('change', () => {
            submit.textContent = action.value === '技能干涉' ? '执行技能干涉'
              : action.value === '施加效果' ? '发动效果'
              : action.value === '效果传递' ? '发动效果传递' : '请求战术裁决';
            if (action.value === '贿赂') submit.textContent = '发动贿赂';
            if (action.value === '平衡') submit.textContent = '发动平衡';
            if (action.value === '惩戒') submit.textContent = '发动惩戒';
            if (action.value === '形态') submit.textContent = '开启形态';
            if (action.value === '放逐') submit.textContent = '发动放逐';
            if (action.value === '主动离场') submit.textContent = '主动离场';
            if (action.value === '制造战场事件') submit.textContent = '发动战场事件';
            if (action.value === '回溯') submit.textContent = '确认回溯';
            if (action.value === '额外行动') submit.textContent = '创造虚影';
            if (action.value === '硬控') submit.textContent = '发动硬控';
            if (action.value === '心智剥夺') submit.textContent = '发动心智剥夺';
            if (action.value === '阵营短控') submit.textContent = '发动阵营短控';
            if (action.value === '附身') submit.textContent = '发动附身';
            if (action.value === '规则修改') submit.textContent = '改写规则';
            if (action.value === '改变环境') submit.textContent = '改变环境';
            if (action.value === '底层规则修改') submit.textContent = '制定底层规则';
            if (action.value === '召唤') submit.textContent = '发动召唤';
            if (action.value === '永久控制') submit.textContent = permanentKind.value === '秘偶化' &&
              permanentChoices.find(row => row.subtype === permanentKind.value)?.current?.targetId === permanentTarget.value
              ? '继续秘偶化' : '发动永久控制';
            const extraChoice = extraChoices.find(row => row.subtype === extraKind.value);
            const hardChoice = hardChoices.find(row => row.subtype === hardKind.value);
            const tempChoice = tempChoices.find(row => row.subtype === tempKind.value);
            const permanentChoice = permanentChoices.find(row => row.subtype === permanentKind.value);
            const possessionOption = possessionChoices.find(row => row.subtype === possessionKind.value);
            submit.disabled = action.value === '召唤'
              ? !tacticEngine.summonPreview(state.current?.data, summonRequest()).ok
              : action.value === '底层规则修改'
              ? !tacticEngine.fundamentalPreview(state.current?.data, fundamentalRequest()).ok
              : action.value === '改变环境'
              ? !tacticEngine.environmentPreview(state.current?.data, environmentKind.value).ok
              : action.value === '规则修改'
              ? !tacticEngine.ruleChangePreview(state.current?.data, ruleRequest()).ok
              : action.value === '附身' ? !possessionOption || Boolean(possessionOption.reason) ||
              !possessionOption.targets.some(row => row.id === possessionTarget.value)
              : action.value === '永久控制' ? !permanentChoice || Boolean(permanentChoice.reason) ||
              !permanentChoice.targets.some(row => row.id === permanentTarget.value)
              : action.value === '阵营短控' ? !tempChoice || Boolean(tempChoice.reason) ||
              !tempChoice.targets.some(row => row.id === tempTarget.value)
              : action.value === '心智剥夺' ? !mindChoice || Boolean(mindChoice.reason)
              : action.value === '硬控' ? !hardChoice || Boolean(hardChoice.reason) ||
              !hardChoice.targets.some(row => row.id === hardTarget.value)
              : action.value === '额外行动'
              ? !extraChoice || Boolean(extraChoice.reason) || extraChoice.remaining <= 0
              : action.value === '制造战场事件'
              ? Boolean(eventChoices.find(row => row.subtype === eventKind.value)?.reason)
              : action.value === '回溯' ? Boolean(rewindChoice?.reason) ||
                !rewindChoice?.choices.some(row => row.subtype === rewindKind.value && row.remaining > 0) ||
                !rewindChoice?.rounds.some(row => row.round === rewindRound && row.differs) : false;
          });
          eventKind.addEventListener('change', () => {
            if (action.value === '制造战场事件')
              submit.disabled = Boolean(eventChoices.find(row => row.subtype === eventKind.value)?.reason);
          });
          controls.append(action, target, terrainControls, controlFields, fieldControls,
            transferControls, briberyControls, balanceControls, punishmentControls, mythicControls, exileControls, leaveControls, eventControls, rewindControls, extraControls, hardControls, mindControls, tempControls, permanentControls, possessionControls, ruleControls, environmentControls, fundamentalControls, summonControls, description, submit);
          updateFundamentalKind();
          updateSummonKind();
          if (borrowed) {
            action.value = borrowed.actionLabel;
            action.disabled = true;
            action.dispatchEvent(new Event('change'));
            if (!action.value) {
              submit.disabled = true;
              borrowControls.append(element('p', 'is-blocked', '当前资源、额度或目标不满足原能力发动条件。'));
            }
          } else if (authority) submit.disabled = true;
          teamSession.appendChild(controls);
          teamSession.appendChild(button('跳过战术阶段', 'crypt-lord-game-shell__button', () => {
            void commitBattle(data => {
              const progressed = tacticEngine.tactic(data);
              return progressed.ok ? tacticEngine.advanceAuto(progressed.data) : progressed;
            });
          }));
          }
        } else if ((actor?.controller || actor?.source) === 'player') {
          const actions = element('div', 'crypt-lord-game-shell__battle-actions');
          const skill = element('select', 'crypt-lord-game-shell__settings-input');
          const target = element('select', 'crypt-lord-game-shell__settings-input');
          skill.setAttribute('aria-label', '战斗行动');
          target.setAttribute('aria-label', '行动目标');
          const conditionPreview = element('div', 'crypt-lord-game-shell__condition-preview');
          const resources = { hp: '活力', agility: '敏捷', spirit: '灵性', sanity: '理智', humanity: '人性' };
          const available = teamBattleState.options(state.current?.data);
          for (const choice of available) {
            const itemLabel = choice.consumable
              ? `${choice.consumable.isScroll ? '卷轴' : '消耗品'} · 剩余 ${choice.quantity} · `
              : choice.auxiliary ? '辅助 · ' : '';
            const magnitude = choice.heal
              ? formulas && choice.healValueType !== 'fixed'
                ? `${Number((choice.heal * 100).toFixed(2))}%` : choice.heal
              : choice.power;
            const label = choice.heal ? `${choice.healStat || '活力'}恢复`
              : formulas ? choice.weapon?.mode === 'accuracy' ? '固定伤害' : '威力' : '伤害';
            const option = element('option', '',
              `${itemLabel}${choice.name} · ${resources[choice.costKey || 'spirit']} ${choice.cost} · ${choice.conditional ? '条件结算' : `${label} ${magnitude}`}`);
            if (choice.auxiliary) option.title =
              `${choice.auxiliary.description || choice.name} · 射程 1-3 格${choice.auxiliary.area ? ' · 圆心半径 2 格' : ''}`;
            option.value = choice.id;
            option.disabled = !choice.targets.length || actor[choice.costKey || 'spirit'] < choice.cost;
            skill.appendChild(option);
          }
          const syncPreview = () => {
            clear(conditionPreview);
            const value = teamBattleState.actionPreview?.(state.current?.data, skill.value, target.value);
            conditionPreview.hidden = !value;
            if (!value) return;
            const center = team.units.find(unit => unit.id === value.center);
            conditionPreview.appendChild(element('strong', '', `${value.name} · 中心 ${center?.name || value.center} · 半径 ${value.radius} 格`));
            if (value.reason) conditionPreview.appendChild(element('p', '', value.reason));
            if (!value.targets.length) conditionPreview.appendChild(element('p', '', '无有效目标'));
            for (const row of value.targets) {
              const healing = formulas && row.healValueType !== 'fixed'
                ? `${Number((row.heal * 100).toFixed(2))}%` : row.heal;
              const type = ({ physical: '物理', mystical: '法术', mental: '精神', mixed: '混合' })[row.damageType] || row.damageType;
              conditionPreview.appendChild(element('p', '', `${row.name} · ${row.isHeal
                ? `${row.healStat || '活力'}恢复 ${healing}` : `${type}威力 ${row.power}`}`));
            }
            if (value.effects.length) conditionPreview.appendChild(element('p', '',
              `整圈效果 · ${value.effects.join('、')}`));
          };
          const syncTargets = () => {
            clear(target);
            const choice = available.find(row => row.id === skill.value);
            for (const id of choice?.targets || []) {
              const unit = team.units.find(row => row.id === id);
              const option = element('option', '', `${unit?.name || id} · 活力 ${unit?.hp}`);
              option.value = id;
              target.appendChild(option);
            }
            syncPreview();
          };
          skill.addEventListener('change', syncTargets);
          target.addEventListener('change', syncPreview);
          syncTargets();
          actions.append(skill, target,
            button('执行', 'crypt-lord-game-shell__button is-primary', () => {
              void commitBattle(data => {
                const acted = teamBattleState.action(data, { id: skill.value, target: target.value });
                return acted.ok ? teamBattleState.advanceAuto(acted.data) : acted;
              }, true);
            }),
            button('待命', 'crypt-lord-game-shell__button', () => {
              void commitBattle(data => {
                const waited = teamBattleState.action(data, { type: 'wait' });
                return waited.ok ? teamBattleState.advanceAuto(waited.data) : waited;
              });
            }));
          teamSession.appendChild(actions);
          teamSession.appendChild(conditionPreview);
        } else {
          teamSession.appendChild(button('执行非玩家行动', 'crypt-lord-game-shell__button', () => {
            void commitBattle(data => teamBattleState.advanceAuto(data));
          }));
        }
        const eventLines = modules['cryptLord.battleEvents']?.statusLines(team) || [];
        if (eventLines.length) {
          const ongoing = element('div', 'crypt-lord-game-shell__battle-event-status');
          ongoing.appendChild(element('strong', '', '持续战场事件'));
          for (const line of eventLines) ongoing.appendChild(element('p', '', line));
          teamSession.appendChild(ongoing);
        }
        if (team.lastTactic) {
          const result = element('div', 'crypt-lord-game-shell__battle-log');
          result.appendChild(element('strong', '', `第 ${team.lastTactic.round} 回合战术裁决`));
          if (team.lastTactic.audit) result.appendChild(element('p', '',
            `申报${team.lastTactic.audit.可行 ? '可行' : '不可行'} · ${team.lastTactic.audit.依据能力 || '无依据'} · ${team.lastTactic.audit.理由 || ''}`));
          for (const row of team.lastTactic.outcomes || []) {
            const actorName = team.units.find(unit => unit.id === row.actor)?.name || row.actor;
            const targetName = team.units.find(unit => unit.id === row.target)?.name || row.target;
            if (row.summary?.length) {
              for (const line of row.summary) result.appendChild(element('p', '', line));
              continue;
            }
            if (row.kind === 'active-leave') {
              const status = { enter: '离场成功', fail: '离场被阻止',
                upkeep: '维持离场', return: '已返场' }[row.stage] || '已处理';
              const reason = { summons: '自有召唤物已全部离场', spirit: '灵性不足',
                voluntary: '主动返场', 'battle-end': '战斗结束' }[row.reason];
              result.appendChild(element('p', '',
                `${actorName} · ${row.subtype} · ${status}${row.cost ? ` · 消耗 ${row.cost} 灵性` : ''}${reason ? ` · ${reason}` : ''}`));
              continue;
            }
            const status = { applied: '生效', resisted: '拼点失败',
              skipped: '硬控占位', superseded: '被抢先控制',
              weaker: '同类效果较强', infeasible: '不可行' }[row.outcome] || row.outcome ||
              (row.applied === false ? '未生效' : row.applied === true ? '生效' : row.stage || '已处理');
            result.appendChild(element('p', '',
              `${actorName}${targetName ? ` → ${targetName}` : ''} · ${row.mode ? `${row.mode}「${row.skill}」 · ` : ''}${status}${row.roll ? ` · ${row.roll.caster}:${row.roll.defender}` : row.scores ? ` · ${row.scores.caster}:${row.scores.defender}` : ''}${row.reason ? ` · ${row.reason}` : ''}${row.spent?.length ? ` · 消耗 ${row.spent.join('、')}` : ''}`));
          }
          teamSession.appendChild(result);
        }
        const log = element('div', 'crypt-lord-game-shell__battle-log');
        team.log.slice(-12).reverse().forEach(entry => {
          const calculation = entry.calculation;
          if (!calculation) {
            log.appendChild(element('p', '', `R${entry.round} · ${entry.message}`));
            return;
          }
          const detail = element('details', 'crypt-lord-game-shell__battle-calculation');
          detail.appendChild(element('summary', '', `R${entry.round} · ${entry.message}`));
          detail.appendChild(element('p', '', calculation.kind === 'healing'
            ? `基准 ${calculation.basis} · 标签 ${Math.round(calculation.tag * 100)}% · 应恢复 ${calculation.raw} · 实恢复 ${calculation.amount}`
            : `攻击 ${calculation.attack} · 防御 ${calculation.defense} · 神性 ${calculation.divinity} · 威力 ${calculation.power} · 标签 ${Math.round(calculation.tag * 100)}% · 命中 ${Math.round(calculation.chance * 100)}% · 浮动 ${calculation.randomScale.toFixed(3)} · 来伤 ${calculation.amount}`));
          log.appendChild(detail);
        });
        teamSession.appendChild(log);
        if (team.phase === 'tactic') {
          const end = button('结束战斗', 'crypt-lord-game-shell__button', () => {
            if (!hostWindow.confirm?.('确定结束本场战斗并进入战报结算？')) return;
            void commitBattle(data => teamBattleState.end(data, team.id));
          });
          end.disabled = state.battleBusy;
          teamSession.appendChild(end);
        }
      }
      body.appendChild(teamSession);
      if (team?.status === 'active' && team.autoPilot?.on && !state.battleBusy &&
        !state.battleAutoPaused && state.battleAutoSteps < 40) scheduleAuto();
      if (team?.status === 'active') { renderBattleRecovery(); return; }
      }
      const heading = element('div', 'crypt-lord-game-shell__battle-heading');
      heading.appendChild(element('div', '', battle?.status === 'active' ? '旧版个人战斗' : '个人对局'));
      personal.appendChild(heading);
      if (!battle || battle.status !== 'active') {
        const form = element('div', 'crypt-lord-game-shell__battle-setup');
        const npcChoices = Object.entries(state.current?.data?.npc_data || {})
          .filter(([key, npc]) => key !== '$meta' && npc && typeof npc === 'object' &&
            Number.isFinite(Number(npc.当前活力)) && Number(npc.当前活力) > 0);
        const opponent = element('select', 'crypt-lord-game-shell__settings-input');
        const practice = element('option', '', '训练假人（不结算经验）');
        practice.value = '';
        opponent.appendChild(practice);
        npcChoices.forEach(([key, npc]) => {
          const option = element('option', '', `${key} · ${safeText(npc.当前序列, '普通人')} · 活力 ${npc.当前活力}`);
          option.value = key;
          opponent.appendChild(option);
        });
        const enemyName = element('input', 'crypt-lord-game-shell__settings-input');
        enemyName.value = battle?.enemy?.name || '训练假人';
        enemyName.placeholder = '敌人名称';
        const enemyHp = element('input', 'crypt-lord-game-shell__settings-input');
        enemyHp.type = 'number';
        enemyHp.min = '1';
        enemyHp.value = String(battle?.enemy?.maxHp || Math.max(20, Math.round(numeric(stat.活力 ?? stat.当前活力, 30) * .85)));
        const enemyAgility = element('input', 'crypt-lord-game-shell__settings-input');
        enemyAgility.type = 'number';
        enemyAgility.min = '0';
        enemyAgility.value = '8';
        const setupField = (label, input) => {
          const field = element('label', 'crypt-lord-game-shell__battle-setup-field');
          field.append(element('span', '', label), input);
          return field;
        };
        const customFields = [setupField('训练目标', enemyName), setupField('活力', enemyHp), setupField('敏捷', enemyAgility)];
        opponent.addEventListener('change', () => {
          customFields.forEach(field => { field.hidden = Boolean(opponent.value); });
        });
        form.append(setupField('对手', opponent), ...customFields);
        personal.appendChild(form);
        const startPersonalBattle = button('开始个人战斗', 'crypt-lord-game-shell__button is-primary', () => {
          if (opponent.value && !hostWindow.confirm?.(`与 ${opponent.value} 进行真实 NPC 对局？确认战报时会结算 NPC 的战后资源与经验。`)) return;
          void commitBattle((data, evidence, guard, assertCurrent) => prepareBattle(data, {
            personal: true, npcKey: opponent.value, enemyName: enemyName.value,
            enemyHp: enemyHp.value, enemyAgility: enemyAgility.value,
            summonPool: state.pathwayPool,
          }, evidence, guard, assertCurrent));
        });
        startPersonalBattle.disabled = !teamBattleState ||
          Boolean(personalBattleState.experiencePreview(state.current?.data)) ||
          team?.status === 'finished' && !team.settled;
        personal.appendChild(startPersonalBattle);
        if (battle?.result) personal.appendChild(element('p', 'crypt-lord-game-shell__battle-result', `上一场：${battle.result === 'victory' ? '胜利' : battle.result === 'defeat' ? '失败' : '撤离'}`));
        const experience = personalBattleState.experiencePreview(state.current?.data);
        if (experience) {
          const report = element('section', 'crypt-lord-game-shell__battle-exp-report');
          report.appendChild(element('strong', '', `战后经验 · ${experience.enemy.name}（序列 ${experience.enemy.rank}）`));
          report.appendChild(element('p', '', `经验池 ${experience.player.gain} · 玩家 Lv.${experience.player.before.level} → Lv.${experience.player.after.level} · 进度 ${experience.player.after.exp}/${experience.player.after.need}`));
          const actions = element('div', 'crypt-lord-game-shell__row');
          actions.append(
            button('确认结算', 'crypt-lord-game-shell__button is-primary', () => {
              void commitBattle(data => personalBattleState.settleExperience(data, experience.battleId, true));
            }),
            button('放弃经验', 'crypt-lord-game-shell__button', () => {
              if (!hostWindow.confirm?.('放弃本场经验？NPC 活力不会改动，此操作不可撤销。')) return;
              void commitBattle(data => personalBattleState.settleExperience(data, experience.battleId, false));
            }),
          );
          report.appendChild(actions);
          personal.appendChild(report);
        }
      } else {
        // Legacy personalBattle sessions are read-only; new duels run through teamBattle.
        personal.appendChild(element('p', 'crypt-lord-game-shell__battle-resource',
          `旧版个人战斗 · 第 ${battle.round} 回合 · 我方 HP ${battle.player?.hp}/${battle.player?.maxHp} · 敌方 ${battle.enemy?.name || ''} HP ${battle.enemy?.hp}/${battle.enemy?.maxHp}`));
        personal.appendChild(element('p', 'crypt-lord-game-shell__battle-hint',
          '旧版个人战斗已停止维护，只能撤离结束，之后可使用个人对局。'));
        const retreat = button('撤离', 'crypt-lord-game-shell__button', () => {
          void commitBattle(data => personalBattleState.act(data, { type: 'retreat' }));
        });
        retreat.disabled = state.battleBusy;
        personal.appendChild(retreat);
      }
      if (battle?.log?.length) {
        const log = element('div', 'crypt-lord-game-shell__battle-log');
        battle.log.slice(-12).reverse().forEach(entry => log.appendChild(element('p', '', `R${entry.round} · ${entry.message}`)));
        personal.appendChild(log);
      }
      body.appendChild(personal);

      const section = element('div', 'crypt-lord-game-shell__panel-section');
      section.append(
        element('h3', 'crypt-lord-game-shell__section-title', '领地战备与编队状态'),
        element('p', 'crypt-lord-game-shell__battle-resource',
          `在编正规军：${armies.length} 支 ｜ 散兵库存：${loose.length} 组 ｜ 出战名单：${(domain?.出战名单 || []).length} 支`),
      );
      body.appendChild(section);

      if (armies.length) {
        const list = element('div', 'crypt-lord-game-shell__action-list');
        armies.forEach(army => {
          const count = domainState ? domainState.armyCount(army) : 0;
          const hp = domainState ? domainState.armyHp(army) : 0;
          const atk = domainState ? domainState.armyAtk(army) : 0;
          const isDeployed = (domain?.出战名单 || []).includes(army.id);
          const item = element('div', 'crypt-lord-game-shell__row');
          item.style.padding = '6px 8px';
          item.style.background = 'rgba(255,255,255,0.04)';
          item.style.borderRadius = '4px';
          item.style.marginBottom = '4px';
          item.innerHTML = `<strong>${army.名称 || army.id}</strong> [${army.军种 || '陆军'}] · ${count}人 · 生命 ${hp} · 攻击 ${atk} · ${isDeployed ? '<span style="color:var(--cl-sage);">【出战中】</span>' : '<span style="color:var(--cl-text-faint);">【驻防】</span>'}`;
          list.appendChild(item);
        });
        body.appendChild(list);
      } else {
        body.appendChild(element('div', 'crypt-lord-game-shell__empty', '领地暂未编成正规军队，可在「独立领地」控制台招兵并整编。'));
      }

      const actionRow = element('div', 'crypt-lord-game-shell__row');
      actionRow.style.marginTop = '12px';
      actionRow.style.display = 'flex';
      actionRow.style.gap = '8px';

      if (domainState) {
        actionRow.appendChild(button('沙盘布阵', 'crypt-lord-game-shell__button', () => {
          const id = state.current?.message_id;
          closeModal();
          void root.__stage1Modules?.['cryptLord.warSandboxUi']?.open(id);
        }));
      }
      if (domainState && domain) {
        actionRow.appendChild(button('沙盘军演', 'crypt-lord-game-shell__button is-primary', async () => {
          const token = state.chatToken, id = state.current?.message_id, epoch = state.battleEpoch;
          const valid = () => !state.disposed && token === state.chatToken && epoch === state.battleEpoch &&
            !state.battleGenerating && state.current?.message_id === id && state.modal?.dataset.open === 'true';
          const control = actionRow.querySelector('button');
          control.disabled = true;
          try {
            const store = await contract.waitGlobalInitialized(STATE_STORE_KEY, { timeoutMs: 10000 });
            const latest = await store.findLatestAssistant(), source = await store.readMessage(id);
            if (!valid() || latest?.message_id !== id || source?.role !== 'assistant') throw Error('请在最新原生 assistant 楼层军演');
            const baseline = JSON.stringify(source);
            const rules = await domainState.loadRules(valid, true);
            const next = structuredClone(source.data), currentDomain = next.stat_data?.领地;
            const drill = domainState.withWarRules(rules, () => domainState.runDrill(currentDomain));
            const assertCurrent = async () => {
              const latest = await store.findLatestAssistant(), current = await store.readMessage(id);
              if (!valid() || latest?.message_id !== id || JSON.stringify(current) !== baseline)
                throw Error('军演来源楼层已变化，请重新打开');
            };
            const saved = await store.writeAssistantData(id, next, 'affected', assertCurrent, valid, { warfareRules: rules });
            if (!valid()) return;
            state.current.data = saved;
            notify(drill.summary || '沙盘军演演练完毕', 'info');
            void renderBattleSystem();
            root.__stage1Modules?.['cryptLord.warReplayUi']?.open(drill.result, { title: '沙盘军演' });
          } catch (error) { if (valid()) notify(error?.message || String(error), 'error'); }
          finally { if (valid()) control.disabled = false; }
        }));
      }
      actionRow.appendChild(button('前往独立领地作战中心', 'crypt-lord-game-shell__button', () => {
        closeModal();
        void openDomainConsole();
      }));
      body.appendChild(actionRow);
      renderBattleRecovery();
    }

    return Object.freeze({ renderBattleSystem });
  }
  modules[KEY] = Object.freeze({ create, dispose() {} });
})();
