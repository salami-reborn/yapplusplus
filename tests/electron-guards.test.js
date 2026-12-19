const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isSafeAssetName, normalizePluginFilename, isSafeUpdatePath, parseUpdateManifest
} = require('../electron-guards');

test('asset access accepts image filenames but rejects paths', () => {
  for (const filename of ['Staffcontrib.png', 'background.JPEG', 'preview.webp']) {
    assert.equal(isSafeAssetName(filename), true);
  }
  for (const filename of ['', '..', '../secret.png', 'folder/image.png', 'C:\\secret.png', 'file.js']) {
    assert.equal(isSafeAssetName(filename), false);
  }
});

test('custom plugin filenames are simple JavaScript filenames', () => {
  assert.equal(normalizePluginFilename('my-plugin'), 'my-plugin.js');
  assert.equal(normalizePluginFilename('existing.JS'), 'existing.JS');
  for (const filename of ['', '../outside', 'folder/plugin', '..', 'a'.repeat(81)]) {
    assert.equal(normalizePluginFilename(filename), null);
  }
});

test('runtime update paths are restricted to flat project files', () => {
  for (const filename of ['main.js', 'electron-guards.js', 'screen-picker-preload.js',
    'html/client.html', 'plugins/0core.js', 'themes/amoled.css', 'assets/Icon.ico']) {
    assert.equal(isSafeUpdatePath(filename), true);
  }
  for (const filename of ['../main.js', 'plugins/../../outside.js', 'plugins\\plugin.js',
    '/main.js', 'plugins/nested/plugin.js', 'package.json']) {
    assert.equal(isSafeUpdatePath(filename), false);
  }
});

test('update manifests require supported paths and valid object hashes', () => {
  const hash = 'a'.repeat(40);
  assert.deepEqual(parseUpdateManifest({ 'main.js': hash }), [
    { type: 'blob', path: 'main.js', sha: hash }
  ]);
  for (const manifest of [null, [], {}, { '../outside.js': hash }, { 'main.js': 'bad-hash' }]) {
    assert.throws(() => parseUpdateManifest(manifest));
  }
});
