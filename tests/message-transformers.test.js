const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function createHost() {
  const values = new Map();
  const window = {
    fetch: async (_input, init) => JSON.parse(init.body).content,
  };
  const context = vm.createContext({
    window,
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
    AbortController, console, setTimeout, clearTimeout, setInterval, clearInterval,
  });
  const load = name => vm.runInContext(fs.readFileSync(`plugins/${name}.js`, 'utf8'), context);
  load('0core');
  context.PluginHost = window.PluginHost;
  return { window, host: window.PluginHost, load };
}

test('stopping a fetch wrapper leaves enabled message transformers active', async () => {
  const { window, host, load } = createHost();
  load('funnyplugins');
  load('Uwufy');
  const sigma = host.all().find(plugin => plugin.id === 'imasigma');
  const sixtySeven = host.all().find(plugin => plugin.id === 'SIXSEVEN');
  const uwufy = host.all().find(plugin => plugin.id === 'uwufy');
  const wrapper = host.register({
    id: 'test-wrapper',
    start() {
      this.previousFetch = window.fetch;
      window.fetch = (...args) => this.previousFetch(...args);
    },
    stop() {
      window.fetch = this.previousFetch;
    },
  });
  const send = () => window.fetch('/rest/v1/messages', {
    method: 'POST', body: JSON.stringify({ content: 'hello' }),
  });

  // Start the wrapper before any message transformer.
  await host.setEnabled(wrapper, true);
  await host.setEnabled(uwufy, true);
  await host.setEnabled(sigma, true);
  await host.setEnabled(sixtySeven, true);
  await host.setEnabled(uwufy, false);
  await host.setEnabled(wrapper, false);
  assert.equal(await send(), "hello \n* (I'm a sigma) 67");
  await host.setEnabled(sigma, false);
  assert.equal(await send(), 'hello 67');
  await host.setEnabled(sixtySeven, false);
  assert.equal(await send(), 'hello');
  await host.setEnabled(sigma, true);
  assert.equal(await send(), "hello \n* (I'm a sigma)");
});
