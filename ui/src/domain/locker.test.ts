import { describe, expect, it } from 'vitest';

import { hatById } from '../hats/catalogue';

import {
  addCrates,
  cratesByKind,
  cratesLeft,
  discovered,
  hatOn,
  itemToWear,
  newLocker,
  openCrate,
  parseLocker,
  stacksOf,
  variantsOwned,
  wear,
  WELCOME_CRATES,
  wornBy,
} from './locker';

const NOW = '2026-11-24T12:00:00.000Z';
const always = (value: number) => () => value;

describe('crates', () => {
  it('starts with the welcome crates and adds one per finished print', () => {
    const locker = newLocker(NOW);
    expect(cratesLeft(locker, 0)).toBe(WELCOME_CRATES);
    expect(cratesLeft(locker, 4)).toBe(WELCOME_CRATES + 4);
  });

  it('opens a crate into one item and counts it opened', () => {
    const opened = openCrate(newLocker(NOW), 0, NOW, always(0));
    expect(opened?.locker.opened).toBe(1);
    expect(opened?.locker.items).toHaveLength(1);
    expect(opened?.locker.items[0]?.hat).toBe(opened?.hat.id);
    expect(cratesLeft(opened!.locker, 0)).toBe(WELCOME_CRATES - 1);
  });

  it('opens nothing when no crate is left', () => {
    let locker = newLocker(NOW);
    for (let i = 0; i < WELCOME_CRATES; i += 1) {
      locker = openCrate(locker, 0, NOW, Math.random)!.locker;
    }
    expect(openCrate(locker, 0, NOW)).toBeUndefined();
    expect(openCrate(locker, 1, NOW)).toBeDefined();
  });
});

describe('variants on items', () => {
  it('saves a Foil or Ultraglow roll on the item, and nothing for Normal', () => {
    const normal = openCrate(newLocker(NOW), 0, NOW, always(0))!;
    expect(normal.item.variant).toBeUndefined();
    const ultra = openCrate(newLocker(NOW), 0, NOW, always(0.9999))!;
    expect(ultra.item.variant).toBe('ultraglow');
  });

  it('keeps a Foil hat in its own stack beside the Normal one', () => {
    const first = openCrate(newLocker(NOW), 0, NOW, always(0))!;
    const foil = {
      ...first.locker,
      items: [
        ...first.locker.items,
        { ...first.item, uid: 'x', variant: 'foil' as const },
      ],
    };
    expect(
      stacksOf(foil)
        .map((stack) => stack.variant)
        .sort(),
    ).toEqual(['foil', 'normal']);
    expect(variantsOwned(foil, first.item.hat)).toEqual(
      new Set(['normal', 'foil']),
    );
  });
});

describe('picking which item to wear', () => {
  it('prefers the one already worn, then a free one, then moves one over', () => {
    let locker = newLocker(NOW);
    const items = [
      { uid: 'a', hat: 'beanie-red', got: NOW },
      { uid: 'b', hat: 'beanie-red', got: NOW },
    ];
    locker = { ...locker, items };
    const stack = { items };
    expect(itemToWear(locker, 'mk4', stack)?.uid).toBe('a');
    locker = wear(locker, 'xl', 'a');
    expect(itemToWear(locker, 'mk4', stack)?.uid).toBe('b');
    locker = wear(locker, 'mk4', 'b');
    expect(itemToWear(locker, 'mk4', stack)?.uid).toBe('b');
    expect(itemToWear(locker, 'mini', stack)?.uid).toBe('a');
  });
});

describe('a set outcome', () => {
  it('gives exactly the hat and variant asked for', () => {
    const hat = hatById('flat-cap-grey')!;
    const opened = openCrate(newLocker(NOW), 0, NOW, always(0), {
      hat,
      variant: 'ultraglow',
    })!;
    expect(opened.hat.id).toBe('flat-cap-grey');
    expect(opened.item.variant).toBe('ultraglow');
    expect(opened.locker.opened).toBe(1);
  });
});

