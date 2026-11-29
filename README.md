<p align="right">
  <b>English</b> | <a href="README.vi.md">Tiếng Việt</a>
</p>

<p align="center">
  <img src="src/icons/icon-128.png" alt="CIE — Cursor Invert Everywhere Icon" width="96"/>
</p>

<h1 align="center">CIE — Cursor Invert Everywhere</h1>

<p align="center">
  Cross-browser <b>Chromium &amp; Firefox</b> Manifest V3 extension bringing true <b>Windows-style per-pixel XOR cursor inversion</b> to every webpage — so your inverted cursor never blends into dark, light, or colorful web backgrounds.
</p>

---

## Why CIE?

Windows' native 1bpp hardware XOR cursor inversion (`~ScreenColor`) works across desktop apps, but GPU-composited browsers often override or flatten cursors over web content, causing cursors to disappear against matching backgrounds.

**CIE** renders a zero-latency, pure `#FFFFFF` vector cursor overlay mounted directly on the root document with CSS `mix-blend-mode: difference` (`|backdrop - 255| = 255 - backdrop`), reproducing authentic Windows XOR pixel inversion across white, black, gradients, videos, Shadow DOM components, iframes, and fullscreen players.

## Features

- **True Per-Pixel XOR Inversion** — Half black on white, half white on black simultaneously across any edge.
- **144Hz–240Hz+ Low Latency** — Uses `pointerrawupdate` / `pointermove` + GPU `translate3d` transforms.
- **Automatic Web Cursor Role Detection** — Zero-flicker synchronous CSS probe + Shadow DOM support (`default`, `pointer`, `text`, `crosshair`, `move`, `grab`, all `resize` axes, `not-allowed`, `help`, `zoom`, animated `wait`/`progress`).
- **6 Built-in Cursor Styles** — `Windows Invert`, `Proximity Cross`, `Proximity Dot (·)`, `Proximity Square (▪)`, `CrossPlus`, and `Crossquare`.
- **Customizable & Safe** — Size slider (`16–96 px`), optional **Mid-Gray (`#808080`) Contrast Halo**, per-site toggle, `Alt+Shift+I` global hotkey, optional custom `url()` cursor preservation for web games/Figma, and bilingual **EN / VI** popup with a live XOR preview box.
- **Fullscreen & Iframe Aware** — Reparents cleanly into `document.fullscreenElement` (using atomic `moveBefore()` with safe fallback) and clears ghost cursors when crossing frames.

---

## Installation

### Chromium (Chrome, Edge, Brave, Opera, Vivaldi, Arc)
1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `CIE/dist/chromium/`.

*(To also invert local HTML files like `test-playground.html`, enable **Allow access to file URLs** on the CIE extension details card.)*

### Firefox (Firefox 109+, Zen, LibreWolf, Floorp)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…** and select `CIE/dist/firefox/manifest.json` (or `CIE/dist/CIE-firefox-v1.0.0.xpi`).

### Build & Test from Source
Requires Node.js 18+ (and Python + Pillow only if regenerating PNG icons):

```powershell
node scripts/build.mjs
node scripts/test-cie.mjs
```

Open [test-playground.html](test-playground.html) in any browser to test CIE offline across pure white, pure black, 50/50 split seam, checkerboard, RGB gradient, `#808080` mid-gray, Shadow DOM, and fullscreen.

---

## Cross Series Ecosystem

[WCH](https://github.com/dotarma/WCH) · [proximity](https://github.com/dotarma/proximity) · [cross-special](https://github.com/dotarma/cross-special) · [crossplus](https://github.com/dotarma/crossplus) · [hyphencross](https://github.com/dotarma/hyphencross)

Licensed under **MIT** — [LICENSE.md](LICENSE.md) | [LICENSE.vi.md](LICENSE.vi.md).
