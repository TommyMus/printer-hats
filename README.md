# Printer Hats

A Prusa Connect Local module for hats, like the hats in Team Fortress 2.

- Every print that **finishes** earns a **crate**. Failed and cancelled prints don't count.
- Everyone starts with **3 welcome crates**.
- Opening a crate gives one random **hat**. There are **144 hats**: 24 shapes, each in 4 colours plus a Gold and a Galaxy version.
- Hats go into your **inventory**. You can put a hat on a printer, and it then shows on that printer around the app.
- Every colour is a real Prusament colour (Prusa Orange, Jet Black, Ms. Pink, Galaxy Purple, Oh My Gold…), using the hex codes Prusa publishes.
- **The Gentleman's Grey Flat Cap** is the rarest hat of all: about 1 in 830 MINI crates, and better odds in bigger crates.

![The locker page](docs/screenshot-locker.png)

## Crate types

The longer the print, the better the crate. Each is named after a Prusa printer, and its picture is on the crate:

| Crate | Earned by a finished print of | Bands |
|---|---|---|
| **MINI crate** | under 1 hour | Prusa Orange |
| **CORE One crate** | 1 hour up to 1 day | silver |
| **XL crate** | over 1 day | gold |

A print's length is from when it started to when it ended, as Connect Local recorded them. Connect Local records the start as when it first saw the print, so a print that began while the server was off counts as shorter. Everyone starts with 2 MINI crates and 1 CORE One crate. Pick a crate type above the Open button.

Chance of each tier, per crate:

| Tier | MINI | CORE One | XL |
|---|---|---|---|
| Common | 55.2% | 36.6% | 16.3% |
| Uncommon | 24.8% | 30% | 30% |
| Rare | 12% | 19.8% | 27% |
| Epic | 5.4% | 9% | 17.6% |
| Legendary | 2.5% | 4.3% | 8.5% |
| Mythic | 0.12% | 0.3% | 0.6% |
| Foil | 4.5% | 6.5% | 8.5% |
| Ultraglow | 0.5% | 0.7% | 1.1% |

In every crate, the Gentleman's Grey Flat Cap stays the rarest single hat. The odds are in `ui/src/hats/crates.ts`.

Crates opened with versions before 0.8.0 didn't have a type. They are counted against MINI crates first, then CORE One, so nothing is lost or doubled.

## Foil and Ultraglow

On top of the hat, every crate rolls a variant:

| Variant | Chance | Look |
|---|---|---|
| Normal | 95.6% | the plain hat |
| **Foil** | 4% (1 in 25) | a rainbow sheen sweeps across the hat |
| **Ultraglow** | 0.4% (1 in 250) | the sheen, plus a strong glow in the tier's colour that pulses |

Any hat can be Foil or Ultraglow, even a Common. An Ultraglow Gentleman's Grey Flat Cap is 1 in 250,000 crates. Variants show everywhere the hat does, get their own label and inventory stack, and get an extra sound and rainbow sparks when revealed. The Collection marks which variants you own of each hat.

## Rarity

| Tier | Chance per crate | Hats | What's in it |
|---|---|---|---|
| Common | 58% | 24 | Beanies, caps, party hats, hard hats, berets, bucket hats |
| Uncommon | 24.8% | 38 | Bowlers, fedoras, cowboy hats, chef's toques, Santa hats… plus Gold Commons |
| Rare | 10.5% | 38 | Top hats, wizard and witch hats, tricornes, Viking helmets… plus Gold Uncommons and Galaxy Commons |
| Epic | 4.5% | 29 | Crowns, halos, spool hats, flat caps (not grey)… plus more Gold and Galaxy hats |
| Legendary | 2.1% | 14 | The Gold and Galaxy versions of the Epic and Rare shapes |
| **Mythic** | **0.1%** | **1** | **The Grey Flat Cap** |

How a crate is rolled: first the tier is picked using the chances above, then one hat from that tier, with every hat in the tier equally likely. The weights are set so that each Legendary hat (1 in about 670) is still more common than the Grey Flat Cap. A test checks that.

