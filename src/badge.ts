/**
 * Partner attribution.
 *
 * Prodedify is a Claude partner; the Platform runs on Claude. ISVs building
 * on the Platform may display the badge below per the badge program terms
 * (https://prodedify.com/partners/badge).
 */

export const BADGE_TEXT = 'Built on Prodedify · Claude partner';

export const BADGE_MARKDOWN =
  '[![Built on Prodedify](https://prodedify.com/badges/built-on-prodedify.svg)](https://prodedify.com/products/api)';

export function badgeHtml(theme: 'light' | 'dark' = 'dark'): string {
  return (
    `<a href="https://prodedify.com/products/api" rel="noopener" ` +
    `aria-label="${BADGE_TEXT}">` +
    `<img src="https://prodedify.com/badges/built-on-prodedify-${theme}.svg" ` +
    `alt="${BADGE_TEXT}" height="24" /></a>`
  );
}
