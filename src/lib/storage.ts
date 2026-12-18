const PREFIX = "dh"

/**
 * Builds a namespaced localStorage key. All apps share one origin, so every key
 * must be scoped to its app to avoid collisions, e.g. storageKey("balancly", "best-3d").
 */
export function storageKey(scope: string, key: string): string {
  return `${PREFIX}:${scope}:${key}`
}
