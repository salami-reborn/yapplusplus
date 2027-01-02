// Custom RPC Plugin by @leandre
const customRPC = {
    id: 'customrpc',
    name: 'Custom RPC',
    description: 'Set a custom Playing or Listening activity on your profile while keeping your current status. Made by @leandre',
    observer: null,
    styleEl: null,
    svgIcon: null,
    intervalId: null,
    dialog: null,
    origFetch: null,
    origWsSend: null,
    liveSocket: null,
    apiKey: null,
    authToken: null,
    heartbeatUrl: 'https://api.yapper.website/rest/v1/rpc/heartbeat',
    detectedStatus: null,
    activityType: 'playing',
    activityName: 'yap++',
    activityDetails: '',
    since: new Date().toISOString(),
    readSettings() {
        try {
            const t = localStorage.getItem('yapplus.customrpc.type');
            if (t === 'playing' || t === 'listening') this.activityType = t;
            const n = localStorage.getItem('yapplus.customrpc.name');
            if (n !== null) this.activityName = n;
            const d = localStorage.getItem('yapplus.customrpc.details');
            if (d !== null) this.activityDetails = d;
        } catch {}
    },
    saveSettings(type, name, details) {
        this.activityType = (type || '').toLowerCase() === 'listening' ? 'listening' : 'playing';
        this.activityName = (name ?? '').trim();
        this.activityDetails = (details ?? '').trim();
        this.since = new Date().toISOString();
        try {
            localStorage.setItem('yapplus.customrpc.type', this.activityType);
            localStorage.setItem('yapplus.customrpc.name', this.activityName);
            localStorage.setItem('yapplus.customrpc.details', this.activityDetails);
        } catch {}
    },
    buildActivity() {
        if (!this.activityName) return null;
        const isListening = this.activityType === 'listening';
        const formattedName = isListening && !/^listening\b/i.test(this.activityName)
            ? `Listening to ${this.activityName}`
            : this.activityName;
        const act = {
            name: formattedName,
            since: this.since
        };
        if (this.activityDetails) act.details = this.activityDetails;
        return act;
    },
    decodeJwtPayload(token) {
        try {
            const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
            return JSON.parse(atob(b64));
        } catch {
            return null;
        }
    },
    extractTokenFromString(raw) {
        if (!raw || typeof raw !== 'string') return null;
        if (raw.startsWith('eyJ') && raw.split('.').length === 3) return raw;
        try {
            const p = JSON.parse(raw);
            return p?.access_token || p?.currentSession?.access_token || p?.session?.access_token || (Array.isArray(p) && p[0]?.access_token) || null;
        } catch {
            return null;
        }
    },
    getAuthToken() {
        if (this.authToken) {
            const c = this.decodeJwtPayload(this.authToken);
            if (c?.exp && Date.now() > c.exp * 1000) this.authToken = null;
            else return this.authToken;
        }
        for (const store of [localStorage, sessionStorage]) {
            try {
                for (const key of Object.keys(store)) {
                    const tok = this.extractTokenFromString(store.getItem(key));
                    const p = tok && this.decodeJwtPayload(tok);
                    if (p && (p.aud === 'authenticated' || p.role === 'authenticated')) {
                        this.authToken = tok;
                        return tok;
                    }
                }
            } catch {}
        }
        return null;
    },
    getCurrentStatus() {
        if (this.detectedStatus) return this.detectedStatus;
        try {
            for (const key of Object.keys(localStorage)) {
                const val = localStorage.getItem(key)?.replace(/"/g, '').trim();
                if (val === 'online' || val === 'idle' || val === 'dnd' || val === 'invisible') return val;
            }
        } catch {}
        return 'online';
    },
    async findApiKey() {
        if (this.apiKey) return this.apiKey;
        const fetchFn = this.origFetch || window.fetch.bind(window);
        const urls = new Set([
            ...Array.from(document.querySelectorAll('script[src]')).map(s => s.src),
            ...performance.getEntriesByType('resource').filter(r => r.initiatorType === 'script' || r.name.endsWith('.js')).map(r => r.name)
        ]);
        for (const src of urls) {
            if (!src) continue;
            try {
                const txt = await (await fetchFn(src)).text();
                const matches = txt.match(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g);
                if (matches) {
                    for (const jwt of matches) {
                        const p = this.decodeJwtPayload(jwt);
                        if (p?.iss === 'supabase' && p?.role === 'anon') {
                            this.apiKey = jwt;
                            return jwt;
                        }
                    }
                }
            } catch {}
        }
        return null;
    },
    captureHeaders(headersObj) {
        if (!headersObj) return;
        const h = {};
        if (headersObj instanceof Headers) headersObj.forEach((v, k) => { h[k.toLowerCase()] = v; });
        else if (Array.isArray(headersObj)) for (const [k, v] of headersObj) h[k.toLowerCase()] = v;
        else if (typeof headersObj === 'object') for (const [k, v] of Object.entries(headersObj)) h[k.toLowerCase()] = v;
        if (h.apikey) this.apiKey = h.apikey;
        if (h.authorization?.startsWith('Bearer ')) {
            const b = h.authorization.slice(7).trim();
            if (b && b !== this.apiKey) this.authToken = b;
        }
    },
    inspectNetworkBody(urlStr, body) {
        if (typeof body !== 'string') return body;
        if (urlStr.includes('/rest/v1/rpc/set_status_pref')) {
            try {
                const p = JSON.parse(body);
                if (p?.p && ['online', 'idle', 'dnd', 'invisible'].includes(p.p)) {
                    this.detectedStatus = p.p;
                    setTimeout(() => this.syncPresence(!this.activityName), 100);
                }
            } catch {}
            return body;
        }
        if (urlStr.includes('/rest/v1/rpc/heartbeat')) {
            try {
                const p = JSON.parse(body);
                if (p.st && p.st !== 'off') this.detectedStatus = p.st;
                if (p.st !== 'off') {
                    p.st = this.getCurrentStatus();
                    p.act = this.activityName && p.st !== 'invisible' ? this.buildActivity() : null;
                    return JSON.stringify(p);
                }
            } catch {}
        }
        return body;
    },
    rewriteWsFrame(ws, data) {
        if (ws?.url?.includes('rt.yapper.website')) this.liveSocket = ws;
        if (typeof data !== 'string') return data;
        try {
            const p = JSON.parse(data);
            if (p?.type === 'presence') {
                if (p.st && p.st !== 'off') this.detectedStatus = p.st;
                if (p.st !== 'off' && p.st !== 'invisible') {
                    p.st = this.getCurrentStatus();
                    p.act = this.activityName ? this.buildActivity() : null;
                    return JSON.stringify(p);
                }
            }
        } catch {}
        return data;
    },
    captureExistingSocket() {
        if (this.liveSocket && this.liveSocket.readyState === 1) return this.liveSocket;
        const seen = new Set();
        const scan = (obj, depth) => {
            if (!obj || depth > 3 || seen.has(obj)) return null;
            seen.add(obj);
            try {
                if (obj instanceof WebSocket) {
                    if (obj.url?.includes('rt.yapper.website') && obj.readyState === 1) return obj;
                    return null;
                }
                for (const k of Object.keys(obj)) {
                    let v;
                    try { v = obj[k]; } catch { continue; }
                    if (v instanceof WebSocket && v.url?.includes('rt.yapper.website') && v.readyState === 1) return v;
                    if (v && typeof v === 'object' && !(v instanceof Node) && v !== window && v !== document) {
                        const found = scan(v, depth + 1);
                        if (found) return found;
                    }
                }
            } catch {}
            return null;
        };
        const found = scan(window, 0);
        if (found) this.liveSocket = found;
        return this.liveSocket;
    },
    nudgePresence() {
        if (this.liveSocket && this.liveSocket.readyState === 1) return;
        try {
            window.dispatchEvent(new Event('focus'));
            document.dispatchEvent(new Event('visibilitychange'));
            window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
            window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
        } catch {}
    },
    hookNetwork() {
        if (!this.origFetch) {
            this.origFetch = window.fetch.bind(window);
            window.fetch = async (input, init) => {
                const urlStr = typeof input === 'string' ? input : input?.url || input?.href || '';
                this.captureHeaders(init?.headers || input?.headers);
                if (init?.body) {
                    const updated = this.inspectNetworkBody(urlStr, init.body);
                    if (updated !== init.body) init = { ...init, body: updated };
                }
                return this.origFetch(input, init);
            };
        }
        if (!this.origWsSend && window.WebSocket) {
            const self = this;
            this.origWsSend = window.WebSocket.prototype.send;
            window.WebSocket.prototype.send = function (data) {
                return self.origWsSend.call(this, self.rewriteWsFrame(this, data));
            };
        }
    },
    unhookNetwork() {
        if (this.origFetch) {
            window.fetch = this.origFetch;
            this.origFetch = null;
        }
        if (this.origWsSend) {
            window.WebSocket.prototype.send = this.origWsSend;
            this.origWsSend = null;
        }
    },
    // Local React fiber state update added by LordWarpix
    updateLocalActivity(act) {
        try {
            const v = new Set();
            const w = f => {
                if (!f || v.has(f)) return;
                v.add(f);
                for (let h = f.memoizedState; h; h = h.next) {
                    const s = h.queue?.lastRenderedState ?? h.memoizedState;
                    if (s && typeof s === 'object' && 'myActivity' in s && 'userId' in s) {
                        s.myActivity = act;
                        s.activity = { ...s.activity };
                        act ? (s.activity[s.userId] = act) : delete s.activity[s.userId];
                        h.queue?.dispatch?.({ ...s });
                        return;
                    }
                }
                w(f.child);
                w(f.sibling);
            };
            const r = document.querySelector('#root') || document.body.firstElementChild;
            const k = Object.keys(r || {}).find(x => x.startsWith('__react'));
            if (k) w(r[k]?.current || r[k]);
        } catch {}
    },
    sendPresenceWs(clearActivity = false) {
        const ws = this.liveSocket || this.captureExistingSocket();
        if (!ws || ws.readyState !== 1) return false;
        const st = this.getCurrentStatus();
        const act = !clearActivity && st !== 'invisible' ? this.buildActivity() : null;
        const frame = JSON.stringify({ type: 'presence', st, act, at: Date.now(), auto: false });
        try {
            (this.origWsSend || ws.send.bind(ws)).call(ws, frame);
            return true;
        } catch {
            return false;
        }
    },
    async sendHeartbeat(clearActivity = false) {
        const token = this.getAuthToken();
        const key = this.apiKey || await this.findApiKey();
        if (!token || !key) return;
        const st = this.getCurrentStatus();
        const payload = { st, act: !clearActivity && st !== 'invisible' ? this.buildActivity() : null };
        try {
            const fetchFn = this.origFetch || window.fetch.bind(window);
            await fetchFn(this.heartbeatUrl, {
                method: 'POST',
                mode: 'cors',
                credentials: 'omit',
                headers: {
                    'accept': '*/*',
                    'apikey': key,
                    'authorization': `Bearer ${token}`,
                    'content-profile': 'public',
                    'content-type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
        } catch {}
    },
    syncPresence(clearActivity = false) {
        const st = this.getCurrentStatus();
        const act = !clearActivity && st !== 'invisible' ? this.buildActivity() : null;
        this.updateLocalActivity(act);
        if (!this.sendPresenceWs(clearActivity)) this.nudgePresence();
        this.sendHeartbeat(clearActivity);
    },
    createSvg(paths) {
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('aria-hidden', 'true');
        for (const item of paths) {
            const el = document.createElementNS(ns, item.tag);
            for (const [k, v] of Object.entries(item.attrs)) el.setAttribute(k, v);
            svg.append(el);
        }
        return svg;
    },
    configure(button) {
        if (this.dialog) return;
        const panel = document.createElement('dialog');
        panel.id = 'yp-customrpc-config';
        panel.setAttribute('aria-labelledby', 'yp-customrpc-title');
        const form = document.createElement('form');
        form.method = 'dialog';
        const title = document.createElement('h2');
        title.id = 'yp-customrpc-title';
        title.textContent = 'Custom RPC';
        const intro = document.createElement('p');
        intro.textContent = 'Display a custom activity on your profile while keeping your active status.';
        const typeLabel = document.createElement('label');
        typeLabel.htmlFor = 'yp-customrpc-type';
        typeLabel.textContent = 'Activity Type';
        const typeSelect = document.createElement('select');
        typeSelect.id = 'yp-customrpc-type';
        for (const [val, text] of [['playing', 'Playing'], ['listening', 'Listening']]) {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = text;
            typeSelect.append(opt);
        }
        typeSelect.value = this.activityType;
        const nameLabel = document.createElement('label');
        nameLabel.htmlFor = 'yp-customrpc-name';
        nameLabel.style.marginTop = '14px';
        nameLabel.textContent = 'Activity Name';
        const nameInput = document.createElement('input');
        nameInput.id = 'yp-customrpc-name';
        nameInput.type = 'text';
        nameInput.maxLength = 128;
        nameInput.placeholder = 'Leave blank to clear activity';
        nameInput.value = this.activityName;
        const detailsLabel = document.createElement('label');
        detailsLabel.htmlFor = 'yp-customrpc-details';
        detailsLabel.style.marginTop = '14px';
        detailsLabel.textContent = 'Details (Optional)';
        const detailsInput = document.createElement('input');
        detailsInput.id = 'yp-customrpc-details';
        detailsInput.type = 'text';
        detailsInput.maxLength = 128;
        detailsInput.placeholder = 'Optional subtitle';
        detailsInput.value = this.activityDetails;
        const hint = document.createElement('p');
        hint.style.marginTop = '8px';
        hint.textContent = 'Broadcasts over WebSocket and refreshes automatically every 30 seconds.';
        const footer = document.createElement('div');
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.onclick = () => panel.close();
        const saveBtn = document.createElement('button');
        saveBtn.type = 'submit';
        saveBtn.textContent = 'Save';
        footer.append(cancelBtn, saveBtn);
        form.append(title, intro, typeLabel, typeSelect, nameLabel, nameInput, detailsLabel, detailsInput, hint, footer);
        panel.append(form);
        form.onsubmit = e => {
            e.preventDefault();
            this.saveSettings(typeSelect.value, nameInput.value, detailsInput.value);
            panel.close();
            this.syncPresence(!this.activityName);
        };
        panel.onclose = () => {
            panel.remove();
            if (this.dialog === panel) {
                this.dialog = null;
                if (button.isConnected) button.focus({ preventScroll: true });
            }
        };
        panel.onkeydown = e => e.stopPropagation();
        this.dialog = panel;
        document.body.append(panel);
        panel.showModal();
        nameInput.focus();
        nameInput.select();
    },
    addSettings(row) {
        if (row.querySelector('.yp-plugin-name')?.textContent.trim() !== this.name) return;
        const actions = row.querySelector('.yp-row-actions');
        if (!actions || actions.querySelector('[data-yp-customrpc-settings]')) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'yp-gear-btn';
        button.dataset.ypCustomrpcSettings = '';
        button.title = 'Custom RPC settings';
        button.setAttribute('aria-label', button.title);
        button.setAttribute('aria-haspopup', 'dialog');
        button.append(this.createSvg([
            { tag: 'path', attrs: { d: 'M4 7h3m6 0h7M4 17h7m6 0h3' } },
            { tag: 'circle', attrs: { cx: '10', cy: '7', r: '3' } },
            { tag: 'circle', attrs: { cx: '14', cy: '17', r: '3' } }
        ]));
        button.onclick = e => {
            e.stopPropagation();
            this.configure(button);
        };
        actions.prepend(button);
    },
    SetCustomRPC(name, type = 'playing', details = '') {
        this.saveSettings(type, name, details);
        this.syncPresence(!this.activityName);
    },
    async start() {
        this.readSettings();
        this.since = new Date().toISOString();
        this.styleEl = document.createElement('style');
        this.styleEl.textContent = '[data-yp-customrpc-settings]:focus-visible { outline: 2px solid currentColor; outline-offset: -1px; } #yp-customrpc-config { inset: 0; margin: auto; padding: 22px; width: min(380px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); background: #23242b; border: 1px solid #444650; border-radius: 16px; color: #f5f5fa; box-shadow: 0 16px 60px #0006; font: 14px/1.5 "Segoe UI", system-ui, sans-serif; box-sizing: border-box; overscroll-behavior: contain; color-scheme: dark; } #yp-customrpc-config::backdrop { background: rgb(5 6 10 / .62); } #yp-customrpc-config h2 { font: 700 20px/1.3 "Segoe UI", system-ui, sans-serif; margin: 0; color: inherit; letter-spacing: -.3px; } #yp-customrpc-config p { font: inherit; color: #c4c6d1; margin: 8px 0 18px; } #yp-customrpc-config label { display: block; font-weight: 600; } #yp-customrpc-config input, #yp-customrpc-config select { box-sizing: border-box; margin-top: 6px; background: #17181e; color: inherit; border: 1px solid #646676; border-radius: 8px; padding: 8px 10px; width: 100%; font: inherit; font-size: 16px; } #yp-customrpc-config form div:last-child { display: flex; justify-content: flex-end; gap: 8px; } #yp-customrpc-config button { font: inherit; font-weight: 650; color: inherit; cursor: pointer; border: none; background: #373944; border-radius: 8px; padding: 8px 16px; } #yp-customrpc-config button[type=submit] { background: #efa4e1; color: #27152b; } #yp-customrpc-config :focus-visible { outline: 2px solid #efa4e1; outline-offset: 2px; }';
        document.head.append(this.styleEl);
        this.hookNetwork();
        this.observer = new MutationObserver(changes => {
            for (const change of changes) {
                for (const child of change.addedNodes) {
                    if (child.nodeType !== 1) continue;
                    if (child.matches('.yp-plugin-row')) this.addSettings(child);
                    child.querySelectorAll('.yp-plugin-row').forEach(row => this.addSettings(row));
                }
            }
        });
        this.observer.observe(document.body, { childList: true, subtree: true });
        document.querySelectorAll('.yp-plugin-row').forEach(row => this.addSettings(row));
        await this.findApiKey();
        this.syncPresence(false);
        this.intervalId = setInterval(() => this.syncPresence(false), 30000);
        window.SetCustomRPC = (name, type, details) => this.SetCustomRPC(name, type, details);
        console.log('[CustomRPC] Armed');
    },
    stop() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.syncPresence(true);
        this.unhookNetwork();
        this.liveSocket = null;
        if (this.dialog) {
            this.dialog.close();
            this.dialog.remove();
            this.dialog = null;
        }
        document.querySelectorAll('[data-yp-customrpc-settings]').forEach(el => el.remove());
        if (this.styleEl) {
            this.styleEl.remove();
            this.styleEl = null;
        }
        delete window.SetCustomRPC;
        console.log('[CustomRPC] Disarmed');
    }
};
window.PluginHost.register(customRPC);
