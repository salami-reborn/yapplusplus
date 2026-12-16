(function () {
  'use strict';

  // Only preferences owned by Yap++ belong in a portable backup. Custom code,
  // message history, drafts, credentials and downloaded bundles stay local.
  const exact = new Set([
    'yapplus.activeTheme', 'yapplus.customtheme.css', 'yapplus.customtheme.colors',
    'yapplus.bg.themecss', 'yapplus.bg.url', 'yapplus.bg.opacity',
    'yapplus.customfont.family', 'yapplus.signature.text',
    'yapplus.filenamedisguiser.types', 'yapplus.yaplay.port', 'yapplus.yaplay.notifications'
  ]);
  // Keep the list explicit so imported files cannot enable custom or downloaded code.
  const pluginIds = new Set([
    'uwufy', 'staffbadge', 'localusernames', 'alwaystrust', 'gyaru',
    'emoji-markdown-copy', 'customfont', 'oneko', 'draftsaved', 'charactercounter',
    'messagelogger', 'customvoice', 'meow', 'doubleclickreply', 'quickmention',
    'custombackground', 'quickdelete', 'membercount', 'femboyoptions',
    'imasigma', 'SIXSEVEN', 'permissionsviewer', 'smoothtransitions', 'nogifautosend',
    'copy-attachment-text', 'imnotadere', 'imagesearch', 'filenamedisguiser', 'notyping',
    'bf476a2f-eb97-4c44-bba2-5bad8e2186d4'
  ]);
  const allowed = key => typeof key === 'string' && key.length <= 200 &&
    (exact.has(key) || (key.startsWith('yapplus.plugin.') && pluginIds.has(key.slice('yapplus.plugin.'.length))) ||
      /^yapplus\.bg\.server\.[a-zA-Z0-9_-]+$/.test(key));
  const maxBytes = 2 * 1024 * 1024;

  function exportSettings(storage, backgroundMode) {
    const settings = Object.create(null);
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (allowed(key)) settings[key] = storage.getItem(key);
    }
    const backup = { format: 'yapplus-settings', version: 1, exportedAt: new Date().toISOString(), settings };
    if (typeof backgroundMode === 'boolean') backup.backgroundMode = backgroundMode;
    return backup;
  }

  function parseBackup(text) {
    if (new TextEncoder().encode(text).length > maxBytes) throw new Error('Backup exceeds the 2 MB limit.');
    let data;
    try { data = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
    if (!data || data.format !== 'yapplus-settings' || data.version !== 1 ||
      !data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) {
      throw new Error('This is not a supported Yap++ settings backup.');
    }
    const entries = Object.entries(data.settings);
    for (const [key, value] of entries) {
      if (!allowed(key) || typeof value !== 'string') throw new Error('Backup contains an unsupported setting.');
      if ((key.startsWith('yapplus.plugin.') || key === 'yapplus.yaplay.notifications') && !['0', '1'].includes(value)) {
        throw new Error('Backup contains an invalid toggle value.');
      }
    }
    if (data.backgroundMode !== undefined && typeof data.backgroundMode !== 'boolean') throw new Error('Invalid background setting.');
    if (!entries.length && data.backgroundMode === undefined) throw new Error('This backup contains no settings.');
    return { entries, backgroundMode: data.backgroundMode };
  }

  // Restore previous values if storage or the desktop preference fails.
  async function applyBackup(storage, backup, setBackgroundMode) {
    const previous = [];
    try {
      for (const [key, value] of backup.entries) {
        const old = storage.getItem(key);
        storage.setItem(key, value);
        previous.push([key, old]);
      }
      if (backup.backgroundMode !== undefined && setBackgroundMode) {
        const actual = await setBackgroundMode(backup.backgroundMode);
        if (actual !== backup.backgroundMode) throw new Error('Background mode is unavailable.');
      }
    } catch (error) {
      for (const [key, old] of previous.reverse()) {
        try {
          if (old === null) storage.removeItem(key);
          else storage.setItem(key, old);
        } catch { /* Storage may be unavailable. */ }
      }
      throw error;
    }
  }

  window.YapPlusSettingsBackup = { exportSettings, parseBackup, applyBackup, maxBytes };
})();
