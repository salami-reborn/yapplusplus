const draftsaved = {
  id: 'draftsaved',
  name: 'Draft Saver',
  description:
    'Saves your unsent message drafts per channel so you dont lose them if you refresh or switch channels. (By @ood)',
  origFetch: null,
  origAddEventListener: null,
  addEventListenerWrapper: null,
  saveTimer: null,
  pendingSaveKey: null,
  pendingSaveValue: null,
  active: false,
  composer: null,
  composerKey: null,
  inputHandler: null,
  keydownHandler: null,
  attachObserver: null,
  isRestoring: false,
  pendingRestore: false,

  getKey() {
    const channel = document.querySelector(
      '.chat-row.active[data-nav-chan], .channel-row.active[data-nav-chan], [data-nav-chan].active',
    );
    const cid = channel?.getAttribute('data-nav-chan');
    return cid ? `yapplus.draft.${cid}` : null;
  },

  findComposer() {
    return (
      document.querySelector('.composer textarea, .composer-box textarea, textarea.msg-input') ||
      document.querySelector('.composer textarea')
    );
  },

  start() {
    const self = this;
    if (this.active) return;
    this.active = true;

    this.origAddEventListener = WebSocket.prototype.addEventListener;
    const origAddEL = this.origAddEventListener;

    this.addEventListenerWrapper = function (type, listener, options) {
      if (type !== 'message') return origAddEL.call(this, type, listener, options);
      const wrapped = function (ev) {
        if (self.active && !self.isRestoring && !self.pendingRestore) {
          try {
            const frame = JSON.parse(ev.data);
            const data = frame && frame.payload && frame.payload.data;
            if (
              data &&
              data.table === 'messages' &&
              (data.type === 'INSERT' || frame.event === 'INSERT')
            ) {
              const record = data.record;
              const channel = document.querySelector(
                '.chat-row.active[data-nav-chan], .channel-row.active[data-nav-chan], [data-nav-chan].active',
              );
              const cid = channel?.getAttribute('data-nav-chan');
              if (record && record.channel_id === cid) {
                const key = self.getKey();
                if (key) localStorage.removeItem(key);
              }
            }
          } catch (e) {}
        }
        return listener.call(this, ev);
      };
      return origAddEL.call(this, type, wrapped, options);
    };
    WebSocket.prototype.addEventListener = this.addEventListenerWrapper;

    this.installListeners();
    console.log('[DraftSaver] armed');
  },

  installListeners() {
    const self = this;
    const attach = () => {
      if (!self.active) return false;
      const composer = this.findComposer();
      if (!composer) return false;
      const key = self.getKey();
      if (composer === self.composer) {
        if (key !== self.composerKey) self.switchChannel(composer, key);
        return true;
      }
      if (self.composer) {
        self.composer.removeEventListener('input', self.inputHandler);
        self.composer.removeEventListener('keydown', self.keydownHandler);
        delete self.composer.dataset.ypDraftHooked;
      }
      if (composer.dataset.ypDraftHooked) return false;
      self.composer = composer;
      self.composerKey = key;
      composer.dataset.ypDraftHooked = '1';

      self.restoreDraft(composer, key);

      self.inputHandler = () => {
        if (self.isRestoring) return;
        const key = self.getKey();
        if (self.saveTimer && self.pendingSaveKey && self.pendingSaveKey !== key) {
          self.saveDraft(composer, self.pendingSaveKey, self.pendingSaveValue);
        }
        self.pendingSaveKey = key;
        self.pendingSaveValue = composer.value;
        clearTimeout(self.saveTimer);
        self.saveTimer = setTimeout(() => {
          self.saveDraft(composer, key, self.pendingSaveValue);
          self.pendingSaveKey = null;
          self.pendingSaveValue = null;
          self.saveTimer = null;
        }, 400);
      };
      composer.addEventListener('input', self.inputHandler);

      self.keydownHandler = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          const key = self.getKey();
          setTimeout(() => {
            if (self.active && key && composer.value === '') localStorage.removeItem(key);
          }, 50);
        }
      };
      composer.addEventListener('keydown', self.keydownHandler);
      return true;
    };

    if (!attach()) {
      this.attachObserver = new MutationObserver(() => {
        if (attach() && self.attachObserver) {
          self.attachObserver.disconnect();
          self.attachObserver = null;
        }
      });
      this.attachObserver.observe(document.body, { childList: true, subtree: true });
    }

    if (!this.navObserver) {
      this.navObserver = new MutationObserver(() => {
        const composer = this.findComposer();
        if (composer && (composer !== this.composer || this.getKey() !== this.composerKey))
          this.installListeners();
      });
      this.navObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'data-nav-chan'],
      });
    }
  },

  switchChannel(composer, nextKey) {
    const previousKey = this.composerKey;
    if (this.saveTimer && this.pendingSaveKey === previousKey) {
      this.saveDraft(composer, previousKey, this.pendingSaveValue);
    } else if (previousKey && composer.value && composer.value.trim()) {
      this.saveDraft(composer, previousKey, composer.value);
    }
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.pendingSaveKey = null;
    this.pendingSaveValue = null;
    this.composerKey = nextKey;
    this.restoreDraft(composer, nextKey, true);
  },

  saveDraft(composer, key = this.getKey(), value = composer.value) {
    if (!key) return;
    if (value && value.trim()) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  },

  restoreDraft(composer, key = this.getKey(), clearIfMissing = false) {
    const saved = key ? localStorage.getItem(key) : null;
    if (saved || clearIfMissing) {
      this.isRestoring = true;
      composer.value = saved || '';
      composer.dispatchEvent(new Event('input', { bubbles: true }));
      setTimeout(() => {
        this.isRestoring = false;
      }, 100);
    }
  },

  stop() {
    this.active = false;
    if (this.origAddEventListener) {
      if (WebSocket.prototype.addEventListener === this.addEventListenerWrapper) {
        WebSocket.prototype.addEventListener = this.origAddEventListener;
      }
    }
    this.origAddEventListener = null;
    this.addEventListenerWrapper = null;
    if (this.navObserver) {
      this.navObserver.disconnect();
      this.navObserver = null;
    }
    if (this.attachObserver) {
      this.attachObserver.disconnect();
      this.attachObserver = null;
    }
    if (this.saveTimer && this.composer)
      this.saveDraft(this.composer, this.pendingSaveKey, this.pendingSaveValue);
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    this.pendingSaveKey = null;
    this.pendingSaveValue = null;
    if (this.composer) {
      this.composer.removeEventListener('input', this.inputHandler);
      this.composer.removeEventListener('keydown', this.keydownHandler);
      delete this.composer.dataset.ypDraftHooked;
    }
    this.composer = null;
    this.composerKey = null;
    this.inputHandler = null;
    this.keydownHandler = null;
    console.log('[DraftSaver] disarmed');
  },
};

PluginHost.register(draftsaved);
