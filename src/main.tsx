import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router/dom"

import "./styles.css"
import { ThemeProvider } from "@/components/theme-provider"
import { language } from "@/lib/i18n"
import { t } from "@/lib/messages"
import { storageKey } from "@/lib/storage"
import { router } from "@/router"

// The whole site speaks the browser language (German or English); apps restore these values on unmount.
document.documentElement.lang = language
document.querySelector('meta[name="description"]')?.setAttribute("content", t("siteDescription"))

const root = document.getElementById("root")
if (!root) throw new Error("Root element #root not found")

createRoot(root).render(
  <StrictMode>
    <ThemeProvider storageKey={storageKey("site", "theme")}>
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>
)
