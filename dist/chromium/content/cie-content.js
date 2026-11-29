/**
 * CIE — Cursor Invert Everywhere
 * Zero-fake-cursor engine: keeps your real Windows OS cursor 100% intact and tracks a GPU-composited
 * `backdrop-filter: invert()` lens directly underneath the pointer across every webpage, iframe & fullscreen element.
 */
(() => {
  'use strict';

  if (globalThis.__CIE_CONTENT_BOOTED__) return;
  globalThis.__CIE_CONTENT_BOOTED__ = true;

  const api = globalThis.browser ?? globalThis.chrome;
  const { CIE_DEFAULTS, getShapeRadius, normalizeHost, sanitizeSettings } = globalThis.__CIE_SHARED__;

  const hostInfo = normalizeHost(location.href);
  const currentHost = hostInfo.host;

  let settings = sanitizeSettings(CIE_DEFAULTS);
  let active = false;
  let visible = false;
  let lastX = -9999;
  let lastY = -9999;
  let lensEl = null;

  function isEnabledForCurrentPage() {
    if (!settings.enabled) return false;
    if (currentHost && settings.disabledHosts.includes(currentHost)) return false;
    return true;
  }

  /**
   * Ensures <cie-lens> stays mounted directly on documentElement (or fullscreenElement),
   * using atomic moveBefore() when available so fullscreen/top-layer UI never resets.
   */
  function ensureLensElement() {
    const mountHost = document.fullscreenElement || document.documentElement;
    if (!mountHost) return null;

    if (!lensEl) {
      lensEl = document.createElement('cie-lens');
      lensEl.setAttribute('aria-hidden', 'true');
      lensEl.setAttribute('data-visible', '0');
      syncLensAppearance();
    }

    if (lensEl.parentNode !== mountHost) {
      if ('moveBefore' in Element.prototype && lensEl.isConnected) {
        try {
          mountHost.moveBefore(lensEl, null);
        } catch {
          mountHost.appendChild(lensEl);
        }
      } else {
        mountHost.appendChild(lensEl);
      }
    }
    return lensEl;
  }

  function syncLensAppearance() {
    if (!lensEl) return;
    const radius = getShapeRadius(settings.shape);
    const invertVal = (settings.strength / 100).toFixed(2);
    lensEl.style.setProperty('--cie-size', `${settings.size}px`);
    lensEl.style.setProperty('--cie-radius', radius);
    lensEl.style.setProperty('--cie-invert', invertVal);
    lensEl.setAttribute('data-soft', settings.softEdge ? '1' : '0');
    if (visible && lastX > -9000) {
      positionLens(lastX, lastY);
    }
  }

  function applyCanvasBackdropFix() {
    const root = document.documentElement;
    if (!root) return;
    // Guarantee an opaque root canvas on plain unstyled documents so backdrop-filter: invert() always works,
    // without touching transparent iframes.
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
      /* ignore cross-context style read errors */
    }
  }

  function positionLens(clientX, clientY) {
    lastX = clientX;
    lastY = clientY;
    if (!lensEl) return;
    const half = settings.size / 2;
    lensEl.style.setProperty('transform', `translate3d(${clientX - half}px, ${clientY - half}px, 0)`, 'important');
  }

  function setVisible(show) {
    if (visible === show) return;
    visible = show;
    if (lensEl) {
      lensEl.setAttribute('data-visible', show ? '1' : '0');
    }
  }

  function handlePointerMove(e) {
    if (!active) return;
    if (e.pointerType === 'touch') {
      setVisible(false);
      return;
    }
    ensureLensElement();
    positionLens(e.clientX, e.clientY);
    setVisible(true);
  }

  function handleLeave() {
    setVisible(false);
  }

  function handleMouseOut(e) {
    if (!e.relatedTarget && !e.toElement) {
      handleLeave();
    }
  }

  function handleFullscreenChange() {
    if (!active) return;
    ensureLensElement();
    if (visible && lastX > -9000) {
      positionLens(lastX, lastY);
    }
  }

  function handleVisibilityChange() {
    if (document.hidden) handleLeave();
  }

  function enableEngine() {
    if (active) {
      ensureLensElement();
      syncLensAppearance();
      applyCanvasBackdropFix();
      return;
    }
    active = true;
    applyCanvasBackdropFix();
    ensureLensElement();
    syncLensAppearance();

    if ('onpointerrawupdate' in window) {
      window.addEventListener('pointerrawupdate', handlePointerMove, { passive: true, capture: true });
    }
    window.addEventListener('pointermove', handlePointerMove, { passive: true, capture: true });
    window.addEventListener('pointerleave', handleLeave, { passive: true });
    document.addEventListener('mouseleave', handleLeave, { passive: true });
    window.addEventListener('mouseout', handleMouseOut, { passive: true });
    window.addEventListener('blur', handleLeave, { passive: true });
    document.addEventListener('fullscreenchange', handleFullscreenChange, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange, { passive: true });
  }

  function disableEngine() {
    if (!active) return;
    active = false;
    setVisible(false);
    document.documentElement?.classList.remove('cie-canvas-fix');

    if ('onpointerrawupdate' in window) {
      window.removeEventListener('pointerrawupdate', handlePointerMove, true);
    }
    window.removeEventListener('pointermove', handlePointerMove, true);
    window.removeEventListener('pointerleave', handleLeave);
    document.removeEventListener('mouseleave', handleLeave);
    window.removeEventListener('mouseout', handleMouseOut);
    window.removeEventListener('blur', handleLeave);
    document.removeEventListener('fullscreenchange', handleFullscreenChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);

    if (lensEl) {
      lensEl.remove();
      lensEl = null;
    }
  }

  function applySettings(newRaw) {
    settings = sanitizeSettings(newRaw);
    if (isEnabledForCurrentPage()) {
      enableEngine();
      syncLensAppearance();
    } else {
      disableEngine();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (active) {
        applyCanvasBackdropFix();
        ensureLensElement();
      }
    }, { once: true });
  }

  function loadInitialSettings() {
    const store = api?.storage?.sync ?? api?.storage?.local;
    if (!store) {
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

  globalThis.__CIE_CONTROL__ = {
    applySettings,
    getState: () => ({ active, visible, settings }),
  };

  loadInitialSettings();
})();
