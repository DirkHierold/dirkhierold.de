import { createTranslator } from "@/lib/i18n"

/** Texts of the site pages and the shared components (header, theme toggle, game overlay). */
export const t = createTranslator({
  de: {
    siteDescription: "Spiele und Lern-Apps von Dirk Hierold.",
    email: "E-Mail",
    loading: "Lädt",
    toHome: "Zur Übersicht",
    back: "Zurück",
    music: "Musik",
    theme: "Darstellung",
    themeLight: "Hell",
    themeDark: "Dunkel",
    hintPhone: "Handy",
    hintTilt: "Gerät neigen",
    hintDesktop: "Desktop",
    hintKeys: "WASD / Pfeiltasten",
    notFound: "Diese Seite gibt es nicht.",
  },
  en: {
    siteDescription: "Games and learning apps by Dirk Hierold.",
    email: "Email",
    loading: "Loading",
    toHome: "To the overview",
    back: "Back",
    music: "Music",
    theme: "Appearance",
    themeLight: "Light",
    themeDark: "Dark",
    hintPhone: "Phone",
    hintTilt: "Tilt the device",
    hintDesktop: "Desktop",
    hintKeys: "WASD / arrow keys",
    notFound: "This page does not exist.",
  },
})
