// Central IPC Handler Registry
const { ipcMain } = require('electron')
const { getSettings, setSetting } = require('./store')
const { showNotification } = require('./notifications')
const { updateTrayTimer } = require('./tray')
const { toggleAlwaysOnTop, getMainWindow } = require('./window')

function registerIpcHandlers() {
  // === Settings ===
  ipcMain.handle('settings:get-all', () => {
    return getSettings()
  })

  ipcMain.handle('settings:set', (_event, { key, value }) => {
    setSetting(key, value)
    return { success: true }
  })

  // === Timer → Main (fire and forget) ===
  ipcMain.on('timer:tick', (_event, data) => {
    updateTrayTimer(data.remainingSec, data.phaseName)
  })

  ipcMain.on('timer:complete', (_event, data) => {
    let title, body
    if (data.phase === 'WORKING') {
      title = '🍅 专注完成！'
      body = `太棒了！第 ${data.completedRounds} 轮完成，休息一下吧。`
    } else if (data.phase === 'SHORT_BREAK' || data.phase === 'LONG_BREAK') {
      title = '☕ 休息结束'
      body = '准备好开始下一轮专注了吗？'
    } else {
      title = '番茄钟'
      body = '计时完成！'
    }
    showNotification(title, body)
  })

  // === Window Controls ===
  ipcMain.on('window:minimize-to-tray', () => {
    const win = getMainWindow()
    if (win) {
      win.hide()
    }
  })

  ipcMain.handle('window:toggle-always-on-top', () => {
    const state = toggleAlwaysOnTop()
    return { isAlwaysOnTop: state }
  })

  ipcMain.handle('window:get-always-on-top', () => {
    const win = getMainWindow()
    return { isAlwaysOnTop: win && !win.isDestroyed() ? win.isAlwaysOnTop() : false }
  })

  // === App Quit ===
  ipcMain.on('app:quit', () => {
    const { app } = require('electron')
    app.isQuitting = true
    app.quit()
  })
}

module.exports = { registerIpcHandlers }
