// A host for tests: the library's registry, a fleet the test writes, a store
// in memory and a client that answers the jobs read with the prints a test
// hands it.
import type { PrusaConnect } from '@prusa/connect';
import type { Device, ReadonlyFleet } from '@prusa/connect-ui/domain';
import { registerCatalogue, translateFor } from '@prusa/connect-ui/i18n';
import type {
  ModuleContributes,
  ModuleHost,
  ScopedStore,
} from '@prusa/connect-ui/slots';
import {
  buildRegister,
  ComponentUnavailable,
  modulePageHref,
  SlotRegistry,
} from '@prusa/connect-ui/slots';
import { SvelteMap } from 'svelte/reactivity';

import english from '../locales/en.json';
import { isoAt } from './time';

export const NAMESPACE = 'com.github.aux.community.printer-hats';

export const CONTRIBUTES: ModuleContributes = {
  pages: [
    { path: 'hats', title: 'Printer Hats', icon: 'package', hidden: false },
  ],
  device_header: [{ id: 'hat', title: 'Hat' }],
  device_row: [{ id: 'hat', title: 'Hat' }],
  device_card: [{ id: 'hat', title: 'Hat' }],
  device_action: [
    {
      id: 'change-hat',
      title: 'Change hat',
      icon: 'package',
      destructive: false,
    },
  ],
};

export const fakePrinter = (id: string, name = id): Device => ({
  actions: [],
  authorization_epoch: 1,
  capabilities: [],
  capability_epoch: 1,
  connected: true,
  driver: 'fake',
  firmware: '6.4.0',
  id,
  issues: [],
  kind: 'printer',
  labels: {},
  link: {
    counted: false,
    dropped_telemetry: 0,
    dropped_telemetry_per_minute: 0,
    measured_over_seconds: 60,
    refused_frames: 0,
    refused_frames_per_minute: 0,
  },
  model: 'CORE One',
  name,
  profile_matched: true,
  serial: `serial-${id}`,
  state: {},
  unit_uid: `unit-${id}`,
  vendor: 'Prusa',
  verbs: null,
});

class FakeFleet implements ReadonlyFleet {
  #devices = $state.raw<readonly Device[]>([]);
  readonly loading = false;
  readonly loaded = true;
  readonly error = undefined;
  constructor(devices: readonly Device[]) {
    this.#devices = devices;
  }
  get devices(): readonly Device[] {
    return this.#devices;
  }
  device(id: string): Device | undefined {
    return this.#devices.find((row) => row.id === id);
  }
}

export interface Stub {
  host: ModuleHost;
  registry: SlotRegistry;
  records: SvelteMap<string, string>;
  /**
   * A print ends on the server, as `outcomes` entries are written, and the
   * server announces it on the event stream as a real one does.
   */
  finishPrint(entry: string): void;
  /** What each jobs read asked for: its from, to and page cursor. */
  queries: Record<string, unknown>[];
  /** The event types the module subscribed to. */
  subscribed: string[][];
}

/** `outcomes` are the prints the jobs read answers, such as ['finished', 'failed']. */
export const stubHost = (
  devices: readonly Device[],
  outcomes: readonly string[] = [],
  /** Answer as a server with no record store: every save is refused. */
  noRecords = false,
): Stub => {
  const registry = new SlotRegistry();
  registry.declare(NAMESPACE, CONTRIBUTES);
  registerCatalogue(NAMESPACE, 'en', english);
  const records = new SvelteMap<string, string>();

  // An entry is an outcome, with the print's length in minutes after a
  // colon when it matters: 'finished:90' is a 90-minute print.
  const jobs = [...outcomes];
  const queries: Record<string, unknown>[] = [];
  const subscribed: string[][] = [];
  /** Readers waiting on the event stream for the next event. */
  let waiting: ((step: IteratorResult<unknown>) => void)[] = [];
  const rowOf = (entry: string, index: number) => {
    const [outcome, minutes] = entry.split(':');
    const started = Date.parse('2026-11-25T00:00:00Z');
    const ended = started + Number(minutes ?? '30') * 60_000;
    return {
      id: `job-${String(index)}`,
      outcome,
      started: isoAt(started),
      ended: isoAt(ended),
    };
  };
  const PAGE = 2;
  const client = {
    // Pages of two, so the module has to follow the cursor to see them all.
    listJobs: ({ query }: { query: Record<string, unknown> }) => {
      queries.push(query);
      const at = typeof query.cursor === 'string' ? Number(query.cursor) : 0;
      const next = at + PAGE < jobs.length ? String(at + PAGE) : '';
      return Promise.resolve({
        items: jobs
          .slice(at, at + PAGE)
          .map((entry, i) => rowOf(entry, at + i)),
        cursor: next,
      });
    },
    events: ({ types }: { types: string[] }) => {
      subscribed.push(types);
      return {
        [Symbol.asyncIterator]: () => ({
          next: () =>
            new Promise<IteratorResult<unknown>>((resolve) => {
              waiting.push(resolve);
            }),
        }),
      };
    },
  } as unknown as PrusaConnect;
  const finishPrint = (entry: string) => {
    jobs.push(entry);
    const readers = waiting;
    waiting = [];
    for (const reader of readers) {
      reader({
        done: false,
        value: { type: 'com.prusa.connect.device.job.settled' },
      });
    }
  };

  // The core's store also reports its last refusal as `error`
  // (module-store.svelte.ts); a server with no record store refuses them all.
  const store: ScopedStore & { readonly error: Error | undefined } = {
    error: noRecords
      ? new Error('This deployment keeps no module state')
      : undefined,
    get: (key) => records.get(key),
    set: (key, value) => {
      if (!noRecords) records.set(key, value);
    },
    delete: (key) => {
      records.delete(key);
    },
    keys: () => [...records.keys()].sort(),
  };

  const host: ModuleHost = {
    client,
    principal: { id: 'user:demo', grants: [] },
    fleet: new FakeFleet(devices),
    t: translateFor(NAMESPACE),
    signal: new AbortController().signal,
    namespace: NAMESPACE,
    self: 'sink:test',
    pageHref: (path) => modulePageHref(NAMESPACE, path),
    store,
    components: {
      load: (module, name) =>
        Promise.reject(new ComponentUnavailable('absent', module, name)),
    },
    register: buildRegister({
      page: (path, component) => {
        registry.registerPage(NAMESPACE, path, component);
      },
      section: (slot, id, component) => {
        registry.registerSection(NAMESPACE, slot, id, component);
      },
      action: (slot, id, run) => {
        registry.registerAction(NAMESPACE, slot, id, run);
      },
      component: () => {
        throw new Error('printer-hats exports no component');
      },
    }),
  };
  return { host, registry, records, finishPrint, queries, subscribed };
};
