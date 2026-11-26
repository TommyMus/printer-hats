// How a locker is written to the module store, and read back.
//
// The core keeps each record of a module at most 4 KB by default
// (`module_settings_bytes`). One JSON record of a whole locker passed that
// after about 40 hats, and every save after it was refused. So the locker is
// spread over several records:
//
//   locker        {"v":2,"since":…,"opened":…,"bonus":…,"items":3,"worn":1}
//   items-0 …     the hats, a compact line each: uid.hat.variant.minute.crate
//   worn-0 …      which hat each printer wears: deviceId=uid
//
// Each page is filled to at most PAGE_BYTES, well under the limit, so a
// locker can hold as many hats as the module's 8 MB allowance does.
//
// A version 1 locker (one record with its items inside) is still read, and is
// written back in this form the next time anything changes.

import { crateKindOf, perCrateOf } from '../hats/crates';
import { variantOf } from '../hats/variants';
import type { Item, Locker } from './locker';

/** The most one page record holds, in bytes. The core's default bound is 4096. */
export const PAGE_BYTES = 3000;

const META = 'locker';
const ITEMS = 'items';
const WORN = 'worn';

const VARIANT_CODE = { normal: 'n', foil: 'f', ultraglow: 'u' } as const;
const CODE_VARIANT: Readonly<Record<string, 'foil' | 'ultraglow'>> = {
  f: 'foil',
  u: 'ultraglow',
};

const CRATE_CODE = { mini: 'm', core: 'c', xl: 'x' } as const;
const CODE_CRATE: Readonly<Record<string, string>> = {
  m: 'mini',
  c: 'core',
  x: 'xl',
};

const bytes = (text: string): number => new TextEncoder().encode(text).length;

/** Fills pages with entries, never splitting one, each at most PAGE_BYTES. */
export const paginate = (entries: readonly string[]): string[] => {
  const pages: string[] = [];
  let page = '';
  for (const entry of entries) {
    const next = page === '' ? entry : `${page};${entry}`;
    // JSON quotes the value when it is stored, so leave room for them.
    if (page !== '' && bytes(next) + 2 > PAGE_BYTES) {
      pages.push(page);
      page = entry;
    } else {
      page = next;
    }
  }
  if (page !== '') pages.push(page);
  return pages;
};

const encodeItem = (item: Item): string => {
  const minute = Math.floor(Date.parse(item.got) / 60000);
  return [
    item.uid,
    item.hat,
    VARIANT_CODE[variantOf(item.variant)],
    Number.isFinite(minute) ? minute.toString(36) : '0',
    ...(item.crate === undefined ? [] : [CRATE_CODE[item.crate]]),
  ].join('.');
};

const decodeItem = (line: string): Item | undefined => {
  const [uid, hat, code, minute, crateCode] = line.split('.');
  if (uid === undefined || uid === '' || hat === undefined || hat === '') {
    return undefined;
  }
  const at = Number.parseInt(minute ?? '0', 36) * 60000;
  const variant = CODE_VARIANT[code ?? ''];
  const crate = crateKindOf(CODE_CRATE[crateCode ?? '']);
  return {
    uid,
    hat,
    got: new Date(Number.isFinite(at) ? at : 0).toISOString(),
    ...(variant === undefined ? {} : { variant }),
    ...(crate === undefined ? {} : { crate }),
  };
};

/** Every record a locker is written as, by key. */
export const encodeLocker = (locker: Locker): Record<string, string> => {
  const items = paginate(locker.items.map(encodeItem));
  const worn = paginate(
    Object.entries(locker.worn).map(([device, uid]) => `${device}=${uid}`),
  );
  const records: Record<string, string> = {
    [META]: JSON.stringify({
      v: 2,
      since: locker.since,
      opened: locker.opened,
      bonus: locker.bonus ?? 0,
      ...(locker.openedBy === undefined ? {} : { openedBy: locker.openedBy }),
      ...(locker.bonusBy === undefined ? {} : { bonusBy: locker.bonusBy }),
      items: items.length,
      worn: worn.length,
    }),
  };
  items.forEach((page, index) => {
    records[`${ITEMS}-${String(index)}`] = page;
  });
  worn.forEach((page, index) => {
    records[`${WORN}-${String(index)}`] = page;
  });
  return records;
};

/** The page records a locker no longer uses, to delete after a write. */
export const stalePages = (
  keys: readonly string[],
  records: Readonly<Record<string, string>>,
): string[] =>
  keys.filter(
    (key) =>
      (key.startsWith(`${ITEMS}-`) || key.startsWith(`${WORN}-`)) &&
      !(key in records),
  );

const pagesOf = (
  read: (key: string) => string | undefined,
  prefix: string,
  count: number,
): string[] => {
  const entries: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const page = read(`${prefix}-${String(index)}`);
    if (page !== undefined && page !== '') entries.push(...page.split(';'));
  }
  return entries;
};

/** Reads a locker from the store, or undefined when there is none or it is broken. */
export const decodeLocker = (
  read: (key: string) => string | undefined,
): Locker | undefined => {
  const raw = read(META);
  if (raw === undefined) return undefined;
  let meta: Record<string, unknown>;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return undefined;
    meta = value as Record<string, unknown>;
  } catch {
    return undefined;
  }
  if (typeof meta.since !== 'string' || typeof meta.opened !== 'number') {
    return undefined;
  }
  const bonus = typeof meta.bonus === 'number' ? meta.bonus : 0;

  if (meta.v !== 2) {
    // Version 1: everything in this one record.
    return {
      v: 1,
      since: meta.since,
      opened: meta.opened,
      bonus,
      items: Array.isArray(meta.items) ? (meta.items as Item[]) : [],
      worn:
        typeof meta.worn === 'object' && meta.worn !== null
          ? (meta.worn as Record<string, string>)
          : {},
    };
  }

  const count = (value: unknown) =>
    typeof value === 'number' && value > 0 ? Math.floor(value) : 0;
  const items = pagesOf(read, ITEMS, count(meta.items))
    .map(decodeItem)
    .filter((item) => item !== undefined);
  const worn: Record<string, string> = {};
  for (const entry of pagesOf(read, WORN, count(meta.worn))) {
    const split = entry.indexOf('=');
    if (split > 0) worn[entry.slice(0, split)] = entry.slice(split + 1);
  }
  return {
    v: 1,
    since: meta.since,
    opened: meta.opened,
    bonus,
    ...(meta.openedBy === undefined
      ? {}
      : { openedBy: perCrateOf(meta.openedBy) }),
    ...(meta.bonusBy === undefined
      ? {}
      : { bonusBy: perCrateOf(meta.bonusBy) }),
    items,
    worn,
  };
};
