const { app } = require('electron')
const { createWindow, getMainWindow } = require('./window')
const { initTray, destroyTray } = require('./tray')
const { registerIpcHandlers } = require('./ipc-handlers')

let mainWindow = null

// Single instance lock
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })
}

app.whenReady().then(() => {
  // Register IPC handlers before creating window
  registerIpcHandlers()

  // Create the main window
  mainWindow = createWindow()

  // Initialize system tray
  initTray(mainWindow)

  // Window close → hide to tray (not quit)
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault()
      mainWindow.hide()
    }
  })

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      mainWindow = createWindow()
      initTray(mainWindow)
      mainWindow.on('close', (event) => {
        if (!app.isQuitting) {
          event.preventDefault()
          mainWindow.hide()
        }
      })
    } else {
      mainWindow.show()
    }
  })
})

app.on('window-all-closed', () => {
  // On Windows, don't quit — tray keeps the app alive
})

app.on('before-quit', () => {
  app.isQuitting = true
  destroyTray()
})
