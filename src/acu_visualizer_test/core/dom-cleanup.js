// ACU Visualizer 测试版 DOM 清理工具
// 仅用于清理测试版临时 UI 的 jQuery 事件与 DOM 引用，不改变 DOM class、CSS 或业务行为。

export function removeWithEvents($el) {
  if (!$el) return;
  try {
    $el.off?.('.acu');
    $el.find?.('*')?.off?.('.acu');
    $el.remove?.();
  } catch (error) {
    try {
      $el.remove?.();
    } catch (_ignored) {
      // 忽略清理阶段兜底失败，避免影响后续 destroy 流程。
    }
  }
}

export function removeTransientUi($, root = document) {
  if (!$ || !root) return;
  $(root)
    .find(
      [
        '.acu-cell-menu',
        '.acu-order-menu',
        '.acu-edit-overlay',
        '.acu-settings-overlay',
        '.acu-history-overlay',
        '.acu-shortcut-lite-overlay',
        '.acu-confirm-overlay',
      ].join(', '),
    )
    .each(function () {
      removeWithEvents($(this));
    });
}

export function positionPopupMenu($menu, clientX = 0, clientY = 0, { fixed = true } = {}) {
  const menuWidth = $menu.outerWidth() || 0;
  const menuHeight = $menu.outerHeight() || 0;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let menuX = clientX + 10;
  let menuY = clientY + 10;
  if (menuX + menuWidth > viewportWidth) menuX = clientX - menuWidth - 10;
  if (menuY + menuHeight > viewportHeight) menuY = clientY - menuHeight - 10;
  menuX = Math.max(10, menuX);
  menuY = Math.max(10, menuY);

  const css = { left: `${menuX}px`, top: `${menuY}px` };
  if (fixed) css.position = 'fixed';
  $menu.css(css);
}

export function bindOutsideClickClose($menu, onClose, schedulerRegistry) {
  const closeRecords = [];
  const rawListeners = [];

  const removeListeners = () => {
    closeRecords.splice(0).forEach(record => schedulerRegistry?.removeEventListener?.(record));
    rawListeners.splice(0).forEach(({ target, handler }) => {
      target?.removeEventListener?.('click', handler);
    });
  };

  const outsideClickHandler = e => {
    if (!$menu.is(e.target) && $menu.has(e.target).length === 0) {
      removeListeners();
      onClose();
    }
  };

  setTimeout(() => {
    const addClickListener = target => {
      if (!target) return;
      const record = schedulerRegistry?.addEventListener?.(target, 'click', outsideClickHandler);
      if (record) {
        closeRecords.push(record);
      } else {
        target.addEventListener('click', outsideClickHandler);
        rawListeners.push({ target, handler: outsideClickHandler });
      }
    };

    addClickListener(document);
    if (window.parent?.document && window.parent.document !== document) {
      addClickListener(window.parent.document);
    }
  }, 100);

  return removeListeners;
}
