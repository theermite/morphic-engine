/**
 * « Défaut du site » — the choice that hands an axis back to the host site.
 *
 * It is a fifth, explicit value on the axes that have a « follow the system »
 * choice (theme, motion, contrast, font family). It is NOT `auto`/`system`:
 * those follow the visitor's operating system; this one removes every rule the
 * module owns on the axis, so the site renders as its authors built it.
 *
 * Safety rule (kept on purpose): while a person has chosen NOTHING, the module
 * still follows the system's motion and contrast preferences (reduced motion can
 * be a health need). Only an explicit click on « Défaut du site » releases the axis.
 *
 * Risk: Standard. Pure DOM, SSR-safe.
 */

import { getTarget } from './target.js';

/** The stored and displayed value meaning « the site's own rendering ». */
export const SITE_DEFAULT = 'site' as const;
export type SiteDefault = typeof SITE_DEFAULT;

/** Axes that accept {@link SITE_DEFAULT}; value = the suffix of `data-morphic-*` / `--morphic-*`. */
export type SiteDefaultAxis = 'theme' | 'motion' | 'contrast' | 'font-family';

/** Remove the attribute and the CSS variable the module set for `axis`. */
export function releaseAxis(axis: SiteDefaultAxis, root: HTMLElement = getTarget()): void {
  root.removeAttribute(`data-morphic-${axis}`);
  root.style.removeProperty(`--morphic-${axis}`);
}
