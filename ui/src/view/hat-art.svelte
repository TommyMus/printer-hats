<script lang="ts">
  // A printer wearing a hat, or a hat alone. The markup is built by
  // `hats/art.ts` from the catalogue and takes no text from a person.
  //
  // A Foil hat carries a rainbow sheen that sweeps across it, cut to the
  // hat's own shape. An Ultraglow hat has the sheen too, and a strong glow in
  // its tier's colour that pulses. People who asked for less motion get both
  // effects standing still.
  import type { ClassValue } from 'svelte/elements';

  import { artSvg, hatLayerSvg, hatMaskUrl } from '../hats/art';
  import { type Hat, TIER_COLOURS } from '../hats/catalogue';
  import type { Variant } from '../hats/variants';

  interface Props {
    hat: Hat | undefined;
    /** Normal, Foil or Ultraglow. */
    variant?: Variant | undefined;
    /** Draw the printer under the hat. */
    printer?: boolean;
    /** An accessible name; without one the art is decoration. */
    title?: string | undefined;
    /** The art's width, as a CSS length. */
    width: string;
    /** The art's height. The printer is a little taller than wide. */
    height?: string | undefined;
    class?: ClassValue;
  }

  let {
    hat,
    variant = 'normal',
    printer = true,
    title,
    width,
    height,
    class: className,
  }: Props = $props();

  const markup = $derived(artSvg(hat, { printer, title }));
  const special = $derived(hat !== undefined && variant !== 'normal');
  const glows = $derived(hat !== undefined && variant === 'ultraglow');
  const mask = $derived(hat === undefined ? '' : hatMaskUrl(hat, printer));
  const layer = $derived(hat === undefined ? '' : hatLayerSvg(hat, printer));
  const colour = $derived(
    hat === undefined ? '#ffffff' : TIER_COLOURS[hat.tier],
  );

  /** The rainbow sweep, cut to the hat's shape by a mask of the hat itself. */
  const sheenStyle = $derived(
    [
      'background-image: linear-gradient(115deg, transparent 15%, #ff3ea5 30%, #ffe14d 42%, #3dffb5 54%, #3fa9ff 66%, #c04dff 78%, transparent 92%)',
      'background-size: 300% 100%',
      `mix-blend-mode: ${variant === 'ultraglow' ? 'screen' : 'overlay'}`,
      `opacity: ${variant === 'ultraglow' ? '0.6' : '0.75'}`,
      `mask-image: ${mask}`,
      `-webkit-mask-image: ${mask}`,
      'mask-size: 100% 100%',
      '-webkit-mask-size: 100% 100%',
      'mask-repeat: no-repeat',
      '-webkit-mask-repeat: no-repeat',
    ].join('; '),
  );

  // Svelte sets an element reference to null, not undefined, when the
  // element leaves the page, so every check below names both.
  let sheen = $state<HTMLElement | null | undefined>(undefined);
  let glow = $state<HTMLElement | null | undefined>(undefined);

  const still = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The sweep and the pulse run for as long as the art is on the page.
  $effect(() => {
    if (sheen === undefined || sheen === null || still()) return;
    const sweep = sheen.animate(
      [{ backgroundPosition: '0% 50%' }, { backgroundPosition: '100% 50%' }],
      {
        duration: variant === 'ultraglow' ? 1600 : 2600,
        iterations: Infinity,
        direction: 'alternate',
        easing: 'ease-in-out',
      },
    );
    return () => {
      sweep.cancel();
    };
  });

  $effect(() => {
    if (glow === undefined || glow === null || still()) return;
    const pulse = glow.animate(
      [
        {
          filter: `drop-shadow(0 0 1px #fff) drop-shadow(0 0 3px ${colour}) drop-shadow(0 0 6px ${colour})`,
        },
        {
          filter: `drop-shadow(0 0 2px #fff) drop-shadow(0 0 6px ${colour}) drop-shadow(0 0 12px ${colour})`,
        },
      ],
      {
        duration: 900,
        iterations: Infinity,
        direction: 'alternate',
        easing: 'ease-in-out',
      },
    );
    return () => {
      pulse.cancel();
    };
  });
</script>

<span
  class={[
    'relative isolate inline-block shrink-0 [&>svg]:size-full',
    className,
  ]}
  style:width
  style:height={height ?? width}
>
  {#if glows}
    <!-- The hat again, under the art, with the glow around it. -->
    <span
      bind:this={glow}
      class="pointer-events-none absolute inset-0 -z-10 [&>svg]:size-full"
      style:filter={`drop-shadow(0 0 2px #fff) drop-shadow(0 0 5px ${colour}) drop-shadow(0 0 9px ${colour})`}
      aria-hidden="true"
    >
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- the module's own drawings, never data. -->
      {@html layer}
    </span>
  {/if}
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- the module's own drawings, never data. -->
  {@html markup}
  {#if special}
    <!-- The sheen, cut to the hat's shape so it never spills onto the printer. -->
    <span
      bind:this={sheen}
      class="pointer-events-none absolute inset-0"
      style={sheenStyle}
      aria-hidden="true"
    ></span>
  {/if}
</span>
