import { flushSync, mount, unmount } from 'svelte';
import { expect, it } from 'vitest';

import { fakePrinter, stubHost } from '../test/host.svelte';
import SetupInPage from '../test/setup-in-page.svelte';
import { forgetLocker, lockerOf } from './locker.svelte';

// The app starts the module while its page is drawn. The locker made then
// must outlive that page, so every screen after it reads the live locker.
it('keeps the locker live after the page that started the module is gone', async () => {
  forgetLocker();
  const stub = stubHost([fakePrinter('mk4'), fakePrinter('xl')], []);
  const target = document.createElement('div');
  document.body.append(target);
  const page = mount(SetupInPage, { target, props: { host: stub.host } });
  flushSync();
  const locker = lockerOf(stub.host);
  await expect.poll(() => locker.ready).toBe(true);
  locker.open();
  locker.open();
  const [first, second] = locker.locker.items;
  locker.wear('mk4', first?.uid);
  expect(locker.hatOn('mk4')?.id).toBe(first?.hat);

  // Leave the page.
  await unmount(page);
  flushSync();

  // A later change must still be seen, and not read from a frozen copy.
  locker.wear('mk4', second?.uid);
  expect(locker.locker.worn.mk4).toBe(second?.uid);
  locker.open();
  expect(locker.locker.items).toHaveLength(3);
});
