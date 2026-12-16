const { contextBridge, ipcRenderer } = require('electron');

/**
 * @typedef {object} ElectronAPI
 * @property {() => Promise<string>} getPlugins read combined plugin source
 * @property {(assetName: string) => Promise<string|null>} getAsset read an asset as a data URL
 * @property {() => Promise<object>} update download runtime updates
 * @property {() => string} getPreloadPath get the preload file path for the guest webview
 * @property {() => Promise<void>} restartApp restart the desktop app
 * @property {() => Promise<Record<string, string>>} getThemes read theme css files
 * @property {(filename: string, code: string) => Promise<{success: boolean, error?: string}>} saveCustomPlugin save a user plugin
 * @property {(url: string) => Promise<{success: boolean, error?: string}>} openExternal open an external url
 */
/** expose electronAPI to the window */
const preloadPathArg = process.argv.find(arg => arg.startsWith('--preload-path='));
const preloadPath = preloadPathArg ? preloadPathArg.split('=')[1] : '';

contextBridge.exposeInMainWorld('electronAPI', {
    platform: process.platform,
    getBackgroundMode: () => ipcRenderer.invoke('get-background-mode'),
    setBackgroundMode: enabled => ipcRenderer.invoke('set-background-mode', enabled),
    windowControl: action => ipcRenderer.invoke('window-control', action),
    getPlugins: () => ipcRenderer.invoke('get-plugins'),
    getAsset: (assetName) => ipcRenderer.invoke('get-asset', assetName),
    update: () => ipcRenderer.invoke('update'),
    getPreloadPath: () => preloadPath,
    restartApp: () => ipcRenderer.invoke('restart-app'),
    getThemes: () => ipcRenderer.invoke('get-themes'),
    saveCustomPlugin: (filename, code) => ipcRenderer.invoke('save-custom-plugin', filename, code),
    openExternal: (url) => ipcRenderer.invoke('open-external', url)
});
