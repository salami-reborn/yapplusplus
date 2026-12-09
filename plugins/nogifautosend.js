window.PluginHost.register({
  id: 'nogifautosend',
  name: 'No GIF Auto Send',
  description: 'Type before sending GIFs, Made by @Yuta',
  version: '3.0.0',

  handler: null,
  busy: false,
  active: false,

  start() {
    if (this.handler) return;
    this.active = true;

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

      if (
        target.closest(`
        [role="tab"],
        [role="tablist"],
        nav,
        [class*="favorite-btn" i],
        [class*="tab-button" i]
      `)
      )
        return;

      const btn = target.closest('button, [role="button"]');

      if (
        btn &&
        /favou?rite|star|save|search|trending|recent|close|back/i.test(
          [btn.title, btn.getAttribute('aria-label'), btn.textContent].join(' '),
        )
      )
        return;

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
        !/(^|\.)(klipy\.com|klipy\.co|klipy\.io|klipy\.app|tenor\.com|giphy\.com)$/i.test(
          url.hostname,
        )
      )
        return;

      const input = document.querySelector(
        '.composer textarea, .composer-box textarea, textarea.msg-input',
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
          'video/webm': 'webm',
        }[blob.type];

        if (!ext) throw new Error('Unsupported format');

        const file = new File([blob], 'gif.' + ext, {
          type: blob.type,
        });

        const dt = new DataTransfer();
        dt.items.add(file);

        const composer =
          input.closest('.composer-box') || input.closest('.composer') || input.parentElement;

        const files = composer.querySelectorAll('input[type="file"]');

        input.focus();

        if (files.length === 1 && !files[0].disabled) {
          files[0].files = dt.files;
          files[0].dispatchEvent(new Event('change', { bubbles: true }));
        } else {
          input.dispatchEvent(
            new ClipboardEvent('paste', {
              clipboardData: dt,
              bubbles: true,
              cancelable: true,
            }),
          );
        }
      } catch (err) {
        console.error('[NoGIFAutoSend]', err);
        alert('Failed to attach GIF');
      } finally {
        this.busy = false;
      }
    };

    window.addEventListener('click', this.handler, true);
  },

  stop() {
    this.active = false;
    window.removeEventListener('click', this.handler, true);
    this.handler = null;
  },
});
