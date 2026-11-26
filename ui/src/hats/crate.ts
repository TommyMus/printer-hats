// A crate, drawn as SVG on a 48 by 40 box: a wooden box with bands in the
// crate kind's colour (Prusa Orange for a MINI, silver for a CORE One, gold
// for an XL) and a hat stamped on the front.
export const crateSvg = (band = '#fa6831'): string =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 40" aria-hidden="true">' +
  '<path d="M4 12 L24 4 L44 12 L24 20 Z" fill="#c08a52" stroke="#3b2414" stroke-width="0.8" stroke-linejoin="round"/>' +
  '<path d="M4 12 L24 20 L24 38 L4 30 Z" fill="#a8743f" stroke="#3b2414" stroke-width="0.8" stroke-linejoin="round"/>' +
  '<path d="M44 12 L24 20 L24 38 L44 30 Z" fill="#8c5d30" stroke="#3b2414" stroke-width="0.8" stroke-linejoin="round"/>' +
  `<path d="M4 16 L24 24 L44 16" fill="none" stroke="${band}" stroke-width="2.2"/>` +
  `<path d="M4 26 L24 34 L44 26" fill="none" stroke="${band}" stroke-width="2.2"/>` +
  `<path d="M14 8 L34 16" stroke="${band}" stroke-width="2.2"/>` +
  '<path d="M9 24.5 Q9 20.5 14 20 Q19 20.2 19.5 23 L19.5 26 Z" fill="#2b2d31" opacity="0.7"/>' +
  '<path d="M17 23.6 Q20.5 23.2 22 25 Q19.5 25.8 16.8 25.2 Z" fill="#2b2d31" opacity="0.7"/>' +
  '</svg>';

/** The original crate, with Prusa Orange bands. */
export const CRATE_SVG = crateSvg();
