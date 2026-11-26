// The art: every hat drawn as SVG, and a printer wearing one.
//
// Everything is drawn on one 40 by 44 box. The printer sits at the bottom,
// with its top edge at y = 16, and a hat is drawn so its brim rests there,
// centred on x = 20. The printer is the app's own printer glyph, filled with
// `currentColor`, so it takes the colour of the text around it.
//
// Strings and not components, so the art script can write the same SVG to
// files with Node alone. Nothing here takes text from a person, so the
// markup is safe to hand to `{@html}`.

import type { Hat, Paint, ShapeId } from './catalogue';

/** The app's printer glyph, a 24 by 27.43 shape (printer-glyph-icon.svelte). */
const PRINTER =
  'M22.7201 0H1.29104C0.581217 0 0.00585938 0.575357 0.00585938 1.28571V22.7143C0.00585938 23.4241 0.581217 24 1.29157 24H5.14872V26.1429C5.14872 26.8527 5.72407 27.4286 6.43443 27.4286H17.5773C18.2871 27.4286 18.863 26.8532 18.863 26.1429V24H22.7201C23.43 24 24.0059 23.4246 24.0059 22.7143V1.28571C24.0059 0.575893 23.4305 0 22.7201 0ZM17.1487 25.7143H6.863V20.5714H17.1487V25.7143ZM22.2916 22.2857H18.863V20.1429C18.863 19.433 18.2876 18.8571 17.5773 18.8571H6.4339C5.72407 18.8571 5.14818 19.4325 5.14818 20.1429V22.2857H1.72015V8.57143H5.14872V10.7143C5.14872 11.4241 5.72407 12 6.43443 12H9.00586C9.71568 12 10.2916 11.4246 10.2916 10.7143V8.57143H22.2916V22.2857ZM6.863 10.2857V5.14286H8.57729V10.2857H6.863ZM22.2916 6.85714H10.2916V4.71429C10.2916 4.00446 9.71622 3.42857 9.00586 3.42857H6.43443C5.72461 3.42857 5.14872 4.00393 5.14872 4.71429V6.85714H1.72015V1.71429H22.2916V6.85714Z';

const OUTLINE = 'stroke="#111827" stroke-width="0.6" stroke-linejoin="round"';

type Draw = (p: Paint) => string;

/** A small helper: a filled, outlined path. */
const shape = (d: string, fill: string, extra = '') =>
  `<path d="${d}" fill="${fill}" ${OUTLINE} ${extra}/>`;

const line = (d: string, colour: string, width = 0.7) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${String(width)}" stroke-linecap="round"/>`;

/** How far each shape leans, in degrees. Most sit straight. */
const TILT: Partial<Record<ShapeId, number>> = {
  'party-hat': -12,
  beret: -8,
  'flat-cap': -4,
  fez: 6,
  witch: -6,
  halo: 0,
};

