/**
 * Stores user-provided assets in IndexedDB and, when available, mirrors saves
 * to the Electron app's asset directory. Exposed to plugins as
 * `window.assetstore`.
 *
 * @namespace assetstore
 */
const assetstore = {
  dbName: 'yapplus-assets',
  storeName: 'assets',
  dbVersion: 1,
  _db: null,
  _initPromise: null,

  /** @private @returns {Promise<IDBDatabase>} */
  async _openDb() {
    if (this._db) return this._db;
    if (this._initPromise) return this._initPromise;
    this._initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this._db = request.result;
        resolve(this._db);
      };
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName);
        }
      };
    });

    return this._initPromise;
  },

  /**
   * Save a base64-encoded asset under its filename.
   *
   * @param {string} filename Storage key and filename, including its extension.
   * @param {string} base64 Raw base64 data, without a `data:` URL prefix.
   * @returns {Promise<{success: true, filename: string} | {success: false, error: string}>}
   */
  async saveAsset(filename, base64) {
    try {
      const db = await this._openDb();
      const binary = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const blob = new Blob([binary], { type: this._guessMime(filename) });

      await new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readwrite');
        const putReq = tx.objectStore(this.storeName).put(blob, filename);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      });

      if (window.electronAPI?.saveAsset) {
        await window.electronAPI.saveAsset(filename, base64).catch(() => {});
      }

      return { success: true, filename };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  /**
   * Resolve a stored asset for use as an image or other resource URL.
   * The returned URL may be a blob URL (IndexedDB) or an Electron-provided
   * URL. Revoke blob URLs with `URL.revokeObjectURL()` when no longer needed.
   *
   * @param {string} filename Previously saved asset filename.
   * @returns {Promise<string | null>} A usable URL, or `null` when unavailable.
   */
  async getAsset(filename) {
    try {
      const db = await this._openDb();
      const blob = await new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readonly');
        const req = tx.objectStore(this.storeName).get(filename);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (blob) {
        return URL.createObjectURL(blob);
      }

      if (window.electronAPI?.getAsset) {
        const result = await window.electronAPI.getAsset(filename);
        if (result) return result;
      }

      return null;
    } catch (e) {
      if (window.electronAPI?.getAsset) {
        return window.electronAPI.getAsset(filename).catch(() => null);
      }
      return null;
    }
  },

  /**
   * Delete an asset from IndexedDB.
   *
   * @param {string} filename Asset filename to delete.
   * @returns {Promise<{success: true} | {success: false, error: string}>}
   */
  async deleteAsset(filename) {
    try {
      const db = await this._openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readwrite');
        const req = tx.objectStore(this.storeName).delete(filename);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  /**
   * List filenames currently stored in IndexedDB.
   *
   * @returns {Promise<string[]>} Stored filenames, or an empty array on error.
   */
  async listAssets() {
    try {
      const db = await this._openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, 'readonly');
        const req = tx.objectStore(this.storeName).getAllKeys();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    } catch (e) {
      return [];
    }
  },

  /** @private @param {string} filename @returns {string} */
  _guessMime(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const mimes = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      svg: 'image/svg+xml',
    };
    return mimes[ext] || 'application/octet-stream';
  },
};

window.assetstore = assetstore;
