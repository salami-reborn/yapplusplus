(() => {
if (!window._imnotadereStarted) window._imnotadereStarted = false;

function hasOnlyLink(content) {
  const text = content.trim();
  if (!text) return false;
  const unwrapped = text.replace(/^<|>$/g, '');
  return /^(?:https?:\/\/|www\.)[^\s]+$/i.test(unwrapped);
}

function transformText(content) {
  if (content.startsWith('H-HMNPH.. ')) {
    content = content.slice('H-HMNPH.. '.length);
  }
  let words = content.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return content;
  const parts = words.map(word => {
    if (/^(?:https?:\/\/|www\.)/i.test(word)) return word;
    const first = word.charAt(0);
    if (first === ':' || first === ';' || first === '%' || /[0-9]/.test(first)) return word;
    if (/[A-Za-z]/.test(first)) return first + '-' + word;
    return word;
  });
  return 'H-HMNPH.. ' + parts.join(' ');
}

function transformAroundLinks(content) {
  if (hasOnlyLink(content)) return content;
  return transformText(content);
}

window.PluginHost.register({
  id: 'imnotadere',
  name: 'IMNOTADERE',
  description: `A-Adds H-HMNPH.. and s-stutters y-your w-words.. I-it's not like I wanted to make t-this plugin!! HMPH!`,
  start() {
    if (window._imnotadereStarted) return;
    window._imnotadereStarted = true;
    window.PluginHost.addFetchTransformer('imnotadere', function(content) {
      return transformAroundLinks(content);
    });
  },
  stop() {
    window._imnotadereStarted = false;
    window.PluginHost.removeFetchTransformer('imnotadere');
  }
});
})();