const DRAW: Record<ShapeId, Draw> = {
  'flat-cap': (p) =>
    shape('M7 15.5 Q7 8 18 7 Q30 6.5 33 12 L33 15.5 Z', p.main) +
    shape('M24 13.6 Q32 12 38 15 Q31 17 23.5 16 Z', p.dark) +
    line('M10 12 Q19 9 31 11.5', p.light, 0.5) +
    line('M8 14.6 L32.6 14.6', p.dark, 0.5),

  'top-hat': (p) =>
    shape('M11.5 14 L12 1.5 L28 1.5 L28.5 14 Z', p.main) +
    `<rect x="11.8" y="10" width="16.5" height="3.4" fill="${p.accent}"/>` +
    line('M14 3 L14 9.5', p.light, 0.8) +
    shape('M5 15 Q20 12.5 35 15 Q20 17.6 5 15 Z', p.dark),

  bowler: (p) =>
    shape('M9.5 14.5 Q9 3 20 3 Q31 3 30.5 14.5 Z', p.main) +
    `<path d="M9.6 12.2 Q20 10.6 30.4 12.2 L30.5 14.4 L9.5 14.4 Z" fill="${p.accent}"/>` +
    line('M14 6 Q16 4.4 19 4.2', p.light, 0.9) +
    shape('M5 15 Q20 12.8 35 15 Q20 17.4 5 15 Z', p.dark),

  fedora: (p) =>
    shape('M10.5 14 L12 6 Q20 2 28 6 L29.5 14 Z', p.main) +
    line('M17 4.4 Q20 7 23 4.4', p.dark, 0.8) +
    `<path d="M10.8 11.4 Q20 10 29.2 11.4 L29.5 13.9 L10.5 13.9 Z" fill="${p.accent}"/>` +
    shape(
      'M2.5 14.5 Q20 11.8 37.5 13.5 Q30 17.6 20 17 Q8 17 2.5 14.5 Z',
      p.dark,
    ),

  cowboy: (p) =>
    shape('M11 15 L12 5 Q16 3 20 5.6 Q24 3 28 5 L29 15 Z', p.main) +
    `<rect x="11.4" y="11.6" width="17.2" height="2.2" fill="${p.accent}"/>` +
    shape(
      'M1.5 9 Q5 15 20 15 Q35 15 38.5 9 Q37 17.8 20 18 Q3 17.8 1.5 9 Z',
      p.dark,
    ) +
    line('M14 6.5 L14.2 10.5', p.light, 0.8),

  beanie: (p) =>
    shape('M8.5 14 Q8 4.5 20 4.5 Q32 4.5 31.5 14 Z', p.main) +
    line('M13 6.8 L12.5 12', p.dark, 0.6) +
    line('M20 5 L20 12', p.dark, 0.6) +
    line('M27 6.8 L27.5 12', p.dark, 0.6) +
    shape('M7.5 12.4 L32.5 12.4 L32.5 16.4 L7.5 16.4 Z', p.dark, 'rx="1"') +
    `<circle cx="20" cy="3.3" r="3" fill="${p.light}" ${OUTLINE}/>`,

  'baseball-cap': (p) =>
    shape('M9 14.5 Q9 4 20 4 Q30.5 4 31 14.5 Z', p.main) +
    line('M20 4.2 L20 14', p.dark, 0.5) +
    `<circle cx="20" cy="4.2" r="1.2" fill="${p.dark}"/>` +
    shape('M24 13.2 Q33 11.8 38.5 15 Q31 17.2 23.5 16 Z', p.dark) +
    `<text x="14.5" y="11.5" font-size="5" font-family="sans-serif" font-weight="700" fill="${p.light}">P</text>`,

  'party-hat': (p) =>
    shape('M13 16 L20 1.5 L27 16 Z', p.main) +
    `<path d="M15.6 10.5 L17.8 6 L22.3 6.2 L24.4 10.6 Z" fill="${p.light}"/>` +
    `<path d="M14.2 13.4 L25.8 13.4 L26.6 15.2 L13.4 15.2 Z" fill="${p.accent}"/>` +
    `<circle cx="20" cy="1.6" r="1.9" fill="${p.accent}" ${OUTLINE}/>`,

  crown: (p) =>
    shape(
      'M8 15.5 L7.5 5.5 L12.8 10 L16 2.5 L20 9 L24 2.5 L27.2 10 L32.5 5.5 L32 15.5 Z',
      p.main,
    ) +
    `<rect x="8" y="12.2" width="24" height="3.3" fill="${p.dark}"/>` +
    `<circle cx="14" cy="13.8" r="1.1" fill="${p.accent}"/>` +
    `<circle cx="20" cy="13.8" r="1.3" fill="#3b82f6"/>` +
    `<circle cx="26" cy="13.8" r="1.1" fill="${p.accent}"/>` +
    `<circle cx="16" cy="2.5" r="1" fill="${p.light}"/><circle cx="24" cy="2.5" r="1" fill="${p.light}"/>`,

  wizard: (p) =>
    shape(
      'M9 14.5 Q16 10 17.5 0.8 Q22 1.5 25 3.5 Q22.5 4 21.8 6 Q24 11 31 14.5 Z',
      p.main,
    ) +
    `<path d="M15.5 8.5 l0.8 1.6 1.7 0.2 -1.25 1.2 0.3 1.7 -1.55 -0.8 -1.55 0.8 0.3 -1.7 -1.25 -1.2 1.7 -0.2 Z" fill="${p.accent}"/>` +
    `<circle cx="23" cy="10.5" r="0.8" fill="${p.accent}"/><circle cx="20" cy="5.5" r="0.6" fill="${p.accent}"/>` +
    shape('M4.5 15 Q20 12.4 35.5 15 Q20 17.6 4.5 15 Z', p.dark),

  tricorne: (p) =>
    shape('M12 13 Q12 5 20 5 Q28 5 28 13 Z', p.dark) +
    shape(
      'M2.5 11 Q11 6.5 20 10 Q29 6.5 37.5 11 Q31 17.5 20 15.8 Q9 17.5 2.5 11 Z',
      p.main,
    ) +
    line('M3.6 11.3 Q11 7.6 20 11 Q29 7.6 36.4 11.3', p.accent, 0.9),

  viking: (p) =>
    shape('M9 13 Q4 11 3 3 Q6 8 10.5 9 Z', '#f1e6c8') +
    shape('M31 13 Q36 11 37 3 Q34 8 29.5 9 Z', '#f1e6c8') +
    shape('M9.5 15.5 Q9.5 5 20 5 Q30.5 5 30.5 15.5 Z', p.main) +
    `<rect x="9.4" y="12.6" width="21.2" height="2.9" fill="${p.dark}" ${OUTLINE}/>` +
    `<rect x="18.8" y="5.2" width="2.4" height="7.4" fill="${p.dark}"/>` +
    `<circle cx="12.5" cy="14" r="0.6" fill="${p.light}"/><circle cx="20" cy="14" r="0.6" fill="${p.light}"/><circle cx="27.5" cy="14" r="0.6" fill="${p.light}"/>` +
    line('M13 8 Q15 6.4 17.5 6.2', p.light, 0.9),

  chef: (p) =>
    shape('M11 15.5 L11.5 9 L28.5 9 L29 15.5 Z', p.main) +
    `<circle cx="13.5" cy="7" r="4.2" fill="${p.main}" ${OUTLINE}/>` +
    `<circle cx="26.5" cy="7" r="4.2" fill="${p.main}" ${OUTLINE}/>` +
    `<circle cx="20" cy="5" r="5" fill="${p.main}" ${OUTLINE}/>` +
    `<path d="M11.6 9.6 L28.4 9.6 L28.6 11 L11.4 11 Z" fill="${p.main}"/>` +
    line('M15.5 11.5 L15.5 15', p.dark, 0.5) +
    line('M20 11.5 L20 15', p.dark, 0.5) +
    line('M24.5 11.5 L24.5 15', p.dark, 0.5) +
    `<rect x="11" y="13.6" width="18" height="2" fill="${p.accent}"/>`,

  graduation: (p) =>
    shape('M11.5 9.5 L11.5 15.5 Q20 17.5 28.5 15.5 L28.5 9.5 Z', p.dark) +
    shape('M2.5 7.5 L20 3 L37.5 7.5 L20 12 Z', p.main) +
    line('M20 7.5 L31 9 L31.5 14.5', p.accent, 0.7) +
    `<rect x="30.5" y="13.6" width="2" height="3" fill="${p.accent}" rx="0.5"/>` +
    `<circle cx="20" cy="7.5" r="0.9" fill="${p.accent}"/>`,

  propeller: (p) =>
    shape('M8.5 15 Q8 5 20 5 Q32 5 31.5 15 Z', p.main) +
    `<path d="M20 5.1 Q14 5.6 11.5 9 L20 15 Z" fill="${p.accent}"/>` +
    `<path d="M20 5.1 Q26 5.6 28.5 9 L20 15 Z" fill="${p.light}"/>` +
    shape('M8 13.6 L32 13.6 L32 15.8 L8 15.8 Z', p.dark) +
    line('M20 5 L20 2.4', '#111827', 0.9) +
    shape('M13 1.5 Q20 3.2 27 1.5 Q20 3.8 13 3.3 Z', '#d1d5db'),

  santa: (p) =>
    shape(
      'M8.5 14 Q11 4 21 3 Q29.5 2.5 33.5 9 L31 10.5 Q28.5 7 25.5 7.6 Q28.5 11 30.5 14 Z',
      p.main,
    ) +
    `<circle cx="33.2" cy="10" r="2.4" fill="#f8fafc" ${OUTLINE}/>` +
    shape('M7 12.4 Q20 11 32.5 12.4 L32.5 16.4 Q20 15.2 7 16.4 Z', '#f8fafc'),

  'hard-hat': (p) =>
    shape('M8.5 14 Q8.5 3.5 20 3.5 Q31.5 3.5 31.5 14 Z', p.main) +
    shape('M17.5 3.6 L22.5 3.6 L22.5 13.8 L17.5 13.8 Z', p.light) +
    shape('M4.5 13.3 L35.5 13.3 Q36 16 35 16 L5 16 Q4 16 4.5 13.3 Z', p.dark),

  sombrero: (p) =>
    shape('M14 14 Q14 2.5 20 2.5 Q26 2.5 26 14 Z', p.main) +
    line(
      'M14.4 11 L16 9.6 L17.6 11 L19.2 9.6 L20.8 11 L22.4 9.6 L24 11 L25.6 9.6',
      p.accent,
      0.8,
    ) +
    shape('M0.8 14.5 Q20 9.5 39.2 14.5 Q20 19.2 0.8 14.5 Z', p.dark) +
    line('M3 14.6 Q20 17.6 37 14.6', p.accent, 0.7),

  beret: (p) =>
    shape(
      'M5 11.5 Q6 5 19 5 Q33 5 34 11 Q33 14.6 20 14.8 Q6 15 5 11.5 Z',
      p.main,
    ) +
    line('M10 8.5 Q15 6.6 21 6.6', p.light, 0.8) +
    shape('M10 13.4 Q20 15 30 13.4 L30 15.8 Q20 17 10 15.8 Z', p.dark) +
    line('M19 5.2 L18.6 3.4', '#111827', 1.1),

  fez: (p) =>
    shape(
      'M12.5 15.5 L14.5 4 Q20 2.8 25.5 4 L27.5 15.5 Q20 16.8 12.5 15.5 Z',
      p.main,
    ) +
    line('M15.5 5.5 L14.2 12.5', p.light, 0.8) +
    line('M20 3.4 Q25 4.5 26 9', '#111827', 0.8) +
    `<path d="M25.4 8.6 L26.8 8.6 L27.5 12 L24.8 12 Z" fill="#111827"/>`,

  witch: (p) =>
    shape('M12 14 L18.5 1.5 Q23 0 27.5 4.5 Q24 3.8 22.2 5.5 L28 14 Z', p.main) +
    `<rect x="13" y="10.8" width="14.2" height="2.6" fill="${p.accent}"/>` +
    `<rect x="18.4" y="10.4" width="3.4" height="3.4" fill="none" stroke="#e5e7eb" stroke-width="0.7"/>` +
    shape('M2.5 15 Q20 11.8 37.5 15 Q20 18 2.5 15 Z', p.dark),

  bucket: (p) =>
    shape('M10.5 13 L12 5 Q20 3.5 28 5 L29.5 13 Z', p.main) +
    line('M11.6 7.6 Q20 6.4 28.4 7.6', p.dark, 0.5) +
    shape('M5 16.5 L10 12.6 L30 12.6 L35 16.5 Q20 18.2 5 16.5 Z', p.dark) +
    line('M7 16.2 Q20 17.4 33 16.2', p.light, 0.5),

  halo: (p) =>
    `<ellipse cx="20" cy="6" rx="11.5" ry="3" fill="none" stroke="${p.light}" stroke-width="3.6" opacity="0.45"/>` +
    `<ellipse cx="20" cy="6" rx="11" ry="2.6" fill="none" stroke="${p.main}" stroke-width="2"/>` +
    `<ellipse cx="20" cy="6" rx="11" ry="2.6" fill="none" stroke="${p.dark}" stroke-width="0.4" transform="translate(0 0.9)"/>`,

  spool: (p) =>
    shape('M9.5 3 L30.5 3 L30.5 5.2 L9.5 5.2 Z', '#3f3f46') +
    shape('M11 5.2 L29 5.2 L29 12.8 L11 12.8 Z', p.main) +
    line('M11.2 7 L28.8 7', p.dark, 0.5) +
    line('M11.2 9 L28.8 9', p.dark, 0.5) +
    line('M11.2 11 L28.8 11', p.dark, 0.5) +
    line('M14 6 L26 6', p.light, 0.6) +
    shape('M9.5 12.8 L30.5 12.8 L30.5 15.5 L9.5 15.5 Z', '#3f3f46') +
    `<text x="14.6" y="15" font-size="2.4" font-family="sans-serif" font-weight="700" fill="#fa6831">1KG</text>`,
};

