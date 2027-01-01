// CustomRPC for Yap++ by @leandre
;(() => {
  "use strict";

  const ID = "customrpc";
  const NAME = "Custom RPC";
  const DESCRIPTION = "Set a custom Playing or Listening activity on your profile while keeping your current status. Made by @leandre";
  const SETTING_TYPE = "yapplus.customrpc.type";
  const SETTING_NAME = "yapplus.customrpc.name";
  const TOOLS = ".yp-plugin-row";
  const BUTTON = "[data-yp-customrpc-settings]";
  const API = new Set([
    "https://api.yapper.website",
    "https://dnfkuqzddwvtdojzgmdm.supabase.co",
    "https://www.yapin.gg",
    "https://yapin.gg",
    "https://yapper.website",
    "https://www.yapper.website",
  ]);

  let running = false;
  let observer, style, dialog, intervalId;
  let origFetch = null;
  let apiKey = null;
  let detectedStatus = null;
  let activityType = "playing";
  let activityName = "yap++";
  let since = new Date().toISOString();

  function readSettings() {
    try {
      const savedType = localStorage.getItem(SETTING_TYPE);
      if (savedType && ["playing", "listening"].includes(savedType.toLowerCase())) {
        activityType = savedType.toLowerCase();
      }
      const savedName = localStorage.getItem(SETTING_NAME);
      if (savedName !== null) {
        activityName = savedName;
      }
    } catch {}
  }

  function saveSettings(type, name) {
    activityType = ["playing", "listening"].includes(type?.toLowerCase()) ? type.toLowerCase() : "playing";
    activityName = (name ?? "").trim();
    since = new Date().toISOString();
    try {
      localStorage.setItem(SETTING_TYPE, activityType);
      localStorage.setItem(SETTING_NAME, activityName);
    } catch {}
  }

  function getAuthToken() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
        try {
          const session = JSON.parse(localStorage.getItem(key));
          if (session?.access_token) return session.access_token;
        } catch {}
      }
    }
    return null;
  }

  function getCurrentStatus() {
    if (detectedStatus) return detectedStatus;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key)?.replace(/"/g, "").trim();
      if (val && ["online", "idle", "dnd", "invisible"].includes(val)) {
        return val;
      }
    }
    return "online";
  }

  async function findApiKey() {
    if (apiKey) return apiKey;
    const fetchFn = origFetch || window.fetch.bind(window);
    const scripts = Array.from(document.querySelectorAll("script[src]")).map(s => s.src);

    for (const src of scripts) {
      try {
        const text = await (await fetchFn(src)).text();
        const matches = text.match(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g);
        if (matches) {
          for (const jwt of matches) {
            const payload = JSON.parse(atob(jwt.split(".")[1]));
            if (payload.iss === "supabase" && payload.role === "anon") {
              apiKey = jwt;
              return jwt;
            }
          }
        }
      } catch {}
    }
    return null;
  }

  function isHeartbeat(input) {
    try {
      const url = new URL(typeof input === "string" ? input : input?.url || input?.href, location.href);
      return API.has(url.origin) && /\/rest\/v1\/rpc\/heartbeat\/?$/.test(url.pathname);
    } catch {
      return false;
    }
  }

  function hookFetch() {
    if (origFetch) return;
    origFetch = window.fetch.bind(window);
    window.fetch = async function (input, init) {
      if (!running) return origFetch.apply(this, arguments);

      try {
        const url = new URL(typeof input === "string" ? input : input?.url || input?.href, location.href);
        if (API.has(url.origin) && init?.headers) {
          const headers = init.headers instanceof Headers
            ? Object.fromEntries(init.headers.entries())
            : init.headers;
          const key = headers.apikey || headers.Apikey;
          if (key) apiKey = key;
        }
      } catch {}

      if (isHeartbeat(input) && typeof init?.body === "string") {
        try {
          const parsed = JSON.parse(init.body);
          if (parsed.st) detectedStatus = parsed.st;

          if (activityName) {
            parsed.st = getCurrentStatus();
            parsed.act = {
              type: activityType,
              name: activityName,
              since,
            };
            init = { ...init, body: JSON.stringify(parsed) };
            return origFetch.call(this, input, init);
          }
        } catch {}
      }

      return origFetch.apply(this, arguments);
    };
  }

  function unhookFetch() {
    if (origFetch) {
      window.fetch = origFetch;
      origFetch = null;
    }
  }

  async function sendHeartbeat(clearActivity = false) {
    const token = getAuthToken();
    const key = apiKey || await findApiKey();
    if (!token || !key) return;

    const payload = {
      st: getCurrentStatus(),
      act: !clearActivity && activityName
        ? {
            type: activityType,
            name: activityName,
            since,
          }
        : null,
    };

    try {
      const fetchFn = origFetch || window.fetch.bind(window);
      await fetchFn("https://api.yapper.website/rest/v1/rpc/heartbeat", {
        method: "POST",
        mode: "cors",
        credentials: "include",
        headers: {
          accept: "*/*",
          apikey: key,
          authorization: `Bearer ${token}`,
          "content-profile": "public",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error("[CustomRPC] Heartbeat failed:", err);
    }
  }

  function configure(button) {
    if (dialog) return;
    const panel = document.createElement("dialog");
    panel.id = "yp-customrpc-config";
    panel.setAttribute("aria-labelledby", "yp-customrpc-title");
    panel.innerHTML = `
      <form method="dialog">
        <h2 id="yp-customrpc-title">Custom RPC</h2>
        <p>Display a custom activity on your profile while keeping your active status.</p>
        <label for="yp-customrpc-type">Activity Type</label>
        <select id="yp-customrpc-type">
          <option value="playing">Playing</option>
          <option value="listening">Listening</option>
        </select>
        <label for="yp-customrpc-name" style="margin-top:14px">Activity Name</label>
        <input id="yp-customrpc-name" type="text" maxlength="128" placeholder="Leave blank to clear activity">
        <p style="margin-top:8px">Updates immediately on save and refreshes automatically every 30 seconds.</p>
        <div>
          <button type="button" data-cancel>Cancel</button>
          <button type="submit">Save</button>
        </div>
      </form>`;

    const typeSelect = panel.querySelector("#yp-customrpc-type");
    const nameInput = panel.querySelector("#yp-customrpc-name");
    typeSelect.value = activityType;
    nameInput.value = activityName;

    panel.querySelector("[data-cancel]").onclick = () => panel.close();
    panel.querySelector("form").onsubmit = e => {
      e.preventDefault();
      saveSettings(typeSelect.value, nameInput.value);
      panel.close();
      sendHeartbeat(!activityName);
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
    nameInput.focus();
    nameInput.select();
  }

  function addSettings(row) {
    if (row.querySelector(".yp-plugin-name")?.textContent.trim() !== NAME) return;
    const actions = row.querySelector(".yp-row-actions");
    if (!actions || actions.querySelector(BUTTON)) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "yp-gear-btn";
    button.dataset.ypCustomrpcSettings = "";
    button.title = "Custom RPC settings";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-haspopup", "dialog");
    button.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h3m6 0h7M4 17h7m6 0h3"/><circle cx="10" cy="7" r="3"/><circle cx="14" cy="17" r="3"/></svg>';
    button.onclick = e => {
      e.stopPropagation();
      configure(button);
    };
    actions.prepend(button);
  }

  const css = `
    [data-yp-customrpc-settings]:focus-visible { outline: 2px solid currentColor; outline-offset: -1px; }
    #yp-customrpc-config {
      inset: 0; margin: auto; padding: 22px; width: min(380px, calc(100vw - 24px)); max-height: calc(100dvh - 24px);
      background: #23242b; border: 1px solid #444650; border-radius: 16px; color: #f5f5fa;
      box-shadow: 0 16px 60px #0006; font: 14px/1.5 "Segoe UI", system-ui, sans-serif;
      box-sizing: border-box; overscroll-behavior: contain; color-scheme: dark;
    }
    #yp-customrpc-config::backdrop { background: rgb(5 6 10 / .62); }
    #yp-customrpc-config h2 { font: 700 20px/1.3 "Segoe UI", system-ui, sans-serif; margin: 0; color: inherit; letter-spacing: -.3px; }
    #yp-customrpc-config p { font: inherit; color: #c4c6d1; margin: 8px 0 18px; }
    #yp-customrpc-config label { display: block; font-weight: 600; }
    #yp-customrpc-config input, #yp-customrpc-config select {
      box-sizing: border-box; margin-top: 6px; background: #17181e; color: inherit;
      border: 1px solid #646676; border-radius: 8px; padding: 8px 10px; width: 100%; font: inherit; font-size: 16px;
    }
    #yp-customrpc-config form > div { display: flex; justify-content: flex-end; gap: 8px; }
    #yp-customrpc-config button {
      font: inherit; font-weight: 650; color: inherit; cursor: pointer; border: none;
      background: #373944; border-radius: 8px; padding: 8px 16px;
    }
    #yp-customrpc-config button[type=submit] { background: #efa4e1; color: #27152b; }
    #yp-customrpc-config :focus-visible { outline: 2px solid #efa4e1; outline-offset: 2px; }
  `;

  async function start() {
    if (running) return;
    running = true;
    readSettings();
    since = new Date().toISOString();

    style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);

    hookFetch();
    observer = new MutationObserver(changes => {
      for (const change of changes) {
        for (const child of change.addedNodes) {
          if (child.nodeType !== 1) continue;
          if (child.matches(TOOLS)) addSettings(child);
          child.querySelectorAll(TOOLS).forEach(addSettings);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    document.querySelectorAll(TOOLS).forEach(addSettings);

    await findApiKey();
    sendHeartbeat();
    intervalId = setInterval(() => sendHeartbeat(), 30000);

    window.SetCustomRPC = (type, name) => {
      saveSettings(type, name);
      sendHeartbeat(!activityName);
    };
  }

  function stop() {
    if (!running) return;
    running = false;
    observer?.disconnect();
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    sendHeartbeat(true);
    unhookFetch();
    if (dialog) {
      dialog.close();
      dialog.remove();
      dialog = null;
    }
    document.querySelectorAll(BUTTON).forEach(el => el.remove());
    style?.remove();
    delete window.SetCustomRPC;
  }

  window.PluginHost.register({
    id: ID,
    name: NAME,
    description: DESCRIPTION,
    start,
    stop,
  });
})();
