<script lang="ts">
  // Under a printer's header: the printer in its hat, the hat's name and
  // tier, and a link to change it.
  import { lockerOf } from './data/locker.svelte';
  import { heldHost } from './host';
  import PrinterArt from './view/printer-art.svelte';
  import { hatName, tierColour, tierName } from './view/names';

  interface Props {
    deviceId: string;
  }

  let { deviceId }: Props = $props();

  const host = heldHost();
  const t = host.t;
  const locker = lockerOf(host);
  const hat = $derived(locker.hatOn(deviceId));
  const variant = $derived(locker.variantOn(deviceId));
  const model = $derived(host.fleet.device(deviceId)?.model ?? '');
  const href = $derived(
    `${host.pageHref('hats')}?printer=${encodeURIComponent(deviceId)}`,
  );
</script>

<div class="flex items-center gap-3 text-sm">
  <PrinterArt {model} {hat} {variant} width="3rem" />
  <div class="flex min-w-0 flex-col">
    {#if hat === undefined}
      <span class="text-muted-foreground">{t('hats.header.bare')}</span>
    {:else}
      <span class="text-xs text-muted-foreground"
        >{t('hats.header.wearing')}</span
      >
      <span class="font-medium break-words">
        {hatName(t, hat, variant)}
        <span
          class="ms-1 text-xs font-semibold"
          style:color={tierColour(hat.tier)}>{tierName(t, hat.tier)}</span
        >
      </span>
    {/if}
  </div>
  <a class="ms-auto text-primary underline-offset-4 hover:underline" {href}
    >{t('hats.header.change')}</a
  >
  {#if locker.crates > 0}
    <a
      class="font-medium text-primary underline-offset-4 hover:underline"
      {href}>{t('hats.header.crates', { count: locker.crates })}</a
    >
  {/if}
</div>
