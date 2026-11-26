<script lang="ts">
  // A crate of one kind: the wooden box in that kind's colours, with a small
  // picture of its printer (the core's own artwork) in the corner.
  import { PrinterIcon } from '@prusa/connect-ui/primitives';
  import { printerModelOf } from '@prusa/connect-ui/shell';
  import type { ClassValue } from 'svelte/elements';

  import { crateSvg } from '../hats/crate';
  import { type CrateKind, CRATES } from '../hats/crates';

  interface Props {
    /** Which crate. A MINI when not given. */
    kind?: CrateKind;
    class?: ClassValue;
    /** The element, for the page to shake while a crate opens. */
    element?: HTMLElement | null | undefined;
    /** The crate's width and height, as a CSS length. */
    size: string;
  }

  let {
    kind = 'mini',
    class: className,
    element = $bindable(),
    size,
  }: Props = $props();

  const crate = $derived(CRATES[kind]);
  const markup = $derived(crateSvg(crate.band));
</script>

<span
  bind:this={element}
  class={['relative inline-block shrink-0 [&>svg]:size-full', className]}
  style:width={size}
  style:height={size}
>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- the module's own drawings, never data. -->
  {@html markup}
  <PrinterIcon
    model={printerModelOf(crate.model)}
    reported={crate.model}
    class="absolute -end-1 -bottom-1 aspect-square rounded-sm bg-card/80 p-0.5 shadow-sm"
    style="width: 45%"
    aria-hidden="true"
  />
</span>
