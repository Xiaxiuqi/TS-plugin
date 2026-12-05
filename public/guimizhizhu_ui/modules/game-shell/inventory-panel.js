(() => {
  'use strict';

  // Split out of game-shell/index.js. The shell passes its shared closure through create(ctx).
  const KEY = 'cryptLord.gameShellInventoryPanel';
  const root = (window.cryptLord = window.cryptLord || {});
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  function create(ctx) {
    const { EQUIPMENT_LISTS, afterNative, batchDeleteInventory, button, closeModal, displayValue, element, fillAction, inventoryGroups, inventoryState, notify, openModal, record, renderGiftPicker, safeText, setEquipped, state } = ctx;

    function renderInventory() {
      if (modules['cryptLord.inventoryUi']) {
        closeModal();
        return modules['cryptLord.inventoryUi'].open(state.current?.message_id ?? null);
      }
      if (!openModal('物品栏')) return;
      const groups = inventoryGroups();
      if (!groups.length) {
        state.modalBody.appendChild(element('div', 'crypt-lord-game-shell__empty', '当前真实 assistant 楼层尚未提供物品、背包或装备数据'));
        return;
      }
      const selection = [];
      const toolbar = element('div', 'crypt-lord-game-shell__inventory-toolbar');
      const canDelete = groups.some(group => group.entries.some(item =>
        item.source && inventoryState.lists.includes(item.source.listKey)));
      if (!canDelete) state.inventoryBatch = false;
      const toggle = button(state.inventoryBatch ? '退出批量' : '批量删除', 'crypt-lord-game-shell__inventory-action', () => {
        state.inventoryBatch = !state.inventoryBatch;
        renderInventory();
      });
      toggle.disabled = state.inventoryBusy || !canDelete;
      if (!canDelete) toggle.title = '当前楼层没有可批量删除的物品列表';
      toolbar.appendChild(toggle);
      let updateSelection = () => {};
      if (state.inventoryBatch) {
        const selectAll = element('input');
        selectAll.type = 'checkbox';
        const selectAllLabel = element('label', 'crypt-lord-game-shell__inventory-select-all');
        selectAllLabel.append(selectAll, element('span', '', '全选'));
        const count = element('span', 'crypt-lord-game-shell__inventory-selected-count', '已选 0 项');
        const remove = button('删除选中', 'crypt-lord-game-shell__inventory-action', () => {
          const selected = [];
          for (const { item, checkbox, quantityInput } of selection) {
            if (!checkbox.checked) continue;
            const amount = quantityInput ? Number(quantityInput.value) : null;
            if (quantityInput && (!Number.isFinite(amount) || amount <= 0 || amount > Number(quantityInput.max))) {
              notify(`“${item.name}”的删除数量无效。`, 'warning');
              return;
            }
            selected.push({
              ...item.source,
              name: String(item.details?.名称 ?? item.details?.name ?? item.name),
              id: item.details?.id,
              amount,
              expectedQuantity: quantityInput ? Number(quantityInput.max) : undefined,
            });
          }
          if (selected.length) void batchDeleteInventory(selected);
        });
        remove.disabled = true;
        updateSelection = () => {
          const selected = selection.filter(row => row.checkbox.checked).length;
          count.textContent = `已选 ${selected} 项`;
          remove.disabled = state.inventoryBusy || selected === 0;
          selectAll.checked = selection.length > 0 && selected === selection.length;
          selectAll.indeterminate = selected > 0 && selected < selection.length;
        };
        selectAll.addEventListener('change', () => {
          selection.forEach(row => { row.checkbox.checked = selectAll.checked; });
          updateSelection();
        });
        toolbar.append(selectAllLabel, count, remove);
      }
      state.modalBody.appendChild(toolbar);
      groups.forEach(group => {
        const section = element('section', 'crypt-lord-game-shell__inventory-group');
        const heading = element('h3', 'crypt-lord-game-shell__section-title', group.label);
        heading.appendChild(element('span', 'crypt-lord-game-shell__inventory-count', `${group.entries.length}`));
        const grid = element('div', 'crypt-lord-game-shell__inventory-grid');
        group.entries.slice(0, 120).forEach(item => {
          const card = element('article', 'crypt-lord-game-shell__inventory-card');
          if (state.inventoryBatch && item.source && inventoryState.lists.includes(item.source.listKey)) {
            const controls = element('div', 'crypt-lord-game-shell__inventory-batch-controls');
            const label = element('label', 'crypt-lord-game-shell__inventory-select');
            const checkbox = element('input');
            checkbox.type = 'checkbox';
            label.append(checkbox, element('span', '', '选择'));
            checkbox.addEventListener('change', updateSelection);
            controls.appendChild(label);
            const rawQuantity = item.details?.数量 ?? item.details?.quantity;
            let quantityInput = null;
            if (rawQuantity !== undefined && rawQuantity !== null) {
              quantityInput = element('input', 'crypt-lord-game-shell__inventory-delete-quantity');
              quantityInput.type = 'number';
              quantityInput.min = '0.1';
              quantityInput.max = String(rawQuantity);
              quantityInput.step = '0.1';
              quantityInput.value = String(rawQuantity);
              quantityInput.title = '删除数量';
              quantityInput.setAttribute('aria-label', `删除 ${item.name} 的数量`);
              controls.appendChild(quantityInput);
            }
            selection.push({ item, checkbox, quantityInput });
            card.appendChild(controls);
          }
          const title = element('strong', 'crypt-lord-game-shell__inventory-name', item.name);
          const meta = element('div', 'crypt-lord-game-shell__inventory-meta');
          meta.appendChild(element('span', 'crypt-lord-game-shell__inventory-tag', item.category));
          const tier = item.details?.序列 ?? item.details?.等阶 ?? item.details?.品阶 ?? item.details?.tier;
          if (tier !== undefined && tier !== '') meta.appendChild(element('span', 'crypt-lord-game-shell__inventory-tag', /^\d/.test(String(tier)) ? `序列${tier}` : safeText(tier)));
          const trait = item.details?.特质 ?? item.details?.trait ?? item.details?.特性;
          if (trait && !['空', '无', 'none'].includes(String(trait).trim().toLowerCase())) meta.appendChild(element('span', 'crypt-lord-game-shell__inventory-tag', safeText(trait)));
          const equipped = item.details?.isEquipped === true || item.details?.已装备 === true || item.details?.装备中 === true || item.details?.equipped === true;
          if (equipped) meta.appendChild(element('span', 'crypt-lord-game-shell__inventory-tag', '已装备'));
          if (item.quantity !== null && item.quantity !== undefined && item.quantity !== '') meta.appendChild(element('span', 'crypt-lord-game-shell__inventory-quantity', `x${safeText(item.quantity)}`));
          card.append(title, meta);
          if (item.description) card.appendChild(element('p', 'crypt-lord-game-shell__inventory-description', item.description));
          if (record(item.details)) {
            const detail = element('dl', 'crypt-lord-game-shell__inventory-details');
            const omitted = new Set(['名称', '名字', '物品名', 'name', '数量', '数目', 'count', 'quantity', '描述', '说明', '简介', '效果', 'description', '$meta']);
            const fields = Object.entries(item.details).filter(([key]) => !omitted.has(key));
            const priority = ['活力', '灵性', '理智', '人性', '敏捷', '运气', '类型', '途径', '代价'];
            fields.sort(([a], [b]) => (priority.indexOf(a) < 0 ? 99 : priority.indexOf(a)) - (priority.indexOf(b) < 0 ? 99 : priority.indexOf(b)));
            fields.slice(0, 16)
              .forEach(([key, value]) => detail.append(element('dt', '', key), element('dd', '', displayValue(value))));
            if (detail.childElementCount) card.appendChild(detail);
          }
          if (!state.inventoryBatch && item.source && EQUIPMENT_LISTS.includes(item.source.listKey)) {
            const action = button(equipped ? '卸下' : '装备', 'crypt-lord-game-shell__inventory-action', () => { void setEquipped(item, !equipped); });
            action.disabled = state.inventoryBusy;
            card.appendChild(action);
          }
          if (!state.inventoryBatch && item.source && inventoryState.giftLists.includes(item.source.listKey) &&
            String(item.details?.名称 ?? item.details?.name ?? '').trim()) {
            const action = button('赠予 NPC', 'crypt-lord-game-shell__inventory-action', () => renderGiftPicker(item));
            action.disabled = state.inventoryBusy || Boolean(item.details?.$强化模块安装?.模块ID);
            if (action.disabled && !state.inventoryBusy) action.title = '请先卸下强化模块';
            card.appendChild(action);
          }
          grid.appendChild(card);
        });
        section.append(heading, grid);
        state.modalBody.appendChild(section);
      });
      updateSelection();
    }

    return Object.freeze({ renderInventory });
  }
  modules[KEY] = Object.freeze({ create, dispose() {} });
})();
