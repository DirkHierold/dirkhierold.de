import { existsSync, readdirSync } from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import type { Plugin } from "vite"
import mkcert from "vite-plugin-mkcert"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vitest/config"

const SRC = resolve(import.meta.dirname, "src")

/** Every folder in src/apps/ with an index.tsx is an app served at /<slug> (see src/apps/index.ts). */
function appSlugs(): string[] {
  const appsDir = resolve(SRC, "apps")
  return readdirSync(appsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(resolve(appsDir, entry.name, "index.tsx")))
    .map((entry) => entry.name)
}

/**
 * GitHub Pages only serves files that exist. Emit a copy of index.html for every app
 * so deep links like /marbly answer with 200, plus 404.html so unknown paths still
 * boot the app and show its own 404 page.
 */
function routeShells(): Plugin {
  return {
    name: "route-shells",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      const index = bundle["index.html"]
      if (!index || index.type !== "asset") return
      for (const route of appSlugs()) {
        this.emitFile({ type: "asset", fileName: `${route}/index.html`, source: index.source })
      }
      this.emitFile({ type: "asset", fileName: "404.html", source: index.source })
    },
  }
}

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    tailwindcss(),
    routeShells(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon.png", "dirk-avatar.jpg"],
      manifest: {
        name: "Dirk Hierold",
        short_name: "Dirk Hierold",
        // Static files cannot follow the browser language: they use English, the site's fallback.
        description: "Apps and games by Dirk Hierold",
        lang: "en",
        theme_color: "#ffffff",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Precache the code of all apps (installed in the background after the first visit),
        // but only the root index.html: the route shells are identical copies of it.
        globPatterns: ["index.html", "**/*.{js,css,woff2,ico,png,svg,jpg,webmanifest}"],
        // Game, music and PokeZen assets (sprites, audio, levels) are loaded only when an app needs them.
        globIgnores: ["game-assets/**", "music-assets/**", "poke-zen-assets/**"],
        navigateFallback: "index.html",
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        // Heavy binaries (WebAssembly, game and music assets) are cached the first time an app needs them.
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith(".wasm"),
            handler: "CacheFirst",
            options: { cacheName: "app-binaries", expiration: { maxEntries: 20 } },
          },
          {
            // Audio needs range requests to work from the cache (Safari).
            urlPattern: ({ url }) => /^\/(game|music|poke-zen)-assets\//.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "app-assets",
              expiration: { maxEntries: 500 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
    // HTTPS for the dev server only: the gyroscope (Marbly) needs a secure context on the iPhone.
    // Not in tests, so CI never has to download mkcert (GitHub API rate limit).
    command === "serve" && !process.env.VITEST && mkcert(),
  ],
  resolve: {
    alias: {
      "@": SRC,
    },
  },
  server: {
    host: true,
  },
  build: {
    // Apps are lazy-loaded per route, so large app chunks (Marbly with Three.js) are expected.
    chunkSizeWarningLimit: 1000,
  },
  test: {
    // One test runner for the whole repo: *.test.{js,ts,tsx} next to the code they test.
    include: ["src/**/*.test.{js,ts,tsx}"],
    environment: "happy-dom",
    setupFiles: ["src/test/setup.ts"],
  },
}))
