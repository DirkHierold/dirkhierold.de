import { useCallback, useEffect, useRef, useState } from "react"

import { Sound, type Voice } from "@/game/sound"
import { storageKey } from "@/lib/storage"

/** The one music of all games (first used in Dash). */
const MUSIC = "/game-assets/audios/anomaly.mp3"
const MUSIC_VOLUME = 0.04
/** Shared by all games: switched off in one game, the sound stays off in every other. */
const SOUND_KEY = storageKey("games", "sound")

export type SoundSetting = { on: boolean; toggle: () => void }

/** The games' sound switch, remembered across games and visits; off on the first visit. */
export function useSoundSetting(onChange?: (on: boolean) => void): SoundSetting {
  const [on, setOn] = useState(() => localStorage.getItem(SOUND_KEY) === "on")
  const onRef = useRef(on)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const toggle = useCallback(() => {
    const next = !onRef.current
    onRef.current = next
    localStorage.setItem(SOUND_KEY, next ? "on" : "off")
    setOn(next)
    onChangeRef.current?.(next)
  }, [])

  return { on, toggle }
}

export type GameMusic = SoundSetting & {
  /** (Re)starts the music from the beginning if the sound is on. Call from a tap or key handler. */
  play: () => void
}

/** The shared background music of the games, switched by the shared sound setting. */
export function useGameMusic(): GameMusic {
  const soundRef = useRef<Sound | null>(null)
  const voiceRef = useRef<Voice | null>(null)
  const onRef = useRef(false)

  const play = useCallback(() => {
    voiceRef.current?.stop()
    voiceRef.current = null
    if (!onRef.current) return
    soundRef.current ??= new Sound()
    soundRef.current.unlock()
    voiceRef.current = soundRef.current.play(MUSIC, { volume: MUSIC_VOLUME, loop: true })
  }, [])

  const setting = useSoundSetting((on) => {
    onRef.current = on
    play()
  })
  onRef.current = setting.on

  useEffect(
    () => () => {
      soundRef.current?.dispose()
      soundRef.current = null
      voiceRef.current = null
    },
    []
  )

  return { ...setting, play }
}
