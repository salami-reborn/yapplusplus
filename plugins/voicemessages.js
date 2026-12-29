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
    const knownTypes = {
      mp3: 'audio/mpeg',
      mp4: 'video/mp4',
      m4a: 'audio/mp4',
      m4v: 'video/mp4',
      mov: 'video/quicktime',
      webm: file.type.startsWith('video/') ? 'video/webm' : 'audio/webm',
      weba: 'audio/webm',
      ogg: 'audio/ogg',
      oga: 'audio/ogg',
      opus: 'audio/ogg',
      wav: 'audio/wav',
      aac: 'audio/aac',
      flac: 'audio/flac',
      wma: 'audio/x-ms-wma',
      avi: 'video/x-msvideo',
      mkv: 'video/x-matroska',
      mpeg: 'video/mpeg',
      mpg: 'video/mpeg',
      '3gp': 'video/3gpp'
    };
    const type = file.type || knownTypes[extension];
    if (!type || (!type.startsWith('audio/') && !type.startsWith('video/'))) {
      throw new Error('Choose an audio or video file containing sound.');
    }
    const safeExtension = /^[a-z0-9]{1,8}$/.test(extension || '') ? extension : 'media';
    return { type, extension: safeExtension };
  },
  async decodeAudio(file) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) throw new Error('Yo twindelous your browser fucking sucks ass okay, not throwin shade but can it not process audio files');
    const audio = new AudioContextClass();
    try {
      return await audio.decodeAudioData(await file.arrayBuffer());
    } finally {
      await audio.close();
    }
  },
  getAudioInfoFromBuffer(buffer) {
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
  },
  async getAudioInfo(file) {
    const buffer = await this.decodeAudio(file);
    return this.getAudioInfoFromBuffer(buffer);
  },
  encodeMonoWav(buffer) {
    const sampleRate = 16000;
    const sampleCount = Math.max(1, Math.floor(buffer.length * sampleRate / buffer.sampleRate));
    const wav = new ArrayBuffer(44 + sampleCount * 2);
    const view = new DataView(wav);
    const write = (offset, text) => {
      for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
    };
    write(0, 'RIFF');
    view.setUint32(4, wav.byteLength - 8, true);
    write(8, 'WAVE');
    write(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    write(36, 'data');
    view.setUint32(40, sampleCount * 2, true);
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer.getChannelData(channel));
    const sourceStep = buffer.sampleRate / sampleRate;
    for (let i = 0; i < sampleCount; i++) {
      const start = Math.floor(i * sourceStep);
      const end = Math.min(buffer.length, Math.max(start + 1, Math.floor((i + 1) * sourceStep)));
      let total = 0;
      let count = 0;
      for (const channel of channels) {
        for (let j = start; j < end; j++) {
          total += channel[j];
          count++;
        }
      }
      const sample = Math.max(-1, Math.min(1, total / count));
      view.setInt16(44 + i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
    const file = new Blob([wav], { type: 'audio/wav' });
    new Uint8Array(wav).fill(0);
    for (const channel of channels) channel.fill(0);
    return file;
  },
  async prepareVoiceFile(file) {
    const audioType = this.getAudioType(file);
    if (audioType.type.startsWith('video/')) {
      const buffer = await this.decodeAudio(file);
      const audioInfo = this.getAudioInfoFromBuffer(buffer);
      const audioFile = this.encodeMonoWav(buffer);
      return { file: audioFile, type: 'audio/wav', extension: 'wav', audioInfo };
    }
    return {
      file,
      type: audioType.type,
      extension: audioType.extension,
      audioInfo: await this.getAudioInfo(file)
    };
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
    let uploadFile = null;
    try {
      const channelId = this.getChannelId();
      if (!channelId) throw new Error('jarvis, open up a channel');
      const session = this.getSession();
      const serverId = this.getServerId();
      const conversionStarted = window.performance.now();
      const prepared = await this.prepareVoiceFile(file);
      uploadFile = prepared.file;
      const conversionMs = window.performance.now() - conversionStarted;
      const path = this.makePath(session.userId, prepared.extension);
      const linkStarted = window.performance.now();
      let linkMs = 0;
      const signedUrlPromise = this.getUploadUrl(session, uploadFile, path, prepared.type, serverId).then(url => {
        linkMs = window.performance.now() - linkStarted;
        return url;
      });
      const signedUrl = await signedUrlPromise;
      const putStarted = window.performance.now();
      const upload = await fetch(signedUrl, {
        method: 'PUT',
        credentials: 'omit',
        headers: { 'Content-Type': prepared.type },
        body: uploadFile
      });
      if (!upload.ok) throw new Error('http ' + upload.status);
      const putMs = window.performance.now() - putStarted;
      await this.scanMedia(session, path, serverId, { shrinkMs: conversionMs, linkMs, putMs });
      const row = {
        id: crypto.randomUUID(),
        channel_id: channelId,
        author_id: session.userId,
        content: '',
        voice_secs: prepared.audioInfo.duration,
        voice_wave: prepared.audioInfo.waveform,
        attachment_name: 'voice-message.' + prepared.extension,
        attachment_size: uploadFile.size,
        attachment_path: path
      };
      await this.createMessage(session, row);
      this.toast('Voice message sent.');
    } catch (error) {
      console.error('[CustomVoice] AARRRGGHHHHHHH it failed', error);
      this.toast(error.message || 'Could NOT send that voice message.', true);
    } finally {
      uploadFile = null;
      this.busy = false;
      if (this.btn) this.btn.disabled = false;
    }
  },
  makeinput() {
    const self = this;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*,video/*';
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
    console.log(`[CustomVoice] we're ready twinnydydydydydy`);
  },
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.btn) { this.btn.remove(); this.btn = null; }
    if (this.input) { this.input.remove(); this.input = null; }
    this.busy = false;
    console.log('[CustomVoice] stopped waitt they dont love you like i lovee youuu waitt');
  },
};

window.PluginHost.register(customvoice);
