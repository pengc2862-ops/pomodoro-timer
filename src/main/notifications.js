// Desktop notification dispatch (main process)
const { Notification } = require('electron')
const path = require('path')

function showNotification(title, body) {
  if (!Notification.isSupported()) return

  try {
    const notification = new Notification({
      title: title || '番茄钟',
      body: body || '',
      icon: path.join(__dirname, '..', 'renderer', 'assets', 'icon.png'),
      silent: true, // Sound is handled by the renderer
    })

    notification.on('click', () => {
      const { getMainWindow } = require('./window')
      const win = getMainWindow()
      if (win) {
        if (win.isMinimized()) win.restore()
        win.show()
        win.focus()
      }
    })

    notification.show()
  } catch (e) {
    console.warn('Failed to show notification:', e)
  }
}

module.exports = { showNotification }
