const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tahbeerAPI', {
  // Window controls
  minimize: () => ipcRenderer.send('launcher:minimize'),
  close: () => ipcRenderer.send('launcher:close'),
  
  // App & Server execution
  launchApp: () => ipcRenderer.invoke('launcher:start-app'),
  startServer: () => ipcRenderer.invoke('launcher:start-server'),
  stopServer: () => ipcRenderer.invoke('launcher:stop-server'),
  openLocalBrowser: () => ipcRenderer.invoke('launcher:open-local-browser'),
  getServerStatus: () => ipcRenderer.invoke('launcher:get-server-status'),
  getNetworkInfo: () => ipcRenderer.invoke('launcher:get-network-info'),
  
  // Cloudflare Tunnel
  startCloudflareTunnel: () => ipcRenderer.invoke('launcher:start-tunnel'),
  stopCloudflareTunnel: () => ipcRenderer.invoke('launcher:stop-tunnel'),
  getTunnelStatus: () => ipcRenderer.invoke('launcher:get-tunnel-status'),
  
  // Updates
  checkForUpdates: () => ipcRenderer.invoke('launcher:check-updates'),
  downloadUpdate: () => ipcRenderer.invoke('launcher:download-update'),
  onUpdateStatus: (callback) => {
    const subscription = (_event, value) => callback(value);
    ipcRenderer.on('launcher:update-status', subscription);
    return () => ipcRenderer.removeListener('launcher:update-status', subscription);
  },
  
  // Utilities
  getAppVersion: () => ipcRenderer.invoke('launcher:get-version'),
  openExternal: (url) => ipcRenderer.send('launcher:open-external', url),
  copyToClipboard: (text) => ipcRenderer.send('launcher:copy-text', text),
});
