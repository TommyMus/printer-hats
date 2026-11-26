<script lang="ts">
  // One line on each printer's card: the hat it wears, in its tier's colour.
  import { lockerOf } from './data/locker.svelte';
  import { heldHost } from './host';
  import { hatName, tierColour } from './view/names';

  interface Props {
    deviceId: string;
  }

  let { deviceId }: Props = $props();

  const host = heldHost();
  const locker = lockerOf(host);
  const hat = $derived(locker.hatOn(deviceId));
  const variant = $derived(locker.variantOn(deviceId));
</script>

{#if hat === undefined}
  <span class="text-muted-foreground">{host.t('hats.printers.bare')}</span>
{:else}
  <span style:color={tierColour(hat.tier)}
    >{host.t('hats.card.line', { hat: hatName(host.t, hat, variant) })}</span
  >
{/if}
