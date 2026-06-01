// App Controller — orchestrator wiring timer, state, UI, sound, and IPC together
let state = null
let timer = null
const IPC_TICK_THROTTLE_MS = 1000
let lastIpcTick = 0

async function init() {
  // Initialize UI
  initUI()

  // Load settings (from main process via IPC, with fallback to defaults)
  const settings = await loadSettings()
  state = createTimerState(settings)

  // Initialize timer engine
  timer = new Timer()

  // Initialize sound
  initSound()

  // Populate settings form
  populateSettingsForm(settings)
  initSettingsFormHandlers()

  // Restore today's round count
  restoreDailyRounds()

  // Wire buttons
  wireButtons({
    onStart: handleStart,
    onPause: handlePause,
    onReset: handleReset,
    onAlwaysOnTop: handleAlwaysOnTop,
    onMinimizeToTray: handleMinimizeToTray,
    onSettingsToggle: toggleSettings,
  })

  // Set up main->renderer listeners
  setupIpcListeners()

  // Check always-on-top state
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.getAlwaysOnTop) {
      const result = await window.pomodoroAPI.getAlwaysOnTop()
      setAlwaysOnTopUI(result ? result.isAlwaysOnTop : false)
    }
  } catch (e) {
    // IPC not available yet — ignore
  }

  // Render initial state
  renderIdle()

  // Request notification permission early
  if (settings.notificationsEnabled) {
    try {
      // Electron main-process notifications don't need web permission, but good to check
    } catch (e) { /* ignore */ }
  }
}

// === Button Handlers ===

function handleStart() {
  switch (state.phase) {
    case 'IDLE': {
      const newSettings = readSettingsFromForm()
      if (JSON.stringify(newSettings) !== JSON.stringify(state.settings)) {
        state = updateSettings(state, newSettings)
      }
      state = transition(state, 'start')
      const duration = getDuration(state)
      timer.start(duration, onTimerTick, onTimerComplete)
      updateUIForState()
      break
    }
    case 'WORKING':
    case 'SHORT_BREAK':
    case 'LONG_BREAK': {
      // Skip current phase
      stopAlarm()
      timer.reset()
      state = transition(state, 'skip')
      autoStartNextPhase()
      break
    }
    case 'PAUSED': {
      state = transition(state, 'start') // resume
      timer.resume()
      updateUIForState()
      break
    }
  }
}

function handlePause() {
  if (state.phase === 'WORKING' || state.phase === 'SHORT_BREAK' || state.phase === 'LONG_BREAK') {
    state = transition(state, 'pause')
    timer.pause()
    updateUIForState()
  }
}

function handleReset() {
  stopAlarm()
  timer.reset()
  state = transition(state, 'reset')
  renderIdle()
}

async function handleAlwaysOnTop() {
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.toggleAlwaysOnTop) {
      const result = await window.pomodoroAPI.toggleAlwaysOnTop()
      setAlwaysOnTopUI(result.isAlwaysOnTop)
    }
  } catch (e) {
    console.warn('Toggle always-on-top failed:', e)
  }
}

function handleMinimizeToTray() {
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.minimizeToTray) {
      window.pomodoroAPI.minimizeToTray()
    }
  } catch (e) {
    console.warn('Minimize to tray failed:', e)
  }
}

// === Timer Callbacks ===

function onTimerTick(data) {
  const timeStr = timer.formatTime(data.remainingSec)
  const phaseName = getPhaseName(state.phase)
  updateDisplay(timeStr, phaseName, data.progress)

  // Throttled IPC tick for tray updates
  const now = Date.now()
  if (now - lastIpcTick >= IPC_TICK_THROTTLE_MS) {
    lastIpcTick = now
    sendTrayUpdate(data)
  }
}

