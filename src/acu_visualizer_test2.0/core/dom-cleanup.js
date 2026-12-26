// ACU Visualizer 2.0 DOM 清理与浮动菜单定位工具

export function removeWithEvents($el) {
  if (!$el) return;
  try {
    $el.each?.(function () {
      if (this && typeof this.__acuOutsideCloseCleanup === 'function') {
        try {
          this.__acuOutsideCloseCleanup();
        } catch (_ignored) {
          // 忽略外部点击监听清理异常
        }
        this.__acuOutsideCloseCleanup = null;
      }
      if (this && typeof this.__acuModalScrollCleanup === 'function') {
        try {
          this.__acuModalScrollCleanup();
        } catch (_ignored) {
          // 忽略弹窗滚动锁清理异常
        }
        this.__acuModalScrollCleanup = null;
      }
      if (this && typeof this.__acuKeydownCleanup === 'function') {
        try {
          this.__acuKeydownCleanup();
        } catch (_ignored) {
          // 忽略弹窗键盘监听清理异常
        }
        this.__acuKeydownCleanup = null;
      }
      if (this) {
        this.__acuTriggerEl = null;
      }
    });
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
        '.acu-theme-menu',
        '.acu-refresh-menu',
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

function unwrapDomElement(target) {
  if (!target) return null;
  if (typeof target === 'object' && typeof target.getBoundingClientRect === 'function') {
    return target;
  }
  if (typeof target === 'object' && target[0] && typeof target[0].getBoundingClientRect === 'function') {
    return target[0];
  }
  return null;
}

export function setPopupTrigger($menu, triggerEl) {
  const menuEl = unwrapDomElement($menu);
  const resolvedTrigger = unwrapDomElement(triggerEl);
  if (menuEl) {
    menuEl.__acuTriggerEl = resolvedTrigger;
  }
}

export function isSamePopupTrigger($menu, triggerEl) {
  const menuEl = unwrapDomElement($menu);
  const resolvedTrigger = unwrapDomElement(triggerEl);
  if (!menuEl || !resolvedTrigger) return false;
  return menuEl.__acuTriggerEl === resolvedTrigger;
}

export function positionPopupMenu($menu, anchorOrX = 0, clientY = 0, options = {}) {
  const menuEl = unwrapDomElement($menu);
  const doc = menuEl?.ownerDocument || document;
  const win = doc.defaultView || window;
  const scrollX = win.scrollX || win.pageXOffset || 0;
  const scrollY = win.scrollY || win.pageYOffset || 0;
  const clientWidth = doc.documentElement?.clientWidth || win.innerWidth || 0;
  const clientHeight = doc.documentElement?.clientHeight || win.innerHeight || 0;
  const margin = Number.isFinite(options.margin) ? options.margin : 10;
  const offsetX = Number.isFinite(options.offsetX) ? options.offsetX : 6;
  const offsetY = Number.isFinite(options.offsetY) ? options.offsetY : 6;

  const menuWidth = Math.max($menu.outerWidth?.() || 0, Number(options.minWidth) || 0);
  const menuHeight = $menu.outerHeight?.() || 0;

  const triggerEl = unwrapDomElement(anchorOrX);
  let menuX;
  let menuY;

  if (triggerEl) {
    const rect = triggerEl.getBoundingClientRect();
    menuX = rect.left + scrollX;
    menuY = rect.bottom + scrollY + offsetY;

    const maxLeft = scrollX + clientWidth - menuWidth - margin;
    menuX = Math.max(scrollX + margin, Math.min(menuX, maxLeft));

    const bottomEdge = scrollY + clientHeight - margin;
    if (menuHeight > 0 && menuY + menuHeight > bottomEdge) {
      const aboveTop = rect.top + scrollY - menuHeight - offsetY;
      if (aboveTop >= scrollY + margin) {
        menuY = aboveTop;
      }
    }
  } else {
    const numericX = Number.isFinite(Number(anchorOrX)) ? Number(anchorOrX) : 0;
    const numericY = Number.isFinite(Number(clientY)) ? Number(clientY) : 0;
    menuX = numericX + scrollX + offsetX;
    menuY = numericY + scrollY + offsetY;

    if (menuWidth > 0 && menuX + menuWidth > scrollX + clientWidth - margin) {
      menuX = numericX + scrollX - menuWidth - offsetX;
    }
    if (menuHeight > 0 && menuY + menuHeight > scrollY + clientHeight - margin) {
      const aboveY = numericY + scrollY - menuHeight - offsetY;
      if (aboveY >= scrollY + margin) {
        menuY = aboveY;
      }
    }
    menuX = Math.max(scrollX + margin, menuX);
    menuY = Math.max(scrollY + margin, menuY);
  }

  $menu.css({
    position: 'absolute',
    left: `${Math.round(menuX)}px`,
    top: `${Math.round(menuY)}px`,
  });
}

export function bindOutsideClickClose($menu, onClose, schedulerRegistry) {
  const closeRecords = [];
  const rawListeners = [];
  let timerId = null;
  let disposed = false;

  const removeListeners = () => {
    disposed = true;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    closeRecords.splice(0).forEach(record => schedulerRegistry?.removeEventListener?.(record));
    rawListeners.splice(0).forEach(({ target, handler }) => {
      target?.removeEventListener?.('click', handler);
    });
  };

  const menuEl = unwrapDomElement($menu);
  if (menuEl) {
    menuEl.__acuOutsideCloseCleanup = removeListeners;
  }

  const outsideClickHandler = e => {
    if (disposed) return;
    if (!$menu.is(e.target) && $menu.has(e.target).length === 0) {
      removeListeners();
      onClose();
    }
  };

  timerId = setTimeout(() => {
    timerId = null;
    if (disposed) return;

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

    const ownerDoc = menuEl?.ownerDocument || document;
    addClickListener(ownerDoc);
    if (document !== ownerDoc) {
      addClickListener(document);
    }
    if (window.parent?.document && window.parent.document !== ownerDoc && window.parent.document !== document) {
      addClickListener(window.parent.document);
    }
  }, 60);

  return removeListeners;
}

function findScrollableInsideModal(startEl, boundaryEl) {
  const doc = boundaryEl?.ownerDocument || document;
  const win = doc.defaultView || window;
  let cur = startEl;
  while (cur && cur !== boundaryEl) {
    if (cur.nodeType === 1) {
      const st = win.getComputedStyle(cur);
      if ((st.overflowY === 'auto' || st.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 1) {
        return cur;
      }
    }
    cur = cur.parentElement;
  }
  return null;
}

export function attachModalScrollLock(overlayEl) {
  const el = unwrapDomElement(overlayEl);
  if (!el) return () => {};

  if (typeof el.__acuModalScrollCleanup === 'function') {
    el.__acuModalScrollCleanup();
  }

  let touchStartY = 0;

  const onTouchStart = e => {
    if (e.touches && e.touches.length) {
      touchStartY = e.touches[0].clientY;
    }
  };

  const onTouchMove = e => {
    const scrollBox = findScrollableInsideModal(e.target, el);
    if (!scrollBox) {
      e.preventDefault();
      return;
    }
    const curY = e.touches && e.touches.length ? e.touches[0].clientY : touchStartY;
    const deltaY = touchStartY - curY;
    const atTop = scrollBox.scrollTop <= 0;
    const atBottom = scrollBox.scrollTop + scrollBox.clientHeight >= scrollBox.scrollHeight - 1;
    if ((deltaY < 0 && atTop) || (deltaY > 0 && atBottom)) {
      e.preventDefault();
    }
  };

  const onWheel = e => {
    const scrollBox = findScrollableInsideModal(e.target, el);
    if (!scrollBox) {
      e.preventDefault();
      return;
    }
    const deltaY = e.deltaY;
    const atTop = scrollBox.scrollTop <= 0;
    const atBottom = scrollBox.scrollTop + scrollBox.clientHeight >= scrollBox.scrollHeight - 1;
    if ((deltaY < 0 && atTop) || (deltaY > 0 && atBottom)) {
      e.preventDefault();
    }
  };

  el.addEventListener('touchstart', onTouchStart, { passive: true });
  el.addEventListener('touchmove', onTouchMove, { passive: false });
  el.addEventListener('wheel', onWheel, { passive: false });

  const cleanup = () => {
    el.removeEventListener('touchstart', onTouchStart);
    el.removeEventListener('touchmove', onTouchMove);
    el.removeEventListener('wheel', onWheel);
    if (el.__acuModalScrollCleanup === cleanup) {
      el.__acuModalScrollCleanup = null;
    }
  };

  el.__acuModalScrollCleanup = cleanup;
  return cleanup;
}

export function autoGrowTextarea(el) {
  const target = unwrapDomElement(el);
  if (!target) return;
  target.style.height = 'auto';
  target.style.height = `${Math.max(target.scrollHeight, 38)}px`;
}

export function autoGrowAllTextareas(root = document) {
  const container =
    root && typeof root.querySelectorAll === 'function'
      ? root
      : root && root[0] && typeof root[0].querySelectorAll === 'function'
        ? root[0]
        : document;
  container.querySelectorAll('.acu-textarea.auto-grow').forEach(autoGrowTextarea);
}
