/**
 * CIE — Cursor Invert Everywhere
 * Ultra-low-latency content script providing true Windows-style XOR cursor inversion
 * across all webpages, iframes, Shadow DOM components, and fullscreen videos.
 */
(() => {
  'use strict';

  if (globalThis.__CIE_CONTENT_BOOTED__) return;
  globalThis.__CIE_CONTENT_BOOTED__ = true;

  const api = globalThis.browser ?? globalThis.chrome;
  const { CIE_DEFAULTS, normalizeHost, sanitizeSettings } = globalThis.__CIE_SHARED__;
  const { normalizeCssCursor, hasCustomUrlCursor, buildCursorSvg } = globalThis.__CIE_CURSORS__;

  const hostInfo = normalizeHost(location.href);
  const currentHost = hostInfo.host;

  let settings = sanitizeSettings(CIE_DEFAULTS);
  let active = false;
  let visible = false;
  let suppressedByCustomUrl = false;
  let currentRole = 'default';
  let currentHotX = 4;
  let currentHotY = 3;
  let lastX = -9999;
  let lastY = -9999;
  let lastTarget = null;
  let cursorEl = null;

  const probedCursorCache = new WeakMap();
  const patchedShadowRoots = new Set();

  function isEnabledForCurrentPage() {
    if (!settings.enabled) return false;
    if (currentHost && settings.disabledHosts.includes(currentHost)) return false;
    return true;
  }

  /**
   * Ensures <cie-cursor> stays attached directly on documentElement (or fullscreenElement),
   * using atomic moveBefore() when supported so fullscreen / top-layer UI never resets.
   */
  function ensureCursorElement() {
    const mountHost = document.fullscreenElement || document.documentElement;
    if (!mountHost) return null;

    if (!cursorEl) {
      cursorEl = document.createElement('cie-cursor');
      cursorEl.setAttribute('aria-hidden', 'true');
      cursorEl.setAttribute('data-visible', '0');
      renderCursorShape(currentRole, true);
    }

    if (cursorEl.parentNode !== mountHost) {
      if ('moveBefore' in Element.prototype && cursorEl.isConnected) {
        try {
          mountHost.moveBefore(cursorEl, null);
        } catch {
          mountHost.appendChild(cursorEl);
        }
      } else {
        mountHost.appendChild(cursorEl);
      }
    }
    return cursorEl;
  }

  function applyCanvasBackdropFix() {
    const root = document.documentElement;
    if (!root) return;
    // Only apply Canvas fallback on top-level window when both html & body are transparent
    // (e.g., plain unstyled HTML or text documents), never breaking transparent iframes.
    if (window !== window.top || !active) {
      root.classList.remove('cie-canvas-fix');
      return;
    }
    try {
      const htmlStyle = getComputedStyle(root);
      const bodyStyle = document.body ? getComputedStyle(document.body) : null;
      const isTransparent = (bg) => !bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)';
      const noBgImage = (st) => !st || st.backgroundImage === 'none';
      if (
        isTransparent(htmlStyle.backgroundColor) &&
        noBgImage(htmlStyle) &&
        (!bodyStyle || (isTransparent(bodyStyle.backgroundColor) && noBgImage(bodyStyle)))
      ) {
        root.classList.add('cie-canvas-fix');
      } else {
        root.classList.remove('cie-canvas-fix');
      }
    } catch {
      /* ignore cross-context computed style errors */
    }
  }

  function setShadowCursorHidden(root, hide) {
    if (!root || !(root instanceof ShadowRoot)) return;
    let styleEl = root.querySelector('style[data-cie-shadow="1"]');
    if (hide) {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.setAttribute('data-cie-shadow', '1');
        styleEl.textContent = ':host, *, *::before, *::after { cursor: none !important; }';
        root.appendChild(styleEl);
        patchedShadowRoots.add(root);
      }
    } else if (styleEl) {
      styleEl.remove();
      patchedShadowRoots.delete(root);
    }
  }

  function clearAllShadowStyles() {
    for (const sr of patchedShadowRoots) {
      try {
        sr.querySelector('style[data-cie-shadow="1"]')?.remove();
      } catch {
        /* shadow root GC'd or inaccessible */
      }
    }
    patchedShadowRoots.clear();
  }

  function renderCursorShape(role, force = false) {
    if (!force && role === currentRole && cursorEl) return;
    currentRole = role;
    const el = cursorEl;
    if (!el) return;

    const { markup, hotX, hotY } = buildCursorSvg(settings.style, role, settings.size);
    currentHotX = hotX;
    currentHotY = hotY;
    el.setAttribute('data-midgray', settings.midGrayHalo ? '1' : '0');
    el.setAttribute('data-role', role);

    // Replace SVG cleanly using DOMParser (avoids innerHTML sanitization warnings in Firefox AMO lint)
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const svgNode = doc.documentElement;
    if (svgNode && svgNode.nodeName.toLowerCase() === 'svg') {
      el.replaceChildren(document.importNode(svgNode, true));
    }

    if (visible && lastX > -9000) {
      positionCursor(lastX, lastY);
    }
  }

  function positionCursor(clientX, clientY) {
    lastX = clientX;
    lastY = clientY;
    if (!cursorEl) return;
    const tx = clientX - currentHotX;
    const ty = clientY - currentHotY;
    cursorEl.style.setProperty('transform', `translate3d(${tx}px, ${ty}px, 0)`, 'important');
  }

  function setVisible(show) {
    if (visible === show) return;
    visible = show;
    if (cursorEl) {
      cursorEl.setAttribute('data-visible', show ? '1' : '0');
    }
  }

  /**
   * Detects the webpage's true intended CSS cursor for `el` with zero visual flicker:
   * temporarily toggles `.cie-probe` inside a single synchronous JS frame (never painted!),
   * reads `getComputedStyle(el).cursor`, caches in WeakMap, and falls back to semantic HTML roles.
   */
  function detectElementCursor(el, bypassCache = false) {
    if (!el || el.nodeType !== 1) return { role: 'default', customUrl: false };

    // Also patch open ShadowRoot if element lives inside a Web Component (YouTube, GitHub, etc.)
    const rootNode = el.getRootNode?.();
    if (rootNode instanceof ShadowRoot && active && !suppressedByCustomUrl) {
      setShadowCursorHidden(rootNode, true);
    }

    if (!bypassCache && probedCursorCache.has(el)) {
      return probedCursorCache.get(el);
    }

    let rawCss = '';
    const html = document.documentElement;
    try {
      if (html) html.classList.add('cie-probe');
      if (rootNode instanceof ShadowRoot) {
        const s = rootNode.querySelector('style[data-cie-shadow="1"]');
        if (s) s.disabled = true;
        rawCss = getComputedStyle(el).cursor || '';
        if (s) s.disabled = false;
      } else {
        rawCss = getComputedStyle(el).cursor || '';
      }
    } catch {
      rawCss = '';
    } finally {
      if (html) html.classList.remove('cie-probe');
    }

    const customUrl = hasCustomUrlCursor(rawCss);
    let role = normalizeCssCursor(rawCss);

    // Semantic enhancement when element reports `auto` / `default`
    if (role === 'default' && (!rawCss || rawCss === 'auto')) {
      role = inferSemanticRole(el);
    }

    const result = { role, customUrl };
    probedCursorCache.set(el, result);
    return result;
  }

  function inferSemanticRole(el) {
    let cur = el;
    for (let depth = 0; depth < 6 && cur && cur.nodeType === 1; depth++) {
      const tag = cur.tagName;
      if (tag === 'TEXTAREA') return 'text';
      if (tag === 'INPUT') {
        if (cur.disabled) return 'not-allowed';
        const t = (cur.type || 'text').toLowerCase();
        if (
          t === 'button' || t === 'submit' || t === 'reset' ||
          t === 'checkbox' || t === 'radio' || t === 'range' ||
          t === 'color' || t === 'file'
        ) {
          return 'pointer';
        }
        return 'text';
      }
      if (cur.isContentEditable) return 'text';
      if (tag === 'A' && cur.hasAttribute('href')) return 'pointer';
      if (tag === 'BUTTON' || tag === 'SUMMARY' || tag === 'SELECT') {
        return cur.disabled ? 'not-allowed' : 'pointer';
      }
      const ariaRole = cur.getAttribute?.('role');
      if (ariaRole === 'button' || ariaRole === 'link' || ariaRole === 'tab' || ariaRole === 'menuitem') {
        return cur.getAttribute('aria-disabled') === 'true' ? 'not-allowed' : 'pointer';
      }
      cur = cur.parentElement;
    }
    return 'default';
  }

  function updateSuppression(customUrl) {
    const shouldSuppress = Boolean(customUrl && !settings.overrideCustomCursors);
    if (shouldSuppress === suppressedByCustomUrl) return;
    suppressedByCustomUrl = shouldSuppress;
    const html = document.documentElement;
    if (!html) return;
    if (shouldSuppress) {
      html.classList.remove('cie-active');
      clearAllShadowStyles();
      setVisible(false);
    } else if (active) {
      html.classList.add('cie-active');
      setVisible(true);
    }
  }

  function handlePointerMove(e) {
    if (!active) return;
    // Only track mouse & pen pointers (don't show inverted cursor for finger touch taps!)
    if (e.pointerType === 'touch') {
      setVisible(false);
      return;
    }

    ensureCursorElement();
    positionCursor(e.clientX, e.clientY);

    const path = typeof e.composedPath === 'function' ? e.composedPath() : null;
    const target = (path && path[0] && path[0].nodeType === 1 ? path[0] : e.target) || null;
    if (target && target !== lastTarget) {
      lastTarget = target;
      const info = detectElementCursor(target, false);
      updateSuppression(info.customUrl);
      if (!suppressedByCustomUrl) {
        if (info.role === 'none') {
          setVisible(false);
        } else {
          renderCursorShape(info.role);
          setVisible(true);
        }
      }
    } else if (!suppressedByCustomUrl && currentRole !== 'none') {
      setVisible(true);
    }
  }

  function handlePointerStateChange(e) {
    if (!active || e.pointerType === 'touch') return;
    const path = typeof e.composedPath === 'function' ? e.composedPath() : null;
    const target = (path && path[0] && path[0].nodeType === 1 ? path[0] : e.target) || null;
    if (target) {
      lastTarget = target;
      const info = detectElementCursor(target, true);
      updateSuppression(info.customUrl);
      if (!suppressedByCustomUrl && info.role !== 'none') {
        renderCursorShape(info.role);
      }
    }
  }

  function handleLeave() {
    lastTarget = null;
    setVisible(false);
  }

  function handleMouseOut(e) {
    if (!e.relatedTarget && !e.toElement) {
      handleLeave();
    }
  }

  function handleFullscreenChange() {
    if (!active) return;
    ensureCursorElement();
    if (visible && lastX > -9000) {
      positionCursor(lastX, lastY);
    }
  }

  function enableEngine() {
    if (active) {
      ensureCursorElement();
      renderCursorShape(currentRole, true);
      applyCanvasBackdropFix();
      return;
    }
    active = true;
    suppressedByCustomUrl = false;
    document.documentElement?.classList.add('cie-active');
    applyCanvasBackdropFix();
    ensureCursorElement();
    renderCursorShape(currentRole, true);

    // Prefer pointerrawupdate when supported for lowest latency on 144Hz-360Hz mice
    if ('onpointerrawupdate' in window) {
      window.addEventListener('pointerrawupdate', handlePointerMove, { passive: true, capture: true });
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true, capture: true });
    window.addEventListener('pointerdown', handlePointerStateChange, { passive: true, capture: true });
    window.addEventListener('pointerup', handlePointerStateChange, { passive: true, capture: true });
    window.addEventListener('pointerleave', handleLeave, { passive: true });
    document.addEventListener('mouseleave', handleLeave, { passive: true });
    window.addEventListener('mouseout', handleMouseOut, { passive: true });
    window.addEventListener('blur', handleLeave, { passive: true });
    document.addEventListener('fullscreenchange', handleFullscreenChange, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) handleLeave();
    });
  }

  function disableEngine() {
    if (!active) return;
    active = false;
    suppressedByCustomUrl = false;
    lastTarget = null;
    setVisible(false);
    document.documentElement?.classList.remove('cie-active', 'cie-probe', 'cie-canvas-fix');
    clearAllShadowStyles();

    if ('onpointerrawupdate' in window) {
      window.removeEventListener('pointerrawupdate', handlePointerMove, true);
    }
    window.removeEventListener('pointermove', handlePointerMove, true);
    window.removeEventListener('pointerdown', handlePointerStateChange, true);
    window.removeEventListener('pointerup', handlePointerStateChange, true);
    window.removeEventListener('pointerleave', handleLeave);
    document.removeEventListener('mouseleave', handleLeave);
    window.removeEventListener('mouseout', handleMouseOut);
    window.removeEventListener('blur', handleLeave);
    document.removeEventListener('fullscreenchange', handleFullscreenChange);

    if (cursorEl) {
      cursorEl.remove();
      cursorEl = null;
    }
  }

  function applySettings(newRaw) {
    settings = sanitizeSettings(newRaw);
    if (isEnabledForCurrentPage()) {
      enableEngine();
      renderCursorShape(currentRole, true);
    } else {
      disableEngine();
    }
  }

  // Re-evaluate canvas fix once body finishes parsing
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (active) {
        applyCanvasBackdropFix();
        ensureCursorElement();
      }
    }, { once: true });
  }

  // Load initial persisted settings from browser.storage.sync (fallback to local)
  function loadInitialSettings() {
    const store = api?.storage?.sync ?? api?.storage?.local;
    if (!store) {
      // Offline / standalone playground mode without extension APIs
      applySettings(CIE_DEFAULTS);
      return;
    }
    try {
      const maybePromise = store.get(CIE_DEFAULTS, (res) => {
        if (!api.runtime?.lastError && res) applySettings(res);
      });
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then((res) => applySettings(res)).catch(() => applySettings(CIE_DEFAULTS));
      }
    } catch {
      applySettings(CIE_DEFAULTS);
    }
  }

  // Live sync whenever settings change in popup or via Alt+Shift+I shortcut
  api?.storage?.onChanged?.addListener((changes, area) => {
    if (area !== 'sync' && area !== 'local') return;
    const merged = { ...settings };
    for (const [k, v] of Object.entries(changes)) {
      if (v && 'newValue' in v) merged[k] = v.newValue;
    }
    applySettings(merged);
  });

  api?.runtime?.onMessage?.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'CIE_APPLY_SETTINGS') {
      applySettings(msg.settings);
      sendResponse?.({ ok: true, active });
    } else if (msg.type === 'CIE_PING') {
      sendResponse?.({ ok: true, active, host: currentHost });
    }
  });

  // Expose minimal hook for local test-playground.html
  globalThis.__CIE_CONTROL__ = {
    applySettings,
    getState: () => ({ active, visible, role: currentRole, settings }),
  };

  loadInitialSettings();
})();
