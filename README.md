Here's the full README.md text — just copy and paste it:

---

```markdown
# ⌨️ KeyClick — Keyboard Shortcut Mapper

> Assign keyboard shortcuts to any button on any webpage.  
> Built for manga readers and anyone tired of scrolling just to click one button.

![Version](https://img.shields.io/badge/version-3.0.0-orange)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Chrome%20%7C%20Firefox-blue)

---

## 🤔 Why I Built This

I was reading manga on sites that have no keyboard navigation. Every time I wanted to go to the next chapter, I had to scroll all the way down just to click one button. So I built KeyClick — drag a button onto that element, press a key, done.

---

## ✨ Features

- 🎯 **Drag & drop** a button anywhere on any webpage
- ⌨️ **Bind any key or combo** — arrow keys, letters, Ctrl+N, anything
- 📌 **Right-click → Place here** to lock the button in position
- 🔄 **Survives page reloads** — shortcuts are saved per site automatically
- 🧠 **Smart click engine** — finds the target even if the page layout changes after reload
- 👁️ **Works off-screen** — press your key even when the target button is scrolled out of view
- ▶️ **Test button** — verify your shortcut actually works before using it
- 💾 **Export & Import** — backup your shortcuts as JSON, restore on any device
- 🌐 **Per-site profiles** — shortcuts only activate on the sites you configure
- 🔁 **DOM watcher** — auto-updates selectors when sites change content without a full reload
- ✅ **Works on Chrome and Firefox**
- 🪶 **Zero dependencies** — plain HTML, CSS, JavaScript. No React, no build step.

---

## 📸 How It Works

```
1. Open popup → Add New tab
2. Type a label (e.g. "Next Chapter")
3. Click the key field → press your key (e.g. → arrow)
4. Click "Spawn button →"
5. A draggable button appears on the page
6. Drag it on top of the element you want to click
7. Right-click it → "Place here"
8. Done. Press your key anywhere on the page — it clicks.
```

---

## 🚀 Installation

### Chrome

1. Download or clone this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer Mode** (toggle in top-right corner)
4. Click **Load unpacked**
5. Select the `clickmap-extension` folder (the one with `manifest.json` inside)
6. Click the 🧩 puzzle icon in Chrome toolbar → pin **KeyClick**

### Firefox

1. Open Firefox and go to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select any file inside the `clickmap-extension` folder
4. The extension is now active

> **Note:** Firefox temporary add-ons are removed when the browser closes. For permanent install on Firefox, the extension needs to be signed via addons.mozilla.org.

---

## 🛠️ Setup & Usage Guide

### Adding your first shortcut

1. Navigate to the website you want to use (e.g. a manga site)
2. Click the **KeyClick icon** in your toolbar
3. Go to the **Add New** tab
4. Fill in:
   - **Label** — a name for this shortcut (e.g. `Next Chapter`)
   - **Key / combo** — click the field and press your desired key (e.g. `→` or `Ctrl+N`)
5. Click **Spawn button →** — the popup closes and a floating button appears on the page

### Placing the button

1. You'll see a dark floating button on the page with a dashed orange outline
2. **Drag it** on top of the element you want to click (e.g. the "Next Chapter" button)
3. **Right-click** the floating button
4. Select **📌 Place here**
5. The button locks in — orange outline disappears, it's now placed

### Using your shortcut

- Press the key you assigned **anywhere on the page** — even while scrolled far away from the button
- Green flash = clicked successfully
- Red flash = target not found (try respawning and placing again)

### Managing shortcuts

Open the popup → **Shortcuts** tab to:
- See all shortcuts for the current site
- **▶ Test** — fires the shortcut to check if it works
- **↻ Respawn** — brings the floating button back if it got lost
- **✕ Delete** — removes the shortcut

### Backup & Restore

Open the popup → **Manage** tab:
- **⬇ Export** — downloads all your shortcuts from all sites as `keyclick-shortcuts.json`
- **⬆ Import** — loads shortcuts from a JSON backup file
- **✕ Clear all** — removes everything (asks for confirmation)

---

## 📁 Project Structure

```
clickmap-extension/
├── manifest.json      # Extension config (permissions, scripts)
├── background.js      # Service worker — handles all storage operations
├── content.js         # Runs on every page — buttons, drag, keyboard, smart click
├── content.css        # Styles for on-page buttons and context menu
├── popup.html         # Extension popup UI
├── popup.js           # Popup logic — tabs, add form, manage panel
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🧠 How the Smart Click Engine Works

When you press a key, KeyClick tries to find the target element in this order:

1. **CSS Selector** — saved when you place the button. Most reliable.
2. **Text match** — searches for a button/link whose text matches your label (e.g. finds "Next Chapter" by text). Useful when the selector breaks across page changes.
3. **Coordinate fallback** — uses the button's pixel position as a last resort.

This three-step approach means shortcuts keep working even when manga sites change their page structure between chapters.

---

## 🐛 Troubleshooting

| Problem | Fix |
|---|---|
| Key press does nothing | Open popup → test the shortcut (▶). If red flash, respawn and re-place the button |
| Button disappeared after reload | Open popup → Shortcuts tab → click ↻ Respawn |
| Shortcut fires on wrong element | Respawn the button, drag it more precisely, place again |
| Popup doesn't open | Make sure the extension is pinned in the toolbar |
| Works on one chapter but not next | This is normal for first-time setup — the smart engine learns after one re-place |

---

## 🤝 Contributing

Pull requests are welcome. For major changes, open an issue first to discuss what you'd like to change.

1. Fork the repo
2. Create your branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'Add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 👨‍💻 Author

Built by a student who just wanted to read manga without using the mouse.  
If this helped you, consider giving it a ⭐ on GitHub!
```

---
