const { contextBridge, ipcRenderer } = require('electron');

/**
 * @typedef {object} ElectronAPI
 * @property {() => Promise<string>} getPlugins Read combined plugin source.
 * @property {(assetName: string) => Promise<string|null>} getAsset Read an asset as a data URL.
 * @property {() => Promise<object>} update Download runtime updates.
 * @property {() => string} getPreloadPath Get the preload file path for the guest webview.
 * @property {() => Promise<void>} restartApp Restart the desktop app.
 * @property {() => Promise<Record<string, string>>} getThemes Read theme filename-to-CSS mappings.
 * @property {(filename: string, code: string) => Promise<{success: boolean, error?: string}>} saveCustomPlugin Save a user plugin.
 * @property {(url: string) => Promise<{success: boolean, error?: string}>} openExternal Open an allowed external URL.
 */
/** Expose the narrow, renderer-safe Electron API to the host window. */
const preloadPathArg = process.argv.find(arg => arg.startsWith('--preload-path='));
const preloadPath = preloadPathArg ? preloadPathArg.split('=')[1] : '';

contextBridge.exposeInMainWorld('electronAPI', {
    getPlugins: () => ipcRenderer.invoke('get-plugins'),
    getAsset: (assetName) => ipcRenderer.invoke('get-asset', assetName),
    update: () => ipcRenderer.invoke('update'),
    getPreloadPath: () => preloadPath,
    restartApp: () => ipcRenderer.invoke('restart-app'),
    getThemes: () => ipcRenderer.invoke('get-themes'),
    saveCustomPlugin: (filename, code) => ipcRenderer.invoke('save-custom-plugin', filename, code),
    openExternal: (url) => ipcRenderer.invoke('open-external', url)
});
