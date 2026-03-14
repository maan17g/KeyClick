// KeyClick — content.js v3
// Fully rewritten. Clean state, reliable clicks, drag+drop, right-click to place.

(() => {
  const hostname = location.hostname;

  // ── State ────────────────────────────────────────────────────────────────
  let shortcuts = [];          // Array of shortcut objects from storage
  let buttons   = {};          // id -> { el, sc }  (live DOM buttons)

  // ── Boot ─────────────────────────────────────────────────────────────────
  function boot() {
    loadShortcuts(() => {
      renderAllButtons();
    });
  }

  function loadShortcuts(cb) {
    chrome.runtime.sendMessage({ type: 'GET_SHORTCUTS', hostname }, res => {
      shortcuts = res?.shortcuts || [];
      cb && cb();
    });
  }

  function saveShortcuts(cb) {
    chrome.runtime.sendMessage({ type: 'SAVE_SHORTCUTS', hostname, shortcuts }, cb);
  }

  // ── Message bus ───────────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, _s, respond) => {

    if (msg.type === 'SPAWN') {
      // Add shortcut to local list if not present, then spawn floating button
      const existing = shortcuts.find(s => s.id === msg.sc.id);
      if (!existing) {
        shortcuts.push(msg.sc);
        saveShortcuts();
      }
      spawnFloating(msg.sc.id);
      respond({ ok: true });
    }

    if (msg.type === 'REMOVE') {
      destroyButton(msg.id);
      shortcuts = shortcuts.filter(s => s.id !== msg.id);
      saveShortcuts();
      respond({ ok: true });
    }

    if (msg.type === 'TEST') {
      const sc = shortcuts.find(s => s.id === msg.id);
      if (sc) fireClick(sc, true);
      respond({ ok: true });
    }

    if (msg.type === 'RELOAD') {
      // Destroy all, reload from storage, re-render
      Object.keys(buttons).forEach(destroyButton);
      boot();
      respond({ ok: true });
    }

    if (msg.type === 'PING') {
      respond({ ok: true });
    }
  });

  // ── Render all placed buttons on page load ────────────────────────────────
  function renderAllButtons() {
    shortcuts.forEach(sc => {
      if (sc.placed) spawnPlaced(sc);
    });
  }

  // ── Spawn a floating (unplaced) draggable button ──────────────────────────
  function spawnFloating(id) {
    destroyButton(id);
    const sc = shortcuts.find(s => s.id === id);
    if (!sc) return;

    sc.placed = false;
    sc.selector = null;

    const el = makeButtonEl(sc);
    el.classList.add('kc-floating');
    // Position center of viewport
    const x = window.scrollX + window.innerWidth  / 2 - 64;
    const y = window.scrollY + window.innerHeight / 2 - 18;
    setPos(el, x, y);
    document.body.appendChild(el);

    buttons[id] = { el, sc };
    makeDraggable(id);
    attachContextMenu(id);
    showNudge(el);
  }

  // ── Spawn a placed button (from storage, after reload) ────────────────────
  function spawnPlaced(sc) {
    destroyButton(sc.id);
    const el = makeButtonEl(sc);
    el.classList.add('kc-placed');
    setPos(el, sc.x || 100, sc.y || 100);
    document.body.appendChild(el);
    buttons[sc.id] = { el, sc };
    makeDraggable(sc.id);
    attachContextMenu(sc.id);
  }

  // ── Build button DOM ──────────────────────────────────────────────────────
  function makeButtonEl(sc) {
    const el = document.createElement('div');
    el.className = 'kc-btn';
    el.dataset.kcId = sc.id;
    el.innerHTML =
      `<span class="kc-key">${safe(sc.keys)}</span>` +
      `<span class="kc-lbl">${safe(sc.label)}</span>` +
      `<span class="kc-grip">⠿</span>`;
    return el;
  }

  function setPos(el, x, y) {
    el.style.left = x + 'px';
    el.style.top  = y + 'px';
  }

  function destroyButton(id) {
    if (buttons[id]) {
      buttons[id].el.remove();
      delete buttons[id];
    }
  }

  // ── Draggable ─────────────────────────────────────────────────────────────
  function makeDraggable(id) {
    const { el } = buttons[id];
    let active = false, ox = 0, oy = 0;

    el.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      active = true;
      const r = el.getBoundingClientRect();
      ox = e.clientX - r.left;
      oy = e.clientY - r.top;
      el.classList.add('kc-drag');
      e.preventDefault();
    });

    const onMove = e => {
      if (!active) return;
      const x = e.clientX - ox + window.scrollX;
      const y = e.clientY - oy + window.scrollY;
      setPos(el, x, y);
      if (buttons[id]) { buttons[id].sc.x = x; buttons[id].sc.y = y; }
    };

    const onUp = () => {
      if (!active) return;
      active = false;
      el.classList.remove('kc-drag');
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  }

  // ── Context menu ──────────────────────────────────────────────────────────
  let activeMenu = null;

  function attachContextMenu(id) {
    buttons[id].el.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
      openMenu(e.clientX + window.scrollX, e.clientY + window.scrollY, id);
    });
  }

  function openMenu(x, y, id) {
    const { sc } = buttons[id];
    const menu = document.createElement('div');
    menu.className = 'kc-menu';
    menu.style.left = x + 'px';
    menu.style.top  = y + 'px';

    addMenuItem(menu, '📌 Place here', () => { placeButton(id); closeMenu(); });
    addMenuItem(menu, '🔄 Respawn',    () => { spawnFloating(id); closeMenu(); });
    addMenuItem(menu, '✕ Remove',      () => { closeMenu(); removeShortcut(id); }, true);

    document.body.appendChild(menu);
    activeMenu = menu;
    setTimeout(() => document.addEventListener('click', closeMenu, { once: true }), 50);
  }

  function addMenuItem(menu, text, fn, danger) {
    const item = document.createElement('div');
    item.className = 'kc-mi' + (danger ? ' kc-mi-danger' : '');
    item.textContent = text;
    item.addEventListener('click', fn);
    menu.appendChild(item);
  }

  function closeMenu() {
    if (activeMenu) { activeMenu.remove(); activeMenu = null; }
  }

  // ── Place button ──────────────────────────────────────────────────────────
  function placeButton(id) {
    const entry = buttons[id];
    if (!entry) return;
    const { el, sc } = entry;

    // Detect element underneath
    el.style.visibility = 'hidden';
    const cx = sc.x - window.scrollX + el.offsetWidth  / 2;
    const cy = sc.y - window.scrollY + el.offsetHeight / 2;
    const under = document.elementFromPoint(cx, cy);
    el.style.visibility = '';

    // Build and store selector
    sc.selector = under && under !== document.body ? buildSelector(under) : null;
    sc.placed   = true;

    el.classList.remove('kc-floating');
    el.classList.add('kc-placed');

    // Remove nudge if still there
    el.querySelector('.kc-nudge')?.remove();

    saveShortcuts();
    chrome.runtime.sendMessage({ type: 'SC_UPDATED' });
  }

  function removeShortcut(id) {
    destroyButton(id);
    shortcuts = shortcuts.filter(s => s.id !== id);
    saveShortcuts();
    chrome.runtime.sendMessage({ type: 'SC_UPDATED' });
  }

  // ── Smart click ───────────────────────────────────────────────────────────
  // Priority: CSS selector → href navigation → text match → coordinate fallback
  function fireClick(sc, isTest) {
    let target = null;

    // 1. CSS selector (most reliable)
    if (sc.selector) {
      try {
        const candidates = Array.from(document.querySelectorAll(sc.selector));
        // Pick the one most visible / most likely to be the right one
        target = candidates.find(el => el.offsetParent !== null) || candidates[0] || null;
      } catch (_) {}
    }

    // 2. Text content match as fallback (useful when selector breaks across chapters)
    if (!target && sc.label) {
      const label = sc.label.toLowerCase();
      const all = Array.from(document.querySelectorAll('a, button, [role="button"], input[type="button"], input[type="submit"]'));
      target = all.find(el => el.textContent.trim().toLowerCase().includes(label) && el.offsetParent !== null);
    }

    // 3. Coordinate fallback (last resort)
    if (!target && sc.x != null) {
      const btn = buttons[sc.id]?.el;
      if (btn) btn.style.visibility = 'hidden';
      const cx = (sc.x || 0) - window.scrollX + 32;
      const cy = (sc.y || 0) - window.scrollY + 14;
      target = document.elementFromPoint(cx, cy);
      if (btn) btn.style.visibility = '';
      if (target === document.body || target === document.documentElement) target = null;
    }

    if (!target) {
      if (isTest) flashButton(sc.id, 'fail');
      return;
    }

    // Scroll target into view if needed (non-blocking)
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }

    target.click();
    flashButton(sc.id, 'ok');
  }

  // ── Flash feedback ────────────────────────────────────────────────────────
  function flashButton(id, type) {
    const entry = buttons[id];
    if (!entry) return;
    const cls = type === 'ok' ? 'kc-flash-ok' : 'kc-flash-fail';
    entry.el.classList.add(cls);
    setTimeout(() => entry.el.classList.remove(cls), 400);
  }

  // ── Keyboard listener ─────────────────────────────────────────────────────
  document.addEventListener('keydown', e => {
    // Skip when typing
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;

    const pressed = keyStr(e);
    shortcuts.forEach(sc => {
      if (!sc.placed) return;
      if (sc.keys.toLowerCase() !== pressed.toLowerCase()) return;
      e.preventDefault();
      fireClick(sc, false);
    });
  });

  // ── Nudge ─────────────────────────────────────────────────────────────────
  function showNudge(el) {
    const tip = document.createElement('div');
    tip.className = 'kc-nudge';
    tip.textContent = 'Drag me anywhere → right-click → Place here';
    el.appendChild(tip);
    setTimeout(() => tip.remove(), 5000);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  function keyStr(e) {
    const parts = [];
    if (e.ctrlKey)  parts.push('Ctrl');
    if (e.altKey)   parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (e.metaKey)  parts.push('Meta');
    const skip = ['Control','Alt','Shift','Meta'];
    if (!skip.includes(e.key)) parts.push(e.key === ' ' ? 'Space' : e.key);
    return parts.join('+');
  }

  function safe(str) {
    return String(str || '').replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  function buildSelector(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    const parts = [];
    let cur = el;
    while (cur && cur !== document.body && parts.length < 6) {
      if (cur.id) { parts.unshift('#' + CSS.escape(cur.id)); break; }
      let seg = cur.tagName.toLowerCase();
      const cls = Array.from(cur.classList)
        .filter(c => !c.startsWith('kc-') && !/^\d/.test(c))
        .slice(0, 2).map(c => '.' + CSS.escape(c)).join('');
      seg += cls;
      const sibs = cur.parentElement
        ? Array.from(cur.parentElement.children).filter(c => c.tagName === cur.tagName)
        : [];
      if (sibs.length > 1) seg += ':nth-of-type(' + (sibs.indexOf(cur) + 1) + ')';
      parts.unshift(seg);
      cur = cur.parentElement;
    }
    return parts.join(' > ');
  }

  // ── Re-render placed buttons after dynamic page changes ───────────────────
  // Some manga sites swap content without full reload
  let observer = null;
  function watchDom() {
    if (observer) return;
    observer = new MutationObserver(() => {
      // If any placed button's target selector is gone, mark for re-placement
      shortcuts.forEach(sc => {
        if (!sc.placed || !sc.selector) return;
        try {
          if (!document.querySelector(sc.selector)) {
            // Element gone — try text match rescue
            if (sc.label) {
              const label = sc.label.toLowerCase();
              const found = Array.from(document.querySelectorAll('a,button,[role="button"]'))
                .find(el => el.textContent.trim().toLowerCase().includes(label) && el.offsetParent !== null);
              if (found) sc.selector = buildSelector(found);
            }
          }
        } catch (_) {}
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  boot();
  watchDom();

})();
