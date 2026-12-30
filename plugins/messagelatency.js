// MessageLatency for Yap++ by @Typo 
;(() => {
  "use strict";

  const ID = "messagelatency";
  const NAME = "MessageLatency";
  const SETTING = "yapplus.messagelatency.thresholdSeconds";
  const DEFAULT_SECONDS = 2;
  const ROW = ".msg[data-message-id]";
  const MARK = "[data-yp-latency]";
  const TOOLS = ".yp-plugin-row";
  const BUTTON = "[data-yp-latency-settings]";
  const API = new Set([
    "https://api.yapper.website",
    "https://dnfkuqzddwvtdojzgmdm.supabase.co",
    "https://www.yapin.gg",
    "https://yapin.gg",
    "https://yapper.website",
    "https://www.yapper.website",
  ]);

  let running = false, generation = 0;
  let observer, style, controller, dialog, tooltip, anchor, locked;
  let frame = 0, seconds = DEFAULT_SECONDS;
  const samples = new Map();
  const dirty = new Set();
  const restore = [];

  function readThreshold() {
    try {
      const raw = localStorage.getItem(SETTING);
      const n = Number(raw);
      if (raw?.trim() && Number.isFinite(n) && n >= 0 && n <= 60) return n;
    } catch {}
    return DEFAULT_SECONDS;
  }

  function isInsert(method, input) {
    if (typeof method !== "string" || method.toUpperCase() !== "POST") return false;
    try {
      const url = new URL(typeof input === "string" ? input : input.url || input.href, location.href);
      return API.has(url.origin) && /^\/rest\/v1\/messages\/?$/.test(url.pathname);
    } catch { return false; }
  }

  function remember(result, elapsed, run) {
    if (!running || run !== generation || !Number.isFinite(elapsed) || elapsed < 0) return;
    for (const row of Array.isArray(result) ? result : [result]) {
      const id = row?.id;
      if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) continue;
      samples.delete(id);
      samples.set(id, elapsed);
      if (samples.size > 500) {
        const oldest = samples.keys().next().value;
        samples.delete(oldest);
        queueById(oldest);
      }
      queueById(id);
    }
  }
  function hook(object, key, make) {
    const previous = object[key];
    const wrapped = make(previous);
    object[key] = wrapped;
    restore.push(() => { if (object[key] === wrapped) object[key] = previous; });
  }

  function monitor(run) {
    const active = () => running && run === generation;
    hook(window, "fetch", previous => function (input, init) {
      if (!active() || !isInsert(init?.method ?? input?.method, input))
        return previous.apply(this, arguments);

      const started = performance.now();
      const promise = previous.apply(this, arguments);
      promise.then(async response => {
        if (!active() || !response.ok) return;
        const elapsed = performance.now() - started;
        if (response.status === 204 || response.headers?.get("content-length") === "0") {
          if (typeof init?.body === "string") remember(JSON.parse(init.body), elapsed, run);
          return;
        }
        remember(await response.clone().json(), elapsed, run);
      }).catch(() => {});
      return promise;
    });
    if (!window.XMLHttpRequest) return;
    const xhr = window.XMLHttpRequest.prototype;
    const inserts = new WeakSet();
    hook(xhr, "open", previous => function (method, url) {
      const value = previous.apply(this, arguments);
      if (active()) {
        if (isInsert(method, url)) inserts.add(this);
        else inserts.delete(this);
      }
      return value;
    });
    hook(xhr, "send", previous => function (body) {
      if (!active() || !inserts.has(this)) return previous.apply(this, arguments);
      const started = performance.now();
      const done = () => {
        if (!active() || this.status < 200 || this.status >= 300) return;
        const elapsed = performance.now() - started;
        try {
          const value = this.status === 204 ? JSON.parse(body) :
            this.responseType === "json" ? this.response : JSON.parse(this.responseText);
          remember(value, elapsed, run);
        } catch {}
      };
      this.addEventListener("loadend", done, { once: true, signal: controller.signal });
      try { return previous.apply(this, arguments); }
      catch (error) { this.removeEventListener("loadend", done); throw error; }
    });
  }

  function duration(ms) {
    if (ms < 1000) return Math.round(ms) + " ms";
    const n = Math.round(ms / 10) / 100;
    return n + (n === 1 ? " second" : " seconds");
  }

  const signal = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' +
    '<rect x="1" y="11" width="3" height="4" rx=".85"/>' +
    '<rect x="6" y="7" width="3" height="8" rx=".85"/>' +
    '<rect x="11" y="2" width="3" height="13" rx=".85"/></svg>';

  function hide() {
    anchor = null;
    locked = false;
    tooltip?.remove();
  }

  function show(button, pin = false) {
    if (!running || !button.isConnected) return;
    if (anchor !== button) hide();
    anchor = button;
    locked = pin;
    tooltip.textContent = button.getAttribute("aria-label");
    document.body.append(tooltip);
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2, w = tooltip.offsetWidth, h = tooltip.offsetHeight;
    const left = Math.max(6, Math.min(x - w / 2, window.innerWidth - w - 6));
    const below = box.top < h + 12;
    tooltip.style.left = left + "px";
    tooltip.style.top = (below ? box.bottom + 7 : box.top - h - 7) + "px";
    tooltip.style.setProperty("--ml-pointer", Math.max(9, Math.min(w - 9, x - left)) + "px");
    tooltip.classList.toggle("below", below);
  }

  function marker() {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = signal;
    button.onpointerenter = e => { if (e.pointerType !== "touch" && !locked) show(button); };
    button.onpointerleave = () => {
      if (anchor === button && !locked && !button.matches(":focus-visible")) hide();
    };
    button.onfocus = () => { if (button.matches(":focus-visible")) show(button); };
    button.onblur = () => { if (anchor === button) hide(); };
    button.onpointerdown = button.onmousedown = e => e.stopPropagation();
    button.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      if (anchor === button && locked) hide();
      else show(button, true);
    };
    return button;
  }

  function paint(row) {
    const id = row.dataset.messageId;
    const ms = samples.get(id);
    const old = [...row.querySelectorAll(MARK)].filter(el => el.closest(".msg") === row);
    const eligible = ms !== undefined && ms >= seconds * 1000 &&
      !row.matches(".pending,.failed,.blocked-msg,.call-note,.ephemeral");
    const head = eligible && row.querySelector(":scope > .msg-body > .msg-head, :scope > .msg-head");
    const author = head && head.querySelector(":scope > .msg-author:not(.webhook-author)");
    const gutter = eligible && !head && row.matches(".grouped") && row.querySelector(":scope > .msg-gutter");
    const target = author ? head : gutter;
    let current;
    for (const item of old) {
      if (item.parentNode === target && !current && item.dataset.ypLatency === id) current = item;
      else {
        if (anchor === item) hide();
        item.remove();
      }
    }
    if (!target) return;
    const button = current || marker();
    button.dataset.ypLatency = id;
    button.dataset.level = ms >= 10000 ? "high" : ms >= 5000 ? "medium" : "low";
    const clock = gutter && gutter.querySelector(".msg-hover-time")?.textContent.trim();
    const message = "This message took " + duration(ms) + " to send.";
    button.setAttribute("aria-label", clock ? clock + " · " + message : message);
    if (!current) target.insertBefore(button, author || target.firstChild);
  }

  function configure(button) {
    if (dialog) return;
    const panel = document.createElement("dialog");
    panel.id = "yp-latency-config";
    panel.setAttribute("aria-labelledby", "yp-latency-title");
    panel.innerHTML = `
      <form method="dialog">
        <h2 id="yp-latency-title">MessageLatency</h2>
        <p>Show a signal icon when one of your messages takes at least this long to send.</p>
        <label for="yp-latency-min">Minimum delay in seconds</label>
        <input id="yp-latency-min" type="number" min="0" max="60" step="0.1" inputmode="decimal" required>
        <p>Use 0 to see every send. Hover, focus or tap an icon to see the delay.</p>
        <div><button type="button">Cancel</button><button type="submit">Save</button></div>
      </form>`;
    const input = panel.querySelector("input");
    input.value = String(seconds);
    panel.querySelector("button").onclick = () => panel.close();
    panel.querySelector("form").onsubmit = e => {
      e.preventDefault();
      seconds = input.valueAsNumber;
      try { localStorage.setItem(SETTING, String(seconds)); } catch {}
      panel.close();
      document.querySelectorAll(ROW).forEach(queue);
    };
    panel.onclose = () => {
      panel.remove();
      if (dialog === panel) {
        dialog = null;
        if (button.isConnected) button.focus({ preventScroll: true });
      }
    };
    panel.onkeydown = e => e.stopPropagation();
    dialog = panel;
    document.body.append(panel);
    panel.showModal();
    input.focus();
    input.select();
  }

  function addSettings(row) {
    if (row.querySelector(".yp-plugin-name")?.textContent.trim() !== NAME) return;
    const actions = row.querySelector(".yp-row-actions");
    if (!actions || actions.querySelector(BUTTON)) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "yp-gear-btn";
    button.dataset.ypLatencySettings = "";
    button.title = "MessageLatency settings";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-haspopup", "dialog");
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h3m6 0h7M4 17h7m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/></svg>';
    button.onclick = e => { e.stopPropagation(); configure(button); };
    actions.prepend(button);
  }

  function flush() {
    frame = 0;
    if (!running) return;
    for (const el of dirty) {
      if (!el.isConnected) continue;
      if (el.matches(TOOLS)) addSettings(el);
      else if (el.matches(".msg")) paint(el);
    }
    dirty.clear();
    if (anchor && !anchor.isConnected) hide();
  }
  function queue(el) {
    dirty.add(el);
    if (!frame) frame = requestAnimationFrame(flush);
  }
  function queueById(id) {
    document.querySelectorAll('.msg[data-message-id="' + id + '"]').forEach(queue);
  }
  function observe(changes) {
    for (const change of changes) {
      const el = change.target;
      if (change.type === "attributes") {
        if (el.matches(".msg") && (samples.has(el.dataset.messageId) || el.querySelector(MARK))) queue(el);
        continue;
      }
      const parent = el.closest?.(".msg," + TOOLS);
      if (parent && (parent.matches(TOOLS) || samples.has(parent.dataset.messageId) || parent.querySelector(MARK))) queue(parent);
      for (const child of change.addedNodes) {
        if (child.nodeType !== 1 || child.matches(MARK + "," + BUTTON)) continue;
        const selector = samples.size ? ROW + "," + TOOLS : TOOLS;
        if (child.matches(selector)) queue(child);
        child.querySelectorAll(selector).forEach(queue);
      }
    }
    if (anchor && !anchor.isConnected) hide();
  }

  const css = `
    .msg button[data-yp-latency] {
      appearance:none; display:inline-flex; align-items:center; justify-content:center;
      flex:none; align-self:center; position:relative; vertical-align:middle;
      padding:0; margin:0; width:18px; height:19px; min-height:0;
      color:#ffc06e; background:none; border:0; border-radius:4px;
      cursor:help; touch-action:manipulation; line-height:1;
    }
    .msg button[data-yp-latency] svg {display:block;width:15px;height:15px;pointer-events:none}
    .msg button[data-yp-latency][data-level=medium] {color:#ff965a}
    .msg button[data-yp-latency][data-level=high] {color:#ff6676}
    .msg button[data-yp-latency][data-level=medium] rect:last-child,
    .msg button[data-yp-latency][data-level=high] rect:not(:first-child) {fill:var(--text-muted,#aab1bc);opacity:.65}
    .msg button[data-yp-latency]:hover {background:rgb(135 144 161 / .18)}
    .msg button[data-yp-latency]:focus-visible, [data-yp-latency-settings]:focus-visible {outline:2px solid currentColor;outline-offset:-1px}
    .msg .msg-gutter > button[data-yp-latency] {align-self:flex-start;margin-inline:auto}
    .msg .msg-gutter:has(> [data-yp-latency]) > .msg-hover-time {display:none}
    #yp-latency-tooltip {
      position:fixed; pointer-events:none; z-index:2147483646; margin:0;
      padding:9px 12px; background:#14151b; color:#f7f7fb;
      border:1px solid #ffffff21; border-radius:8px; box-sizing:border-box;
      width:max-content; max-width:min(215px,calc(100vw - 12px)); text-wrap:balance;
      font:550 13px/1.4 "Segoe UI",system-ui,sans-serif; text-align:start;
      box-shadow:0 4px 14px #0004;
    }
    #yp-latency-tooltip::after {
      content:""; position:absolute; left:var(--ml-pointer); bottom:-5px; width:8px;height:8px;
      transform:translateX(-50%) rotate(45deg);background:#14151b;
      border-inline-end:1px solid #ffffff21;border-bottom:1px solid #ffffff21;
    }
    #yp-latency-tooltip.below::after {top:-5px;bottom:auto;transform:translateX(-50%) rotate(225deg)}
    #yp-latency-config {
      inset:0; margin:auto; padding:22px; width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 24px);
      background:#23242b; border:1px solid #444650; border-radius:16px; color:#f5f5fa;
      box-shadow:0 16px 60px #0006;font:14px/1.5 "Segoe UI",system-ui,sans-serif;
      box-sizing:border-box; overscroll-behavior:contain;color-scheme:dark;
    }
    #yp-latency-config::backdrop {background:rgb(5 6 10 / .62)}
    #yp-latency-config h2 {font:700 20px/1.3 "Segoe UI",system-ui,sans-serif;margin:0;color:inherit;letter-spacing:-.3px}
    #yp-latency-config p {font:inherit;color:#c4c6d1;margin:8px 0 18px}
    #yp-latency-config label {display:block;font-weight:600}
    #yp-latency-config input {box-sizing:border-box;margin-top:6px;background:#17181e;color:inherit;border:1px solid #646676;border-radius:8px;padding:8px 10px;width:100%;font:inherit;font-size:16px}
    #yp-latency-config form>div {display:flex;justify-content:flex-end;gap:8px}
    #yp-latency-config button {font:inherit;font-weight:650;color:inherit;cursor:pointer;border:none;background:#373944;border-radius:8px;padding:8px 16px}
    #yp-latency-config button[type=submit]{background:#efa4e1;color:#27152b}
    #yp-latency-config :focus-visible {outline:2px solid #efa4e1;outline-offset:2px}
    @media(pointer:coarse){.msg button[data-yp-latency]{width:24px;height:24px;cursor:pointer}}
  `;

  function start() {
    if (running) return;
    running = true;
    seconds = readThreshold();
    controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    tooltip = document.createElement("div");
    tooltip.id = "yp-latency-tooltip";
    tooltip.setAttribute("aria-hidden","true");
    style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    document.addEventListener("pointerdown", e => { if (anchor && !anchor.contains(e.target)) hide(); }, options);
    document.addEventListener("keydown", e => {
      if (anchor && e.key === "Escape") {
        e.stopPropagation();
        hide();
      }
    }, options);
    window.addEventListener("scroll", hide, options);
    window.addEventListener("resize", hide, options);
    window.addEventListener("blur", hide, { signal: controller.signal });
    monitor(++generation);
    observer = new MutationObserver(observe);
    observer.observe(document.body, {
      childList:true, subtree:true, attributes:true, attributeFilter:["data-message-id", "class"],
    });
    document.querySelectorAll(TOOLS).forEach(addSettings);
  }

  function stop() {
    if (!running) return;
    running = false;
    generation++;
    observer?.disconnect();
    controller?.abort();
    for (const undo of restore.splice(0).reverse()) undo();
    cancelAnimationFrame(frame);
    frame = 0;
    dirty.clear();
    samples.clear();
    hide();
    if (dialog) {
      dialog.close();
      dialog.remove();
      dialog = null;
    }
    document.querySelectorAll(MARK + "," + BUTTON).forEach(el => el.remove());
    style?.remove();
  }

  window.PluginHost.register({
    id: ID,
    name: NAME,
    description: "Marks slow outgoing messages, Hover or tap the signal bars to see the send time, By @Typo",
    start,
    stop,
  });
})();
