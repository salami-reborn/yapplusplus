(() => {
  const CHANNEL = '.channel-row.active[data-nav-chan]';
  const positions = new Map();
  let running = false;
  let observer = null;
  let frame = null;
  let scroller = null;
  let channelId = null;
  let restoring = null;

  function getChannel() {
    return document.querySelector(CHANNEL)
      ?.getAttribute('data-nav-chan') || null;
  }

  function findScroller() {
    let el = document.querySelector('.messages-inner');

    while (el) {
      const overflow = getComputedStyle(el).overflowY;

      if (
        el.classList.contains('messages') &&
        /auto|scroll/.test(overflow)
      ) {
        return el;
      }

      el = el.parentElement;
    }

    return null;
  }

  function savePosition() {
    if (!running || !scroller || !channelId || restoring) return;
    if (getChannel() !== channelId) return;

    const distance = Math.max(
      0,
      scroller.scrollHeight -
      scroller.clientHeight -
      scroller.scrollTop
    );

    positions.delete(channelId);
    positions.set(channelId, {
      distance,
      bottom: distance < 40
    });

    if (positions.size > 200) {
      positions.delete(positions.keys().next().value);
    }
  }

  function cancelRestore() {
    restoring = null;
  }

  function detach() {
    if (!scroller) return;

    scroller.removeEventListener('scroll', savePosition);
    scroller.removeEventListener('wheel', cancelRestore);
    scroller.removeEventListener('touchstart', cancelRestore);
    scroller.removeEventListener('pointerdown', cancelRestore);

    scroller = null;
  }

  function attach(el) {
    scroller = el;

    scroller.addEventListener('scroll', savePosition, {
      passive: true
    });

    scroller.addEventListener('wheel', cancelRestore, {
      passive: true
    });

    scroller.addEventListener('touchstart', cancelRestore, {
      passive: true
    });

    scroller.addEventListener('pointerdown', cancelRestore);
  }

  function sync() {
    frame = null;
    if (!running) return;

    const id = getChannel();
    const next = id ? findScroller() : null;

    if (!id || !next) {
      detach();
      channelId = null;
      restoring = null;
      return;
    }

    if (id !== channelId || next !== scroller) {
      detach();

      channelId = id;
      attach(next);

      const saved = positions.get(id);

      restoring = saved ? {
        ...saved,
        start: performance.now() + 150,
        end: performance.now() + 1200
      } : null;
    }

    if (restoring && scroller) {
      const now = performance.now();

      if (now >= restoring.start) {
        const max = Math.max(
          0,
          scroller.scrollHeight - scroller.clientHeight
        );

        scroller.scrollTop = restoring.bottom
          ? max
          : Math.max(0, max - restoring.distance);
      }

      if (now >= restoring.end) {
        restoring = null;
        savePosition();
      } else {
        schedule();
      }
    }
  }

  function schedule() {
    if (running && frame === null) {
      frame = requestAnimationFrame(sync);
    }
  }

  window.PluginHost.register({
    id: 'channelscrollrestore',
    name: 'Channel Scroll Restore',
    description:
      'Remembers your scroll position in server channels without affecting DMs (By @Typo)',

    start() {
      if (running) return;

      running = true;

      observer = new MutationObserver(schedule);

      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-nav-chan']
      });

      schedule();
    },

    stop() {
      running = false;
      observer?.disconnect();
      observer = null;

      if (frame !== null) {
        cancelAnimationFrame(frame);
      }

      frame = null;
      restoring = null;

      detach();
      channelId = null;
      positions.clear();
    }
  });
})();
