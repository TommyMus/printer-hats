import { describe, expect, it } from 'vitest';

import { HATS } from '../hats/catalogue';
import { decodeLocker, encodeLocker, PAGE_BYTES, stalePages } from './codec';
import { addCrates, type Item, type Locker, newLocker, wear } from './locker';

const NOW = '2026-11-25T10:00:00.000Z';

/** A locker holding `count` hats, a few of them special, a few worn. */
const lockerWith = (count: number): Locker => {
  const items: Item[] = [];
  for (let i = 0; i < count; i += 1) {
    let variant: 'foil' | 'ultraglow' | undefined;
    if (i % 25 === 0) variant = 'foil';
    if (i % 250 === 1) variant = 'ultraglow';
    items.push({
      uid: `u${i.toString(36).padStart(9, '0')}`,
      hat: HATS[i % HATS.length]!.id,
      got: NOW,
      ...(variant === undefined ? {} : { variant }),
      ...(i % 3 === 0 ? { crate: 'xl' as const } : {}),
    });
  }
  let locker: Locker = {
    ...addCrates(newLocker(NOW), 5, 'core'),
    opened: count,
    openedBy: { mini: count, core: 0, xl: 0 },
    items,
  };
  for (let i = 0; i < Math.min(count, 30); i += 1) {
    locker = wear(
      locker,
      `device-${String(i)}-0000-0000-0000-000000000000`,
      items[i]!.uid,
    );
  }
  return locker;
};

const readFrom = (records: Record<string, string>) => (key: string) =>
  records[key];

describe('the paged locker', () => {
  it('reads back exactly what it wrote', () => {
    const locker = lockerWith(120);
    expect(decodeLocker(readFrom(encodeLocker(locker)))).toEqual({
      ...locker,
      bonus: 0,
    });
  });

  it('keeps every record under the server limit, even with 2 000 hats', () => {
    const records = encodeLocker(lockerWith(2000));
    for (const value of Object.values(records)) {
      expect(
        new TextEncoder().encode(JSON.stringify(value)).length,
      ).toBeLessThan(4096);
      expect(new TextEncoder().encode(value).length).toBeLessThanOrEqual(
        PAGE_BYTES,
      );
    }
    expect(
      Object.keys(records).filter((key) => key.startsWith('items-')).length,
    ).toBeGreaterThan(10);
  });

  it('still reads a locker saved by versions 0.1 to 0.3', () => {
    const old = {
      v: 1,
      since: NOW,
      opened: 2,
      bonus: 5,
      items: [{ uid: 'a', hat: 'beanie-red', got: NOW }],
      worn: { mk4: 'a' },
    };
    expect(decodeLocker(readFrom({ locker: JSON.stringify(old) }))).toEqual(
      old,
    );
  });

  it('names the pages a smaller locker no longer needs', () => {
    const big = encodeLocker(lockerWith(400));
    const small = encodeLocker(lockerWith(10));
    expect(stalePages(Object.keys(big), small).length).toBeGreaterThan(0);
    expect(stalePages(Object.keys(small), small)).toEqual([]);
  });

  it('reads nothing from an empty or broken store', () => {
    expect(decodeLocker(() => undefined)).toBeUndefined();
    expect(decodeLocker(readFrom({ locker: 'not json' }))).toBeUndefined();
  });
});
