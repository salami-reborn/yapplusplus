const customvoice = {
  id: 'customvoice',
  name: 'Custom voice messages',
  description: 'Send an audio file directly as a voice message!!',
  btn: null,
  input: null,
  timer: null,
  busy: false,
  toast(msg, bad) {
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1e1f22;border:1px solid ' + (bad ? '#ff4b4b' : '#e27ed3') + ';color:#dbdee1;padding:8px 14px;border-radius:8px;font-size:13px;z-index:2147483647;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:360px;';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  },
  findrec() {
    return document.querySelector('button[aria-label="Record a voice message"]');
  },
  getSession() {
    if (window.requestToken || window.requesttoken) {
      const token = window.requestToken || window.requesttoken;
      return { token, userId: this.userIdFromToken(token) };
    }
    let raw = localStorage.getItem('yp:1n00fw');
    if (raw !== null) {
      const bytes = atob(raw.split('').reverse().join(''));
      const decoded = decodeURIComponent(escape(bytes));
      let plain = '';
      const key = 'yapper·v1';
      for (let i = 0; i < decoded.length; i++) plain += String.fromCharCode(decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
      raw = plain;
    } else {
      raw = localStorage.getItem('sb-dnfkuqzddwvtdojzgmdm-auth-token');
    }
    if (!raw) throw new Error('bro how the fuck did you even get this error?? :sob:');
    let session = JSON.parse(raw);
    if (typeof session === 'string') session = JSON.parse(session);
    const token = session.access_token || (session.currentSession && session.currentSession.access_token);
    if (!token) throw new Error('error code oh fuck my life, the session is missing for some reason god only knows');
    return { token, userId: this.userIdFromToken(token) };
  },
  userIdFromToken(token) {
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const binary = atob(payload);
      const bytes = Uint8Array.from(binary, value => value.charCodeAt(0));
      const data = JSON.parse(new TextDecoder().decode(bytes));
      if (typeof data.sub !== 'string') throw new Error();
      return data.sub;
    } catch (error) {
      throw new Error('no userid? damnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn');
    }
  },
  getChannelId() {
    const active = document.querySelector('.chat-row.active[data-nav-chan], .channel-row.active[data-nav-chan], [data-nav-chan].active');
    if (active) return active.getAttribute('data-nav-chan');
    try {
      const place = JSON.parse(localStorage.getItem('yapper:place') || '{}');
      return place.c || null;
    } catch (error) {
      return null;
    }
  },
  getServerId() {
    const active = document.querySelector('.rail-item.active[data-server], .rail-item[aria-current="page"][data-server], .rail-item.active[data-server-id]');
    if (active) return active.getAttribute('data-server') || active.getAttribute('data-server-id');
    const channel = document.querySelector('.channel-row.active[data-server-id], [data-nav-chan].active[data-server-id]');
    return channel && channel.getAttribute('data-server-id');
  },
  getAudioType(file) {
    const extension = (file.name.match(/\.([^.]+)$/) || [])[1]?.toLowerCase();
    const types = {
      webm: ['audio/webm', 'weba'],
      weba: ['audio/webm', 'weba'],
      mp3: ['audio/mpeg', 'mp3'],
      ogg: ['audio/ogg', 'ogg'],
      wav: ['audio/wav', 'wav']
    };
    const known = types[extension];
    const type = file.type === 'audio/x-wav' ? 'audio/wav' : (file.type || (known && known[0]));
    const match = Object.values(types).find(value => value[0] === type);
    if (!type || !match) throw new Error('Choose a WebM, MP3, OGG, or WAV audio file.');
    return { type, extension: type === 'audio/webm' ? 'weba' : match[1] };
  },
  async getAudioInfo(file) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Yo twindelous your browser fucking sucks ass okay, not throwin shade but can it not process audio files');
    const audio = new AudioContextClass();
    try {
      const buffer = await audio.decodeAudioData(await file.arrayBuffer());
      const samples = buffer.getChannelData(0);
      const peaks = new Uint8Array(36);
      for (let bin = 0; bin < peaks.length; bin++) {
        const start = Math.floor(bin * samples.length / peaks.length);
        const end = Math.max(start + 1, Math.floor((bin + 1) * samples.length / peaks.length));
        const stride = Math.max(1, Math.floor((end - start) / 2000));
        let sum = 0;
        let count = 0;
        for (let i = start; i < end; i += stride) {
          sum += samples[i] * samples[i];
          count++;
        }
        peaks[bin] = Math.min(255, Math.round(Math.sqrt(sum / count) * 255));
      }
      const waveform = btoa(String.fromCharCode(...peaks))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
      return { duration: Number(buffer.duration.toFixed(1)), waveform };
    } finally {
      await audio.close();
    }
  },
  makePath(userId, extension) {
    const bytes = crypto.getRandomValues(new Uint8Array(20));
    const suffix = Array.from(bytes, value => (value % 36).toString(36)).join('');
    return `${userId}/r2-voice-${Date.now()}-${suffix}.${extension}`;
  },
  findSignedUrl(value) {
    if (typeof value === 'string' && /^https:\/\//i.test(value) && /X-Amz-Signature=/i.test(value)) return value;
    if (!value || typeof value !== 'object') return null;
    for (const child of Object.values(value)) {
      const found = this.findSignedUrl(child);
      if (found) return found;
    }
    return null;
  },
  async getUploadUrl(session, file, path, type, serverId) {
    const response = await fetch(new URL('/api/media/upload-url', location.origin), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: 'Bearer ' + session.token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ bucket: 'attachments', path, type, size: file.size, serverId })
    });
    if (!response.ok) throw new Error('error code 67676767 seriously though:( http ' + response.status + ').');
    const data = await response.json();
    const signedUrl = this.findSignedUrl(data);
    if (!signedUrl) throw new Error('Yapin did not return a signed upload URL.');
    const host = new URL(signedUrl).hostname;
    if (!host.endsWith('.r2.cloudflarestorage.com')) throw new Error('Yo yapin we do not need cloudflare man (retry)');
    return signedUrl;
  },
  async scanMedia(session, path, serverId, timings) {
    const response = await fetch(new URL('/api/media/scan', location.origin), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: 'Bearer ' + session.token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        bucket: 'attachments',
        path,
        serverId,
        t: timings
      })
    });
    if (!response.ok) throw new Error('error code 67676767 seriously though:( http ' + response.status + ').');
  },
  createMessage(session, row) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('POST', 'https://api.yapper.website/rest/v1/messages?select=*');
      request.withCredentials = false;
      request.setRequestHeader('apikey', window.__yapAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRuZmt1cXpkZHd2dGRvanpnbWRtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2Mzk0ODgsImV4cCI6MjEwNzIxNTQ4OH0.kMZcUf8DgMrYFNGtMPW9SGja2m1cRdMq5WJv5XBNgCU'); // i know some skids are probably about to be happy about seeing this, but this is a public anon key. everyone has it.
      request.setRequestHeader('Authorization', 'Bearer ' + session.token);
      request.setRequestHeader('Content-Profile', 'public');
      request.setRequestHeader('Content-Type', 'application/json');
      request.setRequestHeader('Prefer', 'return=representation');
      request.setRequestHeader('X-Client-Info', 'supabase-js/2.117.3; runtime=web');
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) resolve();
        else {
          let details = request.responseText || '';
          try {
            const data = JSON.parse(details);
            details = [data.message, data.details, data.hint, data.code].filter(Boolean).join(' ');
          } catch (error) {}
          details = details.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 300);
          reject(new Error('Could not create the voice message (HTTP ' + request.status + ')' + (details ? ': ' + details : '.')));
        }
      };
      request.onerror = () => reject(new Error('boiii.'));
      request.onabort = () => reject(new Error('Cancelled'));
      request.send(JSON.stringify(row));
    });
  },
  async sendFile(file) {
    if (this.busy) return;
    this.busy = true;
    if (this.btn) this.btn.disabled = true;
    try {
      const channelId = this.getChannelId();
      if (!channelId) throw new Error('jarvis, open up a channel');
      const session = this.getSession();
      const audioType = this.getAudioType(file);
      const serverId = this.getServerId();
      const audioInfo = await this.getAudioInfo(file);
      const path = this.makePath(session.userId, audioType.extension);
      const linkStarted = window.performance.now();
      const signedUrl = await this.getUploadUrl(session, file, path, audioType.type, serverId);
      const linkMs = window.performance.now() - linkStarted;
      const putStarted = window.performance.now();
      const upload = await fetch(signedUrl, {
        method: 'PUT',
        credentials: 'omit',
        headers: { 'Content-Type': audioType.type },
        body: file
      });
      if (!upload.ok) throw new Error('http ' + upload.status);
      const putMs = window.performance.now() - putStarted;
      await this.scanMedia(session, path, serverId, { shrinkMs: 0, linkMs, putMs });
      const row = {
        id: crypto.randomUUID(),
        channel_id: channelId,
        author_id: session.userId,
        content: '',
        voice_secs: audioInfo.duration,
        voice_wave: audioInfo.waveform,
        attachment_name: 'voice-message.' + audioType.extension,
        attachment_size: file.size,
        attachment_path: path
      };
      await this.createMessage(session, row);
      this.toast('Voice message sent.');
    } catch (error) {
      console.error('[CustomVoice] AARRRGGHHHHHHH it failed', error);
      this.toast(error.message || 'Could NOT send that voice message.', true);
    } finally {
      this.busy = false;
      if (this.btn) this.btn.disabled = false;
    }
  },
  makeinput() {
    const self = this;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.webm,.weba,.mp3,.ogg,.wav,audio/webm,audio/mpeg,audio/ogg,audio/wav';
    input.style.display = 'none';
    input.addEventListener('change', function () {
      const file = input.files && input.files[0];
      input.value = '';
      if (file) void self.sendFile(file);
    });
    document.body.appendChild(input);
    return input;
  },
  makebtn() {
    const self = this;
    const btn = document.createElement('button');
    btn.className = 'icon-btn';
    btn.setAttribute('aria-label', 'Send an audio file as a voice message');
    btn.title = 'Send an audio file as a voice message';
    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>';
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!self.input || !self.input.isConnected) self.input = self.makeinput();
      self.input.click();
    });
    return btn;
  },
  ensurebtn() {
    const rec = this.findrec();
    if (!rec || !rec.parentNode) {
      if (this.btn) { this.btn.remove(); this.btn = null; }
      return;
    }
    if (this.btn && this.btn.isConnected && this.btn.nextSibling === rec) return;
    if (!this.btn) this.btn = this.makebtn();
    rec.parentNode.insertBefore(this.btn, rec);
  },
  start() {
    if (this.timer) return;
    const self = this;
    this.timer = setInterval(function () { self.ensurebtn(); }, 800);
    this.ensurebtn();
    console.log('[CustomVoice] direct upload ready');
  },
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.btn) { this.btn.remove(); this.btn = null; }
    if (this.input) { this.input.remove(); this.input = null; }
    this.busy = false;
    console.log('[CustomVoice] stopped');
  },
};

window.PluginHost.register(customvoice);
