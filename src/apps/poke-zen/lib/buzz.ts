/** Vibration, because nobody looks at the dimmed screen when the time is up. */
export function buzz() {
  navigator.vibrate?.([120, 60, 120])
}
