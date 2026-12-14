import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router/dom"

import "./styles.css"
import { ThemeProvider } from "@/components/theme-provider"
import { storageKey } from "@/lib/storage"
import { router } from "@/router"

const root = document.getElementById("root")
if (!root) throw new Error("Root element #root not found")

createRoot(root).render(
  <StrictMode>
    <ThemeProvider storageKey={storageKey("site", "theme")}>
      <RouterProvider router={router} />
    </ThemeProvider>
  </StrictMode>
)
