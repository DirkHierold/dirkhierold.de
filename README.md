# Dirk Hierold

My website and all my apps and games in one repo: a single Vite + React app, installable as one PWA and deployed to GitHub Pages.

## Apps

| App | Path |
|---|---|
| Marbly | `/marbly` |
| Balancly | `/balancly` |
| Mathly | `/mathly` |
| Chess Opening Trainer | `/chess` |
| Games (Prototype, Rescue, Evade, Dash, Left or Right) | `/games` |

Every folder in `src/apps/` is an app served at `/<folder>`. See `CLAUDE.MD` for the conventions.

## Commands

| Command | Action |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server (HTTPS via mkcert, reachable in the local network) |
| `npm test` | Run the unit tests (`src/**/*.test.js`) |
| `npm run build` | Typecheck and build to `./dist/` |
| `npm run preview` | Preview the build locally |

## Deployment

Every push to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## License

This repository uses dual licensing:

- **Documentation & content**: Licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/)
- **Code & code snippets**: Licensed under the [MIT License](LICENSE)

See the [LICENSE](LICENSE) file for full details.
