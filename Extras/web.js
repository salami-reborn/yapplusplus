(async () => {
  if (window.__yapplusweb) return;
  window.__yapplusweb = true;
  const rawbase = "https://raw.githubusercontent.com/salami-reborn/yapplusplus/main/";
  const cache = {};
  const knownassets = new Set();
  function note(msg, bad) {
    try {
      const t = document.createElement("div");
      t.textContent = msg;
      t.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#1e1f22;border:1px solid " + (bad ? "#ff4b4b" : "#e27ed3") + ";color:#dbdee1;padding:8px 14px;border-radius:8px;font:13px sans-serif;z-index:2147483647;max-width:90vw;";
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 4e3);
    } catch (e) {}
  }
  async function gettext(path) {
    const r = await fetch(rawbase + path);
    if (!r.ok) throw new Error(path + " returned " + r.status);
    return r.text();
  }
  function todataurl(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
  }
  async function getasset(name) {
    const file = String(name || "").replace(/^assets\//i, "");
    if (cache[file]) return cache[file];
    const lower = Object.keys(cache).find(k => k.toLowerCase() === file.toLowerCase());
    if (lower) return cache[lower];
    if (!knownassets.has(file)) {
      const hit = Array.from(knownassets).find(k => k.toLowerCase() === file.toLowerCase() || k.replace(/\.[^.]+$/, "").toLowerCase() === file.replace(/\.[^.]+$/, "").toLowerCase());
      if (!hit) return null;
      return getasset(hit);
    }
    try {
      const r = await fetch(rawbase + "assets/" + file);
      if (!r.ok) {
        console.warn("asset " + file + " said sum allong the lines of " + r.status);
        return null;
      }
      cache[file] = await todataurl(await r.blob());
      return cache[file];
    } catch (e) {
      console.warn("asset " + file + " did not work man why", e);
      return null;
    }
  }
  function normname(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  function findfile(file) {
    const want = normname(file);
    if (cache[file]) return file;
    return Object.keys(cache).find(k => normname(k) === want) || null;
  }
  function fuzzyfile(key) {
    const k = normname(key);
    if (k.length < 3) return null;
    let best = null;
    let bestscore = 0;
    knownassets.forEach(file => {
      const s = normname(file.replace(/\.[^.]+$/, ""));
      let score = 0;
      let shared = 0;
      while (shared < k.length && shared < s.length && k[shared] === s[shared]) shared++;
      if (s === k) score = 100;
      else if (s.startsWith(k) || k.startsWith(s)) score = 80;
      else if (s.endsWith(k) || k.endsWith(s)) score = 75;
      else if (s.includes(k) || k.includes(s)) score = 65;
      else if (shared >= 4) score = 50;
      else if (s.slice(-4) === k.slice(-4)) score = 40;
      if (score > bestscore) {
        bestscore = score;
        best = file;
      }
    });
    return bestscore >= 40 ? best : null;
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
      const s = document.createElement("script");
      s.textContent = code;
      document.documentElement.appendChild(s);
      s.remove();
    }
  }
  try {
    const manifest = JSON.parse(await gettext("manifest.json"));
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
      throw new Error("githubs manifest is corrupted pls screenshot this and send it to me in a dm");
    }
    const paths = Object.keys(manifest);
    const pluginpaths = paths.filter(p => /^plugins\/[^\/]+\.js$/.test(p)).sort(byname);
    const themepaths = paths.filter(p => /^themes\/[^\/]+\.css$/.test(p));
    const assetpaths = paths.filter(p => /^assets\/[^\/]+\.(png|jpe?g|gif|webp|svg)$/i.test(p));
    assetpaths.forEach(p => knownassets.add(p.slice(7)));
    const assets = {};
    const themes = {};
    const loaded = await Promise.all([
      Promise.all(assetpaths.map(async p => {
        const file = p.slice(7);
        const url = await getasset(file);
        if (!url) return;
        cache[file] = url;
        const stem = file.replace(/\.[^.]+$/, "");
        assets[file] = url;
        assets[stem] = url;
        assets[stem.toLowerCase()] = url;
      })),
      Promise.all(themepaths.map(async p => {
        try {
          themes[p.slice(7)] = await gettext(p);
        } catch (e) {}
      })),
      Promise.all(pluginpaths.map(p => gettext(p)))
    ]);
    const sources = loaded[2];
    const wantedkeys = new Set();
    sources.forEach(src => {
      const clean = String(src || "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      for (const m of clean.matchAll(/\bA\.([A-Za-z_$][\w$]*)/g)) wantedkeys.add(m[1]);
      for (const m of clean.matchAll(/YapPlusAssets\s*(?:\.([A-Za-z_$][\w$]*)|\[\s*["']([^"']+)["']\s*\])/g)) wantedkeys.add(m[1] || m[2]);
    });
    const clientmap = {};
    try {
      const clientsrc = await gettext("html/client.html");
      const block = String(clientsrc).match(/assetFiles\s*=\s*\{([\s\S]*?)\}/);
      if (block) {
        for (const m of block[1].matchAll(/([A-Za-z_$][\w$]*)\s*:\s*["']([^"']+)["']/g)) clientmap[m[1]] = m[2];
      }
    } catch (e) {}
    wantedkeys.forEach(key => {
      if (assets[key]) return;
      const mapped = clientmap[key] ? findfile(clientmap[key]) : null;
      const hit = mapped || findfile(key) || fuzzyfile(key);
      if (hit && cache[hit]) assets[key] = cache[hit];
    });
    if (!sources.length) throw new Error("no plugins found, thats strange. you're probs rate limited for a few min by github.");
    window.YapPlusAssets = assets;
    if (!window.electronAPI) {
      window.electronAPI = {
        getPlugins: async () => sources.join("\n"),
        getAsset: async name => cache[name] || await getasset(name),
        getThemes: async () => themes,
        getPreloadPath: () => "",
        update: async () => ({ success: false, error: "outdated. pls run the script again to use the latest version" }),
        restartApp: () => location.reload(),
        saveCustomPlugin: async () => ({ success: false, error: "not supported in the web version" }),
        openExternal: async url => {
          window.open(url, "_blank", "noopener");
          return { success: true };
        }
      };
    }
    try {
      const saved = localStorage.getItem("yapplus.activeTheme");
      if (saved && themes[saved]) {
        let el = document.getElementById("yapplus-active-theme");
        if (!el) {
          el = document.createElement("style");
          el.id = "yapplus-active-theme";
          document.head.appendChild(el);
        }
        el.textContent = themes[saved];
      }
    } catch (e) {}
    runcode(sources.join("\n"));
    note("Welcome to yap++ web!! You should have like (" + sources.length + " files now ranging from js to css to html)", false);
  } catch (e) {
    window.__yapplusweb = false;
    note("Yap++ web FAILED... " + (e && e.message ? e.message : e), true);
  }
})();
