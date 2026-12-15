import { createTranslator } from "@/lib/i18n"

/** Texts of the site pages and the shared components (header, theme toggle, game overlay). */
export const t = createTranslator({
  de: {
    siteDescription: "Spiele und Lern-Apps von Dirk Hierold.",
    email: "E-Mail",
    loading: "Lädt",
    toHome: "Zur Übersicht",
    back: "Zurück",
    theme: "Darstellung",
    themeLight: "Hell",
    themeDark: "Dunkel",
    hintPhone: "Handy",
    hintTilt: "Gerät neigen",
    hintDesktop: "Desktop",
    hintKeys: "WASD / Pfeiltasten",
    heroTitle: "Hi, ich bin Dirk.",
    heroText:
      "Spieleentwickler und KI-Enthusiast. Vater von zwei Söhnen, mit Leidenschaft fürs Dazulernen. Jeder Commit landet auf GitHub, zum Forken und Weiterbauen.",
    appsTitle: "Apps & Spiele",
    notFound: "Diese Seite gibt es nicht.",
  },
  en: {
    siteDescription: "Games and learning apps by Dirk Hierold.",
    email: "Email",
    loading: "Loading",
    toHome: "To the overview",
    back: "Back",
    theme: "Appearance",
    themeLight: "Light",
    themeDark: "Dark",
    hintPhone: "Phone",
    hintTilt: "Tilt the device",
    hintDesktop: "Desktop",
    hintKeys: "WASD / arrow keys",
    heroTitle: "Hi, I'm Dirk.",
    heroText:
      "Game developer and AI enthusiast. Father of two sons, passionate about continuous learning and personal growth. Every commit lands on GitHub for you to fork & remix.",
    appsTitle: "Apps & Games",
    notFound: "This page does not exist.",
  },
})
