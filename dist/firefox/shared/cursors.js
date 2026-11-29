/**
 * CIE — Cursor Invert Everywhere
 * Pure #FFFFFF vector cursor geometry engine.
 * Rendered under CSS `mix-blend-mode: difference`, pure white (#FFFFFF) computes:
 *   difference(backdrop, 255) = |backdrop - 255| = 255 - backdrop = ~backdrop
 * which is mathematically identical to Windows 1bpp hardware XOR inversion!
 */
(() => {
  'use strict';

  /**
   * Maps any CSS `cursor` keyword into one of 14 canonical CIE cursor roles.
   */
  function normalizeCssCursor(cssCursor) {
    if (!cssCursor || typeof cssCursor !== 'string') return 'default';
    // Strip url(...) fallbacks down to the trailing keyword if present
    const parts = cssCursor.split(',').map((s) => s.trim().toLowerCase());
    const token = parts[parts.length - 1] || 'auto';

    switch (token) {
      case 'pointer':
        return 'pointer';
      case 'text':
        return 'text';
      case 'vertical-text':
        return 'vertical-text';
      case 'crosshair':
      case 'cell':
        return 'crosshair';
      case 'move':
      case 'all-scroll':
        return 'move';
      case 'grab':
        return 'grab';
      case 'grabbing':
        return 'grabbing';
      case 'n-resize':
      case 's-resize':
      case 'ns-resize':
      case 'row-resize':
        return 'ns-resize';
      case 'e-resize':
      case 'w-resize':
      case 'ew-resize':
      case 'col-resize':
        return 'ew-resize';
      case 'nw-resize':
      case 'se-resize':
      case 'nwse-resize':
        return 'nwse-resize';
      case 'ne-resize':
      case 'sw-resize':
      case 'nesw-resize':
        return 'nesw-resize';
      case 'not-allowed':
      case 'no-drop':
        return 'not-allowed';
      case 'wait':
        return 'wait';
      case 'progress':
        return 'progress';
      case 'help':
        return 'help';
      case 'zoom-in':
        return 'zoom-in';
      case 'zoom-out':
        return 'zoom-out';
      case 'copy':
      case 'alias':
      case 'context-menu':
        return 'pointer';
      case 'none':
        return 'none';
      default:
        return 'default';
    }
  }

  function hasCustomUrlCursor(cssCursor) {
    return typeof cssCursor === 'string' && /\burl\s*\(/i.test(cssCursor);
  }

  // All cursor SVGs live in a 32x32 logical coordinate box and scale cleanly to any size (16..96px).
  // Hotspot [hx, hy] is expressed in normalized 0..1 coordinates of the 32x32 box.
  const SHARED_ROLES = {
    text: {
      hot: [0.5, 0.5],
      svg: `<path d="M12 5h8v2h-3v18h3v2h-8v-2h3V7h-3V5z" fill="#fff"/>`,
    },
    'vertical-text': {
      hot: [0.5, 0.5],
      svg: `<path d="M5 12v8h2v-3h18v3h2v-8h-2v3H7v-3H5z" fill="#fff"/>`,
    },
    crosshair: {
      hot: [0.5, 0.5],
      svg: `<rect x="15" y="3" width="2" height="10" fill="#fff"/><rect x="15" y="19" width="2" height="10" fill="#fff"/><rect x="3" y="15" width="10" height="2" fill="#fff"/><rect x="19" y="15" width="10" height="2" fill="#fff"/><rect x="15" y="15" width="2" height="2" fill="#fff"/>`,
    },
    move: {
      hot: [0.5, 0.5],
      svg: `<path d="M16 2l4.5 5H17v8h8v-3.5L30 16l-5 4.5V17h-8v8h3.5L16 30l-4.5-5H15v-8H7v3.5L2 16l5-4.5V15h8V7h-3.5L16 2z" fill="#fff"/>`,
    },
    grab: {
      hot: [0.5, 0.5],
      svg: `<path d="M12 7a1.5 1.5 0 0 1 3 0v6h1V5.5a1.5 1.5 0 0 1 3 0V13h1V7.5a1.5 1.5 0 0 1 3 0V14h1v-4a1.5 1.5 0 0 1 3 0v8.5c0 4.2-3 7.5-7.5 7.5H15c-3.2 0-5.4-1.8-6.8-4.7l-2.3-4.6a1.6 1.6 0 0 1 2.7-1.7l2.4 2.7V7z" fill="#fff"/>`,
    },
    grabbing: {
      hot: [0.5, 0.5],
      svg: `<path d="M10 11.5a1.6 1.6 0 0 1 3.2 0v2h.8v-3a1.6 1.6 0 0 1 3.2 0v3h.8v-2.5a1.6 1.6 0 0 1 3.2 0v2.5h.8v-1.2a1.6 1.6 0 0 1 3.2 0v6.2c0 4.1-3 7.5-7.5 7.5h-4.2c-3.1 0-5.4-1.8-6.7-4.7L5 17.5a1.6 1.6 0 0 1 2.7-1.6L10 18v-6.5z" fill="#fff"/>`,
    },
    'ns-resize': {
      hot: [0.5, 0.5],
      svg: `<path d="M16 2l5 5.5h-3.5v17H21L16 30l-5-5.5h3.5v-17H11L16 2z" fill="#fff"/>`,
    },
    'ew-resize': {
      hot: [0.5, 0.5],
      svg: `<path d="M2 16l5.5-5v3.5h17V11L30 16l-5.5 5v-3.5h-17V21L2 16z" fill="#fff"/>`,
    },
    'nwse-resize': {
      hot: [0.5, 0.5],
      svg: `<path d="M5 5h8.5l-3.1 3.1 13.5 13.5L27 18.5V27h-8.5l3.1-3.1L8.1 10.4 5 13.5V5z" fill="#fff"/>`,
    },
    'nesw-resize': {
      hot: [0.5, 0.5],
      svg: `<path d="M27 5v8.5l-3.1-3.1-13.5 13.5L13.5 27H5v-8.5l3.1 3.1L21.6 8.1 18.5 5H27z" fill="#fff"/>`,
    },
    'not-allowed': {
      hot: [0.5, 0.5],
      svg: `<path fill-rule="evenodd" d="M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 3a9 9 0 0 1 7.2 14.4L10.6 8.8A8.95 8.95 0 0 1 16 7zm0 18a9 9 0 0 1-7.2-14.4l12.6 12.6A8.95 8.95 0 0 1 16 25z" fill="#fff"/>`,
    },
    wait: {
      hot: [0.5, 0.5],
      spin: true,
      svg: `<path d="M16 4a12 12 0 1 1-10.39 6l2.6 1.5A9 9 0 1 0 16 7V4z" fill="#fff"/><circle cx="16" cy="16" r="2.2" fill="#fff"/>`,
    },
    'zoom-in': {
      hot: [0.42, 0.42],
      svg: `<path fill-rule="evenodd" d="M13.5 4a9.5 9.5 0 1 0 5.7 17.1l6.6 6.6 2.1-2.1-6.6-6.6A9.5 9.5 0 0 0 13.5 4zm0 2.6a6.9 6.9 0 1 1 0 13.8 6.9 6.9 0 0 1 0-13.8z" fill="#fff"/><path d="M12.3 9.2h2.4v3.1h3.1v2.4h-3.1v3.1h-2.4v-3.1H9.2v-2.4h3.1V9.2z" fill="#fff"/>`,
    },
    'zoom-out': {
      hot: [0.42, 0.42],
      svg: `<path fill-rule="evenodd" d="M13.5 4a9.5 9.5 0 1 0 5.7 17.1l6.6 6.6 2.1-2.1-6.6-6.6A9.5 9.5 0 0 0 13.5 4zm0 2.6a6.9 6.9 0 1 1 0 13.8 6.9 6.9 0 0 1 0-13.8z" fill="#fff"/><rect x="9.2" y="12.3" width="8.6" height="2.4" fill="#fff"/>`,
    },
  };

  // Style-specific overrides so every pack preserves its exact signature visual identity
  const STYLE_PACKS = {
    'windows-invert': {
      default: {
        hot: [0.125, 0.09375], // (4, 3) sharp arrow tip
        svg: `<path d="M4 3v22.6l5.4-5.2 3.8 8.3 3.1-1.4-3.8-8.2 7.5-.1L4 3z" fill="#fff"/>`,
      },
      pointer: {
        hot: [0.34375, 0.09375], // (11, 3) index fingertip
        svg: `<path d="M11 3a2 2 0 0 1 2 2v8h1.5V10.5a1.8 1.8 0 0 1 3.6 0V13h1.3v-1.8a1.8 1.8 0 0 1 3.6 0V14h1.2v-1a1.7 1.7 0 0 1 3.3 0v7.4c0 4.7-3.4 8.6-8.4 8.6h-4.6c-3.4 0-5.9-1.9-7.4-5.1L4.5 18a1.9 1.9 0 0 1 3.2-2l1.3 1.5V5a2 2 0 0 1 2-2z" fill="#fff"/>`,
      },
      help: {
        hot: [0.125, 0.09375],
        svg: `<path d="M4 3v18l4.3-4.1 3 6.5 2.5-1.1-3-6.5 6-.1L4 3z" fill="#fff"/><path d="M21 15.5c0-2.1 1.7-3.6 4.1-3.6 2.3 0 3.9 1.4 3.9 3.3 0 1.4-.7 2.2-1.9 2.9-.9.5-1.2.9-1.2 1.8v.6h-2.3v-.8c0-1.5.6-2.3 1.7-3 .9-.5 1.3-.9 1.3-1.5 0-.8-.6-1.3-1.6-1.3-1 0-1.7.6-1.8 1.6H21zm2.5 6.8h2.6v2.6h-2.6v-2.6z" fill="#fff"/>`,
      },
      progress: {
        hot: [0.125, 0.09375],
        svg: `<path d="M4 3v17.5l4.2-4 2.9 6.3 2.4-1.1-2.9-6.3 5.8-.1L4 3z" fill="#fff"/><g class="cie-spin-sub"><path d="M23.5 16a5.5 5.5 0 1 1-4.76 2.75l1.5.86A3.8 3.8 0 1 0 23.5 17.7V16z" fill="#fff"/></g>`,
      },
    },

    'proximity-cross': {
      default: {
        hot: [0.5, 0.5],
        svg: `<polygon points="16,3 17.5,11.5 14.5,11.5" fill="#fff"/><polygon points="16,29 17.5,20.5 14.5,20.5" fill="#fff"/><polygon points="3,16 11.5,14.5 11.5,17.5" fill="#fff"/><polygon points="29,16 20.5,14.5 20.5,17.5" fill="#fff"/><circle cx="16" cy="16" r="1.9" fill="#fff"/>`,
      },
      pointer: {
        hot: [0.5, 0.5],
        svg: `<polygon points="16,4.5 17.6,10.5 14.4,10.5" fill="#fff"/><polygon points="16,27.5 17.6,21.5 14.4,21.5" fill="#fff"/><polygon points="4.5,16 10.5,14.4 10.5,17.6" fill="#fff"/><polygon points="27.5,16 21.5,14.4 21.5,17.6" fill="#fff"/><circle cx="16" cy="16" r="4.6" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16" cy="16" r="1.6" fill="#fff"/>`,
      },
      help: {
        hot: [0.5, 0.5],
        svg: `<polygon points="13,4 14.3,10.2 11.7,10.2" fill="#fff"/><polygon points="13,22 14.3,15.8 11.7,15.8" fill="#fff"/><polygon points="4,13 10.2,11.7 10.2,14.3" fill="#fff"/><polygon points="22,13 15.8,11.7 15.8,14.3" fill="#fff"/><circle cx="13" cy="13" r="1.6" fill="#fff"/><path d="M22.2 21c0-1.6 1.3-2.7 3.1-2.7 1.8 0 3 1 3 2.5 0 1.1-.5 1.7-1.4 2.2-.7.4-.9.7-.9 1.4v.4h-1.8v-.6c0-1.1.5-1.8 1.3-2.3.7-.4 1-.7 1-1.2 0-.6-.5-1-1.2-1-.8 0-1.3.5-1.4 1.3h-1.7zm1.9 5.2h2v2h-2v-2z" fill="#fff"/>`,
      },
      progress: {
        hot: [0.5, 0.5],
        svg: `<polygon points="16,4 17.3,10.5 14.7,10.5" fill="#fff"/><polygon points="16,28 17.3,21.5 14.7,21.5" fill="#fff"/><polygon points="4,16 10.5,14.7 10.5,17.3" fill="#fff"/><polygon points="28,16 21.5,14.7 21.5,17.3" fill="#fff"/><g class="cie-spin"><path d="M16 9a7 7 0 0 1 7 7h-2a5 5 0 0 0-5-5V9z" fill="#fff"/><path d="M16 23a7 7 0 0 1-7-7h2a5 5 0 0 0 5 5v2z" fill="#fff"/></g><circle cx="16" cy="16" r="1.7" fill="#fff"/>`,
      },
      wait: {
        hot: [0.5, 0.5],
        spin: true,
        svg: `<polygon points="16,4 17.6,11.5 14.4,11.5" fill="#fff"/><polygon points="16,28 17.6,20.5 14.4,20.5" fill="#fff"/><polygon points="4,16 11.5,14.4 11.5,17.6" fill="#fff"/><polygon points="28,16 20.5,14.4 20.5,17.6" fill="#fff"/><circle cx="16" cy="16" r="2.2" fill="#fff"/>`,
      },
    },

    'proximity-dot': {
      default: {
        hot: [0.5, 0.5],
        svg: `<circle cx="16" cy="16" r="4.6" fill="#fff"/>`,
      },
      pointer: {
        hot: [0.5, 0.5],
        svg: `<circle cx="16" cy="16" r="8.2" fill="none" stroke="#fff" stroke-width="2.1"/><circle cx="16" cy="16" r="2.9" fill="#fff"/>`,
      },
      crosshair: {
        hot: [0.5, 0.5],
        svg: `<circle cx="16" cy="16" r="9.5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="16" cy="16" r="2.2" fill="#fff"/>`,
      },
      move: {
        hot: [0.5, 0.5],
        svg: `<circle cx="16" cy="16" r="3.6" fill="#fff"/><circle cx="16" cy="7" r="2.1" fill="#fff"/><circle cx="16" cy="25" r="2.1" fill="#fff"/><circle cx="7" cy="16" r="2.1" fill="#fff"/><circle cx="25" cy="16" r="2.1" fill="#fff"/>`,
      },
      help: {
        hot: [0.5, 0.5],
        svg: `<circle cx="12" cy="12" r="4" fill="#fff"/><path d="M20.2 19c0-1.6 1.3-2.7 3.1-2.7 1.8 0 3 1 3 2.5 0 1.1-.5 1.7-1.4 2.2-.7.4-.9.7-.9 1.4v.4h-1.8v-.6c0-1.1.5-1.8 1.3-2.3.7-.4 1-.7 1-1.2 0-.6-.5-1-1.2-1-.8 0-1.3.5-1.4 1.3h-1.7zm1.9 5.2h2v2h-2v-2z" fill="#fff"/>`,
      },
      progress: {
        hot: [0.5, 0.5],
        svg: `<circle cx="16" cy="16" r="3.8" fill="#fff"/><g class="cie-spin"><circle cx="16" cy="6.5" r="2.3" fill="#fff"/><circle cx="22.8" cy="9.2" r="1.4" fill="#fff"/></g>`,
      },
      wait: {
        hot: [0.5, 0.5],
        spin: true,
        svg: `<circle cx="11" cy="16" r="3.5" fill="#fff"/><circle cx="21" cy="16" r="3.5" fill="#fff"/><rect x="11" y="14.1" width="10" height="3.8" rx="1.9" fill="#fff"/>`,
      },
    },

    'proximity-dot-square': {
      default: {
        hot: [0.5, 0.5],
        svg: `<rect x="11.5" y="11.5" width="9" height="9" fill="#fff"/>`,
      },
      pointer: {
        hot: [0.5, 0.5],
        svg: `<path fill-rule="evenodd" d="M7.5 7.5h17v17h-17v-17zm2.4 2.4v12.2h12.2V9.9H9.9z" fill="#fff"/><rect x="13.5" y="13.5" width="5" height="5" fill="#fff"/>`,
      },
      crosshair: {
        hot: [0.5, 0.5],
        svg: `<path fill-rule="evenodd" d="M6.5 6.5h19v19h-19v-19zm2 2v15h15v-15h-15z" fill="#fff"/><rect x="14.2" y="14.2" width="3.6" height="3.6" fill="#fff"/>`,
      },
      text: {
        hot: [0.5, 0.5],
        svg: `<path d="M12 5h8v2.2h-2.8V13h1.1v6h-1.1v5.8H20V27h-8v-2.2h2.8V19h-1.1v-6h1.1V7.2H12V5z" fill="#fff"/>`,
      },
      move: {
        hot: [0.5, 0.5],
        svg: `<rect x="12.5" y="12.5" width="7" height="7" fill="#fff"/><rect x="14" y="5" width="4" height="4" fill="#fff"/><rect x="14" y="23" width="4" height="4" fill="#fff"/><rect x="5" y="14" width="4" height="4" fill="#fff"/><rect x="23" y="14" width="4" height="4" fill="#fff"/>`,
      },
      'ns-resize': {
        hot: [0.5, 0.5],
        svg: `<rect x="14" y="4" width="4" height="4" fill="#fff"/><rect x="14.2" y="10" width="3.6" height="12" fill="#fff"/><rect x="14" y="24" width="4" height="4" fill="#fff"/>`,
      },
      'ew-resize': {
        hot: [0.5, 0.5],
        svg: `<rect x="4" y="14" width="4" height="4" fill="#fff"/><rect x="10" y="14.2" width="12" height="3.6" fill="#fff"/><rect x="24" y="14" width="4" height="4" fill="#fff"/>`,
      },
      'not-allowed': {
        hot: [0.5, 0.5],
        svg: `<path fill-rule="evenodd" d="M6 6h20v20H6V6zm2.5 2.5v15h15v-15h-15z" fill="#fff"/><polygon points="8.5,10.5 10.5,8.5 23.5,21.5 21.5,23.5" fill="#fff"/>`,
      },
      help: {
        hot: [0.5, 0.5],
        svg: `<rect x="8.5" y="8.5" width="7.2" height="7.2" fill="#fff"/><path d="M19.5 17h6.5v5h-2.5v2h-2v-3.5h2.5v-1.7h-4.5V17zm2 8.5h2.2v2.2h-2.2v-2.2z" fill="#fff"/>`,
      },
      progress: {
        hot: [0.5, 0.5],
        svg: `<rect x="12" y="12" width="8" height="8" fill="#fff"/><g class="cie-spin"><rect x="14" y="4.5" width="4" height="4" fill="#fff"/><rect x="21" y="6.5" width="2.5" height="2.5" fill="#fff"/></g>`,
      },
      wait: {
        hot: [0.5, 0.5],
        spin: true,
        svg: `<rect x="7.5" y="12.2" width="17" height="7.6" fill="#fff"/>`,
      },
    },

    crossplus: {
      default: {
        hot: [0.5, 0.5],
        svg: `<rect x="14.8" y="3" width="2.4" height="10.2" fill="#fff"/><rect x="14.8" y="18.8" width="2.4" height="10.2" fill="#fff"/><rect x="3" y="14.8" width="10.2" height="2.4" fill="#fff"/><rect x="18.8" y="14.8" width="10.2" height="2.4" fill="#fff"/>`,
      },
      pointer: {
        hot: [0.5, 0.5],
        svg: `<rect x="14.8" y="3" width="2.4" height="7.5" fill="#fff"/><rect x="14.8" y="21.5" width="2.4" height="7.5" fill="#fff"/><rect x="3" y="14.8" width="7.5" height="2.4" fill="#fff"/><rect x="21.5" y="14.8" width="7.5" height="2.4" fill="#fff"/><circle cx="16" cy="16" r="3.4" fill="none" stroke="#fff" stroke-width="2"/>`,
      },
      help: {
        hot: [0.5, 0.5],
        svg: `<rect x="11.8" y="4" width="2.4" height="7" fill="#fff"/><rect x="11.8" y="15" width="2.4" height="7" fill="#fff"/><rect x="4" y="11.8" width="7" height="2.4" fill="#fff"/><rect x="15" y="11.8" width="7" height="2.4" fill="#fff"/><path d="M21 19.5c0-1.6 1.3-2.7 3.1-2.7 1.8 0 3 1 3 2.5 0 1.1-.5 1.7-1.4 2.2-.7.4-.9.7-.9 1.4v.4H23v-.6c0-1.1.5-1.8 1.3-2.3.7-.4 1-.7 1-1.2 0-.6-.5-1-1.2-1-.8 0-1.3.5-1.4 1.3H21zm1.9 5.2h2v2h-2v-2z" fill="#fff"/>`,
      },
      progress: {
        hot: [0.5, 0.5],
        svg: `<rect x="14.8" y="3" width="2.4" height="8" fill="#fff"/><rect x="14.8" y="21" width="2.4" height="8" fill="#fff"/><rect x="3" y="14.8" width="8" height="2.4" fill="#fff"/><rect x="21" y="14.8" width="8" height="2.4" fill="#fff"/><g class="cie-spin"><path d="M16 10a6 6 0 1 1-5.2 3l1.7 1a4 4 0 1 0 3.5-2V10z" fill="#fff"/></g>`,
      },
      wait: {
        hot: [0.5, 0.5],
        spin: true,
        svg: `<rect x="14.8" y="4" width="2.4" height="9" fill="#fff"/><rect x="14.8" y="19" width="2.4" height="9" fill="#fff"/><rect x="4" y="14.8" width="9" height="2.4" fill="#fff"/><rect x="19" y="14.8" width="9" height="2.4" fill="#fff"/>`,
      },
    },

    crossquare: {
      default: {
        hot: [0.5, 0.5],
        svg: `<rect x="14.8" y="3" width="2.4" height="7" fill="#fff"/><rect x="14.8" y="22" width="2.4" height="7" fill="#fff"/><rect x="3" y="14.8" width="7" height="2.4" fill="#fff"/><rect x="22" y="14.8" width="7" height="2.4" fill="#fff"/><path fill-rule="evenodd" d="M10.5 10.5h11v11h-11v-11zm2.2 2.2v6.6h6.6v-6.6h-6.6z" fill="#fff"/>`,
      },
      pointer: {
        hot: [0.5, 0.5],
        svg: `<rect x="14.8" y="3" width="2.4" height="5.5" fill="#fff"/><rect x="14.8" y="23.5" width="2.4" height="5.5" fill="#fff"/><rect x="3" y="14.8" width="5.5" height="2.4" fill="#fff"/><rect x="23.5" y="14.8" width="5.5" height="2.4" fill="#fff"/><path fill-rule="evenodd" d="M9.5 9.5h13v13h-13v-13zm2.2 2.2v8.6h8.6v-8.6h-8.6z" fill="#fff"/><rect x="14.5" y="14.5" width="3" height="3" fill="#fff"/>`,
      },
      help: {
        hot: [0.5, 0.5],
        svg: `<path fill-rule="evenodd" d="M7.5 7.5h10v10h-10v-10zm2.1 2.1v5.8h5.8V9.6H9.6z" fill="#fff"/><rect x="11.6" y="3" width="1.8" height="4.5" fill="#fff"/><rect x="3" y="11.6" width="4.5" height="1.8" fill="#fff"/><path d="M19.5 18h6.5v5h-2.5v2h-2v-3.5h2.5v-1.7h-4.5V18zm2 8.5h2.2v2.2h-2.2v-2.2z" fill="#fff"/>`,
      },
      progress: {
        hot: [0.5, 0.5],
        svg: `<path fill-rule="evenodd" d="M10.5 10.5h11v11h-11v-11zm2.2 2.2v6.6h6.6v-6.6h-6.6z" fill="#fff"/><g class="cie-spin"><rect x="14.8" y="3" width="2.4" height="5.5" fill="#fff"/><rect x="14.8" y="23.5" width="2.4" height="5.5" fill="#fff"/></g>`,
      },
      wait: {
        hot: [0.5, 0.5],
        spin: true,
        svg: `<path fill-rule="evenodd" d="M9 9h14v14H9V9zm2.4 2.4v9.2h9.2v-9.2h-9.2z" fill="#fff"/>`,
      },
    },
  };

  function getCursorSpec(styleId, role) {
    const pack = STYLE_PACKS[styleId] || STYLE_PACKS['windows-invert'];
    const r = role === 'none' ? 'default' : role;
    return pack[r] || SHARED_ROLES[r] || pack.default || STYLE_PACKS['windows-invert'].default;
  }

  function buildCursorSvg(styleId, role, size) {
    const spec = getCursorSpec(styleId, role);
    const sz = Math.min(96, Math.max(16, Math.round(Number(size) || 32)));
    const hotX = Math.round(spec.hot[0] * sz * 100) / 100;
    const hotY = Math.round(spec.hot[1] * sz * 100) / 100;
    const cls = spec.spin ? 'cie-svg cie-spin' : 'cie-svg';
    const markup = `<svg class="${cls}" xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true">${spec.svg}</svg>`;
    return { markup, hotX, hotY, size: sz, spin: Boolean(spec.spin) };
  }

  const exported = {
    STYLE_IDS: Object.keys(STYLE_PACKS),
    normalizeCssCursor,
    hasCustomUrlCursor,
    getCursorSpec,
    buildCursorSvg,
  };

  globalThis.__CIE_CURSORS__ = exported;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})();
