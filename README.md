<p align="right">
  <b>English</b> | <a href="README.vi.md">Tiếng Việt</a>
</p>

<p align="center">
  <img src="src/icons/icon-128.png" alt="CIE — Cursor Invert Everywhere Icon" width="96"/>
</p>

<h1 align="center">CIE — Cursor Invert Everywhere</h1>

<p align="center">
  Cross-browser <b>Chromium &amp; Firefox</b> Manifest V3 extension that keeps your <b>real OS cursor 100% untouched</b> and inverts webpage colors directly beneath the pointer everywhere via GPU-composited <code>backdrop-filter: invert()</code>.
</p>

---

## Why CIE?

Because modern browsers sandbox the hardware OS cursor outside webpage CSS blending, custom or light/dark Windows cursors often blend into matching web backgrounds.

**CIE** never draws a fake cursor and never hides your real pointer (`cursor: none` is never used). Instead, it tracks a zero-latency GPU **`backdrop-filter: invert(1)`** zone directly under your real pointer across white, black, gradients, videos, iframes, and fullscreen players — keeping your real cursor visible everywhere.

## Features

- **Zero Fake Cursors** — Preserves your real Windows/OS cursor (including Proximity, CrossPlus, Crossquare, or Windows Default) at native hardware refresh rate.
- **GPU Per-Pixel Backdrop Inversion** — Pure `backdrop-filter: invert(1)` (`255 - RGB`) tracking at 144Hz–360Hz via `pointerrawupdate` / `pointermove` + `translate3d`.
- **Clean, Minimal Controls** — Shape (`Circle`, `Square`, `Rounded`), size slider (`16–128 px`), inversion strength (`25–100%`), optional soft feathered edge, per-site toggle, and global `Alt+Shift+I` shortcut.
- **English Default + Full EN/VI i18n** — Includes official WebExtension `_locales/en` and `_locales/vi` manifests plus an instant **EN / VI** popup switcher with a live invert preview sandbox.
- **Fullscreen & Iframe Aware** — Reparents cleanly into `document.fullscreenElement` (using atomic `moveBefore()` with safe fallback) and hides cleanly when leaving frames.

---

## Installation

### Chromium (Chrome, Edge, Brave, Opera, Vivaldi, Arc)
1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `CIE/dist/chromium/`.

*(To also run on local HTML files like `test-playground.html`, enable **Allow access to file URLs** on CIE's extension details card.)*

### Firefox (Firefox 109+, Zen, LibreWolf, Floorp)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `CIE/dist/firefox/manifest.json` (or `CIE/dist/CIE-firefox-v1.1.0.xpi`).

### Build & Test from Source
Requires Node.js 18+:

```powershell
node scripts/build.mjs
node scripts/test-cie.mjs
```

Open [test-playground.html](test-playground.html) in any browser to test CIE offline across pure white, pure black, 50/50 split seam, checkerboard, RGB gradient, `#808080` mid-gray, and fullscreen.

---

## Cross Series Ecosystem

[WCH](https://github.com/dotarma/WCH) · [proximity](https://github.com/dotarma/proximity) · [cross-special](https://github.com/dotarma/cross-special) · [crossplus](https://github.com/dotarma/crossplus) · [hyphencross](https://github.com/dotarma/hyphencross)

Licensed under **MIT** — [LICENSE.md](LICENSE.md) | [LICENSE.vi.md](LICENSE.vi.md).
