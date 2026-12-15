/** UI language of the whole site: German for a German browser, English for everything else. */
export type Language = "de" | "en"

export function detectLanguage(
  languages: readonly string[] | undefined = typeof navigator === "undefined" ? undefined : navigator.languages
): Language {
  const first = languages?.[0]?.toLowerCase() ?? ""
  return first === "de" || first.startsWith("de-") ? "de" : "en"
}

export const language: Language = detectLanguage()
export const locale = language === "de" ? "de-DE" : "en-US"

type Vars = Record<string, string | number>

/**
 * Builds the translate function of one app from its German and English messages; the only way UI text is translated.
 * Both languages must have the same keys; `{name}` placeholders are filled from `vars`.
 * The messages stay readable as `t.messages` (checked for every app in i18n.test.ts).
 */
export function createTranslator<Key extends string>(
  messages: { de: Record<Key, string>; en: Record<NoInfer<Key>, string> },
  lang: Language = language
) {
  const translate = (key: Key, vars: Vars = {}) =>
    messages[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ""))
  return Object.assign(translate, { messages })
}
