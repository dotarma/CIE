/**
 * CIE — Cursor Invert Everywhere
 * Popup controller for pure backdrop-filter inversion lens (zero fake cursors, English default + VI toggle).
 */
(() => {
  'use strict';

  const api = globalThis.browser ?? globalThis.chrome;
  const { CIE_DEFAULTS, CIE_SHAPES, CIE_I18N, getShapeRadius, normalizeHost, sanitizeSettings } = globalThis.__CIE_SHARED__;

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
    previewLens: document.getElementById('previewLens'),
    lblShape: document.getElementById('lblShape'),
    txtShapeActive: document.getElementById('txtShapeActive'),
    shapeGrid: document.getElementById('shapeGrid'),
    lblSize: document.getElementById('lblSize'),
    txtSizeVal: document.getElementById('txtSizeVal'),
    rngSize: document.getElementById('rngSize'),
    lblStrength: document.getElementById('lblStrength'),
    txtStrengthVal: document.getElementById('txtStrengthVal'),
    rngStrength: document.getElementById('rngStrength'),
    chkSoftEdge: document.getElementById('chkSoftEdge'),
    lblSoftEdge: document.getElementById('lblSoftEdge'),
    lblSoftEdgeHint: document.getElementById('lblSoftEdgeHint'),
    btnReset: document.getElementById('btnReset'),
  };

  let state = sanitizeSettings(CIE_DEFAULTS);
  let tabHost = { host: '', restricted: true, isFile: false };
  let activeTabId = null;
  let previewSize = 38;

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
        /* restricted page */
      }
    }
    render();
  }

  function buildShapeGrid() {
    els.shapeGrid.replaceChildren();
    const isVi = state.lang === 'vi';
    for (const sh of CIE_SHAPES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shape-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', state.shape === sh.id ? 'true' : 'false');

      const glyph = document.createElement('span');
      glyph.className = 'shape-glyph';
      glyph.style.borderRadius = sh.radius;

      const label = document.createElement('span');
      label.textContent = isVi ? sh.nameVi : sh.nameEn;

      btn.append(glyph, label);
      btn.addEventListener('click', () => persistSettings({ ...state, shape: sh.id }));
      els.shapeGrid.appendChild(btn);
    }
  }

  function renderPreviewLens(center = false) {
    previewSize = Math.min(62, Math.max(18, Math.round(state.size * 0.85)));
    const inv = (state.strength / 100).toFixed(2);
    els.previewLens.style.width = `${previewSize}px`;
    els.previewLens.style.height = `${previewSize}px`;
    els.previewLens.style.borderRadius = getShapeRadius(state.shape);
    els.previewLens.style.webkitBackdropFilter = `invert(${inv})`;
    els.previewLens.style.backdropFilter = `invert(${inv})`;
    els.previewLens.setAttribute('data-soft', state.softEdge ? '1' : '0');
    if (center) {
      const rect = els.previewStage.getBoundingClientRect();
      const cx = (rect.width || 308) * 0.25;
      const cy = (rect.height || 80) * 0.5;
      els.previewLens.style.transform = `translate3d(${cx - previewSize / 2}px, ${cy - previewSize / 2}px, 0)`;
    }
  }

  function syncRangeFallbackProgress() {
    if (!CSS.supports('accent-color', 'auto')) {
      const pctSize = ((state.size - 16) / (128 - 16)) * 100;
      const pctStr = ((state.strength - 25) / (100 - 25)) * 100;
      els.rngSize.style.setProperty('--progress', `${pctSize}%`);
      els.rngStrength.style.setProperty('--progress', `${pctStr}%`);
    }
  }

  function render() {
    const t = CIE_I18N[state.lang] || CIE_I18N.en;
    document.documentElement.lang = state.lang;
    els.btnLang.textContent = state.lang.toUpperCase();
    els.subtitle.textContent = t.subtitle;
    els.lblGlobal.textContent = t.globalEnable;
    els.lblGlobalHint.textContent = t.globalHint;
    els.lblSite.textContent = t.thisSite;
    els.lblPreview.textContent = t.previewTitle;
    els.lblPreviewHint.textContent = t.previewHint;
    els.lblShape.textContent = t.shapeTitle;
    els.lblSize.textContent = t.sizeTitle;
    els.lblStrength.textContent = t.strengthTitle;
    els.lblSoftEdge.textContent = t.softEdgeLabel;
    els.lblSoftEdgeHint.textContent = t.softEdgeHint;
    els.btnReset.textContent = t.resetBtn;

    els.chkGlobal.checked = state.enabled;
    els.chkSoftEdge.checked = state.softEdge;
    els.rngSize.value = String(state.size);
    els.txtSizeVal.textContent = `${state.size} px`;
    els.rngStrength.value = String(state.strength);
    els.txtStrengthVal.textContent = `${state.strength}%`;
    syncRangeFallbackProgress();

    const shapeObj = CIE_SHAPES.find((s) => s.id === state.shape) || CIE_SHAPES[0];
    els.txtShapeActive.textContent = state.lang === 'vi' ? shapeObj.nameVi : shapeObj.nameEn;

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

    buildShapeGrid();
    renderPreviewLens(false);
  }

  els.btnLang.addEventListener('click', () => {
    persistSettings({ ...state, lang: state.lang === 'en' ? 'vi' : 'en' });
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

  els.rngStrength.addEventListener('input', () => {
    persistSettings({ ...state, strength: Number(els.rngStrength.value) });
  });

  for (const chip of document.querySelectorAll('.chip[data-size]')) {
    chip.addEventListener('click', () => {
      persistSettings({ ...state, size: Number(chip.dataset.size) });
    });
  }

  els.chkSoftEdge.addEventListener('change', () => {
    persistSettings({ ...state, softEdge: els.chkSoftEdge.checked });
  });

  els.btnReset.addEventListener('click', () => {
    persistSettings({ ...CIE_DEFAULTS, lang: state.lang });
  });

  els.previewStage.addEventListener('pointermove', (e) => {
    const rect = els.previewStage.getBoundingClientRect();
    const x = e.clientX - rect.left - previewSize / 2;
    const y = e.clientY - rect.top - previewSize / 2;
    els.previewLens.style.transform = `translate3d(${x}px, ${y}px, 0)`;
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
    renderPreviewLens(true);
  }

  init();
})();
