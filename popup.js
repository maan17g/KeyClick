// KeyClick — popup.js v3

let tab = null;
let hostname = '';
let shortcuts = [];
let capturedKey = '';
let isListening = false;

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    hostname = new URL(tab.url).hostname;
    document.getElementById('site-pill').textContent = hostname;
  } catch {
    document.getElementById('site-pill').textContent = 'n/a';
    document.getElementById('panel-shortcuts').innerHTML =
      `<div class="empty"><div class="empty-ico">🚫</div><div class="empty-msg">Can't run on this page.</div></div>`;
    return;
  }

  bindTabs();
  bindAddForm();
  loadAndRender();

  // Listen for updates from content script
  chrome.runtime.onMessage.addListener(msg => {
    if (msg.type === 'SC_UPDATED') loadAndRender();
  });
}

// ── Storage ───────────────────────────────────────────────────────────────────
function loadAndRender() {
  chrome.runtime.sendMessage({ type: 'GET_SHORTCUTS', hostname }, res => {
    shortcuts = res?.shortcuts || [];
    renderShortcuts();
    renderManage();
  });
}

function saveAndSync(cb) {
  chrome.runtime.sendMessage({ type: 'SAVE_SHORTCUTS', hostname, shortcuts }, () => {
    reloadContentScript();
    cb && cb();
  });
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
function bindTabs() {
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab,.panel').forEach(el => el.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('panel-' + t.dataset.tab).classList.add('active');
    });
  });
}

// ── Shortcuts panel ───────────────────────────────────────────────────────────
function renderShortcuts() {
  const panel = document.getElementById('panel-shortcuts');
  panel.innerHTML = '';

  if (shortcuts.length === 0) {
    panel.innerHTML = `
      <div class="empty">
        <div class="empty-ico">🎮</div>
        <div class="empty-msg">No shortcuts for this site yet.<br/>Go to <b>Add New</b> to create one.</div>
      </div>`;
    return;
  }

  const title = el('div','stitle'); title.textContent = `${shortcuts.length} shortcut${shortcuts.length>1?'s':''} on this site`;
  panel.appendChild(title);

  shortcuts.forEach(sc => {
    const row = el('div','sc-row');
    const isPlaced = !!sc.placed;

    row.innerHTML = `
      <span class="key-tag">${esc(sc.keys)}</span>
      <div class="sc-info">
        <div class="sc-label">${esc(sc.label)}</div>
        <div class="sc-status ${isPlaced?'placed':'floating'}">
          ${isPlaced ? '✓ Placed on page' : '○ Floating — drag & right-click to place'}
        </div>
      </div>
      <div class="sc-actions">
        <button class="ic-btn test" title="Test shortcut" data-id="${sc.id}">▶</button>
        <button class="ic-btn" title="Respawn button on page" data-id="${sc.id}" data-action="respawn">↻</button>
        <button class="ic-btn del" title="Delete" data-id="${sc.id}" data-action="delete">✕</button>
      </div>`;

    panel.appendChild(row);
  });

  // Bind actions
  panel.querySelectorAll('.ic-btn.test').forEach(b => {
    b.addEventListener('click', () => testShortcut(b.dataset.id));
  });
  panel.querySelectorAll('[data-action="respawn"]').forEach(b => {
    b.addEventListener('click', () => respawn(b.dataset.id));
  });
  panel.querySelectorAll('[data-action="delete"]').forEach(b => {
    b.addEventListener('click', () => deleteShortcut(b.dataset.id));
  });
}

// ── Add form ──────────────────────────────────────────────────────────────────
function bindAddForm() {
  const labelInput = document.getElementById('label-input');
  const keyInput   = document.getElementById('key-input');
  const spawnBtn   = document.getElementById('spawn-btn');
  const clearBtn   = document.getElementById('clear-btn');

  function checkReady() {
    spawnBtn.disabled = !(capturedKey && labelInput.value.trim());
  }

  keyInput.addEventListener('click', () => {
    if (isListening) return;
    isListening = true;
    keyInput.value = '';
    keyInput.placeholder = 'press a key…';
    keyInput.classList.add('listening');
  });

  document.addEventListener('keydown', e => {
    if (!isListening) return;
    e.preventDefault();
    capturedKey = keyStr(e);
    keyInput.value = capturedKey;
    keyInput.placeholder = 'tap to record';
    keyInput.classList.remove('listening');
    isListening = false;
    checkReady();
  });

  labelInput.addEventListener('input', checkReady);

  spawnBtn.addEventListener('click', () => {
    const sc = {
      id:      'sc_' + Date.now(),
      keys:    capturedKey,
      label:   labelInput.value.trim(),
      placed:  false,
      selector:null,
      x: null, y: null,
    };

    shortcuts.push(sc);

    chrome.runtime.sendMessage({ type: 'SAVE_SHORTCUTS', hostname, shortcuts }, () => {
      chrome.tabs.sendMessage(tab.id, { type: 'SPAWN', sc }, () => {
        // Switch to shortcuts tab
        document.querySelectorAll('.tab,.panel').forEach(el => el.classList.remove('active'));
        document.querySelector('[data-tab="shortcuts"]').classList.add('active');
        document.getElementById('panel-shortcuts').classList.add('active');
        loadAndRender();
        toast('Button spawned on page!');
        // Reset form
        capturedKey = '';
        keyInput.value = '';
        labelInput.value = '';
        spawnBtn.disabled = true;
      });
      window.close();
    });
  });

  clearBtn.addEventListener('click', () => {
    capturedKey = '';
    keyInput.value = '';
    keyInput.placeholder = 'tap to record';
    labelInput.value = '';
    spawnBtn.disabled = true;
  });
}

