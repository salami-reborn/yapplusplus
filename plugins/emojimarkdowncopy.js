(function () {
  const plugin = {
    id: 'emoji-markdown-copy',
    name: 'Copy emoji markdown',
    description: 'Press and hold a custom emoji for 1.5 seconds to copy its markdown.',
    start(context) {
      let pressedEl = null;
      let pressTimer = null;

      function findEmoji(el) {
        for (let cur = el; cur && cur !== document.body; cur = cur.parentElement) {
          if (cur.tagName === 'IMG' && cur.src.includes('files.yapper.website/emojis/')) return cur;
          if (
            cur.tagName === 'BUTTON' &&
            cur.classList.contains('emoji-cell') &&
            !cur.classList.contains('std')
          ) {
            const image = cur.querySelector('img[src*="files.yapper.website/emojis/"]');
            if (image) return image;
          }
        }
        return null;
      }

      function cancelPress() {
        if (pressTimer) clearTimeout(pressTimer);
        pressTimer = null;
        pressedEl = null;
      }

      function onDown(event) {
        const image = findEmoji(event.target);
        if (!image) return;
        pressedEl = image;
        const match = (image.src || '').match(/emojis\/([0-9a-f-]{36})\//i);
        if (!match) return;
        const name = (image.alt || '').replace(/^:+|:+$/g, '') || 'emoji';
        const markdown = `<:${name}:${match[1]}>`;
        pressTimer = context.timeout(async () => {
          pressTimer = null;
          pressedEl = null;
          try {
            await navigator.clipboard.writeText(markdown);
            const popup = document.createElement('div');
            popup.textContent = 'Emoji markdown copied';
            popup.style.cssText =
              'position:fixed;bottom:40px;right:40px;padding:12px 18px;background:#1a1a1a;color:#fff;border:1px solid #444;border-radius:8px;z-index:999999;pointer-events:none;';
            document.body.appendChild(popup);
            context.onCleanup(() => popup.remove());
            context.timeout(() => popup.remove(), 1500);
          } catch (error) {
            console.warn('[Yap++] Could not copy emoji markdown', error);
          }
        }, 1500);
      }
      const onUp = () => cancelPress();
      const onLeave = (event) => {
        if (findEmoji(event.target) === pressedEl) cancelPress();
      };
      context.listen(document, 'pointerdown', onDown, { passive: true });
      context.listen(document, 'pointerup', onUp, { passive: true });
      context.listen(document, 'pointerleave', onLeave, { passive: true });
      context.listen(document, 'pointercancel', onUp, { passive: true });
      context.onCleanup(cancelPress);
    },
    stop() {},
  };
  if (localStorage.getItem('yapplus.plugin.emoji-markdown-copy') === null) {
    localStorage.setItem('yapplus.plugin.emoji-markdown-copy', '1');
  }
  window.PluginHost.register(plugin);
})();
