// Settings Panel — read/write durations and preferences via IPC
let cachedSettings = null

const DEFAULT_SETTINGS = {
  workDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  roundsBeforeLongBreak: 4,
  soundEnabled: true,
  notificationsEnabled: true,
}

async function loadSettings() {
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.getSettings) {
      cachedSettings = await window.pomodoroAPI.getSettings()
      if (!cachedSettings || Object.keys(cachedSettings).length === 0) {
        cachedSettings = { ...DEFAULT_SETTINGS }
      }
    } else {
      cachedSettings = { ...DEFAULT_SETTINGS }
    }
  } catch (e) {
    cachedSettings = { ...DEFAULT_SETTINGS }
  }
  return cachedSettings
}

function getSettings() {
  return cachedSettings || DEFAULT_SETTINGS
}

async function saveSetting(key, value) {
  if (cachedSettings) {
    cachedSettings[key] = value
  }
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.setSetting) {
      await window.pomodoroAPI.setSetting(key, value)
    }
  } catch (e) {
    console.warn('Failed to save setting:', key, e)
  }
}

function populateSettingsForm(settings) {
  const s = settings || getSettings()
  setInputValue('setting-work', s.workDuration)
  setInputValue('setting-short-break', s.shortBreakDuration)
  setInputValue('setting-long-break', s.longBreakDuration)
  setInputValue('setting-rounds', s.roundsBeforeLongBreak)
  setInputValue('setting-sound', s.soundEnabled)
  setInputValue('setting-notifications', s.notificationsEnabled)
}

function readSettingsFromForm() {
  return {
    workDuration: parseInt(getInputValue('setting-work')) || 25,
    shortBreakDuration: parseInt(getInputValue('setting-short-break')) || 5,
    longBreakDuration: parseInt(getInputValue('setting-long-break')) || 15,
    roundsBeforeLongBreak: parseInt(getInputValue('setting-rounds')) || 4,
    soundEnabled: getInputChecked('setting-sound'),
    notificationsEnabled: getInputChecked('setting-notifications'),
  }
}

// Helpers
function setInputValue(id, value) {
  const el = document.getElementById(id)
  if (!el) return
  if (el.type === 'checkbox') {
    el.checked = value
  } else {
    el.value = value
  }
}

function getInputValue(id) {
  const el = document.getElementById(id)
  if (!el) return null
  return el.value
}

function getInputChecked(id) {
  const el = document.getElementById(id)
  if (!el) return true
  return el.checked
}
