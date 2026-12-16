import { storageKey } from "@/lib/storage"

/** ECO is a running catch with the screen dimmed (zen mode). */
export type SessionState = "IDLE" | "RUNNING" | "ECO" | "SUCCESS" | "FAILED" | "COMPLETE" | "VIEW"

/** Dev server only: 10 second catches and a prefilled Pokédex; add ?notest to the address to disable. */
const TEST_MODE = import.meta.env.MODE === "development" && !new URLSearchParams(location.search).has("notest")
const TEST_CAUGHT = [1, 2, 4, 7, 10, 25, 39, 52, 54, 133]

export const SESSION_SECONDS = TEST_MODE ? 10 : 25 * 60

const KEYS = {
  state: storageKey("poke-zen", "state"),
  reward: storageKey("poke-zen", "reward"),
  caught: storageKey("poke-zen", "caught"),
  latest: storageKey("poke-zen", "latest"),
} as const

function getId(key: string): number | null {
  return Number(localStorage.getItem(key)) || null
}

export function getCaught(): number[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEYS.caught) ?? "[]")
    return Array.isArray(list) ? list.filter((id) => typeof id === "number") : []
  } catch {
    return []
  }
}

export function addCaught(id: number) {
  localStorage.setItem(KEYS.caught, JSON.stringify([...new Set([...getCaught(), id])]))
  localStorage.setItem(KEYS.latest, String(id))
}

export const getLatest = () => getId(KEYS.latest)

export function clearCaught() {
  localStorage.removeItem(KEYS.caught)
  localStorage.removeItem(KEYS.latest)
}

export const getState = () => localStorage.getItem(KEYS.state)
export const setState = (state: SessionState) => localStorage.setItem(KEYS.state, state)

export const getReward = () => getId(KEYS.reward)

export function setReward(id: number | null) {
  if (id === null) localStorage.removeItem(KEYS.reward)
  else localStorage.setItem(KEYS.reward, String(id))
}

if (TEST_MODE && getCaught().length === 0) TEST_CAUGHT.forEach(addCaught)