function onTimerComplete() {
  const settings = getSettings()

  // Play sound in renderer (immediate, no IPC latency)
  if (settings.soundEnabled) {
    playAlarm()
  }

  // Send completion to main process for desktop notification
  if (settings.notificationsEnabled) {
    sendTimerComplete()
  }

  // Transition state
  state = transition(state, 'complete')

  // Save completed rounds
  if (state.completedRounds > 0) {
    saveDailyRounds(state.completedRounds)
  }

  // Auto-start break or return to idle
  autoStartNextPhase()
}

function autoStartNextPhase() {
  if (state.phase === 'SHORT_BREAK' || state.phase === 'LONG_BREAK') {
    // Auto-start break countdown
    const duration = getDuration(state)
    timer.start(duration, onTimerTick, onTimerComplete)
    updateUIForState()
  } else {
    // Back to IDLE — wait for user
    renderIdle()
  }
}

// === IPC Helpers ===

function sendTrayUpdate(data) {
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.sendTimerTick) {
      window.pomodoroAPI.sendTimerTick({
        remainingSec: data.remainingSec,
        totalSec: data.totalSec,
        phase: state.phase,
        round: state.round,
        phaseName: getPhaseName(state.phase),
      })
    }
  } catch (e) { /* ignore */ }
}

function sendTimerComplete() {
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.sendTimerComplete) {
      window.pomodoroAPI.sendTimerComplete({
        phase: state.phase,
        round: state.round,
        completedRounds: state.completedRounds,
      })
    }
  } catch (e) { /* ignore */ }
}

// === IPC Listeners (main -> renderer) ===

function setupIpcListeners() {
  try {
    if (window.pomodoroAPI && window.pomodoroAPI.onTrayRestore) {
      window.pomodoroAPI.onTrayRestore(() => {
        // Window restored from tray — refresh UI
        if (timer.running) {
          const remaining = Math.max(0, timer.targetEnd ? timer.targetEnd - Date.now() : 0)
          const progress = timer.totalMs > 0 ? 1 - remaining / timer.totalMs : 0
          const remainingSec = Math.ceil(remaining / 1000)
          const timeStr = timer.formatTime(remainingSec)
          const phaseName = getPhaseName(state.phase)
          updateDisplay(timeStr, phaseName, progress)
        }
      })
    }

    if (window.pomodoroAPI && window.pomodoroAPI.onAlwaysOnTopChanged) {
      window.pomodoroAPI.onAlwaysOnTopChanged((isActive) => {
        setAlwaysOnTopUI(isActive.isAlwaysOnTop !== undefined ? isActive.isAlwaysOnTop : isActive)
      })
    }
  } catch (e) { /* ignore */ }
}

// === UI State Updates ===

function updateUIForState() {
  const duration = getDuration(state)
  const timeStr = timer.formatTime(duration * 60)
  const phaseName = getPhaseName(state.phase)
  updateDisplay(timeStr, phaseName, 0)
  setButtonStates(state.phase)
  updateRoundsCount(state.completedRounds)
}

function renderIdle() {
  const duration = getDuration(state)
  const timeStr = timer.formatTime(duration * 60)
  const phaseName = getPhaseName('IDLE')
  updateDisplay(timeStr, phaseName, 0)
  setButtonStates('IDLE')
  updateRoundsCount(state.completedRounds)
  resetRing()
}

// === Daily Rounds Persistence (localStorage) ===

function restoreDailyRounds() {
  try {
    const today = new Date().toISOString().split('T')[0]
    const storedDate = localStorage.getItem('pomodoro-rounds-date')
    if (storedDate !== today) {
      localStorage.setItem('pomodoro-rounds-date', today)
      localStorage.setItem('pomodoro-rounds-count', '0')
      state.completedRounds = 0
    } else {
      state.completedRounds = parseInt(localStorage.getItem('pomodoro-rounds-count') || '0')
    }
    updateRoundsCount(state.completedRounds)
  } catch (e) {
    state.completedRounds = 0
  }
}

function saveDailyRounds(count) {
  try {
    localStorage.setItem('pomodoro-rounds-count', String(count))
    updateRoundsCount(count)
  } catch (e) { /* ignore */ }
}

// === Boot ===
document.addEventListener('DOMContentLoaded', init)
