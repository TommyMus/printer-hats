<script lang="ts">
  // A small hatted printer at the end of each printer in the listing. A
  // printer with no hat draws nothing, so the listing stays as it was.
  import { lockerOf } from './data/locker.svelte';
  import { heldHost } from './host';
  import PrinterArt from './view/printer-art.svelte';
  import { hatName } from './view/names';

  interface Props {
    deviceId: string;
  }

  let { deviceId }: Props = $props();

  const host = heldHost();
  const locker = lockerOf(host);
  const hat = $derived(locker.hatOn(deviceId));
  const variant = $derived(locker.variantOn(deviceId));
  const model = $derived(host.fleet.device(deviceId)?.model ?? '');
</script>

{#if hat !== undefined}
  <a href={host.pageHref('hats') + `?printer=${encodeURIComponent(deviceId)}`}>
    <PrinterArt
      {model}
      {hat}
      {variant}
      title={hatName(host.t, hat, variant)}
      width="1.75rem"
    />
  </a>
{/if}
