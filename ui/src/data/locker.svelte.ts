// The one locker every screen of this module shares, for the person signed
// in. It is a class so the counts are runes every component reads alike.
//
// Two things make it up:
//   - the locker itself, kept as records in the core's module store, which
//     the core keeps per person, so each person has their own hats. A server
//     with no record store keeps none, and the locker is then kept in this
//     browser instead (browser-store.svelte.ts)
//   - how many prints finished since the locker was made, read from the
//     jobs the core keeps and read again whenever a print settles

import type { PrusaConnect } from '@prusa/connect';
import type { ModuleHost, ScopedStore } from '@prusa/connect-ui/slots';

import {
  addCrates,
  cratesByKind,
  cratesLeft,
  hatOn,
  type Item,
  type Locker,
  variantOn,
  newLocker,
  nowIso,
  openCrate,
  withOpened,
  wear,
} from '../domain/locker';
import { decodeLocker, encodeLocker, stalePages } from '../domain/codec';
import { BrowserStore } from './browser-store.svelte';
import type { Hat } from '../hats/catalogue';
import {
  type CrateKind,
  crateFor,
  NO_CRATES,
  type PerCrate,
} from '../hats/crates';
import type { Variant } from '../hats/variants';

const KEY = 'locker';
const SOUND_KEY = 'sound';
const STYLE_KEY = 'style';

/** How a crate opens: the slot-machine reel, or the shaking crate. */
export type OpeningStyle = 'spinner' | 'shake';
const JOB_SETTLED = 'com.prusa.connect.device.job.settled';
const CONTINUITY_LOST = 'com.prusa.connect.stream.continuity.lost';
/** The most prints the core answers in one page. */
const PAGE = 200;

/** The store as the core's module store has it: `ready` is not on ScopedStore. */
interface Readyable {
  ready?: () => Promise<void>;
  /** The core's last refusal, such as a server that keeps no module state. */
  readonly error?: Error | undefined;
}

/**
 * Counts the prints that ended as finished, between `since` and now, on every
 * printer the person may see.
 */
export const countFinished = async (
  client: Pick<PrusaConnect, 'listJobs'>,
  since: string,
  signal: AbortSignal,
): Promise<PerCrate> => {
  const query = {
    phase: 'ended' as const,
    from: since,
    to: nowIso(),
    limit: PAGE,
  };
  const finished: Record<CrateKind, number> = { ...NO_CRATES };
  let cursor = '';
  do {
    const page = await client.listJobs(
      { query: cursor === '' ? query : { ...query, cursor } },
      signal,
    );
    for (const job of page.items ?? []) {
      if (job.outcome !== 'finished') continue;
      // The print's length decides the crate: start to end.
      const started = Date.parse(job.started);
      const ended = Date.parse(job.ended ?? '');
      const length =
        Number.isFinite(started) && Number.isFinite(ended)
          ? ended - started
          : 0;
      finished[crateFor(length)] += 1;
    }
    cursor = page.cursor;
  } while (cursor !== '');
  return finished;
};

/** One crate rolled: the hat, its item and the kind of crate it came from. */
export interface Drawn {
  readonly item: Item;
  readonly hat: Hat;
  readonly kind: CrateKind;
}

export class LockerState {
  readonly #host: ModuleHost;
  #ready = $state(false);
  #finished = $state<PerCrate | undefined>(undefined);
  #failed = $state(false);
  /** The outcome the next crate gives, set from the hidden test panel. */
  #rig = $state<{ hat: Hat; variant: Variant } | undefined>(undefined);
  /** A locker made before the store answered, kept until it may be saved. */
  #fresh: Locker | undefined;
  /** This browser's copy, used when the server keeps no module records. */
  readonly #browser: BrowserStore;

