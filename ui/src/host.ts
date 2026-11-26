// The host object this module was handed, held for every component to read.
// A module-level holder rather than Svelte context, because the setup runs
// before any component is mounted (examples/nozzle-watch/ui/src/host.ts).
import type { ModuleHost } from '@prusa/connect-ui/slots';

import { forgetLocker } from './data/locker.svelte';

let held: ModuleHost | undefined;

/** Called once by the setup function. Let go when the person leaves. */
export const holdHost = (host: ModuleHost): void => {
  if (host.signal.aborted) return;
  held = host;
  host.signal.addEventListener(
    'abort',
    () => {
      if (held === host) {
        held = undefined;
        forgetLocker();
      }
    },
    { once: true },
  );
};

/** The host the components read. */
export const heldHost = (): ModuleHost => {
  if (!held) throw new Error('printer-hats drew before its setup ran');
  return held;
};
