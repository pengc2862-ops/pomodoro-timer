// UI Controller — DOM updates, button states, event wiring
let uiElements = {}

function initUI() {
  // Cache all element references
  uiElements = {
    display: document.getElementById('timer-display'),
    phase: document.getElementById('timer-phase'),
    taskInput: document.getElementById('task-input'),
    roundsCount: document.getElementById('rounds-count'),
    btnStart: document.getElementById('btn-start'),
    btnPause: document.getElementById('btn-pause'),
    btnReset: document.getElementById('btn-reset'),
    btnAlwaysOnTop: document.getElementById('btn-always-on-top'),
    btnTray: document.getElementById('btn-tray'),
    btnSettingsToggle: document.getElementById('btn-settings-toggle'),
    settingsPanel: document.getElementById('settings-panel'),
    ring: document.getElementById('ring-progress'),
  }
}

function updateDisplay(timeStr, phaseName, progress) {
  if (uiElements.display) uiElements.display.textContent = timeStr
  if (uiElements.phase) uiElements.phase.textContent = phaseName
  updateRing(progress || 0, phaseNameToKey(phaseName))
}

function setButtonStates(phase) {
  const { btnStart, btnPause, btnReset } = uiElements
  if (!btnStart || !btnPause || !btnReset) return

  switch (phase) {
    case 'IDLE':
      btnStart.textContent = '开始'
      btnStart.disabled = false
      btnPause.disabled = true
      btnReset.disabled = true
      break
    case 'WORKING':
    case 'SHORT_BREAK':
    case 'LONG_BREAK':
      btnStart.textContent = '跳过'
      btnStart.disabled = false
      btnPause.textContent = '暂停'
      btnPause.disabled = false
      btnReset.disabled = false
      break
    case 'PAUSED':
      btnStart.textContent = '继续'
      btnStart.disabled = false
      btnPause.disabled = true
      btnReset.disabled = false
      break
  }
}

function updateRoundsCount(count) {
  if (uiElements.roundsCount) {
    uiElements.roundsCount.textContent = count
  }
}

function updateTaskDisplay(taskName) {
  if (uiElements.taskInput) {
    uiElements.taskInput.value = taskName || ''
  }
}

function toggleSettings() {
  if (!uiElements.settingsPanel) return
  const hidden = uiElements.settingsPanel.hidden
  uiElements.settingsPanel.hidden = !hidden
  if (!hidden) {
    // Read form values and save when opening/closing
    const settings = readSettingsFromForm()
    persistSettingsFromForm(settings)
  }
}

async function persistSettingsFromForm(settings) {
  for (const [key, value] of Object.entries(settings)) {
    await saveSetting(key, value)
  }
}

function setAlwaysOnTopUI(isActive) {
  if (uiElements.btnAlwaysOnTop) {
    uiElements.btnAlwaysOnTop.classList.toggle('active', isActive)
  }
}

function wireButtons(callbacks) {
  const { btnStart, btnPause, btnReset, btnAlwaysOnTop, btnTray, btnSettingsToggle } = uiElements
  const { onStart, onPause, onReset, onAlwaysOnTop, onMinimizeToTray, onSettingsToggle } = callbacks

  if (btnStart) btnStart.addEventListener('click', () => onStart && onStart())
  if (btnPause) btnPause.addEventListener('click', () => onPause && onPause())
  if (btnReset) btnReset.addEventListener('click', () => onReset && onReset())
  if (btnAlwaysOnTop) btnAlwaysOnTop.addEventListener('click', () => onAlwaysOnTop && onAlwaysOnTop())
  if (btnTray) btnTray.addEventListener('click', () => onMinimizeToTray && onMinimizeToTray())
  if (btnSettingsToggle) btnSettingsToggle.addEventListener('click', () => onSettingsToggle && onSettingsToggle())
}

function phaseNameToKey(name) {
  switch (name) {
    case '专注': return 'WORKING'
    case '短休息': return 'SHORT_BREAK'
    case '长休息': return 'LONG_BREAK'
    default: return 'IDLE'
  }
}

// Initialize settings form change handlers
function initSettingsFormHandlers() {
  const ids = ['setting-work', 'setting-short-break', 'setting-long-break', 'setting-rounds', 'setting-sound', 'setting-notifications']
  for (const id of ids) {
    const el = document.getElementById(id)
    if (!el) continue
    el.addEventListener('change', () => {
      const settings = readSettingsFromForm()
      persistSettingsFromForm(settings)
    })
  }
}
