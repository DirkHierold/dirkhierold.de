import { createTranslator } from "@/lib/i18n"

/** Texts of the site pages and the shared components (header, theme toggle, game overlay). */
export const t = createTranslator({
  de: {
    siteDescription: "Spiele und Lern-Apps von Dirk Hierold.",
    email: "E-Mail",
    loading: "Lädt",
    toHome: "Zur Übersicht",
    back: "Zurück",
    sound: "Ton",
    themeToLight: "Zur hellen Darstellung wechseln",
    themeToDark: "Zur dunklen Darstellung wechseln",
    notFound: "Diese Seite gibt es nicht.",
  },
  en: {
    siteDescription: "Games and learning apps by Dirk Hierold.",
    email: "Email",
    loading: "Loading",
    toHome: "To the overview",
    back: "Back",
    sound: "Sound",
    themeToLight: "Switch to the light theme",
    themeToDark: "Switch to the dark theme",
    notFound: "This page does not exist.",
  },
})
