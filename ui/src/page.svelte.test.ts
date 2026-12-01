import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';

import { forgetLocker, lockerOf } from './data/locker.svelte';
import DeviceHeader from './device-header.svelte';
import DeviceRow from './device-row.svelte';
import { hatById } from './hats/catalogue';
import setup from './index';
import Page from './page.svelte';
import PageHost from './test/page-host.svelte';
import { fakePrinter, stubHost } from './test/host.svelte';

// The module driven the way the app drives it: the stub host runs the
// bundle's setup, and the test draws the page and the header it registered.

/** The Open button, whichever crate kind it opens. */
const OPEN_CRATE = /^Open an? (MINI|CORE One|XL) crate$/;

/** Shows the hidden test tools: five quick clicks on the crate. */
const openTestTools = async () => {
  const crate = document.querySelector<HTMLButtonElement>(
    'button[tabindex="-1"]',
  );
  expect(crate).not.toBeNull();
  for (let i = 0; i < 5; i += 1) crate?.click();
  await expect
    .element(page.getByRole('region', { name: 'Test tools' }))
    .toBeVisible();
};

const started = (outcomes: string[]) => {
  forgetLocker();
  const stub = stubHost(
    [fakePrinter('mk4', 'Bertha the MK4S'), fakePrinter('xl', 'Big XL')],
    outcomes,
  );
  void setup(stub.host);
  return stub;
};

/** Removes every locker the browser fallback kept, so tests start clean. */
const forgetBrowserLockers = (): void => {
  const keys: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (key?.startsWith('printer-hats:') === true) keys.push(key);
  }
  for (const key of keys) localStorage.removeItem(key);
};

