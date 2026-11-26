// What one person's locker holds, and every change to it, as pure functions
// over a plain value. Nothing here reads the store or the clock by itself,
// so a test hands in the time and the dice.

import { hatById, type Hat, rollHat, TIERS } from '../hats/catalogue';
import {
  CRATE_KINDS,
  type CrateKind,
  CRATES,
  NO_CRATES,
  type PerCrate,
} from '../hats/crates';
import { rollVariant, type Variant, variantOf } from '../hats/variants';

/** Crates everyone starts with, so the locker is not empty on day one. */
export const WELCOME_CRATES = CRATE_KINDS.reduce(
  (sum, kind) => sum + CRATES[kind].welcome,
  0,
);

/** One hat a person owns. Two of the same hat are two items. */
export interface Item {
  /** This item's own id, so one of two identical hats can be worn. */
  readonly uid: string;
  /** The catalogue id of the hat. */
  readonly hat: string;
  /** When the crate was opened, as an ISO time. */
  readonly got: string;
  /** Foil or Ultraglow. Absent on a Normal hat, and on items from 0.1.x. */
  readonly variant?: Variant;
  /** The crate it came from. Absent on items from before crate kinds. */
  readonly crate?: CrateKind;
}

export interface Locker {
  readonly v: 1;
  /** When this locker was made. Prints that end after it earn crates. */
  readonly since: string;
  /** How many crates have been opened, of every kind. */
  readonly opened: number;
  /**
   * How many of each kind have been opened. Opened before crate kinds
   * existed (opened less the sum of these) counts against MINI crates
   * first, then CORE One, then XL.
   */
  readonly openedBy?: PerCrate;
  /** Crates of each kind added by the test buttons. */
  readonly bonusBy?: PerCrate;
  readonly items: readonly Item[];
  /** Which item each printer wears, by printer id. */
  readonly worn: Readonly<Record<string, string>>;
  /** Crates the test button added before crate kinds; they count as MINI. */
  readonly bonus?: number;
}

/** The time now, as an ISO string. Kept here so no rune file makes a Date. */
export const nowIso = (): string => new Date().toISOString();

export const newLocker = (now: string): Locker => ({
  v: 1,
  since: now,
  opened: 0,
  items: [],
  worn: {},
});

/** Reads what the store holds, or undefined for nothing or a broken record. */
export const parseLocker = (raw: string | undefined): Locker | undefined => {
  if (raw === undefined) return undefined;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return undefined;
    const v = value as Record<string, unknown>;
    if (typeof v.since !== 'string' || typeof v.opened !== 'number') {
      return undefined;
    }
    return {
      v: 1,
      since: v.since,
      opened: v.opened,
      items: Array.isArray(v.items) ? (v.items as Item[]) : [],
      worn:
        typeof v.worn === 'object' && v.worn !== null
          ? (v.worn as Record<string, string>)
          : {},
      bonus: typeof v.bonus === 'number' ? v.bonus : 0,
    };
  } catch {
    return undefined;
  }
};

/** Finished prints of each length, or a plain number counted as MINI prints. */
export type Prints = PerCrate | number;

const printsOf = (prints: Prints): PerCrate =>
  typeof prints === 'number' ? { ...NO_CRATES, mini: prints } : prints;

/**
 * Crates waiting of each kind: the welcome crates, the test crates and one
 * per finished print of that length, less the ones opened.
 */
export const cratesByKind = (locker: Locker, prints: Prints): PerCrate => {
  const earned = printsOf(prints);
  const openedBy = locker.openedBy ?? NO_CRATES;
  const bonusBy = locker.bonusBy ?? NO_CRATES;
  const left: Record<CrateKind, number> = { ...NO_CRATES };
  for (const kind of CRATE_KINDS) {
    left[kind] =
      CRATES[kind].welcome +
      bonusBy[kind] +
      (kind === 'mini' ? (locker.bonus ?? 0) : 0) +
      earned[kind] -
      openedBy[kind];
  }
  // Crates opened before kinds existed come off the smallest first.
  let older =
    locker.opened - CRATE_KINDS.reduce((sum, kind) => sum + openedBy[kind], 0);
  for (const kind of CRATE_KINDS) {
    const take = Math.min(Math.max(older, 0), Math.max(left[kind], 0));
    left[kind] -= take;
    older -= take;
  }
  return {
    mini: Math.max(0, left.mini),
    core: Math.max(0, left.core),
    xl: Math.max(0, left.xl),
  };
};

/** Every crate waiting, of all kinds. */
export const cratesLeft = (locker: Locker, prints: Prints): number => {
  const left = cratesByKind(locker, prints);
  return left.mini + left.core + left.xl;
};

/** The kind to open when none was picked: the smallest one waiting. */
export const firstWaiting = (
  locker: Locker,
  prints: Prints,
): CrateKind | undefined => {
  const left = cratesByKind(locker, prints);
  return CRATE_KINDS.find((kind) => left[kind] > 0);
};

/** Adds crates of one kind by hand, for testing. */
export const addCrates = (
  locker: Locker,
  count: number,
  kind: CrateKind = 'mini',
): Locker => {
  const bonusBy = locker.bonusBy ?? NO_CRATES;
  return { ...locker, bonusBy: { ...bonusBy, [kind]: bonusBy[kind] + count } };
};

/** The locker after one more crate of `kind` was opened into `item`. */
export const withOpened = (
  locker: Locker,
  kind: CrateKind,
  item: Item,
): Locker => {
  const openedBy = locker.openedBy ?? NO_CRATES;
  return {
    ...locker,
    opened: locker.opened + 1,
    openedBy: { ...openedBy, [kind]: openedBy[kind] + 1 },
    items: [...locker.items, item],
  };
};

