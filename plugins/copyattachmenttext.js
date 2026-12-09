const copyattachmenttext = {
  id: 'copy-attachment-text',
  name: 'Copy attachment text',
  description:
    'Adds a "Copy text" button under plain-text file attachments. One click copies the whole file, or every text file on that message, to your clipboard. (Made by @LordWarpix)',

  // Extensions Yapin shows in a file card that are safe to read as plain text.
  TEXT_EXT: new Set([
    'txt',
    'text',
    'md',
    'markdown',
    'mdown',
    'mkd',
    'mdc',
    'json',
    'jsonc',
    'json5',
    'csv',
    'tsv',
    'log',
    'nfo',
    'diff',
    'patch',
    'yml',
    'yaml',
    'toml',
    'ini',
    'cfg',
    'conf',
    'properties',
    'env',
    'xml',
    'html',
    'htm',
    'xhtml',
    'css',
    'scss',
    'sass',
    'less',
    'js',
    'mjs',
    'cjs',
    'jsx',
    'ts',
    'tsx',
    'vue',
    'svelte',
    'sql',
    'py',
    'rb',
    'go',
    'rs',
    'java',
    'kt',
    'kts',
    'swift',
    'c',
    'h',
    'cc',
    'cpp',
    'cxx',
    'hpp',
    'cs',
    'lua',
    'php',
    'pl',
    'pm',
    'r',
    'tex',
    'rst',
    'srt',
    'vtt',
    'sh',
    'bash',
    'zsh',
    'fish',
    'bat',
    'cmd',
    'ps1',
    'psm1',
    'gradle',
    'dockerfile',
    'makefile',
  ]),
  MAX_BYTES: 10 * 1024 * 1024,
  MAX_FILES: 50,

  observer: null,
  cssEl: null,
  _timer: null,

  start() {
    if (this.observer) return;
    this.injectCss();
    this.observer = new MutationObserver(() => this.queue());
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.scan();
    console.log('[CopyAttachmentText] armed');
  },

  stop() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    if (this.cssEl) {
      this.cssEl.remove();
      this.cssEl = null;
    }
    document.querySelectorAll('.yp-cft-btn, .yp-cft-toast').forEach((n) => n.remove());
    console.log('[CopyAttachmentText] disarmed');
  },

  injectCss() {
    if (this.cssEl || document.getElementById('yp-cft-css')) return;
    const css = document.createElement('style');
    css.id = 'yp-cft-css';
    css.textContent = `
      .yp-cft-btn {
        display: inline-flex; align-items: center; gap: 6px;
        margin: 7px 0 2px; padding: 6px 10px;
        background: var(--bg-elev, #1e1f22); color: var(--text-normal, #dbdee1);
        border: 1px solid var(--border, #3f4147); border-radius: 8px;
        font: 600 12px/1 "Segoe UI", system-ui, sans-serif;
        cursor: pointer; opacity: .92; vertical-align: middle;
      }
      .yp-cft-btn:hover { opacity: 1; background: var(--bg-modifier-hover, #35373c); }
      .yp-cft-btn:active { transform: translateY(1px); }
      .yp-cft-btn.is-busy { opacity: .6; pointer-events: none; }
      .yp-cft-btn svg { width: 14px; height: 14px; flex: none; }
      .yp-cft-toast {
        position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%);
        z-index: 2147483647; max-width: calc(100vw - 32px);
        padding: 9px 14px; border-radius: 9px;
        background: #1e1f22; border: 1px solid #3f4147; color: #dbdee1;
        font: 13px/1.4 "Segoe UI", system-ui, sans-serif;
        box-shadow: 0 8px 24px rgba(0, 0, 0, .5);
      }
      .yp-cft-toast.bad { border-color: #ed4245; }
    `;
    (document.head || document.documentElement).appendChild(css);
    this.cssEl = css;
  },

  queue() {
    if (this._timer) return;
    this._timer = setTimeout(() => {
      this._timer = null;
      this.scan();
    }, 150);
  },

  scan() {
    if (!this.observer) return;
    document.querySelectorAll('.msg-block').forEach((block) => {
      const msg = block.querySelector('.msg[data-message-id]');
      if (!msg) return;

      const files = this.textFiles(msg);
      const old = msg.querySelector('.yp-cft-btn');

      if (!files.length) {
        if (old) old.remove();
        return;
      }

      let btn = old;
      if (!btn) {
        btn = this.makeButton();
        btn.addEventListener('click', (e) => this.copyFiles(e, btn));
      }

      const label = files.length === 1 ? 'Copy text' : 'Copy ' + files.length + ' text files';
      btn.title = label;
      btn.setAttribute('aria-label', label);
      const text = btn.querySelector('.yp-cft-label');
      if (text) text.textContent = label;

      const last = files[files.length - 1].card;
      if (last.nextElementSibling !== btn) last.insertAdjacentElement('afterend', btn);
    });
  },

  makeButton() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'yp-cft-btn';
    btn.innerHTML =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
      '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>' +
      '</svg><span class="yp-cft-label">Copy text</span>';
    return btn;
  },

  // Every file card in the message whose name looks like a plain-text file.
  textFiles(scope) {
    const out = [];
    scope.querySelectorAll('.file-card').forEach((card) => {
      const link = card.querySelector('a[href]');
      if (!link) return;
      const href = (link.getAttribute('href') || link.href || '').trim();
      if (!href || /^(javascript|mailto):/i.test(href)) return;

      const nameEl = card.querySelector('.file-card-name');
      let name = nameEl ? (nameEl.getAttribute('title') || nameEl.textContent || '').trim() : '';
      if (!name) name = (link.getAttribute('download') || '').trim() || this.nameFromUrl(href);

      if (!this.looksText(name, card)) return;
      out.push({ card: card, href: href, name: name || 'file' });
    });
    return out;
  },

  looksText(name, card) {
    const ext = /\.([A-Za-z0-9]{1,12})$/.exec(name || '');
    if (ext && this.TEXT_EXT.has(ext[1].toLowerCase())) return true;

    // Yapin prints "TXT file - 1.2 KB" in the hint; use it when the name has no extension.
    const hint = card.querySelector('.hint');
    if (hint) {
      const m = /^([A-Za-z0-9]{1,12})\s+file\b/.exec((hint.textContent || '').trim());
      if (m && this.TEXT_EXT.has(m[1].toLowerCase())) return true;
    }
    return false;
  },

  nameFromUrl(href) {
    try {
      const url = new URL(href, location.href);
      const last = decodeURIComponent(url.pathname.split('/').pop() || '');
      return last || 'file';
    } catch (e) {
      return 'file';
    }
  },

  async copyFiles(e, btn) {
    e.preventDefault();
    e.stopPropagation();
    if (btn.dataset.busy) return;

    const block = btn.closest('.msg-block');
    const msg = block && block.querySelector('.msg[data-message-id]');
    const files = msg ? this.textFiles(msg) : [];
    if (!files.length) {
      this.toast('No plain-text attachments here');
      return;
    }

    const label = btn.querySelector('.yp-cft-label');
    const oldLabel = label ? label.textContent : '';
    btn.dataset.busy = '1';
    btn.classList.add('is-busy');
    if (label) label.textContent = 'Reading...';

    try {
      const list = files.slice(0, this.MAX_FILES);
      const results = await Promise.all(list.map((f) => this.read(f)));
      const good = results.filter((r) => r.ok);

      if (!good.length) {
        this.toast(
          results.some((r) => r.big)
            ? 'That file is too big to read'
            : 'Couldn\u2019t read the file text',
          true,
        );
        return;
      }

      const text =
        good.length === 1
          ? good[0].text
          : good.map((r) => '--- ' + r.name + ' ---\n' + r.text).join('\n\n');

      if (!(await this.copy(text))) {
        this.toast('Couldn\u2019t copy to the clipboard', true);
        return;
      }

      const missed = results.length - good.length;
      if (good.length === 1) this.toast('Copied ' + good[0].name);
      else
        this.toast(
          'Copied ' + good.length + ' files' + (missed ? ' (' + missed + ' skipped)' : ''),
        );
    } catch (err) {
      this.toast('Couldn\u2019t read the file text', true);
    } finally {
      delete btn.dataset.busy;
      btn.classList.remove('is-busy');
      if (label) label.textContent = oldLabel;
    }
  },

  async read(file) {
    try {
      const res = await fetch(file.href, {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) return { ok: false, name: file.name };

      const size = Number(res.headers.get('content-length') || 0);
      if (size && size > this.MAX_BYTES) return { ok: false, name: file.name, big: true };

      const text = await res.text();
      if (text.length > this.MAX_BYTES) return { ok: false, name: file.name, big: true };
      return { ok: true, name: file.name, text: text };
    } catch (err) {
      return { ok: false, name: file.name };
    }
  },

  async copy(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {}
    return this.fallbackCopy(text);
  },

  fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {}
    ta.remove();
    return ok;
  },

  toast(message, bad) {
    document.querySelectorAll('.yp-cft-toast').forEach((n) => n.remove());
    const t = document.createElement('div');
    t.className = 'yp-cft-toast' + (bad ? ' bad' : '');
    t.textContent = message;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  },
};

PluginHost.register(copyattachmenttext);
