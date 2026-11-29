/**
 * Automated verification suite for CIE — Cursor Invert Everywhere (v1.1.0).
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

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('Running CIE v1.1.0 verification suite...');

test('No fake cursor module or cursor:none hiding remains', () => {
  assert.equal(fs.existsSync(path.join(rootDir, 'src/shared/cursors.js')), false, 'cursors.js must be removed');
  const css = fs.readFileSync(path.join(rootDir, 'src/content/cie-content.css'), 'utf8');
  assert.equal(/cursor\s*:\s*none/i.test(css), false, 'cie-content.css must NOT hide the real OS cursor');
  assert.ok(css.includes('backdrop-filter: invert('), 'cie-content.css must use backdrop-filter: invert()');
});

test('Defaults use English and sanitizeSettings clamps lens bounds cleanly', () => {
  assert.equal(shared.CIE_DEFAULTS.lang, 'en');
  assert.equal(shared.CIE_DEFAULTS.shape, 'circle');
  assert.equal(shared.CIE_DEFAULTS.strength, 100);

  const s1 = shared.sanitizeSettings({ size: 999, strength: 150, shape: 'invalid', enabled: false, disabledHosts: ['Example.COM', 'example.com', ''] });
  assert.equal(s1.size, 128);
  assert.equal(s1.strength, 100);
  assert.equal(s1.shape, 'circle');
  assert.equal(s1.enabled, false);
  assert.deepEqual(s1.disabledHosts, ['example.com']);

  const s2 = shared.sanitizeSettings({ size: 4, strength: 5, shape: 'square', lang: 'vi', softEdge: true });
  assert.equal(s2.size, 16);
  assert.equal(s2.strength, 25);
  assert.equal(s2.shape, 'square');
  assert.equal(s2.lang, 'vi');
  assert.equal(s2.softEdge, true);
  assert.equal(shared.getShapeRadius('square'), '0px');
  assert.equal(shared.getShapeRadius('circle'), '50%');
});

test('normalizeHost handles http, https, file, and restricted browser pages', () => {
  assert.deepEqual(shared.normalizeHost('https://YouTube.com/watch?v=1'), { host: 'youtube.com', restricted: false, isFile: false });
  assert.deepEqual(shared.normalizeHost('file:///C:/test.html'), { host: 'local-file', restricted: false, isFile: true });
  assert.equal(shared.normalizeHost('chrome://extensions').restricted, true);
  assert.equal(shared.normalizeHost('about:debugging').restricted, true);
  assert.equal(shared.normalizeHost('https://chromewebstore.google.com/detail/xyz').restricted, true);
  assert.equal(shared.normalizeHost('https://addons.mozilla.org/en-US/firefox/').restricted, true);
});

for (const browser of ['chromium', 'firefox']) {
  test(`Built dist/${browser}/ manifest, _locales (en & vi), and assets are valid`, () => {
    const dir = path.join(rootDir, 'dist', browser);
    const mPath = path.join(dir, 'manifest.json');
    assert.ok(fs.existsSync(mPath), `Missing ${mPath}`);
    const m = JSON.parse(fs.readFileSync(mPath, 'utf8'));
    assert.equal(m.manifest_version, 3);
    assert.equal(m.default_locale, 'en');
    assert.equal(m.version, '1.1.0');
    assert.ok(m.commands['toggle-cie'], 'Missing toggle-cie keyboard shortcut');

    // Verify all __MSG_...__ keys exist in both en and vi locales
    const enMsg = JSON.parse(fs.readFileSync(path.join(dir, '_locales/en/messages.json'), 'utf8'));
    const viMsg = JSON.parse(fs.readFileSync(path.join(dir, '_locales/vi/messages.json'), 'utf8'));
    const rawManifest = JSON.stringify(m);
    for (const match of rawManifest.matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) {
      const key = match[1];
      assert.ok(enMsg[key]?.message, `Missing en locale key ${key}`);
      assert.ok(viMsg[key]?.message, `Missing vi locale key ${key}`);
    }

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
      assert.ok(fs.existsSync(abs) && fs.statSync(abs).size > 100);
    }
    assert.ok(fs.existsSync(path.join(dir, m.action.default_popup)));
    for (const cs of m.content_scripts) {
      for (const f of [...(cs.css || []), ...(cs.js || [])]) {
        assert.ok(fs.existsSync(path.join(dir, f)), `Missing content script file ${f}`);
      }
    }
  });
}

test('Packaged v1.1.0 archives exist for Chromium (.zip) and Firefox (.xpi)', () => {
  const zipPath = path.join(rootDir, 'dist', 'CIE-chromium-v1.1.0.zip');
  const xpiPath = path.join(rootDir, 'dist', 'CIE-firefox-v1.1.0.xpi');
  assert.ok(fs.existsSync(zipPath) && fs.statSync(zipPath).size > 2000);
  assert.ok(fs.existsSync(xpiPath) && fs.statSync(xpiPath).size > 2000);
});

console.log(`\nAll ${passed} CIE checks passed with 0 failures.`);
