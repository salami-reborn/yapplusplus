
window.PluginHost.register({
  id: 'nogifautosend',
  name: 'No GIF Auto Send',
  description: 'Type before sending GIFs, Made by @Yuta',
  version: '3.0.0',

  handler: null,
  sendKeyHandler: null,
  sendClickHandler: null,
  pendingGifs: [],
  _bypassSend: false,
  busy: false,
  active: false,

  _getComposer(input) {
    return (
      input.closest('.composer-box') ||
      input.closest('.composer') ||
      input.parentElement
    );
  },

  _getInput() {
    return document.querySelector(
      '.composer textarea, .composer-box textarea, textarea.msg-input'
    );
  },

  _setNativeValue(el, value) {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value'
    )?.set;
    if (setter) {
      setter.call(el, value);
    } else {
      el.value = value;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  },

  _discardGifAttachments(composer) {
    const scope = composer.closest('.composer') || composer.parentElement || composer;
    const fileInputs = scope.querySelectorAll('input[type="file"]');
    for (const fi of fileInputs) {
      if (fi.files && fi.files.length > 0) {
        fi.value = '';
        fi.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    const removeBtns = scope.querySelectorAll(
      '[class*="attachment" i] button, [class*="attachment" i] [role="button"], ' +
      '[class*="preview" i] button, [class*="preview" i] [role="button"], ' +
      '[aria-label*="remove" i], [title*="remove" i], [class*="remove-attachment" i]'
    );
    for (const btn of removeBtns) {
      btn.click();
    }
  },

  _tryConvertToLink(input, e, resend) {
    if (!this.pendingGifs.length || !input) return;

    const hasText = input.value.trim().length > 0;
    const composer = this._getComposer(input);
    if (!composer) return;

    const scope = composer.closest('.composer') || composer.parentElement || composer;

    // Check if there are other attachments besides our pending GIFs
    const fileInputs = scope.querySelectorAll('input[type="file"]');
    let totalFiles = 0;
    let matchedPending = 0;
    for (const fi of fileInputs) {
      if (!fi.files) continue;
      for (const f of fi.files) {
        totalFiles++;
        if (this.pendingGifs.some(g => g.file === f || (g.name === f.name && g.size === f.size && g.type === f.type))) {
          matchedPending++;
        }
      }
    }

    const previewCount = scope.querySelectorAll(
      '[class*="attachment-item" i], [class*="file-preview" i], [class*="upload-preview" i]'
    ).length;

    const hasOtherAttachments =
      (totalFiles > 0 && totalFiles > matchedPending) ||
      (previewCount > this.pendingGifs.length);

    if (hasText || hasOtherAttachments) {
      this.pendingGifs = [];
      return;
    }

    e.preventDefault();
    e.stopImmediatePropagation();

    const links = this.pendingGifs.map(g => g.url).join(' ');
    this.pendingGifs = [];
    this._discardGifAttachments(composer);
    this._setNativeValue(input, links);

    setTimeout(() => {
      if (!this.active || !input.isConnected) return;
      this._bypassSend = true;
      try {
        resend();
      } finally {
        this._bypassSend = false;
      }
    }, 0);
  },

  start() {
    if (this.handler) return;
    this.active = true;
    this.pendingGifs = [];

    this.handler = async (e) => {
      if (e.button !== 0) return;

      const target = e.target;
      if (!(target instanceof Element)) return;

      const media = target.closest('img, video');
      if (!media) return;

      const picker = media.closest(`
        [class*="gif-picker" i],
        [class*="gifpicker" i],
        [class*="gif-panel" i],
        [class*="gif-grid" i],
        [class*="gif-results" i],
        [class*="klipy" i],
        [data-gif-picker]
      `);

      if (!picker) return;

      if (target.closest(`
        [role="tab"],
        [role="tablist"],
        nav,
        [class*="favorite-btn" i],
        [class*="tab-button" i]
      `)) return;

      const btn = target.closest('button, [role="button"]');

      if (btn && /favou?rite|star|save|search|trending|recent|close|back/i.test(
        [btn.title, btn.getAttribute('aria-label'), btn.textContent].join(' ')
      )) return;

      const tile = media.closest('[data-gif-url], [data-full-url]');

      const src =
        tile?.getAttribute('data-gif-url') ||
        tile?.getAttribute('data-full-url') ||
        media.currentSrc ||
        media.getAttribute('src');

      if (!src) return;

      let url;

      try {
        url = new URL(src, location.href);
      } catch {
        return;
      }

      if (url.protocol !== 'https:') return;

      if (
        !/\.gif$/i.test(url.pathname) &&
        !/(^|\.)(klipy\.com|klipy\.co|klipy\.io|klipy\.app|tenor\.com|giphy\.com)$/i.test(url.hostname)
      ) return;

      const input = document.querySelector(
        '.composer textarea, .composer-box textarea, textarea.msg-input'
      );

      if (!input || input.disabled || input.readOnly) return;

      e.preventDefault();
      e.stopImmediatePropagation();

      if (this.busy) return;
      this.busy = true;

      const page = location.href;

      try {
        const res = await fetch(url.href, { credentials: 'omit' });
        if (!res.ok) throw new Error('Download failed');

        const blob = await res.blob();

        if (!this.active || !input.isConnected || location.href !== page) return;

        const ext = {
          'image/gif': 'gif',
          'image/webp': 'webp',
          'video/mp4': 'mp4',
          'video/webm': 'webm'
        }[blob.type];

        if (!ext) throw new Error('Unsupported format');

        const file = new File([blob], 'gif.' + ext, {
          type: blob.type
        });

        const dt = new DataTransfer();
        dt.items.add(file);

        const composer =
          input.closest('.composer-box') ||
          input.closest('.composer') ||
          input.parentElement;

        const files = composer.querySelectorAll('input[type="file"]');

        input.focus();

        if (files.length === 1 && !files[0].disabled) {
          files[0].files = dt.files;
          files[0].dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          input.dispatchEvent(new ClipboardEvent('paste', {
            clipboardData: dt,
            bubbles: true,
            cancelable: true
          }));
        }

        this.pendingGifs.push({
          url: url.href,
          file,
          name: file.name,
          size: file.size,
          type: file.type
        });
      } catch (err) {
        console.error('[NoGIFAutoSend]', err);
        alert('Failed to attach GIF');
      } finally {
        this.busy = false;
      }
    };

    this.sendKeyHandler = (e) => {
      if (this._bypassSend) return;
      if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
      if (!this.pendingGifs.length) return;
      const input = this._getInput();
      if (!input || e.target !== input) return;
      this._tryConvertToLink(input, e, () => {
        input.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          keyCode: 13,
          which: 13,
          bubbles: true,
          cancelable: true
        }));
      });
    };

    this.sendClickHandler = (e) => {
      if (this._bypassSend) return;
      if (e.button !== 0 || !this.pendingGifs.length) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const btn = target.closest('button, [role="button"]');
      if (!btn) return;
      const input = this._getInput();
      if (!input) return;
      const composer = this._getComposer(input);
      if (!composer || !composer.contains(btn)) return;
      const label = [btn.type, btn.title, btn.getAttribute('aria-label'), btn.className, btn.textContent].join(' ');
      if (/submit|send/i.test(label)) {
        this._tryConvertToLink(input, e, () => btn.click());
      }
    };

    window.addEventListener('click', this.handler, true);
    window.addEventListener('keydown', this.sendKeyHandler, true);
    window.addEventListener('click', this.sendClickHandler, true);
  },

  stop() {
    this.active = false;
    this.pendingGifs = [];
    window.removeEventListener('click', this.handler, true);
    window.removeEventListener('keydown', this.sendKeyHandler, true);
    window.removeEventListener('click', this.sendClickHandler, true);
    this.handler = null;
    this.sendKeyHandler = null;
    this.sendClickHandler = null;
  }
});
