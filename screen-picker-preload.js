const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('screenPicker', {
    select: sourceIndex => ipcRenderer.send('picked-screen', sourceIndex)
});
