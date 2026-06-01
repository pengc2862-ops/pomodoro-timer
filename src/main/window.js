const { BrowserWindow } = require('electron')
const path = require('path')

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 620,
    minWidth: 360,
    minHeight: 540,
    resizable: true,
    frame: true,
    title: '番茄钟',
    backgroundColor: '#1a1a2e',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'))

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.on('close', (event) => {
    // Will be handled by tray module
  })

  return mainWindow
}

function getMainWindow() {
  return mainWindow
}

function toggleAlwaysOnTop() {
  if (!mainWindow || mainWindow.isDestroyed()) return false
  const newState = !mainWindow.isAlwaysOnTop()
  mainWindow.setAlwaysOnTop(newState)
  return newState
}

module.exports = { createWindow, getMainWindow, toggleAlwaysOnTop }
