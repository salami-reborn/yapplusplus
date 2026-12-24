// Contribution by @frejablehhh on yapper! 
// (we ran out of ideas)

(() => {
  const PALETTES = {
    rainbow: ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'],
    trans: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'],
    lesbian: ['#d52d00', '#ff9a56', '#ffffff', '#d362a4', '#a30262']
  };
  const SIGN_KEY = 'yapplus.incrediblygay.sign'; // on unless set to '0'

  const buildCSS = colors => {
    const list = colors.join(',');
    const FLAG = `linear-gradient(90deg,${list},${colors[0]})`;
    const STRIPES = `linear-gradient(90deg,${colors.map(c => c + '22').join(',')})`;
    return `
    @keyframes ig-slide { to { background-position: 200% 0; } }
    @keyframes ig-hue { to { filter: hue-rotate(360deg); } }
    @keyframes ig-fly { to { transform: translate(var(--x), var(--y)) rotate(200deg); opacity: 0; } }
    .msg-head > :first-child, .user-bar-name, .channel-item.active * {
      background: ${FLAG} 0 0 / 200% 100% !important;
      -webkit-background-clip: text !important; background-clip: text !important;
      -webkit-text-fill-color: transparent !important;
      animation: ig-slide 3s linear infinite; font-weight: 800 !important;
    }
    .main-head, .composer-box {
      border: 3px solid transparent !important;
      border-image: ${FLAG} 1 !important;
    }
    .msg:hover { box-shadow: inset 5px 0 #ff5fcf; background: rgba(255,95,207,.12) !important; }
    .rail-item.active { background: ${FLAG} !important; animation: ig-hue 4s linear infinite; }
    ::-webkit-scrollbar { width: 12px; }
    ::-webkit-scrollbar-thumb { background: linear-gradient(${list}) !important; border-radius: 6px; }
    .app::after { content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 2147483646;
      background: linear-gradient(135deg,${list});
      opacity: .10; animation: ig-hue 8s linear infinite; }
    .msg img[class*="avatar"], .msg [class*="avatar"] img, .user-bar img {
      border-radius: 50% !important; padding: 2px; background: ${FLAG}; animation: ig-hue 2s linear infinite; }
    .msg-text { text-shadow: 0 0 6px #ff5fcf, 0 0 14px #b583ff; }
    .composer-box textarea { caret-color: #ff5fcf; text-shadow: 0 0 8px #ff5fcf; }
    a, .mention { color: #ff5fcf !important; text-decoration: wavy underline !important; text-decoration-thickness: 2px !important; font-weight: 800 !important; }
    .msg { background: ${STRIPES} !important; }
    .ig-banner { position: fixed; top: 0; left: 0; right: 0; height: 8px; pointer-events: none; z-index: 2147483647;
      background: ${FLAG} 0 0 / 200% 100%; animation: ig-slide 2s linear infinite; }
    .ig-disco { position: fixed; top: 10px; left: 50%; font-size: 42px; pointer-events: none; z-index: 2147483647;
      animation: ig-swing 1.6s ease-in-out infinite alternate; transform-origin: top center; }
    @keyframes ig-swing { from { transform: rotate(-25deg); } to { transform: rotate(25deg); } }
    .ig-bit { position: fixed; pointer-events: none; z-index: 2147483647; animation: ig-fly .9s ease-out forwards; }
    @media (prefers-reduced-motion: reduce) {
      .msg-head > :first-child, .user-bar-name, .channel-item.active *, .rail-item.active, .app::after, .ig-banner, .ig-disco, .msg img, .user-bar img { animation: none !important; }
      .app::after { content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 2147483646;
      background: linear-gradient(135deg,${list});
      opacity: .10; animation: ig-hue 8s linear infinite; }
    .msg img[class*="avatar"], .msg [class*="avatar"] img, .user-bar img {
      border-radius: 50% !important; padding: 2px; background: ${FLAG}; animation: ig-hue 2s linear infinite; }
    .msg-text { text-shadow: 0 0 6px #ff5fcf, 0 0 14px #b583ff; }
    .composer-box textarea { caret-color: #ff5fcf; text-shadow: 0 0 8px #ff5fcf; }
    a, .mention { color: #ff5fcf !important; text-decoration: wavy underline !important; text-decoration-thickness: 2px !important; font-weight: 800 !important; }
    .ig-bit { display: none; }
    }
  `;
  };

  function burst(x, y, count, spread) {
    const icons = ['🌈', '✨', '💖', '🏳️‍🌈', '🏳️‍⚧️', '🦄'];
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'ig-bit';
      el.textContent = icons[Math.floor(Math.random() * icons.length)];
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.setProperty('--x', (Math.random() - 0.5) * spread + 'px');
      el.style.setProperty('--y', (Math.random() - 0.7) * spread + 'px');
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1000);
    }
  }

  window.PluginHost.register({
    id: 'incrediblygay',
    name: 'Incredibly Gay',
    description: 'Rainbows, sparkles and pride confetti. Everywhere. 🏳️‍🌈',
    start(context) {
      const style = document.createElement('style');
      const roll = Math.random(); 
      const theme = roll < 0.005 ? 'trans' : roll < 0.01 ? 'lesbian' : 'rainbow';
      style.textContent = buildCSS(PALETTES[theme]);
      document.head.appendChild(style);
      if (theme !== 'rainbow') {
        style.textContent += '.app::after, .rail-item.active, .msg img, .user-bar img { animation: none !important; }';
      }
      context.onCleanup(() => {
        style.remove();
        document.querySelectorAll('.ig-bit').forEach(el => el.remove());
      });

      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        context.interval(() => {
          burst(Math.random() * innerWidth, Math.random() * innerHeight * 0.6, 6, 250);
        }, 300);
      }
      context.listen(document, 'click', e => burst(e.clientX, e.clientY, 25, 350));

      const banner = document.createElement('div');
      banner.className = 'ig-banner';
      const disco = document.createElement('div');
      disco.className = 'ig-disco';
      disco.textContent = '🪩';
      document.body.append(banner, disco);
      context.onCleanup(() => { banner.remove(); disco.remove(); });

      let last = 0;
      context.listen(document, 'mousemove', e => {
        if (Date.now() - last < 90) return;
        last = Date.now();
        burst(e.clientX, e.clientY, 1, 50);
      });

      context.listen(document, 'keydown', e => {
        const box = e.target.closest?.('.composer-box');
        if (!box || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
        const r = box.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top, 30, 500);
      }, true);

      context.addFetchTransformer('incrediblygay', text =>
        localStorage.getItem(SIGN_KEY) !== '0' && text.trim()
          ? text.replace(/\s+$/, '') + '\nSTAY GAY AND SLAY' : text);
    },
    stop() {}
  });
})();
