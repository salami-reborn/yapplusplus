const bettergifpicker = {
  id: 'bettergifpicker',
  name: 'BetterGifPicker',
  description: 'Makes the gif picker open the favourite category by default (By @frejablehhh)',
  PICKER_CLASSES: '[class*="gif-picker" i], [class*="gifpicker" i], [class*="gif-panel" i], [data-gif-picker]',
  TILE: '[data-gif-url], [data-full-url], [class*="gif-item" i], [class*="gif-result" i]',
  observer: null,
  _frame: null,
  _timers: new Set(),
  _state: new WeakMap(),   
  _onDown: null,

  start() {
    if (this.observer) return;
    const self = this;
    this._onDown = function (e) {
      const t = e.target;
      if (!t || !t.closest) return;
      self.roots().forEach(function (root) {
        if (root.contains(t)) { const st = self._state.get(root); if (st) st.done = true; }
      });
    };
    document.addEventListener('pointerdown', this._onDown, true);
    this.observer = new MutationObserver(function () { self.queue(); });
    this.observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'aria-hidden'] });
    this.scan();
    console.log('[BetterGifPicker] armed');
  },
  stop() {
    if (this.observer) { this.observer.disconnect(); this.observer = null; }
    if (this._onDown) { document.removeEventListener('pointerdown', this._onDown, true); this._onDown = null; }
    if (this._frame) { cancelAnimationFrame(this._frame); this._frame = null; }
    this._timers.forEach(function (t) { clearTimeout(t); });
    this._timers.clear();
    this._state = new WeakMap();
    console.log('[BetterGifPicker] disarmed');
  },

  queue() {
    if (this._frame) return;
    this._frame = requestAnimationFrame(() => { this._frame = null; this.scan(); });
  },

  visible(el) {
    if (!el.isConnected || el.getClientRects().length === 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  },
  roots() {
    const out = new Set();
    document.querySelectorAll('input[placeholder*="klipy" i], input[placeholder*="gif" i]').forEach((input) => {
      let n = input.parentElement;
      while (n && n !== document.body) {
        if (/powered by\s*klipy/i.test(n.textContent || '')) { out.add(n); return; }
        n = n.parentElement;
      }
    });
    if (!out.size) {
      document.querySelectorAll(this.PICKER_CLASSES).forEach((el) => {
        if (el.matches('button, [role="button"], input, a')) return;          
        if (el.parentElement && el.parentElement.closest(this.PICKER_CLASSES)) return; 
        out.add(el);
      });
    }
    return [...out];
  },

  scan() {
    if (!this.observer) return;
    this.roots().forEach((root) => {
      let st = this._state.get(root);
      if (!st) { st = { open: false, done: false }; this._state.set(root, st); }
      const isOpen = this.visible(root);
      if (isOpen && !st.open) {
        st.open = true;
        st.done = false;
        this.attempt(root, st, 0);
      } else if (!isOpen && st.open) {   
        st.open = false;
      }
    });
  },
  attempt(root, st, n) {
    if (!this.observer || st.done || !st.open || !root.isConnected) return;
    const target = this.findFavourites(root);
    if (target) {
      st.done = true;
      target.click();
      return;
    }
    if (n >= 80) { st.done = true; return; } 
    const t = setTimeout(() => { this._timers.delete(t); this.attempt(root, st, n + 1); }, 50);
    this._timers.add(t);
  },
  findFavourites(root) {
    let best = null;
    root.querySelectorAll('*').forEach((el) => {
      if (el.children.length > 0 && [...el.children].some((c) => c.textContent.trim())) return; 
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^favou?rites$/i.test(text)) return;
      if (el.closest(this.TILE)) return;                      
      if (el.closest('input, textarea')) return;
      const clickable = el.closest('button, [role="button"], [role="tab"], a, [tabindex]');
      const target = clickable && root.contains(clickable) ? clickable : el;
      if (target.disabled || target.getAttribute('aria-disabled') === 'true') return;
      if (!best) best = target;
    });
    return best;
  }
};

window.PluginHost.register(bettergifpicker);
