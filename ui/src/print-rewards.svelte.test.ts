// Does a print really earn a crate? These run the whole module against a
// test server: prints end on the server, the server announces them on its
// event stream, and the module has to read them, sort them by length and
// count them, with the page open.
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { forgetLocker, lockerOf } from './data/locker.svelte';
import setup from './index';
import Page from './page.svelte';
import { fakePrinter, stubHost } from './test/host.svelte';

const JOB_SETTLED = 'com.prusa.connect.device.job.settled';

const started = (outcomes: string[] = []) => {
  forgetLocker();
  const stub = stubHost([fakePrinter('mk4', 'Bertha the MK4S')], outcomes);
  void setup(stub.host);
  return { stub, locker: lockerOf(stub.host) };
};

describe('a print earns a crate', () => {
  it('sorts finished prints by length: MINI, CORE One, XL', async () => {
    const { locker } = started([
      'finished:20', // 20 minutes
      'finished:59', // just under an hour
      'finished:60', // exactly an hour: CORE One
      'finished:300', // 5 hours
      'finished:1439', // a minute short of a day
      'finished:1440', // exactly a day: XL
      'finished:4320', // 3 days
    ]);
    await expect
      .poll(() => locker.finished)
      .toEqual({ mini: 2, core: 3, xl: 2 });
  });

  it('gives nothing for a failed or cancelled print', async () => {
    const { locker } = started([
      'failed:600',
      'cancelled:30',
      'unknown:90',
      'finished:30',
    ]);
    await expect
      .poll(() => locker.finished)
      .toEqual({ mini: 1, core: 0, xl: 0 });
  });

  it('reads every page of the history, not just the first', async () => {
    // The test server answers two prints a page: nine prints are five pages.
    const { stub, locker } = started(
      Array.from({ length: 9 }, () => 'finished:30'),
    );
    await expect.poll(() => locker.finished?.mini).toBe(9);
    expect(stub.queries.filter((query) => 'cursor' in query).length).toBe(4);
  });

  it('only counts prints that ended after the locker was made', async () => {
    const { stub, locker } = started(['finished:30']);
    await expect.poll(() => locker.finished).toBeDefined();
    const first = stub.queries[0];
    expect(first?.phase).toBe('ended');
    expect(first?.from).toBe(locker.locker.since);
  });

  it('listens for prints ending', async () => {
    const { stub, locker } = started();
    await expect.poll(() => locker.ready).toBe(true);
    await expect.poll(() => stub.subscribed.flat()).toContain(JOB_SETTLED);
  });

  it('adds a crate the moment a print finishes, with the page open', async () => {
    const { stub, locker } = started();
    await render(Page);
    await expect.element(page.getByText('3 crates to open')).toBeVisible();
    expect(locker.cratesByKind).toEqual({ mini: 2, core: 1, xl: 0 });

    stub.finishPrint('finished:45');
    await expect.element(page.getByText('4 crates to open')).toBeVisible();
    expect(locker.cratesByKind).toEqual({ mini: 3, core: 1, xl: 0 });

    stub.finishPrint('finished:180');
    await expect.element(page.getByText('5 crates to open')).toBeVisible();
    expect(locker.cratesByKind.core).toBe(2);

    stub.finishPrint('finished:2880');
    await expect.element(page.getByText('6 crates to open')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: /^XL crate ×1/ }))
      .toBeVisible();

    // A failed print announced the same way changes nothing.
    stub.finishPrint('failed:2880');
    await new Promise((done) => setTimeout(done, 300));
    await expect.element(page.getByText('6 crates to open')).toBeVisible();
  });

  it('lets the crate a long print earned be opened, once', async () => {
    const { stub, locker } = started();
    await expect.poll(() => locker.ready).toBe(true);
    expect(locker.cratesByKind.xl).toBe(0);
    stub.finishPrint('finished:2000');
    await expect.poll(() => locker.cratesByKind.xl).toBe(1);
    const opened = locker.open('xl');
    expect(opened?.kind).toBe('xl');
    expect(opened?.item.crate).toBe('xl');
    expect(locker.cratesByKind.xl).toBe(0);
    expect(locker.open('xl')).toBeUndefined();
  });

  it('remembers opened crates when the page is loaded again', async () => {
    const { stub, locker } = started(['finished:30', 'finished:30']);
    await expect.poll(() => locker.crates).toBe(5);
    locker.open('mini');
    locker.open('mini');
    expect(locker.crates).toBe(3);
    // A fresh start of the module over the same saved records and history.
    forgetLocker();
    void setup(stub.host);
    const again = lockerOf(stub.host);
    await expect.poll(() => again.crates).toBe(3);
    expect(again.locker.items).toHaveLength(2);
  });
});
