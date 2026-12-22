(() => {
  const FONTS = {
    normal: {
      name: 'Normal (Off)',
      map: null
    },
    bold_sans: {
      name: '𝗕𝗼𝗹𝗱',
      upper: 0x1D5D4,
      lower: 0x1D5EE,
      digits: 0x1D7EC
    },
    italic_sans: {
      name: '𝘐𝘵𝘢𝘭𝘪𝘤',
      upper: 0x1D608,
      lower: 0x1D622
    },
    bold_italic_sans: {
      name: '𝘽𝙤𝙡𝙙 𝙄𝙩𝙖𝙡𝙞𝙘',
      upper: 0x1D63C,
      lower: 0x1D656
    },
    bold_serif: {
      name: '𝐁𝐨𝐥𝐝 𝐒𝐞𝐫𝐢𝐟',
      upper: 0x1D400,
      lower: 0x1D41A,
      digits: 0x1D7CE
    },
    monospace: {
      name: '𝙼𝚘𝚗𝚘𝚜𝚙𝚊𝚌𝚎',
      upper: 0x1D670,
      lower: 0x1D68A,
      digits: 0x1D7F6
    },
    script: {
      name: '𝓢𝓬𝓻𝓲𝓹𝓽',
      upper: 0x1D4D0,
      lower: 0x1D4EA
    },
    double_struck: {
      name: '𝔻𝕠𝕦𝕓𝕝𝕖',
      upper: 0x1D538,
      lower: 0x1D552,
      digits: 0x1D7D8,
      exceptions: {
        C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ'
      }
    },
    fraktur: {
      name: '𝕾𝖎𝖗𝖊, 𝖙𝖍𝖞 𝖊𝖓𝖊𝖒𝖞 𝖍𝖆𝖘𝖙 𝖗𝖆𝖎𝖉𝖊𝖉 𝖔𝖚𝖗 𝖛𝖎𝖑𝖑𝖆𝖌𝖊',
      upper: 0x1D56C,
      lower: 0x1D586
    },
    fullwidth: {
      name: 'ＬＩＳＴＥＮ ＴＯ ＭＥ',
      upper: 0xFF21,
      lower: 0xFF41,
      digits: 0xFF10
    },
    circled: {
      name: 'Ⓒⓘⓡⓒⓛⓔⓓ',
      upper: 0x24B6,
      lower: 0x24D0
    }
  };
  const STORAGE_KEY = 'yapplus.fontchanger.font';

  function getSelectedFont() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && FONTS[saved] ? saved : 'bold_sans';
  }

  function convertChar(ch, font) {
    if (font.exceptions && font.exceptions[ch]) return font.exceptions[ch];
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90 && font.upper) {
      return String.fromCodePoint(font.upper + (code - 65));
    }
    if (code >= 97 && code <= 122 && font.lower) {
      return String.fromCodePoint(font.lower + (code - 97));
    }
    if (code >= 48 && code <= 57 && font.digits) {
      return String.fromCodePoint(font.digits + (code - 48));
    }
    return ch;
  }

  function transformText(text, fontKey) {
    const font = FONTS[fontKey];
    if (!font || (!font.upper && !font.lower)) return text;

    return text.replace(/(<[^>]*>)|(https?:\/\/\S+)|([A-Za-z0-9])/g, (match, mention, url, ch) => {
      if (mention) return mention;
      if (url) return url;
      return convertChar(ch, font);
    });
  }

  function getThemeColors() {
    const appEl = document.querySelector('.app, .main, body') || document.body;
    const sideEl = document.querySelector('aside.sidebar, .side-panel, .composer-box') || appEl;
    const appStyle = getComputedStyle(appEl);
    const sideStyle = getComputedStyle(sideEl);
    const bodyStyle = getComputedStyle(document.body);
    return {
      bg: appStyle.backgroundColor || '#1e1f22',
      surface: sideStyle.backgroundColor || '#2b2d31',
      text: bodyStyle.color || '#dbdee1',
      border: sideStyle.borderColor || 'rgba(255, 255, 255, 0.12)'
    };
  }

  const plugin = {
    id: 'fontchanger',
    name: 'Custom MESSAGE Font',
    description: 'Type in cool fonts which EVERYONE can see! :D (suggested by @Echlomatic)',
    _modal: null,
    _btn: null,

    openSettings() {
      if (this._modal) {
        this._modal.remove();
        this._modal = null;
      }

      const colors = getThemeColors();
      const current = getSelectedFont();

      const overlay = document.createElement('div');
      overlay.id = 'yap-fontchanger-modal';
      overlay.style.cssText = [
        'position: fixed',
        'inset: 0',
        'z-index: 99999',
        'background: rgba(0, 0, 0, 0.55)',
        'backdrop-filter: blur(4px)',
        'display: flex',
        'align-items: center',
        'justify-content: center',
        'font-family: inherit'
      ].join(';');

      const card = document.createElement('div');
      card.style.cssText = [
        `background: ${colors.bg}`,
        `color: ${colors.text}`,
        `border: 1px solid ${colors.border}`,
        'border-radius: 12px',
        'padding: 20px 22px',
        'width: 340px',
        'max-width: 90vw',
        'box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45)',
        'display: flex',
        'flex-direction: column',
        'gap: 14px'
      ].join(';');

      const header = document.createElement('div');
      header.style.cssText = 'display: flex; align-items: center; justify-content: space-between;';

      const title = document.createElement('div');
      title.textContent = 'Message Font';
      title.style.cssText = 'font-size: 16px; font-weight: 700;';

      const closeBtn = document.createElement('button');
      closeBtn.textContent = '×';
      closeBtn.style.cssText = [
        'background: transparent',
        'border: none',
        `color: ${colors.text}`,
        'font-size: 20px',
        'cursor: pointer',
        'line-height: 1',
        'padding: 2px 6px',
        'opacity: 0.75'
      ].join(';');
      closeBtn.onclick = () => {
        overlay.remove();
        this._modal = null;
      };

      header.append(title, closeBtn);

      const select = document.createElement('select');
      select.style.cssText = [
        `background-color: ${colors.bg}`,
        `color: ${colors.text}`,
        `border: 1px solid ${colors.border}`,
        'border-radius: 8px',
        'padding: 10px 12px',
        'font-size: 14px',
        'width: 100%',
        'outline: none',
        'cursor: pointer',
        'appearance: none',
        '-webkit-appearance: none',
        'box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15)'
      ].join(';');

      for (const [key, font] of Object.entries(FONTS)) {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = font.name;
        opt.style.backgroundColor = colors.bg;
        opt.style.color = colors.text;
        if (key === current) opt.selected = true;
        select.appendChild(opt);
      }

      const preview = document.createElement('div');
      preview.style.cssText = [
        `background: ${colors.surface}`,
        `border: 1px solid ${colors.border}`,
        'border-radius: 8px',
        'padding: 10px 12px',
        'font-size: 14px',
        'min-height: 20px',
        'word-break: break-word'
      ].join(';');
      preview.textContent = transformText('Yeah man, Salami is just so handsome and humble <@someone>', current);

      select.onchange = () => {
        localStorage.setItem(STORAGE_KEY, select.value);
        preview.textContent = transformText('Yeah man, Salami is just so handsome and humble <@someone>', select.value);
      };

      overlay.onclick = (e) => {
        if (e.target === overlay) {
          overlay.remove();
          this._modal = null;
        }
      };

      card.append(header, select, preview);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      this._modal = overlay;
    },

    settings() {
      this.openSettings();
    },

    _injectButton() {
      if (this._btn && this._btn.isConnected) return;
      const composer = document.querySelector('.composer-box, .composer');
      if (!composer) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Aa';
      btn.title = 'Message Font Changer';
      btn.style.cssText = [
        'background: transparent',
        'border: none',
        'color: inherit',
        'font-size: 13px',
        'font-weight: 700',
        'cursor: pointer',
        'padding: 4px 8px',
        'opacity: 0.75',
        'border-radius: 6px'
      ].join(';');
      btn.onmouseenter = () => { btn.style.opacity = '1'; };
      btn.onmouseleave = () => { btn.style.opacity = '0.75'; };
      btn.onclick = () => this.openSettings();
      composer.appendChild(btn);
      this._btn = btn;
    },

    start(context) {
      context.addFetchTransformer(this.id, (content) => {
        return transformText(content, getSelectedFont());
      });

      this._injectButton();
      const observer = new MutationObserver(() => this._injectButton());
      context.observe(observer, document.body, { childList: true, subtree: true });

      context.onCleanup(() => {
        if (this._modal) {
          this._modal.remove();
          this._modal = null;
        }
        if (this._btn) {
          this._btn.remove();
          this._btn = null;
        }
      });
    },

    stop() {}
  };

  window.fontchanger = {
    getFonts: () => Object.entries(FONTS).map(([key, f]) => ({ key, name: f.name })),
    getFont: () => getSelectedFont(),
    setFont: (key) => {
      if (FONTS[key]) localStorage.setItem(STORAGE_KEY, key);
    },
    preview: (text, key) => transformText(text, key || getSelectedFont())
  };

  window.PluginHost.register(plugin);
})();
