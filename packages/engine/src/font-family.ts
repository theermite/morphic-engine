/**
 * Axe font-family — runtime API for the morphic typography font-family axis.
 *
 * CDC ref : F-112 (Axe sensoriel : font family — system / serif / atkinson / dyslexic).
 * Brick   : B-112.
 * Risk    : Standard (80% coverage).
 *
 * Spec :
 *   - `setFontFamily(family)` updates `--morphic-font-family` CSS var AND
 *     `data-morphic-font-family` attribute, persists the USER choice to
 *     localStorage. Returns the concrete family applied.
 *   - `getFontFamily()` reads back the user's persisted choice (may be 'auto').
 *   - `resolveAutoFontFamily()` returns 'system' (no OS media query for
 *     font-family — unlike theme/motion, there is no `prefers-font-family`).
 *
 * Architecture note :
 *   The engine sets the CSS var + data attribute, and loads the Atkinson
 *   Hyperlegible and OpenDyslexic files itself on demand (`font-loader.ts`, SIL
 *   OFL 1.1): a host declares no `@font-face`. `morphic-base.css` maps the data
 *   attribute to the font stack. `site` sets nothing: the host keeps its own font.
 *
 * Defensive contracts :
 *   - Unknown / null / undefined input throws (poka-yoke via closed enum).
 *   - localStorage failures do NOT throw — DOM still updated.
 *   - Other axes in storage are preserved.
 */

import { loadMorphicFont } from './font-loader.js';
import { MORPHIC_STORAGE_KEY } from './init.js';
import { releaseAxis, SITE_DEFAULT, type SiteDefault } from './site-default.js';
import { safeStorage } from './storage-access.js';
import { getTarget } from './target.js';
import { FONT_FAMILIES } from './tokens-values.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Extended font-family values including 'auto' and « Défaut du site ». */
const VALID_FONT_FAMILIES_WITH_AUTO = [...FONT_FAMILIES, 'auto', SITE_DEFAULT] as const;

/** User-facing font-family value (may include 'auto'). */
export type FontFamilyChoice = (typeof VALID_FONT_FAMILIES_WITH_AUTO)[number];

/** Concrete font-family actually applied to the DOM (no 'auto'). */
export type ResolvedFontFamily = (typeof FONT_FAMILIES)[number];

// ---------------------------------------------------------------------------
// Validation (closed enum — poka-yoke)
// ---------------------------------------------------------------------------

function isValidFontFamilyChoice(value: unknown): value is FontFamilyChoice {
  return (
    typeof value === 'string' &&
    (VALID_FONT_FAMILIES_WITH_AUTO as readonly string[]).includes(value)
  );
}

// ---------------------------------------------------------------------------
// resolveAutoFontFamily — no OS media query, safe default
// ---------------------------------------------------------------------------

/**
 * Resolve 'auto' font-family. No `prefers-font-family` media query exists,
 * so we return 'system' as the safe default (host's default system stack).
 */
export function resolveAutoFontFamily(): ResolvedFontFamily {
  return 'system';
}

// ---------------------------------------------------------------------------
// setFontFamily — main mutation API
// ---------------------------------------------------------------------------

/**
 * Set the morphic font-family preference.
 *
 * Updates both the CSS custom property and the `data-morphic-font-family`
 * attribute on `<html>`. Host CSS may target either; the data attribute is
 * typically used to switch `@font-face` font stacks.
 *
 * @throws {TypeError} when `family` is not in the closed enum.
 */
export function setFontFamily(family: FontFamilyChoice): ResolvedFontFamily | SiteDefault {
  if (!isValidFontFamilyChoice(family)) {
    throw new TypeError(
      `setFontFamily: invalid font-family value. Expected one of ${VALID_FONT_FAMILIES_WITH_AUTO.join(', ')}, got ${String(family)}.`,
    );
  }

  const resolved: ResolvedFontFamily | SiteDefault =
    family === 'auto' ? resolveAutoFontFamily() : family;

  // Target defaults to `document.documentElement` (see `target.ts`).
  const root = getTarget();
  if (resolved === SITE_DEFAULT) {
    releaseAxis('font-family', root);
  } else {
    root.style.setProperty('--morphic-font-family', resolved);
    root.setAttribute('data-morphic-font-family', resolved);
    void loadMorphicFont(resolved);
  }

  try {
    let existing: Record<string, unknown> = {};
    try {
      const raw = safeStorage.get(MORPHIC_STORAGE_KEY);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
          existing = parsed as Record<string, unknown>;
        }
      }
    } catch {
      existing = {};
    }
    existing.fontFamily = family;
    safeStorage.set(MORPHIC_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // localStorage unavailable — DOM update still wins.
  }

  return resolved;
}

// ---------------------------------------------------------------------------
// getFontFamily — read back persisted user choice
// ---------------------------------------------------------------------------

/**
 * Read back the user's persisted font-family choice.
 * Returns `null` when storage is unavailable, empty, malformed, or invalid.
 */
export function getFontFamily(): FontFamilyChoice | null {
  let raw: string | null;
  try {
    raw = safeStorage.get(MORPHIC_STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;

  const stored = (parsed as { fontFamily?: unknown }).fontFamily;
  return isValidFontFamilyChoice(stored) ? stored : null;
}
