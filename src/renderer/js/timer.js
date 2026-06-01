// Drift-Corrected Countdown Timer
// Uses Date.now() as the source of truth — immune to setInterval drift

class Timer {
  constructor() {
    this.targetEnd = null
    this.totalMs = 0
    this.remainingMs = 0
    this.running = false
    this._rafId = null
    this._tickInterval = null
    this._onTick = null
    this._onComplete = null
  }

  start(durationMinutes, onTick, onComplete) {
    this.totalMs = durationMinutes * 60 * 1000
    this.targetEnd = Date.now() + this.totalMs
    this.remainingMs = this.totalMs
    this._onTick = onTick
    this._onComplete = onComplete
    this.running = true
    this._startLoops()
  }

  pause() {
    if (!this.running) return
    this.remainingMs = Math.max(0, this.targetEnd - Date.now())
    this._stopLoops()
    this.running = false
    return this.remainingMs
  }

  resume() {
    if (this.running) return
    this.targetEnd = Date.now() + this.remainingMs
    this.totalMs = this.remainingMs
    this.running = true
    this._startLoops()
  }

  reset() {
    this._stopLoops()
    this.targetEnd = null
    this.totalMs = 0
    this.remainingMs = 0
    this.running = false
    this._onTick = null
    this._onComplete = null
  }

  _startLoops() {
    // High-frequency loop for smooth SVG animation
    this._rafLoop()

    // 1-second interval for tray IPC updates
    this._tickInterval = setInterval(() => {
      if (!this.running || !this._onTick) return
      const remaining = Math.max(0, this.targetEnd - Date.now())
      const total = this.totalMs
      const progress = total > 0 ? 1 - remaining / total : 0
      const remainingSec = Math.ceil(remaining / 1000)
      this._onTick({ remainingSec, totalSec: Math.ceil(total / 1000), progress })
    }, 1000)
  }

  _rafLoop() {
    if (!this.running) return
    const remaining = Math.max(0, this.targetEnd - Date.now())
    const total = this.totalMs
    const progress = total > 0 ? 1 - remaining / total : 1

    // Fire onTick for smooth rendering
    if (this._onTick) {
      const remainingSec = Math.ceil(remaining / 1000)
      this._onTick({ remainingSec, totalSec: Math.ceil(total / 1000), progress })
    }

    if (remaining <= 0) {
      this._stopLoops()
      this.running = false
      if (this._onComplete) this._onComplete()
      return
    }

    this._rafId = requestAnimationFrame(() => this._rafLoop())
  }

  _stopLoops() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId)
      this._rafId = null
    }
    if (this._tickInterval) {
      clearInterval(this._tickInterval)
      this._tickInterval = null
    }
  }

  formatTime(totalSec) {
    const m = Math.floor(totalSec / 60)
    const s = totalSec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
}
