<script lang="ts">
  // The slot-machine reel: a strip of hats that runs past a marker in the
  // middle and slows down until the prize stops under it. The page calls
  // `spin` and waits for it.
  import { PRIZE_AT, type ReelTile } from '../fx/reel';
  import { TIER_COLOURS } from '../hats/catalogue';
  import HatArt from './hat-art.svelte';

  interface Props {
    tiles: readonly ReelTile[];
  }

  let { tiles }: Props = $props();

  /** Each tile's width and the gap after it, in pixels. */
  const TILE = 96;
  const GAP = 8;
  const STEP = TILE + GAP;

  // Svelte sets an element reference to null, not undefined, when the
  // element leaves the page, so every check below names both.
  let viewport = $state<HTMLElement | null | undefined>(undefined);
  let strip = $state<HTMLElement | null | undefined>(undefined);
  let landed = $state(false);
  /** The tier's colour once a Rare or rarer hat is near; the marker glows in it. */
  let charge = $state<string | undefined>(undefined);

  const offsetOf = (element: HTMLElement): number =>
    new DOMMatrixReadOnly(getComputedStyle(element).transform).m41;

  /**
   * Runs the reel for `ms` and stops it on the prize, a little off its middle
   * so it does not look rigged. `onTick` runs each time a tile passes the
   * marker, so the clicks slow down with the reel.
   */
  export const spin = async (
    ms: number,
    accent: string | undefined,
    onTick: () => void,
  ): Promise<void> => {
    if (viewport === undefined || viewport === null) return;
    if (strip === undefined || strip === null) return;
    landed = false;
    charge = undefined;
    // For a rare prize the marker starts to glow as the reel slows down.
    const glowing =
      accent === undefined
        ? undefined
        : setTimeout(() => {
            charge = accent;
          }, ms * 0.55);
    const middle = viewport.clientWidth / 2;
    const jitter = (Math.random() - 0.5) * TILE * 0.7;
    const end = middle - (PRIZE_AT * STEP + TILE / 2 + jitter);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      strip.style.transform = `translateX(${String(end)}px)`;
      landed = true;
      return;
    }
    const motion = strip.animate(
      [
        { transform: 'translateX(0px)' },
        { transform: `translateX(${String(end)}px)` },
      ],
      {
        duration: ms,
        easing: 'cubic-bezier(0.1, 0.75, 0.15, 1)',
        fill: 'forwards',
      },
    );
    const moving = strip;
    let passed = Math.floor(middle / STEP);
    // eslint-disable-next-line no-useless-assignment -- set again by every frame
    let frame = 0;
    const watch = () => {
      const under = Math.floor((middle - offsetOf(moving)) / STEP);
      if (under !== passed) {
        passed = under;
        onTick();
      }
      frame = requestAnimationFrame(watch);
    };
    frame = requestAnimationFrame(watch);
    try {
      await motion.finished;
    } catch {
      // Stopped early, such as when the page changes.
    } finally {
      cancelAnimationFrame(frame);
      if (glowing !== undefined) clearTimeout(glowing);
    }
    landed = true;
  };
</script>

<div
  bind:this={viewport}
  class="relative h-32 w-full overflow-hidden rounded-md border bg-muted"
>
  <div
    bind:this={strip}
    class="flex h-full items-center"
    style:gap={`${String(GAP)}px`}
  >
    {#each tiles as tile, index (index)}
      {@const colour = TIER_COLOURS[tile.hat.tier]}
      {@const prize = index === PRIZE_AT}
      <div
        class="relative flex shrink-0 flex-col items-center justify-center gap-1 rounded-md border-2 bg-card transition-transform duration-300"
        style:width={`${String(TILE)}px`}
        style:height={`${String(TILE)}px`}
        style:border-color={colour}
        style:transform={landed && prize ? 'scale(1.08)' : undefined}
        style:box-shadow={landed && prize ? `0 0 18px ${colour}` : undefined}
      >
        <HatArt
          hat={tile.hat}
          variant={tile.variant}
          printer={false}
          width="4.5rem"
          height="2.4rem"
        />
        <span
          class="absolute inset-x-0 bottom-0 h-1.5 rounded-b-sm"
          style:background={colour}
        ></span>
      </div>
    {/each}
  </div>
  <!-- The marker the prize stops under. -->
  <div
    class="pointer-events-none absolute inset-y-0 start-1/2 w-0.5 -translate-x-1/2 bg-primary transition-all duration-700"
    style:background={charge}
    style:width={charge === undefined ? undefined : '4px'}
    style:box-shadow={charge === undefined
      ? undefined
      : `0 0 10px 2px ${charge}, 0 0 28px 6px ${charge}`}
  ></div>
  <div
    class="pointer-events-none absolute start-1/2 top-0 size-0 -translate-x-1/2 border-x-8 border-t-8 border-x-transparent border-t-primary"
  ></div>
  <div
    class="pointer-events-none absolute start-1/2 bottom-0 size-0 -translate-x-1/2 border-x-8 border-b-8 border-x-transparent border-b-primary"
  ></div>
  <!-- Fade at both ends, so tiles slide in and out of view. -->
  <div
    class="pointer-events-none absolute inset-y-0 start-0 w-16 bg-gradient-to-r from-muted to-transparent"
  ></div>
  <div
    class="pointer-events-none absolute inset-y-0 end-0 w-16 bg-gradient-to-l from-muted to-transparent"
  ></div>
</div>
