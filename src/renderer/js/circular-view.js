// SVG Ring Renderer — updates the circular progress indicator
const CIRCUMFERENCE = 2 * Math.PI * 90 // ~565.49

function updateRing(progress, phase) {
  const ring = document.getElementById('ring-progress')
  if (!ring) return

  // Update dash offset
  const offset = CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)))
  ring.style.strokeDashoffset = offset

  // Update phase-based color
  ring.classList.remove('phase-working', 'phase-short-break', 'phase-long-break')
  switch (phase) {
    case 'WORKING':
      ring.classList.add('phase-working')
      break
    case 'SHORT_BREAK':
      ring.classList.add('phase-short-break')
      break
    case 'LONG_BREAK':
      ring.classList.add('phase-long-break')
      break
  }
}

function resetRing() {
  const ring = document.getElementById('ring-progress')
  if (!ring) return
  ring.style.strokeDashoffset = '0'
  ring.style.transition = 'none'
  // Force reflow so transition removal takes effect
  ring.getBoundingClientRect()
  ring.style.transition = ''
}
