const signature = {
  id: 'signature',
  name: 'Signature',
  description: `Have your own lovely little signature!! (look at this plugin's settings twin <3).`,
  origFetch: null,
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
    if (!this.origFetch) this.origFetch = window.fetch;
    const origFetch = this.origFetch;
    const self = this;

    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const isInsert = url.indexOf('/rest/v1/messages') !== -1
                    && init && init.method === 'POST';
      if (isInsert && init.body) {
        try {
          const body = JSON.parse(init.body);
          if (typeof body.content === 'string') {
            const sig = self.getText();
            if (sig) {
              body.content = body.content + '\n' + sig;
            }
            init.body = JSON.stringify(body);
          }
        } catch (e) {}
      }
      return origFetch.call(this, input, init);
    };
  },
  stop() {
    if (this.origFetch) {
      window.fetch = this.origFetch;
      this.origFetch = null;
    }
  },
};

window.signature = signature;
if (window.PluginHost) window.PluginHost.register(signature);
