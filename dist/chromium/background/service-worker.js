/**
 * CIE — Cursor Invert Everywhere
 * Background worker (works in both Chromium MV3 Service Worker & Firefox MV3 Event Page).
 */
if (typeof importScripts === 'function' && !globalThis.__CIE_SHARED__) {
  importScripts('../shared/defaults.js');
}

(() => {
  'use strict';

  const api = globalThis.browser ?? globalThis.chrome;
  const { CIE_DEFAULTS, normalizeHost, sanitizeSettings } = globalThis.__CIE_SHARED__;

  function getStore() {
    return api.storage.sync ?? api.storage.local;
  }

  function readSettings() {
    return new Promise((resolve) => {
      try {
        const res = getStore().get(CIE_DEFAULTS, (data) => {
          if (api.runtime?.lastError) resolve(sanitizeSettings(CIE_DEFAULTS));
          else resolve(sanitizeSettings(data));
        });
        if (res && typeof res.then === 'function') {
          res.then((data) => resolve(sanitizeSettings(data))).catch(() => resolve(sanitizeSettings(CIE_DEFAULTS)));
        }
      } catch {
        resolve(sanitizeSettings(CIE_DEFAULTS));
      }
    });
  }

  function saveSettings(next) {
    const clean = sanitizeSettings(next);
    return new Promise((resolve) => {
      try {
        const res = getStore().set(clean, () => resolve(clean));
        if (res && typeof res.then === 'function') {
          res.then(() => resolve(clean)).catch(() => resolve(clean));
        }
      } catch {
        resolve(clean);
      }
    });
  }

  async function updateBadgeForTab(tabId, url, settings) {
    if (!api.action?.setBadgeText) return;
    const cfg = settings || (await readSettings());
    let text = '';
    let color = '#111827';

    if (!cfg.enabled) {
      text = 'OFF';
      color = '#6b7280';
    } else if (url) {
      const { host, restricted } = normalizeHost(url);
      if (restricted) {
        text = '';
      } else if (host && cfg.disabledHosts.includes(host)) {
        text = 'OFF';
        color = '#d97706';
      } else {
        text = 'XOR';
        color = '#1769e0';
      }
    }

    try {
      await api.action.setBadgeText({ tabId, text });
      if (text) {
        await api.action.setBadgeBackgroundColor({ tabId, color });
        if (api.action.setBadgeTextColor) {
          await api.action.setBadgeTextColor({ tabId, color: '#ffffff' });
        }
      }
    } catch {
      /* tab may have closed mid-update */
    }
  }

  async function refreshActiveTabBadge(settings) {
    try {
      const tabs = await api.tabs.query({ active: true, currentWindow: true });
      if (tabs?.[0]?.id != null) {
        await updateBadgeForTab(tabs[0].id, tabs[0].url, settings);
      }
    } catch {
      /* ignore */
    }
  }

  api.runtime.onInstalled.addListener(async () => {
    const current = await readSettings();
    await saveSettings(current);
    await refreshActiveTabBadge(current);
  });

  api.commands?.onCommand?.addListener(async (command) => {
    if (command !== 'toggle-cie') return;
    const current = await readSettings();
    const updated = await saveSettings({ ...current, enabled: !current.enabled });
    await refreshActiveTabBadge(updated);
  });

  api.storage.onChanged.addListener(async (_changes, area) => {
    if (area !== 'sync' && area !== 'local') return;
    const cfg = await readSettings();
    await refreshActiveTabBadge(cfg);
  });

  api.tabs?.onActivated?.addListener(async ({ tabId }) => {
    try {
      const tab = await api.tabs.get(tabId);
      await updateBadgeForTab(tabId, tab?.url);
    } catch {
      /* ignore */
    }
  });

  api.tabs?.onUpdated?.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.url || changeInfo.status === 'complete') {
      await updateBadgeForTab(tabId, changeInfo.url || tab?.url);
    }
  });
})();
