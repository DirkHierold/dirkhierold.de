import { storageKey } from "@/lib/storage";

/** localStorage keys of the games, namespaced like every key of the site. */
const StorageItemKeys = {
  Score: storageKey("games", "score"),
  Highscore: storageKey("games", "rescue-highscore"),
  Alltime: storageKey("games", "alltime"),
} as const;

type StorageItemKeys = (typeof StorageItemKeys)[keyof typeof StorageItemKeys];

export default StorageItemKeys;