/**
 * A fresh item id. A page served over plain http on a LAN has no
 * `crypto.randomUUID`, so the dice are the fallback there.
 */
const uidOf = (random: () => number): string => {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- absent outside a secure context
  if (globalThis.crypto?.randomUUID !== undefined) {
    return globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 10);
  }
  return Math.floor(random() * 2 ** 48)
    .toString(36)
    .padStart(10, '0');
};

/**
 * Opens one crate. Answers the new locker and the item it dropped, or
 * undefined when there is no crate to open.
 */
export const openCrate = (
  locker: Locker,
  prints: Prints,
  now: string,
  random: () => number = Math.random,
  /** A set outcome instead of the dice, from the test tools. */
  rigged?: { readonly hat: Hat; readonly variant: Variant },
  /** Which kind to open; the smallest one waiting when not given. */
  kind?: CrateKind,
): { locker: Locker; item: Item; hat: Hat; kind: CrateKind } | undefined => {
  const chosen = kind ?? firstWaiting(locker, prints);
  if (chosen === undefined || cratesByKind(locker, prints)[chosen] <= 0) {
    return undefined;
  }
  const crate = CRATES[chosen];
  const hat = rigged?.hat ?? rollHat(random, crate.tiers);
  const variant = rigged?.variant ?? rollVariant(random, crate.variants);
  const item: Item = {
    uid: uidOf(random),
    hat: hat.id,
    got: now,
    crate: chosen,
    ...(variant === 'normal' ? {} : { variant }),
  };
  return { locker: withOpened(locker, chosen, item), item, hat, kind: chosen };
};

/**
 * Puts an item on a printer, or takes the printer's hat off when `uid` is
 * undefined. An item is on one printer at a time, so it leaves any printer
 * that wore it before.
 */
export const wear = (
  locker: Locker,
  deviceId: string,
  uid: string | undefined,
): Locker => {
  const worn: Record<string, string> = {};
  for (const [device, item] of Object.entries(locker.worn)) {
    if (device !== deviceId && item !== uid) worn[device] = item;
  }
  if (uid !== undefined && locker.items.some((item) => item.uid === uid)) {
    worn[deviceId] = uid;
  }
  return { ...locker, worn };
};

/** The item a printer wears, if any. */
export const itemOn = (locker: Locker, deviceId: string): Item | undefined => {
  const uid = locker.worn[deviceId];
  if (uid === undefined) return undefined;
  return locker.items.find((candidate) => candidate.uid === uid);
};

/** The hat a printer wears, if any. */
export const hatOn = (locker: Locker, deviceId: string): Hat | undefined => {
  const item = itemOn(locker, deviceId);
  return item === undefined ? undefined : hatById(item.hat);
};

/** The variant of the hat a printer wears; Normal when it wears none. */
export const variantOn = (locker: Locker, deviceId: string): Variant =>
  variantOf(itemOn(locker, deviceId)?.variant);

/** The printer an item is on, if any. */
export const wornBy = (locker: Locker, uid: string): string | undefined =>
  Object.entries(locker.worn).find(([, item]) => item === uid)?.[0];

/**
 * Which item to put on a printer when a person picks a hat in one variant:
 * the one it already wears, else one no printer wears, else the first (which
 * then moves over from the printer that wore it).
 */
export const itemToWear = (
  locker: Locker,
  deviceId: string,
  stack: { readonly items: readonly Item[] },
): Item | undefined => {
  const current = locker.worn[deviceId];
  return (
    stack.items.find((item) => item.uid === current) ??
    stack.items.find((item) => wornBy(locker, item.uid) === undefined) ??
    stack.items[0]
  );
};

/** One row of the inventory: a hat in one variant, how many, and its items. */
export interface Stack {
  readonly hat: Hat;
  readonly variant: Variant;
  readonly items: readonly Item[];
}

/** The inventory grouped by hat, rarest first, then in catalogue order. */
export const stacksOf = (locker: Locker): readonly Stack[] => {
  const byKey = new Map<string, Item[]>();
  for (const item of locker.items) {
    const key = `${item.hat}:${variantOf(item.variant)}`;
    const list = byKey.get(key) ?? [];
    list.push(item);
    byKey.set(key, list);
  }
  const stacks: Stack[] = [];
  for (const items of byKey.values()) {
    const first = items[0];
    const hat = first === undefined ? undefined : hatById(first.hat);
    if (first !== undefined && hat !== undefined) {
      stacks.push({ hat, variant: variantOf(first.variant), items });
    }
  }
  // Rarest tier first; within a tier, Ultraglow before Foil before Normal.
  const rank = (stack: Stack) =>
    TIERS.indexOf(stack.hat.tier) * 3 +
    ['normal', 'foil', 'ultraglow'].indexOf(stack.variant);
  return stacks.sort((a, b) => rank(b) - rank(a));
};

/** The variants a person owns of one hat, for the collection. */
export const variantsOwned = (
  locker: Locker,
  hatId: string,
): ReadonlySet<Variant> =>
  new Set(
    locker.items
      .filter((item) => item.hat === hatId)
      .map((item) => variantOf(item.variant)),
  );

/** How many different hats a person has found. */
export const discovered = (locker: Locker): number =>
  new Set(locker.items.map((item) => item.hat).filter((id) => hatById(id)))
    .size;
