const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = { window: {}, TextEncoder };
vm.runInNewContext(fs.readFileSync('plugins/0settingsbackup.js', 'utf8'), context);
const api = context.window.YapPlusSettingsBackup;

function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    key: i => [...values.keys()][i] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
}
const file = settings => JSON.stringify({ format: 'yapplus-settings', version: 1, settings });

test('exports only supported preferences and round trips', async () => {
  const source = storage({
    'yapplus.plugin.uwufy': '1',
    'yapplus.activeTheme': 'amoled.css',
    'yapplus.customplugins': 'secret code',
    'yapplus.plugin.unknown-plugin': '1',
    'yapplus.draft.123': 'private',
    'sb-auth-token': 'secret'
  });
  const backup = api.exportSettings(source, false);
  assert.deepEqual(Object.keys(backup.settings).sort(), ['yapplus.activeTheme', 'yapplus.plugin.uwufy']);
  const parsed = api.parseBackup(JSON.stringify(backup));
  const target = storage({ unrelated: 'keep' });
  let mode;
  await api.applyBackup(target, parsed, async value => (mode = value));
  assert.equal(mode, false);
  assert.equal(target.getItem('yapplus.plugin.uwufy'), '1');
  assert.equal(target.getItem('unrelated'), 'keep');
});

test('rejects malformed, unsupported and unsafe backups', () => {
  for (const text of ['{', '{}', file({ 'sb-auth-token': 'x' }),
    file({ 'yapplus.customplugins': 'code' }), file({ 'yapplus.plugin.unknown-plugin': '1' }),
    file({ 'yapplus.plugin.uwufy': 'yes' }), file({ 'yapplus.activeTheme': 42 }),
    ' '.repeat(api.maxBytes + 1)]) {
    assert.throws(() => api.parseBackup(text));
  }
});

test('rolls back local changes when desktop setting fails', async () => {
  const target = storage({ 'yapplus.activeTheme': 'old.css' });
  const parsed = api.parseBackup(JSON.stringify({
    format: 'yapplus-settings', version: 1, backgroundMode: true,
    settings: { 'yapplus.activeTheme': 'new.css', 'yapplus.plugin.uwufy': '1' }
  }));
  await assert.rejects(api.applyBackup(target, parsed, async () => { throw Error('failed'); }));
  assert.equal(target.getItem('yapplus.activeTheme'), 'old.css');
  assert.equal(target.getItem('yapplus.plugin.uwufy'), null);
});
