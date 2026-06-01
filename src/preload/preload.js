const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('pomodoroAPI', {
  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get-all'),
  setSetting: (key, value) => ipcRenderer.invoke('settings:set', { key, value }),

  // Timer -> Main (fire and forget)
  sendTimerTick: (data) => ipcRenderer.send('timer:tick', data),
  sendTimerComplete: (data) => ipcRenderer.send('timer:complete', data),

  // Window controls
  minimizeToTray: () => ipcRenderer.send('window:minimize-to-tray'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('window:toggle-always-on-top'),
  getAlwaysOnTop: () => ipcRenderer.invoke('window:get-always-on-top'),
  quit: () => ipcRenderer.send('app:quit'),

  // Main -> Renderer listeners
  onTrayRestore: (cb) => {
    ipcRenderer.on('tray:restore-clicked', () => cb())
  },
  onAlwaysOnTopChanged: (cb) => {
    ipcRenderer.on('tray:always-on-top-changed', (_event, value) => cb(value))
  },

  // Cleanup
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel)
  },
})
