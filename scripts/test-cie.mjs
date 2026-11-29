/**
 * Automated verification suite for CIE — Cursor Invert Everywhere.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const shared = require(path.join(rootDir, 'src/shared/defaults.js'));
const cursors = require(path.join(rootDir, 'src/shared/cursors.js'));

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running CIE verification suite...');

test('Defaults & sanitizeSettings clamp and validate properly', () => {
  const s1 = shared.sanitizeSettings({ size: 999, style: 'invalid', enabled: false, disabledHosts: ['Example.COM', 'example.com', ''] });
  assert.equal(s1.size, 96);
  assert.equal(s1.style, 'windows-invert');
  assert.equal(s1.enabled, false);
  assert.deepEqual(s1.disabledHosts, ['example.com']);

  const s2 = shared.sanitizeSettings({ size: 4, style: 'proximity-dot-square', lang: 'en' });
  assert.equal(s2.size, 16);
  assert.equal(s2.style, 'proximity-dot-square');
  assert.equal(s2.lang, 'en');
});

test('normalizeHost handles http, https, file, and restricted browser pages', () => {
  assert.deepEqual(shared.normalizeHost('https://YouTube.com/watch?v=1'), { host: 'youtube.com', restricted: false, isFile: false });
  assert.deepEqual(shared.normalizeHost('file:///C:/test.html'), { host: 'local-file', restricted: false, isFile: true });
  assert.equal(shared.normalizeHost('chrome://extensions').restricted, true);
  assert.equal(shared.normalizeHost('about:debugging').restricted, true);
  assert.equal(shared.normalizeHost('https://chromewebstore.google.com/detail/xyz').restricted, true);
  assert.equal(shared.normalizeHost('https://addons.mozilla.org/en-US/firefox/').restricted, true);
});

test('All 6 styles × 16 roles generate pure-white SVG with valid hotspots', () => {
  const roles = [
    'default', 'pointer', 'text', 'vertical-text', 'crosshair', 'move',
    'grab', 'grabbing', 'ns-resize', 'ew-resize', 'nwse-resize', 'nesw-resize',
    'not-allowed', 'wait', 'progress', 'help', 'zoom-in', 'zoom-out',
  ];
  assert.equal(cursors.STYLE_IDS.length, 6);
  for (const styleId of cursors.STYLE_IDS) {
    for (const role of roles) {
      for (const size of [16, 32, 48, 64]) {
        const res = cursors.buildCursorSvg(styleId, role, size);
        assert.ok(res.markup.startsWith('<svg '), `${styleId}/${role} missing <svg>`);
        assert.ok(res.markup.includes('#fff'), `${styleId}/${role} must use #fff for pure XOR difference`);
        assert.ok(res.hotX >= 0 && res.hotX <= size, `${styleId}/${role} invalid hotX=${res.hotX}`);
        assert.ok(res.hotY >= 0 && res.hotY <= size, `${styleId}/${role} invalid hotY=${res.hotY}`);
      }
    }
  }
});

test('CSS cursor keyword normalization covers fallbacks & custom url()', () => {
  assert.equal(cursors.normalizeCssCursor('url("foo.png") 4 4, pointer'), 'pointer');
  assert.equal(cursors.hasCustomUrlCursor('url("foo.png") 4 4, pointer'), true);
  assert.equal(cursors.hasCustomUrlCursor('pointer'), false);
  assert.equal(cursors.normalizeCssCursor('col-resize'), 'ew-resize');
  assert.equal(cursors.normalizeCssCursor('row-resize'), 'ns-resize');
  assert.equal(cursors.normalizeCssCursor('no-drop'), 'not-allowed');
  assert.equal(cursors.normalizeCssCursor('all-scroll'), 'move');
});

for (const browser of ['chromium', 'firefox']) {
  test(`Built dist/${browser}/ manifest & referenced assets exist`, () => {
    const dir = path.join(rootDir, 'dist', browser);
    const mPath = path.join(dir, 'manifest.json');
    assert.ok(fs.existsSync(mPath), `Missing ${mPath}`);
    const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
    assert.equal(m.manifest_version, 3);
    assert.ok(m.commands['toggle-cie'], 'Missing toggle-cie keyboard shortcut');

    if (browser === 'chromium') {
      assert.ok(m.background.service_worker, 'Chromium needs background.service_worker');
      assert.ok(fs.existsSync(path.join(dir, m.background.service_worker)));
    } else {
      assert.ok(m.browser_specific_settings?.gecko?.id, 'Firefox needs gecko.id');
      assert.ok(Array.isArray(m.background.scripts), 'Firefox MV3 needs background.scripts');
      for (const s of m.background.scripts) assert.ok(fs.existsSync(path.join(dir, s)));
    }

    for (const iconPath of Object.values(m.icons)) {
      const abs = path.join(dir, iconPath);
      assert.ok(fs.existsSync(abs), `Missing icon ${abs}`);
      assert.ok(fs.statSync(abs).size > 100, `Icon too small: ${abs}`);
    }
    assert.ok(fs.existsSync(path.join(dir, m.action.default_popup)));
    for (const cs of m.content_scripts) {
      for (const f of [...(cs.css || []), ...(cs.js || [])]) {
        assert.ok(fs.existsSync(path.join(dir, f)), `Missing content script file ${f}`);
      }
    }
  });
}

test('Packaged archives exist for Chromium (.zip) and Firefox (.xpi)', () => {
  const zipPath = path.join(rootDir, 'dist', 'CIE-chromium-v1.0.0.zip');
  const xpiPath = path.join(rootDir, 'dist', 'CIE-firefox-v1.0.0.xpi');
  assert.ok(fs.existsSync(zipPath) && fs.statSync(zipPath).size > 2000);
  assert.ok(fs.existsSync(xpiPath) && fs.statSync(xpiPath).size > 2000);
});

console.log(`\nAll ${passed} CIE checks passed with 0 failures.`);
