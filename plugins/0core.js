/**
 * Shared plugin lifecycle manager. It serializes lifecycle transitions,
 * reports plugin status, and releases context-managed resources on stop.
 * @namespace PluginHost
 */
window.YapPlus = window.YapPlus || {};
window.YapPlus.PluginHost = {
  plugins: [],
  listeners: new Set(),
  fetchTransformers: [],
  _records: new Map(),
  _fetchPatched: false,

  /**
   * Register a plugin and restore its saved enabled state.
   * @param {object} plugin Plugin descriptor with id and optional start/stop methods.
   * @param {{enabledByDefault?: boolean}} [options]
   * @returns {object} Registered descriptor (or existing descriptor with the same id).
   * @throws {TypeError} If the descriptor has no non-empty string id.
   */
  register(plugin, options = {}) {
    if (
      !plugin ||
      typeof plugin !== 'object' ||
      typeof plugin.id !== 'string' ||
      !plugin.id.trim()
    ) {
      throw new TypeError('A plugin must have a non-empty id.');
    }
    if (this.plugins.some((item) => item.id === plugin.id)) {
      console.warn('[Yap++] Duplicate plugin id ignored:', plugin.id);
      return this.plugins.find((item) => item.id === plugin.id);
    }
    if (typeof plugin.start !== 'function') plugin.start = function () {};
    if (typeof plugin.stop !== 'function') plugin.stop = function () {};
    const record = {
      state: 'disabled',
      error: null,
      operation: null,
      cleanups: new Set(),
      context: null,
      started: false,
    };
    this.plugins.push(plugin);
    this._records.set(plugin, record);
    const key = `yapplus.plugin.${plugin.id}`;
    if (localStorage.getItem(key) === null && options.enabledByDefault)
      localStorage.setItem(key, '1');
    if (localStorage.getItem(key) === '1') void this.enable(plugin);
    this._emit(plugin);
    return plugin;
  },

  _emit(plugin) {
    for (const listener of [...this.listeners]) {
      try {
        listener(plugin, this.getStatus(plugin));
      } catch (error) {
        console.error('[Yap++] Plugin host listener failed', error);
      }
    }
  },

  _record(plugin) {
    const record = this._records.get(plugin);
    if (!record) throw new Error('Plugin is not registered.');
    return record;
  },

  /** Build resource helpers tied to one plugin lifecycle record.
   * @private
   * @param {object} plugin Registered plugin.
   * @param {object} record Internal lifecycle state.
   * @returns {object} Lifecycle context passed to start and stop.
   */
  _context(plugin, record) {
    const track = (cleanup) => {
      let active = true;
      const dispose = () => {
        if (!active) return;
        active = false;
        record.cleanups.delete(dispose);
        try {
          cleanup();
        } catch (error) {
          console.error(`[Yap++] ${plugin.id} cleanup failed`, error);
        }
      };
      record.cleanups.add(dispose);
      return dispose;
    };
    return {
      id: plugin.id,
      get signal() {
        return record.context?.controller.signal;
      },
      onCleanup: track,
      listen(target, type, listener, options) {
        target.addEventListener(type, listener, options);
        return track(() => target.removeEventListener(type, listener, options));
      },
      timeout(callback, delay, ...args) {
        let dispose;
        const id = setTimeout(() => {
          dispose?.();
          callback(...args);
        }, delay);
        dispose = track(() => clearTimeout(id));
        return id;
      },
      interval(callback, delay, ...args) {
        const id = setInterval(callback, delay, ...args);
        track(() => clearInterval(id));
        return id;
      },
      observe(observer, target, options) {
        observer.observe(target, options);
        track(() => observer.disconnect());
        return observer;
      },
      addFetchTransformer(id, transform) {
        thisHost.addFetchTransformer(id, transform);
        track(() => thisHost.removeFetchTransformer(id));
      },
    };
  },

  /** Enable a plugin, waiting for an in-progress transition when necessary.
   * @param {object} plugin Registered plugin.
   * @returns {Promise<boolean>} True when enabled; false if start failed.
   */
  async enable(plugin) {
    const record = this._record(plugin);
    if (record.state === 'enabled') return true;
    if (record.operation) return record.operation;
    record.error = null;
    record.state = 'starting';
    record.context = { controller: new AbortController() };
    const context = this._context(plugin, record);
    this._emit(plugin);
    const operation = (async () => {
      try {
        record.started = true;
        await plugin.start(context);
        record.state = 'enabled';
        return true;
      } catch (error) {
        record.error = error;
        record.state = 'error';
        record.context.controller.abort();
        try {
          await plugin.stop(context);
        } catch (stopError) {
          console.error(`[Yap++] Plugin ${plugin.id} recovery stop failed`, stopError);
        }
        record.started = false;
        await this._cleanup(plugin, record);
        console.error(`[Yap++] Plugin ${plugin.id} failed to start`, error);
        return false;
      } finally {
        record.operation = null;
        this._emit(plugin);
      }
    })();
    record.operation = operation;
    return operation;
  },

  /** Stop a plugin and dispose context-tracked resources.
   * @param {object} plugin Registered plugin.
   * @returns {Promise<boolean>} True when stopped successfully.
   */
  async disable(plugin) {
    const record = this._record(plugin);
    if (record.operation) await record.operation;
    if (record.state === 'disabled') return true;
    record.state = 'stopping';
    this._emit(plugin);
    const operation = (async () => {
      let ok = true;
      if (record.context) record.context.controller.abort();
      if (record.started) {
        try {
          await plugin.stop(record.context ? this._context(plugin, record) : undefined);
        } catch (error) {
          ok = false;
          record.error = error;
          console.error(`[Yap++] Plugin ${plugin.id} failed to stop`, error);
        }
      }
      record.started = false;
      await this._cleanup(plugin, record);
      record.context = null;
      record.state = ok ? 'disabled' : 'error';
      return ok;
    })();
    record.operation = operation;
    try {
      return await operation;
    } finally {
      record.operation = null;
      this._emit(plugin);
    }
  },

  async _cleanup(plugin, record) {
    for (const dispose of [...record.cleanups].reverse()) dispose();
    record.cleanups.clear();
  },

  /** Restart a plugin through its normal stop and start lifecycle.
   * @param {object} plugin Registered plugin.
   * @returns {Promise<boolean>} Whether the new start succeeded.
   */
  async restart(plugin) {
    await this.disable(plugin);
    return this.enable(plugin);
  },
  /** Persist an enabled preference and apply it immediately.
   * @param {object} plugin Registered plugin.
   * @param {boolean} enabled Desired state.
   * @returns {Promise<boolean>}
   */
  async setEnabled(plugin, enabled) {
    localStorage.setItem(`yapplus.plugin.${plugin.id}`, enabled ? '1' : '0');
    return enabled ? this.enable(plugin) : this.disable(plugin);
  },
  isEnabled(plugin) {
    return localStorage.getItem(`yapplus.plugin.${plugin.id}`) === '1';
  },
  /** Read the current lifecycle state and any start/stop error.
   * @param {object} plugin Registered plugin.
   * @returns {{state: string, error: string|null}}
   */
  getStatus(plugin) {
    const record = this._records.get(plugin);
    return record
      ? {
          state: record.state,
          error: record.error ? String(record.error.message || record.error) : null,
        }
      : { state: 'unregistered', error: null };
  },
  all() {
    return this.plugins.slice();
  },
  /** Subscribe to lifecycle status changes.
   * @param {(plugin: object, status: {state: string, error: string|null}) => void} fn Listener.
   * @returns {() => void} Unsubscribe function.
   */
  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  /**
   * Add or replace a transformer for outgoing message text.
   * The transformer runs only while its owning plugin is enabled.
   * @param {string} id Owning plugin id.
   * @param {(content: string) => string} fn Text transformation.
   */
  addFetchTransformer(id, fn) {
    this.removeFetchTransformer(id);
    this.fetchTransformers.push({ id, fn });
    if (this._fetchPatched) return;
    this._fetchPatched = true;
    const origFetch = window.fetch;
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const isInsert =
        url.includes('/rest/v1/messages') &&
        init &&
        init.method === 'POST' &&
        typeof init.body === 'string';
      if (isInsert) {
        try {
          const body = JSON.parse(init.body);
          if (typeof body.content === 'string') {
            for (const transformer of window.YapPlus.PluginHost.fetchTransformers) {
              if (window.YapPlus.PluginHost.isEnabled({ id: transformer.id })) {
                const next = transformer.fn(body.content);
                if (typeof next === 'string') body.content = next;
              }
            }
            init = { ...init, body: JSON.stringify(body) };
          }
        } catch (error) {
          console.error('[Yap++] Message transform failed', error);
        }
      }
      return origFetch.call(this, input, init);
    };
  },
  /** Remove a plugin's outgoing message transformer.
   * @param {string} id Owning plugin id.
   */
  removeFetchTransformer(id) {
    this.fetchTransformers = this.fetchTransformers.filter((item) => item.id !== id);
  },
};
const thisHost = window.YapPlus.PluginHost;
window.PluginHost = thisHost;
