import { describe, expect, it } from "vitest"

import { createTranslator, detectLanguage } from "@/lib/i18n"

type Messages = Record<"de" | "en", Record<string, string>>

const translators = import.meta.glob<{ t: { messages: Messages } }>(
  ["../apps/*/lib/i18n.ts", "../phaser/i18n.ts", "./messages.ts"],
  { eager: true }
)
const sources = import.meta.glob<string>(
  ["../**/*.{ts,tsx,js}", "!../**/i18n.ts", "!./messages.ts", "!../**/*.test.*", "!../**/test/**"],
  { eager: true, query: "?raw", import: "default" }
)

const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(([name]) => name).sort()

describe.each(Object.entries(translators))("%s", (_file, { t }) => {
  const { de, en } = t.messages

  it("has the same, non-empty messages in German and English", () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort())
    for (const text of [...Object.values(de), ...Object.values(en)]) expect(text.trim()).not.toBe("")
  })

  it("uses the same placeholders in both languages", () => {
    for (const [key, text] of Object.entries(de)) expect(placeholders(en[key] ?? ""), key).toEqual(placeholders(text))
  })
})

it("finds no German text outside the message files", () => {
  const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, "")
  const offenders = Object.keys(sources).filter((file) => /[äöüÄÖÜß]/.test(withoutComments(sources[file] ?? "")))
  expect(offenders).toEqual([])
})

it("uses German for German browsers and English for all others", () => {
  expect(detectLanguage(["de-AT", "en"])).toBe("de")
  expect(detectLanguage(["de"])).toBe("de")
  expect(detectLanguage(["en-US", "de"])).toBe("en")
  expect(detectLanguage(["fr"])).toBe("en")
  expect(detectLanguage([])).toBe("en")
})

it("fills placeholders in the chosen language", () => {
  const messages = { de: { hi: "Hallo {name}" }, en: { hi: "Hello {name}" } }
  expect(createTranslator(messages, "de")("hi", { name: "Dirk" })).toBe("Hallo Dirk")
  expect(createTranslator(messages, "en")("hi", { name: "Dirk" })).toBe("Hello Dirk")
})
