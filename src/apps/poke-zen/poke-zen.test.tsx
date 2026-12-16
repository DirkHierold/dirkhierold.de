import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import PokeZenApp from "@/apps/poke-zen"
import { t } from "@/apps/poke-zen/lib/i18n"
import { DEX_IDS, isEligible, pickReward } from "@/apps/poke-zen/lib/pokemon"
import { addCaught, getCaught } from "@/apps/poke-zen/lib/storage"
import { ThemeProvider } from "@/components/theme-provider"

const open = () =>
  render(
    <ThemeProvider storageKey="theme">
      <MemoryRouter>
        <PokeZenApp />
      </MemoryRouter>
    </ThemeProvider>
  )
const click = (name: string) => fireEvent.click(screen.getAllByRole("button", { name }).at(-1)!)
const wait = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000))

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it("names all 151 Pokémon in both languages", () => {
  for (const { names } of Object.values(t.messages)) expect(new Set(names.split(",")).size).toBe(151)
})

it("only offers evolutions whose previous stage is caught", () => {
  expect(isEligible(2, [])).toBe(false)
  expect(isEligible(2, [1])).toBe(true)
  expect(pickReward(DEX_IDS.filter((id) => id !== 151))).toBe(151)
  expect(pickReward(DEX_IDS)).toBeUndefined()
})

it("catches a Pokémon after 25 minutes, also across zen mode", () => {
  open()
  click(t("catch"))
  wait(10 * 60)
  click(t("zen"))
  wait(15 * 60 - 1)
  expect(getCaught()).toEqual([])
  wait(1)
  expect(screen.getByText(t("caught"))).toBeInTheDocument()
  expect(getCaught()).toHaveLength(1)
})

it("asks before the Pokémon flees", () => {
  open()
  click(t("catch"))
  click(t("back"))
  click(t("stay"))
  expect(screen.queryByText(t("fled"))).toBeNull()
  click(t("back"))
  click(t("flee"))
  expect(screen.getByText(t("fled"))).toBeInTheDocument()
})

it("fails when the app is closed during a catch, until it is dismissed", () => {
  open()
  click(t("catch"))
  cleanup()
  open()
  expect(screen.getByText(t("fled"))).toBeInTheDocument()
  click(t("back"))
  cleanup()
  open()
  expect(screen.queryByText(t("fled"))).toBeNull()
})

it("fails when the page was asleep", () => {
  open()
  click(t("catch"))
  vi.setSystemTime(Date.now() + 60_000)
  wait(1)
  expect(screen.getByText(t("fled"))).toBeInTheDocument()
})

it("offers a fresh start when the Pokédex is complete", () => {
  DEX_IDS.forEach(addCaught)
  open()
  click(t("catch"))
  click(t("reset"))
  expect(getCaught()).toEqual([])
})
