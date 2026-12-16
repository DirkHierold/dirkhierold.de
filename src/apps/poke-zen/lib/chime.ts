/** Vibration and a short tone, because nobody looks at the dimmed screen when the time is up. */
export function chime() {
  navigator.vibrate?.([120, 60, 120])
  try {
    const context = new AudioContext()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    oscillator.type = "sine"
    oscillator.frequency.setValueAtTime(880, now)
    oscillator.frequency.exponentialRampToValueAtTime(1320, now + 0.18)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.onended = () => void context.close()
    oscillator.start()
    oscillator.stop(now + 0.4)
  } catch {
    // Audio is unavailable: the green screen is enough.
  }
}