/** A few stars over a Galaxy hat, clipped to roughly where hats are. */
const STARS =
  '<g fill="#ffffff">' +
  '<circle cx="15" cy="8" r="0.55"/><circle cx="23.5" cy="6.5" r="0.45"/>' +
  '<circle cx="19" cy="11.5" r="0.4"/><circle cx="26" cy="11" r="0.55"/>' +
  '<circle cx="13" cy="12.5" r="0.35"/></g>';

/** A glint on a Gold hat. */
const GLINT =
  '<path d="M25 4.5 l0.6 1.6 1.6 0.6 -1.6 0.6 -0.6 1.6 -0.6 -1.6 -1.6 -0.6 1.6 -0.6 Z" fill="#fffbe6"/>';

/** The hat alone, as SVG elements on the 40 by 44 box. */
export const hatMarkup = (hat: Hat): string => {
  const body = DRAW[hat.shape](hat.paint);
  let extra = '';
  if (hat.finish === 'galaxy' && hat.shape !== 'halo') extra = STARS;
  if (hat.finish === 'gold') extra = GLINT;
  const tilt = TILT[hat.shape] ?? 0;
  return `<g transform="rotate(${String(tilt)} 20 15)">${body}${extra}</g>`;
};

const printerMarkup = (fill: string) =>
  `<path d="${PRINTER}" fill="${fill}" transform="translate(8 16)"/>`;

