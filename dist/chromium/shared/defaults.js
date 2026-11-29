/**
 * CIE — Cursor Invert Everywhere
 * Pure cursor-following backdrop inversion lens (zero fake cursors — keeps your real OS cursor 100% intact).
 */
(() => {
  'use strict';

  const CIE_DEFAULTS = Object.freeze({
    enabled: true,
    shape: 'circle',
    size: 40,
    strength: 100,
    softEdge: false,
    disabledHosts: [],
    lang: 'en',
  });

  const CIE_SHAPES = Object.freeze([
    { id: 'circle', radius: '50%', nameEn: 'Circle', nameVi: 'Tròn' },
    { id: 'square', radius: '0px', nameEn: 'Square', nameVi: 'Vuông' },
    { id: 'rounded', radius: '22%', nameEn: 'Rounded', nameVi: 'Bo góc' },
  ]);

  const CIE_I18N = Object.freeze({
    en: {
      subtitle: 'Inverts webpage colors beneath your real OS cursor everywhere',
      globalEnable: 'Invert Everywhere',
      globalHint: 'Keeps your real Windows cursor · Alt+Shift+I',
      thisSite: 'Active on this site',
      siteRestricted: 'Browser internal page (restricted)',
      siteLocal: 'Local file',
      previewTitle: 'Live Invert Preview',
      previewHint: 'Move your real cursor across light, dark & color zones',
      shapeTitle: 'Invert Zone Shape',
      sizeTitle: 'Invert Zone Size',
      strengthTitle: 'Inversion Strength',
      softEdgeLabel: 'Soft Feathered Edge',
      softEdgeHint: 'Blends the inversion border smoothly instead of a crisp hard edge',
      resetBtn: 'Reset Defaults',
      statusOn: 'Active',
      statusOff: 'Paused',
      statusSiteOff: 'Off on site',
    },
    vi: {
      subtitle: 'Đảo màu nền trang web ngay dưới con trỏ Windows thật mọi nơi',
      globalEnable: 'Đảo màu mọi nơi',
      globalHint: 'Giữ nguyên 100% con trỏ Windows thật · Alt+Shift+I',
      thisSite: 'Bật trên trang này',
      siteRestricted: 'Trang nội bộ trình duyệt (bị khóa)',
      siteLocal: 'Tệp cục bộ',
      previewTitle: 'Xem thử đảo màu trực tiếp',
      previewHint: 'Rê con trỏ thật của bạn qua vùng trắng, đen & dải màu',
      shapeTitle: 'Hình dạng vùng đảo màu',
      sizeTitle: 'Kích thước vùng đảo màu',
      strengthTitle: 'Cường độ đảo màu',
      softEdgeLabel: 'Làm mềm viền vùng đảo màu',
      softEdgeHint: 'Tán nhẹ mép vùng đảo màu thay vì cắt sắc cạnh',
      resetBtn: 'Khôi phục mặc định',
      statusOn: 'Đang bật',
      statusOff: 'Đã tắt',
      statusSiteOff: 'Tắt ở trang này',
    },
  });

  function getShapeRadius(shapeId) {
    const found = CIE_SHAPES.find((s) => s.id === shapeId);
    return found ? found.radius : '50%';
  }

  function normalizeHost(urlStr) {
    if (!urlStr || typeof urlStr !== 'string') return { host: '', restricted: true, isFile: false };
    try {
      const u = new URL(urlStr);
      if (u.protocol === 'file:') {
        return { host: 'local-file', restricted: false, isFile: true };
      }
      if (u.protocol !== 'http:' && u.protocol !== 'https:') {
        return { host: '', restricted: true, isFile: false };
      }
      const h = u.hostname.toLowerCase();
      if (
        h === 'chromewebstore.google.com' ||
        h === 'chrome.google.com' ||
        h === 'addons.mozilla.org' ||
        h === 'microsoftedge.microsoft.com'
      ) {
        return { host: h, restricted: true, isFile: false };
      }
      return { host: h, restricted: false, isFile: false };
    } catch {
      return { host: '', restricted: true, isFile: false };
    }
  }

  function sanitizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const validShapes = new Set(CIE_SHAPES.map((s) => s.id));
    const sizeNum = Number(src.size);
    const size = Number.isFinite(sizeNum) ? Math.min(128, Math.max(16, Math.round(sizeNum))) : CIE_DEFAULTS.size;
    const strNum = Number(src.strength);
    const strength = Number.isFinite(strNum) ? Math.min(100, Math.max(25, Math.round(strNum))) : CIE_DEFAULTS.strength;
    const disabledHosts = Array.isArray(src.disabledHosts)
      ? Array.from(new Set(src.disabledHosts.filter((x) => typeof x === 'string' && x.trim().length > 0).map((x) => x.toLowerCase())))
      : [];
    return {
      enabled: typeof src.enabled === 'boolean' ? src.enabled : CIE_DEFAULTS.enabled,
      shape: validShapes.has(src.shape) ? src.shape : CIE_DEFAULTS.shape,
      size,
      strength,
      softEdge: typeof src.softEdge === 'boolean' ? src.softEdge : CIE_DEFAULTS.softEdge,
      disabledHosts,
      lang: src.lang === 'en' || src.lang === 'vi' ? src.lang : CIE_DEFAULTS.lang,
    };
  }

  const exported = { CIE_DEFAULTS, CIE_SHAPES, CIE_I18N, getShapeRadius, normalizeHost, sanitizeSettings };
  globalThis.__CIE_SHARED__ = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
