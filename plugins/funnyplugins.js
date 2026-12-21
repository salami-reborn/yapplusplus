const imasigma = {
  id: 'imasigma',
  name: 'Im a sigma',
  description: `Let's every one of your messages know that you're a sigma`,
  start() {
    window.PluginHost.addFetchTransformer(this.id, content => content + ` \n* (I'm a sigma)`);
  },
  stop() {
    window.PluginHost.removeFetchTransformer(this.id);
  },
};
PluginHost.register(imasigma);
const SIXSEVEN = {
  id: 'SIXSEVEN',
  name: 'SIXSEVEN',
  description: 'HIHI S-S-SIXSEVENNs (makes every message you send have 67)',
  start() {
    window.PluginHost.addFetchTransformer(this.id, content => content + ' 67');
  },
  stop() {
    window.PluginHost.removeFetchTransformer(this.id);
  },
};
PluginHost.register(imasigma); // nvm we're not removing it anymore, i want it to look like yap++ has more plugins heheheheheh even though its useless
PluginHost.register(SIXSEVEN);
