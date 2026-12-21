const hidemedia = {
  id: 'hidemedia',
  name: 'HideMedia',
  description: 'Hides all attachments and embeds until you click to show them, A hover button re-hides them (By @frejablehhh)',

  MEDIA: [
    '.msg-image',
    '.msg-linkimgs',
    '.file-card',
    '.invite-embed',
    '[class*="embed" i]',
    '[class*="attachment" i]',
    'video',
    'audio'
  ],

  revealed: new Set(),
  observer: null,
  cssEl: null,
  _timer: null,

  ICON_HIDE:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>' +
    '<line x1="1" y1="1" x2="23" y2="23"/></svg>',
  ICON_SHOW:
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',

  start() {
    if (this.observer) return;
    this.injectCss();
    this.observer = new MutationObserver(() => this.queue());
    this.observer.observe(document.body, { childList: true, subtree: true });
    this.scan();
    console.log('[HideMedia] armed');
  },

  stop() {
    if (this.observer) { this.observer.disconnect(); this.observer = null; }
    if (this._timer) { cancelAnimationFrame(this._timer); this._timer = null; }
    document.querySelectorAll('[data-yp-hm]').forEach((m) => m.removeAttribute('data-yp-hm'));
    document.querySelectorAll('.yp-hm-btn, .yp-hm-note').forEach((n) => n.remove());
    document.querySelectorAll('.yp-hm-target').forEach((n) => n.classList.remove('yp-hm-target'));
    if (this.cssEl) { this.cssEl.remove(); this.cssEl = null; }
    this.revealed.clear();
    console.log('[HideMedia] disarmed');
  },

  injectCss() {
    if (this.cssEl || document.getElementById('yp-hm-css')) return;
    const sel = '.messages .msg:not([data-yp-hm="0"]) :is(' + this.MEDIA.join(', ') + ')' +
      ':not(.reply-preview *):not(.msg-gutter *):not(.msg-actions *):not(.yp-hm-note *)' +
      ',\n.messages .msg:not([data-yp-hm="0"]) .yp-hm-target';
    const css = document.createElement('style');
    css.id = 'yp-hm-css';
    css.textContent = `
      ${sel} { display: none !important; }
      .yp-hm-btn {
        display: flex; align-items: center; justify-content: center;
        width: 28px; height: 28px; padding: 0;
        background: transparent; border: none; border-radius: 4px;
        color: var(--text-muted, #b5bac1); cursor: pointer;
        transition: background .1s, color .1s;
      }
      .yp-hm-btn:hover { background: var(--bg-modifier-hover, #4e5058); color: var(--text-normal, #dbdee1); }
      .yp-hm-btn.is-on { color: var(--accent, #e27ed3); }
      .yp-hm-note {
        display: inline-flex; align-items: center; gap: 6px;
        margin: 4px 0 2px; padding: 4px 10px;
        background: var(--bg-elev, #1e1f22); color: var(--text-muted, #b5bac1);
        border: 1px solid var(--border, #3f4147); border-radius: 8px;
        font: 600 12px/1.2 "Segoe UI", system-ui, sans-serif;
        cursor: pointer; user-select: none;
      }
      .yp-hm-note:hover { color: var(--text-normal, #dbdee1); background: var(--bg-modifier-hover, #35373c); }
      .yp-hm-note svg { width: 14px; height: 14px; flex: none; }
    `;
    (document.head || document.documentElement).appendChild(css);
    this.cssEl = css;
  },

  queue() {
    if (this._timer) return;
    this._timer = requestAnimationFrame(() => { this._timer = null; this.scan(); });
  },

  mediaOf(msg) {
    const found = new Set();
    msg.querySelectorAll(this.MEDIA.join(',')).forEach((el) => {
      if (el.closest('.yp-hm-note, .reply-preview, .msg-gutter, .msg-actions')) return;
      const parent = el.parentElement && el.parentElement.closest(this.MEDIA.join(','));
      if (parent && msg.contains(parent) && !parent.closest('.reply-preview')) return;
      found.add(el);
    });
    return [...found];
  },
  targetOf(msg, el) {
    const stop = '.msg-text, .msg-author, .msg-head, .msg-actions, .msg-gutter, .reply-preview, .reactions';
    let n = el;
    while (n.parentElement && n.parentElement !== msg &&
           !n.parentElement.matches('.messages, .msg-block, .msg') &&
           !n.parentElement.querySelector(stop)) {
      n = n.parentElement;
    }
    return n;
  },
  actionsFor(msg) {
    let actions = msg.querySelector('.msg-actions');
    if (actions) return actions;
    const block = msg.closest('.msg-block');
    if (block && block.querySelectorAll('.msg[data-message-id]').length === 1) {
      return block.querySelector('.msg-actions');
    }
    return null;
  },

  scan() {
    if (!this.observer) return;
    document.querySelectorAll('.messages .msg[data-message-id]').forEach((msg) => {
      if (msg.closest('[data-yp-ghost]')) return;
      const id = msg.getAttribute('data-message-id');
      const media = this.mediaOf(msg);
      const hiddenNow = !this.revealed.has(id);
      const actions = this.actionsFor(msg);
      let btn = actions && actions.querySelector('.yp-hm-btn[data-hm-id="' + id + '"]');
      let note = msg.querySelector('.yp-hm-note');
      if (!media.length) {
        if (btn) btn.remove();
        if (note) note.remove();
        if (msg.hasAttribute('data-yp-hm')) msg.removeAttribute('data-yp-hm');
        return;
      }
      const targets = media.map((el) => this.targetOf(msg, el));
      targets.forEach((t) => { if (!t.classList.contains('yp-hm-target')) t.classList.add('yp-hm-target'); });
      if (hiddenNow) {
        if (msg.hasAttribute('data-yp-hm')) msg.removeAttribute('data-yp-hm');
        media.forEach((el) => { if (el.tagName === 'VIDEO' || el.tagName === 'AUDIO') { try { el.pause(); } catch (e) {} } });
      } else if (msg.getAttribute('data-yp-hm') !== '0') {
        msg.setAttribute('data-yp-hm', '0');
      }
      if (actions && !btn) {
        btn = this.makeButton(id);
        const more = actions.querySelector('button[aria-label="More"], button[title="More"], button[title="More options"], button[aria-haspopup="menu"]');
        if (more) more.before(btn); else actions.appendChild(btn);
      }
      if (btn) this.paintButton(btn, hiddenNow);
      if (hiddenNow) {
        if (!note) {
          note = this.makeNote(id);
          const first = targets[0];
          if (first.parentNode) first.parentNode.insertBefore(note, first);
        }
      } else if (note) {
        note.remove();
      }
    });
  },

  makeButton(id) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'yp-hm-btn';
    btn.setAttribute('data-hm-id', id);
    btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.toggle(id); });
    return btn;
  },

  paintButton(btn, hiddenNow) {
    const label = hiddenNow ? 'Show media' : 'Hide media';
    if (btn.getAttribute('aria-label') === label) return;
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.classList.toggle('is-on', hiddenNow);
    btn.innerHTML = hiddenNow ? this.ICON_SHOW : this.ICON_HIDE;
  },

  makeNote(id) {
    const note = document.createElement('div');
    note.className = 'yp-hm-note';
    note.setAttribute('role', 'button');
    note.tabIndex = 0;
    note.innerHTML = this.ICON_SHOW + '<span>Media hidden, click to show</span>';
    const go = (e) => { e.preventDefault(); e.stopPropagation(); this.toggle(id); };
    note.addEventListener('click', go);
    note.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    return note;
  },

  toggle(id) {
    if (this.revealed.has(id)) this.revealed.delete(id); else this.revealed.add(id);
    this.scan();
  }
};

window.PluginHost.register(hidemedia);