  constructor(host: ModuleHost) {
    this.#host = host;
    this.#browser = new BrowserStore(host.namespace, host.principal.id);
    const store = host.store as typeof host.store & Readyable;
    void (store.ready?.() ?? Promise.resolve())
      .catch(() => undefined)
      .then(() => {
        if (host.signal.aborted) return;
        // A server that got a record store since: the locker kept in this
        // browser moves onto it, so no hat is lost.
        if (!this.browserOnly && this.#read() === undefined) {
          const kept = decodeLocker((key) => this.#browser.get(key));
          if (kept !== undefined) this.#save(kept);
        }
        // The first visit makes the locker, once the core has said there is
        // none, so a slow answer never wipes a locker that exists.
        if (this.#read() === undefined) {
          this.#save(newLocker(nowIso()));
        }
        this.#ready = true;
        void this.refresh();
        void this.#follow();
      });
  }

  /** True once the locker has been read and may be changed. */
  get ready(): boolean {
    return this.#ready;
  }

  /**
   * True when the server keeps no module records, so the locker is kept in
   * this browser instead. Everything works; the hats just stay here.
   */
  get browserOnly(): boolean {
    const error = (this.#host.store as Readyable).error as
      (Error & { status?: number; code?: string }) | undefined;
    return (
      error?.code === 'core.resource/STATE_NOT_CONFIGURED' ||
      error?.status === 501 ||
      error?.message.includes('keeps no module state') === true
    );
  }

  /**
   * True when the last save was refused for another reason, such as a lost
   * connection. That change is undone, and the next one is tried as usual.
   */
  get saveFailed(): boolean {
    return (
      (this.#host.store as Readyable).error !== undefined && !this.browserOnly
    );
  }

  /** True when the prints could not be read. Crates then count as zero earned. */
  get failed(): boolean {
    return this.#failed;
  }

  /** Where the locker is kept: the server's module store, or this browser. */
  get #store(): ScopedStore {
    return this.browserOnly ? this.#browser : this.#host.store;
  }

  /** The locker as stored, read again whenever a record of it changes. */
  readonly #stored = $derived.by(() =>
    decodeLocker((key) => this.#store.get(key)),
  );

  #read(): Locker | undefined {
    return decodeLocker((key) => this.#store.get(key));
  }

  get locker(): Locker {
    return this.#stored ?? (this.#fresh ??= newLocker(nowIso()));
  }

  /** Finished prints of each length since the locker was made, or undefined until read. */
  get finished(): PerCrate | undefined {
    return this.#finished;
  }

  /** Crates waiting, of every kind. Until the prints are read, only the welcome crates count. */
  get crates(): number {
    if (!this.#ready) return 0;
    return cratesLeft(this.locker, this.#finished ?? NO_CRATES);
  }

  /** Crates waiting of each kind. */
  get cratesByKind(): PerCrate {
    if (!this.#ready) return NO_CRATES;
    return cratesByKind(this.locker, this.#finished ?? NO_CRATES);
  }

  hatOn(deviceId: string): Hat | undefined {
    return hatOn(this.locker, deviceId);
  }

  /** Normal, Foil or Ultraglow, for the hat a printer wears. */
  variantOn(deviceId: string): Variant {
    return variantOn(this.locker, deviceId);
  }

  /** How crates open. The reel unless the person picked the shake. */
  get style(): OpeningStyle {
    return this.#store.get(STYLE_KEY) === 'shake' ? 'shake' : 'spinner';
  }

  set style(style: OpeningStyle) {
    this.#store.set(STYLE_KEY, style);
  }

  /** Opens one crate and saves it, or answers undefined when there is none. */
  open(kind?: CrateKind): Drawn | undefined {
    const drawn = this.draw(kind);
    if (drawn === undefined) return undefined;
    this.keep(drawn);
    return drawn;
  }

  /**
   * Rolls what the next crate holds without saving it, so the page can play
   * an opening that fits the hat's tier first. `keep` saves it.
   */
  draw(kind?: CrateKind): Drawn | undefined {
    if (!this.#ready) return undefined;
    const rigged = this.#rig;
    const result = openCrate(
      this.locker,
      this.#finished ?? NO_CRATES,
      nowIso(),
      Math.random,
      rigged,
      kind,
    );
    // A set outcome is for one crate only.
    if (result !== undefined) this.#rig = undefined;
    return result === undefined
      ? undefined
      : { item: result.item, hat: result.hat, kind: result.kind };
  }

  /** Saves a drawn crate: counts it opened and puts its hat in the locker. */
  keep(drawn: Drawn): void {
    if (this.cratesByKind[drawn.kind] <= 0) return;
    this.#save(withOpened(this.locker, drawn.kind, drawn.item));
  }

  /** What the next crate is set to give, if anything. Not saved. */
  get rig(): { hat: Hat; variant: Variant } | undefined {
    return this.#rig;
  }

  /** Sets the next crate's outcome, or clears it with undefined. */
  set rig(outcome: { hat: Hat; variant: Variant } | undefined) {
    this.#rig = outcome;
  }

  /** Adds crates by hand. For testing; the page shows it only in test mode. */
  addTestCrates(count: number, kind: CrateKind = 'mini'): void {
    if (!this.#ready) return;
    this.#save(addCrates(this.locker, count, kind));
  }

  /** Whether the opening makes sound. On unless the person turned it off. */
  get sound(): boolean {
    return this.#store.get(SOUND_KEY) !== 'off';
  }

  set sound(on: boolean) {
    this.#store.set(SOUND_KEY, on ? 'on' : 'off');
  }

  /** Puts an item on a printer, or takes its hat off with undefined. */
  wear(deviceId: string, uid: string | undefined): void {
    if (!this.#ready) return;
    this.#save(wear(this.locker, deviceId, uid));
  }

  /** Reads the finished prints again. */
  async refresh(): Promise<void> {
    try {
      this.#finished = await countFinished(
        this.#host.client,
        this.locker.since,
        this.#host.signal,
      );
      this.#failed = false;
    } catch {
      if (!this.#host.signal.aborted) this.#failed = true;
    }
  }

  /**
   * Writes the locker as pages (domain/codec.ts). Only the records that
   * changed are sent, so opening a crate rewrites the last page and the count,
   * and putting on a hat rewrites the printers' page.
   */
  #save(locker: Locker): void {
    const store = this.#store;
    const records = encodeLocker(locker);
    // The pages first, then the record that says how many there are.
    for (const [key, value] of Object.entries(records)) {
      if (key !== KEY && store.get(key) !== value) store.set(key, value);
    }
    const meta = records[KEY];
    if (meta !== undefined && store.get(KEY) !== meta) store.set(KEY, meta);
    for (const key of stalePages(store.keys(), records)) store.delete(key);
  }

  /** Reads the prints again each time one settles, until the person leaves. */
  async #follow(): Promise<void> {
    const client = this.#host.client;
    try {
      const subscription = client.events({
        types: [JOB_SETTLED, CONTINUITY_LOST],
        signal: this.#host.signal,
      });
      const events = subscription[Symbol.asyncIterator]();
      while (!(await events.next()).done) void this.refresh();
    } catch {
      // The SDK reconnects by itself. A stream that throws anyway leaves the
      // count as it is; the next visit reads it again.
    }
  }
}

let held: LockerState | undefined;

/** The shared locker, made the first time a screen asks for it. */
export const lockerOf = (host: ModuleHost): LockerState => {
  held ??= new LockerState(host);
  return held;
};

/** Called when the person leaves, so the next one gets a locker of their own. */
export const forgetLocker = (): void => {
  held = undefined;
};
