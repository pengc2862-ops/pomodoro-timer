// Simple JSON file store — replaces electron-store dependency
const fs = require('fs')
const path = require('path')
const { app } = require('electron')

const DEFAULT_SETTINGS = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  roundsBeforeLongBreak: 4,
  soundEnabled: true,
  notificationsEnabled: true,
  alwaysOnTop: false,
}

let storePath = null
let data = null

function getStorePath() {
  if (storePath) return storePath
  const userDataPath = app.getPath('userData')
  storePath = path.join(userDataPath, 'settings.json')
  return storePath
}

function load() {
  if (data) return
  try {
    const raw = fs.readFileSync(getStorePath(), 'utf-8')
    data = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch (e) {
    data = { ...DEFAULT_SETTINGS }
  }
}

function save() {
  try {
    const dir = path.dirname(getStorePath())
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(getStorePath(), JSON.stringify(data, null, 2), 'utf-8')
  } catch (e) {
    console.warn('Failed to save settings:', e)
  }
}

let initialized = false

function getSettings() {
  if (!initialized) { load(); initialized = true }
  return { ...data }
}

function getSetting(key) {
  if (!initialized) { load(); initialized = true }
  return data[key]
}

function setSetting(key, value) {
  if (!initialized) { load(); initialized = true }
  data[key] = value
  save()
}

module.exports = { getSettings, getSetting, setSetting }