// ── Manage panel ──────────────────────────────────────────────────────────────
function renderManage() {
  const panel = document.getElementById('panel-manage');
  panel.innerHTML = '';

  // Import / Export / Clear
  const ieRow = el('div','ie-row');
  ieRow.innerHTML = `
    <button class="ie-btn" id="export-btn">⬇ Export</button>
    <button class="ie-btn" id="import-btn">⬆ Import</button>
    <button class="ie-btn danger" id="clear-btn-all">✕ Clear all</button>`;
  panel.appendChild(ieRow);

  panel.appendChild(makeDivider());

  // All configured sites
  chrome.runtime.sendMessage({ type: 'GET_ALL' }, res => {
    const sites = res?.sites || {};
    const hosts = Object.keys(sites);

    if (hosts.length === 0) {
      const e = el('div','empty');
      e.innerHTML = `<div class="empty-msg" style="padding:8px 0">No sites configured yet.</div>`;
      panel.appendChild(e);
    } else {
      const t = el('div','stitle'); t.textContent = 'All configured sites';
      panel.appendChild(t);

      hosts.forEach(h => {
        const row = el('div','site-row');
        const count = (sites[h] || []).length;
        row.innerHTML = `
          <span class="site-host">${esc(h)}</span>
          <span class="site-count">${count} shortcut${count!==1?'s':''}</span>`;
        panel.appendChild(row);
      });
    }

    // Bind buttons
    document.getElementById('export-btn').addEventListener('click', doExport);
    document.getElementById('import-btn').addEventListener('click', doImport);
    document.getElementById('clear-btn-all').addEventListener('click', doClearAll);
  });
}

// ── Actions ───────────────────────────────────────────────────────────────────
function testShortcut(id) {
  chrome.tabs.sendMessage(tab.id, { type: 'TEST', id });
  toast('Testing…');
}

function respawn(id) {
  chrome.tabs.sendMessage(tab.id, { type: 'SPAWN', sc: shortcuts.find(s => s.id === id) });
  toast('Button respawned!');
  window.close();
}

function deleteShortcut(id) {
  shortcuts = shortcuts.filter(s => s.id !== id);
  chrome.runtime.sendMessage({ type: 'SAVE_SHORTCUTS', hostname, shortcuts }, () => {
    chrome.tabs.sendMessage(tab.id, { type: 'REMOVE', id });
    loadAndRender();
    toast('Deleted');
  });
}

function reloadContentScript() {
  chrome.tabs.sendMessage(tab.id, { type: 'RELOAD' }).catch(() => {});
}

// ── Import / Export ───────────────────────────────────────────────────────────
function doExport() {
  chrome.runtime.sendMessage({ type: 'GET_ALL' }, res => {
    const json = JSON.stringify(res.sites, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'keyclick-shortcuts.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported!');
  });
}

function doImport() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json';
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = JSON.parse(e.target.result);
        chrome.runtime.sendMessage({ type: 'IMPORT', sites: data }, () => {
          loadAndRender();
          toast('Imported!');
        });
      } catch {
        toast('Invalid file');
      }
    };
    reader.readAsText(file);
  });
  input.click();
}

function doClearAll() {
  if (!confirm('Delete ALL shortcuts on ALL sites?')) return;
  chrome.runtime.sendMessage({ type: 'CLEAR_ALL' }, () => {
    shortcuts = [];
    loadAndRender();
    toast('Cleared all');
  });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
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

function el(tag, cls) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

function esc(str) {
  return String(str||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function makeDivider() {
  const d = document.createElement('div');
  d.className = 'divider';
  return d;
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2000);
}

init();
