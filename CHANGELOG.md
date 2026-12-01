# Changelog

What an operator sees change when they upgrade Printer Hats, newest release
first. `version:` in `module.yaml` is the newest heading below.

## 1.0.1 - 2026-12-01

### Fixed

- On a server with no record store (`resources.db`), crates open again. The hats are kept in the browser instead, and the **Printer Hats** page says so. When the server gets a record store later, the hats move onto it by themselves.

## 1.0.0 - 2026-11-26

### Added

- Every print that finishes earns a crate, sized by how long it took: a MINI crate under 1 hour, a CORE One crate up to 1 day, an XL crate over 1 day. Bigger crates have better odds.
- 144 hats in Prusament colours, in six rarities from Common to the one Mythic hat, the Gentleman's Grey Flat Cap. Any hat can also come out Foil or Ultraglow.
- The **Printer Hats** page: open crates with a slot-machine reel or a shaking crate, with sound, and an opening that grows with the hat's rarity. Put hats on printers by clicking a printer, then a hat. Browse the inventory and the collection.
- Printers wear their hats under the printer's header, at the end of each printer in the listing and on each printer's card. **Change hat** in a printer's menu opens its wardrobe.
- The **Hat parade** dashboard card.
- Needs a record store (`resources.db`) on the server to save each person's hats.