describe('the Printer Hats page', () => {
  it('counts the welcome crates plus one per finished print', async () => {
    started(['finished', 'failed', 'finished', 'cancelled']);
    await render(Page);
    // 3 welcome crates + 2 finished prints.
    await expect.element(page.getByText('5 crates to open')).toBeVisible();
  });

  it('opens a crate, shows the hat, and puts it on a printer', async () => {
    const stub = started([]);
    await render(Page);
    await expect.element(page.getByText('3 crates to open')).toBeVisible();
    await page.getByRole('button', { name: OPEN_CRATE }).click();
    await expect
      .element(page.getByText('You found'), { timeout: 8000 })
      .toBeVisible();

    const locker = lockerOf(stub.host);
    const item = locker.locker.items[0];
    expect(item).toBeDefined();
    locker.wear('mk4', item?.uid);
    expect(locker.hatOn('mk4')?.id).toBe(item?.hat);
    expect(locker.crates).toBe(2);
  });

  it('opens one crate after another with "Open another"', async () => {
    const stub = started([]);
    // The quick style keeps this test short; the reel has its own test.
    stub.records.set('style', 'shake');
    await render(Page);
    await page.getByRole('button', { name: OPEN_CRATE }).click();
    await expect
      .element(page.getByText('You found'), { timeout: 8000 })
      .toBeVisible();
    await page.getByRole('button', { name: 'Open another' }).click();
    await expect
      .poll(() => lockerOf(stub.host).locker.opened, { timeout: 8000 })
      .toBe(2);
    await expect
      .element(page.getByRole('button', { name: 'Open another' }), {
        timeout: 8000,
      })
      .toBeVisible();
    await page.getByRole('button', { name: 'Open another' }).click();
    await expect
      .poll(() => lockerOf(stub.host).locker.opened, { timeout: 8000 })
      .toBe(3);
    // Every crate opened, and the button is not left on "Opening…".
    await expect.element(page.getByText('Opening…')).not.toBeInTheDocument();
    expect(lockerOf(stub.host).crates).toBe(0);
    expect(lockerOf(stub.host).locker.items).toHaveLength(3);
  });

  it('spins the reel and settles on the hat the crate held', async () => {
    const stub = started([]);
    await render(Page);
    await expect
      .element(page.getByRole('button', { name: 'Spinner' }))
      .toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: OPEN_CRATE }).click();
    // The reel is on screen while it runs, and nothing is saved yet.
    await expect.element(page.getByText('Opening…')).toBeVisible();
    expect(lockerOf(stub.host).locker.opened).toBe(0);
    await expect
      .element(page.getByText('You found'), { timeout: 12000 })
      .toBeVisible();
    expect(lockerOf(stub.host).locker.opened).toBe(1);
  }, 20000);

  it('switches between the spinner and the shake, and remembers it', async () => {
    const stub = started([]);
    await render(Page);
    await page.getByRole('button', { name: 'Shake' }).click();
    expect(stub.records.get('style')).toBe('shake');
    await expect
      .element(page.getByRole('button', { name: 'Shake' }))
      .toHaveAttribute('aria-pressed', 'true');
  });

  it('puts a hat on a printer by clicking the printer, then the hat', async () => {
    const stub = started([]);
    const locker = lockerOf(stub.host);
    await expect.poll(() => locker.ready).toBe(true);
    locker.open();
    const hat = locker.locker.items[0]!;
    await render(Page);
    await page.getByRole('button', { name: /Bertha the MK4S/ }).click();
    await expect
      .element(
        page.getByRole('heading', { name: 'Choose a hat for Bertha the MK4S' }),
      )
      .toBeVisible();
    await page
      .getByRole('region', { name: 'Choose a hat for Bertha the MK4S' })
      // The first choice is No hat; the second is the one hat owned.
      .getByRole('button')
      .nth(1)
      .click();
    await expect.poll(() => locker.locker.worn.mk4).toBe(hat.uid);
    await page
      .getByRole('region', { name: 'Choose a hat for Bertha the MK4S' })
      .getByRole('button', { name: 'No hat' })
      .click();
    await expect.poll(() => locker.locker.worn.mk4).toBeUndefined();
  });

  it('puts a new hat on by clicking a printer on the reveal', async () => {
    const stub = started([]);
    stub.records.set('style', 'shake');
    await render(Page);
    await page.getByRole('button', { name: OPEN_CRATE }).click();
    await expect
      .element(page.getByText('You found'), { timeout: 8000 })
      .toBeVisible();
    await page.getByRole('button', { name: 'Put it on Big XL' }).click();
    const locker = lockerOf(stub.host);
    expect(locker.locker.worn.xl).toBe(locker.locker.items[0]?.uid);
  });

  it('keeps saving past 4 KB: 150 crates opened, every record small', async () => {
    const stub = started([]);
    const locker = lockerOf(stub.host);
    await expect.poll(() => locker.ready).toBe(true);
    locker.addTestCrates(150);
    for (let i = 0; i < 153; i += 1) locker.open();
    expect(locker.locker.items).toHaveLength(153);
    expect(locker.crates).toBe(0);
    for (const value of stub.records.values()) {
      expect(value.length).toBeLessThan(4096);
    }
  });

  it('hides the test tools until the crate is clicked five times', async () => {
    started([]);
    await render(Page);
    await expect.element(page.getByText('3 crates to open')).toBeVisible();
    await expect
      .element(page.getByRole('region', { name: 'Test tools' }))
      .not.toBeInTheDocument();
    const crate = document.querySelector<HTMLButtonElement>(
      'button[tabindex="-1"]',
    );
    for (let i = 0; i < 4; i += 1) crate?.click();
    await expect
      .element(page.getByRole('region', { name: 'Test tools' }))
      .not.toBeInTheDocument();
    crate?.click();
    const tools = page.getByRole('region', { name: 'Test tools' });
    await expect.element(tools).toBeVisible();
    // They sit after everything else on the page.
    expect(tools.element().nextElementSibling).toBeNull();
    for (let i = 0; i < 5; i += 1) crate?.click();
    await expect
      .element(page.getByRole('region', { name: 'Test tools' }))
      .not.toBeInTheDocument();
  });

  it('gives the set hat on the next crate only', async () => {
    const stub = started([]);
    stub.records.set('style', 'shake');
    const locker = lockerOf(stub.host);
    await expect.poll(() => locker.ready).toBe(true);
    locker.rig = { hat: hatById('flat-cap-grey')!, variant: 'ultraglow' };
    await render(Page);
    await page.getByRole('button', { name: OPEN_CRATE }).click();
    await expect
      .element(
        page.getByText("Ultraglow The Gentleman's Grey Flat Cap").first(),
        {
          timeout: 8000,
        },
      )
      .toBeVisible();
    expect(locker.locker.items[0]).toMatchObject({
      hat: 'flat-cap-grey',
      variant: 'ultraglow',
    });
    expect(locker.rig).toBeUndefined();
  });

  it('switches a printer from a Foil hat to a plain one without breaking', async () => {
    const stub = started([]);
    const locker = lockerOf(stub.host);
    await expect.poll(() => locker.ready).toBe(true);
    // Tommy's steps: the Foil Oh My Gold hat, then the plain hat beside it.
    stub.records.set(
      'locker',
      JSON.stringify({
        ...locker.locker,
        items: [
          {
            uid: 'foil',
            hat: 'flat-cap-gold',
            got: '2026-11-25T10:00:00Z',
            variant: 'foil',
          },
          {
            uid: 'glow',
            hat: 'crown-red',
            got: '2026-11-25T10:00:00Z',
            variant: 'ultraglow',
          },
          { uid: 'plain', hat: 'beanie-red', got: '2026-11-25T10:00:00Z' },
        ],
      }),
    );
    const errors: unknown[] = [];
    await render(PageHost, {
      page: Page,
      onerror: (error: unknown) => errors.push(error),
    });
    await page.getByRole('button', { name: /Bertha the MK4S/ }).click();
    const wardrobe = page.getByRole('region', {
      name: 'Choose a hat for Bertha the MK4S',
    });
    for (const name of [
      'Foil Oh My Gold',
      'Lipstick Red Beanie',
      'Ultraglow',
      'Lipstick Red Beanie',
      'Foil Oh My Gold',
      'No hat',
    ]) {
      await wardrobe.getByRole('button', { name: new RegExp(name) }).click();
      await new Promise((done) => setTimeout(done, 50));
    }
    expect(errors).toEqual([]);
    await expect
      .element(page.getByText('This page stopped working.'))
      .not.toBeInTheDocument();
  });

  it('earns a crate by print length, and opens the kind picked', async () => {
    // A 30-minute print, a 3-hour print, a 2-day print and a failed one.
    const stub = started([
      'finished:30',
      'finished:180',
      'finished:2880',
      'failed:600',
    ]);
    stub.records.set('style', 'shake');
    const locker = lockerOf(stub.host);
    await expect
      .poll(() => locker.finished)
      .toEqual({ mini: 1, core: 1, xl: 1 });
    // Welcome crates are two MINI and one CORE One.
    expect(locker.cratesByKind).toEqual({ mini: 3, core: 2, xl: 1 });
    await render(Page);
    await page.getByRole('button', { name: /^XL crate/ }).click();
    await page.getByRole('button', { name: 'Open an XL crate' }).click();
    await expect
      .element(page.getByText(/from the XL crate/), { timeout: 8000 })
      .toBeVisible();
    expect(locker.locker.items[0]?.crate).toBe('xl');
    expect(locker.cratesByKind).toEqual({ mini: 3, core: 2, xl: 0 });
  });

  it('adds five crates with the test button', async () => {
    const stub = started([]);
    await render(Page);
    await expect.element(page.getByText('3 crates to open')).toBeVisible();
    await openTestTools();
    await page.getByRole('button', { name: 'Add 5 MINI crates' }).click();
    await expect.element(page.getByText('8 crates to open')).toBeVisible();
    expect(lockerOf(stub.host).locker.bonusBy?.mini).toBe(5);
  });

  it('turns the sound off and on, and remembers it', async () => {
    const stub = started([]);
    await render(Page);
    await page.getByRole('button', { name: /Sound on/ }).click();
    await expect
      .element(page.getByRole('button', { name: /Sound off/ }))
      .toBeVisible();
    expect(stub.records.get('sound')).toBe('off');
    expect(lockerOf(stub.host).sound).toBe(false);
  });

  it('keeps the hats in this browser on a server that cannot save', async () => {
    forgetBrowserLockers();
    forgetLocker();
    const stub = stubHost([fakePrinter('mk4')], [], true);
    void setup(stub.host);
    await render(Page);
    await expect
      .element(page.getByText(/saved in this browser only/))
      .toBeVisible();
    await expect
      .element(page.getByRole('button', { name: OPEN_CRATE }))
      .toBeEnabled();
    const locker = lockerOf(stub.host);
    const drawn = locker.open();
    expect(drawn).toBeDefined();
    expect(stub.records.size).toBe(0);

    // A reload on the same browser finds the hat again.
    forgetLocker();
    const again = stubHost([fakePrinter('mk4')], [], true);
    const reloaded = lockerOf(again.host);
    await expect.poll(() => reloaded.ready).toBe(true);
    expect(reloaded.locker.items.map((item) => item.hat)).toEqual([
      drawn?.hat.id,
    ]);
    expect(reloaded.crates).toBe(2);
    forgetBrowserLockers();
  });

  it('moves the browser locker onto a server that can save now', async () => {
    forgetBrowserLockers();
    forgetLocker();
    const before = stubHost([fakePrinter('mk4')], [], true);
    const first = lockerOf(before.host);
    await expect.poll(() => first.ready).toBe(true);
    const drawn = first.open();

    forgetLocker();
    const after = stubHost([fakePrinter('mk4')], []);
    const moved = lockerOf(after.host);
    await expect.poll(() => moved.ready).toBe(true);
    expect(moved.browserOnly).toBe(false);
    expect(moved.locker.items.map((item) => item.hat)).toEqual([drawn?.hat.id]);
    expect(after.records.has('locker')).toBe(true);
    forgetBrowserLockers();
  });

  it('draws the header and the row for a printer in a hat', async () => {
    const stub = started(['finished']);
    const locker = lockerOf(stub.host);
    await expect.poll(() => locker.ready).toBe(true);
    for (let i = 0; i < 4; i += 1) locker.open();
    locker.wear('mk4', locker.locker.items[0]?.uid);
    locker.wear('xl', locker.locker.items[1]?.uid);
    await render(Page);
    await render(DeviceHeader, { deviceId: 'mk4' });
    await render(DeviceRow, { deviceId: 'xl' });
    await expect.element(page.getByText('Wearing')).toBeVisible();
  });
});
