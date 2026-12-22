const ghostpeople = {
  id: 'ghostpeople',
  name: 'Let me ghost people in peace',
  description: 'Got that one dude you just want to ghost?? This blocks all read receipts :D',
  origFetch: null,

  start() {
    if (this.origFetch) return;
    this.origFetch = window.fetch;
    const orig = this.origFetch;

    window.fetch = function (input, init) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (url.indexOf('/rest/v1/rpc/mark_read') !== -1) {
          return Promise.resolve(new Response(null, { status: 204 })); // yeah yapper i promise i read that, i just wont tell you who i am so you will forever wonder if i did.. muhehe 
        }
      } catch (e) {}
      return orig.call(this, input, init);
    };
  },

  stop() {
    if (this.origFetch) {
      window.fetch = this.origFetch;
      this.origFetch = null;
    }
  },
};

PluginHost.register(ghostpeople);
