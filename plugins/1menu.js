(function () {
  if (window.__yapplusmenuinstalled) return;
  window.__yapplusmenuinstalled = true;
  const navid = 'yapplus-nav-button';
const navaboutid = 'yapplus-nav-about-button';
  const navsettingsid = 'yapplus-nav-settings-button';
  const navthemesid = 'yapplus-nav-themes-button';
  const navcustomid = 'yapplus-nav-custom-button';
  const panelid = 'yapplus-panel';
  const settingspanelid = 'yapplus-plugin-settings-panel';
  const themespanelid = 'yapplus-themes-panel';
  const custompanelid = 'yapplus-custom-plugins-panel';
const aboutpanelid = 'yapplus-about-panel';
  const devkey = 'yapplus.devmode';
  const customkey = 'yapplus.customplugins';

  const customset = new Set();
  const customruns = new Map();
  let customnavbtn = null;

  const style = document.createElement('style');
  style.textContent = `
    #${navid}, #${navsettingsid}, #${navthemesid}, #${navcustomid}, #${navaboutid} { display: flex; align-items: center; gap: 8px; color: #e27ed3; }
    #${navid} svg, #${navsettingsid} svg, #${navthemesid} svg, #${navcustomid} svg, #${navaboutid} svg { width: 18px; height: 18px; }
    #${panelid}, #${settingspanelid}, #${themespanelid}, #${custompanelid}, #${aboutpanelid} { padding: 28px 40px; color: #dbdee1; line-height: 1.5; }
    #${panelid} h2, #${settingspanelid} h2, #${themespanelid} h2, #${custompanelid} h2 { margin: 0 0 18px; font-size: 20px; color: #fff; }
    #${panelid} a, #${settingspanelid} a, #${themespanelid} a, #${custompanelid} a { color: #e27ed3; text-decoration: none; }
    #${panelid} a:hover, #${settingspanelid} a:hover, #${themespanelid} a:hover, #${custompanelid} a:hover { text-decoration: underline; }
    .yp-section { margin-bottom: 24px; }
    .yp-section h3 { font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #b5bac1; margin: 0 0 10px; }
    .yp-switch { position: relative; display: inline-block; width: 40px; height: 22px; flex-shrink: 0; }
    .yp-switch input { opacity: 0; width: 0; height: 0; }
    .yp-slider { position: absolute; inset: 0; background: #4e5058; border-radius: 22px; transition: background .15s; cursor: pointer; }
    .yp-slider::before { content: ""; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px; background: #fff; border-radius: 50%; transition: transform .15s; }
    .yp-switch input:checked + .yp-slider { background: #e27ed3; }
    .yp-switch input:checked + .yp-slider::before { transform: translateX(18px); }
    .yp-plugin-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #2b2d31; }
    .yp-plugin-row:last-child { border-bottom: none; }
    .yp-plugin-name { font-weight: 600; color: #fff; }
    .yp-plugin-desc { font-size: 12px; color: #949ba4; margin-top: 2px; }
    .yp-row-actions { display: flex; align-items: center; gap: 12px; }
    .yp-btn { background: #e27ed3; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; font-size: 14px; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
    .yp-switch, .yp-gear-btn, .yp-nav-btn, .yp-tab { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
    .yp-btn:disabled { background: #4e5058; cursor: default; }
    .yp-btn-gray { background: #4e5058; }
    .yp-btn-danger { background: #ff4b4b; }
    .yp-code { width: 100%; background: #1e1f22; border: 1px solid #3f4147; border-radius: 6px; color: #dbdee1; padding: 8px 10px; font-size: 13px; font-family: monospace; outline: none; box-sizing: border-box; resize: vertical; line-height: 1.5; }
    .yp-input { width: 100%; background: #1e1f22; border: 1px solid #3f4147; border-radius: 6px; color: #dbdee1; padding: 8px 10px; font-size: 14px; outline: none; box-sizing: border-box; }
    .yp-type-tag { display: inline-flex; align-items: center; gap: 5px; background: #2b2d31; border: 1px solid #3f4147; border-radius: 6px; padding: 4px 8px; font-size: 12px; color: #dbdee1; margin: 3px; }
    .yp-type-tag button { background: none; border: none; color: #949ba4; cursor: pointer; font-size: 14px; line-height: 1; padding: 0; display: flex; align-items: center; }
    .yp-type-tag button:hover { color: #ff4b4b; }
    .yp-tags-wrap { display: flex; flex-wrap: wrap; margin-bottom: 8px; min-height: 32px; }
    .yp-search-wrap { position: relative; margin-bottom: 20px; }
    .yp-search-wrap svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: #949ba4; }
    .yp-search-wrap input { padding-left: 36px; }
    .yp-theme-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #2b2d31; }
    .yp-theme-info { display: flex; align-items: center; gap: 12px; }
    .yp-theme-icon { color: #949ba4; display: flex; }
    .yp-theme-icon svg { width: 20px; height: 20px; }
    .yp-theme-name { font-weight: 600; color: #fff; text-transform: capitalize; }
    .yp-theme-swatches { display: flex; gap: 6px; margin-left: 14px; flex-shrink: 0; }
    .yp-theme-swatch { width: 12px; height: 12px; border-radius: 3px; border: 1px solid rgba(255,255,255,0.12); flex-shrink: 0; }
    .yp-gear-btn { background: none; border: none; color: #949ba4; cursor: pointer; padding: 4px; display: flex; align-items: center; border-radius: 4px; transition: color .15s, background .15s; }
    .yp-gear-btn:hover { color: #e27ed3; background: #2b2d31; }
    .yp-gear-btn svg { width: 18px; height: 18px; display: block; }
    .yp-modal-overlay { position: fixed; inset: 0; z-index: 99999; background: rgba(0,0,0,.6); display: flex; align-items: center; justify-content: center; backdrop-filter: blur(2px); }
    .yp-modal-card { background: #141519; border: 1px solid #2b2d31; border-radius: 12px; width: 480px; max-width: 90vw; max-height: 80vh; overflow-y: auto; box-shadow: 0 16px 48px rgba(0,0,0,.5); }
    .yp-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #2b2d31; position: sticky; top: 0; background: #141519; z-index: 1; }
    .yp-modal-title { font-size: 16px; font-weight: 700; color: #fff; margin: 0; }
    .yp-modal-close { background: none; border: none; color: #949ba4; cursor: pointer; padding: 4px; display: flex; align-items: center; border-radius: 4px; }
    .yp-modal-close:hover { color: #fff; background: #2b2d31; }
    .yp-modal-close svg { width: 20px; height: 20px; display: block; }
    .yp-modal-body { padding: 20px; }
    .yp-modal-body .yp-section:last-child { margin-bottom: 0; }
  `;
  document.head.appendChild(style);

  const SVGS = {
    plugins: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-scroll preview-icon"><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/></svg>`,
    settings: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 17H5"/><path d="M19 7h-9"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>`,
    theme: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-paintbrush preview-icon"><path d="m14.622 17.897-10.68-2.913"/><path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z"/><path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15"/></svg>`,
    search: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>`,
    palette: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"/><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/></svg>`,
    code: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    gear: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>`,
    close: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`
  };

  function isdev() {
    try { return localStorage.getItem(devkey) === '1'; } catch (e) { return false; }
  }

  function setdev(on) {
    try { localStorage.setItem(devkey, on ? '1' : '0'); } catch (e) {}
  }

  function readcustom() {
    try {
      const raw = JSON.parse(localStorage.getItem(customkey) || '[]');
      return Array.isArray(raw) ? raw.filter((item) => item && typeof item.key === 'string' && typeof item.code === 'string') : [];
    } catch (e) {
      return [];
    }
  }

  function writecustom(list) {
    try {
      localStorage.setItem(customkey, JSON.stringify(list));
      return true;
    } catch (e) {
      return false;
    }
  }

  function reloadpage() {
    location.reload();
  }

  function updatecustomnav() {
    if (customnavbtn) customnavbtn.style.display = isdev() ? 'flex' : 'none';
  }

  function runsource(code, label) {
    let failure = null;
    function onerror(ev) {
      if (!failure) failure = ev.error || new Error(ev.message);
    }
    window.addEventListener('error', onerror);
    try {
      const script = document.createElement('script');
      script.textContent = code + '\n//# sourceURL=yapplus-custom-' + label + '.js';
      (document.head || document.documentElement).appendChild(script);
      script.remove();
    } finally {
      window.removeEventListener('error', onerror);
    }
    if (failure) throw failure;
  }

  function loadentry(entry, enable) {
    const host = window.PluginHost;
    if (!host || typeof host.all !== 'function' || typeof host.register !== 'function') {
      throw new Error('PluginHost API is unavailable.');
    }
    const before = new Set(host.all());
    runsource(entry.code, entry.key);
    const added = host.all().filter((plugin) => !before.has(plugin));
    if (!added.length) {
      throw new Error('no. you need to add pluginhost.register() stupib');
    }
    added.forEach((plugin) => customset.add(plugin));
    customruns.set(entry.key, added);
    if (enable && typeof host.setEnabled === 'function' && typeof host.isEnabled === 'function') {
      added.forEach((plugin) => {
        if (!host.isEnabled(plugin)) host.setEnabled(plugin, true);
      });
    }
    return added;
  }

  function loadsaved() {
    readcustom().forEach((entry) => {
      if (customruns.has(entry.key)) return;
      try {
        loadentry(entry, false);
      } catch (e) {
        console.error('[Yap++ Custom Plugins] ' + entry.key + ' failed to load', e);
      }
    });
  }

  function deleteentry(key) {
    const host = window.PluginHost;
    const plugins = customruns.get(key) || [];
    plugins.forEach((plugin) => {
      try {
        if (host.isEnabled(plugin)) host.setEnabled(plugin, false);
      } catch (e) {}
      ['unregister', 'remove', 'unload'].forEach((name) => {
        if (typeof host[name] === 'function') {
          try { host[name](plugin); } catch (e) {}
        }
      });
    });
    customruns.delete(key);
    writecustom(readcustom().filter((entry) => entry.key !== key));
  }
  const PLUGIN_SETTINGS = {
    filenamedisguiser: { title: 'Filename Disguiser', render: renderFdSettings },
    custombackground: { title: 'Custom Background', render: renderBgSettings },
    customtheme: { title: 'Custom Theme', render: renderCustomThemeSettings },
    customfont: { title: 'Custom Font', render: renderFontSettings },
    yaplay: { title: 'Yaplay', render: renderYaplaySettings },
    signature: { title: 'Signature', render: renderSignatureSettings },
    fontchanger: { title: 'Message Font Changer', render: renderFontChangerSettings },
    incrediblygay: { title: 'Incredibly Gay', render: renderGaySettings },
  };

  function renderCustomThemeSettings(body) {
    body.innerHTML = `
      <div class="yp-field">
        <label style="display:block;margin-bottom:6px;font-weight:600;">Custom Theme CSS</label>
        <textarea id="ypp-ct-themecss" rows="8" placeholder=".app { background-color: #1a1b26 !important; }&#10;body { color: #c0caf5 !important; }&#10;a { color: #7aa2f7 !important; }&#10; &#10;You can also set a custom background here, but then you'd spend an hour trying to do that, which you couldve done in 10 seconds using the custombg plugin, what's wrong with you?" style="width:100%;background:#1e1f22;border:1px solid #3f4147;border-radius:6px;color:#dbdee1;padding:8px 10px;font-size:13px;font-family:monospace;outline:none;box-sizing:border-box;resize:vertical;line-height:1.5;"></textarea>
      </div>
    `;
    const cssinput = body.querySelector('#ypp-ct-themecss');
    if (cssinput && window.customtheme) {
      cssinput.value = window.customtheme.getThemeCss();
      cssinput.addEventListener('input', () => window.customtheme.setThemeCss(cssinput.value));
    }
  }

   function renderGaySettings(body) {
    const key = 'yapplus.incrediblygay.sign';
    body.innerHTML = `
      <label style="display:flex;justify-content:space-between;gap:12px;align-items:center;font-weight:600;">
        Sign messages with STAY GAY AND SLAY
        <input type="checkbox">
      </label>
    `;
    const input = body.querySelector('input');
    input.checked = localStorage.getItem(key) !== '0';
    input.addEventListener('change', () => localStorage.setItem(key, input.checked ? '1' : '0'));
  }

  function renderFontChangerSettings(body) {
    const api = window.fontchanger;
    const fonts = api ? api.getFonts() : [];
    const current = api ? api.getFont() : 'bold_sans';
    const appBg = getComputedStyle(document.querySelector('.app, .main') || document.body).backgroundColor || '#1e1f22';
    const textColor = getComputedStyle(document.body).color || '#dbdee1';

    body.innerHTML = `
      <div class="yp-field">
        <label style="display:block;margin-bottom:6px;font-weight:600;">Font Style</label>
        <select id="yp-fc-select" style="display:block !important;width:100% !important;height:38px !important;min-height:38px !important;flex-shrink:0 !important;line-height:1.4 !important;padding:8px 12px !important;box-sizing:border-box !important;border-radius:8px;border:1px solid rgba(255,255,255,0.14);background-color:${appBg};color:${textColor};font-size:14px;outline:none;cursor:pointer;">
          ${fonts.map(f => `<option value="${f.key}" style="background-color:${appBg};color:${textColor};" ${f.key === current ? 'selected' : ''}>${f.name}</option>`).join('')}
        </select>
      </div>
      <div class="yp-field" style="margin-top:12px;">
        <label style="display:block;margin-bottom:6px;font-weight:600;">Preview</label>
        <div id="yp-fc-preview" style="padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);background-color:${appBg};color:${textColor};font-size:14px;word-break:break-word;">
          ${api ? api.preview('Yeah man, Salami is just so handsome and humble', current) : 'Yeah man, Salami is just so handsome and humble'}
        </div>
      </div>
    `;

    const select = body.querySelector('#yp-fc-select');
    const preview = body.querySelector('#yp-fc-preview');
    if (select && api) {
      select.addEventListener('change', () => {
        api.setFont(select.value);
        if (preview) preview.textContent = api.preview('Yeah man, Salami is just so handsome and humble', select.value);
      });
    }
  }

  function closePluginModal() {
    const overlay = document.getElementById('yapplus-plugin-modal');
    if (overlay) overlay.remove();
  }

  function openPluginSettings(plugin) {
    const cfg = PLUGIN_SETTINGS[plugin.id];
    if (!cfg) return;
    closePluginModal();
    const overlay = document.createElement('div');
    overlay.id = 'yapplus-plugin-modal';
    overlay.className = 'yp-modal-overlay';
    const card = document.createElement('div');
    card.className = 'yp-modal-card';
    card.innerHTML = `
      <div class="yp-modal-header">
        <h3 class="yp-modal-title">${plugin.name} Settings</h3>
        <button class="yp-modal-close" title="Close">${SVGS.close}</button>
      </div>
      <div class="yp-modal-body"></div>
    `;
    overlay.appendChild(card);
    const body = card.querySelector('.yp-modal-body');
    card.querySelector('.yp-modal-close').addEventListener('click', closePluginModal);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closePluginModal(); });
    const escHandler = (e) => { if (e.key === 'Escape') { closePluginModal(); document.removeEventListener('keydown', escHandler); } };
    document.addEventListener('keydown', escHandler);
    document.body.appendChild(overlay);
    cfg.render(body);
  }

  function buildpluginspanel() {
    const p = document.createElement('div');
    p.id = panelid;
    p.innerHTML = `
      <div class="yp-section">
        <h3>Plugins</h3>
        <div style="display:flex;gap:8px;margin-bottom:10px;align-items:center;">
          <input type="text" id="yp-plugin-search" class="yp-input" placeholder="Search plugins..." style="flex:1;margin-bottom:0;">
          <select id="yp-plugin-filter" class="yp-input" style="width:auto;min-width:120px;margin-bottom:0;cursor:pointer;">
            <option value="all">All</option>
            <option value="enabled">Enabled</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
        <div id="yapplus-plugin-list"></div>
      </div>
    `;
    const list = p.querySelector('#yapplus-plugin-list');
    const searchInput = p.querySelector('#yp-plugin-search');
    const filterSelect = p.querySelector('#yp-plugin-filter');
    searchInput?.addEventListener('input', render);
    filterSelect?.addEventListener('change', render);
    function render() {
      const query = (searchInput?.value || '').trim().toLowerCase();
      const filter = filterSelect?.value || 'all';
      list.innerHTML = '';
      window.PluginHost.all().forEach(plugin => {
        if (customset.has(plugin)) return;
        const enabled = window.PluginHost.isEnabled(plugin);
        if (filter === 'enabled' && !enabled) return;
        if (filter === 'disabled' && enabled) return;
        if (query) {
          const hay = `${plugin.name || ''} ${plugin.description || ''} ${plugin.id || ''}`.toLowerCase();
          if (!hay.includes(query)) return;
        }
        const row = document.createElement('div');
        row.className = 'yp-plugin-row';
        const info = document.createElement('div');
        info.innerHTML = `<div class="yp-plugin-name">${plugin.name}</div><div class="yp-plugin-desc">${plugin.description || ''}</div>`;
        const status = window.PluginHost.getStatus ? window.PluginHost.getStatus(plugin) : { state: window.PluginHost.isEnabled(plugin) ? 'enabled' : 'disabled' };
        const statusline = document.createElement('div');
        statusline.style.cssText = 'font-size:11px;color:#949ba4;margin-top:3px;';
        statusline.textContent = status.error ? `${status.state}: ${status.error}` : status.state;
        info.appendChild(statusline);
        const actions = document.createElement('div');
        actions.className = 'yp-row-actions';
        if (PLUGIN_SETTINGS[plugin.id]) {
          const gear = document.createElement('button');
          gear.className = 'yp-gear-btn';
          gear.innerHTML = SVGS.gear;
          gear.title = 'Plugin settings';
          gear.addEventListener('click', (e) => { e.stopPropagation(); openPluginSettings(plugin); });
          actions.appendChild(gear);
        }
        const label = document.createElement('label');
        label.className = 'yp-switch';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = window.PluginHost.isEnabled(plugin);
        const slider = document.createElement('span');
        slider.className = 'yp-slider';
        label.appendChild(input);
        label.appendChild(slider);
        input.addEventListener('change', () => { window.PluginHost.setEnabled(plugin, input.checked); });
        actions.appendChild(label);
        if (status.state === 'error') {
          const retry = document.createElement('button');
          retry.className = 'yp-btn yp-btn-gray';
          retry.textContent = 'Retry';
          retry.addEventListener('click', () => window.PluginHost.restart(plugin));
          actions.appendChild(retry);
        }
        row.appendChild(info);
        row.appendChild(actions);
        list.appendChild(row);
      });
    }
    render();
    window.PluginHost.onChange(render);

    return p;
  }

  function buildaboutpanel() {
    const p = document.createElement('div');
    p.id = aboutpanelid;
    p.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <h1><svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon preview-icon"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg> Yap++</h1>
          <h2>The <b>Cutest</b> Client mod for yapper</h2>
          <h3 style="color: #ff6b6b;"> <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-certificate preview-icon"><path d="M12 10H6"/><path d="m20.69 15.479 1.29 4.88a.5.5 0 01-.698.591l-1.843-.849a1 1 0 00-.879.001l-1.846.85a.5.5 0 01-.692-.593l1.29-4.88"/><path d="M22 6.675V6a2 2 0 00-2-2H4a2 2 0 00-2 2v12a2 2 0 002 2h8"/><path d="M6 14h4"/><circle cx="19" cy="13" r="3"/></svg> Version: U007.5</h3>
          <a href="https://github.com/salami-reborn/yapplusplus"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-search-code preview-icon"><path d="m13 13.5 2-2.5-2-2.5"/><path d="m21 21-4.3-4.3"/><path d="M9 8.5 7 11l2 2.5"/><circle cx="11" cy="11" r="8"/></svg> View the source code here!</a>
        </div>
      </div>
      <hr><p></p>
      <div class="yp-section">
        <p> </p>
        <h3>About</h3>
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px; border-radius: 12px; background: #222329; border: 1px solid rgba(255, 107, 240, 0.25);">
          <div style="flex: 1 1 260px; min-width: 0;">
            <h3 style="margin: 0 0 8px 0;">Thank you for using Yap++ <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-heart preview-icon"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/></svg></h3>
            <p>Yapper: <b>salami</b></p>
            <p>YouTube: <a href="https://www.youtube.com/@sedesuu" target="_blank">@sedesuu</a></p>
            <p>Discord: <a href="https://discord.com/users/1384802116106719384" target="_blank">.salamidev</a></p>
            <p>Massive shoutout to <b>All</b> of our Devs and Contributors too! You can identify them with the pink shield badge.</p>
          </div>
          <img referrerpolicy="no-referrer" src="${(() => {
            const gifs = [
              'https://static.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/21/e6/92nJmJ5IAW7VH7tV0T.webp',
              'https://static.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/80/6c/TNvPZ2mWqchlFfrdi1cR.webp',
              'https://static.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/32/94/lNPsi6mib6VMMu.webp',
              'https://static.klipy.com/ii/925f17378dd1893b674a723c07535afe/6b/23/iDGQ7F9S.webp',
              'https://static.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/e7/80/Z0Q0gsEWlgzqqRS.webp',
            ];
            window._ypMenuGifIdx = ((window._ypMenuGifIdx ?? -1) + 1) % gifs.length;
            return gifs[window._ypMenuGifIdx];
          })()}" onerror="this.onerror=null;this.src='https://static.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/21/e6/92nJmJ5IAW7VH7tV0T.webp'" alt="thank you" style="flex: 0 0 auto; width: 120px; max-width: 100%; height: auto; border-radius: 10px; margin-left: auto;">
        </div>
        <p> </p>
        <hr><p></p>
        <p> </p>
        <div class="yp-section">
          <h3>Ethics</h3>
          <p>Yap++ Does <b>not</b> Save, Distribute, Or maliciously use your login tokens/login information. It's approved by @Antic! <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-check preview-icon"><circle cx="12" cy="12" r="10"/><path d="m16 9-5.5 5.5L8 12"/></svg></p>
        </div>
      </div>
