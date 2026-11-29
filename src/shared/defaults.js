/**
 * CIE — Cursor Invert Everywhere
 * Shared configuration defaults, cursor catalog, and EN/VI localization.
 */
(() => {
  'use strict';

  const CIE_DEFAULTS = Object.freeze({
    enabled: true,
    style: 'windows-invert',
    size: 32,
    midGrayHalo: false,
    overrideCustomCursors: true,
    disabledHosts: [],
    lang: 'vi',
  });

  const CIE_STYLES = Object.freeze([
    {
      id: 'windows-invert',
      nameEn: 'Windows Invert',
      nameVi: 'Windows Đảo Màu',
      tag: 'Arrow · XOR',
      descEn: 'Authentic Windows Inverted arrow, hand & I-beam',
      descVi: 'Mũi tên, bàn tay & I-beam đảo màu chuẩn Windows',
    },
    {
      id: 'proximity-cross',
      nameEn: 'Proximity Cross',
      nameVi: 'Proximity Cross',
      tag: 'Cross + Dot',
      descEn: 'Tapered 4-arm magnetic cross with floating dot',
      descVi: 'Chữ thập 4 cánh vát từ trường + chấm tâm nổi',
    },
    {
      id: 'proximity-dot',
      nameEn: 'Proximity Dot',
      nameVi: 'Proximity Dot (·)',
      tag: 'Dynamic Dot',
      descEn: 'Pure singular dot that morphs into halo & I-beam',
      descVi: 'Chấm tròn đơn thuần biến hình theo ngữ cảnh',
    },
    {
      id: 'proximity-dot-square',
      nameEn: 'Proximity Square',
      nameVi: 'Proximity Square (▪)',
      tag: '100% Square',
      descEn: 'Orthogonal sharp square dot with zero curves',
      descVi: 'Chấm vuông góc cạnh 100%, không bo tròn',
    },
    {
      id: 'crossplus',
      nameEn: 'CrossPlus',
      nameVi: 'CrossPlus',
      tag: 'Precision +',
      descEn: 'Bold architectural crosshair with center gap',
      descVi: 'Tâm chữ thập sắc nét hở tâm chính giữa',
    },
    {
      id: 'crossquare',
      nameEn: 'Crossquare',
      nameVi: 'Crossquare',
      tag: 'Square Cross',
      descEn: 'Square-framed precision crosshair',
      descVi: 'Chữ thập kết hợp khung vuông góc cạnh',
    },
  ]);

  const CIE_I18N = Object.freeze({
    en: {
      subtitle: 'True Windows XOR Cursor Inversion on Every Webpage',
      globalEnable: 'Invert Everywhere',
      globalHint: 'Shortcut: Alt+Shift+I',
      thisSite: 'Active on this site',
      siteRestricted: 'Browser internal page (restricted)',
      siteLocal: 'Local file',
      previewTitle: 'Live XOR Preview',
      previewHint: 'Move cursor across light, dark & color zones',
      styleTitle: 'Cursor Style',
      sizeTitle: 'Cursor Size',
      midGrayLabel: 'Mid-Gray Contrast Halo',
      midGrayHint: 'Adds subtle rim so cursor stays visible on exact #808080 gray',
      overrideLabel: 'Override Custom Site Cursors',
      overrideHint: 'Also invert custom image/CSS cursors (disable for web games/Figma)',
      resetBtn: 'Reset Defaults',
      statusOn: 'Active',
      statusOff: 'Paused',
      statusSiteOff: 'Off on site',
    },
    vi: {
      subtitle: 'Đảo màu con trỏ chuẩn Windows XOR trên mọi trang web',
      globalEnable: 'Bật đảo màu mọi nơi',
      globalHint: 'Phím tắt: Alt+Shift+I',
      thisSite: 'Bật trên trang này',
      siteRestricted: 'Trang nội bộ trình duyệt (bị khóa)',
      siteLocal: 'Tệp cục bộ',
      previewTitle: 'Xem thử XOR trực tiếp',
      previewHint: 'Rê chuột qua vùng trắng, đen & dải màu bên dưới',
      styleTitle: 'Kiểu con trỏ',
      sizeTitle: 'Kích thước con trỏ',
      midGrayLabel: 'Viền cứu nền xám 50% (#808080)',
      midGrayHint: 'Thêm viền mảnh giúp con trỏ vẫn rõ trên đúng nền xám trung tính',
      overrideLabel: 'Ghi đè con trỏ riêng của web',
      overrideHint: 'Đảo màu luôn con trỏ ảnh/CSS riêng (tắt nếu chơi game web/Figma)',
      resetBtn: 'Khôi phục mặc định',
      statusOn: 'Đang bật',
      statusOff: 'Đã tắt',
      statusSiteOff: 'Tắt ở trang này',
    },
  });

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
    const validStyles = new Set(CIE_STYLES.map((s) => s.id));
    const sizeNum = Number(src.size);
    const size = Number.isFinite(sizeNum) ? Math.min(96, Math.max(16, Math.round(sizeNum))) : CIE_DEFAULTS.size;
    const disabledHosts = Array.isArray(src.disabledHosts)
      ? Array.from(new Set(src.disabledHosts.filter((x) => typeof x === 'string' && x.trim().length > 0).map((x) => x.toLowerCase())))
      : [];
    return {
      enabled: typeof src.enabled === 'boolean' ? src.enabled : CIE_DEFAULTS.enabled,
      style: validStyles.has(src.style) ? src.style : CIE_DEFAULTS.style,
      size,
      midGrayHalo: typeof src.midGrayHalo === 'boolean' ? src.midGrayHalo : CIE_DEFAULTS.midGrayHalo,
      overrideCustomCursors:
        typeof src.overrideCustomCursors === 'boolean' ? src.overrideCustomCursors : CIE_DEFAULTS.overrideCustomCursors,
      disabledHosts,
      lang: src.lang === 'en' || src.lang === 'vi' ? src.lang : CIE_DEFAULTS.lang,
    };
  }

  const exported = { CIE_DEFAULTS, CIE_STYLES, CIE_I18N, normalizeHost, sanitizeSettings };
  globalThis.__CIE_SHARED__ = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
