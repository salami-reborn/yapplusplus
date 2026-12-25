if (!window.__gyaruInstalled) {
  window.__gyaruInstalled = true;
  const emojis = ['💖','💅','✨','😭','🎀','💗','🌸'];
  let lastEmoji = null;
  function pick() {
    let e;
    do { e = emojis[Math.floor(Math.random() * emojis.length)]; } while (e === lastEmoji);
    lastEmoji = e;
    return e;
  }
  function hasOnlyLink(content) {
    const text = content.trim();
    if (!text) return false;
    const unwrapped = text.replace(/^<|>$/g, '');
    return /^(?:https?:\/\/|www\.)[^\s]+$/i.test(unwrapped);
  }
  function transformText(content) {
    const words = content.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return content;
    const parts = [];
    for (let i = 0; i < words.length; i++) {
      parts.push(pick());
      parts.push(words[i]);
    }
    parts.push(pick());
    return parts.join(' ');
  }
  function transformTextPreservingEdges(content) {
    if (!content.trim()) return content;
    const leading = content.match(/^\s*/)[0];
    const trailing = content.match(/\s*$/)[0];
    return leading + transformText(content.trim()) + trailing;
  }
  function transformAroundLinks(content) {
    if (hasOnlyLink(content)) return content;
    const re = /(?:https?:\/\/|www\.)[^\s]+/gi;
    const parts = [];
    let position = 0;
    let match;
    while ((match = re.exec(content)) !== null) {
      parts.push(content.slice(position, match.index));
      parts.push(match[0]);
      position = match.index + match[0].length;
    }
    parts.push(content.slice(position));
    return parts.map((part, index) => index % 2 === 0 ? transformTextPreservingEdges(part) : part).join('');
  }
  window.PluginHost.register({
    id: 'gyaru',
    name: 'Gyaru',
    description: 'Makes you very very slayy (just puts girlie emojis inbetween your messages)',
    start() {
      window.PluginHost.addFetchTransformer('gyaru', function(content) {
        return transformAroundLinks(content);
      });
    },
    stop() {
      window.PluginHost.removeFetchTransformer('gyaru');
    }
  });
}