The full catalogue: [docs/hat-catalogue.png](docs/hat-catalogue.png).

## Where hats show up

Printers are drawn with the app's own picture of each model (CORE One, XL, MK4S, MINI and the rest), with the hat sitting on the picture's top edge. Where each model's top edge is was measured from the artwork (`ui/src/hats/printer-fit.ts`, made by `ui/scripts/measure-printers.py`).

| Place in the app | What it shows |
|---|---|
| **Printer Hats** page (sidebar) | Crates and the Open button; your printers (click one to open its wardrobe, then click a hat to put it on); your inventory; the Collection |
| After opening a crate | Your printers as little pictures: click one to put the new hat on it |
| A printer's page, under the header | The printer in its hat, the hat's name and tier, and a Change hat link |
| The end of each printer row in the listing | A small picture of the printer in its hat |
| Each printer card | The hat's name in its tier colour |
| A printer's action menu | **Change hat**, which opens the locker with that printer's wardrobe open |
| Dashboards | The **Hat parade** card: your printers in their hats, plus crates waiting |

### Places a module can't reach

Some printer pictures are drawn by Connect Local itself: the **Overview** dashboard's printer card, the picture in the printer list and the big picture on a printer's page. Connect Local doesn't give modules a way to draw on those, so the hat can't appear there yet. That needs a small change to Connect Local's core code: a new spot on top of the printer picture where modules can draw, told which printer it is. With that change, Printer Hats could put hats on every printer picture in the app. Until then, use the **Hat parade** dashboard card to show hats on a dashboard.

## Opening a crate

There are two opening styles. Switch between them with **Spinner / Shake** in the corner of the crate box. The choice is remembered.

- **Spinner** (the default): a slot-machine reel of hats runs past a marker and slowly settles on your prize. The clicks slow down with the reel. Rarer hats spin longer (3.8 s for a Common up to 7.8 s for the Gentleman's Grey Flat Cap), and Epic and rarer get a rumble underneath. Now and then a Legendary or Mythic stops one tile past your prize, just to tease.
- **Shake**: the crate shakes harder and longer the rarer the hat.

Both end with a reveal sized to the tier: a small pop for a Common, more sparks as the tier rises, a flash from Epic, a shudder and a fanfare for Legendary and Mythic. Foil and Ultraglow add their own sound and rainbow sparks. The sounds are made in the browser, so there are no audio files. A **Sound on/off** button sits in the corner. People who have asked their computer for less motion get the sound and the hat without the movement.

From Rare up, each tier adds a new kind of effect on top of the one below:

| Tier | Extra show |
|---|---|
| Rare | Light rays turn behind the hat |
| Epic | + a shockwave ring, and the crate box glows in purple |
| Legendary | + bigger rays, two shockwaves, confetti over the box, and a **Legendary!** banner sweeps across it |
| Mythic | + the whole screen: the page dims, a giant spotlight turns, **MYTHIC** zooms in with the hat's name, and confetti rains over everything |

On the Spinner, the marker starts to glow in the tier's colour as the reel slows down on a Rare or rarer hat.

The extra show is in `ui/src/fx/showtime.ts`. The timings are in `ui/src/fx/tiers.ts`, the sounds in `ui/src/fx/sound.ts` and the reel in `ui/src/view/reel.svelte`.

### Test tools (hidden)

The test tools are hidden. **Click the big crate picture five times quickly** to show them at the very bottom of the Printer Hats page, and five more times to hide them again.

- **Add 5 MINI / CORE One / XL crates** gives you crates of that type without printing.
- **Next crate** sets what the next crate gives, for debugging and for recording a reveal (marketing clips, screenshots). Search for any hat, pick Normal, Foil or Ultraglow, then open a crate as usual: you get exactly that, with the full reel or shake and the reveal of its tier. It's set for one crate only and isn't saved.

To remove the test tools completely before sharing the module, set `TEST_TOOLS` and `RIG_TOOLS` to `false` in `ui/src/test-tools.ts` and rebuild.

## Good to know

- **How the locker is saved.** Connect Local keeps each saved piece of module data to 4 KB. So Printer Hats splits the locker into small pages (`ui/src/domain/codec.ts`), and a locker can hold thousands of hats. Lockers saved by older versions are read and converted automatically.

- **The server needs a record store.** Modules save their data in it, and a server set up by the first-run wizard has none. Without one, Printer Hats shows a red notice and won't open crates. Add this to `config/config.yaml` (create the file if it's missing), then restart the server:
  ```yaml
  resources:
    db:
      main:
        type: sqlite
        config:
          path: config/config.d/state.db
  ```

