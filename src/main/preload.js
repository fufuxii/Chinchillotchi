const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.send('minimizeApp'),
  close: () => ipcRenderer.send('closeApp'),
});