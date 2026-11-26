<script lang="ts">
  // A printer as the app draws it, from its own artwork of that model, with
  // the hat sitting on top. The picture is the core's `PrinterIcon`; the hat
  // is placed on the picture's measured top edge (`hats/printer-fit.ts`).
  //
  // The art keeps a little headroom above the picture, because many models
  // (an XL, a CORE One with an MMU) are drawn right up to their top edge.
  import { PrinterIcon } from '@prusa/connect-ui/primitives';
  import { printerModelOf } from '@prusa/connect-ui/shell';
  import type { ClassValue } from 'svelte/elements';

  import type { Hat } from '../hats/catalogue';
  import { fitOf } from '../hats/printer-fit';
  import type { Variant } from '../hats/variants';
  import HatArt from './hat-art.svelte';

  interface Props {
    /** The machine's own model name, as the printer reports it. */
    model: string;
    hat: Hat | undefined;
    variant?: Variant | undefined;
    /** The picture's width, as a CSS length. The art is a little taller. */
    width: string;
    /** An accessible name for the whole art. */
    title?: string | undefined;
    class?: ClassValue;
  }

  let {
    model,
    hat,
    variant = 'normal',
    width,
    title,
    class: className,
  }: Props = $props();

  /** Room above the picture for the hat, as a share of the picture's width. */
  const HEADROOM = 0.3;
  /** Where the brim sits in the hat drawing, as a share of its height. */
  const BRIM = 0.82;

  const known = $derived(printerModelOf(model));
  const fit = $derived(fitOf(known));

  const place = $derived.by(() => {
    const across = fit.right - fit.left;
    const hatWidth = Math.min(0.62, Math.max(0.42, across * 1.1));
    const hatHeight = hatWidth / 2;
    const centre = (fit.left + fit.right) / 2;
    // A touch below the top edge, so the hat sits on the printer and does not hover.
    const brim = HEADROOM + fit.top + 0.02;
    const total = 1 + HEADROOM;
    return {
      left: `${String((centre - hatWidth / 2) * 100)}%`,
      width: `${String(hatWidth * 100)}%`,
      top: `${String(((brim - BRIM * hatHeight) / total) * 100)}%`,
      height: `${String((hatHeight / total) * 100)}%`,
    };
  });
</script>

<span
  class={['relative inline-block shrink-0', className]}
  style:width
  style:aspect-ratio={`1 / ${String(1 + HEADROOM)}`}
  role={title === undefined ? undefined : 'img'}
  aria-label={title}
>
  <PrinterIcon
    model={known}
    reported={model}
    class="absolute inset-x-0 bottom-0 aspect-square w-full"
    aria-hidden="true"
  />
  {#if hat !== undefined}
    <span
      class="absolute"
      style:left={place.left}
      style:top={place.top}
      style:width={place.width}
      style:height={place.height}
    >
      <HatArt {hat} {variant} printer={false} width="100%" height="100%" />
    </span>
  {/if}
</span>
