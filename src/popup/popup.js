/**
 * CIE — Cursor Invert Everywhere
 * Popup controller with live XOR preview stage, per-site toggles, and EN/VI i18n.
 */
(() => {
  'use strict';

  const api = globalThis.browser ?? globalThis.chrome;
  const { CIE_DEFAULTS, CIE_STYLES, CIE_I18N, normalizeHost, sanitizeSettings } = globalThis.__CIE_SHARED__;
  const { buildCursorSvg } = globalThis.__CIE_CURSORS__;

  // Progressive fallback for HTML <input type="checkbox" switch> when unsupported (Chromium / Firefox)
  if (!('switch' in HTMLInputElement.prototype)) {
    document.documentElement.classList.add('cie-switch-fallback');
    for (const el of document.querySelectorAll('input[type="checkbox"][switch]')) {
      el.setAttribute('role', 'switch');
    }
  }

  const els = {
    statusBadge: document.getElementById('statusBadge'),
    subtitle: document.getElementById('subtitle'),
    btnLang: document.getElementById('btnLang'),
    chkGlobal: document.getElementById('chkGlobal'),
    lblGlobal: document.getElementById('lblGlobal'),
    lblGlobalHint: document.getElementById('lblGlobalHint'),
    rowSite: document.getElementById('rowSite'),
    chkSite: document.getElementById('chkSite'),
    lblSite: document.getElementById('lblSite'),
    txtSiteHost: document.getElementById('txtSiteHost'),
    lblPreview: document.getElementById('lblPreview'),
    lblPreviewHint: document.getElementById('lblPreviewHint'),
    previewStage: document.getElementById('previewStage'),
    previewCursor: document.getElementById('previewCursor'),
    lblStyle: document.getElementById('lblStyle'),
    txtStyleActive: document.getElementById('txtStyleActive'),
    styleGrid: document.getElementById('styleGrid'),
    lblSize: document.getElementById('lblSize'),
    txtSizeVal: document.getElementById('txtSizeVal'),
    rngSize: document.getElementById('rngSize'),
    chkMidGray: document.getElementById('chkMidGray'),
    lblMidGray: document.getElementById('lblMidGray'),
    lblMidGrayHint: document.getElementById('lblMidGrayHint'),
    chkOverride: document.getElementById('chkOverride'),
    lblOverride: document.getElementById('lblOverride'),
    lblOverrideHint: document.getElementById('lblOverrideHint'),
    btnReset: document.getElementById('btnReset'),
  };

  let state = sanitizeSettings(CIE_DEFAULTS);
  let tabHost = { host: '', restricted: true, isFile: false };
  let activeTabId = null;
  let previewHotX = 4;
  let previewHotY = 3;

  function getStore() {
    return api?.storage?.sync ?? api?.storage?.local;
  }

  function loadSettings() {
    return new Promise((resolve) => {
      const store = getStore();
      if (!store) return resolve(sanitizeSettings(CIE_DEFAULTS));
      try {
        const p = store.get(CIE_DEFAULTS, (res) => {
          if (api.runtime?.lastError) resolve(sanitizeSettings(CIE_DEFAULTS));
          else resolve(sanitizeSettings(res));
        });
        if (p && typeof p.then === 'function') {
          p.then((res) => resolve(sanitizeSettings(res))).catch(() => resolve(sanitizeSettings(CIE_DEFAULTS)));
        }
      } catch {
        resolve(sanitizeSettings(CIE_DEFAULTS));
      }
    });
  }

  function persistSettings(next) {
    state = sanitizeSettings(next);
    const store = getStore();
    if (store) {
      try {
        store.set(state);
      } catch {
        /* ignore */
      }
    }
    if (activeTabId != null && api?.tabs?.sendMessage) {
      try {
        const res = api.tabs.sendMessage(activeTabId, { type: 'CIE_APPLY_SETTINGS', settings: state });
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {
        /* tab may not have content script (e.g. chrome://) */
      }
    }
    render();
  }

  function parseSvgElement(markup) {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    return document.importNode(doc.documentElement, true);
  }

  function buildStyleGrid() {
    els.styleGrid.replaceChildren();
    const isVi = state.lang === 'vi';
    for (const s of CIE_STYLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'style-card';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', state.style === s.id ? 'true' : 'false');
      btn.title = isVi ? s.descVi : s.descEn;

      const swatch = document.createElement('span');
      swatch.className = 'style-swatch';
      const { markup } = buildCursorSvg(s.id, 'default', 20);
      swatch.appendChild(parseSvgElement(markup));

      const meta = document.createElement('span');
      meta.className = 'style-meta';
      const name = document.createElement('span');
      name.className = 'style-name';
      name.textContent = isVi ? s.nameVi : s.nameEn;
      const tag = document.createElement('span');
      tag.className = 'style-tag';
      tag.textContent = s.tag;

      meta.append(name, tag);
      btn.append(swatch, meta);
      btn.addEventListener('click', () => persistSettings({ ...state, style: s.id }));
      els.styleGrid.appendChild(btn);
    }
  }

  function renderPreviewCursor(center = false) {
    const previewSz = Math.min(48, Math.max(20, Math.round(state.size * 0.9)));
    const { markup, hotX, hotY } = buildCursorSvg(state.style, 'default', previewSz);
    previewHotX = hotX;
    previewHotY = hotY;
    els.previewCursor.setAttribute('data-midgray', state.midGrayHalo ? '1' : '0');
    els.previewCursor.replaceChildren(parseSvgElement(markup));
    if (center) {
      const rect = els.previewStage.getBoundingClientRect();
      const cx = (rect.width || 308) * 0.25;
      const cy = (rect.height || 76) * 0.45;
      els.previewCursor.style.transform = `translate3d(${cx - previewHotX}px, ${cy - previewHotY}px, 0)`;
    }
  }

  function syncRangeFallbackProgress() {
    if (!CSS.supports('accent-color', 'auto')) {
      const pct = ((state.size - 16) / (96 - 16)) * 100;
      els.rngSize.style.setProperty('--progress', `${pct}%`);
    }
  }

  function render() {
    const t = CIE_I18N[state.lang] || CIE_I18N.vi;
    document.documentElement.lang = state.lang;
    els.btnLang.textContent = state.lang.toUpperCase();
    els.subtitle.textContent = t.subtitle;
    els.lblGlobal.textContent = t.globalEnable;
    els.lblGlobalHint.textContent = t.globalHint;
    els.lblSite.textContent = t.thisSite;
    els.lblPreview.textContent = t.previewTitle;
    els.lblPreviewHint.textContent = t.previewHint;
    els.lblStyle.textContent = t.styleTitle;
    els.lblSize.textContent = t.sizeTitle;
    els.lblMidGray.textContent = t.midGrayLabel;
    els.lblMidGrayHint.textContent = t.midGrayHint;
    els.lblOverride.textContent = t.overrideLabel;
    els.lblOverrideHint.textContent = t.overrideHint;
    els.btnReset.textContent = t.resetBtn;

    els.chkGlobal.checked = state.enabled;
    els.chkMidGray.checked = state.midGrayHalo;
    els.chkOverride.checked = state.overrideCustomCursors;
    els.rngSize.value = String(state.size);
    els.txtSizeVal.textContent = `${state.size} px`;
    syncRangeFallbackProgress();

    const styleObj = CIE_STYLES.find((s) => s.id === state.style) || CIE_STYLES[0];
    els.txtStyleActive.textContent = state.lang === 'vi' ? styleObj.nameVi : styleObj.nameEn;

    for (const chip of document.querySelectorAll('.chip[data-size]')) {
      chip.classList.toggle('active', Number(chip.dataset.size) === state.size);
    }

    const siteDisabled = Boolean(tabHost.host && state.disabledHosts.includes(tabHost.host));
    if (tabHost.restricted) {
      els.txtSiteHost.textContent = t.siteRestricted;
      els.chkSite.checked = false;
      els.chkSite.disabled = true;
      els.rowSite.classList.add('disabled');
    } else {
      els.txtSiteHost.textContent = tabHost.isFile ? t.siteLocal : tabHost.host;
      els.chkSite.disabled = !state.enabled;
      els.chkSite.checked = state.enabled && !siteDisabled;
      els.rowSite.classList.toggle('disabled', !state.enabled);
    }

    if (!state.enabled) {
      els.statusBadge.textContent = t.statusOff;
      els.statusBadge.dataset.state = 'off';
    } else if (!tabHost.restricted && siteDisabled) {
      els.statusBadge.textContent = t.statusSiteOff;
      els.statusBadge.dataset.state = 'off';
    } else {
      els.statusBadge.textContent = t.statusOn;
      els.statusBadge.dataset.state = 'on';
    }

    buildStyleGrid();
    renderPreviewCursor(false);
  }

  // Event listeners
  els.btnLang.addEventListener('click', () => {
    persistSettings({ ...state, lang: state.lang === 'vi' ? 'en' : 'vi' });
  });

  els.chkGlobal.addEventListener('change', () => {
    persistSettings({ ...state, enabled: els.chkGlobal.checked });
  });

  els.chkSite.addEventListener('change', () => {
    if (tabHost.restricted || !tabHost.host) return;
    const set = new Set(state.disabledHosts);
    if (els.chkSite.checked) set.delete(tabHost.host);
    else set.add(tabHost.host);
    persistSettings({ ...state, disabledHosts: Array.from(set) });
  });

  els.rngSize.addEventListener('input', () => {
    persistSettings({ ...state, size: Number(els.rngSize.value) });
  });

  for (const chip of document.querySelectorAll('.chip[data-size]')) {
    chip.addEventListener('click', () => {
      persistSettings({ ...state, size: Number(chip.dataset.size) });
    });
  }

  els.chkMidGray.addEventListener('change', () => {
    persistSettings({ ...state, midGrayHalo: els.chkMidGray.checked });
  });

  els.chkOverride.addEventListener('change', () => {
    persistSettings({ ...state, overrideCustomCursors: els.chkOverride.checked });
  });

  els.btnReset.addEventListener('click', () => {
    persistSettings({ ...CIE_DEFAULTS, lang: state.lang });
  });

  // Live preview cursor tracking inside popup stage
  els.previewStage.addEventListener('pointermove', (e) => {
    const rect = els.previewStage.getBoundingClientRect();
    const x = e.clientX - rect.left - previewHotX;
    const y = e.clientY - rect.top - previewHotY;
    els.previewCursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  });

  async function init() {
    state = await loadSettings();
    try {
      if (api?.tabs?.query) {
        const tabs = await api.tabs.query({ active: true, currentWindow: true });
        const tab = tabs?.[0];
        if (tab) {
          activeTabId = tab.id;
          tabHost = normalizeHost(tab.url || '');
        }
      }
    } catch {
      tabHost = { host: '', restricted: true, isFile: false };
    }
    render();
    renderPreviewCursor(true);
  }

  init();
})();
