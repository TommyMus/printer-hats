<script lang="ts">
  // The Printer Hats page: open crates, put hats on printers, and browse the
  // inventory and the whole collection.
  import {
    Alert,
    AlertDescription,
    Button,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    PageHeader,
  } from '@prusa/connect-ui/primitives';
  import { formatNumber } from '@prusa/connect-ui/i18n';
  import { onMount, tick } from 'svelte';

  import {
    burst,
    centreOf,
    flash,
    popHat,
    quake,
    reduceMotion,
    shakeCrate,
  } from './fx/motion';
  import { buildReel, type ReelTile } from './fx/reel';
  import {
    playBuildUp,
    playReelRumble,
    playReelTick,
    playReveal,
    playVariant,
    unlock,
  } from './fx/sound';
  import { showtime } from './fx/showtime';
  import { TIER_FX } from './fx/tiers';
  import { type Variant, variantOdds, variantOf } from './hats/variants';
  import Reel from './view/reel.svelte';
  import { type Drawn, lockerOf } from './data/locker.svelte';
  import { CRATE_KINDS, type CrateKind, CRATES } from './hats/crates';
  import { RIG_TOOLS, TEST_CRATES, TEST_TOOLS } from './test-tools';
  import RigPanel from './view/rig-panel.svelte';
  import {
    discovered,
    itemToWear,
    stacksOf,
    variantsOwned,
    wornBy,
  } from './domain/locker';
  import { type Hat, HATS, oddsOf, type Tier, TIERS } from './hats/catalogue';
  import { heldHost } from './host';
  import Crate from './view/crate.svelte';
  import HatArt from './view/hat-art.svelte';
  import PrinterArt from './view/printer-art.svelte';
  import { hatName, tierColour, tierName, variantName } from './view/names';

  const host = heldHost();
  const t = host.t;
  const locker = lockerOf(host);

  const printers = $derived(
    [...host.fleet.devices].sort((a, b) => a.name.localeCompare(b.name)),
  );
  const nameOf = (deviceId: string) =>
    host.fleet.device(deviceId)?.name ?? deviceId;

  const stacks = $derived(stacksOf(locker.locker));
  const found = $derived(discovered(locker.locker));
  const owned = $derived(new Set(locker.locker.items.map((item) => item.hat)));

  let view = $state<'inventory' | 'collection'>('inventory');
  /** The printer the address named, from a card's "Change hat" link. */
  let focus = $state<string | undefined>(undefined);
  /** The wardrobe's grid of hats. */
  const WARDROBE_COLUMNS = 'repeat(auto-fill, minmax(6.5rem, 1fr))';

  /** The printer whose wardrobe is open below the printers. */
  let selected = $state<string | undefined>(undefined);
  const chosen = $derived(
    selected === undefined ? undefined : host.fleet.device(selected),
  );

  // Svelte sets an element reference to null, not undefined, when the
  // element leaves the page, so every check below names both.
  let crateElement = $state<HTMLElement | null | undefined>(undefined);
  let opening = $state(false);
  let revealed = $state<Drawn | undefined>(undefined);

  /** The crate kind the person picked to open next. */
  let picked = $state<CrateKind | undefined>(undefined);
  /**
   * The kind the Open button opens: the one picked while it has crates, or
   * else the smallest kind that has any.
   */
  const kind = $derived.by((): CrateKind => {
    const left = locker.cratesByKind;
    if (picked !== undefined && left[picked] > 0) return picked;
    return CRATE_KINDS.find((each) => left[each] > 0) ?? picked ?? 'mini';
  });
  let wearOn = $state<string>('');

  onMount(() => {
    const printer = new URLSearchParams(window.location.search).get('printer');
    if (printer !== null && printer !== '') {
      focus = printer;
      selected = printer;
      void tick().then(() => {
        document
          .getElementById(`hat-printer-${printer}`)
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    }
  });

  /** The test tools stay hidden until the crate is clicked five times quickly. */
  let toolsOpen = $state(false);
  let crateClicks: number[] = [];
  const crateClicked = () => {
    if (!TEST_TOOLS && !RIG_TOOLS) return;
    const now = performance.now();
    crateClicks = [...crateClicks.filter((at) => now - at < 2000), now];
    if (crateClicks.length >= 5) {
      crateClicks = [];
      toolsOpen = !toolsOpen;
    }
  };

  /** The card the crate sits in: sparks and flashes are drawn over it. */
  let stage = $state<HTMLElement | null | undefined>(undefined);
  let hatElement = $state<HTMLElement | null | undefined>(undefined);
  /** The reel while it runs; undefined when the crate is shown instead. */
  let reelTiles = $state<readonly ReelTile[] | undefined>(undefined);
  let reel = $state<
    | {
        spin: (
          ms: number,
          accent: string | undefined,
          onTick: () => void,
        ) => Promise<void>;
      }
    | undefined
  >(undefined);

  /** The colour the reel's marker glows as a Rare or rarer hat lands. */
  const charged = (tier: Tier): string | undefined =>
    TIERS.indexOf(tier) >= TIERS.indexOf('rare') ? tierColour(tier) : undefined;

  /**
   * Opens one crate: rolls the hat first, so the shake, the sound and the
   * reveal all fit its tier, then saves it once the hat is on screen.
   */
  const open = async () => {
    if (opening || locker.crates <= 0 || locker.cannotSave) return;
    // The browser allows sound only from the click itself, before any wait.
    if (locker.sound) unlock();
    opening = true;
    revealed = undefined;
    try {
      const drawn = locker.draw(kind);
      if (drawn === undefined) return;
      const { tier } = drawn.hat;
      const variant = variantOf(drawn.item.variant);
      const colour = tierColour(tier);
      if (locker.style === 'spinner' && !reduceMotion()) {
        // The slot machine: the reel runs past hats and settles on this one.
        reelTiles = buildReel({ hat: drawn.hat, variant });
        await tick();
        const spinMs = TIER_FX[tier].spinMs;
        if (locker.sound) playReelRumble(tier, spinMs);
        await reel?.spin(spinMs, charged(tier), () => {
          if (locker.sound) playReelTick();
        });
        // A beat on the prize before the reveal.
        await new Promise((done) => setTimeout(done, 550));
        reelTiles = undefined;
      } else {
        // "Open another" swaps the crate back in; wait for it to be drawn.
        await tick();
        if (locker.sound) playBuildUp(tier);
        const crate = crateElement;
        if (crate?.isConnected === true && !reduceMotion()) {
          await shakeCrate(crate, tier, colour);
        }
      }
      locker.keep(drawn);
      revealed = drawn;
      wearOn = focus ?? '';
      if (locker.sound) {
        playReveal(tier);
        playVariant(variant, TIER_FX[tier].shakeMs / 2000);
      }
      await tick();
      if (!reduceMotion()) {
        if (hatElement !== undefined && hatElement !== null) {
          popHat(hatElement, tier);
        }
        if (stage !== undefined && stage !== null) {
          const from =
            hatElement === undefined || hatElement === null
              ? { x: stage.clientWidth / 2, y: stage.clientHeight / 2 }
              : centreOf(hatElement, stage);
          burst(stage, tier, colour, from);
          flash(stage, tier, colour, from);
          if (variant !== 'normal') {
            // A rainbow burst on top for a Foil or Ultraglow hat.
            const big = variant === 'ultraglow' ? 60 : 24;
            for (const tint of ['#ff3ea5', '#ffe14d', '#3dffb5', '#3fa9ff']) {
              burst(stage, tier, tint, from, big / 4);
            }
          }
          quake(stage.parentElement ?? stage, tier);
          // The extra show for Rare and up: rays, shockwaves, a glowing
          // box, confetti, a banner and, for the rarest, the whole screen.
          const box = stage.parentElement ?? stage;
          showtime({
            tier,
            stage,
            card: box.parentElement ?? box,
            from,
            colour,
            bannerText: t('hats.show.banner', { tier: tierName(t, tier) }),
            title: tierName(t, tier).toUpperCase(),
            name: hatName(t, drawn.hat, variant),
          });
        }
      }
    } finally {
      opening = false;
    }
  };

  const putOn = (deviceId: string) => {
    if (revealed === undefined || deviceId === '') return;
    locker.wear(deviceId, revealed.item.uid);
    wearOn = deviceId;
  };

  /** "1 in N" for a hat and variant out of one kind of crate. */
  const odds = (hat: Hat, variant: Variant, from: CrateKind) =>
    formatNumber(
      Math.round(
        1 /
          (oddsOf(hat, CRATES[from].tiers) *
            variantOdds(variant, CRATES[from].variants)),
      ),
    );
</script>

{#snippet variantChip(variant: Variant)}
  {#if variant !== 'normal'}
    <span
      class="rounded-sm px-1.5 py-px text-xs font-semibold text-black"
      style:background-image={variant === 'ultraglow'
        ? 'linear-gradient(90deg, #ff3ea5, #ffe14d, #3dffb5, #3fa9ff, #c04dff)'
        : 'linear-gradient(90deg, #e5e7eb, #fbcfe8, #bae6fd, #e5e7eb)'}
      style:box-shadow={variant === 'ultraglow' ? '0 0 8px #c04dff' : undefined}
      >{variantName(t, variant)}</span
    >
  {/if}
{/snippet}

{#snippet tierLabel(hat: Hat)}
  <span class="text-xs font-semibold" style:color={tierColour(hat.tier)}
    >{tierName(t, hat.tier)}</span
  >
{/snippet}

<div class="flex flex-col gap-6">
  <PageHeader title={t('hats.page.title')} />
  <p class="text-sm text-muted-foreground">{t('hats.page.intro')}</p>

  <Card>
    <CardContent
      class="relative flex flex-col items-center gap-4 overflow-hidden pt-14 pb-6 sm:flex-row sm:flex-wrap sm:items-center"
    >
      <!-- Sparks and flashes are drawn into this layer, over the card. -->
      <div
        bind:this={stage}
        class="pointer-events-none absolute inset-0"
        aria-hidden="true"
      ></div>
      <div class="absolute end-3 top-3 flex items-center gap-1">
        <div
          class="flex items-center rounded-md border p-0.5"
          role="group"
          aria-label={t('hats.style.label')}
        >
          <Button
            size="sm"
            variant={locker.style === 'spinner' ? 'secondary' : 'ghost'}
            aria-pressed={locker.style === 'spinner'}
            disabled={opening}
            onclick={() => (locker.style = 'spinner')}
            >{t('hats.style.spinner')}</Button
          >
          <Button
            size="sm"
            variant={locker.style === 'shake' ? 'secondary' : 'ghost'}
            aria-pressed={locker.style === 'shake'}
            disabled={opening}
            onclick={() => (locker.style = 'shake')}
            >{t('hats.style.shake')}</Button
          >
        </div>
        <Button
          size="sm"
          variant="ghost"
          aria-pressed={locker.sound}
          onclick={() => (locker.sound = !locker.sound)}
          >{locker.sound ? t('hats.sound.on') : t('hats.sound.off')}</Button
        >
      </div>
      {#if reelTiles !== undefined}
        <div class="w-full" aria-live="polite">
          <Reel bind:this={reel} tiles={reelTiles} />
          <p class="mt-2 text-center text-sm text-muted-foreground">
            {t('hats.crates.opening')}
          </p>
        </div>
      {:else if revealed === undefined}
        <!-- eslint-disable-next-line svelte/no-restricted-html-elements -- the crate picture itself: five quick clicks show or hide the test tools, and it does nothing else -->
        <button
          type="button"
          class="cursor-default border-0 bg-transparent p-0"
          tabindex="-1"
          aria-hidden="true"
          onclick={crateClicked}
        >
          <Crate bind:element={crateElement} {kind} size="7rem" />
        </button>
        <div class="flex flex-col items-center gap-2 sm:items-start">
          <p class="text-lg font-semibold">
            {t('hats.crates.count', { count: locker.crates })}
          </p>
          <!-- One tile per crate kind: pick which one the button opens. -->
          <div
            class="flex flex-wrap gap-2"
            role="group"
            aria-label={t('hats.crates.choose')}
          >
            {#each CRATE_KINDS as each (each)}
              {@const count = locker.cratesByKind[each]}
              <!-- eslint-disable-next-line svelte/no-restricted-html-elements -- a pressable picture tile, which no primitive draws: Button sizes every picture inside it as a small icon -->
              <button
                type="button"
                class={[
                  'flex cursor-pointer items-center gap-2 rounded-md border bg-card px-2 py-1.5 text-start hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  kind === each && 'ring-2 ring-ring',
                  count === 0 && 'opacity-60',
                ]}
                aria-pressed={kind === each}
                onclick={() => {
                  picked = each;
                }}
              >
                <Crate kind={each} size="2.5rem" />
                <span class="flex flex-col leading-tight">
                  <span class="text-sm font-semibold"
                    >{t(`hats.crate.${each}`)}
                    <span class="ms-1 font-normal text-muted-foreground"
                      >{t('hats.inventory.count', { count })}</span
                    ></span
                  >
                  <span class="text-xs text-muted-foreground"
                    >{t(`hats.crate.${each}.rule`)}</span
                  >
                </span>
              </button>
            {/each}
          </div>
          {#if locker.crates === 0}
            <p class="text-sm text-muted-foreground">{t('hats.crates.earn')}</p>
          {/if}
          {#if locker.cannotSave}
            <Alert variant="destructive" class="max-w-prose">
              <AlertDescription>{t('hats.crates.cannotSave')}</AlertDescription>
            </Alert>
          {/if}
          {#if locker.saveFailed}
            <p class="text-sm text-muted-foreground">
              {t('hats.crates.saveFailed')}
            </p>
          {/if}
          {#if locker.failed}
            <p class="text-sm text-muted-foreground">
              {t('hats.crates.unread')}
              <Button variant="link" size="sm" onclick={() => locker.refresh()}
                >{t('hats.crates.retry')}</Button
              >
            </p>
          {/if}
          <Button
            onclick={open}
            disabled={!locker.ready ||
              opening ||
              locker.cratesByKind[kind] <= 0 ||
              locker.cannotSave}
          >
            {opening ? t('hats.crates.opening') : t(`hats.crate.${kind}.open`)}
          </Button>
        </div>
      {:else}
        {@const hat = revealed.hat}
        {@const variant = variantOf(revealed.item.variant)}
        <div
          class="grid size-32 shrink-0 place-items-center rounded-full"
          style:background={`radial-gradient(circle, ${tierColour(hat.tier)}55 0%, transparent 70%)`}
        >
          <span bind:this={hatElement} class="inline-block">
            <HatArt
              {hat}
              {variant}
              printer={false}
              width="7rem"
              height="3.5rem"
            />
          </span>
        </div>
        <div
          class="flex flex-col items-center gap-2 sm:items-start"
          aria-live="polite"
        >
          <span class="text-xs text-muted-foreground"
            >{t('hats.reveal.found')}</span
          >
          <span class="text-xl font-bold" style:color={tierColour(hat.tier)}
            >{hatName(t, hat, variant)}</span
          >
          <span class="flex flex-wrap items-center gap-2 text-sm">
            {@render tierLabel(hat)}
            {@render variantChip(variant)}
            <span class="text-muted-foreground"
              >{t('hats.reveal.odds', {
                odds: odds(hat, variant, revealed.kind),
              })}</span
            >
          </span>
          <span class="text-xs text-muted-foreground"
            >{t('hats.reveal.from', {
              crate: t(`hats.crate.${revealed.kind}`),
            })}</span
          >
          {#if hat.tier === 'mythic'}
            <p class="text-sm italic">{t('hats.flavour.mythic')}</p>
          {/if}
          <div class="flex flex-wrap items-center gap-2">
            {#if printers.length > 0}
              <span class="text-sm text-muted-foreground"
                >{t('hats.reveal.wearOn')}</span
              >
              {#each printers as device (device.id)}
                <!-- eslint-disable-next-line svelte/no-restricted-html-elements -- a pressable picture tile, which no primitive draws: Button sizes every picture inside it as a small icon -->
                <button
                  type="button"
                  class={[
                    'flex cursor-pointer flex-col items-center gap-0.5 rounded-md border bg-card px-2 py-1 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    wearOn === device.id && 'ring-2 ring-ring',
                  ]}
                  aria-pressed={wearOn === device.id}
                  aria-label={t('hats.reveal.wearOnPrinter', {
                    printer: device.name,
                  })}
                  onclick={() => {
                    putOn(device.id);
                  }}
                >
                  <PrinterArt
                    model={device.model}
                    hat={locker.hatOn(device.id)}
                    variant={locker.variantOn(device.id)}
                    width="2.25rem"
                  />
                  <span class="max-w-20 truncate text-xs">{device.name}</span>
                </button>
              {/each}
            {/if}
            {#if locker.crates > 0}
              <Button size="sm" onclick={open}>{t('hats.reveal.again')}</Button>
            {/if}
            <Button
              size="sm"
              variant="ghost"
              onclick={() => (revealed = undefined)}
              >{t('hats.reveal.close')}</Button
            >
          </div>
        </div>
      {/if}
    </CardContent>
  </Card>

  <Card>
    <CardHeader>
      <CardTitle><h2 class="contents">{t('hats.printers.title')}</h2></CardTitle
      >
    </CardHeader>
    <CardContent>
      {#if printers.length === 0}
        <p class="text-sm text-muted-foreground">{t('hats.printers.none')}</p>
      {:else}
        <p class="mb-3 text-sm text-muted-foreground">
          {t('hats.printers.hint')}
        </p>
        <ul
          class="m-0 grid list-none gap-3 p-0"
          style:grid-template-columns="repeat(auto-fill, minmax(10rem, 1fr))"
        >
          {#each printers as device (device.id)}
            {@const hat = locker.hatOn(device.id)}
            {@const variant = locker.variantOn(device.id)}
            <li id={`hat-printer-${device.id}`}>
              <!-- eslint-disable-next-line svelte/no-restricted-html-elements -- a pressable picture tile, which no primitive draws: Button sizes every picture inside it as a small icon -->
              <button
                type="button"
                class={[
                  'flex w-full cursor-pointer flex-col items-center gap-1 rounded-md border bg-card p-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  selected === device.id && 'ring-2 ring-ring',
                ]}
                aria-pressed={selected === device.id}
                onclick={() =>
                  (selected = selected === device.id ? undefined : device.id)}
              >
                <PrinterArt
                  model={device.model}
                  {hat}
                  {variant}
                  width="4.5rem"
                />
                <span class="max-w-full truncate text-sm font-medium"
                  >{device.name}</span
                >
                {#if hat === undefined}
                  <span class="text-xs text-muted-foreground"
                    >{t('hats.printers.bare')}</span
                  >
                {:else}
                  <span class="flex items-center gap-1">
                    {@render tierLabel(hat)}
                    {@render variantChip(variant)}
                  </span>
                {/if}
              </button>
            </li>
          {/each}
        </ul>
        {#if chosen !== undefined}
          {@const wearing = locker.locker.worn[chosen.id]}
          <section
            class="mt-4 rounded-md border p-3"
            aria-label={t('hats.wardrobe.title', { printer: chosen.name })}
          >
            <h3 class="mb-2 text-sm font-semibold">
              {t('hats.wardrobe.title', { printer: chosen.name })}
            </h3>
            {#if stacks.length === 0}
              <p class="text-sm text-muted-foreground">
                {t('hats.inventory.empty')}
              </p>
            {:else}
              <ul
                class="m-0 grid list-none gap-2 p-0"
                style:grid-template-columns={WARDROBE_COLUMNS}
              >
                <li>
                  <!-- eslint-disable-next-line svelte/no-restricted-html-elements -- a pressable picture tile, which no primitive draws: Button sizes every picture inside it as a small icon -->
                  <button
                    type="button"
                    class={[
                      'flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed bg-card p-2 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      wearing === undefined && 'ring-2 ring-ring',
                    ]}
                    aria-pressed={wearing === undefined}
                    onclick={() => {
                      locker.wear(chosen.id, undefined);
                    }}
                  >
                    <span
                      class="grid h-10 place-items-center text-lg"
                      aria-hidden="true">✕</span
                    >
                    <span class="text-xs">{t('hats.printers.bare')}</span>
                  </button>
                </li>
                {#each stacks as stack (`${stack.hat.id}:${stack.variant}`)}
                  {@const on = stack.items.some((item) => item.uid === wearing)}
                  {@const elsewhere = stack.items
                    .map((item) => wornBy(locker.locker, item.uid))
                    .filter((id) => id !== undefined && id !== chosen.id)}
                  {@const name = hatName(t, stack.hat, stack.variant)}
                  <li>
                    <!-- eslint-disable-next-line svelte/no-restricted-html-elements -- a pressable picture tile, which no primitive draws: Button sizes every picture inside it as a small icon -->
                    <button
                      type="button"
                      class={[
                        'relative flex h-full w-full cursor-pointer flex-col items-center gap-1 rounded-md border-2 bg-card p-2 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                        on && 'ring-2 ring-ring',
                      ]}
                      style={`border-color: ${tierColour(stack.hat.tier)}`}
                      aria-pressed={on}
                      title={elsewhere.length === stack.items.length
                        ? `${name} · ${t('hats.inventory.wornBy', { printer: nameOf(elsewhere[0] ?? '') })}`
                        : name}
                      onclick={() => {
                        const item = itemToWear(
                          locker.locker,
                          chosen.id,
                          stack,
                        );
                        if (item !== undefined)
                          locker.wear(chosen.id, item.uid);
                      }}
                    >
                      {#if stack.items.length > 1}
                        <span
                          class="absolute end-1 top-0.5 text-xs font-semibold"
                          >{t('hats.inventory.count', {
                            count: stack.items.length,
                          })}</span
                        >
                      {/if}
                      <HatArt
                        hat={stack.hat}
                        variant={stack.variant}
                        printer={false}
                        width="4rem"
                        height="2.5rem"
                      />
                      <span
                        class="text-xs leading-tight break-words whitespace-normal"
                        >{name}</span
                      >
                    </button>
                  </li>
                {/each}
              </ul>
            {/if}
          </section>
        {/if}
      {/if}
    </CardContent>
  </Card>

  <Card>
    <CardHeader class="flex flex-row flex-wrap items-center gap-2">
      <CardTitle
        ><h2 class="contents">
          {view === 'inventory'
            ? t('hats.inventory.title')
            : t('hats.collection.title')}
        </h2></CardTitle
      >
      <span class="text-sm text-muted-foreground"
        >{t('hats.collection.progress', { found, total: HATS.length })}</span
      >
      <div class="ms-auto flex gap-1">
        <Button
          size="sm"
          variant={view === 'inventory' ? 'secondary' : 'ghost'}
          aria-pressed={view === 'inventory'}
          onclick={() => (view = 'inventory')}>{t('hats.tab.inventory')}</Button
        >
        <Button
          size="sm"
          variant={view === 'collection' ? 'secondary' : 'ghost'}
          aria-pressed={view === 'collection'}
          onclick={() => (view = 'collection')}
          >{t('hats.tab.collection')}</Button
        >
      </div>
    </CardHeader>
    <CardContent>
      {#if view === 'inventory'}
        {#if stacks.length === 0}
          <p class="text-sm text-muted-foreground">
            {t('hats.inventory.empty')}
          </p>
        {:else}
          <ul
            class="m-0 grid list-none gap-3 p-0"
            style:grid-template-columns="repeat(auto-fill, minmax(8rem, 1fr))"
          >
            {#each stacks as stack (`${stack.hat.id}:${stack.variant}`)}
              {@const wearers = stack.items
                .map((item) => wornBy(locker.locker, item.uid))
                .filter((id) => id !== undefined)}
              <li
                class="relative flex flex-col items-center gap-1 rounded-md border-2 p-2 text-center"
                style:border-color={tierColour(stack.hat.tier)}
              >
                {#if stack.items.length > 1}
                  <span class="absolute end-1.5 top-1 text-xs font-semibold"
                    >{t('hats.inventory.count', {
                      count: stack.items.length,
                    })}</span
                  >
                {/if}
                <HatArt
                  hat={stack.hat}
                  variant={stack.variant}
                  printer={false}
                  width="5rem"
                  height="2.5rem"
                />
                <span class="text-xs font-medium"
                  >{hatName(t, stack.hat, stack.variant)}</span
                >
                <span class="flex items-center gap-1">
                  {@render tierLabel(stack.hat)}
                  {@render variantChip(stack.variant)}
                </span>
                {#each wearers as wearer (wearer)}
                  <span class="text-xs text-muted-foreground"
                    >{t('hats.inventory.wornBy', {
                      printer: nameOf(wearer),
                    })}</span
                  >
                {/each}
              </li>
            {/each}
          </ul>
        {/if}
      {:else}
        <ul
          class="m-0 grid list-none gap-2 p-0"
          style:grid-template-columns="repeat(auto-fill, minmax(6.5rem, 1fr))"
        >
          {#each HATS as hat (hat.id)}
            {@const has = owned.has(hat.id)}
            <li
              class="flex flex-col items-center gap-1 rounded-md border p-2 text-center"
              style:border-color={has ? tierColour(hat.tier) : undefined}
            >
              <HatArt
                {hat}
                printer={false}
                width="4rem"
                height="2rem"
                class={[!has && 'opacity-25 brightness-0 dark:invert']}
              />
              <span class="text-xs">
                {has ? hatName(t, hat) : t('hats.collection.unknown')}
              </span>
              {@render tierLabel(hat)}
              {#if has}
                {@const kinds = variantsOwned(locker.locker, hat.id)}
                <span class="flex gap-1">
                  {#if kinds.has('foil')}{@render variantChip('foil')}{/if}
                  {#if kinds.has('ultraglow')}{@render variantChip(
                      'ultraglow',
                    )}{/if}
                </span>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </CardContent>
  </Card>

  {#if (TEST_TOOLS || RIG_TOOLS) && toolsOpen}
    <!-- The test tools sit at the very bottom, out of view while the crate
         and its reveal are on screen (for recording a clip). -->
    <section
      class="rounded-md border-2 border-dashed p-4"
      aria-label={t('hats.test.title')}
    >
      <h2 class="text-sm font-semibold">{t('hats.test.title')}</h2>
      <p class="mb-3 text-xs text-muted-foreground">{t('hats.test.hint')}</p>
      <div class="flex flex-col gap-4">
        {#if TEST_TOOLS}
          <div class="flex flex-wrap gap-2">
            {#each CRATE_KINDS as each (each)}
              <Button
                size="sm"
                variant="secondary"
                disabled={!locker.ready || locker.cannotSave}
                onclick={() => locker.addTestCrates(TEST_CRATES, each)}
                >{t('hats.test.addKind', {
                  count: TEST_CRATES,
                  crate: t(`hats.crate.${each}`),
                })}</Button
              >
            {/each}
          </div>
        {/if}
        {#if RIG_TOOLS}
          <RigPanel />
        {/if}
      </div>
    </section>
  {/if}
</div>
