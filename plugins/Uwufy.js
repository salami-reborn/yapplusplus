window.PluginHost.register({
  id: 'uwufy',
  name: 'Uwufy',
  description: 'Awe you just a wittwe siwwy? This pwugin is for you!',
  start() {
    const actions = ['*BLUSHES*', '*SMIRKS*', '*tears*'];
    window.PluginHost.addFetchTransformer(this.id, function(content) {
      content = content.replace(/l/g, 'w').replace(/L/g, 'W').replace(/r/g, 'w').replace(/R/g, 'W');
      const words = content.split(' ');
      const newWords = [];
      for (let i = 0; i < words.length; i++) {
        newWords.push(words[i]);
        if (i < words.length - 1 && Math.random() < 0.25) {
          newWords.push(actions[Math.floor(Math.random() * actions.length)]);
        }
      }
      return newWords.join(' ');
    });
  },
  stop() {
    window.PluginHost.removeFetchTransformer(this.id);
  }
});