</div>
    `;
    return p;
  }
  function builddevsection() {
    const section = document.createElement('div');
    section.className = 'yp-section';
    section.innerHTML = `
      <h3>Developer Mode</h3>
      <p style="font-size:12px;color:#949ba4;margin:0 0 10px;">Lets you paste your own plugins. They run with full access to the page, so only add code you wrote or fully trust.</p>
      <div class="yp-plugin-row">
        <div>
          <div class="yp-plugin-name">Developer mode</div>
          <div class="yp-plugin-desc">Shows the customplugin box and the Custom Plugins tab.</div>
        </div>
        <label class="yp-switch">
          <input type="checkbox" id="yp-dev-switch">
          <span class="yp-slider"></span>
        </label>
      </div>
      <div id="yp-dev-box" style="display:none;margin-top:14px;">
        <p style="font-size:12px;color:#949ba4;margin:0 0 6px;">customplugin</p>
        <textarea id="yp-dev-code" class="yp-code" rows="12" spellcheck="false" placeholder="window.PluginHost.register({ id: '676767', name: 'testing', description: 'hi this is my very cool plugin (credits: @skibidilarp)', start() {}, stop() {} });"></textarea>
        <div style="display:flex;align-items:center;gap:10px;margin-top:10px;">
          <button id="yp-dev-add" class="yp-btn">Add plugin</button>
          <button id="yp-dev-reload" class="yp-btn yp-btn-gray">Reload</button>
          <span id="yp-dev-status" style="font-size:13px;color:#949ba4;"></span>
        </div>
        <div id="yp-dev-troubleshoot" style="margin-top:12px;padding-top:12px;border-top:1px solid #3f4147;display:none;">
          <p style="font-size:12px;color:#e27ed3;margin:0 0 8px;">troubleshoot</p>
          <button id="yp-reset-yappp" class="yp-btn yp-btn-danger" style="width:100%;padding:10px;font-size:13px;">Reset Yap++</button>
          <p id="yp-reset-warning" style="font-size:11px;color:#787a7c;margin-top:6px;text-align:center;display:block;">This will delete every customization you have done on yap++! Including customplugins, customthemes, custombackgrounds, etc. Only use this when troubleshooting an irreversible issue. THIS WILL ALSO UNDO EVERY ONE OF YOUR UPDATES AND GET YOUR VERSION BACK ON THE RELEASE VERSION YOU MANUALLY INSTALLED!!!</p>
        </div>
      </div>
    `;
    const devswitch = section.querySelector('#yp-dev-switch');
    const box = section.querySelector('#yp-dev-box');
    const codeinput = section.querySelector('#yp-dev-code');
    const addbtn = section.querySelector('#yp-dev-add');
    const reloadbtn = section.querySelector('#yp-dev-reload');
    const status = section.querySelector('#yp-dev-status');
    function setstatus(text, color) {
      status.textContent = text;
      status.style.color = color || '#949ba4';
    }
    devswitch.checked = isdev();
    box.style.display = isdev() ? 'block' : 'none';
    devswitch.addEventListener('change', () => {
      if (devswitch.checked && !confirm('Developer mode lets you run UNNOFICIAL plugins that COULD be malicious with full access to your account and messages inside Yappin. Only paste code you wrote or fully trust. Turn it on? PLEASE do not paste random plugins from random people in here.')) {
        devswitch.checked = false;
        return;
      }
      setdev(devswitch.checked);
      box.style.display = devswitch.checked ? 'block' : 'none';
      updatecustomnav();
      if (devswitch.checked) {
        loadsaved();
        setstatus('', '#949ba4');
      } else {
        setstatus('Custom plugins load after you reloads', '#949ba4');
      }
      const troubleshootSection = section.querySelector('#yp-dev-troubleshoot');
      if (troubleshootSection) {
        troubleshootSection.style.display = devswitch.checked ? 'block' : 'none';
      }
    });
    const resetBtn = section.querySelector('#yp-reset-yappp');
    const warningText = section.querySelector('#yp-reset-warning');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const confirmed = confirm([
          'this will delete every customization you have done on yap++!!!!',
          'including customplugins, customthemes, custombackgrounds basically everything D:',
          '',
          'Only use this when troubleshooting an irreversible issue, like broken update system or if handsome humble salami told you to',
          '',
          'THIS WILL ALSO UNDO EVERY ONE OF YOUR UPDATES AND GET YOUR VERSION BACK ON THE RELEASE VERSION YOU MANUALLY INSTALLED!!!'
        ].join('\n'));

        if (!confirmed) return;

        try {
          localStorage.clear();
          sessionStorage.clear();
          const idbCleanup = (async () => {
            try {
              if (window.assetstore && window.assetstore.listAssets) {
                const assets = await window.assetstore.listAssets();
                const removePromises = assets.map(filename => window.assetstore.deleteAsset(filename).catch(() => {}));
                await Promise.all(removePromises);
              }
              if (window.custombackground) {
                try {
                  window.custombackground.setUrl('');
                } catch (e) {}
              }
            } catch (e) {
              console.warn(`indexdb tsundere allert!! DD: (this is bad if you couldn't tell`, e);
            }
          })();
          setTimeout(() => {
            resetBtn.textContent = 'Completed';
            resetBtn.style.background = '#4CAF50';
            warningText.textContent = `Yap++ reset't!! just close and open it up again and you will have your fresh normal yap++:D`;
            warningText.style.color = '#4CAF50';
            setstatus('Done!! :DD', '#4CAF50');
          }, 100);

        } catch (e) {
          resetBtn.textContent = 'Reset FAILLEDD, wait no like actually how did you get this error im so confused';
          resetBtn.style.background = '#ff4b4b';
          warningText.textContent = 'well this was the error:' + (e.message || e);
          warningText.style.color = '#ff4b4b';
          setstatus('make a ticket so i can know about it and fix it :sob:', '#ff4b4b');
        }
      });
    }
    addbtn.addEventListener('click', () => {
      const code = codeinput.value;
      if (!code.trim()) {
        setstatus('YO.. YOU, YOU HAVE LITTERALY NOTHING IN THE TEXTBOX... WHAT ARE WE DOING BRO :sob:;', '#ff4b4b');
        return;
      }
      const entry = { key: 'cp' + Date.now().toString(36), code: code };
      try {
        try {
          new Function(code);
        } catch (e) {
          if (e instanceof SyntaxError) throw e;
        }
        const added = loadentry(entry, true);
        const saved = readcustom();
        saved.push(entry);
        const names = added.map((plugin) => plugin.name || plugin.id).join(', ');
        if (writecustom(saved)) {
          setstatus('Added ' + names + '. Glad to have you making their own plugins on yap++!', '#00ff00');
        } else {
          setstatus('hm.. thats strange. ' + names + ', couldnt get added for some reason.. Are you sure the plugin code even works?', '#ff4b4b');
        }
        codeinput.value = '';
      } catch (e) {
        setstatus('Some additional info, this might be the reason why your plugin couldnt load: ' + (e && e.message ? e.message : e), '#ff4b4b');
      }
    });

    reloadbtn.addEventListener('click', reloadpage);

    return section;
  }
  const alltypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'application/pdf', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'text/plain'];

  function renderFdSettings(body) {
    const sec = document.createElement('div');
    sec.className = 'yp-section';
    sec.innerHTML = `
      <p style="font-size:12px;color:#949ba4;margin:0 0 10px;">Choose which file extensions get randomized on upload.</p>
      <div class="yp-tags-wrap" id="ypp-fd-tags"></div>
      <div style="display:flex;gap:8px;margin-bottom:6px;">
        <input id="ypp-fd-custom" type="text" placeholder="example: image/bmp" autocomplete="off" style="flex:1;background:#1e1f22;border:1px solid #3f4147;border-radius:6px;color:#dbdee1;padding:6px 10px;font-size:13px;outline:none;">
        <button id="ypp-fd-add" style="background:#e27ed3;border:none;border-radius:6px;color:#fff;padding:6px 14px;font-size:13px;font-weight:600;cursor:pointer;">Add type</button>
      </div>
    `;
    body.appendChild(sec);
    const tagswrap = sec.querySelector('#ypp-fd-tags');
    const custominput = sec.querySelector('#ypp-fd-custom');
    const addbtn = sec.querySelector('#ypp-fd-add');
    function gettypes() { return window.filenamedisguiser ? window.filenamedisguiser.getEnabledTypes() : []; }
    function savetypes(arr) { if (window.filenamedisguiser) window.filenamedisguiser.setEnabledTypes(arr); }
    function rendertags() {
      tagswrap.innerHTML = '';
      const enabled = gettypes();
      const allknown = alltypes.concat(enabled.filter(t => !alltypes.includes(t)));
      allknown.forEach(type => {
        const on = enabled.includes(type);
        const tag = document.createElement('span');
        tag.className = 'yp-type-tag';
        tag.style.borderColor = on ? '#e27ed3' : '#3f4147';
        tag.style.color = on ? '#e27ed3' : '#949ba4';
        tag.style.cursor = 'pointer';
        tag.textContent = type;
        tag.addEventListener('click', () => {
          const cur = gettypes();
          savetypes(cur.includes(type) ? cur.filter(t => t !== type) : cur.concat([type]));
          rendertags();
        });
        tagswrap.appendChild(tag);
      });
    }
    rendertags();
    addbtn.addEventListener('click', () => {
      const v = custominput.value.trim().toLowerCase();
      if (!v || !v.includes('/')) return;
      const cur = gettypes();
      if (!cur.includes(v)) savetypes(cur.concat([v]));
      custominput.value = '';
      rendertags();
    });
  }

  function renderBgSettings(body) {
    const sec = document.createElement('div');
    sec.className = 'yp-section';
    sec.innerHTML = `
      <p style="font-size:12px;color:#949ba4;margin:0 0 8px;">You can finally just upload an image now! :D</p>
      <div style="display:flex;gap:8px;margin-bottom:10px;">
        <input id="ypp-bg-url" type="text" placeholder="https://example.com/image.png" autocomplete="off" class="yp-input" style="flex:1;">
        <button id="ypp-bg-upload" class="yp-btn" style="padding:6px 12px;font-size:12px;white-space:nowrap;">Upload Image</button>
        <input id="ypp-bg-file" type="file" accept="image/*" style="display:none;">
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;">
        <span style="font-size:12px;color:#949ba4;">Opacity</span>
        <input id="ypp-bg-opacity" type="range" min="0" max="100" step="1" style="flex:1;">
        <span id="ypp-bg-opacity-val" style="font-size:12px;color:#e27ed3;width:42px;text-align:right;">50%</span>
      </div>
      <p style="font-size:12px;color:#949ba4;margin:12px 0 6px;">Current Server Background (this background will <b>ONLY</b> be used in the server <b>you are currently in</b>)</p>
      <div style="display:flex;gap:8px;margin-bottom:16px;">
        <input id="ypp-bg-server-url" type="text" placeholder="direct image link but for this server's background" autocomplete="off" class="yp-input" style="flex:1;">
        <button id="ypp-bg-server-upload" class="yp-btn" style="padding:6px 12px;font-size:12px;white-space:nowrap;">Upload Image</button>
        <input id="ypp-bg-server-file" type="file" accept="image/*" style="display:none;">
        <button id="ypp-bg-server-save" class="yp-btn" style="padding:6px 12px;font-size:12px;">Done</button>
        <button id="ypp-bg-server-clear" class="yp-btn yp-btn-gray" style="padding:6px 12px;font-size:12px;">Clear</button>
      </div>
      <p style="font-size:12px;color:#949ba4;margin:0 0 6px;display:none;">Custom CSS theme</p>
      <textarea id="ypp-bg-themecss" rows="8" placeholder=".msg-author { color: hotpink !important; }" style="width:100%;background:#1e1f22;border:1px solid #3f4147;border-radius:6px;color:#dbdee1;padding:8px 10px;font-size:13px;font-family:monospace;outline:none;box-sizing:border-box;resize:vertical;line-height:1.5;display:none;"></textarea>
    `;
    body.appendChild(sec);
    const urlinput = sec.querySelector('#ypp-bg-url'); // i had a fucking seizure.
    const opinput = sec.querySelector('#ypp-bg-opacity'); // help pls
    const opval = sec.querySelector('#ypp-bg-opacity-val');
    const cssinput = sec.querySelector('#ypp-bg-themecss');
    const srvinput = sec.querySelector('#ypp-bg-server-url');
    const srvsave = sec.querySelector('#ypp-bg-server-save');
    const srvclear = sec.querySelector('#ypp-bg-server-clear');
    const upbtn = sec.querySelector('#ypp-bg-upload');
    const upfile = sec.querySelector('#ypp-bg-file');
    const srvupbtn = sec.querySelector('#ypp-bg-server-upload');
    const srvupfile = sec.querySelector('#ypp-bg-server-file');
    function readFileAsBase64(file, cb) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        const base64 = result.split(',')[1];
        cb(base64);
      };
      reader.readAsDataURL(file);
    }

    function genFilename(file) {
      const ext = file.name.split('.').pop().toLowerCase() || 'png';
      const ts = Date.now().toString(36);
      const rand = Math.random().toString(36).slice(2, 8);
      return `${ts}-${rand}.${ext}`;
    }
    upbtn.addEventListener('click', () => upfile.click());
    upfile.addEventListener('change', async () => {
      const f = upfile.files?.[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) {
        alert('I have good news and bad news, the bad news is that size DOES indeed matter.. but the good news is that it was too large. (max 5 megabytes)');
        upfile.value = '';
        return;
      }
      upbtn.textContent = 'Uploading…';
      upbtn.disabled = true;
      readFileAsBase64(f, async (base64) => {
        const filename = genFilename(f);
        if (!window.assetstore) {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result;
            urlinput.value = dataUrl;
            if (window.custombackground) window.custombackground.setUrl(dataUrl);
          };
          reader.readAsDataURL(f);
          upbtn.textContent = 'Upload Image';
          upbtn.disabled = false;
          upfile.value = '';
          return;
        }
        const result = await window.assetstore.saveAsset(filename, base64);
        if (result?.success) {
          urlinput.value = result.filename;
          if (window.custombackground) window.custombackground.setUrl(result.filename);
        } else {
          alert('Upload failed: ' + (result?.error || 'unknown'));
        }
        upbtn.textContent = 'Upload Image';
        upbtn.disabled = false;
      });
      upfile.value = '';
    });

    srvupbtn.addEventListener('click', () => srvupfile.click());
    srvupfile.addEventListener('change', async () => {
      const f = srvupfile.files?.[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) {
        alert('Image too large (max 5MB).');
        srvupfile.value = '';
        return;
      }
      srvupbtn.textContent = 'Uploading…';
      srvupbtn.disabled = true;
      readFileAsBase64(f, async (base64) => {
        const filename = genFilename(f);
        if (!window.assetstore) {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = reader.result;
            srvinput.value = dataUrl;
            if (window.custombackground && window.custombackground.setServerUrl) {
              window.custombackground.setServerUrl(null, dataUrl);
            }
          };
          reader.readAsDataURL(f);
          srvupbtn.textContent = 'Upload Image';
          srvupbtn.disabled = false;
          srvupfile.value = '';
          return;
        }
        const result = await window.assetstore.saveAsset(filename, base64);
        if (result?.success) {
          srvinput.value = result.filename;
          if (window.custombackground && window.custombackground.setServerUrl) {
            window.custombackground.setServerUrl(null, result.filename);
          }
        } else {
          alert('Upload failed: ' + (result?.error || 'unknown'));
        }
        srvupbtn.textContent = 'Upload Image';
        srvupbtn.disabled = false;
      });
      srvupfile.value = '';
    });

    if (window.custombackground) {
      urlinput.value = window.custombackground.getUrl();
      opinput.value = String(Math.round(window.custombackground.getOpacity() * 100));
      opval.textContent = opinput.value + '%';
      cssinput.value = window.custombackground.getThemeCss();
      if (srvinput && window.custombackground.getServerUrl) {
        srvinput.value = window.custombackground.getServerUrl() || '';
      }
      urlinput.addEventListener('input', () => window.custombackground.setUrl(urlinput.value));
      opinput.addEventListener('input', () => {
        window.custombackground.setOpacity(parseInt(opinput.value, 10) / 100);
        opval.textContent = opinput.value + '%';
      });
      cssinput.addEventListener('input', () => window.custombackground.setThemeCss(cssinput.value));
      if (srvsave && srvinput && window.custombackground.setServerUrl) {
        srvsave.addEventListener('click', () => window.custombackground.setServerUrl(null, srvinput.value));
      }
      if (srvclear && srvinput && window.custombackground.setServerUrl) {
        srvclear.addEventListener('click', () => {
          srvinput.value = '';
          window.custombackground.setServerUrl(null, '');
        });
      }
    }
  }

  function renderFontSettings(body) {
    const sec = document.createElement('div');
    sec.className = 'yp-section';
    sec.innerHTML = `
      <p style="font-size:12px;color:#949ba4;margin:0 0 8px;">Set a custom font family (e.g. Comic Sans MS, JetBrains Mono, Inter).</p>
      <div style="display:flex;gap:8px;">
        <input id="ypp-custom-font-input" type="text" placeholder="Font name (e.g. Comic Sans MS, monospace)..." autocomplete="off" class="yp-input" style="flex:1;">
        <button id="ypp-custom-font-save" class="yp-btn" style="padding:6px 12px;font-size:12px;">Apply</button>
        <button id="ypp-custom-font-reset" class="yp-btn yp-btn-gray" style="padding:6px 12px;font-size:12px;">Reset</button>
      </div>
    `;
    body.appendChild(sec);
    const fontInput = sec.querySelector('#ypp-custom-font-input');
    const fontSave = sec.querySelector('#ypp-custom-font-save');
    const fontReset = sec.querySelector('#ypp-custom-font-reset');
    if (window.customfont) {
      const curFont = window.customfont.getFont();
      fontInput.value = (curFont === 'inherit') ? '' : curFont;
      fontSave.addEventListener('click', () => window.customfont.setFont(fontInput.value || 'inherit'));
      fontReset.addEventListener('click', () => {
        fontInput.value = '';
        window.customfont.setFont('inherit');
      });
    }
  }

  function renderYaplaySettings(body) {
    const sec = document.createElement('div');
    sec.className = 'yp-section';
    sec.innerHTML = `
      <p style="font-size:12px;color:#949ba4;">Enable Yaplay in the plugins menu to share call activity with the local overlay and allow its call controls.</p>
      <p id="ypp-yaplay-status" role="status" style="font-size:13px;color:#e27ed3;"></p>
      <label for="ypp-yaplay-port">Local port</label>
      <div style="display:flex;gap:8px;margin:8px 0 12px;">
        <input id="ypp-yaplay-port" type="number" min="1" max="65535" step="1" class="yp-input">
        <button id="ypp-yaplay-apply" class="yp-btn">Apply</button>
      </div>
      <label><input id="ypp-yaplay-notifications" type="checkbox"> Forward notifications to Yaplay</label>
      <p style="font-size:12px;color:#949ba4;">Notification titles and bodies are shared only when this option is enabled. Yaplay must be running on the same computer.</p>
    `;
    body.appendChild(sec);
    const yaplaystatus = sec.querySelector('#ypp-yaplay-status');
    const yaplayport = sec.querySelector('#ypp-yaplay-port');
    const yaplaynotifications = sec.querySelector('#ypp-yaplay-notifications');
    yaplaystatus.textContent = window.yaplay?.status || 'Yaplay is unavailable.';
    yaplayport.value = String(window.yaplay?.getPort() || 8080);
    yaplaynotifications.checked = window.yaplay?.getNotifications() || false;
    sec.querySelector('#ypp-yaplay-apply').addEventListener('click', () => {
      try {
        window.yaplay.setPort(Number(yaplayport.value));
        yaplaystatus.textContent = window.yaplay.status;
      } catch (error) { yaplaystatus.textContent = error.message; }
    });
    yaplaynotifications.addEventListener('change', () => window.yaplay?.setNotifications(yaplaynotifications.checked));
  }

  function renderSignatureSettings(body) {
    const sec = document.createElement('div');
    sec.className = 'yp-section';
    sec.innerHTML = `
      <p style="font-size:12px;color:#949ba4;margin:0 0 8px;">Your beautifull signature!! Use <code style="background:#2b2d31;padding:2px 4px;border-radius:3px;">\\n</code> for newlines.</p>
      <textarea id="ypp-sig-text" rows="4" placeholder="Type it in here! You can even use extremely cool markdown features :D (big headers might be a bad idea since some channels dont let you use them..)" style="width:100%;background:#1e1f22;border:1px solid #3f4147;border-radius:6px;color:#dbdee1;padding:8px 10px;font-size:13px;font-family:monospace;outline:none;box-sizing:border-box;resize:vertical;line-height:1.5;"></textarea>
      <div style="display:flex;gap:8px;margin-top:10px;">
        <button id="ypp-sig-save" class="yp-btn" style="padding:6px 12px;font-size:12px;">Save</button>
        <button id="ypp-sig-clear" class="yp-btn yp-btn-gray" style="padding:6px 12px;font-size:12px;">Clear</button>
      </div>
    `;
    body.appendChild(sec);
    const textArea = sec.querySelector('#ypp-sig-text');
    const saveBtn = sec.querySelector('#ypp-sig-save');
    const clearBtn = sec.querySelector('#ypp-sig-clear');
    const storageKey = 'yapplus.signature.text';
    textArea.value = localStorage.getItem(storageKey) || '';
    saveBtn.addEventListener('click', () => {
      localStorage.setItem(storageKey, textArea.value);
      saveBtn.textContent = 'Saved!';
      setTimeout(() => { saveBtn.textContent = 'Save'; }, 1200);
    });
    clearBtn.addEventListener('click', () => {
      localStorage.removeItem(storageKey);
      textArea.value = '';
    });
  }

  function buildbackupsection() {
    const section = document.createElement('div');
    section.className = 'yp-section';
    section.innerHTML = `
      <h3>Settings backup</h3>
      <div class="yp-plugin-row" style="gap:12px;flex-wrap:wrap;">
        <div>
          <div class="yp-plugin-name">Export settings</div>
          <div class="yp-plugin-desc">Save plugin toggles, theme and appearance preferences to a JSON file.</div>
        </div>
        <button type="button" class="yp-btn yp-btn-gray" data-action="export">Export</button>
      </div>
      <div class="yp-plugin-row" style="gap:12px;flex-wrap:wrap;">
        <div>
          <div class="yp-plugin-name">Import settings</div>
          <div class="yp-plugin-desc">Choose a backup to review before applying it.</div>
        </div>
        <button type="button" class="yp-btn yp-btn-gray" data-action="choose">Choose file</button>
        <input type="file" accept=".json,application/json" hidden aria-label="Settings backup file">
      </div>
      <p class="yp-plugin-desc">Backups exclude account data, drafts, message history, custom plugins and uploaded media files. Background file references may need to be set again on another device.</p>
      <div data-preview hidden style="margin-top:12px;padding:12px;background:#222329;border:1px solid #3f4147;border-radius:8px;">
        <div class="yp-plugin-name" data-summary></div>
        <p class="yp-plugin-desc">Matching settings will be overwritten. Other settings will be kept. Imported plugin toggles take effect after reloading.</p>
        <div style="display:flex;gap:8px;margin-top:10px;">
          <button type="button" class="yp-btn" data-action="apply">Apply import</button>
          <button type="button" class="yp-btn yp-btn-gray" data-action="cancel">Cancel</button>
        </div>
      </div>
      <p data-status role="status" aria-live="polite" class="yp-plugin-desc"></p>
      <button type="button" class="yp-btn" data-action="reload" hidden>Reload to apply</button>
    `;
    const api = window.YapPlusSettingsBackup;
    const find = selector => section.querySelector(selector);
    const status = find('[data-status]');
    const preview = find('[data-preview]');
    const input = find('input[type=file]');
    const button = action => find('[data-action="' + action + '"]');
    let pending = null;
    let selection = 0;
    function message(text, error = false) {
      status.textContent = text;
      status.style.color = error ? '#ff7777' : '#949ba4';
    }
    function clearPreview() {
      pending = null;
      preview.hidden = true;
      input.value = '';
    }
    if (!api) {
      button('export').disabled = button('choose').disabled = true;
      message('Settings backup is unavailable.', true);
      return section;
    }
    button('export').addEventListener('click', async () => {
      button('export').disabled = true;
      try {
        const mode = window.electronAPI?.getBackgroundMode
          ? await window.electronAPI.getBackgroundMode() : undefined;
        const data = api.exportSettings(localStorage, mode);
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        if (blob.size > api.maxBytes) throw new Error('Settings exceed the 2 MB backup limit.');
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'yapplus-settings-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        message('Backup prepared for download.');
      } catch (error) {
        message('Export failed: ' + (error.message || error), true);
      } finally { button('export').disabled = false; }
    });
    button('choose').addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
      const file = input.files[0];
      const current = ++selection;
      pending = null;
      preview.hidden = true;
      if (!file) return;
      try {
        if (file.size > api.maxBytes) throw new Error('Backup exceeds the 2 MB limit.');
        const parsed = api.parseBackup(await file.text());
        if (current !== selection) return;
        if (parsed.backgroundMode !== undefined && !window.electronAPI?.setBackgroundMode) {
          throw new Error('This environment cannot restore background mode.');
        }
        pending = parsed;
        find('[data-summary]').textContent = file.name + ' · ' + parsed.entries.length +
          ' settings' + (parsed.backgroundMode !== undefined ? ' + background mode' : '');
        preview.hidden = false;
        message('Review the backup before applying.');
      } catch (error) {
        if (current !== selection) return;
        input.value = '';
        message('Import failed: ' + (error.message || error), true);
      }
    });
    button('cancel').addEventListener('click', () => {
      selection++;
      clearPreview();
      message('Import cancelled.');
    });
    button('apply').addEventListener('click', async () => {
      if (!pending) return;
      button('apply').disabled = button('cancel').disabled = button('choose').disabled = true;
      try {
        const setMode = window.electronAPI?.setBackgroundMode
          ? enabled => window.electronAPI.setBackgroundMode(enabled) : undefined;
        await api.applyBackup(localStorage, pending, setMode);
        clearPreview();
        message('Settings imported. Reload to apply changes.');
        button('reload').hidden = false;
      } catch (error) {
        message('Import failed: ' + (error.message || error), true);
      } finally {
        button('apply').disabled = button('cancel').disabled = button('choose').disabled = false;
      }
    });
    button('reload').addEventListener('click', reloadpage);
    return section;
  }

  function buildsettingspanel() {
    const p = document.createElement('div');
    p.id = settingspanelid;
    p.innerHTML = `
      <h1>Plugin Settings</h1>
      <h2>Settings for yap++ plugins</h2>
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
        <button id="yp-update-btn" style="background: #e27ed3; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: bold; font-size: 14px; transition: background 0.2s;">
          Look for updates >,>
        </button>
        <span id="yp-update-status" style="font-size: 13px; color: #949ba4;"></span>
      </div>
      <hr><p></p>
    `;
    const updateBtn = p.querySelector('#yp-update-btn');
    const updateStatus = p.querySelector('#yp-update-status');
    updateBtn.addEventListener('click', async () => {
      updateBtn.disabled = true;
      updateBtn.style.background = '#4e5058';
      updateStatus.textContent = 'Checking for updates, hold on tight.';
      updateStatus.style.color = '#e27ed3';

      try {
        const result = await window.electronAPI.update();

        if (result.success) {
          if (result.count > 0) {
            updateStatus.textContent = `Updated ${result.count} file(s)! You MUST restart the app to apply changes.`;
            updateStatus.style.color = '#00ff00';
            
            updateBtn.textContent = "Restart App";
            updateBtn.style.background = '#ff4b4b';
            updateBtn.disabled = false;
            
            updateBtn.onclick = () => { 
                window.electronAPI.restartApp(); 
            };
          } else {
            updateStatus.textContent = 'Everything is already up to date!';
            updateStatus.style.color = '#949ba4';
            updateBtn.disabled = false;
            updateBtn.style.background = '#e27ed3';
          }
        } else {
          updateStatus.textContent = `Error: ${result.error}`;
          updateStatus.style.color = '#ff4b4b';
          updateBtn.disabled = false;
          updateBtn.style.background = '#e27ed3';
        }
      } catch (e) {
        updateStatus.textContent = 'IPC connection failed.';
        updateStatus.style.color = '#ff4b4b';
        updateBtn.disabled = false;
        updateBtn.style.background = '#e27ed3';
      }
    });

    const backgroundsection = document.createElement('div');
    backgroundsection.className = 'yp-section';
    backgroundsection.innerHTML = `
      <h3>Application</h3>
      <div class="yp-plugin-row">
        <div>
          <div class="yp-plugin-name">Run in background</div>
          <div class="yp-plugin-desc">Keep Yap++ running in the system tray when closing the window.</div>
        </div>
        <label class="yp-switch">
          <input type="checkbox" aria-label="Run in background" disabled>
          <span class="yp-slider"></span>
        </label>
      </div>
      <p class="yp-background-status" role="status" style="font-size:12px;color:#949ba4;"></p>
    `;
    p.appendChild(backgroundsection);
    const backgroundswitch = backgroundsection.querySelector('input');
    const backgroundstatus = backgroundsection.querySelector('.yp-background-status');
    const backgroundapi = window.electronAPI;
    if (backgroundapi?.getBackgroundMode && backgroundapi?.setBackgroundMode) {
      backgroundapi.getBackgroundMode().then(enabled => {
        backgroundswitch.checked = enabled;
        backgroundswitch.disabled = false;
      }).catch(() => { backgroundstatus.textContent = 'Could not load background setting.'; });
      backgroundswitch.addEventListener('change', async () => {
        const requested = backgroundswitch.checked;
        backgroundswitch.disabled = true;
        try {
          backgroundswitch.checked = await backgroundapi.setBackgroundMode(requested);
          backgroundstatus.textContent = requested && !backgroundswitch.checked
            ? 'The system tray is unavailable.' : '';
        } catch {
          backgroundswitch.checked = !requested;
          backgroundstatus.textContent = 'Could not save background setting.';
        } finally {
          backgroundswitch.disabled = false;
        }
      });
    } else {
      backgroundstatus.textContent = 'Background mode is unavailable.';
    }

    p.appendChild(buildbackupsection());
    p.appendChild(builddevsection());

    return p;
  }

  function buildcustompanel() {
    const p = document.createElement('div');
    p.id = custompanelid;
    p.innerHTML = `
      <h1>Custom Plugins</h1>
      <h2>Plugins you added in developer mode</h2>
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
        <button id="yp-custom-reload" class="yp-btn">Reload</button>
        <span style="font-size: 13px; color: #949ba4;">Reload to fully remove deleted plugins.</span>
      </div>
      <hr><p></p>
      <div class="yp-section">
        <div id="yp-custom-list"></div>
      </div>
    `;

    p.querySelector('#yp-custom-reload').addEventListener('click', reloadpage);

    const list = p.querySelector('#yp-custom-list');
    function render() {
      list.textContent = '';
      const entries = readcustom();
      if (!entries.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'color:#949ba4; font-size:13px; text-align:center; padding:20px;';
        empty.textContent = 'No custom plugins yet. Go to the yap++ settings and paste your customplugin to add one!';
        list.appendChild(empty);
        return;
      }
      entries.forEach((entry) => {
        const plugins = customruns.get(entry.key) || [];
        const row = document.createElement('div');
        row.className = 'yp-plugin-row';

        const info = document.createElement('div');
        const name = document.createElement('div');
        name.className = 'yp-plugin-name';
        name.textContent = plugins.length ? plugins.map((plugin) => plugin.name || plugin.id).join(', ') : 'Failed to load';
        const desc = document.createElement('div');
        desc.className = 'yp-plugin-desc';
        desc.textContent = plugins.length ? (plugins[0].description || '') : 'Check the console for the error, or delete it.';
        info.appendChild(name);
        info.appendChild(desc);

        const actions = document.createElement('div');
        actions.className = 'yp-row-actions';

        if (plugins.length) {
          const label = document.createElement('label');
          label.className = 'yp-switch';
          const input = document.createElement('input');
          input.type = 'checkbox';
          input.checked = plugins.every((plugin) => window.PluginHost.isEnabled(plugin));
          const slider = document.createElement('span');
          slider.className = 'yp-slider';
          label.appendChild(input);
          label.appendChild(slider);
          input.addEventListener('change', () => {
            plugins.forEach((plugin) => window.PluginHost.setEnabled(plugin, input.checked));
          });
          actions.appendChild(label);
        }

        const del = document.createElement('button');
        del.className = 'yp-btn yp-btn-danger';
        del.textContent = 'Delete';
        del.addEventListener('click', () => {
          deleteentry(entry.key);
          render();
        });
        actions.appendChild(del);

        row.appendChild(info);
        row.appendChild(actions);
        list.appendChild(row);
      });
    }
    render();
    window.PluginHost.onChange(() => { if (list.isConnected) render(); });

    return p;
  }

  function buildthemespanel() {
    const p = document.createElement('div');
    p.id = themespanelid;
    p.innerHTML = `
      <h1>Themes</h1>
      <h2>Customize your Yapper experience</h2>
      <hr><p></p>
      <div class="yp-search-wrap">
        ${SVGS.search}
        <input type="text" id="yp-theme-search" class="yp-input" placeholder="Search themes...">
      </div>
      <div id="yp-theme-list" class="yp-section"></div>
    `;

    const searchInput = p.querySelector('#yp-theme-search');
    const listContainer = p.querySelector('#yp-theme-list');

    let themeStyleEl = document.getElementById('yapplus-active-theme');
    if (!themeStyleEl) {
      themeStyleEl = document.createElement('style');
      themeStyleEl.id = 'yapplus-active-theme';
      document.head.appendChild(themeStyleEl);
    }

    let availableThemes = {};
    
    async function loadThemes() {
      try {
        if (window.electronAPI && window.electronAPI.getThemes) {
          availableThemes = await window.electronAPI.getThemes();
        } else {
          availableThemes = { "placeholder.css": "/* put a CSS (theme) here */" };
        }
      } catch(e) {}
      renderThemes();
    }

    function renderThemes(filter = '') {
      listContainer.innerHTML = '';
      const activeTheme = localStorage.getItem('yapplus.activeTheme') || '';
      const lowerFilter = filter.toLowerCase();
      
      let hasThemes = false;
      Object.keys(availableThemes).sort().forEach(filename => {
        if (!filename.endsWith('.css')) return;
        const name = filename.replace('.css', '');
        
        if (lowerFilter && !name.toLowerCase().includes(lowerFilter)) return;
        hasThemes = true;

        const isActive = activeTheme === filename;
        
        const row = document.createElement('div');
        row.className = 'yp-theme-row';
        
        const info = document.createElement('div');
        info.className = 'yp-theme-info';
        info.innerHTML = `
          <div class="yp-theme-icon">${SVGS.palette}</div>
          <div class="yp-theme-name">${name}</div>
        `;

        const previewMatch = availableThemes[filename].match(/^\s*\/\*\s*([#A-Fa-f0-9,\s]+)\s*\*\/\s*/m);
        const colors = previewMatch
          ? previewMatch[1].split(',').map(c => c.trim()).filter(c => /^#[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?$/.test(c))
          : [];
        if (colors.length) {
          const swatches = document.createElement('div');
          swatches.className = 'yp-theme-swatches';
          colors.slice(0, 4).forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'yp-theme-swatch';
            swatch.style.backgroundColor = color;
            swatches.appendChild(swatch);
          });
          info.appendChild(swatches);
        }

        const label = document.createElement('label');
        label.className = 'yp-switch';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = isActive;
        
        const slider = document.createElement('span');
        slider.className = 'yp-slider';
        
        input.addEventListener('change', () => {
          if (input.checked) {
            listContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
              if (cb !== input) cb.checked = false;
            });
            applyTheme(filename);
          } else {
            applyTheme(null);
          }
        });
        
        label.appendChild(input);
        label.appendChild(slider);
        row.appendChild(info);
        row.appendChild(label);
        listContainer.appendChild(row);
      });

      if (!hasThemes) {
        listContainer.innerHTML = '<div style="color:#949ba4; font-size:13px; text-align:center; padding:20px;">No themes found.</div>';
      }
    }

    function applyTheme(filename) {
      if (!filename) {
        localStorage.removeItem('yapplus.activeTheme');
        themeStyleEl.textContent = '';
        renderThemes(searchInput.value);
        return;
      }
      
      localStorage.setItem('yapplus.activeTheme', filename);
      themeStyleEl.textContent = availableThemes[filename] || '';
      renderThemes(searchInput.value);
    }

    const saved = localStorage.getItem('yapplus.activeTheme');
    if (saved && availableThemes[saved]) {
      themeStyleEl.textContent = availableThemes[saved];
    }

    searchInput.addEventListener('input', (e) => renderThemes(e.target.value));
    loadThemes();

    return p;
  }
  (async () => {
    try {
      if (!window.electronAPI || !window.electronAPI.getThemes) return;
      const themes = await window.electronAPI.getThemes();
      const saved = localStorage.getItem('yapplus.activeTheme');
      if (!saved || !themes[saved]) return;
      let el = document.getElementById('yapplus-active-theme');
      if (!el) {
        el = document.createElement('style');
        el.id = 'yapplus-active-theme';
        document.head.appendChild(el);
      }
      el.textContent = themes[saved];
    } catch (e) {}
  })();

  function safebuild(builder, target) {
    try {
      target.appendChild(builder());
    } catch (err) {
      const msg = document.createElement('div');
      msg.style.cssText = 'padding:28px 40px;color:#ff4b4b;';
      msg.textContent = 'Well shit, error code 67 (Panel failed to load). post this in the bug repport channel please.';
      target.appendChild(msg);
    }
  }

  let currentMode = null;

  function inject() {
    if (document.getElementById(navid)) return;
    const nav = document.querySelector('.settings-nav');
    const main = document.querySelector('.settings-main');
    if (!nav || !main) return;
    currentMode = null;

    // Mobile settings use a single visible pane and a separate header.
    function openMobilePanel(title, trigger) {
      const phone = nav.closest('.settings-phone');
      if (!phone || !phone.contains(main)) return;
      const head = phone.querySelector('.settings-phone-head');
      const heading = head?.querySelector('h2');
      if (!head || !heading) return;
      const oldTitle = heading.textContent;
      const oldNavHidden = nav.hidden;
      const oldMainHidden = main.hidden;
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'settings-back';
      back.setAttribute('aria-label', 'Back');
      back.textContent = '‹';
      back.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        currentMode = null;
        main.replaceChildren();
        nav.hidden = oldNavHidden;
        main.hidden = oldMainHidden;
        heading.textContent = oldTitle;
        trigger.classList.remove('active');
        back.remove();
        trigger.focus();
      });
      head.insertBefore(back, heading);
      heading.textContent = title;
      nav.hidden = true;
      main.hidden = false;
      main.scrollTop = 0;
      back.focus();
    }


    const observer = new MutationObserver(() => {
      if (currentMode === 'settings' && !document.getElementById(settingspanelid) && main.innerHTML === '') {
        safebuild(buildsettingspanel, main);
      } else if (currentMode === 'plugins' && !document.getElementById(panelid) && main.innerHTML === '') {
        safebuild(buildpluginspanel, main);
      } else if (currentMode === 'themes' && !document.getElementById(themespanelid) && main.innerHTML === '') {
        safebuild(buildthemespanel, main);
      } else if (currentMode === 'custom' && !document.getElementById(custompanelid) && main.innerHTML === '') {
        safebuild(buildcustompanel, main);
      }
    });
    observer.observe(main, { childList: true });

    const existingHeader = document.getElementById('yapplus-nav-header');
    if (existingHeader) existingHeader.remove();

    const header = document.createElement('div');
    header.id = 'yapplus-nav-header';
    header.style.cssText = 'box-sizing:border-box;width:100%;padding:4px 0;';
    header.innerHTML = '<div style="box-sizing:border-box;height:1px;background:#4e5058;opacity:0.8;margin:6px 6px;"></div>' +
      '<div style="box-sizing:border-box;padding:2px 8px;font-size:11px;font-weight:700;color:#949ba4;opacity:0.8;letter-spacing:0.04em;text-transform:uppercase;user-select:none;">Yap++</div>';
    nav.appendChild(header);

    const aboutbtn = document.createElement('button');
    aboutbtn.id = navaboutid;
    aboutbtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-cat preview-icon"><path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z"/><path d="M8 14v.5"/><path d="M16 14v.5"/><path d="M11.25 16.25h1.5L12 17l-.75-.75Z"/></svg> <span>Yap++</span>';
    aboutbtn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      currentMode = 'about';
      nav.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      aboutbtn.classList.add('active');
      main.innerHTML = '';
      safebuild(buildaboutpanel, main);
      openMobilePanel('Yap++', aboutbtn);
    });
    nav.appendChild(aboutbtn);

    const btn = document.createElement('button');
    btn.id = navid;
    btn.innerHTML = `${SVGS.plugins} <span>Plugins</span>`;
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      currentMode = 'plugins';
      nav.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      main.innerHTML = '';
      safebuild(buildpluginspanel, main);
      openMobilePanel('Plugins', btn);
    });
    nav.appendChild(btn);

    const themesbtn = document.createElement('button');
    themesbtn.id = navthemesid;
    themesbtn.innerHTML = `${SVGS.theme} <span>Themes</span>`;
    themesbtn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      currentMode = 'themes';
      nav.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      themesbtn.classList.add('active');
      main.innerHTML = '';
      safebuild(buildthemespanel, main);
      openMobilePanel('Themes', themesbtn);
    });
    nav.appendChild(themesbtn);

    const settingsbtn = document.createElement('button');
    settingsbtn.id = navsettingsid;
    settingsbtn.innerHTML = `${SVGS.settings} <span>Settings</span>`;
    settingsbtn.addEventListener(nav.closest('.settings-phone') ? 'click' : 'pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      currentMode = 'settings';
      nav.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      settingsbtn.classList.add('active');
      main.innerHTML = '';
      safebuild(buildsettingspanel, main);
      openMobilePanel('Settings', settingsbtn);
    }, true);
    nav.appendChild(settingsbtn);

    const custombtn = document.createElement('button');
    custombtn.id = navcustomid;
    custombtn.innerHTML = `${SVGS.code} <span>Custom Plugins</span>`;
    custombtn.addEventListener(nav.closest('.settings-phone') ? 'click' : 'pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      currentMode = 'custom';
      nav.querySelectorAll('button').forEach(b => b.classList.remove('active'));
      custombtn.classList.add('active');
      main.innerHTML = '';
      safebuild(buildcustompanel, main);
      openMobilePanel('Custom Plugins', custombtn);
    }, true);
    nav.appendChild(custombtn);
    customnavbtn = custombtn;
    updatecustomnav();

    nav.addEventListener('pointerdown', (e) => {
      const ours = [header, aboutbtn, btn, settingsbtn, themesbtn, custombtn];
      if (!ours.some((b) => e.target === b || b.contains(e.target))) {
        currentMode = null;
        [panelid, settingspanelid, themespanelid, custompanelid, aboutpanelid].forEach(id => {
          const el = document.getElementById(id);
          if (el && el.parentElement === main) {
            main.removeChild(el);
          }
        });
      }
    });

    const panelSweep = new MutationObserver(() => {
      if (currentMode === null) {
        [panelid, settingspanelid, themespanelid, custompanelid, aboutpanelid].forEach(id => {
          const el = document.getElementById(id);
          if (el && el.parentElement === main) {
            main.removeChild(el);
          }
        });
        return;
      }
      const ids = [panelid, settingspanelid, themespanelid, custompanelid];
      const panel = ids.map(id => document.getElementById(id)).find(el => el && el.parentElement === main);
      if (panel && main.children.length > 1) {
        main.removeChild(panel);
      }
    });
    panelSweep.observe(main, { childList: true });
  }
  setTimeout(() => {
    if (isdev() && window.PluginHost) loadsaved();
  }, 0);
  new MutationObserver(inject).observe(document.body, { childList: true, subtree: true });
  inject();
})();
