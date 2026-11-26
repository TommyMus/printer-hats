<script lang="ts">
  // The hidden "next crate" panel, for debugging and for recording a reveal:
  // pick a hat and a variant, and the next crate gives exactly that, with the
  // usual reel or shake and the reveal of its tier. It is set for one crate
  // and is not saved. It sits in the test tools at the bottom of the page.
  import { Button, Combobox } from '@prusa/connect-ui/primitives';

  import { lockerOf } from '../data/locker.svelte';
  import { HATS, hatById } from '../hats/catalogue';
  import { type Variant, VARIANTS } from '../hats/variants';
  import { heldHost } from '../host';
  import { hatName, tierName } from './names';

  const host = heldHost();
  const t = host.t;
  const locker = lockerOf(host);

  const items = HATS.map((hat) => ({
    value: hat.id,
    label: `${hatName(t, hat)} · ${tierName(t, hat.tier)}`,
  }));

  let variant = $state<Variant>(locker.rig?.variant ?? 'normal');

  const pick = (id: string | undefined) => {
    const hat = id === undefined ? undefined : hatById(id);
    locker.rig = hat === undefined ? undefined : { hat, variant };
  };

  const setVariant = (next: Variant) => {
    variant = next;
    if (locker.rig !== undefined) locker.rig = { ...locker.rig, variant: next };
  };
</script>

<section class="w-full" aria-label={t('hats.rig.title')}>
  <h3 class="text-sm font-semibold">{t('hats.rig.title')}</h3>
  <p class="mb-2 text-xs text-muted-foreground">{t('hats.rig.hint')}</p>
  <div class="flex flex-col gap-2">
    <div class="w-full max-w-md">
      <Combobox
        {items}
        value={locker.rig?.hat.id}
        onPick={pick}
        label={t('hats.rig.hat')}
        placeholder={t('hats.rig.random')}
        noneLabel={t('hats.rig.random')}
        size="sm"
      />
    </div>
    <div
      class="flex items-center gap-1"
      role="group"
      aria-label={t('hats.rig.variant')}
    >
      {#each VARIANTS as option (option)}
        <Button
          size="sm"
          variant={variant === option ? 'secondary' : 'ghost'}
          aria-pressed={variant === option}
          onclick={() => {
            setVariant(option);
          }}>{t(`hats.variant.${option}.label`)}</Button
        >
      {/each}
    </div>
  </div>
  <p class="mt-2 text-sm" aria-live="polite">
    {#if locker.rig === undefined}
      {t('hats.rig.none')}
    {:else}
      {t('hats.rig.set', {
        hat: hatName(t, locker.rig.hat, locker.rig.variant),
      })}
    {/if}
  </p>
</section>
