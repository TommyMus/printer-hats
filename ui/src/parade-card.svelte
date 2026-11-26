<script lang="ts">
  // A dashboard card: the printers it names, or the whole fleet, in their
  // hats, and how many crates wait to be opened.
  import type { CardProps } from '@prusa/connect-ui/slots';

  import { lockerOf } from './data/locker.svelte';
  import { heldHost } from './host';
  import PrinterArt from './view/printer-art.svelte';
  import { hatName, tierColour } from './view/names';

  let { config, title, editing }: CardProps = $props();

  const host = heldHost();
  const t = host.t;
  const locker = lockerOf(host);

  const chosen = $derived(
    Array.isArray(config.printers) ? (config.printers as string[]) : [],
  );
  const printers = $derived(
    [...host.fleet.devices]
      .filter((device) => chosen.length === 0 || chosen.includes(device.id))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  const hatted = $derived(
    printers.filter((device) => locker.hatOn(device.id) !== undefined),
  );
  const href = $derived(host.pageHref('hats'));
</script>

<div class="flex h-full min-h-0 flex-col gap-2">
  <div class="flex items-baseline gap-2">
    <h3 class="text-sm font-semibold">
      {title === '' ? t('hats.parade.title') : title}
    </h3>
    {#if editing}
      <span class="ms-auto text-xs text-muted-foreground"
        >{t('hats.parade.crates', { count: locker.crates })}</span
      >
    {:else}
      <a
        class="ms-auto text-xs text-primary underline-offset-4 hover:underline"
        {href}>{t('hats.parade.crates', { count: locker.crates })}</a
      >
    {/if}
  </div>
  {#if hatted.length === 0}
    <p class="text-sm text-muted-foreground">{t('hats.parade.empty')}</p>
  {:else}
    <ul
      class="m-0 flex min-h-0 flex-1 list-none flex-wrap content-start gap-3 overflow-auto p-0"
    >
      {#each hatted as device (device.id)}
        {@const hat = locker.hatOn(device.id)}
        <li class="flex w-24 flex-col items-center gap-1 text-center">
          <PrinterArt
            model={device.model}
            {hat}
            variant={locker.variantOn(device.id)}
            width="3.5rem"
          />
          <span class="max-w-full truncate text-xs font-medium"
            >{device.name}</span
          >
          {#if hat !== undefined}
            <span
              class="max-w-full text-xs leading-tight break-words"
              style:color={tierColour(hat.tier)}
              >{hatName(t, hat, locker.variantOn(device.id))}</span
            >
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>
