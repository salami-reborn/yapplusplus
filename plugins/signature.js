const signature = {
  id: 'signature',
  name: 'Signature',
  description: `Have your own lovely little signature!! (look at this plugin's settings).`,
  storageKey: 'yapplus.signature.text',
  getText() {
    try {
      const t = localStorage.getItem(this.storageKey);
      return t || '';
    } catch (e) {
      return '';
    }
  },
  setText(t) {
    try {
      localStorage.setItem(this.storageKey, t);
    } catch (e) {}
  },
  start() {
    window.PluginHost.addFetchTransformer(this.id, content => {
      const sig = this.getText();
      return sig ? content + '\n' + sig : content;
    });
  },
  stop() {
    window.PluginHost.removeFetchTransformer(this.id);
  },
};

window.signature = signature;
if (window.PluginHost) window.PluginHost.register(signature);
