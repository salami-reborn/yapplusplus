
(() => {
  "use strict";

  const P = {
    id: "yaptabs",
    name: "YapTabs",
    description:
      "Browser-style channel and DM tabs for Yapin (By @Typo)",

    running: false,
    tabs: [],
    closed: [],
    activeId: null,
    navigating: false,
    navigationToken: 0,
    storageKey: "yapplusplus.yaptabs.v1",
    maxTabs: 30,

    make(tag, css = "", text) {
      const el = document.createElement(tag);
      el.style.cssText = css;

      if (text !== undefined) {
        el.textContent = text;
      }

      return el;
    },

    sleep(ms) {
      return new Promise(resolve =>
        setTimeout(resolve, ms)
      );
    },

    load() {
      try {
        const data = JSON.parse(
          localStorage.getItem(this.storageKey) || "{}"
        );

        this.tabs = Array.isArray(data.tabs)
          ? data.tabs.filter(t =>
              t &&
              typeof t.id === "string" &&
              typeof t.name === "string" &&
              ["channel", "dm"].includes(t.type)
            ).slice(0, this.maxTabs)
          : [];

        this.activeId = data.activeId || null;
      } catch (_) {
        this.tabs = [];
        this.activeId = null;
      }
    },

    save() {
      try {
        localStorage.setItem(
          this.storageKey,
          JSON.stringify({
            tabs: this.tabs,
            activeId: this.activeId
          })
        );
      } catch (_) {}
    },

    start() {
      if (this.running) return;

      this.running = true;
      this.load();

      this.clickHandler = e => this.handleClick(e);
      this.middleHandler = e => this.handleMiddle(e);
      this.downHandler = e => {
        if (
          e.button === 1 &&
          e.target.closest?.("[data-nav-chan]")
        ) {
          e.preventDefault();
        }
      };

      this.keyHandler = e => this.handleKey(e);

      document.addEventListener(
        "click", this.clickHandler, true
      );

      document.addEventListener(
        "auxclick", this.middleHandler, true
      );

      document.addEventListener(
        "mousedown", this.downHandler, true
      );

      document.addEventListener(
        "keydown", this.keyHandler, true
      );

      this.observer = new MutationObserver(records => {
        if (!this.running) return;

        const relevant = records.some(record =>
          !record.target.closest?.("[data-yaptabs]")
        );

        if (relevant) this.scheduleUpdate();
      });

      this.observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"]
      });

      this.mount();
      this.syncActive();
      this.render();
    },

    stop() {
      this.running = false;
      this.navigationToken++;
      this.navigating = false;

      clearTimeout(this.updateTimer);

      this.observer?.disconnect();

      document.removeEventListener(
        "click", this.clickHandler, true
      );

      document.removeEventListener(
        "auxclick", this.middleHandler, true
      );

      document.removeEventListener(
        "mousedown", this.downHandler, true
      );

      document.removeEventListener(
        "keydown", this.keyHandler, true
      );

      this.bar?.remove();
      this.style?.remove();
      this.menu?.remove();
      this.notice?.remove();

      clearTimeout(this.noticeTimer);

      this.bar = null;
      this.style = null;
      this.menu = null;
      this.notice = null;

      this.save();
    },

    scheduleUpdate() {
      clearTimeout(this.updateTimer);

      this.updateTimer = setTimeout(() => {
        if (!this.running) return;

        this.mount();

        if (!this.navigating) {
          this.syncActive();
        }

        this.render();
      }, 120);
    },

    currentServer() {
      const button = document.querySelector(`
        [data-read-server].active,
        [data-read-server][aria-current="true"],
        [data-read-server][aria-selected="true"],
        .rail-wrap.active [data-read-server],
        .rail-wrap.selected [data-read-server]
      `);

      return button?.getAttribute(
        "data-read-server"
      ) || this.lastServer || null;
    },

    getServerName(id) {
      if (!id) return "Direct messages";

      const button = document.querySelector(
        `[data-read-server="${CSS.escape(id)}"]`
      );

      return (
        button?.getAttribute("aria-label") ||
        button?.title ||
        "Server"
      );
    },

    readRow(row) {
      if (!row) return null;

      const id = row.getAttribute("data-nav-chan");

      if (!id) return null;

      const dm = row.matches(".chat-row") ||
        Boolean(row.querySelector(".chat-row-open"));

      const name = (
        row.querySelector(".name")?.textContent ||
        row.querySelector("button")?.textContent ||
        "Untitled"
      ).trim().slice(0, 100);

      const serverId = dm
        ? null
        : this.currentServer();

      return {
        id,
        name,
        type: dm ? "dm" : "channel",
        serverId,
        serverName: this.getServerName(serverId),
        pinned: false
      };
    },

    activeRow() {
      return document.querySelector(`
        .channel-row.active[data-nav-chan],
        .chat-row.active[data-nav-chan]
      `);
    },

    syncActive() {
      const info = this.readRow(this.activeRow());

      if (!info) return;

      const existing = this.tabs.find(
        t => t.id === info.id
      );

      if (existing) {
        existing.name = info.name;

        if (info.serverId) {
          existing.serverId = info.serverId;
          existing.serverName = info.serverName;
        }

        this.activeId = existing.id;
      } else {
        const current = this.tabs.find(
          t => t.id === this.activeId
        );

        if (current && !current.pinned) {
          const index = this.tabs.indexOf(current);

          this.tabs[index] = info;
        } else {
          if (this.tabs.length >= this.maxTabs) {
            return;
          }

          this.tabs.push(info);
        }

        this.activeId = info.id;
      }

      this.save();
    },

    addTab(info, activate = false) {
      if (!info) return;

      const existing = this.tabs.find(
        t => t.id === info.id
      );

      if (existing) {
        if (activate) this.navigate(existing);
        return;
      }

      if (this.tabs.length >= this.maxTabs) {
        this.toast("Maximum of 30 tabs reached.");
        return;
      }

      this.tabs.push(info);

      this.save();
      this.render();

      if (activate) this.navigate(info);
    },

    handleClick(e) {
      if (
        !this.running ||
        e.target.closest?.("[data-yaptabs]")
      ) return;

      const server = e.target.closest?.(
        "[data-read-server]"
      );

      if (server) {
        this.lastServer = server.getAttribute(
          "data-read-server"
        );
      }

      const row = e.target.closest?.("[data-nav-chan]");

      if (!row) return;

      if (e.target.closest(".row-close")) return;

      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();

        this.addTab(this.readRow(row));
        return;
      }

      if (!this.navigating) {
        this.scheduleUpdate();
      }
    },

    handleMiddle(e) {
      if (e.button !== 1) return;

      const row = e.target.closest?.("[data-nav-chan]");

      if (!row) return;

      e.preventDefault();
      e.stopPropagation();

      this.addTab(this.readRow(row));
    },

    findRow(tab) {
      const selector = tab.type === "dm"
        ? ".chat-row"
        : ".channel-row";

      return document.querySelector(
        `${selector}[data-nav-chan="${CSS.escape(tab.id)}"]`
      );
    },

    findHome() {
      const buttons = document.querySelectorAll(
        "nav.rail button, .rail button"
      );

      for (const button of buttons) {
        if (button.hasAttribute("data-read-server")) {
          continue;
        }

        const label = [
          button.title,
          button.getAttribute("aria-label"),
          button.textContent
        ].filter(Boolean).join(" ").toLowerCase();

        if (
          /direct messages|friends|home|private messages/.test(
            label
          )
        ) {
          return button;
        }
      }

      return null;
    },

    async waitForRow(tab, token, timeout = 3500) {
      const start = performance.now();

      while (
        this.running &&
        token === this.navigationToken &&
        performance.now() - start < timeout
      ) {
        const row = this.findRow(tab);

        if (row) return row;

        await this.sleep(80);
      }

      return null;
    },

    async findVirtualDM(tab, token) {
      const list = document.querySelector(
        '.v-list[aria-label="Direct messages"]'
      );

      if (!list) return null;

      let scroll = list;

      while (
        scroll.parentElement &&
        scroll.scrollHeight <= scroll.clientHeight + 2
      ) {
        scroll = scroll.parentElement;

        if (scroll.matches(".app")) return null;
      }

      const previous = scroll.scrollTop;

      const step = Math.max(
        100, scroll.clientHeight * 0.8
      );

      const max = Math.min(
        scroll.scrollHeight,
        step * 80
      );

      try {
        for (let y = 0; y <= max; y += step) {
          if (
            !this.running ||
            token !== this.navigationToken
          ) return null;

          scroll.scrollTop = y;

          await this.sleep(65);

          const row = this.findRow(tab);

          if (row) return row;
        }

        return null;
      } finally {
        if (
          this.running &&
          token === this.navigationToken &&
          !this.findRow(tab)
        ) {
          scroll.scrollTop = previous;
        }
      }
    },

    async navigate(tab) {
      if (!tab || !this.running) return;

      const token = ++this.navigationToken;

      this.navigating = true;
      this.pendingId = tab.id;
      this.render();

      try {
        let row = this.findRow(tab);

        if (!row) {
          if (tab.type === "channel") {
            if (!tab.serverId) {
              throw new Error(
                "Server not identified. Open the channel manually."
              );
            }

            const server = document.querySelector(
              `[data-read-server="${CSS.escape(tab.serverId)}"]`
            );

            if (!server) {
              throw new Error("Server is not available.");
            }

            this.lastServer = tab.serverId;

            server.click();
          } else {
            const home = this.findHome();

            if (home) {
              home.click();
            } else if (
              !document.querySelector(
                'aside.sidebar[aria-label="Direct messages"]'
              )
            ) {
              throw new Error(
                "Open Direct Messages first."
              );
            }
          }

          row = await this.waitForRow(
            tab, token,
            tab.type === "dm" ? 1000 : 3500
          );
        }

        if (!row && tab.type === "dm") {
          row = await this.findVirtualDM(tab, token);
        }

        if (
          !this.running ||
          token !== this.navigationToken
        ) return;

        if (!row) {
          throw new Error(
            "Channel unavailable or hidden in a collapsed category."
          );
        }

        const button = row.querySelector(
          tab.type === "dm"
            ? ".chat-row-open"
            : ".channel-main"
        );

        if (!button) {
          throw new Error(
            "Navigation button not found."
          );
        }

        button.click();

        const start = performance.now();
        let confirmed = false;

        while (
          this.running &&
          token === this.navigationToken &&
          performance.now() - start < 2500
        ) {
          const active = this.activeRow();

          if (
            active?.getAttribute("data-nav-chan") === tab.id
          ) {
            confirmed = true;
            break;
          }

          await this.sleep(80);
        }

        if (
          !this.running ||
          token !== this.navigationToken
        ) return;

        if (!confirmed) {
          throw new Error(
            "Yapin did not confirm the channel switch."
          );
        }

        this.activeId = tab.id;
        this.save();
      } catch (error) {
        if (
          this.running &&
          token === this.navigationToken
        ) {
          this.toast(error.message);
        }
      } finally {
        if (token === this.navigationToken) {
          this.navigating = false;
          this.pendingId = null;
          this.render();
        }
      }
    },

    closeTab(id, force = false) {
      const index = this.tabs.findIndex(
        t => t.id === id
      );

      if (index < 0) return;

      const tab = this.tabs[index];

      if (tab.pinned && !force) {
        this.toast("Unpin this tab before closing it.");
        return;
      }

      this.closed.unshift({
        ...tab,
        previousIndex: index
      });

      this.closed = this.closed.slice(0, 20);

      this.tabs.splice(index, 1);

      if (this.activeId === id) {
        const next =
          this.tabs[index] ||
          this.tabs[index - 1];

        this.activeId = null;

        if (next) this.navigate(next);
      }

      this.save();
      this.render();
    },

    reopen() {
      const tab = this.closed.shift();

      if (!tab) {
        this.toast("No recently closed tabs.");
        return;
      }

      if (this.tabs.some(t => t.id === tab.id)) {
        this.navigate(
          this.tabs.find(t => t.id === tab.id)
        );
        return;
      }

      if (this.tabs.length >= this.maxTabs) {
        this.closed.unshift(tab);
        return;
      }

      const index = Math.min(
        tab.previousIndex || 0,
        this.tabs.length
      );

      delete tab.previousIndex;

      this.tabs.splice(index, 0, tab);

      this.save();
      this.render();
      this.navigate(tab);
    },

    pin(tab) {
      tab.pinned = !tab.pinned;

      this.tabs = [
        ...this.tabs.filter(t => t.pinned),
        ...this.tabs.filter(t => !t.pinned)
      ];

      this.save();
      this.render();
    },

    switchRelative(direction) {
      if (!this.tabs.length) return;

      const index = this.tabs.findIndex(
        t => t.id === this.activeId
      );

      const next = (
        index + direction + this.tabs.length
      ) % this.tabs.length;

      this.navigate(this.tabs[next]);
    },

    handleKey(e) {
      if (!this.running || !e.ctrlKey) return;

      if (e.altKey || e.metaKey) return;

      if (e.code === "Tab") {
        e.preventDefault();
        e.stopPropagation();

        this.switchRelative(e.shiftKey ? -1 : 1);
      }

      if (e.code === "KeyW" && !e.shiftKey) {
        if (!this.activeId) return;

        e.preventDefault();
        e.stopPropagation();

        this.closeTab(this.activeId);
      }

      if (e.code === "KeyT" && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();

        this.reopen();
      }

      if (/^Digit[1-9]$/.test(e.code)) {
        const index = Number(e.code.slice(-1)) - 1;
        const tab = this.tabs[index];

        if (!tab) return;

        e.preventDefault();
        e.stopPropagation();

        this.navigate(tab);
      }
    },

    unread(tab) {
      const row = this.findRow(tab);

      if (row?.classList.contains("unread")) {
        return true;
      }

      return Boolean(
        row?.querySelector(".unread")
      );
    },

    mount() {
      if (this.bar?.isConnected) return;

      const main = document.querySelector(
        "main.main#chat, main.main, .main"
      );

      if (!main) return;

      if (!this.style?.isConnected) {
        this.style = document.createElement("style");

        this.style.textContent = `
          [data-yaptabs] {
            --yt-accent: var(--accent, #fa7048);
            --yt-text: var(--text, #e3e7e4);
            --yt-muted: var(--text-muted, #a1aaa4);
            --yt-border: rgba(128,128,128,.18);
          }

          .yt-bar {
            display:flex;
            flex:0 0 auto;
            align-items:center;
            gap:4px;
            min-height:37px;
            padding:4px 6px;
            box-sizing:border-box;
            border-bottom:1px solid var(--yt-border);
            background:rgba(128,128,128,.06);
            color:var(--yt-text);
            font-family:inherit;
            z-index:5;
          }

          .yt-scroll {
            display:flex;
            align-items:center;
            gap:4px;
            flex:1;
            min-width:0;
            overflow-x:auto;
            scrollbar-width:thin;
          }

          .yt-tab {
            display:flex;
            align-items:center;
            gap:7px;
            flex:0 0 auto;
            min-width:85px;
            max-width:175px;
            height:29px;
            padding:0 7px;
            box-sizing:border-box;
            border:1px solid transparent;
            border-radius:6px;
            color:var(--yt-muted);
            cursor:pointer;
            user-select:none;
            font-size:12px;
          }

          .yt-tab:hover {
            background:rgba(128,128,128,.13);
          }

          .yt-tab.active {
            color:var(--yt-text);
            background:rgba(128,128,128,.18);
            border-color:var(--yt-border);
          }

          .yt-tab.active .yt-icon {
            color:var(--yt-accent);
          }

          .yt-tab.pending {
            opacity:.6;
          }

          .yt-tab.pinned {
            min-width:38px;
            max-width:140px;
          }

          .yt-name {
            flex:1;
            min-width:0;
            overflow:hidden;
            text-overflow:ellipsis;
            white-space:nowrap;
          }

          .yt-tab.unread .yt-name {
            font-weight:700;
            color:var(--yt-text);
          }

          .yt-dot {
            width:6px;
            height:6px;
            flex-shrink:0;
            border-radius:50%;
            background:var(--yt-accent);
          }

          .yt-button {
            display:grid;
            place-items:center;
            width:24px;
            height:24px;
            flex-shrink:0;
            padding:0;
            border:0;
            border-radius:5px;
            background:transparent;
            color:var(--yt-muted);
            cursor:pointer;
            font:inherit;
          }

          .yt-button:hover {
            color:var(--yt-text);
            background:rgba(128,128,128,.18);
          }

          .yt-close {
            opacity:.45;
            width:17px;
            height:19px;
          }

          .yt-tab:hover .yt-close {
            opacity:1;
          }

          .yt-menu {
            position:fixed;
            z-index:2147483646;
            min-width:175px;
            padding:5px;
            border:1px solid var(--yt-border);
            border-radius:8px;
            background:#202722;
            color:var(--yt-text);
            box-shadow:0 8px 24px #0005;
            font-family:inherit;
          }

          .yt-menu button {
            display:block;
            width:100%;
            text-align:left;
            padding:9px 10px;
            border:0;
            border-radius:5px;
            background:transparent;
            color:inherit;
            font-size:12px;
            cursor:pointer;
          }

          .yt-menu button:hover {
            background:rgba(128,128,128,.2);
          }
        `;

        document.head.appendChild(this.style);
      }

      this.bar = this.make("div");

      this.bar.dataset.yaptabs = "true";
      this.bar.className = "yt-bar";

      this.bar.setAttribute("role", "tablist");
      this.bar.setAttribute("aria-label", "YapTabs");

      main.prepend(this.bar);
    },

    showMenu(e, tab) {
      e.preventDefault();
      e.stopPropagation();

      this.menu?.remove();

      const menu = this.make("div");

      menu.dataset.yaptabs = "true";
      menu.className = "yt-menu";

      const item = (label, action) => {
        const button = this.make("button", "", label);

        button.type = "button";

        button.onclick = () => {
          menu.remove();
          this.menu = null;
          action();
        };

        menu.appendChild(button);
      };

      item(
        tab.pinned ? "Unpin tab" : "Pin tab",
        () => this.pin(tab)
      );

      item("Close tab", () => {
        this.closeTab(tab.id, true);
      });

      item("Close other tabs", () => {
        for (const other of [...this.tabs]) {
          if (
            other.id !== tab.id &&
            !other.pinned
          ) {
            this.closeTab(other.id);
          }
        }
      });

      item("Close tabs to the right", () => {
        const index = this.tabs.indexOf(tab);

        for (const other of this.tabs.slice(index + 1)) {
          if (!other.pinned) {
            this.closeTab(other.id);
          }
        }
      });

      item("Reopen closed tab", () => this.reopen());

      document.body.appendChild(menu);

      menu.style.left = Math.max(
        4,
        Math.min(
          e.clientX,
          innerWidth - menu.offsetWidth - 4
        )
      ) + "px";

      menu.style.top = Math.max(
        4,
        Math.min(
          e.clientY,
          innerHeight - menu.offsetHeight - 4
        )
      ) + "px";

      this.menu = menu;

      const dismiss = event => {
        if (!menu.contains(event.target)) {
          menu.remove();
          this.menu = null;

          document.removeEventListener(
            "pointerdown", dismiss, true
          );
        }
      };

      document.addEventListener(
        "pointerdown", dismiss, true
      );
    },

    toast(message) {
      this.notice?.remove();
      clearTimeout(this.noticeTimer);

      const el = this.make("div", `
        position:fixed;
        bottom:20px;
        left:50%;
        transform:translateX(-50%);
        max-width:80vw;
        padding:10px 15px;
        border-radius:8px;
        background:#252d28;
        color:#e4e8e5;
        border:1px solid #454d47;
        box-shadow:0 4px 18px #0005;
        font:12px system-ui;
        z-index:2147483647;
        pointer-events:none;
      `, message);

      el.dataset.yaptabs = "true";
      el.setAttribute("role", "status");

      document.body.appendChild(el);

      this.notice = el;

      this.noticeTimer = setTimeout(() => {
        el.remove();
      }, 3000);
    },

    render() {
      if (!this.bar?.isConnected) return;

      const oldScroll = this.bar.querySelector(
        ".yt-scroll"
      )?.scrollLeft || 0;

      this.bar.replaceChildren();

      const strip = this.make("div");
      strip.className = "yt-scroll";

      for (const tab of this.tabs) {
        const el = this.make("div");

        el.className = "yt-tab";
        el.draggable = true;
        el.tabIndex = 0;

        el.setAttribute("role", "tab");

        el.setAttribute(
          "aria-selected",
          String(tab.id === this.activeId)
        );

        el.title = tab.type === "dm"
          ? tab.name
          : `${tab.serverName} / #${tab.name}`;

        if (tab.id === this.activeId) {
          el.classList.add("active");
        }

        if (tab.id === this.pendingId) {
          el.classList.add("pending");
        }

        if (tab.pinned) {
          el.classList.add("pinned");
        }

        const unread = this.unread(tab);

        if (unread) {
          el.classList.add("unread");
        }

        const icon = this.make(
          "span",
          "flex-shrink:0;font-size:14px;",
          tab.pinned
            ? "◆"
            : tab.type === "dm" ? "◉" : "#"
        );

        icon.className = "yt-icon";

        const name = this.make(
          "span", "", tab.name
        );

        name.className = "yt-name";

        el.appendChild(icon);
        el.appendChild(name);

        if (unread && tab.id !== this.activeId) {
          const dot = this.make("span");
          dot.className = "yt-dot";
          el.appendChild(dot);
        }

        if (!tab.pinned) {
          const close = this.make(
            "button", "", "×"
          );

          close.className = "yt-button yt-close";
          close.type = "button";
          close.title = "Close tab";

          close.setAttribute(
            "aria-label", "Close " + tab.name
          );

          close.onclick = e => {
            e.stopPropagation();
            this.closeTab(tab.id);
          };

          el.appendChild(close);
        }

        el.onclick = () => this.navigate(tab);

        el.onkeydown = e => {
          if (e.key === "Enter") {
            this.navigate(tab);
          }
        };

        el.onauxclick = e => {
          if (e.button === 1) {
            e.preventDefault();
            this.closeTab(tab.id);
          }
        };

        el.oncontextmenu = e => {
          this.showMenu(e, tab);
        };

        el.ondragstart = e => {
          this.dragId = tab.id;

          e.dataTransfer.effectAllowed = "move";

          e.dataTransfer.setData(
            "text/plain", tab.id
          );
        };

        el.ondragover = e => {
          e.preventDefault();

          if (this.dragId !== tab.id) {
            el.style.borderColor =
              "var(--yt-accent)";
          }
        };

        el.ondragleave = () => {
          el.style.borderColor = "";
        };

        el.ondrop = e => {
          e.preventDefault();

          const from = this.tabs.findIndex(
            t => t.id === this.dragId
          );

          const to = this.tabs.findIndex(
            t => t.id === tab.id
          );

          if (from < 0 || to < 0 || from === to) {
            return;
          }

          if (
            this.tabs[from].pinned !==
            this.tabs[to].pinned
          ) {
            this.render();
            return;
          }

          const [moved] = this.tabs.splice(from, 1);

          this.tabs.splice(to, 0, moved);

          this.dragId = null;

          this.save();
          this.render();
        };

        el.ondragend = () => {
          this.dragId = null;
          this.render();
        };

        strip.appendChild(el);
      }

      if (!this.tabs.length) {
        strip.appendChild(this.make(
          "span",
          "font-size:11px;opacity:.65;padding:5px;",
          "Open a channel to begin"
        ));
      }

      this.bar.appendChild(strip);

      const add = this.make("button", "", "+");

      add.className = "yt-button";
      add.type = "button";
      add.title = "Pin current tab to keep it open";

      add.onclick = () => {
        const current = this.tabs.find(
          t => t.id === this.activeId
        );

        if (current) {
          if (!current.pinned) this.pin(current);

          this.toast(
            "Tab kept open. Select another channel to add a tab."
          );
        } else {
          this.syncActive();
          this.render();
        }
      };

      this.bar.appendChild(add);

      const restore = this.make(
        "button", "", "↶"
      );

      restore.className = "yt-button";
      restore.type = "button";
      restore.title = "Reopen closed tab";

      restore.onclick = () => this.reopen();

      this.bar.appendChild(restore);

      strip.scrollLeft = oldScroll;
    }
  };

  PluginHost.register(P);
})();
