const customtheme = {
  id: 'customtheme',
  name: 'Custom Theme',
  description: 'Become a true yapin user by making it look like whatever you want it to look like! (Made by @shizu)',
  themeEl: null,

  getThemeCss() {
    try { return localStorage.getItem('yapplus.bg.themecss') || ''; } catch (e) { return ''; }
  },

  setThemeCss(v) {
    try { localStorage.setItem('yapplus.bg.themecss', v); } catch (e) {}
    this.applyTheme();
  },

  start() {
    this.applyTheme();
  },

  stop() {
    if (this.themeEl) {
      this.themeEl.remove();
      this.themeEl = null;
    }
  },

  applyTheme() {
    if (!this.themeEl) {
      this.themeEl = document.createElement('style');
      this.themeEl.id = 'ypp-custom-theme-css';
      (document.head || document.documentElement).appendChild(this.themeEl);
    }
    this.themeEl.textContent = this.getThemeCss();
  }
};

window.customtheme = customtheme;
window.PluginHost.register(customtheme);
