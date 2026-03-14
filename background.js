// KeyClick — background.js v3
// Single source of truth for storage operations

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {

  // ── Get all shortcuts for a hostname ──────────────────────────────────────
  if (msg.type === 'GET_SHORTCUTS') {
    chrome.storage.local.get('kc_sites', d => {
      const sites = d.kc_sites || {};
      sendResponse({ shortcuts: sites[msg.hostname] || [] });
    });
    return true;
  }

  // ── Save full shortcut list for a hostname ────────────────────────────────
  if (msg.type === 'SAVE_SHORTCUTS') {
    chrome.storage.local.get('kc_sites', d => {
      const sites = d.kc_sites || {};
      if (msg.shortcuts.length === 0) {
        delete sites[msg.hostname];
      } else {
        sites[msg.hostname] = msg.shortcuts;
      }
      chrome.storage.local.set({ kc_sites: sites }, () => sendResponse({ ok: true }));
    });
    return true;
  }

  // ── Get ALL sites (for export / popup overview) ───────────────────────────
  if (msg.type === 'GET_ALL') {
    chrome.storage.local.get('kc_sites', d => {
      sendResponse({ sites: d.kc_sites || {} });
    });
    return true;
  }

  // ── Import (replace all) ──────────────────────────────────────────────────
  if (msg.type === 'IMPORT') {
    chrome.storage.local.set({ kc_sites: msg.sites }, () => sendResponse({ ok: true }));
    return true;
  }

  // ── Clear all ─────────────────────────────────────────────────────────────
  if (msg.type === 'CLEAR_ALL') {
    chrome.storage.local.remove('kc_sites', () => sendResponse({ ok: true }));
    return true;
  }
});
