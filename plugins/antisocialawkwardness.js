(() => {
  const STYLE_ID = 'ypp-anti-social-css';
  const plugin = {
    id: 'antisocialawkwardness',
    name: 'Anti Social Awkwardness',
    description: `Do you want to use yapin in public without looking like an absolute weirdo? (yeah, I do..) Then this plugin is for you! What it does is, It hides EVERY pfp/servericon/media/image so no one sees how weird you are. (You're not <3')`,

    _pauseVideos(root) {
      if (!root || !(root instanceof Element || root instanceof Document)) return;
      const videos = root instanceof HTMLVideoElement ? [root] : root.querySelectorAll('video');
      for (const video of videos) {
        try { video.pause(); } catch (e) {}
      }
    },
    start(context) {
      if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
          img, video, picture, canvas {
            visibility: hidden !important;
            opacity: 0 !important;
          }
          [style*="background-image"],
          nav .rail-item,
          nav [class*="icon" i],
          nav [class*="avatar" i] {
            background-image: none !important;
          }
        `;
        (document.head || document.documentElement).appendChild(style);
      }

      this._pauseVideos(document);

      const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node instanceof Element) this._pauseVideos(node);
          }
        }
      });

      context.observe(observer, document.body, {
        childList: true,
        subtree: true
      });

      context.onCleanup(() => {
        const style = document.getElementById(STYLE_ID);
        if (style) style.remove();
      });
    },

    stop() {}
  };

  window.PluginHost.register(plugin);
})();
