import { beforeEach, expect, it } from "vitest"

import { rememberPage, restoreLastPage } from "@/lib/last-page"

const open = (path: string) => {
  history.replaceState(null, "", path)
  restoreLastPage(["chess", "balancly"])
  return location.pathname
}

beforeEach(() => localStorage.clear())

it("opens the home page on the first visit", () => {
  expect(open("/")).toBe("/")
})

it.each(["/balancly", "/chess/repertoire/1/chapter/2"])("continues at %s", (page) => {
  rememberPage(page)
  expect(open("/")).toBe(page)
})

it.each(["/", "/removed-app", "//example.com"])("opens the home page when the last page was %s", (page) => {
  rememberPage(page)
  expect(open("/")).toBe("/")
})

it("keeps deep links", () => {
  rememberPage("/balancly")
  expect(open("/chess")).toBe("/chess")
})
