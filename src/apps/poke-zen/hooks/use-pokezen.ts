import { useCallback, useEffect, useRef, useState } from "react"

import { chime } from "@/apps/poke-zen/lib/chime"
import { pickReward } from "@/apps/poke-zen/lib/pokemon"
import {
  SESSION_SECONDS,
  addCaught,
  clearCaught,
  getCaught,
  getLatest,
  getReward,
  getState,
  setReward,
  setState,
  type SessionState,
} from "@/apps/poke-zen/lib/storage"

/** A longer gap between two ticks means the page was asleep, e.g. the phone was locked. */
const MAX_GAP_MS = 4000

const isRunning = (state: string | null) => state === "RUNNING" || state === "ECO"

/** A catch that was still running when the app was left or closed has failed, until it is dismissed. */
function readSession(): { game: SessionState; pokemon: number | null } {
  const saved = getState()
  const reward = getReward()
  return (isRunning(saved) || saved === "FAILED") && reward
    ? { game: "FAILED", pokemon: reward }
    : { game: "IDLE", pokemon: null }
}

export function usePokeZen() {
  const [{ game, pokemon }, setSession] = useState(readSession)
  const [seconds, setSeconds] = useState(SESSION_SECONDS)
  const [leaving, setLeaving] = useState(false)
  const [caught, setCaught] = useState(getCaught)
  const [latest, setLatest] = useState(getLatest)
  const running = isRunning(game)

  const show = useCallback((next: SessionState, id: number | null) => {
    setSession({ game: next, pokemon: id })
    setLeaving(false)
    setState(next)
  }, [])

  const start = () => {
    const id = pickReward(caught)
    if (id === undefined) return show("COMPLETE", null)
    setReward(id)
    setSeconds(SESSION_SECONDS)
    show("RUNNING", id)
  }

  const fail = useCallback(() => show("FAILED", pokemon), [show, pokemon])

  const close = () => {
    setReward(null)
    show("IDLE", null)
  }

  const reset = () => {
    clearCaught()
    setCaught([])
    setLatest(null)
    close()
  }

  // Countdown; leaving the page in any way lets the Pokémon flee.
  const lastTick = useRef(0)
  useEffect(() => {
    if (!running) return
    lastTick.current = Date.now()
    const timer = setInterval(() => {
      const now = Date.now()
      const gap = now - lastTick.current
      lastTick.current = now
      if (gap > MAX_GAP_MS) fail()
      else setSeconds((left) => left - 1)
    }, 1000)
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") fail()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibilityChange)
    }
  }, [running, fail])

  useEffect(() => {
    if (!running || seconds > 0 || !pokemon) return
    addCaught(pokemon)
    setCaught(getCaught())
    setLatest(pokemon)
    if (game === "ECO") chime()
    show("SUCCESS", pokemon)
  }, [running, seconds, pokemon, game, show])

  // The screen stays on during a catch: a locked phone would end it.
  useEffect(() => {
    if (!running) return
    let lock: WakeLockSentinel | undefined
    let active = true
    navigator.wakeLock
      ?.request("screen")
      .then((sentinel) => {
        if (active) lock = sentinel
        else void sentinel.release()
      })
      .catch(() => undefined) // Not allowed, e.g. in low power mode.
    return () => {
      active = false
      void lock?.release()
    }
  }, [running])

  return {
    game,
    pokemon,
    seconds,
    leaving,
    caught,
    latest,
    start,
    fail,
    close,
    reset,
    view: (id: number) => show("VIEW", id),
    dim: () => show("ECO", pokemon),
    undim: () => show("RUNNING", pokemon),
    requestLeave: () => setLeaving(true),
    cancelLeave: () => setLeaving(false),
  }
}

export type PokeZen = ReturnType<typeof usePokeZen>
