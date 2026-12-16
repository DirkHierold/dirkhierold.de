# Dirk Hierold

My website and all my apps and games in one repo: a single Vite + React app, installable as one PWA and deployed to GitHub Pages.

## Apps

| App | Path |
|---|---|
| Marbly | `/marbly` |
| Balancly | `/balancly` |
| Mathly | `/mathly` |
| Chess Opening Trainer | `/chess` |
| Prototype | `/prototype` |
| Rescue | `/rescue` |
| Evade | `/evade` |
| Dash | `/dash` |
| Left or Right | `/left-or-right` |
| PokeZen | `/poke-zen` |
| Music | `/music` |

Every folder in `src/apps/` is an app served at `/<folder>`. See `CLAUDE.MD` for the conventions.

## Commands

For macOS (Terminal, zsh).

| Command | Action |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Dev server (HTTPS via mkcert, reachable in the local network) |
| `npm test` | Run all tests with Vitest |
| `npm run build` | Typecheck and build to `./dist/` |
| `npm run preview` | Preview the build locally, then `open https://localhost:4173` |

## Deployment

Every push to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## License

This repository uses dual licensing:

- **Documentation & content**: Licensed under [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/)
- **Code & code snippets**: Licensed under the [MIT License](LICENSE)

See the [LICENSE](LICENSE) file for full details.

The piano samples in `public/music-assets/piano/` are from the [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

Pokémon names and the sprites in `public/poke-zen-assets/` belong to Nintendo, Game Freak and The Pokémon Company. They are not covered by the licenses above; PokeZen is an unofficial fan project.
