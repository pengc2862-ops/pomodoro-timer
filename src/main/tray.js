// System Tray — live countdown tooltip + context menu
const { Tray, Menu, app, nativeImage } = require('electron')
const path = require('path')

let tray = null
let mainWindow = null
let trayMenuItems = {}
let lastRemainingSec = 0
let lastPhaseName = ''

function initTray(win) {
  mainWindow = win

  // Create tray icon — use a simple 16x16 PNG
  const iconPath = path.join(__dirname, '..', 'renderer', 'assets', 'tray-icon.png')
  let trayImage
  try {
    trayImage = nativeImage.createFromPath(iconPath)
    if (trayImage.isEmpty()) throw new Error('Empty image')
    trayImage = trayImage.resize({ width: 16, height: 16 })
  } catch (e) {
    // Fallback: create a simple 16x16 red square icon programmatically
    trayImage = nativeImage.createEmpty()
  }

  tray = new Tray(trayImage)
  tray.setToolTip('番茄钟')

  // Build initial menu
  rebuildTrayMenu('0:00', '就绪')

  // Double-click restores window
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
      notifyRenderer('tray:restore-clicked')
    }
  })

  // Single click also shows (Windows behavior)
  tray.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isVisible()) {
        mainWindow.focus()
      } else {
        mainWindow.show()
        mainWindow.focus()
        notifyRenderer('tray:restore-clicked')
      }
    }
  })

  return tray
}

function rebuildTrayMenu(remainingStr, phaseName) {
  if (!tray) return

  const isAlwaysOnTop = mainWindow ? mainWindow.isAlwaysOnTop() : false

  const menu = Menu.buildFromTemplate([
    {
      label: '显示/隐藏窗口',
      click: () => {
        if (mainWindow) {
          if (mainWindow.isVisible()) {
            mainWindow.hide()
          } else {
            mainWindow.show()
            mainWindow.focus()
            notifyRenderer('tray:restore-clicked')
          }
        }
      },
    },
    { type: 'separator' },
    {
      label: `剩余：${remainingStr}`,
      enabled: false,
      id: 'tray-remaining',
    },
    {
      label: `状态：${phaseName}`,
      enabled: false,
      id: 'tray-phase',
    },
    { type: 'separator' },
    {
      label: '窗口置顶',
      type: 'checkbox',
      checked: isAlwaysOnTop,
      click: (menuItem) => {
        if (mainWindow) {
          mainWindow.setAlwaysOnTop(menuItem.checked)
          notifyRenderer('tray:always-on-top-changed', { isAlwaysOnTop: menuItem.checked })
        }
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true
        app.quit()
      },
    },
  ])

  tray.setContextMenu(menu)
}

function updateTrayTimer(remainingSec, phaseName) {
  if (!tray) return

  // Throttle: only rebuild if values actually changed
  if (remainingSec === lastRemainingSec && phaseName === lastPhaseName) return
  lastRemainingSec = remainingSec
  lastPhaseName = phaseName

  const mins = Math.floor(remainingSec / 60)
  const secs = remainingSec % 60
  const timeStr = `${mins}:${String(secs).padStart(2, '0')}`

  rebuildTrayMenu(timeStr, phaseName)

  // Update tooltip
  tray.setToolTip(`番茄钟 — ${phaseName}: ${timeStr}`)
}

function destroyTray() {
  if (tray) {
    tray.destroy()
    tray = null
  }
}

function notifyRenderer(channel, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data)
  }
}

module.exports = { initTray, updateTrayTimer, destroyTray }