describe('crate kinds in the locker', () => {
  it('counts each kind on its own', () => {
    const locker = newLocker(NOW);
    expect(cratesByKind(locker, { mini: 4, core: 2, xl: 1 })).toEqual({
      mini: 6,
      core: 3,
      xl: 1,
    });
  });

  it('opens the kind asked for, records it, and uses up that kind', () => {
    const opened = openCrate(
      newLocker(NOW),
      { mini: 0, core: 0, xl: 1 },
      NOW,
      always(0),
      undefined,
      'xl',
    )!;
    expect(opened.kind).toBe('xl');
    expect(opened.item.crate).toBe('xl');
    expect(cratesByKind(opened.locker, { mini: 0, core: 0, xl: 1 }).xl).toBe(0);
    expect(
      openCrate(
        opened.locker,
        { mini: 0, core: 0, xl: 1 },
        NOW,
        always(0),
        undefined,
        'xl',
      ),
    ).toBeUndefined();
  });

  it('counts crates opened before kinds against MINI first, then CORE One', () => {
    // An old locker: 3 welcome + 5 prints, 6 opened, kinds unknown.
    const old = { ...newLocker(NOW), opened: 6 };
    // The same 5 prints, now known to be 2 short and 3 long.
    expect(cratesByKind(old, { mini: 2, core: 3, xl: 0 })).toEqual({
      mini: 0,
      core: 2,
      xl: 0,
    });
  });

  it('adds test crates of one kind, and reads old test crates as MINI', () => {
    expect(cratesByKind(addCrates(newLocker(NOW), 5, 'xl'), 0).xl).toBe(5);
    expect(cratesByKind({ ...newLocker(NOW), bonus: 4 }, 0).mini).toBe(6);
  });
});

describe('test crates', () => {
  it('adds crates on top of the welcome crates and the prints', () => {
    const locker = addCrates(addCrates(newLocker(NOW), 5), 5);
    expect(cratesLeft(locker, 1)).toBe(WELCOME_CRATES + 10 + 1);
  });
});

describe('wearing hats', () => {
  const twoHats = () => {
    const first = openCrate(newLocker(NOW), 0, NOW, always(0.1))!;
    const second = openCrate(first.locker, 0, NOW, always(0.2))!;
    return { locker: second.locker, a: first.item.uid, b: second.item.uid };
  };

  it('puts a hat on a printer and reads it back', () => {
    const { locker, a } = twoHats();
    const worn = wear(locker, 'mk4', a);
    expect(hatOn(worn, 'mk4')?.id).toBe(locker.items[0]?.hat);
    expect(wornBy(worn, a)).toBe('mk4');
  });

  it('moves a hat rather than copying it to a second printer', () => {
    const { locker, a } = twoHats();
    const moved = wear(wear(locker, 'mk4', a), 'xl', a);
    expect(hatOn(moved, 'mk4')).toBeUndefined();
    expect(wornBy(moved, a)).toBe('xl');
  });

  it('takes a hat off with undefined, and ignores an item not owned', () => {
    const { locker, a } = twoHats();
    expect(
      hatOn(wear(wear(locker, 'mk4', a), 'mk4', undefined), 'mk4'),
    ).toBeUndefined();
    expect(wear(locker, 'mk4', 'nope').worn).toEqual({});
  });
});

describe('reading the store', () => {
  it('reads what it wrote and refuses a broken record', () => {
    const locker = newLocker(NOW);
    expect(parseLocker(JSON.stringify(locker))).toEqual({
      ...locker,
      bonus: 0,
    });
    expect(parseLocker('not json')).toBeUndefined();
    expect(parseLocker('{"since":1}')).toBeUndefined();
    expect(parseLocker(undefined)).toBeUndefined();
  });

  it('groups duplicates and counts each hat found once', () => {
    let locker = newLocker(NOW);
    for (let i = 0; i < 3; i += 1) {
      locker = openCrate(locker, 0, NOW, always(0))!.locker;
    }
    expect(stacksOf(locker)).toHaveLength(1);
    expect(stacksOf(locker)[0]?.items).toHaveLength(3);
    expect(discovered(locker)).toBe(1);
  });
});
