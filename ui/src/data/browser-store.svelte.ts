// Where the locker is kept when the server keeps no module records.
//
// Connect Local saves a module's records only on a server whose configuration
// names a record store (`resources.db`). Many servers have none, and a module
// has no other place on the server to save to. Then the locker lives in this
// browser's `localStorage` instead: crates still open, but the hats stay in
// this browser, for this person.
//
// The keys start with `printer-hats:`, not the core's `module:`, because the
// core removes its own cached records whenever someone signs out, and these
// are not a cache: they are the only copy.

import type { ScopedStore } from '@prusa/connect-ui/slots';

/** What the store needs of `localStorage`. */
export type BrowserStorage = Pick<
  Storage,
  'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'
>;

const PREFIX = 'printer-hats:';

/** The start of every key one person's locker is kept under. */
export const browserKeyPrefix = (namespace: string, person: string): string =>
  `${PREFIX}${encodeURIComponent(namespace)}:${encodeURIComponent(person)}:`;

/** This browser's `localStorage`, or none where it is missing or refused. */
const browserStorage = (): BrowserStorage | undefined => {
  try {
    return (globalThis as { localStorage?: BrowserStorage }).localStorage;
  } catch {
    // A browser set to block site data throws on the very read.
    return undefined;
  }
};

/**
 * A ScopedStore over `localStorage`, for one person and one module. It reads
 * every record once, then keeps them in reactive state, so a screen that
 * reads a record draws again when it changes.
 */
export class BrowserStore implements ScopedStore {
  readonly #prefix: string;
  readonly #storage: BrowserStorage | undefined;
  #records = $state<Record<string, string>>({});

  constructor(
    namespace: string,
    person: string,
    storage: BrowserStorage | undefined = browserStorage(),
  ) {
    this.#prefix = browserKeyPrefix(namespace, person);
    this.#storage = storage;
    if (storage === undefined) return;
    try {
      for (let index = 0; index < storage.length; index += 1) {
        const full = storage.key(index);
        if (full?.startsWith(this.#prefix) !== true) continue;
        const value = storage.getItem(full);
        if (value !== null) {
          this.#records[full.slice(this.#prefix.length)] = value;
        }
      }
    } catch {
      // Unreadable storage starts empty; the records still work until reload.
    }
  }

  get(key: string): string | undefined {
    return this.#records[key];
  }

  set(key: string, value: string): void {
    this.#records[key] = value;
    try {
      this.#storage?.setItem(this.#prefix + key, value);
    } catch {
      // Full or blocked storage: the change holds until the page reloads.
    }
  }

  delete(key: string): void {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- records are named by the caller, as in a Map.
    delete this.#records[key];
    try {
      this.#storage?.removeItem(this.#prefix + key);
    } catch {
      // As in set.
    }
  }

  keys(): readonly string[] {
    return Object.keys(this.#records).sort();
  }
}
