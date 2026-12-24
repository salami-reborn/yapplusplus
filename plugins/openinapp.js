(function () {
  'use strict';
  const SERVICES = { spotify: true, steam: true, epic: true, tidal: true, appleMusic: true };

  function toAppUrl(href) {
    let url;
    try { url = new URL(href); } catch (e) { return null; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.username || url.password || url.port) return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');

    if (SERVICES.spotify && host === 'open.spotify.com') {
      const m = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|artist|playlist|user|episode|show|prerelease)\/([A-Za-z0-9._-]+)\/?$/i);
      return m ? `spotify:${m[1].toLowerCase()}:${m[2]}` : null;
    }

    if (SERVICES.steam && ['store.steampowered.com', 'steamcommunity.com', 'help.steampowered.com', 's.team'].includes(host)) {
      return `steam://openurl/${url.href}`;
    }

    if (SERVICES.epic && host === 'store.epicgames.com') {
      const path = url.pathname.replace(/^\/[a-z]{2}(-[A-Za-z]{2,4})?(?=\/|$)/, '').replace(/^\//, '');
      return `com.epicgames.launcher://store/${path}${url.search}`;
    }

    if (SERVICES.tidal && (host === 'tidal.com' || host === 'listen.tidal.com')) {
      const m = url.pathname.match(/^\/(?:browse\/)?(track|album|artist|playlist|user|video|mix)\/([A-Za-z0-9-]+)/);
      return m ? `tidal://${m[1]}/${m[2]}` : null;
    }

    if (SERVICES.appleMusic && (host === 'music.apple.com' || host === 'geo.music.apple.com')) {
      return `itunes://${url.host}${url.pathname}${url.search}`;
    }

    return null;
  }

  function launch(appUrl) {
    const a = document.createElement('a');
    a.href = appUrl;
    a.dataset.ypOpeninapp = '1';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const openinapp = {
    id: 'openinapp',
    name: 'OpenInApp',
    description: 'Open links in their apps instead of your browser. Shift-click for the browser. (By @frejablehhh)',

    start(context) {
      context.listen(window, 'click', (event) => {
        if (event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return;
        const link = event.target && event.target.closest && event.target.closest('a[href]');
        if (!link || link.dataset.ypOpeninapp || link.isContentEditable) return;
        const appUrl = toAppUrl(link.href);
        if (!appUrl) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        launch(appUrl);
      }, true);
    },

    stop() {},
    toAppUrl
  };

  window.YapPlus = window.YapPlus || {};
  window.YapPlus.openinapp = openinapp;
  window.PluginHost.register(openinapp);
})();
