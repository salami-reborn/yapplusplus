// EditUsers for Yap++ by @Typo
;(() => {
  "use strict";

  const plugin = {
    id: "editusers",
    name: "EditUsers",
    description: "Change names, colors, avatars and profiles just for you. Open a profile and choose Edit User, By @Typo",
    start, stop,
  };
  const cards = ".pv2:not(.pv-preview), .profile-card, .dm-dock, .mini-pop";
  const surfaces = cards + ", .msg, .reply-preview, .pick-row, .chat-row[data-nav-chan], .friend-row";
  const menuSelector = ".ctx-menu, .pc-menu:not(.pcm-menu), .user-menu, .context-menu";
  const editSelector = "[data-eu-open]";
  const nameSelectors = [
    [cards, ".pv-name, .profile-card-name, .pc2-name, .dm-dock-name, .mini-name", ".pv-avatar, .profile-card-avatar, .pc2-avatar, .dm-dock-av, .mini-avatar"],
    [".msg", ".msg-head .msg-author:not(.webhook-author)", ".msg-gutter"],
    [".reply-preview", ".reply-author", ".avatar"],
    [".pick-row", ".pick-row-name > span:first-child, .pick-row-name", ".avatar"],
    [".chat-row", ".chat-row-open > .name", ".chat-row-open .avatar"],
    [".friend-row", ".friend-shown, .friend-name", ".avatar"],
  ];
  const frameStyles = {
    aurora: "linear-gradient(135deg,#80ffe2,#5badff 45%,#bd86ff 75%,#80ffe2)",
    sunset: "linear-gradient(145deg,#ffe59d,#fb7866 44%,#ec62b6 75%,#ffe59d)",
    moon: "linear-gradient(135deg,#eff7ff,#8995b4,#d6f7ff 74%,#92a0be)",
    mint: "linear-gradient(145deg,#ccffe8,#36c7a5,#a6f3c1)",
  };
  const effects = {
    stardust: "radial-gradient(circle at 14% 23%,#fffc 0 1px,transparent 1.6px) 0 0/39px 41px, radial-gradient(circle at 80% 44%,#cdefff 0 1.4px,transparent 2px) 0 0/69px 51px,linear-gradient(135deg,#6542cc59,transparent,#52c7ec55)",
    dawn: "radial-gradient(ellipse at 15% 110%,#ffb970c9,transparent 60%),linear-gradient(130deg,#ff758b70,transparent 80%)",
    prism: "repeating-linear-gradient(121deg,#96e9ff22 0 18px,#a892ff0a 18px 36px,transparent 36px 54px),linear-gradient(30deg,#5c7bf978,transparent 65%,#e692ff66)",
  };
  const plates = { violet: "#9272ff38", ocean: "#329df738", rose: "#ff7a9f38", sage: "#45cf9638" };
  const own = (map, key) => Object.hasOwn(map, key) ? map[key] : "";
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const yapBadges = ".yp-staff-badge,.yp-helper-badge,.yp-extra-badge,[class*='yp-ftx-']";
  const otherDecorations = yapBadges + ",[data-yp-latency]";
  const frameCSS = "position:absolute;inset:-3px;padding:3px;border-radius:50%;pointer-events:none;box-sizing:border-box;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;";
  const layerCSS = "position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;pointer-events:none;overflow:hidden;display:grid;place-items:center;";
  let active = false, generation = 0, observer, raf, controller, lastContext, dialog, sheet;
  const edits = new Map(), patches = new Map(), queue = new Set();
  const origins = new WeakMap();
  function owner(el) {
    if (!el) return null;
    let f = el[Object.keys(el).find(k => k.startsWith("__reactFiber$"))];
    if (!f?.alternate) return f;
    let root = f;
    for (let i = 0; root.return && i < 150; i++) root = root.return;
    return root.stateNode?.current === root.alternate ? f.alternate : f;
  }
  function props(el, accept, limit = 6) {
    let f = owner(el);
    while (f && limit-- > 0) {
      const p = f.memoizedProps;
      if (p && typeof p === "object" && accept(p)) return p;
      f = f.return;
    }
    return {};
  }
  function baseProfile(root, profile) {
    if (!profile?.id) return profile;
    let f = owner(root);
    for (let i = 0; f && i < 8; i++, f = f.return) {
      if (typeof f.type === "string") continue;
      let hook = f.memoizedState;
      for (let j = 0; hook && j < 96; j++, hook = hook.next) {
        const pair = hook.memoizedState;
        if (Array.isArray(pair) && pair[0] === profile && Array.isArray(pair[1])) {
          const base = pair[1][0];
          if (base?.id === profile.id && base.username === profile.username) return base;
        }
      }
    }
    return profile;
  }
  const username = s => typeof s === "string" && /^[a-z0-9_.-]{1,64}$/i.test(s) ? s : "";
  const identifier = s => {
    if (!/^[a-z0-9_-]{1,128}$/i.test(String(s ?? ""))) return "";
    return /^[a-f0-9-]{36}$/i.test(s) ? String(s).toLowerCase() : String(s);
  };
  const directName = el => Array.from(el?.childNodes || []).filter(n => n.nodeType === 3).map(n => n.data).join("").trim();
  function resolve(root) {
    if (!root || root.closest(".pv-preview, .nb-preview, .settings-main, [data-eu-ui]")) return;
    const kind = nameSelectors.find(([type]) => root.matches(type));
    if (!kind) return;
    const isCard = kind[0] === cards;
    const isMsg = kind[0] === ".msg";
    if (isMsg && root.querySelector(".msg-head .webhook-author")) return;
    let name = root.querySelector(kind[1]);
    if (name?.matches(".pick-row-name, .friend-name, .name") && !directName(name))
      name = name.querySelector(":scope > span:not(.sub, .friend-handle)") || name;
    if (!name && !isCard) return;
    const wrap = root.querySelector(kind[2]);
    const av = wrap?.matches(".avatar") ? wrap : wrap?.querySelector(".avatar") || (wrap?.matches(".msg-gutter") && !wrap.querySelector("img") ? null : wrap);
    const img = av?.querySelector(".avatar-clip img, img.avatar-pic, img:not(.avatar-deco, [data-eu])");
    if (root.matches(".chat-row")) {
      const ch = props(root, p => p.ch?.kind || p.channel?.kind, 4);
      if ((ch.ch || ch.channel)?.kind && (ch.ch || ch.channel).kind !== "dm") return;
      if (root.querySelector(".group-avatar, .avatar-stack") || root.querySelectorAll(".chat-row-open .avatar").length > 1) return;
    }
    const member = root.matches(".pick-row, .friend-row");
    const info = isCard || member ? props(root, p => p.p?.id || p.profile?.id || (isCard && p.userId), 5) : {};
    const actual = props(av, p => p.profile?.id, 5).profile || info.p || info.profile;
    const msg = isMsg ? props(root, p => p.message?.author_id, 5).message : null;
    if (msg?.webhook) return;
    const declared = root.dataset.userId || root.dataset.userid || root.dataset.authorId || name?.dataset.userId || av?.dataset.userId;
    const id = identifier(declared || msg?.author_id || actual?.id || info.userId ||
      img?.src.match(/\/avatars\/([0-9a-f-]{36})\//i)?.[1]);
    const mark = root.querySelector(".pv-handle > span:first-child, .pc-handle, .friend-handle, .mini-handle");
    const handle = username(actual?.username) || username(mark?.textContent.trim().match(/^@([\w.-]+)$/)?.[1]) ||
      username(root.dataset.username) || username(isCard && root.getAttribute("aria-label")?.match(/^([\w.-]+)'s profile$/i)?.[1]);
    if (!id && !handle) return;
    const key = id ? "id:" + id : "handle:" + handle.toLowerCase();
    const base = (member && info.p?.id === actual?.id ? info.p : null) || baseProfile(root, actual);
    const label = props(root.querySelector(".pv-id"), p => p.p?.id && "name" in p, 4);
    const visible = directName(name) || name?.textContent.trim() || handle;
    const original = base?.display_name || label.alt || base?.username || visible;
    const banner = isCard && root.querySelector(".pv-banner, .pc2-banner, .dm-dock-banner, .profile-card-banner");
    const pronouns = label.pronouns ?? actual?.pronouns ?? root.querySelector(".pron")?.textContent.trim();
    const avatarUrl = img?.currentSrc || img?.src;
    const bannerUrl = banner && banner.querySelector("img")?.src;
    return {root, key, handle, isCard, isMsg, name, visible, original, av, avatarUrl, banner, bannerUrl, mark, pronouns,
      nick: Boolean(label.alt || (base && original && visible && original !== visible) || root.dataset.serverNickname),
      serverAvatar: Boolean(info.look?.avatar_path || (actual && actual.avatar_path !== base?.avatar_path) || root.dataset.serverAvatar),
      serverBanner: Boolean(info.look?.banner_path || (actual && actual.banner_path !== base?.banner_path) || root.dataset.serverBanner),
      base, role: Boolean(info.color || name?.style.getPropertyValue("--rc") || name?.matches(".rcl,.rcg") ||
        (!isCard && root.matches(".pick-row,.msg,.reply-preview") && name?.style.color)),
    };
  }
  function recordFor(view) {
    return edits.get(view.key) || null;
  }
  function snapshot(view) {
    const { key, handle, original, visible, avatarUrl, bannerUrl, pronouns, role, serverAvatar, serverBanner, nick } = view;
    return { key, handle, original, visible, avatarUrl, bannerUrl, pronouns, role, serverAvatar, serverBanner, nick,
      base:{avatar_path:view.base?.avatar_path,banner_path:view.base?.banner_path},
      color: view.name && getComputedStyle(view.name).color };
  }

  const store = (() => {
    const name = "yapplusplus.editusers.v1";
    const format = "yapplusplus.editusers";
    const table = "profiles";
    const maxImageBytes = 6 * 1024 * 1024;
    const textLimits = { name: 64, pronouns: 40, tag: 24 };
    const booleanFields = [
      "keepRole", "preferName", "preferAvatar", "preferBanner", "hideTags", "hidePronouns", "hideNick", "hideServerAvatar", "hideServerBanner",
    ];
    const handlePattern = /^[a-z0-9_.-]{1,64}$/i;
    const keyPattern = /^(?:id:[a-z0-9_-]{1,128}|handle:[a-z0-9_.-]{1,64})$/i;
    let opening;

    function imageType(header) {
      if (header.startsWith("\x89PNG\r\n\x1a\n")) return "png";
      if (header.startsWith("\xff\xd8\xff")) return "jpeg";
      if (header.startsWith("GIF87a") || header.startsWith("GIF89a")) return "gif";
      if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP") return "webp";
      return "";
    }

    function checkImage(value) {
      if (typeof value !== "string") return false;
      if (value.startsWith("data:")) {
        const match = /^data:image\/(png|jpeg|gif|webp);base64,/.exec(value);
        if (!match || value.length > match[0].length + Math.ceil(maxImageBytes / 3) * 4) return false;
        const base64 = value.slice(match[0].length);
        if (base64.length < 16 || base64.length % 4 || !/^[a-z0-9+/]+={0,2}$/i.test(base64) || /\s/.test(base64)) {
          return false;
        }
        return imageType(atob(base64.slice(0, 16))) === match[1];
      }
      if (value.length > 8192 || !/^https:\/\//i.test(value) || /[\x00-\x20\x7f\\]/.test(value)) return false;
      try {
        const url = new URL(value);
        return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password;
      } catch {
        return false;
      }
    }

    function normalizeKey(key) {
      if (typeof key !== "string" || !keyPattern.test(key) || /\s/.test(key)) {
        throw new Error("This profile has an invalid account ID.");
      }
      const separator = key.indexOf(":");
      const prefix = key.slice(0, separator).toLowerCase();
      const suffix = key.slice(separator + 1);
      return prefix + ":" + (prefix === "handle" || /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(suffix)
        ? suffix.toLowerCase() : suffix);
    }

    function sanitize(entry) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error("This profile edit is invalid.");
      const key = normalizeKey(entry.key);
      const record = { key };
      if (entry.handle !== undefined && entry.handle !== "") {
        if (typeof entry.handle !== "string" || !handlePattern.test(entry.handle) || /\s/.test(entry.handle)) {
          throw new Error("This profile has an invalid username.");
        }
        record.handle = entry.handle;
      }
      if (key.startsWith("handle:")) {
        const username = key.slice(7);
        if (record.handle && record.handle.toLowerCase() !== username) throw new Error("The account and username do not match.");
        record.handle ??= username;
      }
      for (const [field, limit] of Object.entries(textLimits)) {
        const value = entry[field];
        if (value === undefined || value === "") continue;
        if (typeof value !== "string" || value.length > limit || /[\x00-\x1f\x7f]/.test(value)) {
          throw new Error("Invalid profile text. Check the character limits and use a single line.");
        }
        if (value.trim()) record[field] = value.trim();
      }
      for (const field of ["color", "bannerColor"]) {
        const value = entry[field];
        if (value === undefined || value === "") continue;
        if (typeof value !== "string" || value.length !== 7 || !/^#[0-9a-f]{6}$/i.test(value)) {
          throw new Error("Enter a color in #RRGGBB format.");
        }
        record[field] = value.toLowerCase();
      }
      for (const field of ["avatar", "banner"]) {
        const value = entry[field];
        if (value === undefined || value === "") continue;
        if (value !== "default" && !checkImage(value)) throw new Error("Choose an image file or enter a valid HTTPS image URL.");
        record[field] = value;
      }
      for (const field of ["frame", "effect", "plate"]) {
        const value = entry[field];
        if (value === undefined || value === "") continue;
        if (typeof value !== "string" || !/^[a-z-]{1,32}$/.test(value) || /\s/.test(value)) {
          throw new Error("Choose a valid appearance preset.");
        }
        record[field] = value;
      }
      for (const field of booleanFields) {
        const value = entry[field];
        if (value === undefined) continue;
        if (typeof value !== "boolean") throw new Error("This profile has an invalid appearance preference.");
        if (value) record[field] = true;
      }
      return record;
    }

    function validateEntries(entries) {
      if (!Array.isArray(entries)) throw new Error("This backup is missing its profile edits.");
      const records = entries.map(sanitize);
      if (new Set(records.map(record => record.key)).size !== records.length) {
        throw new Error("This backup contains duplicate accounts.");
      }
      return records;
    }

    function database() {
      if (opening) return opening;
      const pending = new Promise((resolve, reject) => {
        const request = indexedDB.open(name, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(table, { keyPath: "key" });
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error("Close other Yap++ windows and try again."));
        request.onsuccess = () => {
          const db = request.result;
          if (opening !== pending) {
            db.close();
            reject(new Error("Profile storage closed. Try again."));
            return;
          }
          db.onversionchange = () => {
            db.close();
            if (opening === pending) opening = undefined;
          };
          resolve(db);
        };
      });
      opening = pending;
      pending.catch(() => { if (opening === pending) opening = undefined; });
      return pending;
    }

    async function transaction(mode, run) {
      const db = await database();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(table, mode);
        tx.onabort = () => reject(tx.error || new Error("The profile edits could not be saved."));
        let result;
        tx.oncomplete = () => resolve(result?.result);
        try {
          result = run(tx.objectStore(table));
        } catch (error) {
          tx.abort();
          reject(error);
        }
      });
    }

    const list = () => transaction("readonly", profiles => profiles.getAll());

    return {
      list,
      checkImage,
      async save(entry) {
        const record = sanitize(entry);
        await transaction("readwrite", profiles => { profiles.put(record); });
      },
      async remove(key) {
        const account = normalizeKey(key);
        await transaction("readwrite", profiles => { profiles.delete(account); });
      },
      async backup() {
        const entries = await list();
        return new Blob([JSON.stringify({ format, version: 1, entries })], { type: "application/json" });
      },
      async readBackup(file) {
        let data;
        try {
          data = JSON.parse(await file.text());
        } catch {
          throw new Error("Choose a valid Edit Users JSON backup.");
        }
        if (!data || data.format !== format || data.version !== 1) {
          throw new Error("This backup format is unsupported. Choose a backup exported by Edit Users.");
        }
        return validateEntries(data.entries);
      },
      async merge(entries) {
        const records = validateEntries(entries);
        await transaction("readwrite", profiles => {
          for (const record of records) profiles.put(record);
        });
      },
      async image(file) {
        if (!(file instanceof Blob) || file.size < 12 || file.size > maxImageBytes) {
          throw new Error("Choose a PNG, JPEG, WebP or GIF up to 6 MB.");
        }
        const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
        const kind = imageType(String.fromCharCode(...bytes));
        if (!kind) throw new Error("Choose a PNG, JPEG, WebP or GIF up to 6 MB.");
        const raster = new Blob([file], { type: "image/" + kind });
        try {
          const bitmap = await createImageBitmap(raster);
          bitmap.close();
        } catch {
          throw new Error("This image could not be opened. Choose another image.");
        }
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error("The image could not be read. Try choosing it again."));
          reader.readAsDataURL(raster);
        });
      },
    };
  })();

  const textOwner = new WeakMap();
  function patchSet(root) {
    const undo = [];
    patches.set(root, () => { for (const unpatch of undo.reverse()) unpatch(); });
    return {
      undo: fn => undo.push(fn),
      css(el, values) {
        if (!el) return;
        for (const [key, val] of Object.entries(values)) {
          const prev = el.style.getPropertyValue(key), priority = el.style.getPropertyPriority(key);
          el.style.setProperty(key, val, "important");
          const ours = el.style.getPropertyValue(key);
          undo.push(() => {
            if (el.style.getPropertyValue(key) === ours && el.style.getPropertyPriority(key) === "important")
              el.style.setProperty(key, prev, priority);
          });
        }
      },
      text(el, text) {
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let n, first = true;
        while ((n = walk.nextNode())) {
          if (!n.data.trim() || n.parentElement.closest(".sub,.friend-handle,.badge-row,svg,[data-eu],.verified,.bot-tag")) continue;
          const part = n, old = n.data, value = first ? text : "";
          first = false;
          if (value === old) continue;
          part.data = value;
          textOwner.set(part, undo);
          undo.push(() => {
            if (textOwner.get(part) !== undo) return;
            textOwner.delete(part);
            if (part.data === value) part.data = old;
          });
        }
      },
      add(parent, el, before = null) {
        el.dataset.eu = "";
        parent.insertBefore(el, before);
        undo.push(() => el.remove());
        return el;
      }
    };
  }
  function restore(root) {
    patches.get(root)?.();
    patches.delete(root);
    origins.delete(root);
  }
  function photo(url) {
    const image = node("img");
    image.alt = "";
    image.draggable = false;
    image.referrerPolicy = "no-referrer";
    image.style.cssText = "display:block;width:100%;height:100%;min-width:0;min-height:0;object-fit:cover;position:absolute;inset:0;border-radius:inherit;pointer-events:none";
    image.src = url;
    return image;
  }
  function setFrame(patch, host, value) {
    const gradient = own(frameStyles, value);
    if (!gradient) return;
    const ring = node("span");
    ring.style.cssText = frameCSS;
    ring.style.background = gradient;
    patch.add(host, ring);
  }
  function position(patch, el) {
    if (getComputedStyle(el).position === "static") patch.css(el, { position:"relative" });
  }
  function profileImage(url, bucket, path) {
    if (!path || !url || !/^https:\/\//i.test(url) || !/^[\w./-]+$/.test(path) || path.includes("..")) return "default";
    const src = new URL(url);
    const segment = "/" + bucket + "/";
    const index = src.pathname.indexOf(segment);
    if (index < 0) return "default";
    src.pathname = src.pathname.slice(0, index + segment.length) + path;
    src.search = "";
    src.hash = "";
    return src.href;
  }
  function appearance(v, e) {
    const useNative = v.nick && e.preferName;
    const useBanner = v.serverBanner && e.preferBanner;
    return {
      name: useNative ? v.visible : e.name || (e.hideNick ? v.original : v.visible),
      color: v.role && e.keepRole ? "" : e.color,
      avatar: v.serverAvatar && e.preferAvatar ? "" : e.avatar || (v.serverAvatar && e.hideServerAvatar &&
        profileImage(v.avatarUrl, "avatars", v.base?.avatar_path)),
      banner: useBanner ? "" : e.banner || (v.serverBanner && e.hideServerBanner && !e.bannerColor &&
        profileImage(v.bannerUrl, "banners", v.base?.banner_path)),
      bannerColor: useBanner ? "" : e.bannerColor,
    };
  }
  function paint(v, e, patch) {
    const { root, name, av, banner } = v;
    const look = appearance(v, e);
    if (name) {
      if (look.name && look.name !== v.visible) patch.text(name, look.name);
      if (look.color) {
        const color = { color: look.color, "-webkit-text-fill-color":look.color, "background-image":"none", "text-shadow":"none" };
        const sub = name.querySelector(".sub, .friend-handle");
        if (sub) patch.css(sub,{"-webkit-text-fill-color":getComputedStyle(sub).color});
        patch.css(name, color);
        name.querySelectorAll("span:not(.sub, .friend-handle)").forEach(child => {
          if (!child.closest(".sub, .friend-handle, .badge-row")) patch.css(child, color);
        });
      }
      if (own(plates, e.plate)) patch.css(name, { "background-color":plates[e.plate], "border-radius":"5px", "padding-inline":"5px" });
      if (e.name && look.name !== v.visible && !v.isCard) {
        const oldTitle = name.title;
        const hint = v.handle ? "@" + v.handle : v.visible;
        if (!oldTitle) {
          name.title = hint;
          patch.undo(() => { if (name.title === hint) name.removeAttribute("title"); });
        }
      }
    }
    if (av && (look.avatar || e.frame)) {
      position(patch, av);
      if (look.avatar) {
        const layer = node("span");
        layer.setAttribute("aria-hidden","true");
        layer.style.cssText = layerCSS + "border-radius:50%;font:700 1em/1 system-ui;color:#fff;background:#6463bc";
        if (look.avatar === "default") layer.textContent = Array.from(look.name || v.handle || "?")[0].toUpperCase();
        else {
          const image = photo(look.avatar);
          image.onerror = () => layer.style.setProperty("display","none","important");
          layer.append(image);
        }
        const clip = av.querySelector(":scope > .avatar-clip");
        patch.add(av, layer, clip?.nextSibling || av.querySelector(":scope > .status-dot, :scope > .avatar-deco"));
      }
      setFrame(patch, av, e.frame);
    }
    if (banner && (look.banner || look.bannerColor || own(effects, e.effect))) {
      position(patch, banner);
      const layer = node("span");
      layer.style.cssText = layerCSS;
      layer.style.background = look.bannerColor || (look.banner === "default" ? "#494e65" : "transparent");
      if (look.banner && look.banner !== "default") {
        const img = photo(look.banner);
        img.onerror = () => img.remove();
        layer.append(img);
      }
      if (own(effects, e.effect)) {
        const fx = node("span");
        fx.style.cssText = layerCSS;
        fx.style.background = effects[e.effect];
        layer.append(fx);
      }
      patch.add(banner, layer);
    }
    if (v.isCard && (e.hidePronouns || e.pronouns)) {
      const row = root.querySelector(".pv-handle, .pc-sub-row, .mini-sub");
      if (row) {
        const pron = row.querySelector(".pron, .pronouns") || (v.pronouns &&
          [...row.children].find(n => n !== v.mark && n.textContent.trim() === v.pronouns));
        if (pron) patch.css(pron, {display:"none"});
        if (!e.hidePronouns && e.pronouns) patch.add(row, node("span", "eu-pron", e.pronouns), pron || null);
      }
    }
    if (v.isMsg) {
      if (e.hideTags) root.querySelectorAll(".msg-head :is(.bot-tag, .bot-disc, .stag, .server-tag, .op-tag)").forEach(el => patch.css(el, {display:"none"}));
      if (name && e.tag) {
        const label = node("span","eu-tag",e.tag);
        label.title = "Local tag · " + e.tag;
        let next = name.nextElementSibling;
        while (next?.matches(yapBadges)) next = next.nextElementSibling;
        patch.add(name.parentNode, label, next);
      }
    }
  }
  const footers = new Map();
  function button(patch, parent, view, mode) {
    if (!parent || parent.querySelector(":scope > " + editSelector)) return;
    const b = node("button", mode === "footer" ? "pv-btn soft wide eu-open" : "eu-open");
    b.type = "button";
    b.dataset.euOpen = mode;
    b.setAttribute("aria-haspopup","dialog");
    b.textContent = "Edit User";
    if (mode === "menu") b.setAttribute("role", "menuitem");
    b.addEventListener("pointerdown", ev => ev.stopPropagation());
    b.addEventListener("mousedown", ev => ev.stopPropagation());
    b.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      const who = origins.get(view.root) || view;
      openEditor(who, b);
    });
    if (mode === "footer") {
      b.dataset.eu = "";
      footers.set(view.root, b);
      parent.append(b);
    } else patch.add(parent, b, parent.firstChild);
  }
  function processRoot(root) {
    restore(root);
    if (!root.isConnected || (!edits.size && !root.matches(cards))) return;
    const v = resolve(root);
    const prior = footers.get(root);
    if (prior && (!v?.isCard || !root.contains(prior))) {
      prior.remove();
      footers.delete(root);
    }
    if (!v) return;
    const data = recordFor(v);
    if (!data && !v.isCard) return;
    const snap = snapshot(v);
    origins.set(root, snap);
    const patch = patchSet(root);
    if (v.isCard) {
      const foot = root.querySelector(".pv-main > .pv-foot, .pv-foot, .dm-dock-bottom, .profile-card-body, .pc2-body, .mini-body");
      if (foot) button(patch, foot, {...snap, root}, "footer");
      else if (!root.matches(".pv2") && v.name) button(patch, root, {...snap, root}, "footer");
    }
    if (data) paint(v, data, patch);
  }
  function processMenu(menu) {
    if (!menu.isConnected) return;
    const previous = menu.querySelector(":scope > " + editSelector);
    const recent = lastContext && performance.now() - lastContext.time < 1200;
    const target = props(menu, p => p.message?.author_id || p.userId, 4);
    const userId = identifier(target.message?.author_id || target.userId);
    if (previous && !recent && (!userId || previous.dataset.euKey === "id:" + userId)) return;
    let view;
    if (menu.matches(".mini-menu, .pc-menu")) {
      const profile = menu.closest(cards) || (menu.matches(".pc-menu-float") && document.querySelector(".pv2.pv-full, .profile-card.pc2"));
      view = origins.get(profile);
      if (!view && profile) {
        const v = resolve(profile);
        if (v) view = snapshot(v);
      }
    }
    if (!view && recent && (!lastContext.existing.has(menu) || userId)) {
      if (userId && "id:" + userId !== lastContext.view.key) {
        if (previous) restore(menu);
        return;
      }
      view = lastContext.view;
      lastContext = null;
    }
    if (previous && (view || userId)) restore(menu);
    if (view) {
      button(patchSet(menu), menu, view, "menu");
      menu.querySelector(":scope > " + editSelector).dataset.euKey = view.key;
    }
  }
  function addSettings(row) {
    if (!row.isConnected || row.querySelector("[data-eu-settings]") || row.querySelector(".yp-plugin-name")?.textContent !== plugin.name) return;
    const actions = row.querySelector(".yp-row-actions");
    if (!actions) return;
    const b = node("button", "yp-gear-btn");
    b.type = "button";
    b.title = "Manage EditUsers and backups";
    b.dataset.euSettings = "";
    b.setAttribute("aria-label", b.title);
    b.innerHTML = backupIcon;
    b.onclick = ev => { ev.stopPropagation(); openManager(b); };
    patchSet(row).add(actions, b, actions.firstChild);
  }
  function captureContext(ev) {
    lastContext = null;
    const root = ev.target.closest?.(surfaces);
    if (!root || ev.target.closest("input,textarea,[contenteditable=true],.msg-text,.msg-attachment")) return;
    const v = origins.get(root) || resolve(root);
    if (v) lastContext = {view:origins.get(root) || snapshot(v), time:performance.now(), existing:new Set(document.querySelectorAll(menuSelector))};
  }
  const observed = {subtree:true,childList:true,characterData:true,attributes:true,
    attributeFilter:["src","data-user-id","data-author-id","data-username","data-message-id","data-nav-chan","aria-label"]};
  const hooks = surfaces + ", " + menuSelector + ", .yp-plugin-row";
  function collect(el) {
    if (el.nodeType === 1 && el.matches(hooks)) queue.add(el);
    el.querySelectorAll?.(hooks).forEach(n => queue.add(n));
  }
  function mutations(changes) {
    let removed = false;
    for (const change of changes) {
      if (change.type === "characterData") textOwner.delete(change.target);
      const el = change.target.nodeType === 1 ? change.target : change.target.parentElement;
      if (!el || el.closest("[data-eu], [data-eu-ui], " + otherDecorations)) continue;
      if (change.type === "childList" && el.matches(".msg-head")) {
        const changed = [...change.addedNodes, ...change.removedNodes];
        if (changed.length && changed.every(n => n.nodeType === 1 && n.matches(otherDecorations))) continue;
      }
      if (change.removedNodes.length) removed = true;
      for (const added of change.addedNodes) if (added.nodeType === 1) collect(added);
      const root = el.closest(hooks);
      if (!root || (!edits.size && !root.matches(cards + ", .yp-plugin-row, " + menuSelector))) continue;
      if (el.closest(".pv-body,.pv-bubble,.msg-text,.reply-text,.badge-row,.pv-chips,.status-dot,.msg-time,.msg-reactions,.pv-note,.msg-actions")) continue;
      if (change.type === "attributes" && change.attributeName === "aria-label" && el !== root) continue;
      queue.add(root);
    }
    if (queue.size || (removed && patches.size)) schedule();
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(flush);
  }
  function flush() {
    raf = 0;
    if (!active) return;
    observer.disconnect();
    try {
      for (const root of patches.keys()) if (!root.isConnected) restore(root);
      for (const [root, b] of footers) if (!root.isConnected) {
        b.remove();
        footers.delete(root);
      }
      for (const el of queue) if (el.matches(surfaces)) processRoot(el);
      for (const el of queue) {
        if (el.matches(menuSelector)) processMenu(el);
        if (el.matches(".yp-plugin-row")) addSettings(el);
      }
    } finally {
      queue.clear();
      if (active) observer.observe(document.body, observed);
    }
  }
  function refresh() {
    if (!active) return;
    collect(document);
    for (const el of patches.keys()) if (el.matches(surfaces)) queue.add(el);
    schedule();
  }
  async function reload() {
    const token = generation;
    const all = await store.list();
    if (!active || token !== generation) return;
    edits.clear();
    all.forEach(data => edits.set(data.key, data));
    refresh();
  }
  async function start() {
    if (active) return;
    active = true;
    generation++;
    controller = new AbortController();
    document.addEventListener("contextmenu", captureContext, { capture:true, signal:controller.signal });
    observer = new MutationObserver(mutations);
    observer.observe(document.body, observed);
    sheet = node("style");
    sheet.textContent = `
      .eu-open {display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}
      .eu-open[data-eu-open="menu"] {justify-content:flex-start;width:100%}
      :is(.mini-pop,.dm-dock,.profile-card):not(.pv2) .eu-open[data-eu-open=footer] {width:100%;border-radius:9px;background:var(--bg-elev,#42455a);font:inherit;font-weight:600;color:inherit;border:1px solid #ffffff21;min-height:34px;margin-block-start:6px}
      .eu-open:focus-visible, [data-eu-settings]:focus-visible {outline:2px solid currentColor;outline-offset:2px}
      .eu-tag {display:inline-block;flex:none;align-self:center;border-radius:4px;background:#534897;color:#fff;font:700 11px/16px system-ui;padding:0 5px;white-space:nowrap}
      .eu-pron {overflow-wrap:anywhere}
      @media(prefers-reduced-motion:reduce){.eu-open{transition:none!important}}
    `;
    document.head.append(sheet);
    await reload();
  }
  function stop() {
    active = false;
    generation++;
    controller?.abort();
    for (const change of observer?.takeRecords() || []) {
      if (change.type === "characterData") textOwner.delete(change.target);
    }
    observer?.disconnect();
    cancelAnimationFrame(raf);
    raf = 0;
    queue.clear();
    dialog?.dismiss();
    lastContext = null;
    for (const root of patches.keys()) restore(root);
    for (const b of footers.values()) b.remove();
    footers.clear();
    sheet?.remove();
    edits.clear();
  }

  const uiCSS = `
:host { all:initial; color-scheme:dark; }
* {box-sizing:border-box}
[hidden]{display:none!important}
dialog {
  --bg:#202128;--fg:#f5f5fb;--muted:#b7b9c9;--field:#17181e;--line:#40424e;--accent:#bd71b4;--tint:#36334a;
  color-scheme:dark; color:var(--fg);background:var(--bg);border:1px solid #454651;border-radius:20px;
  padding:0; width:min(734px,calc(100vw - 28px));max-width:none; max-height:calc(100dvh - 30px);
  box-shadow:0 25px 80px #0008; font:14px/1.45 "Segoe UI",system-ui,sans-serif;
  overscroll-behavior:contain; scrollbar-width:thin;scrollbar-color:#646674 transparent; user-select:text;
}
dialog::backdrop{background:rgb(7 8 13/.69);backdrop-filter:blur(5px)}
button,input,select {font:inherit;color:inherit}
button,select,input[type=color],input[type=checkbox]{cursor:pointer}
button{font-weight:600;border:0;background:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 13px;min-height:36px;border-radius:9px}
button:disabled{opacity:.6;cursor:wait}
button:active:not(:disabled){filter:brightness(.9)}
:focus-visible{outline:2px solid #bd71b4;outline-offset:3px}
:where(h2,h3,h4,p){margin:0}
h2{font-size:22px;letter-spacing:-.45px;line-height:1.2;font-weight:680}
h3{font-size:15px;line-height:1.35}
svg{flex:none;vertical-align:middle}
header,footer,.row{display:flex;align-items:center;gap:9px}
header{justify-content:space-between;padding:19px 24px 13px}
header .row{gap:11px}
.logo{background:var(--tint);color:var(--accent);border-radius:10px;width:36px;height:36px;display:grid;place-items:center}
.logo svg{width:20px;height:20px}
.close{padding:6px;width:36px;color:var(--muted)}
.close svg{width:20px;height:20px}
footer{border-top:1px solid var(--line);padding:16px 24px;justify-content:flex-end;flex-wrap:wrap;gap:6px}
footer .danger{margin-inline-end:auto}
.muted,.small,.empty{color:var(--muted)}
.small{font-size:13px}
.empty{padding:22px 0}
.primary{background:var(--accent);color:#19162a;padding-inline:18px}
.soft{background:#30313b;border:1px solid #484a57}
.danger{color:#ffabae}
.link{color:#bd71b4;font-size:13px}
.ghost{color:var(--muted);min-width:32px;min-height:34px;font-size:13px;padding:5px 9px}
@media(hover:hover){
button:not(.primary,.tab):hover:not(:disabled){background:#ffffff10;color:white}
.primary:hover:not(:disabled){background:#c982c1}
.tab:hover{color:var(--fg)}
}
.columns{display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,1fr);gap:28px;padding:0 24px 23px}
.controls,.preview-col{min-width:0}
.tabs{display:flex;align-items:center;gap:20px;border-bottom:1px solid var(--line);margin-block-end:16px}
.tab{padding:8px 1px 11px;color:var(--muted);position:relative;border-radius:2px}
.tab[aria-selected=true]{color:#bd71b4}
.tab[aria-selected=true]:after{content:"";position:absolute;inset:auto 0 -1px;background:var(--accent);height:3px;border-radius:4px}
.panel{display:grid;gap:15px;align-content:start}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.field{display:grid;gap:6px;min-width:0}
.field>span,.label,.group-label{color:#e3e4ee;font-weight:600;font-size:13px}
input:not([type=checkbox],[type=color],[type=file]),select{width:100%;border:1px solid #4c4e5c;background:var(--field);border-radius:9px;padding:9px 11px;min-height:40px;min-width:0}
input::placeholder{color:#999dad}
input[type=checkbox]{margin:0;width:16px;height:16px;flex:none;accent-color:var(--accent)}
.check{display:flex;align-items:center;gap:9px;color:#d9dbe7;cursor:pointer;font-size:13px;min-height:26px}
.checks{display:grid;gap:4px}
input[type=color]{appearance:none;width:34px;height:34px;padding:3px;background:var(--field);border:1px solid #656579;border-radius:9px;flex:none}
input[type=color]::-webkit-color-swatch-wrapper{padding:0}
input[type=color]::-webkit-color-swatch{border-radius:5px;border:0}
.colorline{display:flex;align-items:center;gap:7px}
.colorline input[type=text]{width:95px;min-height:34px;padding:6px 8px;font-variant-numeric:tabular-nums}
.chip{height:26px;width:26px;min-height:26px;padding:0;border-radius:50%;border:2px solid var(--bg);color:#17171e;font-size:15px;flex:none}
.chip[aria-pressed=true]{box-shadow:0 0 0 1.5px var(--fg)}
.chips{display:flex;gap:3px;flex:none}
.preview-col{display:flex;flex-direction:column;align-self:start;gap:12px;padding-block-start:9px}
.preview-title{justify-content:space-between}
.preview-title span{font-weight:600;color:#e3e4ee;font-size:13px}
.preview-title .small{display:flex;gap:5px;align-items:center}
.preview{overflow:hidden;border-radius:15px;background:#191a21;border:1px solid #3d3e49;isolation:isolate}
.cover{height:100px;position:relative;background:linear-gradient(123deg,#373760,#7163a5 62%,#9d7396)}
.face{display:grid;place-items:center;margin:-35px 18px 11px;position:relative;background:#6866b1;width:68px;aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 5px #191a21;font-weight:700;font-size:27px}
.preview-name{font-size:21px;line-height:1.25;font-weight:700;letter-spacing:-.35px}
.detail{padding:0 18px 18px;overflow-wrap:anywhere}
.meta{margin-top:4px;color:#c2c3ce;font-size:13px}
.sample{display:flex;align-items:flex-start;gap:10px;border-top:1px solid #373843;padding:15px 17px;color:#dddfe9}
.sample .face{width:34px;flex:none;margin:2px 0 0;box-shadow:none;font-size:14px}
.by{font-weight:650;color:var(--fg);overflow-wrap:anywhere;line-height:1.35}
.sample p{margin-top:4px;font-size:13px}
.local-tag{background:#534897;color:#fff;font:700 11px/16px system-ui;padding:1px 5px;border-radius:4px;vertical-align:middle;margin-inline-start:6px;box-decoration-break:clone}
.privacy{display:flex;gap:7px;align-items:flex-start;line-height:1.5}
.privacy svg{margin-top:2px}
.manage{align-self:flex-start;margin-inline-start:-8px;padding:6px 8px}
.error{background:#4a2e38;color:#ffced2;border-radius:9px;padding:10px 12px;font-size:13px;overflow-wrap:anywhere;margin:0 24px 14px}
.assets{display:flex;gap:7px;align-items:center;flex-wrap:wrap}
.group .row input[type=url]{flex:1}
.assets button{font-size:13px;min-height:33px;padding:6px 10px}
.assets .selected{background:#bd71b4;box-shadow:inset 0 0 0 1px #bd71b4;color:#19162a}
.assets input[type=file]{position:absolute}
.hint{margin-top:4px}
.group{display:grid;gap:8px}
.summary{max-width:470px}
.manager{padding:1px 24px 24px}
.manage-list{max-height:34vh;overflow:auto;overscroll-behavior:contain;margin-block:13px;padding:4px;scrollbar-width:thin}
.profile-row{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;text-align:start;overflow-wrap:anywhere;padding:11px;background:#2b2c35;margin-bottom:6px}
.profile-row strong{font-size:15px}
.profile-row small{font-size:13px;color:var(--muted);font-weight:400;display:block}
.confirm{padding:2px 24px 22px;overflow-wrap:anywhere}
.confirm .row{justify-content:flex-end;margin-top:20px;flex-wrap:wrap}
@media(max-width:650px){
 dialog{width:min(460px,calc(100vw - 16px));max-height:calc(100dvh - 16px);border-radius:15px}
 header{padding:15px 16px 12px}
 .columns{grid-template-columns:1fr;padding-inline:16px;gap:18px}
 .preview-col{padding:0;gap:10px}
 .cover{height:76px}
 .tabs{gap:18px}
 .colorline{flex-wrap:wrap}
 .colorline .chips{flex:1;min-width:94px}
 footer{padding:12px;gap:3px}
 footer button{padding-inline:9px;font-size:13px}
 footer .primary{padding-inline:11px}
 .manager,.confirm{padding-inline:16px}
 .error{margin-inline:16px}
 .assets,.row{flex-wrap:wrap}
 input:not([type=checkbox]),select{font-size:16px}
}
@media(max-width:365px){.columns{padding-inline:12px}.chips{order:4;flex-basis:100%!important}.tab{padding-inline:0}footer{padding-inline:8px}}
@media(prefers-reduced-motion:no-preference) {
 button{transition:background-color 120ms ease-out,color 120ms ease-out}
}

  `;

  const lock = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';
  const closeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const backupIcon = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 9v11h16V9M3 4h18v5H3zM9 13h6"/></svg>';
  function action(text, cls, fn) {
    const b = node("button", cls, text);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function popup(title, trigger, compact = false) {
    dialog?.dismiss(false);
    const host = node("div");
    host.dataset.euUi = "";
    const shadow = host.attachShadow({mode:"open"});
    const el = node("dialog", compact ? "summary" : "");
    el.setAttribute("aria-labelledby","eu-title");
    shadow.append(node("style","",uiCSS),el);
    document.body.append(host);
    const header = node("header");
    const heading = node("div","row");
    const h2 = node("h2","",title);
    h2.id = "eu-title";
    heading.append(h2);
    header.append(heading);
    const close = action("", "close", () => api.cancel());
    close.innerHTML = closeIcon;
    close.setAttribute("aria-label","Close");
    header.append(close);
    const content = node("div"), footer = node("footer");
    const error = node("div","error");
    error.setAttribute("role","alert");
    error.hidden = true;
    const confirm = node("div","confirm");
    confirm.hidden = true;
    el.append(header,content,error,footer,confirm);

    const api = {
      el, content, footer, trigger, busy:false,
      message(text) {
        error.hidden = !text;
        error.textContent = text || "";
        if (text) error.scrollIntoView({block:"nearest"});
      },
      async run(fn) {
        if (api.busy || dialog !== api) return;
        api.message("");
        api.busy = true;
        el.setAttribute("aria-busy","true");
        content.inert = footer.inert = confirm.inert = true;
        const before = shadow.activeElement;
        try { await fn(); }
        catch (err) {
          if (dialog === api) api.message(err?.name === "QuotaExceededError" ?
            "Storage is full. Use a smaller image or remove another edit." : (err?.message || "Could not save. Try again."));
        } finally {
          api.busy = false;
          el.removeAttribute("aria-busy");
          content.inert = footer.inert = confirm.inert = false;
          if (dialog === api && !confirm.hidden) confirm.querySelector("button")?.focus();
          else if (dialog === api && before?.isConnected && !shadow.activeElement) before.focus({preventScroll:true});
        }
      },
      ask(question, yes, finish, danger = false) {
        const prior = shadow.activeElement;
        api.message("");
        content.hidden = footer.hidden = true;
        confirm.hidden = false;
        const actions = node("div","row");
        const back = () => {
          content.hidden = footer.hidden = false;
          confirm.hidden = true;
          api.back = null;
          prior?.focus({preventScroll:true});
        };
        api.back = back;
        const no = action("Cancel","soft",back);
        actions.append(no,action(yes,danger ? "danger soft" : "primary",() => { back(); finish(); }));
        const text = node("p","",question);
        text.setAttribute("role","alert");
        confirm.replaceChildren(text, actions);
        no.focus();
      },
      dismiss(focus = true) {
        if (dialog !== api) return;
        dialog = null;
        if (el.open) el.close();
        host.remove();
        if (focus && trigger?.isConnected) trigger.focus({preventScroll:true});
      },
      cancel() {
        if (api.busy) return;
        if (api.back) return api.back();
        if (api.dirty?.()) return api.ask("Discard your unsaved changes?", "Discard", () => api.dismiss(),true);
        api.dismiss();
      },
      show(target = close) {
        el.showModal();
        target.focus({preventScroll:true});
      }
    };
    dialog = api;
    el.addEventListener("cancel",ev => {ev.preventDefault();api.cancel();});
    el.addEventListener("keydown",ev => {
      ev.stopPropagation();
      if (ev.key === "Escape") {ev.preventDefault();api.cancel();}
    });
    for (const type of ["keyup","pointerdown","mousedown","click","contextmenu"]) el.addEventListener(type,ev => ev.stopPropagation());
    return api;
  }
  function selectField(title, choices, value, change) {
    const label = node("label","field");
    const select = node("select");
    select.setAttribute("aria-label",title);
    for (const [id, name] of choices) select.append(new Option(name,id));
    select.value = value || "";
    select.onchange = () => change(select.value);
    label.append(node("span","",title),select);
    return label;
  }
  function openEditor(view, trigger) {
    const ui = popup("Edit User", trigger);
    const stored = recordFor(view);
    const data = {...stored, key:view.key, handle:view.handle || stored?.handle || ""};
    const dirty = new Set(), invalid = new Map(), pending = new Set();
    ui.dirty = () => dirty.size > 0;
    const columns = node("div","columns"), controls = node("div","controls"), preview = node("div","preview-col");
    const tabs = node("div","tabs");
    tabs.setAttribute("role","tablist");
    tabs.setAttribute("aria-label","Profile appearance");
    controls.append(tabs);
    columns.append(controls,preview);
    ui.content.append(columns);
    preview.innerHTML = `
      <div class="row preview-title"><span>Preview</span><div class="small">` + lock + ` Only you</div></div>
      <div class="preview">
        <div class="cover"></div>
        <div class="face"></div>
        <div class="detail"><div class="preview-name"><bdi></bdi></div><div class="meta"></div></div>
        <div class="sample"><div class="face"></div><div><div class="by"><bdi></bdi><span class="local-tag"></span></div><p>See you in chat!</p></div></div>
      </div>
      <div class="small privacy"></div>`;
    const privacy = preview.querySelector(".privacy");
    privacy.textContent = view.key.startsWith("handle:") ? "No user ID found. Changes follow this @handle and only appear where the handle is available." :
      "Changes stay on this device. Their account and messages stay the same.";
    const manage = action("Manage edits & backups", "link manage", () => {
      if (ui.dirty()) ui.ask("Discard your changes and open saved edits?", "Discard & open", () => openManager(trigger), true);
      else openManager(trigger);
    });
    manage.insertAdjacentHTML("afterbegin",backupIcon);
    preview.append(manage);
    const panels = [];
    function tab(label) {
      const index = panels.length, panel = node("section","panel");
      const btn = action(label,"tab",() => selectTab(index));
      btn.setAttribute("role","tab");
      btn.id = "eu-tab-" + index;
      panel.id = "eu-panel-" + index;
      btn.setAttribute("aria-controls",panel.id);
      panel.setAttribute("role","tabpanel");
      panel.setAttribute("aria-labelledby",btn.id);
      btn.onkeydown = ev => {
        if (!["ArrowLeft","ArrowRight","End","Home"].includes(ev.key)) return;
        ev.preventDefault();
        const next = ev.key === "Home" ? 0 : ev.key === "End" ? panels.length-1 :
          (index + (ev.key === "ArrowLeft" ? -1 : 1) + panels.length) % panels.length;
        selectTab(next);
        tabs.children[next].focus();
      };
      tabs.append(btn);
      panels.push(panel);
      controls.append(panel);
      return panel;
    }
    function selectTab(index) {
      panels.forEach((panel, i) => {
        panel.hidden = i !== index;
        tabs.children[i].tabIndex = i === index ? 0 : -1;
        tabs.children[i].setAttribute("aria-selected", String(i === index));
      });
    }
    const profile = tab("Profile"), images = tab("Images"), style = tab("Style");
    const reset = action("Reset user","danger",() => {
      ui.ask("Remove all your local changes for this user, including saved images?", "Reset user", () =>
        ui.run(async () => {await store.remove(data.key); await reload(); ui.dismiss();}),true);
    });
    reset.hidden = !stored;
    const cancel = action("Cancel","",() => ui.cancel());
    const save = action("Save changes","primary",() => {
      if (invalid.size) {
        const [input, message] = invalid.entries().next().value;
        selectTab(panels.indexOf(input.closest("section")));
        input.focus();
        ui.message(message);
        return;
      }
      if (pending.size) return ui.message("Wait for the image to finish loading or clear it.");
      ui.run(async () => {
        if (Object.entries(data).some(([k,v]) => !["key","handle"].includes(k) && v)) await store.save(data);
        else await store.remove(data.key);
        await reload();
        ui.dismiss();
      });
    });
    ui.footer.append(reset,cancel,save);
    function set(key,value) {
      ui.message("");
      data[key] = value;
      if ((stored?.[key] || "") === (value || "")) dirty.delete(key);
      else dirty.add(key);
      previewNow();
    }
    function field(where, title, key, max, hint) {
      const label = node("label","field");
      const input = node("input");
      input.maxLength = max;
      input.type = "text";
      input.placeholder = hint || "";
      input.autocomplete = "off";
      input.value = data[key] || "";
      input.oninput = () => set(key,input.value.trim());
      input.onkeydown = ev => { if (ev.key === "Enter" && !ev.isComposing) {ev.preventDefault();save.click();} };
      label.append(node("span","",title),input);
      where.append(label);
      return input;
    }
    function check(where,title,key,after) {
      const label = node("label","check");
      const box = node("input");
      box.type = "checkbox";
      box.checked = Boolean(data[key]);
      box.onchange = () => {set(key,box.checked);after?.(box.checked);};
      label.append(box,document.createTextNode(title));
      where.append(label);
      return box;
    }
    function colorField(where,title,key,after) {
      const group = node("div","field");
      group.append(node("span","",title));
      const line = node("div","colorline");
      const picker = node("input"), hex = node("input"), chips = node("div","chips");
      picker.type = "color";
      picker.setAttribute("aria-label","Pick " + title.toLowerCase());
      hex.type = "text";
      hex.setAttribute("aria-label",title + " hex");
      hex.placeholder = "Original";
      hex.maxLength = 7;
      hex.autocomplete = "off";
      function sync(value) {
        picker.value = value || "#b7a8ff";
        hex.value = value || "";
        invalid.delete(hex);
        hex.removeAttribute("aria-invalid");
        for (const btn of chips.children) {
          const picked = btn.dataset.value === value;
          btn.setAttribute("aria-pressed",String(picked));
          btn.textContent = picked ? "✓" : "";
        }
      }
      function apply(value) { sync(value); set(key,value); if(value) after?.(); }
      for (const [name, value] of [["Lilac","#b7a8ff"],["Sky","#76c7ff"],["Mint","#69dfbb"],["Peach","#ffb482"],["Pink","#ff96bb"]]) {
        const b = action("", "chip",() => apply(value));
        b.setAttribute("aria-label",name + " " + title.toLowerCase());
        b.title = name;
        b.dataset.value = b.style.backgroundColor = value;
        chips.append(b);
      }
      picker.oninput = () => apply(picker.value);
      hex.oninput = () => {
        const value = hex.value.trim().replace(/^#/,"").toLowerCase();
        if (value && !/^[0-9a-f]{6}$/.test(value)) {
          invalid.set(hex,"Enter a six-digit hex color such as #b7a8ff, or clear the field.");
          hex.setAttribute("aria-invalid","true");
        } else apply(value ? "#" + value : "");
      };
      line.append(picker,hex,chips,action("Clear","ghost",() => apply("")));
      group.append(line);
      where.append(group);
      sync(data[key]);
      return sync;
    }
    const nameInput = field(profile,"Display name","name",64,view.original || view.handle || "Original name");
    colorField(profile,"Name color","color");
    const options = node("div","checks");
    check(options,"Keep server role colors","keepRole");
    profile.append(options);
    const pair = node("div","pair");
    const pronouns = field(pair,"Pronouns","pronouns",40,view.pronouns || "e.g. they/them");
    field(pair,"Message tag","tag",24,"e.g. Friend");
    profile.append(pair);
    const hides = node("div","checks");
    pronouns.disabled = check(hides,"Hide pronouns","hidePronouns",yes => {pronouns.disabled=yes;}).checked;
    check(hides,"Hide original message tags","hideTags");
    profile.append(hides);
    function media(where, label, key) {
      const group = node("div","group");
      group.append(node("div","group-label",label));
      const buttons = node("div","assets");
      const input = node("input");
      input.type = "file";
      input.accept = "image/png,image/jpeg,image/webp,image/gif";
      input.hidden = true;
      input.setAttribute("aria-label","Upload " + key);
      const urlrow = node("div","row");
      const url = node("input");
      url.type = "url";
      url.maxLength = 8192;
      url.placeholder = "https://…";
      url.setAttribute("aria-label",label + " URL");
      if (data[key]?.startsWith("https:")) url.value = data[key];
      urlrow.hidden = !url.value;
      const note = node("div","small");
      const upload = action("Upload", "soft", () => input.click());
      const fromURL = action("URL","soft",() => {
        urlrow.hidden = !urlrow.hidden;
        if (!urlrow.hidden) url.focus();
        else {url.value = data[key]?.startsWith("https:") ? data[key] : ""; invalid.delete(url);ui.message("");}
      });
      const base = action(key === "avatar" ? "Default" : "Plain", "soft", () => choose("default"));
      const clear = action("Clear","ghost",() => choose(""));
      for (const b of [upload,fromURL,base,clear]) b.setAttribute("aria-label",b.textContent + " " + key);
      const sync = value => {
        urlrow.hidden = !value?.startsWith("https:");
        url.value = urlrow.hidden ? "" : value;
        invalid.delete(url);
        note.textContent = value?.startsWith("data:") ? "Local image selected" : "";
        note.hidden = !note.textContent;
        base.classList.toggle("selected",value === "default");
        base.setAttribute("aria-pressed",String(value === "default"));
        upload.classList.toggle("selected",Boolean(value?.startsWith("data:")));
        fromURL.classList.toggle("selected",!urlrow.hidden);
      };
      let serial = 0;
      function choose(value) {
        serial++;
        pending.delete(key);
        sync(value);
        set(key,value);
        if (key === "banner" && value) {syncBannerColor("");set("bannerColor","");}
      }
      url.oninput = () => {
        invalid.set(url,"Choose Load to check this image, or clear the URL.");
        ui.message("");
        serial++;
        pending.delete(key);
      };
      const load = action("Load","soft",() => {
        const value = url.value.trim();
        if (!value) return choose("");
        if (!/^https:\/\//i.test(value) || !store.checkImage(value)) return ui.message("Enter a valid HTTPS image URL.");
        const token = ++serial;
        pending.add(key);
        note.hidden = false;
        note.textContent = "Loading image…";
        const img = photo(value);
        const failed = () => {
          if (token !== serial || dialog !== ui) return;
          serial++;
          pending.delete(key);
          note.hidden = true;
          invalid.set(url,"Try another image link or choose Upload.");
          ui.message("Could not load this image. Try another HTTPS link or upload a file.");
        };
        const timer = setTimeout(failed,15000);
        img.onload = () => {
          clearTimeout(timer);
          if (token === serial && dialog === ui) choose(new URL(value).href);
        };
        img.onerror = () => {clearTimeout(timer);failed();};
      });
      url.onkeydown = ev => {if(ev.key === "Enter") {ev.preventDefault();load.click();}};
      input.onchange = () => {
        const file = input.files[0];
        input.value = "";
        if (!file) return;
        ui.run(async () => {const value = await store.image(file); if (ui === dialog) choose(value);});
      };
      sync(data[key]);
      buttons.append(upload,fromURL,base,clear,input);
      urlrow.append(url,load);
      group.append(buttons,urlrow,note);
      where.append(group);
      return () => choose("");
    }
    media(images,"Avatar","avatar");
    const clearBanner = media(images,"Banner","banner");
    const syncBannerColor = colorField(images,"Banner color","bannerColor",clearBanner);
    images.append(node("p","small","PNG, JPEG, WebP or GIF up to 6 MB each. Uploads stay here. Links load from the image host, which can see your request."));
    function preset(key,title,list) {
      const choices = [["","Original"], ...list.map(val => [val,val[0].toUpperCase()+val.slice(1)])];
      const field = selectField(title, choices, data[key], value => set(key,value));
      style.append(field);
      return field.querySelector("select");
    }
    const frame = preset("frame","Avatar frame",Object.keys(frameStyles));
    const fx = preset("effect","Banner effect",Object.keys(effects));
    const plate = preset("plate","Nameplate",Object.keys(plates));
    const others = [...edits.values()].filter(row => row.key !== data.key && (row.frame || row.plate || row.effect));
    if (others.length) {
      const copy = selectField("Copy style from", [["","Choose a saved profile"],...others.map(r => [r.key,r.handle ? "@"+r.handle : r.name || r.key])],"",id => {
        const row = edits.get(id);
        if (!row) return;
        for (const [key,field] of [["frame",frame],["effect",fx],["plate",plate]]) {
          field.value = row[key] || "";
          set(key,field.value);
        }
      });
      style.append(copy);
    }
    const prefs = node("div","pair");
    function priority(where,label,prefer,hide) {
      const field = selectField(label, [["","My edit first"],["prefer","Server first"],["hide","Hide server"]],
        data[hide] ? "hide" : data[prefer] ? "prefer" : "", value => { set(hide,value === "hide"); set(prefer,value === "prefer"); });
      where.append(field);
    }
    style.append(selectField("Existing nicknames", [["","My edit first"],["prefer","Prefer nicknames"],["hide","Hide nicknames"]],
      data.hideNick ? "hide" : data.preferName ? "prefer" : "", value => {
        set("hideNick",value === "hide");
        set("preferName",value === "prefer");
      }));
    priority(prefs,"Server avatars","preferAvatar","hideServerAvatar");
    priority(prefs,"Server banners","preferBanner","hideServerBanner");
    style.append(prefs);
    const cover = preview.querySelector(".cover");
    const faces = preview.querySelectorAll(".face");
    let lastMedia = {};
    function previewNow() {
      const look = appearance(view,data);
      const display = look.name || view.original || view.handle || "Original name";
      const ava = look.avatar || view.avatarUrl;
      const header = look.banner || (!look.bannerColor && view.bannerUrl);
      const letter = Array.from(display)[0].toUpperCase();
      if (ava !== lastMedia.ava || data.frame !== lastMedia.frame || (letter !== lastMedia.letter && (!ava || ava === "default"))) {
        for (const el of faces) {
          el.textContent = letter;
          if (ava && ava !== "default") {
            const img = photo(ava);
            img.onerror = () => img.remove();
            el.append(img);
          }
          setFrame({add:(parent,child) => parent.append(child)},el,data.frame);
        }
      }
      if (header !== lastMedia.header || data.effect !== lastMedia.effect || look.bannerColor !== lastMedia.bannerColor) {
        cover.replaceChildren();
        cover.style.background = look.bannerColor || (look.banner === "default" ? "#494e65" : "");
        if (header && header !== "default") {
          const img = photo(header);
          img.onerror = () => img.remove();
          cover.append(img);
        }
        if (own(effects,data.effect)) {
          const layer = node("span");
          layer.style.cssText = layerCSS;
          layer.style.background = effects[data.effect];
          cover.append(layer);
        }
      }
      lastMedia = {ava,header,frame:data.frame,effect:data.effect,letter,bannerColor:look.bannerColor};
      for (const el of preview.querySelectorAll("bdi")) {
        el.textContent = display;
        el.style.color = look.color || view.color || "";
        el.style.backgroundColor = own(plates,data.plate);
        el.style.borderRadius = "5px";
        el.style.paddingInline = data.plate ? "5px" : "";
      }
      preview.querySelector(".meta").textContent = [view.handle && "@"+view.handle, !data.hidePronouns && (data.pronouns || view.pronouns)].filter(Boolean).join(" · ");
      const tag = preview.querySelector(".local-tag");
      tag.hidden = !data.tag;
      tag.textContent = data.tag || "";
    }
    selectTab(0);
    previewNow();
    ui.show(nameInput);
  }


  function openManager(trigger) {
    const ui = popup("Saved edits",trigger,true);
    const body = node("div","manager");
    ui.content.append(body);
    const list = node("div","manage-list");
    const status = node("p","small");
    status.setAttribute("role","status");
    const paintList = () => {
      list.replaceChildren();
      for (const record of edits.values()) {
        const handle = record.handle || "";
        const found = [...patches.keys()].map(el => origins.get(el)).find(v => v?.key === record.key && v.isCard);
        const view = found || {key:record.key, handle, original:handle || "Original name", visible:handle};
        const row = action("", "profile-row",() => openEditor(view,trigger));
        const label = node("span");
        label.append(node("strong","",record.name || (handle && "@"+handle) || "Edited profile"),
          node("small","",handle && record.name ? "@"+handle : record.key));
        row.append(label,node("span","link","Edit"));
        list.append(row);
      }
      if (!list.children.length) list.append(node("p","empty","No edits yet. Open a profile and choose Edit User to get started."));
    };
    const actions = node("div","row");
    const file = node("input");
    file.type = "file";
    file.accept = ".json,application/json";
    file.setAttribute("aria-label","Choose a backup");
    file.hidden = true;
    file.onchange = () => {
      const selected = file.files[0];
      file.value = "";
      if (!selected) return;
      ui.run(async () => {
        const entries = await store.readBackup(selected);
        if (ui !== dialog) return;
        if (!entries.length) return ui.message("This backup is empty. Choose a file with saved edits.");
        const overlap = entries.filter(entry => edits.has(entry.key)).length;
        const remote = entries.some(entry => [entry.banner,entry.avatar].some(v => /^https:/i.test(v || "")));
        const prompt = "Import " + entries.length + (entries.length === 1 ? " profile?" : " profiles?") +
          (overlap ? " This replaces " + overlap + (overlap === 1 ? " saved edit." : " saved edits.") : "") +
          (remote ? " Linked images will contact their hosts. Only import links you trust." : "");
        ui.ask(prompt,"Import",() => ui.run(async () => {
          await store.merge(entries);
          await reload();
          paintList();
          status.textContent = "Import complete. Your edits are ready.";
        }));
      });
    };
    const exportBtn = action("Export backup","soft",() => ui.run(async () => {
      const blob = await store.backup();
      if (dialog !== ui) return;
      const link = node("a");
      link.download = "EditUsers-" + new Date().toISOString().slice(0,10) + ".json";
      link.href = URL.createObjectURL(blob);
      body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href),30000);
    }));
    actions.append(exportBtn,action("Import backup","soft",() => file.click()),file);
    paintList();
    body.append(node("p","muted","Select a profile to change or reset your edits."),list,
      node("h3","","Backups"),node("p","small hint","The JSON file includes account IDs, local images and image links. Keep it private."),actions,status);
    actions.style.marginBlockStart = "14px";
    ui.footer.append(action("Done","primary",() => ui.dismiss()));
    ui.show();
  }

  window.PluginHost.register(plugin);
})();
