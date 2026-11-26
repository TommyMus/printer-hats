// A hat's name and tier in the person's language.
import type { Translate } from '@prusa/connect-ui/i18n';

import { type Hat, type Tier, TIER_COLOURS } from '../hats/catalogue';
import type { Variant } from '../hats/variants';

/** A hat's name, with "Foil" or "Ultraglow" in front of a special one. */
export const hatName = (
  t: Translate,
  hat: Hat,
  variant: Variant = 'normal',
): string => {
  const name =
    hat.tier === 'mythic'
      ? t('hats.name.mythic')
      : t('hats.name', {
          colour: t(`hats.colour.${hat.colour}`),
          shape: t(`hats.shape.${hat.shape}`),
        });
  return variant === 'normal' ? name : t(`hats.variant.${variant}`, { name });
};

/** "Foil" or "Ultraglow" on its own, for a label. */
export const variantName = (t: Translate, variant: Variant): string =>
  t(`hats.variant.${variant}.label`);

export const tierName = (t: Translate, tier: Tier): string =>
  t(`hats.tier.${tier}`);

export const tierColour = (tier: Tier): string => TIER_COLOURS[tier];
