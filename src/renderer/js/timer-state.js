// Timer State Machine — pure functions, no DOM or side effects
// States: IDLE, WORKING, SHORT_BREAK, LONG_BREAK, PAUSED

const PHASE = { IDLE: 'IDLE', WORKING: 'WORKING', SHORT_BREAK: 'SHORT_BREAK', LONG_BREAK: 'LONG_BREAK', PAUSED: 'PAUSED' }

function createTimerState(settings) {
  return {
    phase: PHASE.IDLE,
    previousPhase: PHASE.IDLE,
    round: 1,
    completedRounds: 0,
    settings: { ...settings },
  }
}

function getDuration(state) {
  switch (state.phase) {
    case PHASE.WORKING: return state.settings.workDuration
    case PHASE.SHORT_BREAK: return state.settings.shortBreakDuration
    case PHASE.LONG_BREAK: return state.settings.longBreakDuration
    default: return state.settings.workDuration
  }
}

function getPhaseName(phase) {
  switch (phase) {
    case PHASE.IDLE: return '就绪'
    case PHASE.WORKING: return '专注'
    case PHASE.SHORT_BREAK: return '短休息'
    case PHASE.LONG_BREAK: return '长休息'
    case PHASE.PAUSED: return '已暂停'
    default: return ''
  }
}

function transition(state, event) {
  const newState = { ...state }

  switch (event) {
    case 'start': {
      if (state.phase === PHASE.IDLE) {
        newState.phase = PHASE.WORKING
        newState.round = state.round
      } else if (state.phase === PHASE.PAUSED) {
        // Resume
        newState.phase = state.previousPhase
        newState.previousPhase = PHASE.IDLE
      }
      break
    }

    case 'pause': {
      if (state.phase === PHASE.WORKING || state.phase === PHASE.SHORT_BREAK || state.phase === PHASE.LONG_BREAK) {
        newState.previousPhase = state.phase
        newState.phase = PHASE.PAUSED
      }
      break
    }

    case 'complete': {
      if (state.phase === PHASE.WORKING) {
        newState.completedRounds = state.completedRounds + 1
        const isLongBreak = state.round > 0 && state.round % state.settings.roundsBeforeLongBreak === 0
        newState.phase = isLongBreak ? PHASE.LONG_BREAK : PHASE.SHORT_BREAK
      } else if (state.phase === PHASE.SHORT_BREAK || state.phase === PHASE.LONG_BREAK) {
        newState.phase = PHASE.IDLE
        newState.round = state.round + 1
      }
      break
    }

    case 'reset': {
      newState.phase = PHASE.IDLE
      newState.previousPhase = PHASE.IDLE
      break
    }

    case 'skip': {
      // Skip current phase (go to next logical state)
      return transition(state, 'complete')
    }
  }

  return newState
}

function updateSettings(state, newSettings) {
  return {
    ...state,
    settings: { ...state.settings, ...newSettings },
  }
}
