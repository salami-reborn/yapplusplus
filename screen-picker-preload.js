const { ipcRenderer } = require('electron');

window.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-source-index]').forEach((button) => {
        button.addEventListener('click', () => {
            ipcRenderer.send('picked-screen', Number(button.dataset.sourceIndex));
        });
    });
});