export interface ArtOptions {
  /** Draw the printer under the hat. On by default. */
  readonly printer?: boolean | undefined;
  /** The printer's colour. `currentColor` by default. */
  readonly printerColour?: string;
  /** An accessible name. Without one the SVG is hidden from screen readers. */
  readonly title?: string | undefined;
}

/** A whole SVG: a printer wearing this hat, or bare with no hat. */
export const artSvg = (
  hat: Hat | undefined,
  options: ArtOptions = {},
): string => {
  const { printer = true, printerColour = 'currentColor', title } = options;
  const label =
    title === undefined
      ? 'aria-hidden="true"'
      : `role="img" aria-label="${title.replace(/"/g, '&quot;')}"`;
  const viewBox = printer ? '0 0 40 44' : '0 -1 40 20';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${label} style="overflow:visible">` +
    (printer ? printerMarkup(printerColour) : '') +
    (hat === undefined ? '' : hatMarkup(hat)) +
    '</svg>'
  );
};

/**
 * The hat alone, on the same box `artSvg` draws with or without a printer,
 * so a layer drawn from it lies exactly over the hat in the art. A variant's
 * sheen is cut to this shape, and its glow is this shape blurred.
 */
export const hatLayerSvg = (hat: Hat, printer: boolean): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${printer ? '0 0 40 44' : '0 -1 40 20'}" aria-hidden="true" style="overflow:visible">${hatMarkup(hat)}</svg>`;

/** The same layer as a CSS image, to cut a sheen to the hat's shape. */
export const hatMaskUrl = (hat: Hat, printer: boolean): string =>
  `url("data:image/svg+xml,${encodeURIComponent(hatLayerSvg(hat, printer))}")`;
