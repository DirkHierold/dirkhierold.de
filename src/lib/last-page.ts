import { storageKey } from "@/lib/storage"

const KEY = storageKey("site", "last-page")

/** Stores the page that is open, so the next visit can continue there. */
export function rememberPage(pathname: string) {
  localStorage.setItem(KEY, pathname)
}

/**
 * Continues where the last visit ended: when the site is opened at "/", the address becomes the last
 * page if that belongs to an app. Must run before the router reads the address. Deep links stay as they are.
 */
export function restoreLastPage(slugs: string[]) {
  if (location.pathname !== "/") return
  const page = localStorage.getItem(KEY)
  const slug = page?.split("/")[1]
  if (page && slug && slugs.includes(slug)) history.replaceState(null, "", page)
}