- **Each person has their own locker.** A module with no server part saves its data in the module store, which the core keeps **per signed-in person**. Hats you put on a printer are only seen by you. Making it shared across the whole server (one locker for the workshop, or hats everyone sees) would need a small Go server part. That's a possible next version.
- Crates count prints that finish **after** you first open the locker, plus the 3 welcome crates.
- The count refreshes by itself when a print ends.

## What's in this folder

```
printer-hats/
├── module.yaml              the manifest: name, version, and every place the module draws
├── CHANGELOG.md             what changed in each version
├── Makefile                 make check / make release
├── .github/workflows/       CI on every push, and publishing to the Plugin Marketplace
├── docs/                    screenshots and the hat catalogue picture
└── ui/
    ├── src/
    │   ├── index.ts         the entry: registers every slot
    │   ├── page.svelte      the Printer Hats page
    │   ├── device-*.svelte  the header, row and card pieces
    │   ├── parade-card.svelte   the dashboard card
    │   ├── hats/catalogue.ts    ALL 144 hats, tiers and drop chances: edit here
    │   ├── hats/crates.ts   the MINI, CORE One and XL crates and their odds
    │   ├── hats/art.ts      the drawing of every hat shape (SVG)
    │   ├── domain/locker.ts crates, opening, wearing (plain logic, tested)
    │   ├── data/locker.svelte.ts  saving the locker and counting finished prints
    │   └── locales/en.json  every piece of text, ready to translate
    └── scripts/hat-sheet.ts draws the catalogue picture
```

## Install it

**From the Plugin Marketplace** (once it's published): open **Extensions** in Connect Local, find **Printer Hats**, and click Install.

**From a release folder** (step by step):

1. Build it (see below), or download a release. Copy the `release` folder to the computer running the server, for example as `/srv/modules/printer-hats`.
2. Stop the server, then run:
   ```sh
   prusa-connect module add github.com/tommymus/printer-hats@1.0.0 -from /srv/modules/printer-hats -approve
   ```
3. Start the server again and reload the web app. **Printer Hats** appears in the sidebar.

To remove it later: `prusa-connect module remove github.com/tommymus/printer-hats`.

## Change it and rebuild (step by step)

You need Git, Node 22, pnpm and `make`.

1. Get the code: `git clone https://github.com/TommyMus/printer-hats` and `cd printer-hats`.
2. `make core` once. It downloads Prusa Connect into `.core/` and builds the two libraries the module builds against.
3. `make check` runs lint, formatting, the type check and the tests (in Chromium).
4. `make release` writes the installable module to `release/`.
5. Raise `version` in `module.yaml`, add a heading for it to `CHANGELOG.md`, and install again.

To build against a newer Connect Local, raise `CORE_REF` in the `Makefile` and `core-ref` in `.github/workflows/release.yml`, raise `require.core` in `module.yaml`, then `rm -rf .core && make core`.

### Adding or changing hats

- **A new colour of an existing shape:** add it to that shape's `colours` list in `hats/catalogue.ts`, and add the colour's name to `locales/en.json` if it's new.
- **A new shape:** add its id to `ShapeId`, draw it in `DRAW` in `hats/art.ts` (the box is 40 wide, the brim sits at y = 15, centred on x = 20), add it to `SHAPES` with its tier, and add its name to `locales/en.json`.
- Then run `npx tsx scripts/hat-sheet.ts` from `ui/` to redraw the catalogue picture and check how it looks.
- **Never rename a hat id** (`<shape>-<colour>`). People's inventories store those ids.

![Opening a crate](docs/screenshot-reveal.png)
