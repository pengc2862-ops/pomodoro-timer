// Web Audio API alarm — generates a pleasant chime, no external files needed
let audioCtx = null
let playingNodes = []

function initSound() {
  // AudioContext is created lazily on first use (browser autoplay policy)
}

function playAlarm() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    }

    // Resume if suspended (autoplay policy)
    if (audioCtx.state === 'suspended') {
      audioCtx.resume()
    }

    const now = audioCtx.currentTime

    // Play a pleasant 3-note ascending chime
    const notes = [
      { freq: 523.25, start: 0, duration: 0.2 },    // C5
      { freq: 659.25, start: 0.15, duration: 0.2 },  // E5
      { freq: 783.99, start: 0.3, duration: 0.4 },   // G5
    ]

    for (const note of notes) {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(note.freq, now + note.start)

      gain.gain.setValueAtTime(0, now + note.start)
      gain.gain.linearRampToValueAtTime(0.3, now + note.start + 0.02)
      gain.gain.linearRampToValueAtTime(0, now + note.start + note.duration)

      osc.connect(gain)
      gain.connect(audioCtx.destination)

      osc.start(now + note.start)
      osc.stop(now + note.start + note.duration)

      playingNodes.push(osc, gain)
    }

    // Clean up after playback
    const maxEnd = now + 0.8
    setTimeout(() => {
      playingNodes = []
    }, 1000)

  } catch (e) {
    console.warn('Alarm play failed:', e)
  }
}

function stopAlarm() {
  try {
    for (const node of playingNodes) {
      try { node.stop() } catch (e) { /* already stopped */ }
    }
    playingNodes = []
  } catch (e) {
    // Ignore
  }
}
