(async () => {
  if (window.__yapplusweb) return;
  window.__yapplusweb = true;
  const owner = 'salami-reborn';
  const repo = 'yapplusplus';
  const branch = 'main';
  const rawbase = 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + branch + '/';
  const treeurl = 'https://api.github.com/repos/' + owner + '/' + repo + '/git/trees/' + branch + '?recursive=1';
  const cachekey = 'yapplus.webcache';
  const aliaspath = 'assets/aliases.json';
  const mimes = {
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    ico: 'image/x-icon'
  };

  const assetpattern = new RegExp('^assets/[^/]+\\.(' + Object.keys(mimes).join('|') + ')$', 'i');
  const pluginpattern = /^plugins\/[^\/]+\.js$/;
  const themepattern = /^themes\/[^\/]+\.css$/;
  const store = window.__yapplusstore || (window.__yapplusstore = { text: {}, assets: {}, manifest: {}, etag: '' });
  const filecache = {};
  let injected = [];
  let madeelectron = false;

  function note(msg, bad) {
    try {
      const t = document.createElement('div');
      t.textContent = msg;
      t.style.cssText =
        'position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#1e1f22;border:1px solid ' +
        (bad ? '#ff4b4b' : '#e27ed3') +
        ';color:#dbdee1;padding:8px 14px;border-radius:8px;font:13px sans-serif;z-index:2147483647;max-width:90vw;';
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 6000);
    } catch (e) {}
  }

  function readsaved() {
    try {
      return JSON.parse(localStorage.getItem(cachekey) || '{}') || {};
    } catch (e) {
      return {};
    }
  }
  function persist() {
    try {
      localStorage.setItem(cachekey, JSON.stringify({
        text: store.text,
        assets: store.assets,
        manifest: store.manifest,
        etag: store.etag
      }));
    } catch (e) {}
  }

  async function fetchtree() {
    try {
      const r = await fetch(treeurl, { cache: 'no-cache' });
      if (!r.ok) return null;
      const data = await r.json();
      if (data.truncated || !Array.isArray(data.tree)) return null;
      const listing = {};
      data.tree.forEach((item) => {
        if (item.type === 'blob') listing[item.path] = item.sha;
      });
      return listing;
    } catch (e) {
      return null;
    }
  }

  async function fetchmanifest() {
    try {
      const r = await fetch(rawbase + 'manifest.json' + '?t=' + Date.now());
      if (!r.ok) return null;
      return await r.json();
    } catch (e) {
      return null;
    }
  }

  async function getlisting() {
    for (const source of [fetchtree, fetchmanifest]) {
      const listing = await source();
      if (listing && typeof listing === 'object' && Object.keys(listing).length) return listing;
    }
    return null;
  }

  function toentries(listing) {
    return Object.keys(listing).map((path) => ({ path, sha: listing[path] || '' }));
  }

  async function fetchfile(entry) {
    const tries = [
      () => fetch(rawbase + entry.path + '?t=' + Date.now()),
      () => fetch(rawbase + entry.path),
    ];
    let last = 'network error';
    for (const attempt of tries) {
      try {
        const r = await attempt();
        if (r.ok) return r;
        last = r.status;
      } catch (e) {
        last = 'network error';
      }
    }
    throw new Error(entry.path + ' returned ' + last);
  }

  async function gettext(entry) {
    const key = entry.sha || entry.path;
    if (store.text[key] !== undefined) return store.text[key];
    const r = await fetchfile(entry);
    const text = await r.text();
    store.text[key] = text;
    return text;
  }

  function mimefor(path) {
    return mimes[path.split('.').pop().toLowerCase()] || 'application/octet-stream';
  }
  function todataurl(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  }
  async function getasset(entry) {
    const key = entry.sha || entry.path;
    if (store.assets[key]) return store.assets[key];
    const r = await fetchfile(entry);
    const blob = await r.blob();
    const url = await todataurl(new Blob([blob], { type: mimefor(entry.path) }));
    store.assets[key] = url;
    return url;
  }

  async function getaliases(entries) {
    const entry = entries.find((f) => f.path === aliaspath);
    if (!entry) return {};
    try {
      return JSON.parse(await gettext(entry)) || {};
    } catch (e) {
      return {};
    }
  }

  function byname(a, b) {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }

  function runcode(code) {
    try {
      (0, eval)(code);
    } catch (e) {
      if (!(e instanceof EvalError)) throw e;
      const s = document.createElement('script');
      s.textContent = code;
      document.documentElement.appendChild(s);
      s.remove();
    }
  }

  function unload() {
    const host = window.PluginHost;
    (window.__yapplusteardowns || []).splice(0).forEach((fn) => {
      try {
        fn();
      } catch (e) {}
    });
    if (host && typeof host.all === 'function') {
      host.all().forEach((plugin) => {
        try {
          if (typeof host.isEnabled === 'function' && !host.isEnabled(plugin)) return;
          if (typeof plugin.stop === 'function') plugin.stop();
        } catch (e) {}
      });
    }
    const themeel = document.getElementById('yapplus-active-theme');
    if (themeel) themeel.remove();
    injected.forEach((key) => {
      try {
        delete window[key];
      } catch (e) {}
    });
    injected = [];
    ['YapPlusAssets', '__yapplusteardowns', '__yapplusunload'].forEach((key) => {
      try {
        delete window[key];
      } catch (e) {}
    });
    if (madeelectron) {
      try {
        delete window.electronAPI;
      } catch (e) {}
    }
    window.__yapplusweb = false;
  }

  async function doupdate() {
    const listing = await getlisting();
    if (!listing) {
      return { success: false, error: 'could not fetch file list from github' };
    }
    const entries = toentries(listing).filter((f) =>
      pluginpattern.test(f.path) || themepattern.test(f.path) || assetpattern.test(f.path) || f.path === aliaspath
    );
    let updated = 0;
    const failed = [];

    for (const entry of entries) {
      const key = entry.sha || entry.path;
      const cached = store.text[key] !== undefined || store.assets[key] !== undefined;
      if (cached && store.manifest[entry.path] === entry.sha) continue;

      try {
        if (assetpattern.test(entry.path)) await getasset(entry);
        else await gettext(entry);
        store.manifest[entry.path] = entry.sha;
        updated++;
      } catch (e) {
        failed.push(entry.path);
      }
    }
    for (const path of Object.keys(store.manifest)) {
      if (path in listing) continue;
      const key = store.manifest[path] || path;
      delete store.text[key];
      delete store.assets[key];
      delete store.manifest[path];
    }

    persist();
    return { success: true, count: updated, failed };
  }

  try {
    window.__yapplusteardowns = [];
    window.__yapplusunload = () => {
      unload();
      note(`awww, sad to see you go! unless you're unloading to update!`, false);
    };

    const saved = readsaved();
    Object.keys(saved.text || {}).forEach((key) => {
      if (!(key in store.text)) store.text[key] = saved.text[key];
    });
    Object.keys(saved.assets || {}).forEach((key) => {
      if (!(key in store.assets)) store.assets[key] = saved.assets[key];
    });
    Object.keys(saved.manifest || {}).forEach((key) => {
      if (!(key in store.manifest)) store.manifest[key] = saved.manifest[key];
    });
    if (saved.etag) store.etag = saved.etag;

    const listing = await getlisting();
    if (listing) store.manifest = listing;
    const tree = toentries(store.manifest);
    if (!tree.length) throw new Error('could not get the file list. github may be rate limiting you for a few min.');
    const pluginentries = tree.filter((f) => pluginpattern.test(f.path)).sort((a, b) => byname(a.path, b.path));
    const themeentries = tree.filter((f) => themepattern.test(f.path));
    const assetentries = tree.filter((f) => assetpattern.test(f.path));
    const failed = [];
    const themes = {};
    const assets = {};

    const loaded = await Promise.all([
      Promise.all(
        assetentries.map(async (entry) => {
          try {
            const name = entry.path.slice(7);
            const url = await getasset(entry);
            const stem = name.replace(/\.[^.]+$/, '');
            filecache[name] = url;
            assets[name] = url;
            assets[stem] = url;
            assets[stem.toLowerCase()] = url;
          } catch (e) {
            failed.push(entry.path);
          }
        })
      ),
      Promise.all(
        themeentries.map(async (entry) => {
          try {
            themes[entry.path.slice(7)] = await gettext(entry);
          } catch (e) {
            failed.push(entry.path);
          }
        })
      ),
      Promise.all(
        pluginentries.map(async (entry) => {
          try {
            return await gettext(entry);
          } catch (e) {
            failed.push(entry.path);
            return null;
          }
        })
      ),
      getaliases(tree)
    ]);

    const sources = loaded[2].filter((s) => s !== null);
    if (!sources.length) throw new Error('no plugins could be loaded. github may be rate limiting you for a few min.');
    persist();

    Object.entries(loaded[3]).forEach(([key, file]) => {
      if (filecache[file]) assets[key] = filecache[file];
    });
    window.YapPlusAssets = assets;

    if (!window.electronAPI) {
      madeelectron = true;
      window.electronAPI = {
        getPlugins: async () => sources.join('\n'),
        getAsset: async (name) => filecache[name] || null,
        getThemes: async () => themes,
        getPreloadPath: () => '',
        update: async () => doupdate(),
        restartApp: () => location.reload(),
        saveCustomPlugin: async () => ({ success: false, error: 'not supported in the web version' }),
        openExternal: async (url) => {
          window.open(url, '_blank', 'noopener');
          return { success: true };
        }
      };
    }

    try {
      const savedtheme = localStorage.getItem('yapplus.activeTheme');
      if (savedtheme && themes[savedtheme]) {
        let el = document.getElementById('yapplus-active-theme');
        if (!el) {
          el = document.createElement('style');
          el.id = 'yapplus-active-theme';
          document.head.appendChild(el);
        }
        el.textContent = themes[savedtheme];
      }
    } catch (e) {}

    const before = new Set(Object.getOwnPropertyNames(window));
    try {
      runcode(sources.join('\n'));
    } finally {
      (async () => {
        try {
          const res = await fetch(rawbase + 'forceupdates?t=' + Date.now(), { cache: 'no-store' });
          if (!res.ok) return;
          const data = await res.json();
          if (!data || typeof data !== 'object') return;
          let forceepoch = Number(data.epoch);
          if (!Number.isFinite(forceepoch) || forceepoch <= 0) {
            const parsed = Date.parse(data.updatedAt);
            if (!Number.isFinite(parsed) || parsed <= 0) return;
            forceepoch = parsed;
          }
          const lastapplied = Number(localStorage.getItem('yapplus.web.forceupdate') || '0');
          if (Number.isFinite(lastapplied) && forceepoch <= lastapplied) return;
          if (window.electronAPI && window.electronAPI.update) {
            const result = await window.electronAPI.update();
            if (result && result.success) {
              localStorage.setItem('yapplus.web.forceupdate', String(forceepoch));
              if (result.count > 0) {
                note('Yap++ has updated, Relaunch for them to take effect :D');
              }
            }
          }
        } catch (e) {}
      })();
    }
    injected = Object.getOwnPropertyNames(window).filter((key) => !before.has(key));

    let msg = 'Welcome to yap++ web!! You should have like (' + sources.length + ' plugins now)';
    if (failed.length) msg += ' - skipped ' + failed.length + ' that failed: ' + failed.join(', ');
    note(msg, failed.length > 0);
    if (failed.length) console.warn('Noo! some plugins didnt load or like we skipped em:', failed);
  } catch (e) {
    unload();
    note('Yap++ web FAILED... ' + (e && e.message ? e.message : e), true);
  }
})();
